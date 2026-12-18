-- Run after 010 in a transaction, with an existing dedicated low-privilege role.
CREATE TABLE users (
    id                  UUID PRIMARY KEY,
    username            VARCHAR(64) NOT NULL UNIQUE,
    password_hash       TEXT NOT NULL, -- Argon2id encoded string
    must_change_password BOOLEAN NOT NULL DEFAULT TRUE,
    temporary_password_expires_at TIMESTAMPTZ, -- Issued/resetAt +24h theo12A; bắt buộc khi cấp mật khẩu tạm.
    owner_recovery_code_hash TEXT, -- Chỉ Owner, không chứa khóa mở bản sao.
    owner_recovery_epoch UUID,
    CHECK ((owner_recovery_code_hash IS NULL) = (owner_recovery_epoch IS NULL)),
    display_name        VARCHAR(120) NOT NULL,
    employee_id         UUID UNIQUE REFERENCES employees(id),
    is_active           BOOLEAN NOT NULL DEFAULT TRUE,
    failed_login_count  SMALLINT NOT NULL DEFAULT 0,
    locked_until        TIMESTAMPTZ,
    token_version       INT NOT NULL DEFAULT 1,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (NOT must_change_password OR temporary_password_expires_at IS NOT NULL)
);

CREATE TABLE user_roles (
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_code           VARCHAR(24) NOT NULL
                        CHECK (role_code IN ('OWNER', 'ADMIN', 'TEAM_LEAD')),
    granted_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    granted_by_user_id  UUID,
    PRIMARY KEY (user_id, role_code)
);

CREATE TABLE user_sessions (
    recovery_epoch UUID NOT NULL,
    id                  UUID PRIMARY KEY,
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_sha256        CHAR(64) NOT NULL UNIQUE,
    ip_address          VARCHAR(64),
    user_agent          VARCHAR(255),
    last_seen_at        TIMESTAMPTZ NOT NULL DEFAULT now(), -- Hoạt động người dùng được server chấp nhận; không phải heartbeat nền.
    expires_at          TIMESTAMPTZ NOT NULL,
    revoked_at          TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_user_sessions_active ON user_sessions (token_sha256) WHERE revoked_at IS NULL;

-- 17B. Nhật ký kiểm toán bất biến & Khóa chống gửi lặp (AuditLogs + IdempotencyKeys)
CREATE TABLE audit_logs (
    request_id UUID UNIQUE,
    id                  UUID PRIMARY KEY,
    occurred_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    actor_user_id       UUID REFERENCES users(id),
    actor_kind          VARCHAR(12) NOT NULL DEFAULT 'USER' CHECK (actor_kind IN ('USER', 'SYSTEM')),
    CHECK (actor_kind <> 'SYSTEM' OR actor_user_id IS NULL),
    actor_roles         TEXT[] NOT NULL DEFAULT '{}',
    action_code         VARCHAR(80) NOT NULL,
    entity_type         VARCHAR(64) NOT NULL,
    entity_id           VARCHAR(64) NOT NULL,
    reason              VARCHAR(500),
    before_state        JSONB,
    after_state         JSONB,
    ip_address          VARCHAR(64)
);
CREATE INDEX idx_audit_logs_time   ON audit_logs (occurred_at DESC);
CREATE INDEX idx_audit_logs_entity ON audit_logs (entity_type, entity_id);

-- Khóa quyền sửa/xóa trên audit_logs bằng Trigger bảo vệ tầng CSDL (kể cả khi kết nối chung role)
CREATE OR REPLACE FUNCTION forbid_audit_log_mutation() RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'audit_logs is append-only: % is forbidden', TG_OP;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_immutable_audit_logs
BEFORE UPDATE OR DELETE OR TRUNCATE ON audit_logs
FOR EACH STATEMENT EXECUTE FUNCTION forbid_audit_log_mutation();

CREATE TABLE idempotency_keys (
    recovery_epoch      UUID NOT NULL, -- Scope mới sau restore, không replay intent từ epoch cũ.
    key                 VARCHAR(128) NOT NULL,
    actor_user_id       UUID NOT NULL REFERENCES users(id),
    endpoint            VARCHAR(120) NOT NULL,
    request_sha256      CHAR(64) NOT NULL,
    status_code         SMALLINT NOT NULL,
    response_body       JSONB NOT NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at          TIMESTAMPTZ NOT NULL,
    PRIMARY KEY (recovery_epoch, actor_user_id, key)
);

CREATE UNIQUE INDEX ux_one_owner ON user_roles(role_code) WHERE role_code='OWNER';
CREATE UNIQUE INDEX ux_user_login ON users(lower(username));
ALTER TABLE user_roles ADD CONSTRAINT fk_role_grantor FOREIGN KEY (granted_by_user_id) REFERENCES users(id);
ALTER TABLE employees ADD FOREIGN KEY (monitor_limit_approved_by) REFERENCES users(id);
ALTER TABLE station_device_assignments ADD FOREIGN KEY (assigned_by_user_id) REFERENCES users(id);
ALTER TABLE station_device_assignments ADD FOREIGN KEY (unassigned_by_user_id) REFERENCES users(id);
ALTER TABLE clinic_operational_state ADD FOREIGN KEY (updated_by_user_id) REFERENCES users(id);
ALTER TABLE clinic_operational_state ADD FOREIGN KEY (recovery_reviewed_by_user_id) REFERENCES users(id);
ALTER TABLE procedure_versions ADD FOREIGN KEY (approved_by_user_id) REFERENCES users(id);
ALTER TABLE service_packages ADD FOREIGN KEY (approved_by_user_id) REFERENCES users(id);
ALTER TABLE diagnosis_codes ADD FOREIGN KEY (approved_by_user_id) REFERENCES users(id);
ALTER TABLE scheduling_policies ADD FOREIGN KEY (approved_by_user_id) REFERENCES users(id);
ALTER TABLE employee_qualifications ADD FOREIGN KEY (approved_by_user_id) REFERENCES users(id);

DO $permissions$
DECLARE
  runtime_name text := current_setting('clinicflow.runtime_role');
  ns text := current_schema();
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname=runtime_name AND NOT rolsuper AND NOT rolcreatedb
       AND NOT rolcreaterole AND NOT rolreplication AND NOT rolbypassrls)
     OR runtime_name = current_user OR pg_has_role(runtime_name, current_user, 'MEMBER')
     OR has_schema_privilege(runtime_name, ns, 'CREATE') THEN
    RAISE EXCEPTION 'dedicated runtime role required';
  END IF;
  EXECUTE format('GRANT USAGE ON SCHEMA %I TO %I',ns,runtime_name);
  REVOKE ALL ON audit_logs FROM PUBLIC;
  EXECUTE format('REVOKE ALL ON audit_logs FROM %I',runtime_name);
  EXECUTE format('GRANT SELECT,INSERT ON audit_logs TO %I',runtime_name);
  IF has_table_privilege(runtime_name,'audit_logs','UPDATE,DELETE,TRUNCATE,TRIGGER,REFERENCES') THEN
    RAISE EXCEPTION 'unexpected inherited audit privileges';
  END IF;
  EXECUTE format('GRANT SELECT,INSERT,UPDATE ON users,user_sessions,idempotency_keys,
    beds,machines,station_device_assignments,employees,employee_qualifications,procedures,procedure_versions,
    service_packages,scheduling_policies,diagnosis_codes TO %I',runtime_name);
  EXECUTE format('GRANT SELECT,INSERT,DELETE ON user_roles,service_package_items TO %I',runtime_name);
  EXECUTE format('GRANT SELECT,UPDATE ON clinic_operational_state TO %I',runtime_name);
END $permissions$;

-- DESK-ROLES-20261218: on existing 020 installations apply just this block in a maintenance transaction.
DO $desk_roles$
BEGIN
  LOCK TABLE users, user_roles, user_sessions IN ACCESS EXCLUSIVE MODE;
  IF EXISTS (SELECT FROM pg_constraint WHERE conrelid='user_roles'::regclass
             AND conname='user_roles_role_code_check' AND pg_get_constraintdef(oid) LIKE '%FRONT_DESK%') THEN
    UPDATE user_sessions SET revoked_at=clock_timestamp() WHERE revoked_at IS NULL;
    UPDATE users u SET is_active=false, token_version=token_version+1, updated_at=clock_timestamp()
      WHERE NOT EXISTS (SELECT FROM user_roles r WHERE r.user_id=u.id AND r.role_code IN ('OWNER','ADMIN','TEAM_LEAD'));
    DELETE FROM user_roles WHERE role_code NOT IN ('OWNER','ADMIN','TEAM_LEAD');
    ALTER TABLE user_roles DROP CONSTRAINT user_roles_role_code_check;
    ALTER TABLE user_roles ADD CONSTRAINT user_roles_role_code_check CHECK (role_code IN ('OWNER','ADMIN','TEAM_LEAD'));
  END IF;
END $desk_roles$;
