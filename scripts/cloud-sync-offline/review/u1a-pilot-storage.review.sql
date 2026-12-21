-- REVIEW ONLY: isolated U1-A one-race storage candidate, NOT a migration.
-- Do not execute against any database without separate approval and isolated SQL tests.
-- Existing bs_gamagori tables/functions/roles, production, and Auth remain unchanged.
-- No login, secret, target date, public RPC, or deployment is provisioned here.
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
  intake_from timestamptz NOT NULL,
  intake_until timestamptz NOT NULL CHECK (intake_until > intake_from),
  UNIQUE (slot, race_date, course_code)
);
CREATE TABLE bs_u1a_pilot.capture (
  slot boolean PRIMARY KEY CHECK (slot),
  race_date date NOT NULL,
  course_code integer NOT NULL,
  master_bytes bytea NOT NULL CHECK (octet_length(master_bytes) BETWEEN 1 AND 32768),
  detail_bytes bytea NOT NULL CHECK (octet_length(detail_bytes) BETWEEN 1 AND 32768),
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
-- The caller must independently match every normalized field and both raw hashes
-- with the validated candidate from brdb-program-candidate.mjs.
CREATE FUNCTION bs_u1a_pilot.read_program(p_day date, p_course integer)
RETURNS jsonb LANGUAGE sql SECURITY DEFINER SET search_path = pg_catalog AS $$
  SELECT jsonb_build_object(
    'race_date', c.race_date, 'course_code', c.course_code, 'race_no', 1,
    'source', 'BRDB-API', 'dataVersion', c.data_version,
    'masterSha256', c.master_sha256, 'detailSha256', c.detail_sha256,
    'rawSha256', c.detail_sha256, 'masterReceivedAt', c.master_received,
    'detailReceivedAt', c.detail_received, 'savedAt', c.saved_at,
    'program', c.program
  )
  FROM bs_u1a_pilot.capture c
  WHERE c.slot AND c.race_date = p_day AND c.course_code = p_course;
$$;

-- Write once; no overwrite or automatic retry. Raw bytes and normalized fields
-- enter the same transaction. Only an independently validated two-CSV candidate
-- from the fixed decoder/gate is permitted; SQL verifies hashes and shape, not CSV decoding.
CREATE FUNCTION bs_u1a_pilot.write_program(
  p_day date, p_course integer, p_master bytea, p_detail bytea,
  p_master_at timestamptz, p_detail_at timestamptz, p_candidate jsonb
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog SET lock_timeout = '2s' AS $$
DECLARE
  scope bs_u1a_pilot.target%ROWTYPE;
  m text; d text; ver text;
  entry jsonb; boat integer := 0;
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
  IF p_master IS NULL OR p_detail IS NULL
    OR octet_length(p_master) NOT BETWEEN 1 AND 32768
    OR octet_length(p_detail) NOT BETWEEN 1 AND 32768
  THEN RAISE EXCEPTION 'HOLD_PILOT_BYTES'; END IF;
  m := encode(sha256(p_master), 'hex');
  d := encode(sha256(p_detail), 'hex');
  ver := 'brdb-v1:' || m || ':' || d;
  IF jsonb_typeof(p_candidate) IS DISTINCT FROM 'object'
    OR p_candidate->>'status' IS DISTINCT FROM 'CANDIDATE_ONLY'
    OR p_candidate->'race_date' IS DISTINCT FROM to_jsonb(p_day)
    OR p_candidate->'course_code' IS DISTINCT FROM to_jsonb(p_course)
    OR p_candidate->'race_no' IS DISTINCT FROM '1'::jsonb
    OR p_candidate->>'masterSha256' IS DISTINCT FROM m
    OR p_candidate->>'detailSha256' IS DISTINCT FROM d
    OR p_candidate->>'rawSha256' IS DISTINCT FROM d
    OR p_candidate->>'dataVersion' IS DISTINCT FROM ver
    OR NOT (p_candidate ? 'closingTime')
    OR (p_candidate->'closingTime' <> 'null'::jsonb
        AND (jsonb_typeof(p_candidate->'closingTime') <> 'string'
             OR p_candidate->>'closingTime' !~ '^(0[0-9]|1[0-9]|2[0-3]):[0-5][0-9]$'))
    OR jsonb_typeof(p_candidate->'entries') IS DISTINCT FROM 'array'
  THEN RAISE EXCEPTION 'HOLD_PILOT_CANDIDATE'; END IF;
  IF jsonb_array_length(p_candidate->'entries') <> 6
  THEN RAISE EXCEPTION 'HOLD_PILOT_ROW_COUNT'; END IF;
  FOR entry IN SELECT value FROM jsonb_array_elements(p_candidate->'entries') LOOP
    boat := boat + 1;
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
  INSERT INTO bs_u1a_pilot.capture(slot, race_date, course_code, master_bytes, detail_bytes,
    master_received, detail_received, master_sha256, detail_sha256, data_version, program)
  VALUES (true, p_day, p_course, p_master, p_detail, p_master_at, p_detail_at, m, d, ver, normalized);
  RETURN bs_u1a_pilot.read_program(p_day, p_course);
END;
$$;

REVOKE ALL ON ALL FUNCTIONS IN SCHEMA bs_u1a_pilot FROM PUBLIC, anon, authenticated, service_role;
GRANT USAGE ON SCHEMA bs_u1a_pilot TO bs_u1a_pilot_writer, bs_u1a_pilot_reader;
GRANT EXECUTE ON FUNCTION bs_u1a_pilot.write_program(date,integer,bytea,bytea,timestamptz,timestamptz,jsonb)
  TO bs_u1a_pilot_writer;
GRANT EXECUTE ON FUNCTION bs_u1a_pilot.read_program(date,integer)
  TO bs_u1a_pilot_writer, bs_u1a_pilot_reader;
COMMIT;
-- No membership, owner authentication, target insertion, or deletion is authorized by this file.
-- No role can read raw bytes or write the tables via the grants above.
-- Before any installation, independently verify the definer owner, direct/inherited privileges,
-- RLS, login separation, statement deadlines, and owner authentication with synthetic tests.
-- A separately approved reader connection must enforce verified owner identity before every read.
-- After owner confirmation, an authorized administrator deletes the sole capture and target;
-- independent empty-state verification and any backup retention limitations remain required.
