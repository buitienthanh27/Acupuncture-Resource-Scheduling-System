-- Browser sessions build on 020 + 060. Never persist an access JWT or a raw renewal token.
CREATE TABLE session_refresh_tokens (
  digest text PRIMARY KEY CHECK (digest ~ '^[0-9a-f]{64}$'),
  session_id uuid NOT NULL REFERENCES user_sessions(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  used_at timestamptz
);
CREATE UNIQUE INDEX one_current_refresh ON session_refresh_tokens(session_id) WHERE used_at IS NULL;
CREATE INDEX refresh_family ON session_refresh_tokens(session_id);

CREATE TABLE position_templates (
  id uuid PRIMARY KEY DEFAULT uuidv4(),
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 80),
  position text NOT NULL CHECK (position IN ('RECEPTION','DISPATCH','GUIDE','DOCTOR','TECHNICIAN','RECORDS')),
  actions text[] NOT NULL CHECK (array_position(actions,NULL) IS NULL),
  version integer NOT NULL DEFAULT 1 CHECK (version>0),
  active boolean NOT NULL DEFAULT true,
  UNIQUE (id,position)
);
CREATE UNIQUE INDEX active_template_name ON position_templates(position,lower(name)) WHERE active;
ALTER TABLE user_positions ADD COLUMN template_id uuid,
  ADD FOREIGN KEY(template_id,position) REFERENCES position_templates(id,position);
CREATE INDEX template_users ON user_positions(template_id) WHERE template_id IS NOT NULL;

-- A template edit is a grant change even if the assignment itself did not move.
-- Reuse the existing trigger on user_positions to invalidate every affected session.
CREATE FUNCTION invalidate_template_sessions() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  UPDATE user_positions SET template_id=NEW.id WHERE template_id=NEW.id;
  RETURN NULL;
END $$;
CREATE TRIGGER revoke_template AFTER UPDATE ON position_templates
  FOR EACH ROW EXECUTE FUNCTION invalidate_template_sessions();

DO $grant$
DECLARE runtime_name text:=current_setting('clinicflow.runtime_role');
BEGIN
  REVOKE ALL ON position_templates,session_refresh_tokens FROM PUBLIC;
  EXECUTE format('GRANT SELECT,INSERT,UPDATE(used_at),DELETE ON session_refresh_tokens TO %I',runtime_name);
  EXECUTE format('GRANT SELECT,INSERT,UPDATE(name,actions,version,active) ON position_templates TO %I',runtime_name);
  EXECUTE format('GRANT UPDATE(template_id,granted_by,granted_at) ON user_positions TO %I',runtime_name);
END $grant$;
