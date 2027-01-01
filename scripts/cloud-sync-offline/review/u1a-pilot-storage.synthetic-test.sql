-- REVIEW ONLY. psql synthetic test, never a migration. No real data or credentials.
-- Run once ONLY on an independently approved, newly disposable local PostgreSQL 17
-- cluster/database bs_u1a_pilot_test, with a dedicated bootstrap owner, not Supabase,
-- a shared cluster, a proxy, or any production instance. External supervisor must
-- establish isolation, exact cluster path, local-only endpoint, time limit and
-- disposal capability BEFORE connecting. These SQL guards are additional safeguards,
-- not proof of isolation. Set U1A_LOCAL_DISPOSABLE=YES only after independent preflight.
-- On any failure: stop, preserve only synthetic status, dispose of the identified
-- disposable cluster using its separately approved owner; no retry or broad cleanup.
\set ON_ERROR_STOP on
\if :{?U1A_LOCAL_DISPOSABLE}
  SELECT :'U1A_LOCAL_DISPOSABLE' = 'YES' AS approved \gset
\else
  \set approved false
\endif
\if :approved
\else
  DO $$ BEGIN RAISE EXCEPTION 'HOLD_TEST_APPROVAL'; END $$;
\endif

DO $$
BEGIN
  IF current_database() <> 'bs_u1a_pilot_test'
    OR current_user <> session_user
    OR NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = current_user AND rolsuper)
    OR current_setting('server_version_num')::integer NOT BETWEEN 170000 AND 179999
    OR (inet_server_addr() IS NOT NULL AND inet_server_addr() NOT IN ('127.0.0.1'::inet,'::1'::inet))
    OR current_setting('listen_addresses') NOT IN ('','localhost','127.0.0.1','::1')
    OR EXISTS (SELECT 1 FROM pg_database WHERE NOT datistemplate AND datname NOT IN ('postgres','bs_u1a_pilot_test'))
    OR EXISTS (SELECT 1 FROM pg_roles WHERE oid >= 16384 AND rolname <> current_user)
    OR EXISTS (SELECT 1 FROM pg_namespace WHERE nspname NOT IN ('public','information_schema','pg_catalog','pg_toast') AND nspname NOT LIKE 'pg_temp_%' AND nspname NOT LIKE 'pg_toast_temp_%')
    OR EXISTS (SELECT 1 FROM pg_extension WHERE extname <> 'plpgsql')
    OR EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public')
    OR EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public')
    OR EXISTS (SELECT 1 FROM pg_stat_activity WHERE backend_type='client backend' AND pid<>pg_backend_pid())
  THEN RAISE EXCEPTION 'HOLD_TEST_NOT_FRESH_LOCAL_CLUSTER'; END IF;
END $$;
SET statement_timeout = '10s';
SET lock_timeout = '2s';
SET idle_in_transaction_session_timeout = '10s';
\echo T00 PASS preflight (SQL guard only)

-- Synthetic-only role fixtures and private identity stubs. No real Auth, no JWT,
-- no real user UUID, no LOGIN, no service endpoints. Only bootstrap owner can
-- change the fixture; no application role receives access to these stubs.
BEGIN;
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE ROLE service_role NOLOGIN;
CREATE SCHEMA auth;
REVOKE ALL ON SCHEMA auth FROM PUBLIC;
CREATE TABLE auth.synthetic_identity (slot boolean PRIMARY KEY CHECK(slot), uid uuid, admin_flag boolean);
INSERT INTO auth.synthetic_identity VALUES (true, NULL, false);
REVOKE ALL ON auth.synthetic_identity FROM PUBLIC;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE SET search_path=pg_catalog
AS $$ SELECT uid FROM auth.synthetic_identity WHERE slot $$;
CREATE FUNCTION auth.jwt() RETURNS jsonb LANGUAGE sql STABLE SET search_path=pg_catalog
AS $$ SELECT jsonb_build_object('app_metadata',jsonb_build_object('boatstrikers_data_admin',admin_flag)) FROM auth.synthetic_identity WHERE slot $$;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA auth FROM PUBLIC;
COMMIT;

-- Fixed sibling review candidate, not the repository migrations.
\ir u1a-pilot-storage.review.sql

BEGIN;
CREATE SCHEMA bs_u1a_test_support;
REVOKE ALL ON SCHEMA bs_u1a_test_support FROM PUBLIC;
CREATE TABLE bs_u1a_test_support.fixture (candidate jsonb NOT NULL, received_at timestamptz NOT NULL);
INSERT INTO bs_u1a_test_support.fixture
SELECT jsonb_build_object(
  'status','CANDIDATE_ONLY','race_date','2099-01-11','course_code',7,'race_no',1,
  'closingTime',NULL,'entries',(
    SELECT jsonb_agg(jsonb_build_object('boat',i,'registration',(9000+i)::text,'name',NULL,'exhibition',NULL) ORDER BY i)
    FROM generate_series(1,6) AS g(i)
  ),
  'masterSha256',repeat('a',64),'detailSha256',repeat('b',64),
  'rawSha256',repeat('b',64),'dataVersion','brdb-v1:'||repeat('a',64)||':'||repeat('b',64)
), clock_timestamp()-interval '5 seconds';
GRANT USAGE ON SCHEMA bs_u1a_test_support TO bs_u1a_pilot_writer;
GRANT SELECT ON bs_u1a_test_support.fixture TO bs_u1a_pilot_writer;
INSERT INTO bs_u1a_pilot.target(slot,race_date,course_code,owner_uid,intake_from,intake_until)
VALUES(true,'2099-01-11',7,'00000000-0000-4000-8000-000000000001',
  clock_timestamp()-interval '10 minutes',clock_timestamp()-interval '1 minute');
COMMIT;

-- T01: privilege matrix, owners, RLS, and absence of raw-byte columns/parameters.
DO $$
DECLARE r text; f regprocedure; t regclass;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname IN ('bs_u1a_pilot_writer','bs_u1a_pilot_reader')
            AND (rolcanlogin OR rolsuper OR rolbypassrls OR rolcreaterole OR rolcreatedb OR rolreplication))
  THEN RAISE EXCEPTION 'FAIL_T01_ROLE'; END IF;
  IF EXISTS (SELECT 1 FROM pg_auth_members m JOIN pg_roles r ON r.oid=m.roleid
             WHERE r.rolname IN ('bs_u1a_pilot_writer','bs_u1a_pilot_reader'))
  THEN RAISE EXCEPTION 'FAIL_T01_MEMBERSHIP'; END IF;
  FOR t IN SELECT c.oid::regclass FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
           WHERE n.nspname='bs_u1a_pilot' AND c.relkind='r' LOOP
    IF NOT EXISTS (SELECT 1 FROM pg_class WHERE oid=t AND relrowsecurity AND relowner=(SELECT oid FROM pg_roles WHERE rolname=current_user))
    THEN RAISE EXCEPTION 'FAIL_T01_RLS_OWNER'; END IF;
    FOREACH r IN ARRAY ARRAY['anon','authenticated','service_role','bs_u1a_pilot_reader','bs_u1a_pilot_writer'] LOOP
      IF has_table_privilege(r,t,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
      THEN RAISE EXCEPTION 'FAIL_T01_DIRECT_TABLE'; END IF;
    END LOOP;
  END LOOP;
  FOR f IN SELECT p.oid::regprocedure FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
           WHERE n.nspname='bs_u1a_pilot' LOOP
    IF NOT EXISTS (SELECT 1 FROM pg_proc WHERE oid=f AND proowner=(SELECT oid FROM pg_roles WHERE rolname=current_user))
    THEN RAISE EXCEPTION 'FAIL_T01_FUNCTION_OWNER'; END IF;
    FOREACH r IN ARRAY ARRAY['anon','authenticated','service_role','bs_u1a_pilot_reader'] LOOP
      IF has_schema_privilege(r,'bs_u1a_pilot','USAGE') OR has_function_privilege(r,f,'EXECUTE')
      THEN RAISE EXCEPTION 'FAIL_T01_PUBLIC_ACCESS'; END IF;
    END LOOP;
  END LOOP;
  IF NOT has_function_privilege('bs_u1a_pilot_writer','bs_u1a_pilot.write_program(date,integer,timestamptz,timestamptz,jsonb)','EXECUTE')
    OR NOT has_function_privilege('bs_u1a_pilot_writer','bs_u1a_pilot.read_program(date,integer)','EXECUTE')
    OR has_function_privilege('bs_u1a_pilot_writer','bs_u1a_pilot.read_owner_program(date,integer)','EXECUTE')
    OR has_function_privilege('bs_u1a_pilot_writer','bs_u1a_pilot.delete_program(date,integer,text)','EXECUTE')
    OR (SELECT prosecdef FROM pg_proc WHERE oid='bs_u1a_pilot.delete_program(date,integer,text)'::regprocedure)
    OR EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='bs_u1a_pilot' AND data_type='bytea')
    OR EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='bs_u1a_pilot' AND 'bytea'::regtype::oid=ANY(p.proargtypes))
  THEN RAISE EXCEPTION 'FAIL_T01_WRITER_BOUNDARY'; END IF;
END $$;
\echo T01 PASS privilege matrix

-- T02: expired intake interval. Same one fixture; no save allowed.
SET ROLE bs_u1a_pilot_writer;
DO $$
DECLARE q jsonb; t timestamptz;
BEGIN
  SELECT candidate,received_at INTO STRICT q,t FROM bs_u1a_test_support.fixture;
  BEGIN
    PERFORM bs_u1a_pilot.write_program('2099-01-11',7,t,t,q);
    RAISE EXCEPTION 'FAIL_T02_ACCEPTED';
  EXCEPTION WHEN SQLSTATE 'P0001' THEN
    IF SQLERRM <> 'HOLD_PILOT_SCOPE' THEN RAISE; END IF;
  END;
END $$;
RESET ROLE;
UPDATE bs_u1a_pilot.target SET intake_until=clock_timestamp()+interval '5 minutes' WHERE slot;
\echo T02 PASS expired intake rejection

-- T03: wrong day/course/time, shape, duplicate registration, extra key, hash/version.
SET ROLE bs_u1a_pilot_writer;
DO $$
DECLARE q jsonb; t timestamptz; v record;
BEGIN
  SELECT candidate,received_at INTO STRICT q,t FROM bs_u1a_test_support.fixture;
  FOR v IN SELECT * FROM (VALUES
    (DATE '2099-01-12',7,t,q,'HOLD_PILOT_SCOPE'),
    (DATE '2099-01-11',8,t,q,'HOLD_PILOT_SCOPE'),
    (DATE '2099-01-11',7,t-interval '1 day',q,'HOLD_PILOT_SCOPE'),
    (DATE '2099-01-11',7,t,q||jsonb_build_object('unexpected','synthetic'),'HOLD_PILOT_HASH_INPUT'),
    (DATE '2099-01-11',7,t,jsonb_set(q,'{masterSha256}','"bad"'),'HOLD_PILOT_HASH_INPUT'),
    (DATE '2099-01-11',7,t,jsonb_set(q,'{dataVersion}','"bad"'),'HOLD_PILOT_CANDIDATE'),
    (DATE '2099-01-11',7,t,jsonb_set(q,'{entries}', (q->'entries')-5),'HOLD_PILOT_ROW_COUNT'),
    (DATE '2099-01-11',7,t,jsonb_set(q,'{entries,1,boat}','1'),'HOLD_PILOT_ENTRY'),
    (DATE '2099-01-11',7,t,jsonb_set(q,'{entries,1,registration}','"9001"'),'HOLD_PILOT_ENTRY'),
    (DATE '2099-01-11',7,t,jsonb_set(q,'{entries,0,name}','"invented"'),'HOLD_PILOT_ENTRY')
  ) AS cases(day,course,received,candidate,expected) LOOP
    BEGIN
      PERFORM bs_u1a_pilot.write_program(v.day,v.course,v.received,t,v.candidate);
      RAISE EXCEPTION 'FAIL_T03_ACCEPTED';
    EXCEPTION WHEN SQLSTATE 'P0001' THEN
      IF SQLERRM <> v.expected THEN RAISE; END IF;
    END;
  END LOOP;
END $$;
RESET ROLE;
DO $$ BEGIN IF EXISTS(SELECT 1 FROM bs_u1a_pilot.capture) THEN RAISE EXCEPTION 'FAIL_T03_SAVE'; END IF; END $$;
\echo T03 PASS invalid input rejection

-- T04: exactly one committed save, separate transaction read, content equality.
BEGIN;
SET LOCAL ROLE bs_u1a_pilot_writer;
DO $$
DECLARE q jsonb; t timestamptz; a jsonb;
BEGIN
  SELECT candidate,received_at INTO STRICT q,t FROM bs_u1a_test_support.fixture;
  a:=bs_u1a_pilot.write_program('2099-01-11',7,t,t,q);
  IF a IS NULL OR a->>'dataVersion' IS DISTINCT FROM q->>'dataVersion'
  THEN RAISE EXCEPTION 'FAIL_T04_RECEIPT'; END IF;
END $$;
COMMIT;
BEGIN;
SET LOCAL ROLE bs_u1a_pilot_writer;
DO $$
DECLARE q jsonb; t timestamptz; a jsonb;
BEGIN
  SELECT candidate,received_at INTO STRICT q,t FROM bs_u1a_test_support.fixture;
  a:=bs_u1a_pilot.read_program('2099-01-11',7);
  IF a IS NULL OR a <> jsonb_build_object(
    'race_date','2099-01-11','course_code',7,'race_no',1,'source','BRDB-API_DECLARED',
    'dataVersion',q->'dataVersion','masterSha256',q->'masterSha256','detailSha256',q->'detailSha256',
    'rawSha256',q->'rawSha256','masterReceivedAt',to_jsonb(t),'detailReceivedAt',to_jsonb(t),
    'savedAt',a->'savedAt','program',jsonb_build_object('closingTime',q->'closingTime','entries',q->'entries'))
    OR a->'savedAt' IS NULL OR a->'savedAt'='null'::jsonb
    OR (a->>'savedAt')::timestamptz < t
  THEN RAISE EXCEPTION 'FAIL_T04_READBACK'; END IF;
  BEGIN
    PERFORM bs_u1a_pilot.write_program('2099-01-11',7,t,t,q);
    RAISE EXCEPTION 'FAIL_T04_DUPLICATE_ACCEPTED';
  EXCEPTION WHEN SQLSTATE 'P0001' THEN
    IF SQLERRM <> 'HOLD_PILOT_ALREADY_SAVED' THEN RAISE; END IF;
  END;
  BEGIN
    PERFORM 1 FROM bs_u1a_pilot.capture;
    RAISE EXCEPTION 'FAIL_T04_DIRECT_READ';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
COMMIT;
\echo T04 PASS committed receipt and duplicate denial

-- T05: synthetic owner function branch, called AS bootstrap owner because all
-- application roles are intentionally denied invocation. NOT real Auth or JWT test.
DO $$
DECLARE v record; a jsonb;
BEGIN
  FOR v IN SELECT * FROM (VALUES
    (NULL::uuid,true),
    ('00000000-0000-4000-8000-000000000002'::uuid,true),
    ('00000000-0000-4000-8000-000000000001'::uuid,false),
    ('00000000-0000-4000-8000-000000000001'::uuid,NULL::boolean)
  ) AS cases(uid,flag) LOOP
    UPDATE auth.synthetic_identity SET uid=v.uid,admin_flag=v.flag WHERE slot;
    BEGIN
      PERFORM bs_u1a_pilot.read_owner_program('2099-01-11',7);
      RAISE EXCEPTION 'FAIL_T05_OWNER_ACCEPTED';
    EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  END LOOP;
  UPDATE auth.synthetic_identity SET uid='00000000-0000-4000-8000-000000000001',admin_flag=true WHERE slot;
  a:=bs_u1a_pilot.read_owner_program('2099-01-11',7);
  IF a IS NULL OR a IS DISTINCT FROM bs_u1a_pilot.read_program('2099-01-11',7)
  THEN RAISE EXCEPTION 'FAIL_T05_OWNER_READ'; END IF;
  BEGIN
    PERFORM bs_u1a_pilot.read_owner_program('2099-01-11',8);
    RAISE EXCEPTION 'FAIL_T05_WRONG_TARGET';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
SET ROLE authenticated;
DO $$ BEGIN
  BEGIN
    PERFORM bs_u1a_pilot.read_owner_program('2099-01-11',7);
    RAISE EXCEPTION 'FAIL_T05_UNGRANTED_ROLE';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
\echo T05 PASS synthetic claim branch and ungranted role denial

-- T06: wrong version refuses, exact version deletes; writer cannot delete.
SET ROLE bs_u1a_pilot_writer;
DO $$ BEGIN
  BEGIN
    PERFORM bs_u1a_pilot.delete_program('2099-01-11',7,'brdb-v1:'||repeat('a',64)||':'||repeat('b',64));
    RAISE EXCEPTION 'FAIL_T06_WRITER_DELETE';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
BEGIN;
DO $$
DECLARE a jsonb; q jsonb;
BEGIN
  SELECT candidate INTO STRICT q FROM bs_u1a_test_support.fixture;
  BEGIN
    PERFORM bs_u1a_pilot.delete_program('2099-01-11',7,'brdb-v1:'||repeat('c',64)||':'||repeat('b',64));
    RAISE EXCEPTION 'FAIL_T06_WRONG_VERSION';
  EXCEPTION WHEN SQLSTATE 'P0001' THEN
    IF SQLERRM <> 'HOLD_PILOT_DELETE_VERSION' THEN RAISE; END IF;
  END;
  IF (SELECT count(*) FROM bs_u1a_pilot.capture)<>1 OR (SELECT count(*) FROM bs_u1a_pilot.target)<>1
  THEN RAISE EXCEPTION 'FAIL_T06_WRONG_VERSION_MUTATED'; END IF;
  a:=bs_u1a_pilot.delete_program('2099-01-11',7,q->>'dataVersion');
  IF a IS DISTINCT FROM jsonb_build_object('deleted',true,'race_date','2099-01-11','course_code',7,
    'race_no',1,'dataVersion',q->'dataVersion','captureCount',0,'targetCount',0)
  THEN RAISE EXCEPTION 'FAIL_T06_DELETE_RECEIPT'; END IF;
END $$;
COMMIT;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM bs_u1a_pilot.capture) OR EXISTS (SELECT 1 FROM bs_u1a_pilot.target)
    OR bs_u1a_pilot.read_program('2099-01-11',7) IS NOT NULL
  THEN RAISE EXCEPTION 'FAIL_T06_COMMITTED_EMPTY'; END IF;
END $$;
\echo T06 PASS deletion and committed empty state

-- T07: exact teardown only. No CASCADE, no DROP OWNED, no broad deletion.
BEGIN;
DROP FUNCTION bs_u1a_pilot.write_program(date,integer,timestamptz,timestamptz,jsonb);
DROP FUNCTION bs_u1a_pilot.read_owner_program(date,integer);
DROP FUNCTION bs_u1a_pilot.read_program(date,integer);
DROP FUNCTION bs_u1a_pilot.delete_program(date,integer,text);
DROP TABLE bs_u1a_pilot.capture;
DROP TABLE bs_u1a_pilot.target;
DROP SCHEMA bs_u1a_pilot;
DROP TABLE bs_u1a_test_support.fixture;
DROP SCHEMA bs_u1a_test_support;
DROP FUNCTION auth.uid();
DROP FUNCTION auth.jwt();
DROP TABLE auth.synthetic_identity;
DROP SCHEMA auth;
DROP ROLE bs_u1a_pilot_writer;
DROP ROLE bs_u1a_pilot_reader;
DROP ROLE anon;
DROP ROLE authenticated;
DROP ROLE service_role;
COMMIT;
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname IN ('bs_u1a_pilot','bs_u1a_test_support','auth'))
    OR EXISTS (SELECT 1 FROM pg_roles WHERE rolname IN ('bs_u1a_pilot_writer','bs_u1a_pilot_reader','anon','authenticated','service_role'))
  THEN RAISE EXCEPTION 'FAIL_T07_TEARDOWN'; END IF;
END $$;
\echo T07 PASS exact teardown
\echo SYNTHETIC_SQL_PASS T00-T07; real owner Auth and actual data remain UNTESTED
