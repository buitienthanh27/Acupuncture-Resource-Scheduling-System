ALTER TABLE user_sessions ADD COLUMN completion_exit_id uuid;

CREATE TABLE completion_exits (
  id uuid PRIMARY KEY,
  recovery_epoch uuid NOT NULL,
  actor_id uuid NOT NULL REFERENCES users(id),
  employee_id uuid NOT NULL REFERENCES employees(id),
  command jsonb,
  completed_at timestamptz,
  expires_at timestamptz NOT NULL DEFAULT clock_timestamp()+interval '24 hours',
  CHECK ((completed_at IS NULL) = (command IS NOT NULL))
);
CREATE INDEX completion_exits_expiry ON completion_exits(expires_at);

DO $grant$
DECLARE runtime_name text:=current_setting('clinicflow.runtime_role');
BEGIN
  EXECUTE format('GRANT SELECT,INSERT,UPDATE(command,completed_at),DELETE ON completion_exits TO %I',runtime_name);
END $grant$;
