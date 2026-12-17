-- Run once in the caller's transaction, following 001_extensions.
-- A verified new installation supplies both IDs with transaction-local settings.
CREATE TABLE beds (
    id                  UUID PRIMARY KEY,
    code                VARCHAR(32) NOT NULL UNIQUE,
    display_name        VARCHAR(100) NOT NULL,
    station_kind        VARCHAR(20) NOT NULL CHECK (station_kind IN ('TREATMENT_BED', 'EXAM_DESK')),
    room_zone           VARCHAR(64) NOT NULL DEFAULT 'MAIN',
    sort_order          INT NOT NULL DEFAULT 0,
    admin_status        VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
                        CHECK (admin_status IN ('ACTIVE', 'DRAINING', 'MAINTENANCE', 'RETIRED')),
    operational_status  VARCHAR(20) NOT NULL DEFAULT 'READY'
                        CHECK (operational_status IN ('READY', 'RESERVED', 'IN_TREATMENT', 'CLEANING')),
    last_cleaned_at     TIMESTAMPTZ,
    version             INT NOT NULL DEFAULT 1,
    retired_at          TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Máy điện châm & Thiết bị điều trị
CREATE TABLE machines (
    current_bed_id UUID REFERENCES beds(id),
    storage_zone VARCHAR(64), -- Storage when unmounted. Never a bed assignment.
    id                  UUID PRIMARY KEY,
    code                VARCHAR(32) NOT NULL UNIQUE,
    display_name        VARCHAR(100) NOT NULL,
    device_type         VARCHAR(32) NOT NULL,
    mobility_mode       VARCHAR(24) NOT NULL DEFAULT 'FIXED_TO_STATION'
                        CHECK (mobility_mode IN ('FIXED_TO_STATION', 'PORTABLE_POOL')),
    admin_status        VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
                        CHECK (admin_status IN ('ACTIVE', 'MAINTENANCE', 'RETIRED')),
    version             INT NOT NULL DEFAULT 1,
    retired_at          TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Lịch sử gắn / tháo / thay thế máy trên giường (StationDeviceAssignment)
CREATE TABLE station_device_assignments (
    id                  UUID PRIMARY KEY,
    bed_id              UUID NOT NULL REFERENCES beds(id),
    machine_id          UUID NOT NULL REFERENCES machines(id),
    effective_range     TSTZRANGE NOT NULL,
    assignment_reason   VARCHAR(255) NOT NULL DEFAULT 'INITIAL_MOUNT',
    assigned_by_user_id UUID,
    unassigned_by_user_id UUID,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    -- Ngăn 1 máy gắn cố định cho 2 giường chồng lấn thời gian
    CONSTRAINT ex_machine_single_station
        EXCLUDE USING gist (machine_id WITH =, effective_range WITH &&),
    CONSTRAINT ex_bed_single_machine
        EXCLUDE USING gist (bed_id WITH =, effective_range WITH &&),
    CONSTRAINT chk_assignment_range CHECK (NOT lower_inf(effective_range) AND NOT isempty(effective_range) AND lower_inc(effective_range) AND NOT upper_inc(effective_range))
);

-- 4. Nhân sự chuyên môn độc lập tài khoản. Ghi đúng người phục vụ khi điều phối xác nhận thay.
CREATE TABLE employees (
    inactive_at TIMESTAMPTZ,
    id                  UUID PRIMARY KEY,
    code                VARCHAR(32) NOT NULL UNIQUE,
    full_name           VARCHAR(120) NOT NULL,
    job_title           VARCHAR(80) NOT NULL,
    can_examine         BOOLEAN NOT NULL DEFAULT FALSE,
    can_treat_on_bed    BOOLEAN NOT NULL DEFAULT TRUE,
    max_concurrent_monitored_beds INT CHECK (max_concurrent_monitored_beds >= 0),
    monitor_limit_approved_by UUID,
    monitor_limit_approved_at TIMESTAMPTZ,
    CHECK (num_nonnulls(max_concurrent_monitored_beds, monitor_limit_approved_by, monitor_limit_approved_at) IN (0, 3)),
    duty_status         VARCHAR(20) NOT NULL DEFAULT 'OFF_DUTY'
                        CHECK (duty_status IN ('ON_DUTY', 'ON_BREAK', 'OFF_DUTY')),
    pending_duty_status VARCHAR(20) CHECK (pending_duty_status IN ('ON_BREAK', 'OFF_DUTY')),
    duty_updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    employment_status   VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
                        CHECK (employment_status IN ('ACTIVE', 'INACTIVE')),
    version             INT NOT NULL DEFAULT 1,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Danh mục Thủ thuật & Phiên bản bất biến (Procedure + ProcedureVersion)
CREATE TABLE procedures (
    id                  UUID PRIMARY KEY,
    code                VARCHAR(32) NOT NULL UNIQUE, -- 'ELECTRO_ACUPUNCTURE', 'MOXIBUSTION', 'MASSAGE'
    display_name        VARCHAR(120) NOT NULL,
    -- Nhu cầu máy nằm trong phiên bản thủ thuật, không ghi đè bản đã duyệt.
    active_version_id   UUID,
    status              VARCHAR(20) NOT NULL DEFAULT 'DRAFT'
                        CHECK (status IN ('DRAFT', 'ACTIVE', 'RETIRED')),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE procedure_versions (
    display_name VARCHAR(120) NOT NULL,
    row_version INT NOT NULL DEFAULT 1 CHECK (row_version > 0),
    ended_at TIMESTAMPTZ,
    id                  UUID PRIMARY KEY,
    procedure_id        UUID NOT NULL REFERENCES procedures(id),
    version_no          INT NOT NULL CHECK (version_no > 0),
    required_device_type VARCHAR(32), -- NULL cho quy trình trực tiếp. Loại máy theo dữ liệu danh mục.
    -- Mỗi bước có stepOrder, stepKind (DIRECT, SETUP_DIRECT, MACHINE_RUN, CLOSEOUT),
    -- durationMinutes và allowCloseoutHandoff. Suy kỹ năng từ loại bước và procedure_id.
    steps_definition    JSONB NOT NULL,
    total_minutes       INT NOT NULL CHECK (total_minutes > 0),
    approved_by_user_id UUID,
    approved_at         TIMESTAMPTZ,
    status              VARCHAR(20) NOT NULL DEFAULT 'DRAFT'
                        CHECK (status IN ('DRAFT', 'ACTIVE', 'SUPERSEDED', 'RETIRED')),
    UNIQUE (procedure_id, version_no),
    UNIQUE (procedure_id, id),
    CHECK (status IN ('DRAFT','RETIRED') OR (approved_by_user_id IS NOT NULL AND approved_at IS NOT NULL)),
    CONSTRAINT chk_steps_non_empty CHECK (jsonb_typeof(steps_definition) = 'array' AND jsonb_array_length(steps_definition) >= 1)
);
CREATE UNIQUE INDEX ux_active_procedure_version ON procedure_versions(procedure_id) WHERE status = 'ACTIVE';
ALTER TABLE procedures ADD CONSTRAINT fk_procedure_active_version
    FOREIGN KEY (id, active_version_id) REFERENCES procedure_versions(procedure_id, id);
-- Bảng con: Chứng chỉ kỹ năng theo từng nhân viên - từng thủ thuật
CREATE TABLE employee_qualifications (
    employee_id         UUID NOT NULL REFERENCES employees(id),
    procedure_id        UUID NOT NULL REFERENCES procedures(id),
    can_perform_direct  BOOLEAN NOT NULL DEFAULT FALSE,
    can_perform_setup   BOOLEAN NOT NULL DEFAULT FALSE,
    can_monitor         BOOLEAN NOT NULL DEFAULT FALSE,
    can_perform_closeout BOOLEAN NOT NULL DEFAULT FALSE,
    approved_by_user_id UUID NOT NULL,
    approved_at         TIMESTAMPTZ NOT NULL,
    valid_from          TIMESTAMPTZ NOT NULL DEFAULT now(),
    valid_to            TIMESTAMPTZ,
    PRIMARY KEY (employee_id, procedure_id, valid_from),
    CHECK (valid_to IS NULL OR valid_to > valid_from),
    CHECK (can_perform_direct OR can_perform_setup OR can_monitor OR can_perform_closeout),
    CONSTRAINT ex_qualification_period EXCLUDE USING gist (
        employee_id WITH =, procedure_id WITH =,
        tstzrange(valid_from, valid_to, '[)') WITH &&
    )
);

-- 6. Danh mục 7 Gói dịch vụ chuẩn & mở rộng (ServicePackage)
CREATE TABLE service_packages (
    ended_at TIMESTAMPTZ,
    id                  UUID PRIMARY KEY,
    code                VARCHAR(32) NOT NULL, -- 'PKG_E', 'PKG_C', 'PKG_M', 'PKG_EC', 'PKG_EM', 'PKG_CM', 'PKG_ECM'
    display_name        VARCHAR(150) NOT NULL,
    default_sessions    INT CHECK (default_sessions > 0), -- Gợi ý, có thể chưa xác định khi soạn.
    default_sequence_mode VARCHAR(16) NOT NULL DEFAULT 'FIXED'
                        CHECK (default_sequence_mode IN ('FIXED', 'FLEXIBLE')),
    concurrent_pairs    JSONB NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(concurrent_pairs) = 'array'),
    status              VARCHAR(20) NOT NULL DEFAULT 'DRAFT'
                        CHECK (status IN ('DRAFT', 'ACTIVE', 'SUPERSEDED', 'RETIRED')),
    approved_by_user_id UUID,
    approved_at         TIMESTAMPTZ,
    version             INT NOT NULL DEFAULT 1 CHECK (version > 0),
    row_version         INT NOT NULL DEFAULT 1 CHECK (row_version > 0),
    UNIQUE (code, version),
    sort_order          INT NOT NULL DEFAULT 0,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (status NOT IN ('ACTIVE','SUPERSEDED') OR (approved_by_user_id IS NOT NULL AND approved_at IS NOT NULL))
);
CREATE UNIQUE INDEX ux_active_package_code ON service_packages(code) WHERE status = 'ACTIVE';
CREATE TABLE service_package_items (
    package_id          UUID NOT NULL REFERENCES service_packages(id),
    procedure_id        UUID NOT NULL REFERENCES procedures(id),
    default_order       INT NOT NULL CHECK (default_order >= 1),
    PRIMARY KEY (package_id, default_order) -- Một thủ thuật có thể lặp ở hai vị trí.
);

-- 7. Chính sách điều phối có phiên bản (SchedulingPolicy)
CREATE TABLE scheduling_policies (
    retired_at TIMESTAMPTZ,
    row_version INT NOT NULL DEFAULT 1 CHECK (row_version > 0),
    ended_at TIMESTAMPTZ,
    id                              UUID PRIMARY KEY,
    version_no                      INT NOT NULL CHECK (version_no > 0) UNIQUE,
    initial_exam_minutes            INT NOT NULL CHECK (initial_exam_minutes > 0),
    bed_inter_procedure_minutes     INT NOT NULL CHECK (bed_inter_procedure_minutes >= 1),
    bed_cleanup_turnover_minutes    INT NOT NULL CHECK (bed_cleanup_turnover_minutes > 0),
    staff_transition_minutes        INT NOT NULL CHECK (staff_transition_minutes >= 0),
    portable_machine_move_minutes   INT NOT NULL CHECK (portable_machine_move_minutes >= 1),
    -- Trần giám sát thuộc employees, không lấy mặc định toàn cơ sở.
    concurrent_pairs                JSONB NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(concurrent_pairs) = 'array'),
    default_sequence_mode           VARCHAR(16) NOT NULL DEFAULT 'FIXED'
                                    CHECK (default_sequence_mode IN ('FIXED', 'FLEXIBLE')),
    search_budget_ms                INT NOT NULL DEFAULT 250 CHECK (search_budget_ms BETWEEN 50 AND 2000),
    online_horizon_minutes         INT NOT NULL DEFAULT 120 CHECK (online_horizon_minutes > 0),
    max_candidate_evaluations       INT NOT NULL DEFAULT 10000 CHECK (max_candidate_evaluations > 0),
    max_procedure_uses              INT NOT NULL CHECK (max_procedure_uses > 0),
    procedure_return_days           INT NOT NULL CHECK (procedure_return_days > 0),
    diagnosis_review_after_sessions INT NOT NULL CHECK (diagnosis_review_after_sessions > 0),
    is_active                       BOOLEAN NOT NULL DEFAULT FALSE,
    approved_by_user_id             UUID,
    approved_at                     TIMESTAMPTZ,
    created_at                      TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (NOT is_active OR (approved_by_user_id IS NOT NULL AND approved_at IS NOT NULL))
);
CREATE UNIQUE INDEX ux_one_active_policy ON scheduling_policies ((is_active)) WHERE is_active;
-- Seed clinical records ở DRAFT/inactive; sau 020 tạo tài khoản/role để Medical Lead approve.
-- Không dùng approved_by giả hoặc active fallback khi chưa có policy được duyệt.

-- 8. Trạng thái vận hành tức thời của Quầy & Bàn điều phối (Singleton Row id = 1)
CREATE TABLE clinic_operational_state (
    calendar_version INT NOT NULL DEFAULT 1 CHECK (calendar_version > 0),
    id                          SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    dataset_id                  UUID NOT NULL, -- 63A. Migration 010 nhận ID khi tạo mới, giữ nguyên qua cài lại và restore.
    intake_gate_status          VARCHAR(16) NOT NULL DEFAULT 'PAUSED'
                                CHECK (intake_gate_status IN ('OPEN', 'PAUSED')),
    dispatch_mode               VARCHAR(20) NOT NULL DEFAULT 'RECOMMEND_ONLY'
                                CHECK (dispatch_mode IN ('RECOMMEND_ONLY', 'AUTO_ASSIGN')),
    tie_break_mode              VARCHAR(16) NOT NULL CHECK (tie_break_mode IN ('CONTINUITY','BALANCE_LOAD')),
    wait_alert_bypasses         INT NOT NULL CHECK (wait_alert_bypasses > 0),
    wait_alert_minutes          INT NOT NULL CHECK (wait_alert_minutes > 0),
    overdue_reminder_minutes    INT NOT NULL CHECK (overdue_reminder_minutes > 0),
    sequence_mode_override      VARCHAR(16) CHECK (sequence_mode_override IN ('FIXED', 'FLEXIBLE')),
    -- Bản Windows chỉ sử dụng màn hình trung tâm, không có công tắc cá nhân.
    -- Calendar/active snapshot có schema Application; không thêm bảng ca.
    operating_calendar          JSONB NOT NULL DEFAULT '{"timezone":"Asia/Ho_Chi_Minh","cutoffBeforeEndMinutes":20,"windows":[{"code":"AM","start":"07:30","end":"11:30"},{"code":"PM","start":"13:30","end":"17:00"}]}',
    active_window_key           VARCHAR(48), -- YYYY-MM-DD/AM; không kế thừa OPEN qua ca/ngày.
    active_window_snapshot     JSONB, -- start/end/cutoff/calendarVersion/openedAt/openedBy/extension{until,reason,approvedBy,approvedAt}
    recovery_epoch             UUID NOT NULL, -- Bootstrap cấp lúc khởi tạo/restore; restart thường giữ nguyên.
    recovery_review_required   BOOLEAN NOT NULL DEFAULT FALSE,
    auto_resume_required        BOOLEAN NOT NULL DEFAULT FALSE,
    backup_min_free_gb          INT CHECK (backup_min_free_gb > 0), -- cấu hình khi bàn giao
    backup_config_version       INT NOT NULL DEFAULT 1 CHECK (backup_config_version > 0),
    restored_as_of             TIMESTAMPTZ,
    recovery_reviewed_at        TIMESTAMPTZ,
    recovery_reviewed_by_user_id UUID, -- FK bổ sung sau users trong020.
    board_revision              BIGINT NOT NULL DEFAULT 1,
    config_version              INT NOT NULL DEFAULT 1,
    updated_by_user_id          UUID,
    updated_at                  TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (jsonb_typeof(operating_calendar) = 'object'),
    CHECK (intake_gate_status <> 'OPEN' OR (active_window_key IS NOT NULL AND active_window_snapshot IS NOT NULL))
);
-- Danh mục mã bệnh do phòng khám quản lý; không tự sinh/đảo mã để đổi kết quả bảo hiểm.
CREATE TABLE diagnosis_codes (
    ended_at TIMESTAMPTZ,
    id                  UUID PRIMARY KEY,
    code                VARCHAR(64) NOT NULL,
    display_name        VARCHAR(200) NOT NULL,
    status              VARCHAR(16) NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'ACTIVE', 'SUPERSEDED', 'RETIRED')),
    approved_by_user_id UUID,
    approved_at         TIMESTAMPTZ,
    version             INT NOT NULL DEFAULT 1 CHECK (version > 0),
    row_version         INT NOT NULL DEFAULT 1 CHECK (row_version > 0),
    UNIQUE (code, version),
    retired_at          TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (status NOT IN ('ACTIVE','SUPERSEDED') OR (approved_by_user_id IS NOT NULL AND approved_at IS NOT NULL))
);
CREATE UNIQUE INDEX ux_active_diagnosis_code ON diagnosis_codes(code) WHERE status = 'ACTIVE';
INSERT INTO clinic_operational_state
  (dataset_id, recovery_epoch, tie_break_mode, wait_alert_bypasses, wait_alert_minutes, overdue_reminder_minutes)
VALUES (current_setting('clinicflow.dataset_id')::uuid, current_setting('clinicflow.recovery_epoch')::uuid,
        'CONTINUITY', 2, 30, 2);

CREATE FUNCTION protect_dataset() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' OR NEW.dataset_id IS DISTINCT FROM OLD.dataset_id THEN
    RAISE EXCEPTION 'dataset identity is immutable' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER preserve_binding BEFORE UPDATE OF dataset_id OR DELETE ON clinic_operational_state
  FOR EACH ROW EXECUTE FUNCTION protect_dataset();

-- Published content may only be superseded or retired. Keep its approval and data.
CREATE FUNCTION protect_published_content() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' OR NEW.id <> OLD.id OR OLD.ended_at IS NOT NULL THEN
    RAISE EXCEPTION 'immutable revision' USING ERRCODE = '23514';
  END IF;
  IF OLD.approved_at IS NOT NULL AND (
       NEW.ended_at IS NULL OR NEW.ended_at < OLD.approved_at
       OR (to_jsonb(NEW) - ARRAY['ended_at','status','is_active','row_version','retired_at'])
       IS DISTINCT FROM
          (to_jsonb(OLD) - ARRAY['ended_at','status','is_active','row_version','retired_at'])
       OR COALESCE(to_jsonb(NEW)->>'status','SUPERSEDED') NOT IN ('SUPERSEDED','RETIRED')
       OR COALESCE(to_jsonb(NEW)->>'is_active','false') <> 'false') THEN
    RAISE EXCEPTION 'published content is immutable' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END $$;

ALTER TABLE procedure_versions ADD CHECK ((approved_at IS NULL) = (approved_by_user_id IS NULL));
CREATE TRIGGER protect_procedure_versions BEFORE UPDATE OR DELETE ON procedure_versions
  FOR EACH ROW EXECUTE FUNCTION protect_published_content();
ALTER TABLE service_packages ADD CHECK ((approved_at IS NULL) = (approved_by_user_id IS NULL));
CREATE TRIGGER protect_service_packages BEFORE UPDATE OR DELETE ON service_packages
  FOR EACH ROW EXECUTE FUNCTION protect_published_content();
ALTER TABLE scheduling_policies ADD CHECK ((approved_at IS NULL) = (approved_by_user_id IS NULL));
CREATE TRIGGER protect_scheduling_policies BEFORE UPDATE OR DELETE ON scheduling_policies
  FOR EACH ROW EXECUTE FUNCTION protect_published_content();
ALTER TABLE diagnosis_codes ADD CHECK ((approved_at IS NULL) = (approved_by_user_id IS NULL));
CREATE TRIGGER protect_diagnosis_codes BEFORE UPDATE OR DELETE ON diagnosis_codes
  FOR EACH ROW EXECUTE FUNCTION protect_published_content();

CREATE FUNCTION protect_published_items() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.package_id <> OLD.package_id THEN
    RAISE EXCEPTION 'immutable package reference' USING ERRCODE = '23514';
  END IF;
  PERFORM 1 FROM service_packages WHERE id = COALESCE(NEW.package_id, OLD.package_id)
    AND status='DRAFT' FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'immutable package' USING ERRCODE = '23514';
  END IF;
  RETURN COALESCE(NEW, OLD);
END $$;
CREATE TRIGGER preserve_items BEFORE INSERT OR UPDATE OR DELETE ON service_package_items
  FOR EACH ROW EXECUTE FUNCTION protect_published_items();
