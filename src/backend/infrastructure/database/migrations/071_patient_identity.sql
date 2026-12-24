-- Existing years, patient identifiers and all encounter keys are preserved.
ALTER TABLE patients ADD COLUMN birth_date date,
  ADD CONSTRAINT patients_birth_precision CHECK (
    birth_date IS NULL OR (birth_year IS NOT NULL AND extract(year FROM birth_date) = birth_year)
  );

-- Keep the optional identifier out of the routine patient projections.
-- A correction or removal needs a separate authorized workflow.
CREATE TABLE patient_national_ids (
  patient_id uuid PRIMARY KEY REFERENCES patients(id),
  national_id varchar(12) NOT NULL UNIQUE CHECK (national_id ~ '^[0-9]{12}$')
);
REVOKE ALL ON patient_national_ids FROM PUBLIC;
DO $permissions$
BEGIN
  EXECUTE format('GRANT SELECT, INSERT ON patient_national_ids TO %I', current_setting('clinicflow.runtime_role'));
END $permissions$;

-- Adjacent pairs for literal two-character searches. The normal LIKE predicate
-- remains authoritative, including when the search includes punctuation.
CREATE FUNCTION patient_search_pairs(code text, external_code text, display_name text, phone text)
RETURNS text[] LANGUAGE SQL IMMUTABLE PARALLEL SAFE
RETURN ARRAY(
  WITH src AS MATERIALIZED (
    SELECT lower(code)||chr(31)||lower(coalesce(external_code,''))||chr(31)||
      clinical_name_key(display_name)||chr(31)||coalesce(phone,'') AS s
  )
  SELECT substr(s,i,2) FROM src CROSS JOIN LATERAL generate_series(1,length(s)-1) i
);
