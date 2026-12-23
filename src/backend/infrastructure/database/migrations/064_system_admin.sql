-- OC-07 after 063. The runtime cannot directly delete user_positions.
CREATE FUNCTION replace_position_grants(actor uuid, target uuid, grants jsonb)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path FROM CURRENT AS $fn$
BEGIN
  IF actor = target OR NOT EXISTS (
    SELECT 1 FROM user_roles r JOIN users u ON u.id=r.user_id
    WHERE r.user_id=actor AND r.role_code IN ('OWNER','ADMIN') AND u.is_active AND NOT u.must_change_password
  ) OR EXISTS (SELECT 1 FROM user_roles WHERE user_id=target AND role_code='OWNER')
  THEN RAISE insufficient_privilege; END IF;
  PERFORM 1 FROM users WHERE id=target FOR UPDATE;
  DELETE FROM user_positions WHERE user_id=target;
  INSERT INTO user_positions(user_id,employee_id,position,permissions,medical_staff,template_id,granted_by)
    SELECT target,u.employee_id,g.position,g.permissions,g."medicalStaff",g."templateId",actor
    FROM users u CROSS JOIN jsonb_to_recordset(grants)
      AS g(position text,permissions text[],"medicalStaff" boolean,"templateId" uuid)
    WHERE u.id=target;
END $fn$;
REVOKE ALL ON FUNCTION replace_position_grants(uuid,uuid,jsonb) FROM PUBLIC;
DO $grant$
DECLARE runtime_name text:=current_setting('clinicflow.runtime_role');
BEGIN
  EXECUTE format('ALTER FUNCTION replace_position_grants(uuid,uuid,jsonb) SET search_path=pg_catalog,%I,pg_temp',current_schema());
  EXECUTE format('GRANT EXECUTE ON FUNCTION replace_position_grants(uuid,uuid,jsonb) TO %I',runtime_name);
END $grant$;

ALTER TABLE clinic_operational_state
  ADD COLUMN record_period_days integer NOT NULL DEFAULT 7 CHECK (record_period_days>0),
  ADD COLUMN record_period_basis text NOT NULL DEFAULT 'CALENDAR' CHECK(record_period_basis IN ('CALENDAR','TREATMENT')),
  ADD COLUMN record_period_version integer NOT NULL DEFAULT 1 CHECK (record_period_version>0);
