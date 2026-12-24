-- Existing identifiers and foreign keys stay unchanged. The year never enters the sequence.
LOCK TABLE patients IN SHARE ROW EXCLUSIVE MODE;
CREATE SEQUENCE patient_number AS bigint MINVALUE 1 NO CYCLE;
DO $init$
DECLARE latest bigint;
BEGIN
  SELECT substring(internal_code FROM 4)::bigint INTO latest FROM patients
    WHERE internal_code ~ '^BN-([0-9]{6}|[1-9][0-9]{6,17})$'
    ORDER BY 1 DESC LIMIT 1;
  IF latest > 0 THEN PERFORM setval('patient_number',latest,true); END IF;
  EXECUTE format('GRANT USAGE ON SEQUENCE patient_number TO %I',current_setting('clinicflow.runtime_role'));
END $init$;
