-- OC-07 opt-in, after 060. Accepting a kind of work never sets attendance or privileges.
ALTER TABLE employees
  ADD COLUMN accepts_exam boolean NOT NULL DEFAULT false,
  ADD COLUMN accepts_treatment boolean NOT NULL DEFAULT false;
UPDATE employees SET accepts_exam=can_examine, accepts_treatment=can_treat_on_bed
 WHERE employment_status='ACTIVE';

CREATE FUNCTION version_work_preferences() RETURNS trigger LANGUAGE plpgsql AS $function$
BEGIN
  IF (NEW.accepts_exam AND NOT NEW.can_examine) OR (NEW.accepts_treatment AND NOT NEW.can_treat_on_bed) THEN
    RAISE EXCEPTION 'unsupported work preference' USING ERRCODE='23514';
  END IF;
  IF TG_OP='UPDATE' AND (NEW.accepts_exam,NEW.accepts_treatment) IS DISTINCT FROM (OLD.accepts_exam,OLD.accepts_treatment) THEN
    NEW.version:=OLD.version+1;
  END IF;
  RETURN NEW;
END $function$;
CREATE TRIGGER version_work_preferences BEFORE INSERT OR UPDATE OF accepts_exam,accepts_treatment,can_examine,can_treat_on_bed
 ON employees FOR EACH ROW EXECUTE FUNCTION version_work_preferences();

ALTER TABLE clinic_operational_state
  ADD COLUMN qr_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN record_drafts_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN history_import_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN simulation_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN service_values_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN allocation_enabled boolean NOT NULL DEFAULT true;

CREATE FUNCTION version_workflow_switches() RETURNS trigger LANGUAGE plpgsql AS $function$
BEGIN
  IF (NEW.qr_enabled,NEW.record_drafts_enabled,NEW.history_import_enabled,NEW.simulation_enabled,
      NEW.service_values_enabled,NEW.allocation_enabled) IS DISTINCT FROM
     (OLD.qr_enabled,OLD.record_drafts_enabled,OLD.history_import_enabled,OLD.simulation_enabled,
      OLD.service_values_enabled,OLD.allocation_enabled) THEN
    NEW.config_version:=OLD.config_version+1;
    NEW.board_revision:=OLD.board_revision+1;
  END IF;
  RETURN NEW;
END $function$;
CREATE TRIGGER version_workflow_switches BEFORE UPDATE OF qr_enabled,record_drafts_enabled,
  history_import_enabled,simulation_enabled,service_values_enabled,allocation_enabled
  ON clinic_operational_state FOR EACH ROW EXECUTE FUNCTION version_workflow_switches();

-- APP uses logical procedure IDs. Machine fees are additional only for separately priced use.
CREATE TABLE service_prices (
  id uuid PRIMARY KEY,
  kind text NOT NULL CHECK (kind IN ('EXAM','PROCEDURE','MACHINE')),
  procedure_id uuid REFERENCES procedures(id),
  machine_id uuid REFERENCES machines(id),
  version integer NOT NULL CHECK (version>0),
  effective tstzrange NOT NULL,
  amount_vnd bigint NOT NULL CHECK (amount_vnd>=0),
  created_by uuid NOT NULL REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  correction_reason text CHECK (length(btrim(correction_reason))>0),
  CHECK ((kind='PROCEDURE')=(procedure_id IS NOT NULL) AND (kind='MACHINE')=(machine_id IS NOT NULL)),
  CHECK (NOT isempty(effective) AND lower_inc(effective) AND NOT upper_inc(effective)
    AND isfinite(lower(effective)) AND (upper_inf(effective) OR isfinite(upper(effective)))),
  UNIQUE NULLS NOT DISTINCT(kind,procedure_id,machine_id,version),
  EXCLUDE USING gist (kind WITH =,
    (coalesce(procedure_id,machine_id,'00000000-0000-0000-0000-000000000000'::uuid)) WITH =,effective WITH &&)
);
-- One personal availability interval for each dated shift. Attendance stays independent.
CREATE TABLE employee_work_windows (
  employee_id uuid NOT NULL REFERENCES employees(id),
  window_key varchar(48) NOT NULL,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  PRIMARY KEY(employee_id,window_key),
  CHECK (starts_at<ends_at),
  EXCLUDE USING gist (employee_id WITH =,tstzrange(starts_at,ends_at,'[)') WITH &&)
);
DO $permissions$
DECLARE runtime_name text := current_setting('clinicflow.runtime_role');
BEGIN
  IF NOT has_table_privilege(runtime_name,'user_positions','SELECT') THEN
    RAISE EXCEPTION '060 runtime role required';
  END IF;
  REVOKE ALL ON service_prices,employee_work_windows FROM PUBLIC;
  EXECUTE format('GRANT SELECT,INSERT,UPDATE(starts_at,ends_at) ON employee_work_windows TO %I',runtime_name);
  EXECUTE format('GRANT SELECT,INSERT,UPDATE (effective) ON service_prices TO %I',runtime_name);
END $permissions$;
