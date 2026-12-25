-- Each EXE-11 after verification is independent of the discharge and the daily export.
CREATE TABLE course_execution_reviews (
  course_id uuid NOT NULL,
  visit_id uuid NOT NULL,
  source_visit_id uuid NOT NULL,
  session_id uuid NOT NULL,
  step_id uuid NOT NULL,
  segment_id text NOT NULL CHECK (btrim(segment_id)<>''),
  id uuid NOT NULL DEFAULT uuidv7(),
  corrected_by uuid NOT NULL REFERENCES users(id),
  corrected_at timestamptz NOT NULL,
  reason text NOT NULL CHECK (btrim(reason)<>''),
  evidence text NOT NULL CHECK (btrim(evidence)<>''),
  report_days date[] NOT NULL CHECK (cardinality(report_days) BETWEEN 1 AND 2),
  previous_employee uuid NOT NULL REFERENCES employees(id),
  previous_start timestamptz NOT NULL,
  previous_end timestamptz NOT NULL CHECK (previous_end>previous_start),
  corrected_employee uuid NOT NULL REFERENCES employees(id),
  corrected_start timestamptz NOT NULL,
  corrected_end timestamptz NOT NULL CHECK (corrected_end>corrected_start),
  reviewed_by uuid REFERENCES users(id),
  reviewed_at timestamptz,
  PRIMARY KEY (course_id,id),
  FOREIGN KEY (visit_id,course_id) REFERENCES visits(id,course_id),
  FOREIGN KEY (source_visit_id,course_id) REFERENCES visits(id,course_id),
  FOREIGN KEY (session_id,step_id) REFERENCES treatment_session_steps(session_id,id),
  CHECK ((reviewed_by IS NULL)=(reviewed_at IS NULL)),
  CHECK (reviewed_at IS NULL OR reviewed_at>=corrected_at)
);

-- The two existing assignment indexes only cover open jobs. A correction may
-- need the last completed recipient, including after a handover.
CREATE INDEX record_jobs_by_visit ON visit_work_assignments
  (visit_id,ended_at DESC NULLS FIRST,assigned_at DESC,id DESC)
  WHERE position='RECORDS' AND status<>'CANCELLED';

DO $permissions$
DECLARE runtime_name text := current_setting('clinicflow.runtime_role');
BEGIN
  REVOKE ALL ON course_execution_reviews FROM PUBLIC;
  EXECUTE format('GRANT SELECT,INSERT,UPDATE (reviewed_by,reviewed_at)
    ON course_execution_reviews TO %I',runtime_name);
END $permissions$;
