CREATE TABLE course_closure_documents (
  course_id uuid NOT NULL,
  visit_id uuid NOT NULL,
  revision integer NOT NULL CHECK (revision>0),
  source text NOT NULL CHECK (source IN ('DOCTOR','SIGNED_PAPER')),
  outcome text NOT NULL CHECK (outcome IN ('COMPLETE','EARLY_STOP','TRANSFER')),
  decision text NOT NULL CHECK (length(btrim(decision)) BETWEEN 1 AND 255),
  destination text CHECK (destination IS NULL OR (outcome='TRANSFER' AND length(btrim(destination)) BETWEEN 1 AND 120)),
  signed_by uuid NOT NULL REFERENCES users(id),
  signed_on date NOT NULL,
  recorded_by uuid NOT NULL REFERENCES users(id),
  recorded_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  correction_reason text CHECK (length(btrim(correction_reason)) BETWEEN 1 AND 500),
  requested_by uuid REFERENCES users(id),
  requested_at timestamptz,
  request_reason text CHECK (length(btrim(request_reason)) BETWEEN 1 AND 500),
  reviewed_by uuid REFERENCES users(id),
  reviewed_at timestamptz,
  PRIMARY KEY (course_id,revision),
  FOREIGN KEY (visit_id,course_id) REFERENCES visits(id,course_id),
  CHECK (signed_on<=(recorded_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date),
  CHECK (source='SIGNED_PAPER' OR (revision=1 AND signed_by=recorded_by)),
  CHECK ((revision>1)=(correction_reason IS NOT NULL)),
  CHECK (num_nonnulls(requested_by,requested_at,request_reason) IN (0,3)),
  CHECK (requested_at IS NULL OR (source='SIGNED_PAPER' AND requested_at>=recorded_at)),
  CHECK ((reviewed_by IS NULL)=(reviewed_at IS NULL)),
  CHECK (reviewed_at IS NULL OR (revision>1 AND reviewed_at>=recorded_at))
);

DO $permissions$
DECLARE runtime_name text := current_setting('clinicflow.runtime_role');
BEGIN
  REVOKE ALL ON course_closure_documents FROM PUBLIC;
  EXECUTE format('GRANT SELECT,INSERT,UPDATE (requested_by,requested_at,request_reason,reviewed_by,reviewed_at)
    ON course_closure_documents TO %I',runtime_name);
END $permissions$;
