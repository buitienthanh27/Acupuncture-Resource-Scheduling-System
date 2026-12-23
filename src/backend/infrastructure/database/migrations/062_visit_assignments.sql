-- First clinical slice of 062. Doctors and technicians use their original assignments.
-- Older visits remain unconfirmed. Values are optional and never inferred.
ALTER TABLE visits
  ADD COLUMN bp_measured_at timestamptz,
  ADD COLUMN bp_recorded_at timestamptz,
  ADD COLUMN bp_actor_id uuid REFERENCES users(id),
  ADD COLUMN bp_employee_id uuid REFERENCES employees(id),
  ADD COLUMN bp_systolic integer CHECK (bp_systolic>0),
  ADD COLUMN bp_diastolic integer CHECK (bp_diastolic>0),
  ADD CONSTRAINT bp_confirmation CHECK (
    (num_nonnulls(bp_measured_at,bp_recorded_at,bp_actor_id,bp_employee_id,bp_systolic,bp_diastolic)=0)
    OR (num_nonnulls(bp_measured_at,bp_recorded_at,bp_actor_id,bp_employee_id)=4
      AND bp_recorded_at>=bp_measured_at AND bp_measured_at>=arrived_at)
  );

ALTER TABLE treatment_courses
  ADD COLUMN closure_decision text,
  ADD COLUMN record_completed_at timestamptz,
  ADD COLUMN record_completed_by uuid REFERENCES users(id),
  ADD COLUMN discharge_recorded_at timestamptz,
  ADD COLUMN discharge_recorded_by uuid REFERENCES users(id),
  ADD CONSTRAINT checked_record_pair CHECK ((record_completed_by IS NULL)=(record_completed_at IS NULL)),
  ADD CONSTRAINT discharge_pair CHECK ((discharge_recorded_by IS NULL)=(discharge_recorded_at IS NULL)),
  ADD CONSTRAINT checked_after_treatment CHECK (record_completed_at IS NULL OR
    (status='COMPLETED' AND completed_at IS NOT NULL AND record_completed_at>=completed_at AND
      nullif(btrim(closure_decision),'') IS NOT NULL)),
  ADD CONSTRAINT discharged_after_check CHECK (discharge_recorded_at IS NULL OR
    (record_completed_at IS NOT NULL AND discharge_recorded_at>=record_completed_at));

-- A referral to another desk does not replace the visit state or the signed order.
CREATE TABLE visit_work_assignments (
  id uuid PRIMARY KEY,
  visit_id uuid NOT NULL REFERENCES visits(id),
  position text NOT NULL CHECK (position IN ('GUIDE','RECORDS')),
  recipient_id uuid NOT NULL REFERENCES users(id),
  assigned_by uuid NOT NULL REFERENCES users(id),
  assigned_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  version integer NOT NULL DEFAULT 1 CHECK (version>0),
  status text NOT NULL DEFAULT 'ASSIGNED' CHECK (status IN ('ASSIGNED','IN_PROGRESS','DONE','CANCELLED')),
  ended_at timestamptz,
  CHECK ((status IN ('DONE','CANCELLED'))=(ended_at IS NOT NULL)),
  CHECK (ended_at IS NULL OR ended_at>=assigned_at)
);
CREATE UNIQUE INDEX single_visit_recipient ON visit_work_assignments(visit_id,position) WHERE ended_at IS NULL;
CREATE INDEX open_recipient_work ON visit_work_assignments(recipient_id,position) WHERE ended_at IS NULL;
-- Keep each clarification and reply on the original course when the desk is handed over.
CREATE TABLE course_record_queries (
  id uuid PRIMARY KEY,
  course_id uuid NOT NULL,
  visit_id uuid NOT NULL,
  FOREIGN KEY (visit_id,course_id) REFERENCES visits(id,course_id),
  requested_by uuid NOT NULL REFERENCES users(id),
  requested_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  reason text NOT NULL CHECK (length(btrim(reason)) BETWEEN 1 AND 500),
  signer_id uuid NOT NULL REFERENCES users(id),
  reply text CHECK (length(btrim(reply)) BETWEEN 1 AND 500),
  replied_at timestamptz,
  CHECK ((reply IS NULL)=(replied_at IS NULL) AND replied_at>=requested_at)
);
CREATE UNIQUE INDEX one_pending_record_reply ON course_record_queries(course_id) WHERE replied_at IS NULL;
CREATE INDEX record_queries_by_visit ON course_record_queries(visit_id,requested_at DESC);
-- Confirmed totals include the first treatment. Never reset at shift or diagnosis change.
CREATE TABLE patient_day_limits (
  patient_id uuid NOT NULL,
  treatment_day date NOT NULL,
  total integer NOT NULL CHECK (total>1),
  visit_id uuid NOT NULL,
  actor_id uuid NOT NULL REFERENCES users(id),
  doctor_id uuid NOT NULL REFERENCES employees(id),
  reason text NOT NULL CHECK (length(btrim(reason)) BETWEEN 1 AND 500),
  confirmed_at timestamptz NOT NULL,
  CHECK (treatment_day=(confirmed_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date),
  PRIMARY KEY (patient_id,treatment_day,total),
  UNIQUE (visit_id),
  FOREIGN KEY (patient_id,visit_id) REFERENCES visits(patient_id,id)
);

DO $permissions$
DECLARE runtime_name text := current_setting('clinicflow.runtime_role');
BEGIN
  IF NOT has_table_privilege(runtime_name,'service_prices','SELECT') THEN
    RAISE EXCEPTION '061 runtime role required';
  END IF;
  REVOKE ALL ON visit_work_assignments,course_record_queries,patient_day_limits FROM PUBLIC;
  EXECUTE format('GRANT SELECT,INSERT ON patient_day_limits TO %I',runtime_name);
  EXECUTE format('GRANT SELECT,INSERT,UPDATE (reply,replied_at) ON course_record_queries TO %I',runtime_name);
  EXECUTE format('GRANT SELECT,INSERT,UPDATE (status,version,ended_at) ON visit_work_assignments TO %I',runtime_name);
END $permissions$;
