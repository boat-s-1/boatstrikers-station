-- REVIEW ONLY: isolated U1-A one-race storage candidate, NOT a migration.
-- Do not execute against any database without separate approval and isolated SQL tests.
-- Existing bs_gamagori tables/functions/roles, production, and Auth remain unchanged.
-- No login, secret, target date, public RPC, or deployment is provisioned here.
-- R5 owner-approved design: preserve original bytes only in the approved isolated
-- evidence area, NOT in the DB or DB call parameters. Only validated normalized fields
-- and individual hashes enter the DB. Evidence location, deletion, and normalized-data
-- backup retention still require pre-execution verification.
BEGIN;
CREATE SCHEMA bs_u1a_pilot;
REVOKE ALL ON SCHEMA bs_u1a_pilot FROM PUBLIC, anon, authenticated, service_role;
CREATE ROLE bs_u1a_pilot_writer NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS;
CREATE ROLE bs_u1a_pilot_reader NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS;

-- Empty at installation. Only the separately approved administrator sets the one scope.
CREATE TABLE bs_u1a_pilot.target (
  slot boolean PRIMARY KEY DEFAULT true CHECK (slot),
  race_date date NOT NULL,
  course_code integer NOT NULL CHECK (course_code BETWEEN 1 AND 24),
  owner_uid uuid NOT NULL, -- separately approved, verified Supabase Auth owner UUID
  intake_from timestamptz NOT NULL,
  intake_until timestamptz NOT NULL CHECK (intake_until > intake_from),
  UNIQUE (slot, race_date, course_code)
);
CREATE TABLE bs_u1a_pilot.capture (
  slot boolean PRIMARY KEY CHECK (slot),
  race_date date NOT NULL,
  course_code integer NOT NULL,
  master_received timestamptz NOT NULL,
  detail_received timestamptz NOT NULL,
  master_sha256 text NOT NULL CHECK (master_sha256 ~ '^[a-f0-9]{64}$'),
  detail_sha256 text NOT NULL CHECK (detail_sha256 ~ '^[a-f0-9]{64}$'),
  data_version text NOT NULL CHECK (data_version = 'brdb-v1:' || master_sha256 || ':' || detail_sha256),
  program jsonb NOT NULL,
  saved_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  FOREIGN KEY (slot, race_date, course_code)
    REFERENCES bs_u1a_pilot.target(slot, race_date, course_code)
);
ALTER TABLE bs_u1a_pilot.target ENABLE ROW LEVEL SECURITY;
ALTER TABLE bs_u1a_pilot.capture ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA bs_u1a_pilot FROM PUBLIC, anon, authenticated, service_role,
  bs_u1a_pilot_writer, bs_u1a_pilot_reader;

-- The readback contains no raw CSV, credentials, or transport details.
-- The caller must use verifyReadback(candidate, receipt) after a separate committed read.
-- rawSha256 refers to RACEDTL only; masterSha256, detailSha256 and dataVersion are all required.
-- Received timestamps are caller observations, not provider-certified freshness.
-- The source label is declared provenance, not proof of actual API acquisition.
CREATE FUNCTION bs_u1a_pilot.read_program(p_day date, p_course integer)
RETURNS jsonb LANGUAGE sql SECURITY DEFINER SET search_path = pg_catalog AS $$
  SELECT jsonb_build_object(
    'race_date', c.race_date, 'course_code', c.course_code, 'race_no', 1,
    'source', 'BRDB-API_DECLARED', 'dataVersion', c.data_version,
    'masterSha256', c.master_sha256, 'detailSha256', c.detail_sha256,
    'rawSha256', c.detail_sha256, 'masterReceivedAt', c.master_received,
    'detailReceivedAt', c.detail_received, 'savedAt', c.saved_at,
    'program', c.program
  )
  FROM bs_u1a_pilot.capture c
  WHERE c.slot AND c.race_date = p_day AND c.course_code = p_course;
$$;

-- Write once; no overwrite or automatic retry. The approved isolated writer must
-- re-read both preserved originals and use prepareBrdbStorageInput before this call.
-- The DB checks hash syntax, version agreement, scope and normalized shape; because
-- no original bytes enter the DB, the DB cannot independently recalculate their hashes.
-- Only a verified dedicated writer is permitted; these checks do not prove acquisition.
CREATE FUNCTION bs_u1a_pilot.write_program(
  p_day date, p_course integer,
  p_master_at timestamptz, p_detail_at timestamptz, p_candidate jsonb
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog SET lock_timeout = '2s' AS $$
DECLARE
  scope bs_u1a_pilot.target%ROWTYPE;
  m text; d text; ver text;
  entry jsonb; boat integer;
  seen text[] := ARRAY[]::text[];
  normalized jsonb;
  now_at timestamptz;
BEGIN
  SELECT * INTO scope FROM bs_u1a_pilot.target WHERE slot FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'HOLD_PILOT_SCOPE'; END IF;
  now_at := clock_timestamp();
  IF p_day IS DISTINCT FROM scope.race_date
    OR p_course IS DISTINCT FROM scope.course_code
    OR NOT (now_at BETWEEN scope.intake_from AND scope.intake_until)
    OR p_master_at IS NULL OR p_detail_at IS NULL
    OR NOT (p_master_at BETWEEN scope.intake_from AND now_at)
    OR NOT (p_detail_at BETWEEN scope.intake_from AND now_at)
  THEN RAISE EXCEPTION 'HOLD_PILOT_SCOPE'; END IF;
  IF jsonb_typeof(p_candidate) IS DISTINCT FROM 'object'
  THEN RAISE EXCEPTION 'HOLD_PILOT_CANDIDATE'; END IF;
  IF (p_candidate - ARRAY['status','race_date','course_code','race_no','closingTime','entries',
                           'masterSha256','detailSha256','rawSha256','dataVersion']) <> '{}'::jsonb
    OR jsonb_typeof(p_candidate->'masterSha256') IS DISTINCT FROM 'string'
    OR jsonb_typeof(p_candidate->'detailSha256') IS DISTINCT FROM 'string'
    OR p_candidate->>'masterSha256' !~ '^[a-f0-9]{64}$'
    OR p_candidate->>'detailSha256' !~ '^[a-f0-9]{64}$'
  THEN RAISE EXCEPTION 'HOLD_PILOT_HASH_INPUT'; END IF;
  m := p_candidate->>'masterSha256';
  d := p_candidate->>'detailSha256';
  ver := 'brdb-v1:' || m || ':' || d;
  IF p_candidate->>'status' IS DISTINCT FROM 'CANDIDATE_ONLY'
    OR p_candidate->'race_date' IS DISTINCT FROM to_jsonb(p_day)
    OR p_candidate->'course_code' IS DISTINCT FROM to_jsonb(p_course)
    OR p_candidate->'race_no' IS DISTINCT FROM '1'::jsonb
    OR p_candidate->'rawSha256' IS DISTINCT FROM to_jsonb(d)
    OR p_candidate->'dataVersion' IS DISTINCT FROM to_jsonb(ver)
    OR NOT (p_candidate ? 'closingTime')
    OR (p_candidate->'closingTime' <> 'null'::jsonb
        AND (jsonb_typeof(p_candidate->'closingTime') <> 'string'
             OR p_candidate->>'closingTime' !~ '^(0[0-9]|1[0-9]|2[0-3]):[0-5][0-9]$'))
    OR jsonb_typeof(p_candidate->'entries') IS DISTINCT FROM 'array'
  THEN RAISE EXCEPTION 'HOLD_PILOT_CANDIDATE'; END IF;
  IF jsonb_array_length(p_candidate->'entries') <> 6
  THEN RAISE EXCEPTION 'HOLD_PILOT_ROW_COUNT'; END IF;
  FOR entry, boat IN
    SELECT e.value, e.n::integer
    FROM jsonb_array_elements(p_candidate->'entries') WITH ORDINALITY AS e(value, n)
    ORDER BY e.n
  LOOP
    IF jsonb_typeof(entry) IS DISTINCT FROM 'object'
      OR entry->'boat' IS DISTINCT FROM to_jsonb(boat)
      OR jsonb_typeof(entry->'registration') IS DISTINCT FROM 'string'
      OR entry->>'registration' !~ '^[0-9]{4}$'
      OR entry->>'registration' = '0000'
      OR entry->>'registration' = ANY(seen)
      OR entry->'name' IS DISTINCT FROM 'null'::jsonb
      OR entry->'exhibition' IS DISTINCT FROM 'null'::jsonb
      OR (entry - ARRAY['boat','registration','name','exhibition']) <> '{}'::jsonb
    THEN RAISE EXCEPTION 'HOLD_PILOT_ENTRY'; END IF;
    seen := array_append(seen, entry->>'registration');
  END LOOP;
  IF EXISTS (SELECT 1 FROM bs_u1a_pilot.capture WHERE slot)
  THEN RAISE EXCEPTION 'HOLD_PILOT_ALREADY_SAVED'; END IF;
  normalized := jsonb_build_object('closingTime', p_candidate->'closingTime',
                                   'entries', p_candidate->'entries');
  INSERT INTO bs_u1a_pilot.capture(slot, race_date, course_code,
    master_received, detail_received, master_sha256, detail_sha256, data_version, program)
  VALUES (true, p_day, p_course, p_master_at, p_detail_at, m, d, ver, normalized);
  RETURN bs_u1a_pilot.read_program(p_day, p_course);
END;
$$;

-- Owner-read boundary candidate, kept unexposed. Reuses the existing data-admin
-- JWT convention and additionally binds the exact target to a single approved Auth UID.
-- Only a Supabase-validated request JWT through a separately reviewed product gateway
-- may be used in the future; a cookie or a caller-supplied UID is not equivalent.
-- No EXECUTE is granted to authenticated, reader, or writer in this draft.
CREATE FUNCTION bs_u1a_pilot.read_owner_program(p_day date, p_course integer)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = pg_catalog AS $$
BEGIN
  IF auth.uid() IS NULL
    OR (auth.jwt()->'app_metadata'->'boatstrikers_data_admin') IS DISTINCT FROM 'true'::jsonb
  THEN RAISE EXCEPTION 'owner access required' USING ERRCODE = '42501'; END IF;
  IF NOT EXISTS (
    SELECT 1 FROM bs_u1a_pilot.target t
    WHERE t.slot AND t.race_date = p_day AND t.course_code = p_course
      AND t.owner_uid = auth.uid()
  )
  THEN RAISE EXCEPTION 'owner access required' USING ERRCODE = '42501'; END IF;
  RETURN bs_u1a_pilot.read_program(p_day, p_course);
END;
$$;

-- Cleanup candidate only. No PUBLIC, authenticated, writer, or reader execution grant.
-- Only the separately approved table/function owner (or authorized database administrator)
-- may execute this SECURITY INVOKER operation after the owner's display confirmation.
CREATE FUNCTION bs_u1a_pilot.delete_program(
  p_day date, p_course integer, p_data_version text
) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER
SET search_path = pg_catalog SET lock_timeout = '2s' AS $$
DECLARE
  scope bs_u1a_pilot.target%ROWTYPE;
  deleted_capture integer;
  deleted_target integer;
BEGIN
  SELECT * INTO scope FROM bs_u1a_pilot.target WHERE slot FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'HOLD_PILOT_DELETE_SCOPE'; END IF;
  IF p_day IS DISTINCT FROM scope.race_date
    OR p_course IS DISTINCT FROM scope.course_code
    OR p_data_version IS NULL
    OR p_data_version !~ '^brdb-v1:[a-f0-9]{64}:[a-f0-9]{64}$'
  THEN RAISE EXCEPTION 'HOLD_PILOT_DELETE_SCOPE'; END IF;
  DELETE FROM bs_u1a_pilot.capture
    WHERE slot AND race_date = p_day AND course_code = p_course
      AND data_version = p_data_version;
  GET DIAGNOSTICS deleted_capture = ROW_COUNT;
  IF deleted_capture <> 1 THEN RAISE EXCEPTION 'HOLD_PILOT_DELETE_VERSION'; END IF;
  DELETE FROM bs_u1a_pilot.target
    WHERE slot AND race_date = p_day AND course_code = p_course;
  GET DIAGNOSTICS deleted_target = ROW_COUNT;
  IF deleted_target <> 1
    OR EXISTS (SELECT 1 FROM bs_u1a_pilot.capture)
    OR EXISTS (SELECT 1 FROM bs_u1a_pilot.target)
  THEN RAISE EXCEPTION 'HOLD_PILOT_DELETE_INCOMPLETE'; END IF;
  RETURN jsonb_build_object('deleted', true, 'race_date', p_day,
    'course_code', p_course, 'race_no', 1, 'dataVersion', p_data_version,
    'captureCount', 0, 'targetCount', 0);
END;
$$;

REVOKE ALL ON ALL FUNCTIONS IN SCHEMA bs_u1a_pilot FROM PUBLIC, anon, authenticated, service_role,
  bs_u1a_pilot_writer, bs_u1a_pilot_reader;
-- Writer can verify its own committed receipt. No writer membership is set here.
GRANT USAGE ON SCHEMA bs_u1a_pilot TO bs_u1a_pilot_writer;
GRANT EXECUTE ON FUNCTION bs_u1a_pilot.write_program(date,integer,timestamptz,timestamptz,jsonb)
  TO bs_u1a_pilot_writer;
GRANT EXECUTE ON FUNCTION bs_u1a_pilot.read_program(date,integer)
  TO bs_u1a_pilot_writer;
-- Product read remains HOLD. The owner-check function is unexposed and ungranted.
-- The reserved NOLOGIN reader has no schema USAGE or function EXECUTE grant and
-- receives no membership. No public RPC, gateway, or verified owner UID is provisioned.
COMMIT;

-- REVIEW-ONLY cleanup procedure, not part of installation:
-- 1. After owner confirmation, stop acquisition and reads; verify the exact target and version.
-- 2. Authorized administrator executes delete_program once in a dedicated transaction.
--    Commit only a successful empty-state receipt; any failure is HOLD, no automatic retry.
-- 3. Independently confirm both tables empty after commit, and revoke any separately
--    provisioned application connections/memberships before considering teardown.
-- 4. Confirm no unrelated dependencies or memberships. Only separately approved,
--    exact pilot objects may be removed, without CASCADE or DROP OWNED:
--    DROP FUNCTION bs_u1a_pilot.write_program(date,integer,timestamptz,timestamptz,jsonb);
--    DROP FUNCTION bs_u1a_pilot.read_owner_program(date,integer);
--    DROP FUNCTION bs_u1a_pilot.read_program(date,integer);
--    DROP FUNCTION bs_u1a_pilot.delete_program(date,integer,text);
--    DROP TABLE bs_u1a_pilot.capture;
--    DROP TABLE bs_u1a_pilot.target;
--    DROP SCHEMA bs_u1a_pilot;
--    DROP ROLE bs_u1a_pilot_writer;
--    DROP ROLE bs_u1a_pilot_reader;
--    Administrative teardown is a separate approved transaction. Any unexpected dependency
--    is a stop, not a reason to broaden the removal.
-- 5. After confirmed DB deletion, separately remove both original files from the
--    approved isolated evidence area and independently verify their absence. Do not
--    copy them into logs, PRs, caches, reports, or DB calls. Logical deletion does not
--    prove erasure of normalized data from backups, WAL, logs, or caches; establish
--    retention and deletion for all authorized copies before execution.
-- No membership, owner authentication, target insertion, actual deletion or teardown is
-- authorized by this file. Verify the definer owner, direct/inherited privileges,
-- RLS, login separation, statement deadlines, and owner authentication with synthetic tests
-- before any installation. SQL is not runtime-tested.
