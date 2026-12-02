# 02. Database Low-Level Design (LLD) — Thiết Kế Chi Tiết Cơ Sở Dữ Liệu PostgreSQL 18

| Thuộc tính | Chi tiết |
| --- | --- |
| **Mã tài liệu** | `ARCH-LLD-DB-001` (`v1.1`, 01/12/2026, bản sửa chờ review; chưa chạy migration) |
| **Hệ quản trị CSDL** | **PostgreSQL 18.x** (Bắt buộc bật `btree_gist` và `pg_trgm`) |
| **Quy mô mô hình** | **26 bảng vật lý**: resources-catalog 12, clinical-operations 9, identity-audit-reporting 5; manifest mục 4 là nguồn đếm migration/restore. Không xóa vật lý lịch sử đã sử dụng. |
| **Múi giờ lưu trữ** | Toàn bộ cột thời gian dùng `TIMESTAMPTZ` (lưu UTC, tầng hiển thị/báo cáo quy đổi theo `Asia/Ho_Chi_Minh`) |

---

## 1. Sơ Đồ Quan Hệ Thực Thể Vật Lý (Physical ERD)

```mermaid
erDiagram
  BEDS ||--o{ STATION_DEVICE_ASSIGNMENTS : "default_station"
  MACHINES ||--o{ STATION_DEVICE_ASSIGNMENTS : "mounted_as"
  EMPLOYEES ||--o{ EMPLOYEE_QUALIFICATIONS : "certified_for"
  PROCEDURES ||--o{ EMPLOYEE_QUALIFICATIONS : "requires"
  PROCEDURES ||--|{ PROCEDURE_VERSIONS : "immutable_versions"
  SERVICE_PACKAGES ||--|{ SERVICE_PACKAGE_ITEMS : "contains"
  PROCEDURES ||--o{ SERVICE_PACKAGE_ITEMS : "part_of"

  PATIENTS ||--o{ TREATMENT_COURSES : "enrolls"
  DIAGNOSIS_CODES ||--o{ PATIENT_DIAGNOSES : "confirmed_code"
  PATIENTS ||--o{ PATIENT_DIAGNOSES : "diagnosis_history"
  PATIENT_DIAGNOSES ||--o{ VISITS : "clinical_snapshot"
  PATIENTS ||--o{ VISITS : "checks_in"
  TREATMENT_COURSES ||--o{ VISITS : "session_visits"
  TREATMENT_COURSES ||--o| INITIAL_EXAMINATIONS : "first_visit_exam"
  VISITS ||--o| INITIAL_EXAMINATIONS : "examined_in"
  BEDS ||--o{ INITIAL_EXAMINATIONS : "exam_desk"
  EMPLOYEES ||--o{ INITIAL_EXAMINATIONS : "examiner"
  VISITS ||--o{ TREATMENT_ORDERS : "prescribed"
  SERVICE_PACKAGES ||--o{ TREATMENT_ORDERS : "selected_package"

  VISITS ||--o{ TREATMENT_SESSIONS : "allocated_to"
  TREATMENT_ORDERS ||--o{ TREATMENT_SESSIONS : "executes_order"
  BEDS ||--o{ TREATMENT_SESSIONS : "occupied_bed"
  EMPLOYEES ||--o{ TREATMENT_SESSIONS : "primary_employee"
  SCHEDULING_POLICIES ||--o{ TREATMENT_SESSIONS : "governed_by"

  TREATMENT_SESSIONS ||--|{ TREATMENT_SESSION_STEPS : "decomposed_into"
  PROCEDURE_VERSIONS ||--o{ TREATMENT_SESSION_STEPS : "step_definition"
  EMPLOYEES ||--o{ TREATMENT_SESSION_STEPS : "direct_or_monitor"
  MACHINES ||--o{ TREATMENT_SESSION_STEPS : "uses_machine"

  TREATMENT_SESSIONS ||--o{ RESOURCE_RESERVATIONS : "locks_ranges"
  INITIAL_EXAMINATIONS ||--o{ RESOURCE_RESERVATIONS : "locks_exam_desk"

  USERS ||--o{ USER_ROLES : "assigned"
  USERS ||--o{ USER_SESSIONS : "active_cookies"
  EMPLOYEES |o--o| USERS : "optional_staff_link"
  USERS ||--o{ AUDIT_LOGS : "actor"
```

---

## 2. Đặc Tả DDL Cuối Cùng Theo Module

Đây là blueprint theo nhóm ownership, không phải một file SQL để chạy từ trên xuống. Migration phải dùng thứ tự mục 4: IAM trước patient_diagnoses có FK users; reservation khám tồn tại trước khi thêm liên kết session. DDL chưa được thực thi trên PostgreSQL.

### 2.1. Extensions & Kiểu Dữ Liệu Cơ Sở (`001_extensions.sql`)

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
```

> **Quy ước Khóa chính:** Toàn bộ ID chính dùng `UUID` sinh theo chuẩn **UUIDv7** (sắp xếp tăng dần theo thời gian ngay tại tầng ứng dụng Node.js) giúp B-Tree index trên PostgreSQL đạt hiệu năng ghi tuần tự tương đương `BIGSERIAL` mà không lộ số thứ tự tuần tự qua URL.

---

### 2.2. Module 1: `resources-catalog` (Nguồn Lực Động, Thủ Thuật, Gói & Chính Sách)

```sql
-- 1. Giường điều trị & Bàn khám ban đầu (Seed: G01..G09 + EXAM-01; mở rộng N bất kỳ)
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
    id                  UUID PRIMARY KEY,
    code                VARCHAR(32) NOT NULL UNIQUE,
    display_name        VARCHAR(100) NOT NULL,
    device_type         VARCHAR(32) NOT NULL DEFAULT 'ELECTRO_ACUPUNCTURE',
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
    CONSTRAINT chk_assignment_range CHECK (NOT isempty(effective_range) AND lower_inc(effective_range) AND NOT upper_inc(effective_range))
);

-- 4. Nhân sự chuyên môn & Trạng thái trực thực tế (Độc lập với tài khoản; có thể gắn tùy chọn tài khoản PRACTITIONER cho Mobile)
CREATE TABLE employees (
    id                  UUID PRIMARY KEY,
    code                VARCHAR(32) NOT NULL UNIQUE,
    full_name           VARCHAR(120) NOT NULL,
    job_title           VARCHAR(80) NOT NULL,
    can_examine         BOOLEAN NOT NULL DEFAULT FALSE,
    can_treat_on_bed    BOOLEAN NOT NULL DEFAULT TRUE,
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
    requires_machine    BOOLEAN NOT NULL DEFAULT FALSE,
    required_device_type VARCHAR(32),
    active_version_id   UUID,
    status              VARCHAR(20) NOT NULL DEFAULT 'DRAFT'
                        CHECK (status IN ('DRAFT', 'ACTIVE', 'RETIRED')),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE procedure_versions (
    id                  UUID PRIMARY KEY,
    procedure_id        UUID NOT NULL REFERENCES procedures(id),
    version_no          INT NOT NULL,
    -- Mảng JSONB có cấu trúc chặt chẽ: [{stepOrder, stepKind: 'SETUP_DIRECT'|'MACHINE_RUN'|'CLOSEOUT'|'DIRECT', durationMinutes, allowCloseoutHandoff}]
    steps_definition    JSONB NOT NULL,
    total_minutes       INT NOT NULL CHECK (total_minutes > 0),
    approved_by_user_id UUID,
    approved_at         TIMESTAMPTZ,
    status              VARCHAR(20) NOT NULL DEFAULT 'DRAFT'
                        CHECK (status IN ('DRAFT', 'ACTIVE', 'SUPERSEDED')),
    UNIQUE (procedure_id, version_no),
    UNIQUE (procedure_id, id),
    CHECK (status = 'DRAFT' OR (approved_by_user_id IS NOT NULL AND approved_at IS NOT NULL)),
    CONSTRAINT chk_steps_non_empty CHECK (jsonb_typeof(steps_definition) = 'array' AND jsonb_array_length(steps_definition) >= 1)
);
ALTER TABLE procedures ADD CONSTRAINT fk_procedure_active_version
    FOREIGN KEY (id, active_version_id) REFERENCES procedure_versions(procedure_id, id);

-- Bảng con: Chứng chỉ kỹ năng theo từng nhân viên - từng thủ thuật
CREATE TABLE employee_qualifications (
    employee_id         UUID NOT NULL REFERENCES employees(id),
    procedure_id        UUID NOT NULL REFERENCES procedures(id),
    can_perform_setup   BOOLEAN NOT NULL DEFAULT TRUE,
    can_perform_closeout BOOLEAN NOT NULL DEFAULT TRUE,
    approved_by_user_id UUID,
    valid_from          TIMESTAMPTZ NOT NULL DEFAULT now(),
    valid_to            TIMESTAMPTZ,
    PRIMARY KEY (employee_id, procedure_id)
);

-- 6. Danh mục 7 Gói dịch vụ chuẩn & mở rộng (ServicePackage)
CREATE TABLE service_packages (
    id                  UUID PRIMARY KEY,
    code                VARCHAR(32) NOT NULL UNIQUE, -- 'PKG_E', 'PKG_C', 'PKG_M', 'PKG_EC', 'PKG_EM', 'PKG_CM', 'PKG_ECM'
    display_name        VARCHAR(150) NOT NULL,
    default_sequence_mode VARCHAR(16) NOT NULL DEFAULT 'FLEXIBLE'
                        CHECK (default_sequence_mode IN ('FIXED', 'FLEXIBLE')),
    allow_concurrent_moxibustion BOOLEAN NOT NULL DEFAULT FALSE,
    status              VARCHAR(20) NOT NULL DEFAULT 'DRAFT'
                        CHECK (status IN ('DRAFT', 'ACTIVE', 'RETIRED')),
    approved_by_user_id UUID,
    approved_at         TIMESTAMPTZ,
    version             INT NOT NULL DEFAULT 1,
    sort_order          INT NOT NULL DEFAULT 0,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (status <> 'ACTIVE' OR (approved_by_user_id IS NOT NULL AND approved_at IS NOT NULL))
);

CREATE TABLE service_package_items (
    package_id          UUID NOT NULL REFERENCES service_packages(id),
    procedure_id        UUID NOT NULL REFERENCES procedures(id),
    default_order       INT NOT NULL CHECK (default_order >= 1),
    PRIMARY KEY (package_id, procedure_id)
);

-- 7. Chính sách điều phối có phiên bản (SchedulingPolicy)
CREATE TABLE scheduling_policies (
    id                              UUID PRIMARY KEY,
    version_no                      INT NOT NULL UNIQUE,
    initial_exam_minutes            INT NOT NULL DEFAULT 5 CHECK (initial_exam_minutes > 0),
    bed_inter_procedure_minutes     INT NOT NULL DEFAULT 1 CHECK (bed_inter_procedure_minutes >= 0),
    bed_cleanup_turnover_minutes    INT NOT NULL DEFAULT 2 CHECK (bed_cleanup_turnover_minutes >= 2),
    staff_transition_minutes        INT NOT NULL DEFAULT 1 CHECK (staff_transition_minutes >= 0),
    portable_machine_move_minutes   INT NOT NULL DEFAULT 1 CHECK (portable_machine_move_minutes >= 0),
    max_concurrent_monitored_beds   INT NOT NULL DEFAULT 3 CHECK (max_concurrent_monitored_beds >= 1),
    allow_concurrent_moxibustion    BOOLEAN NOT NULL DEFAULT FALSE, -- Mặc định cứng Scenario A
    default_sequence_mode           VARCHAR(16) NOT NULL DEFAULT 'FLEXIBLE'
                                    CHECK (default_sequence_mode IN ('FIXED', 'FLEXIBLE')),
    search_budget_ms                INT NOT NULL DEFAULT 250 CHECK (search_budget_ms BETWEEN 50 AND 2000),
    online_horizon_minutes         INT NOT NULL DEFAULT 120 CHECK (online_horizon_minutes > 0),
    max_candidate_evaluations       INT NOT NULL DEFAULT 10000 CHECK (max_candidate_evaluations > 0),
    max_procedure_uses              INT NOT NULL DEFAULT 21 CHECK (max_procedure_uses BETWEEN 1 AND 21),
    procedure_return_days           INT NOT NULL DEFAULT 7 CHECK (procedure_return_days >= 7),
    diagnosis_review_after_sessions INT NOT NULL DEFAULT 42 CHECK (diagnosis_review_after_sessions BETWEEN 1 AND 42),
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
    id                          SMALLINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    intake_gate_status          VARCHAR(16) NOT NULL DEFAULT 'OPEN'
                                CHECK (intake_gate_status IN ('OPEN', 'PAUSED')),
    dispatch_mode               VARCHAR(20) NOT NULL DEFAULT 'RECOMMEND_ONLY'
                                CHECK (dispatch_mode IN ('RECOMMEND_ONLY', 'AUTO_ASSIGN')),
    sequence_mode_override      VARCHAR(16) CHECK (sequence_mode_override IN ('FIXED', 'FLEXIBLE')),
    enable_practitioner_mobile  BOOLEAN NOT NULL DEFAULT TRUE, -- Công tắc bật/tắt tính năng Mobile KTV đề xuất khách hàng (DEC-PRODUCT-035)
    board_revision              BIGINT NOT NULL DEFAULT 1,
    config_version              INT NOT NULL DEFAULT 1,
    updated_by_user_id          UUID,
    updated_at                  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Danh mục mã bệnh do phòng khám quản lý; không tự sinh/đảo mã để đổi kết quả bảo hiểm.
CREATE TABLE diagnosis_codes (
    id                  UUID PRIMARY KEY,
    code                VARCHAR(64) NOT NULL UNIQUE,
    display_name        VARCHAR(200) NOT NULL,
    status              VARCHAR(16) NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'ACTIVE', 'RETIRED')),
    approved_by_user_id UUID,
    approved_at         TIMESTAMPTZ,
    version             INT NOT NULL DEFAULT 1,
    retired_at          TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (status <> 'ACTIVE' OR (approved_by_user_id IS NOT NULL AND approved_at IS NOT NULL))
);
```

---

### 2.3. Module 2: `clinical-operations` (Người Bệnh, Liệu Trình, Khám Đầu, Phiên & Khóa GiST)

```sql
-- 9. Hồ sơ Người bệnh tối thiểu (PatientRef — Data Minimization)
CREATE TABLE patients (
    id                  UUID PRIMARY KEY,
    internal_code       VARCHAR(32) NOT NULL UNIQUE, -- VD: 'BN-2611-0001'
    external_ref_code   VARCHAR(64) UNIQUE,          -- Tham chiếu phần mềm ngoài nếu có
    display_name        VARCHAR(120) NOT NULL,
    birth_year          SMALLINT CHECK (birth_year IS NULL OR birth_year BETWEEN 1900 AND 2100),
    gender              VARCHAR(16) CHECK (gender IS NULL OR gender IN ('FEMALE', 'MALE', 'OTHER')),
    phone_normalized    VARCHAR(20),
    notes_operational   VARCHAR(500),                -- Ghi chú vận hành ngắn (VD: người cao tuổi đi xe lăn), cấm ghi bệnh án nhạy cảm
    status              VARCHAR(16) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE')),
    version             INT NOT NULL DEFAULT 1,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_patients_phone_trgm ON patients USING gin (phone_normalized gin_trgm_ops);
CREATE INDEX idx_patients_name_trgm  ON patients USING gin (display_name gin_trgm_ops);

CREATE TABLE patient_diagnoses (
    id                      UUID PRIMARY KEY,
    patient_id              UUID NOT NULL REFERENCES patients(id),
    diagnosis_code_id       UUID NOT NULL REFERENCES diagnosis_codes(id),
    confirmed_by_employee_id UUID NOT NULL REFERENCES employees(id),
    confirmed_by_user_id    UUID NOT NULL REFERENCES users(id),
    effective_from          TIMESTAMPTZ NOT NULL,
    effective_to            TIMESTAMPTZ,
    reason                  VARCHAR(500) NOT NULL,
    source_ref              VARCHAR(120),
    supersedes_id           UUID REFERENCES patient_diagnoses(id),
    version                 INT NOT NULL DEFAULT 1,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (patient_id, id),
    CHECK (effective_to IS NULL OR effective_to > effective_from)
);

-- 10. Liệu trình điều trị (TreatmentCourse)
CREATE TABLE treatment_courses (
    id                  UUID PRIMARY KEY,
    patient_id          UUID NOT NULL REFERENCES patients(id),
    course_no           INT NOT NULL CHECK (course_no >= 1),
    default_package_id  UUID REFERENCES service_packages(id),
    total_sessions      INT CHECK (total_sessions >= 1),
    completed_sessions  INT NOT NULL DEFAULT 0 CHECK (completed_sessions >= 0),
    initial_exam_done   BOOLEAN NOT NULL DEFAULT FALSE,
    last_primary_employee_id UUID REFERENCES employees(id), -- Phục vụ ưu tiên Continuity (DEC-PRODUCT-002/029)
    status              VARCHAR(24) NOT NULL DEFAULT 'PENDING_INITIAL_EXAM'
                        CHECK (status IN ('PENDING_INITIAL_EXAM', 'ACTIVE', 'COMPLETED', 'CANCELLED')),
    started_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    completed_at        TIMESTAMPTZ,
    version             INT NOT NULL DEFAULT 1,
    UNIQUE (patient_id, course_no),
    UNIQUE (patient_id, id),
    CHECK (status NOT IN ('ACTIVE', 'COMPLETED') OR total_sessions IS NOT NULL),
    CHECK (total_sessions IS NULL OR completed_sessions <= total_sessions)
);
CREATE INDEX idx_courses_patient_active ON treatment_courses (patient_id) WHERE status IN ('PENDING_INITIAL_EXAM', 'ACTIVE');

-- 11. Lượt đến Walk-in trong ngày (Visit)
CREATE TABLE visits (
    id                      UUID PRIMARY KEY,
    patient_id              UUID NOT NULL REFERENCES patients(id),
    course_id               UUID NOT NULL REFERENCES treatment_courses(id),
    session_number_target   INT NOT NULL CHECK (session_number_target >= 1),
    requires_initial_exam   BOOLEAN NOT NULL DEFAULT FALSE,
    external_verified_order VARCHAR(64),
    patient_diagnosis_id     UUID,
    diagnosis_snapshot      JSONB,
    diagnosis_review        JSONB, -- Clinical review decision/source, không tự đổi mã.
    arrived_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    queued_for_bed_at       TIMESTAMPTZ,
    status                  VARCHAR(28) NOT NULL
                            CHECK (status IN (
                                'WAITING_INITIAL_EXAM', 'IN_INITIAL_EXAM',
                                'QUEUED_FOR_BED', 'ALLOCATED', 'IN_TREATMENT',
                                'COMPLETED', 'LEFT_WAITING', 'INTERRUPTED'
                            )),
    is_retroactive_backfill BOOLEAN NOT NULL DEFAULT FALSE,
    cancel_or_stop_reason   VARCHAR(255),
    counted_in_course       BOOLEAN,
    course_counted_at        TIMESTAMPTZ,
    checked_in_by_user_id   UUID NOT NULL,
    version                 INT NOT NULL DEFAULT 1,
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    FOREIGN KEY (patient_id, patient_diagnosis_id) REFERENCES patient_diagnoses(patient_id, id),
    FOREIGN KEY (patient_id, course_id) REFERENCES treatment_courses(patient_id, id),
    CHECK (course_counted_at IS NULL OR counted_in_course IS TRUE)
);
CREATE INDEX idx_visits_active_queue ON visits (status, arrived_at)
    WHERE status IN ('WAITING_INITIAL_EXAM', 'IN_INITIAL_EXAM', 'QUEUED_FOR_BED', 'ALLOCATED', 'IN_TREATMENT');
CREATE UNIQUE INDEX ux_patient_one_active_visit ON visits (patient_id)
    WHERE status IN ('WAITING_INITIAL_EXAM', 'IN_INITIAL_EXAM', 'QUEUED_FOR_BED', 'ALLOCATED', 'IN_TREATMENT');

-- 12. Khám ban đầu 5 phút trên bàn khám riêng (InitialExamination)
CREATE TABLE initial_examinations (
    id                  UUID PRIMARY KEY,
    visit_id            UUID NOT NULL UNIQUE REFERENCES visits(id),
    course_id           UUID NOT NULL REFERENCES treatment_courses(id),
    exam_desk_id        UUID REFERENCES beds(id),
    examiner_employee_id UUID REFERENCES employees(id),
    planned_range       TSTZRANGE,
    actual_started_at   TIMESTAMPTZ,
    actual_completed_at TIMESTAMPTZ,
    status              VARCHAR(20) NOT NULL DEFAULT 'WAITING'
                        CHECK (status IN ('WAITING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED')),
    confirmed_by_user_id UUID
);
CREATE UNIQUE INDEX ux_course_effective_initial_exam ON initial_examinations(course_id)
    WHERE status IN ('WAITING', 'IN_PROGRESS', 'COMPLETED');

-- 13. Chỉ định thủ thuật cho lượt điều trị (TreatmentOrder)
CREATE TABLE treatment_orders (
    id                              UUID PRIMARY KEY,
    visit_id                        UUID NOT NULL UNIQUE REFERENCES visits(id),
    service_package_id              UUID REFERENCES service_packages(id),
    package_snapshot                JSONB,
    sequence_mode                   VARCHAR(16) NOT NULL DEFAULT 'FLEXIBLE'
                                    CHECK (sequence_mode IN ('FIXED', 'FLEXIBLE')),
    allow_concurrent_moxibustion    BOOLEAN NOT NULL DEFAULT FALSE,
    -- Mỗi item có id ổn định: [{orderItemId, procedureId, procedureVersionId, requestedOrder}].
    ordered_items                   JSONB NOT NULL,
    confirmed_by_user_id            UUID NOT NULL,
    amended_at                      TIMESTAMPTZ,
    created_at                      TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (visit_id, id)
);

-- 14. Phiên điều trị trên Giường (TreatmentSession)
CREATE TABLE treatment_sessions (
    id                      UUID PRIMARY KEY,
    visit_id                UUID NOT NULL UNIQUE REFERENCES visits(id),
    order_id                UUID NOT NULL REFERENCES treatment_orders(id),
    bed_id                  UUID NOT NULL REFERENCES beds(id),
    primary_employee_id     UUID NOT NULL REFERENCES employees(id),
    policy_id               UUID NOT NULL REFERENCES scheduling_policies(id),
    dispatch_source         VARCHAR(20) NOT NULL CHECK (dispatch_source IN ('AUTO_ASSIGN', 'RECOMMENDED_APPROVED', 'MANUAL_OVERRIDE', 'RETROACTIVE')),
    dispatch_explanation    JSONB NOT NULL DEFAULT '{}'::jsonb,
    planned_start_at        TIMESTAMPTZ NOT NULL,
    planned_treatment_end_at TIMESTAMPTZ NOT NULL,
    planned_bed_release_at  TIMESTAMPTZ NOT NULL,
    actual_started_at       TIMESTAMPTZ,
    actual_treatment_end_at TIMESTAMPTZ,
    cleanup_confirmed_at    TIMESTAMPTZ,
    cleanup_confirmed_by    UUID,
    treatment_outcome       VARCHAR(24) CHECK (treatment_outcome IN ('NORMAL', 'INTERRUPTED_COUNTED', 'INTERRUPTED_PRESERVED')),
    status                  VARCHAR(24) NOT NULL DEFAULT 'RESERVED'
                            CHECK (status IN ('RESERVED', 'IN_PROGRESS', 'AWAITING_CLEANUP', 'COMPLETED', 'INTERRUPTED', 'CANCELLED')),
    version                 INT NOT NULL DEFAULT 1,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE treatment_sessions ADD CONSTRAINT fk_session_visit_order
    FOREIGN KEY (visit_id, order_id) REFERENCES treatment_orders(visit_id, id);
CREATE INDEX idx_sessions_active_beds ON treatment_sessions (bed_id, status)
    WHERE status IN ('RESERVED', 'IN_PROGRESS', 'AWAITING_CLEANUP');
CREATE INDEX idx_sessions_reporting_time ON treatment_sessions (actual_started_at, status);

-- 15. Các công đoạn thực thi chi tiết của Phiên (TreatmentSessionStep)
CREATE TABLE treatment_session_steps (
    id                      UUID PRIMARY KEY,
    session_id              UUID NOT NULL REFERENCES treatment_sessions(id) ON DELETE CASCADE,
    procedure_version_id    UUID NOT NULL REFERENCES procedure_versions(id),
    procedure_id           UUID NOT NULL REFERENCES procedures(id),
    method_snapshot        JSONB NOT NULL, -- code/name/version tại lúc áp dụng, qua catalog port.
    procedure_execution_id UUID NOT NULL, -- Một lần method; chung ID giữa SETUP/RUN/CLOSEOUT.
    order_item_id           UUID NOT NULL, -- ID trong ordered_items; khác ID khi lặp lại method.
    sequence_no             SMALLINT NOT NULL CHECK (sequence_no >= 1),
    step_kind               VARCHAR(20) NOT NULL
                            CHECK (step_kind IN ('SETUP_DIRECT', 'MACHINE_RUN', 'CLOSEOUT', 'DIRECT')),
    assigned_employee_id    UUID REFERENCES employees(id), -- Người làm trực tiếp (cho SETUP_DIRECT, CLOSEOUT, DIRECT)
    monitor_employee_id     UUID REFERENCES employees(id), -- Người chịu trách nhiệm giám sát (cho MACHINE_RUN)
    machine_id              UUID REFERENCES machines(id),  -- Máy điện châm sử dụng (cho SETUP_DIRECT..CLOSEOUT)
    planned_range           TSTZRANGE NOT NULL,
    actual_started_at       TIMESTAMPTZ,
    actual_ended_at         TIMESTAMPTZ,
    confirmed_by_user_id    UUID,
    status                  VARCHAR(20) NOT NULL DEFAULT 'PLANNED'
                            CHECK (status IN ('PLANNED', 'IN_PROGRESS', 'COMPLETED', 'SKIPPED', 'INTERRUPTED')),
    UNIQUE (session_id, sequence_no),
    UNIQUE (session_id, id)
);

-- 16. BẢNG KHIÊN KHÓA CHỐNG TRÙNG LỊCH CẤP POSTGRESQL (ResourceReservation)
CREATE TABLE resource_reservations (
    id                  UUID PRIMARY KEY,
    resource_kind       VARCHAR(20) NOT NULL
                        CHECK (resource_kind IN ('BED', 'EXAM_DESK', 'MACHINE', 'STAFF_DIRECT')),
    resource_id         UUID NOT NULL,
    reservation_phase   VARCHAR(16) NOT NULL CHECK (reservation_phase IN ('PLANNED', 'ACTUAL')),
    session_id          UUID REFERENCES treatment_sessions(id) ON DELETE CASCADE,
    session_step_id     UUID REFERENCES treatment_session_steps(id) ON DELETE CASCADE,
    initial_exam_id     UUID REFERENCES initial_examinations(id) ON DELETE CASCADE,
    occupied_range      TSTZRANGE NOT NULL,
    work_ended_at       TIMESTAMPTZ, -- Productive end tách khỏi transition tail của ACTUAL staff.
    status              VARCHAR(16) NOT NULL DEFAULT 'ACTIVE'
                        CHECK (status IN ('ACTIVE', 'RELEASED')),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_valid_non_empty_range CHECK (NOT isempty(occupied_range) AND NOT lower_inf(occupied_range) AND lower_inc(occupied_range) AND NOT upper_inc(occupied_range)),
    CONSTRAINT chk_planned_finite CHECK (reservation_phase <> 'PLANNED' OR NOT upper_inf(occupied_range)),
    CONSTRAINT chk_work_end CHECK (work_ended_at IS NULL OR (reservation_phase = 'ACTUAL' AND work_ended_at >= lower(occupied_range) AND (upper_inf(occupied_range) OR work_ended_at <= upper(occupied_range)))),
    CONSTRAINT chk_closed_actual_direct_end CHECK (reservation_phase <> 'ACTUAL' OR resource_kind <> 'STAFF_DIRECT' OR upper_inf(occupied_range) OR work_ended_at IS NOT NULL),
    CONSTRAINT chk_reservation_owner CHECK (num_nonnulls(session_id, initial_exam_id) = 1 AND (session_step_id IS NULL OR session_id IS NOT NULL)),
    FOREIGN KEY (session_id, session_step_id) REFERENCES treatment_session_steps(session_id, id),
    -- Không overlap trong mỗi phase; start luôn kiểm ACTUAL và lấy hold thực tế.
    CONSTRAINT ex_no_overlapping_active_resource
        EXCLUDE USING gist (
            resource_kind WITH =,
            resource_id   WITH =,
            reservation_phase WITH =,
            occupied_range WITH &&
        ) WHERE (status = 'ACTIVE')
);
CREATE INDEX idx_steps_execution ON treatment_session_steps (procedure_execution_id, status);
CREATE INDEX idx_reservations_active_lookup ON resource_reservations (resource_kind, resource_id) WHERE status = 'ACTIVE';
```

---

### 2.4. Module 3: `identity-audit-reporting` (Tài Khoản, Phiên, RBAC & Nhật Ký Bất Biến)

```sql
-- 17A. Tài khoản người dùng & Phân vai kiêm nhiệm (Users + Roles + Sessions)
CREATE TABLE users (
    id                  UUID PRIMARY KEY,
    username            VARCHAR(64) NOT NULL UNIQUE,
    password_hash       TEXT NOT NULL, -- Argon2id encoded string
    display_name        VARCHAR(120) NOT NULL,
    employee_id         UUID UNIQUE REFERENCES employees(id),
    is_active           BOOLEAN NOT NULL DEFAULT TRUE,
    failed_login_count  SMALLINT NOT NULL DEFAULT 0,
    locked_until        TIMESTAMPTZ,
    token_version       INT NOT NULL DEFAULT 1,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE user_roles (
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_code           VARCHAR(24) NOT NULL
                        CHECK (role_code IN ('OWNER', 'ADMIN', 'MEDICAL_LEAD', 'EXAMINER', 'TEAM_LEAD', 'FRONT_DESK', 'PRACTITIONER')),
    granted_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    granted_by_user_id  UUID,
    PRIMARY KEY (user_id, role_code)
);

CREATE TABLE user_sessions (
    id                  UUID PRIMARY KEY,
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_sha256        CHAR(64) NOT NULL UNIQUE,
    ip_address          VARCHAR(64),
    user_agent          VARCHAR(255),
    last_seen_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at          TIMESTAMPTZ NOT NULL,
    revoked_at          TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_user_sessions_active ON user_sessions (token_sha256) WHERE revoked_at IS NULL;

-- 17B. Nhật ký kiểm toán bất biến & Khóa chống gửi lặp (AuditLogs + IdempotencyKeys)
CREATE TABLE audit_logs (
    id                  UUID PRIMARY KEY,
    occurred_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
    actor_user_id       UUID REFERENCES users(id),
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
    key                 VARCHAR(128) NOT NULL,
    actor_user_id       UUID NOT NULL REFERENCES users(id),
    endpoint            VARCHAR(120) NOT NULL,
    request_sha256      CHAR(64) NOT NULL,
    status_code         SMALLINT NOT NULL,
    response_body       JSONB NOT NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at          TIMESTAMPTZ NOT NULL,
    PRIMARY KEY (actor_user_id, key)
);
```

---

## 3. Reservation, khóa và lịch sử

Mọi range nửa mở [start,end), lower hữu hạn và không rỗng. `reservation_phase=PLANNED` hữu hạn; `ACTUAL` có thể upper unbounded cho tới khi xác nhận. GiST khóa theo `(resource_kind, resource_id, reservation_phase, occupied_range)` khi ACTIVE. Planned không phải quyền bắt đầu trên tài nguyên đang bận thực tế; xem [Backend protocol](03-backend-lld.md#2-transaction-và-ownership).

| Resource | PLANNED | ACTUAL |
| --- | --- | --- |
| BED | Toàn phiên gồm inter-procedure và >=2 phút cleanup | Từ commit RESERVED đến confirm-cleanup; hold mở, chỉ nhận READY bed |
| EXAM_DESK | Planned exam duration theo policy | Từ start exam đến confirm complete, không tự nhả theo clock |
| STAFF_DIRECT | Từng direct phase + staff transition; không khóa tay khi MACHINE_RUN | Từ actual start đến confirm end + transition; giữ ACTIVE đến hết đệm |
| MACHINE | Từ move/setup đến CLOSEOUT, có move buffer khi đổi giường | Từ acquire/move thực tế đến confirm CLOSEOUT; không nhả khi hết planned time |

Trần monitor không được bảo vệ bằng EXCLUDE STAFF_DIRECT: mọi commit/start/handoff khóa employee rồi sweep-line max windows, cùng tx và cùng protocol với duty/qualification writers. Count mỗi machine-run một lần, dùng actual open range cho IN_PROGRESS. Actual overrun invalidate/replan PLANNED phần chưa bắt đầu thay vì kéo một range hữu hạn vào claim tương lai; không thay actual history. Release/swap/handoff đóng segment cũ, giữ lại row và append audit, mở segment mới. Khi phase/bước đã bắt đầu hoặc hoàn tất, PLANNED claim tương ứng chuyển RELEASED và giữ history; không để planned cũ khóa giả việc đã xong. Future steps chưa bắt đầu vẫn qua revalidation/replan.

Khóa toàn bộ tập affected theo patient/course/visit/session/employee/bed/machine IDs tăng dần, singleton config/revision cuối. Semantic config_version khác board_revision; cập nhật revision trong cùng tx và chỉ publish sau COMMIT. Mỗi adapter chỉ đọc/ghi bảng owner qua scope/port, cùng opaque context không cấp global repositories.

Employee duty/pending lưu hiện trạng; timeline nằm trong audit_logs: EMPLOYEE_CREATED, DUTY_CHANGE_REQUESTED, DUTY_STATUS_CHANGED, EMPLOYEE_CAPABILITY_CHANGED, RESOURCE_STATUS_CHANGED có effectiveAt và before/after có schema. Khóa employee khi đổi duty hoặc qualifications. Nghỉ pending loại khỏi nhận mới ngay, giữ việc/monitor tới handoff. Seed duty OFF_DUTY; không suy attendance từ login, ngày hoặc giờ ca.

Clinical snapshot: mỗi order item có ID; mọi phase của một lần phương pháp chia sẻ procedure_execution_id, procedure_id, method_snapshot. Repeated method có ID mới. Actual participant segments + MONITOR_HANDOFF audit lưu ai thực hiện, effectiveAt và role; actor bấm xác nhận là trường khác. MethodGuard/Excel/KPI đếm DISTINCT execution ID; chỉ completed đủ phases tăng usage, không lấy số dòng export, planned, SKIPPED hoặc cancelled. MethodGuard khóa patient, không reset theo course/employee/catalog version; 21 lần rồi cần alternate hoàn tất và đủ 7*24h mới cho quay lại.

patient_diagnoses là lịch sử clinical được xác nhận; supersede với lý do và nguồn, không xóa. visits lưu diagnosis_snapshot tại thời điểm thực hiện và review decision khi chạm 42 phiên cùng mã. Không đổi mã tự động theo bộ đếm; trạng thái bảo hiểm không được suy từ việc thay code. Active code không sửa code identity sau khi dùng; đổi label có version/audit, snapshot cũ không đổi.

Normal hoặc interrupted finish đều qua AWAITING_CLEANUP với treatment_outcome. Cleanup NORMAL -> COMPLETED; interrupted outcome -> INTERRUPTED terminal. visits.counted_in_course chốt ở finish/interrupt, course_counted_at chỉ ghi một lần dưới course/visit/session lock; bảo lưu=false không cộng buổi. Cleanup đủ thời gian actual kể từ actual_treatment_end_at và có người xác nhận. Reconfirm không cộng lại. Course pending cho total_sessions NULL; chuyển ACTIVE/COMPLETED bắt buộc có số buổi >=1 và completed<=total. Foreign-key cross patient/course/order được repository kiểm dưới aggregate lock; không tin IDs ghép từ client.

## 4. Manifest migration va thu tu phu thuoc

| Migration dự kiến | Owner/change | Bảng mới | Kiểm chứng bắt buộc |
| --- | --- | --- | --- |
| 001_extensions | OC-01 infrastructure foundation | 0: btree_gist, pg_trgm | PG18 thật, readiness và test database |
| 010_resources_catalog | OC-02 | 12: beds, machines, station_device_assignments, employees, employee_qualifications, procedures, procedure_versions, service_packages, service_package_items, scheduling_policies, clinic_operational_state, diagnosis_codes | Machine+bed assignment exclusion, policy single active, cleanup min 2, duty/version và diagnosis lifecycle |
| 020_identity_audit | OC-06 phần SEC, sau 010 | 5: users, user_roles, user_sessions, audit_logs, idempotency_keys | Auth/runtime DB role riêng, audit trigger và REVOKE, links approvals/users thêm bằng ALTER sau users |
| 030_intake_diagnoses | OC-03, sau 010/020 | 6: patients, patient_diagnoses, treatment_courses, visits, initial_examinations, treatment_orders | Pending course NULL, valid clinical diagnosis, không trùng active visit, history và identity FK |
| 031_exam_reservations | OC-03, sau 030 | 1: resource_reservations bản exam-only | Chỉ có initial_exam_id NOT NULL; chưa có session_id/session_step_id; check owner initial exam và GiST phase; exam/direct contention trên PG18 thật |
| 040_treatment_execution | OC-04, sau 031 | 2: treatment_sessions, treatment_session_steps; ALTER resource_reservations | Thêm session/step IDs và FKs, initial_exam_id nullable + owner XOR; procedure execution identity/actual holds; 50x contention |
| 050_integrity_and_seed | OC-02/03/04/06 | 0 | FK/check/index bổ sung và seed synthetic có nhãn, clinical seed DRAFT/inactive chờ Medical Lead duyệt sau IAM020; đối chiếu manifest cuối 26 bảng |

Không đòi OC-03 tạo bảng session giả hoặc chờ xong OC-04 mới kiểm exam. OC-06 SEC là lát cắt sớm có dependency 010; KPI/Ops/export là lát cắt sau, không đóng cả OC-06 từ auth pass. 031 -> 040 là migration ALTER giữ nguyên reservations khám, không drop/create mất dữ liệu. Test up trên database trống và upgrade từ 031 có exam data trên PostgreSQL 18 thật; down/forward recovery theo rủi ro, không dùng PostgreSQL giả.

DDL trong mục 2 mô tả schema cuối; 031 là tập con đã nêu. Extension/DDL chạy bằng migration role; runtime role không sở hữu schema/table, không ALTER/DROP/disable trigger. Runtime chỉ INSERT/SELECT audit_logs, không UPDATE/DELETE/TRUNCATE; trigger bổ sung chặn mutation. Grants phải liệt kê trong 020, không chỉ ghi trigger là đủ quyền tối thiểu. Constraints chống DELETE lịch sử không dựa vào ON DELETE CASCADE làm quy tắc nghiệp vụ: HTTP không cung cấp physical delete cho đối tượng đã dùng, runtime catalog writes chỉ qua soft-retire; test preservation.

Backfill chỉ ghi historical actual facts và audit trong clinical owner, không ACTIVE current claims, không làm giường đổi trạng thái hiện tại. Kiểm duplicate command/patient/time, count-course/usage/review minh bạch; dữ liệu cũ vi phạm policy được gắn cờ, không sửa sự thật để vượt giới hạn. Export/metrics REPEATABLE READ READ ONLY chốt revision/data snapshot, dùng public read ports cùng tx; không SQL join xuyên owner. Restore manifest tính cả 26 bảng, FK/index/trigger/sequence-of-migrations và audit counts/checksums.
