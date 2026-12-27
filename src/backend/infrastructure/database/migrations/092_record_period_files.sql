-- POS-26. File content and acknowledgements are append-only and survive a session ending.
CREATE TABLE record_period_files (
  id uuid PRIMARY KEY,
  sequence_no bigint GENERATED ALWAYS AS IDENTITY,
  patient_id uuid NOT NULL,
  course_id uuid NOT NULL,
  recovery_epoch uuid NOT NULL,
  actor_id uuid NOT NULL REFERENCES users(id),
  session_id uuid NOT NULL,
  request_id uuid NOT NULL,
  start_day date NOT NULL,
  end_day date NOT NULL CHECK (end_day >= start_day),
  status text NOT NULL CHECK (status IN ('DUE','FINAL')),
  policy_version integer NOT NULL REFERENCES record_period_policy_versions(version),
  board_revision bigint NOT NULL CHECK (board_revision >= 0),
  content_id text NOT NULL CHECK (content_id ~ '^[0-9a-f]{64}$'),
  sha256 text NOT NULL CHECK (sha256 ~ '^[0-9a-f]{64}$'),
  payload bytea NOT NULL CHECK (octet_length(payload)>0),
  issued_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  FOREIGN KEY (patient_id,course_id) REFERENCES treatment_courses(patient_id,id),
  UNIQUE (actor_id,request_id)
);
CREATE INDEX record_period_by_course ON record_period_files
  (course_id,recovery_epoch,start_day,sequence_no DESC);
CREATE TABLE record_period_saves (
  file_id uuid PRIMARY KEY REFERENCES record_period_files(id),
  saved_at timestamptz NOT NULL DEFAULT clock_timestamp()
);

DO $permissions$
BEGIN
  REVOKE ALL ON record_period_files,record_period_saves FROM PUBLIC;
  EXECUTE format('GRANT SELECT,INSERT ON record_period_files,record_period_saves TO %I',
    current_setting('clinicflow.runtime_role'));
END $permissions$;
