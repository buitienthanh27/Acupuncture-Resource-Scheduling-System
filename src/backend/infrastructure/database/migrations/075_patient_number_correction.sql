-- Permit only the versioned correction operation. The runtime retains no UPDATE on the number table.
CREATE FUNCTION correct_patient_number(actor uuid, patient uuid, expected integer, replacement varchar)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path FROM CURRENT AS $fn$
DECLARE current_version integer;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM users u
    JOIN user_positions p ON p.user_id=u.id
    JOIN position_templates t ON t.id=p.template_id AND t.position=p.position
    WHERE u.id=actor AND u.is_active AND NOT u.must_change_password
      AND p.position='RECEPTION' AND t.active
      AND t.actions @> ARRAY['LOOKUP','READ_DETAIL','CORRECT_PATIENT_NUMBER']::text[]
  ) THEN RAISE insufficient_privilege; END IF;

  SELECT version INTO current_version FROM patients WHERE id=patient AND status='ACTIVE' FOR UPDATE;
  IF current_version IS DISTINCT FROM expected THEN RETURN 'STALE_REVISION'; END IF;
  IF replacement IS NULL OR replacement !~ '^[0-9]{12}$' THEN RETURN 'INVALID_DATA'; END IF;

  UPDATE patient_national_ids SET national_id=replacement
    WHERE patient_id=patient AND national_id<>replacement;
  IF NOT FOUND THEN RETURN 'IDENTITY_UNCHANGED'; END IF;

  UPDATE patients SET version=version+1,updated_at=clock_timestamp() WHERE id=patient;
  RETURN 'CORRECTED';
EXCEPTION WHEN unique_violation THEN RETURN 'IDENTITY_CONFLICT';
END $fn$;
REVOKE ALL ON FUNCTION correct_patient_number(uuid,uuid,integer,varchar) FROM PUBLIC;
DO $grant$
BEGIN
  EXECUTE format('ALTER FUNCTION correct_patient_number(uuid,uuid,integer,varchar) SET search_path=pg_catalog,%I,pg_temp',current_schema());
  EXECUTE format('GRANT EXECUTE ON FUNCTION correct_patient_number(uuid,uuid,integer,varchar) TO %I',current_setting('clinicflow.runtime_role'));
END $grant$;
