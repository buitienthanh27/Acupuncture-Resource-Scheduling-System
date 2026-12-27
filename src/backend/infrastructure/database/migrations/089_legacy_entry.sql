-- W9. Only attestations, never the field contents or a copy of a patient record.
CREATE TABLE legacy_entry_receipts (
  sequence_no bigint GENERATED ALWAYS AS IDENTITY,
  visit_id uuid NOT NULL,
  patient_id uuid NOT NULL,
  course_id uuid NOT NULL,
  clinic_day date NOT NULL,
  recovery_epoch uuid NOT NULL,
  source_id uuid NOT NULL,
  field_code varchar(64) NOT NULL CHECK (btrim(field_code)<>''),
  source_revision varchar(120) NOT NULL CHECK (btrim(source_revision)<>''),
  actor_id uuid NOT NULL REFERENCES users(id),
  active_position text NOT NULL CHECK (active_position IN ('RECEPTION','DISPATCH','GUIDE','DOCTOR','TECHNICIAN','RECORDS')),
  recorded_at timestamptz NOT NULL,
  FOREIGN KEY (patient_id,visit_id) REFERENCES visits(patient_id,id),
  FOREIGN KEY (visit_id,course_id) REFERENCES visits(id,course_id),
  PRIMARY KEY (visit_id,clinic_day,recovery_epoch,source_id,field_code,source_revision)
);

-- The PK prefix bounds all reads to one visit/day. Keep history when a grant is revoked.
DO $permissions$
BEGIN
  REVOKE ALL ON legacy_entry_receipts FROM PUBLIC;
  EXECUTE format('GRANT SELECT,INSERT ON legacy_entry_receipts TO %I',
    current_setting('clinicflow.runtime_role'));
END $permissions$;
