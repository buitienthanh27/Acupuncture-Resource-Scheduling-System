-- The ordered columns pin the phase direction and both approved procedure versions.
-- No automatic approvals on upgrade, even for previously combined packages.
CREATE TABLE condition_phase_rules (
  id uuid PRIMARY KEY,
  group_id uuid NOT NULL REFERENCES condition_groups(id),
  machine_version_id uuid NOT NULL REFERENCES procedure_versions(id),
  direct_version_id uuid NOT NULL REFERENCES procedure_versions(id),
  allow_same_employee boolean NOT NULL,
  version integer NOT NULL CHECK(version>0),
  approved_by uuid NOT NULL REFERENCES users(id),
  approved_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  ended_at timestamptz CHECK(ended_at>=approved_at),
  CHECK(machine_version_id<>direct_version_id),
  UNIQUE(group_id,machine_version_id,direct_version_id,version)
);
CREATE UNIQUE INDEX condition_phase_current ON condition_phase_rules
  (group_id,machine_version_id,direct_version_id) WHERE ended_at IS NULL;
REVOKE ALL ON condition_phase_rules FROM PUBLIC;
DO $grant$
BEGIN
  EXECUTE format('GRANT SELECT,INSERT,UPDATE(ended_at) ON condition_phase_rules TO %I',
    current_setting('clinicflow.runtime_role'));
END $grant$;

-- A withdrawn future authorization has an empty [start,start) interval.
-- Keep the approval and its audit trail. No DELETE permission is needed.
DO $ranges$
DECLARE original_name name;
BEGIN
  SELECT conname INTO STRICT original_name FROM pg_constraint
    WHERE conrelid='employee_qualifications'::regclass AND contype='c'
      AND pg_get_constraintdef(oid) LIKE '%valid_to > valid_from%';
  EXECUTE format('ALTER TABLE employee_qualifications DROP CONSTRAINT %I',original_name);
END $ranges$;
ALTER TABLE employee_qualifications ADD CONSTRAINT qualification_valid_range
  CHECK(valid_to IS NULL OR valid_to>=valid_from);
