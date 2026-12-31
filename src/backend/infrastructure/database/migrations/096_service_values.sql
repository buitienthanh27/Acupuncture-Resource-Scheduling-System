-- OC-07 POS-20..22. Keep completed work independent of report visibility.
CREATE TABLE service_share_policies (
  version integer PRIMARY KEY CHECK (version>0),
  mode text NOT NULL CHECK (mode IN ('A','C')),
  phases jsonb NOT NULL CHECK (jsonb_typeof(phases)='object'),
  changed_at timestamptz NOT NULL,
  actor uuid NOT NULL REFERENCES users(id)
);
-- Capture actual changes of examiner, not the desk's preliminary assignments.
CREATE TABLE clinical_exam_spans (
  exam_id uuid NOT NULL REFERENCES initial_examinations(id),
  version integer NOT NULL,
  employee_id uuid NOT NULL REFERENCES employees(id),
  started_at timestamptz NOT NULL,
  ended_at timestamptz NOT NULL CHECK (ended_at>=started_at),
  PRIMARY KEY(exam_id,version)
);
CREATE FUNCTION clinical_exam_span() RETURNS trigger LANGUAGE plpgsql AS $fn$
DECLARE since_at timestamptz;
BEGIN
  IF OLD.status='IN_PROGRESS' AND (NEW.status='COMPLETED' OR
      (NEW.status='IN_PROGRESS' AND NEW.examiner_employee_id IS DISTINCT FROM OLD.examiner_employee_id)) THEN
    SELECT ended_at INTO since_at FROM clinical_exam_spans WHERE exam_id=OLD.id ORDER BY version DESC LIMIT 1;
    INSERT INTO clinical_exam_spans(exam_id,version,employee_id,started_at,ended_at)
    VALUES(OLD.id,OLD.version,OLD.examiner_employee_id,coalesce(since_at,OLD.actual_started_at),
      CASE WHEN NEW.status='COMPLETED' THEN NEW.actual_completed_at ELSE clock_timestamp() END);
  END IF;
  RETURN NEW;
END $fn$;
CREATE TRIGGER capture_exam_span AFTER UPDATE OF status,examiner_employee_id ON initial_examinations
  FOR EACH ROW EXECUTE FUNCTION clinical_exam_span();

CREATE TABLE service_value_entries (
  kind text NOT NULL CHECK(kind IN ('EXAM','PROCEDURE')),
  source_id uuid NOT NULL,
  visit_id uuid NOT NULL REFERENCES visits(id),
  service_id uuid REFERENCES procedures(id),
  started_at timestamptz NOT NULL,
  completed_day date NOT NULL,
  basis jsonb NOT NULL,
  revised_basis jsonb,
  held_price_start timestamptz,
  CHECK (revised_basis IS NULL OR (revised_basis->'source'->>'id'=source_id::text
    AND revised_basis->'source'->>'visitId'=visit_id::text AND kind='PROCEDURE'
    AND revised_basis->'source'->>'procedureId'=service_id::text)),
  original_price uuid REFERENCES service_prices(id),
  current_price uuid REFERENCES service_prices(id),
  amount_vnd bigint CHECK(amount_vnd>=0),
  allocation jsonb NOT NULL,
  revision integer NOT NULL DEFAULT 1 CHECK(revision>0),
  PRIMARY KEY(kind,source_id),
  CHECK ((service_id IS NULL)=(kind='EXAM')),
  CHECK ((current_price IS NULL)=(amount_vnd IS NULL)),
  CHECK (basis->'source'->>'id'=source_id::text AND basis->'source'->>'visitId'=visit_id::text AND basis->'source'->>'kind'=kind)
);
CREATE INDEX service_value_day ON service_value_entries(completed_day,kind,source_id);
CREATE INDEX service_value_target ON service_value_entries(kind,service_id,started_at);
CREATE TABLE service_value_changes (
  kind text NOT NULL,
  source_id uuid NOT NULL,
  revision integer NOT NULL,
  actor uuid NOT NULL REFERENCES users(id),
  recorded_at timestamptz NOT NULL,
  operation text NOT NULL CHECK(operation IN ('FILL','CORRECT')),
  reason text,
  before_vnd bigint,
  after_vnd bigint NOT NULL CHECK(after_vnd>=0),
  price_id uuid NOT NULL REFERENCES service_prices(id),
  allocation jsonb NOT NULL,
  PRIMARY KEY(kind,source_id,revision),
  FOREIGN KEY(kind,source_id) REFERENCES service_value_entries(kind,source_id),
  CHECK ((operation='FILL' AND before_vnd IS NULL AND reason IS NULL) OR
    (operation='CORRECT' AND before_vnd IS NOT NULL AND reason IS NOT NULL AND length(btrim(reason))>0))
);
CREATE TABLE service_value_periods (
  id uuid PRIMARY KEY,
  first_day date NOT NULL, last_day date NOT NULL CHECK(last_day>=first_day),
  revision uuid NOT NULL DEFAULT gen_random_uuid(),
  pending_count integer NOT NULL DEFAULT 0,
  delta numeric(32,0) NOT NULL DEFAULT 0,
  UNIQUE(first_day,last_day)
);
CREATE TABLE service_value_exports (
  id uuid PRIMARY KEY, period_id uuid NOT NULL REFERENCES service_value_periods(id),
  revision uuid NOT NULL, actor uuid NOT NULL REFERENCES users(id),
  session_id uuid NOT NULL, epoch text NOT NULL, sha256 text NOT NULL,
  issued_at timestamptz NOT NULL, complete boolean NOT NULL,
  allocation boolean NOT NULL, saved_at timestamptz
);
DO $permissions$
DECLARE runtime_name text := current_setting('clinicflow.runtime_role');
BEGIN
  EXECUTE format('GRANT SELECT,INSERT ON service_share_policies,clinical_exam_spans,service_value_entries,
    service_value_changes,service_value_periods,service_value_exports TO %I',runtime_name);
  EXECUTE format('GRANT UPDATE (amount_vnd,allocation,current_price,revision,revised_basis,held_price_start,started_at,completed_day) ON service_value_entries TO %I',runtime_name);
  EXECUTE format('GRANT UPDATE (revision,pending_count,delta) ON service_value_periods TO %I',runtime_name);
  EXECUTE format('GRANT UPDATE (saved_at) ON service_value_exports TO %I',runtime_name);
END $permissions$;
