-- OC-07 only. Run in the upgrade transaction after 040, while the old writer is stopped.
-- A fresh installation may have no accounts. Never manufacture a new Owner on upgrade.
LOCK TABLE users, user_roles, user_sessions IN ACCESS EXCLUSIVE MODE;
DO $guard$
BEGIN
  IF EXISTS (SELECT FROM users) AND
     (SELECT count(*) FROM user_roles r JOIN users u ON u.id=r.user_id
        WHERE r.role_code='OWNER' AND u.is_active) <> 1 THEN
    RAISE EXCEPTION 'Verify Owner before web migration';
  END IF;
END $guard$;

CREATE TABLE workstations (
  id uuid PRIMARY KEY,
  fingerprint text NOT NULL UNIQUE CHECK (fingerprint ~ '^[a-f0-9]{64}$'),
  recovery_epoch uuid NOT NULL,
  approved_by uuid NOT NULL REFERENCES users(id),
  approved_at timestamptz NOT NULL,
  expires_at timestamptz NOT NULL CHECK (expires_at > approved_at),
  revoked_by uuid REFERENCES users(id),
  revoked_at timestamptz CHECK (revoked_at >= approved_at),
  CHECK ((revoked_at IS NULL) = (revoked_by IS NULL))
);

-- Deliberately no INSERT from user_roles. Every job and special grant is explicit.
CREATE TABLE user_positions (
  user_id uuid NOT NULL REFERENCES users(id),
  position text NOT NULL CHECK (position IN ('RECEPTION','DISPATCH','GUIDE','DOCTOR','TECHNICIAN','RECORDS')),
  employee_id uuid REFERENCES employees(id),
  medical_staff boolean NOT NULL DEFAULT false,
  permissions text[] NOT NULL DEFAULT '{}',
  granted_by uuid NOT NULL REFERENCES users(id),
  granted_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (user_id,position),
  CHECK (position NOT IN ('DOCTOR','TECHNICIAN') OR employee_id IS NOT NULL),
  CHECK (NOT medical_staff OR employee_id IS NOT NULL),
  CHECK (permissions <@ ARRAY['MEASURE','REVIEW_CATEGORY','COMPLETE_RECORD','CONFIRM_FOR_OTHER','RECORD_DISCHARGE','CLOSE_COURSE','APPROVE_RESUME','INTERRUPT','ACK_OVERRUN']::text[]),
  CHECK (NOT (permissions && ARRAY['INTERRUPT','ACK_OVERRUN']::text[]) OR position='DISPATCH'),
  CHECK (NOT (permissions && ARRAY['CLOSE_COURSE','APPROVE_RESUME']::text[]) OR position='DOCTOR'),
  CHECK (NOT ('RECORD_DISCHARGE'=ANY(permissions)) OR position IN ('DOCTOR','RECORDS')),
  CHECK (NOT ('MEASURE'=ANY(permissions)) OR (medical_staff AND position IN ('DOCTOR','GUIDE','RECEPTION'))),
  CHECK (NOT ('REVIEW_CATEGORY'=ANY(permissions)) OR position='DOCTOR'),
  CHECK (NOT ('COMPLETE_RECORD'=ANY(permissions)) OR position IN ('DOCTOR','RECORDS')),
  CHECK (NOT ('CONFIRM_FOR_OTHER'=ANY(permissions)) OR position IN ('DISPATCH','GUIDE'))
);

UPDATE user_sessions SET revoked_at=clock_timestamp() WHERE revoked_at IS NULL;
ALTER TABLE user_sessions
  ADD COLUMN workstation_id uuid REFERENCES workstations(id),
  ADD COLUMN active_position text CHECK (active_position IN ('RECEPTION','DISPATCH','GUIDE','DOCTOR','TECHNICIAN','RECORDS')),
  ADD COLUMN permission_version integer CHECK (permission_version > 0),
  ADD CONSTRAINT session_web_scope CHECK (num_nonnulls(workstation_id,active_position,permission_version) IN (0,3));
CREATE UNIQUE INDEX one_active_occupant ON user_sessions(workstation_id)
  WHERE revoked_at IS NULL AND workstation_id IS NOT NULL;
CREATE INDEX live_sessions_by_user ON user_sessions(user_id) WHERE revoked_at IS NULL;

-- Access checks take the user row lock before inspecting current grants. The same
-- lock serializes grant changes with protected writes on every workstation.
CREATE FUNCTION invalidate_position_sessions() RETURNS trigger LANGUAGE plpgsql AS $body$
DECLARE
  account_id uuid;
BEGIN
  IF TG_OP='UPDATE' AND NEW.user_id <> OLD.user_id THEN
    RAISE EXCEPTION 'Do not transfer a grant between accounts';
  END IF;
  account_id := CASE WHEN TG_OP='DELETE' THEN OLD.user_id ELSE NEW.user_id END;
  UPDATE users SET token_version=token_version+1 WHERE id=account_id;
  UPDATE user_sessions SET revoked_at=clock_timestamp() WHERE user_id=account_id AND revoked_at IS NULL;
  RETURN NULL;
END $body$;
CREATE TRIGGER revoke_position_sessions AFTER INSERT OR UPDATE OR DELETE ON user_positions
  FOR EACH ROW EXECUTE FUNCTION invalidate_position_sessions();

DO $permissions$
DECLARE
  runtime_name text := current_setting('clinicflow.runtime_role');
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname=runtime_name AND NOT rolsuper AND NOT rolcreatedb
      AND NOT rolcreaterole AND NOT rolreplication AND NOT rolbypassrls)
    OR pg_has_role(runtime_name,current_user,'MEMBER')
    OR has_schema_privilege(runtime_name,current_schema(),'CREATE') THEN
    RAISE EXCEPTION 'dedicated runtime role required';
  END IF;
  REVOKE ALL ON workstations,user_positions FROM PUBLIC;
  EXECUTE format('GRANT SELECT,INSERT,UPDATE (revoked_by,revoked_at) ON workstations TO %I',runtime_name);
  EXECUTE format('GRANT SELECT ON user_positions TO %I',runtime_name);
END $permissions$;
