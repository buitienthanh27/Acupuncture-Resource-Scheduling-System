-- OC-03 / INT-01..16. After 010 and 020, in a migration transaction.
CREATE TABLE patients (
    id                  UUID PRIMARY KEY,
    internal_code       VARCHAR(32) NOT NULL UNIQUE, -- VD: 'BN-2611-0001'
    external_ref_code   VARCHAR(64) UNIQUE,          -- Tham chiếu phần mềm ngoài nếu có
    history_review_required BOOLEAN NOT NULL DEFAULT FALSE, -- Khi phục hồi hoặc chuyển hệ thống nếu history có thể thiếu, chặn điều trị mới.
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
-- Same Vietnamese name folding as searchKey, including Đ, without an extra extension.
CREATE FUNCTION clinical_name_key(value text) RETURNS text
LANGUAGE SQL STRICT IMMUTABLE PARALLEL SAFE
RETURN translate(lower(regexp_replace(normalize(value, NFD), U&'[\0300-\036F]', '', 'g')), 'Đđ', 'dd');
CREATE INDEX idx_patients_name_trgm ON patients USING gin (clinical_name_key(display_name) gin_trgm_ops);

CREATE TABLE patient_diagnoses (
    id                      UUID PRIMARY KEY,
    patient_id              UUID NOT NULL REFERENCES patients(id),
    diagnosis_code_id       UUID NOT NULL REFERENCES diagnosis_codes(id),
    confirmed_by_employee_id UUID NOT NULL REFERENCES employees(id),
    confirmed_by_user_id    UUID NOT NULL REFERENCES users(id),
    verified_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
    historical_evidence     JSONB CHECK (historical_evidence IS NULL OR jsonb_typeof(historical_evidence) = 'object'),
    effective_from          TIMESTAMPTZ NOT NULL,
    effective_to            TIMESTAMPTZ,
    reason                  VARCHAR(500) NOT NULL,
    source_ref              VARCHAR(120),
    supersedes_id           UUID,
    FOREIGN KEY (patient_id, supersedes_id) REFERENCES patient_diagnoses(patient_id, id),
    CHECK (supersedes_id IS NULL OR supersedes_id <> id),
    version                 INT NOT NULL DEFAULT 1,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (patient_id, id),
    CHECK (effective_to IS NULL OR effective_to > effective_from)
);

CREATE INDEX idx_patient_diagnosis_time ON patient_diagnoses(patient_id,effective_from DESC);
CREATE UNIQUE INDEX ux_current_patient_diagnosis ON patient_diagnoses(patient_id) WHERE effective_to IS NULL;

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
    completed_by_user_id UUID REFERENCES users(id), -- 104A. Có thể thiếu tài khoản gốc khi nhập lịch sử
    version             INT NOT NULL DEFAULT 1,
    UNIQUE (patient_id, course_no),
    UNIQUE (patient_id, id),
    CHECK (status NOT IN ('ACTIVE', 'COMPLETED') OR (total_sessions IS NOT NULL AND default_package_id IS NOT NULL)),
    CHECK (status <> 'PENDING_INITIAL_EXAM' OR completed_sessions = 0),
    CHECK (completed_by_user_id IS NULL OR (status = 'COMPLETED' AND completed_at IS NOT NULL))
    -- 97A. Ghi số thực kể cả 11/10. Không suy trạng thái đóng từ số đã tính.
);
CREATE UNIQUE INDEX ux_one_open_course_per_patient ON treatment_courses (patient_id)
    WHERE status IN ('PENDING_INITIAL_EXAM', 'ACTIVE');

-- 11. Lượt đến Walk-in trong ngày (Visit)
CREATE TABLE visits (
    id                      UUID PRIMARY KEY,
    patient_id              UUID NOT NULL REFERENCES patients(id),
    course_id               UUID NOT NULL REFERENCES treatment_courses(id),
    deferred_from_visit_id  UUID UNIQUE,
    CHECK (deferred_from_visit_id IS NULL OR deferred_from_visit_id <> id),
    session_number_target   INT NOT NULL CHECK (session_number_target >= 1),
    requires_initial_exam   BOOLEAN NOT NULL DEFAULT FALSE,
    external_verified_order VARCHAR(64),
    external_order_evidence JSONB CHECK (external_order_evidence IS NULL OR jsonb_typeof(external_order_evidence) = 'object'),
    patient_diagnosis_id     UUID,
    diagnosis_snapshot      JSONB CHECK (jsonb_typeof(diagnosis_snapshot) = 'object'),
    diagnosis_review        JSONB CHECK (jsonb_typeof(diagnosis_review) = 'object'), -- Clinical review decision/source, không tự đổi mã.
    course_overrun_ack      JSONB CHECK (jsonb_typeof(course_overrun_ack) = 'object'), -- INT-14, theo lượt.
    intake_window_snapshot  JSONB, -- windowKey/end/cutoff/extension/epoch cho lượt mới; history/backfill có thể NULL.
    arrived_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    queued_for_bed_at       TIMESTAMPTZ,
    bypass_count            INT NOT NULL DEFAULT 0 CHECK (bypass_count >= 0),
    wait_review_at          TIMESTAMPTZ, -- Mốc Leader yêu cầu xét lại, không phải mốc vào hàng.
    wait_reason             VARCHAR(255),
    wait_requested_by       UUID REFERENCES users(id),
    CHECK (num_nonnulls(wait_review_at, wait_reason, wait_requested_by) IN (0, 3)),
    CHECK (wait_review_at IS NULL OR
           (queued_for_bed_at IS NOT NULL AND wait_review_at > queued_for_bed_at
            AND length(btrim(wait_reason)) > 0)),
    status                  VARCHAR(28) NOT NULL
                            CHECK (status IN (
                                'WAITING_INITIAL_EXAM', 'IN_INITIAL_EXAM',
                                'PENDING_EXTERNAL', 'PENDING_ORDER_DETAILS',
                                'QUEUED_FOR_BED', 'TEMPORARILY_ABSENT', 'ALLOCATED', 'IN_TREATMENT',
                                'COMPLETED', 'LEFT_WAITING', 'INTERRUPTED'
                            )),
    is_retroactive_backfill BOOLEAN NOT NULL DEFAULT FALSE,
    history_source_key      VARCHAR(160), -- Nguồn + mã buổi ổn định, không dùng tên tệp hoặc số dòng.
    history_fingerprint     CHAR(64), -- Dữ kiện đã chuẩn hóa của buổi, gồm các lần thực hiện và người tham gia.
    CHECK ((history_source_key IS NULL) = (history_fingerprint IS NULL)),
    CHECK (history_source_key IS NULL OR is_retroactive_backfill),
    cancel_or_stop_reason   VARCHAR(255),
    counted_in_course       BOOLEAN,
    course_counted_at        TIMESTAMPTZ,
    checked_in_by_user_id   UUID NOT NULL REFERENCES users(id),
    version                 INT NOT NULL DEFAULT 1,
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (id, course_id),
    UNIQUE (patient_id, id),
    FOREIGN KEY (patient_id, deferred_from_visit_id) REFERENCES visits(patient_id, id),
    CHECK (is_retroactive_backfill OR
           (intake_window_snapshot IS NOT NULL AND jsonb_typeof(intake_window_snapshot) = 'object'
            AND NULLIF(btrim(intake_window_snapshot->>'windowKey'), '') IS NOT NULL)),
    FOREIGN KEY (patient_id, patient_diagnosis_id) REFERENCES patient_diagnoses(patient_id, id),
    FOREIGN KEY (patient_id, course_id) REFERENCES treatment_courses(patient_id, id),
    CHECK (course_counted_at IS NULL OR counted_in_course IS TRUE),
    CHECK (status NOT IN ('QUEUED_FOR_BED', 'TEMPORARILY_ABSENT') OR queued_for_bed_at IS NOT NULL)
);
CREATE UNIQUE INDEX ux_visit_history_source ON visits (history_source_key)
    WHERE history_source_key IS NOT NULL;
CREATE INDEX idx_visit_patient_status ON visits(patient_id,status,arrived_at DESC);
CREATE INDEX idx_visits_active_queue ON visits (status, queued_for_bed_at, id)
    WHERE status IN ('WAITING_INITIAL_EXAM', 'IN_INITIAL_EXAM', 'PENDING_EXTERNAL', 'PENDING_ORDER_DETAILS', 'QUEUED_FOR_BED', 'TEMPORARILY_ABSENT', 'ALLOCATED', 'IN_TREATMENT');
CREATE UNIQUE INDEX ux_patient_one_active_visit ON visits (patient_id)
    WHERE status IN ('WAITING_INITIAL_EXAM', 'IN_INITIAL_EXAM', 'PENDING_EXTERNAL', 'PENDING_ORDER_DETAILS', 'QUEUED_FOR_BED', 'TEMPORARILY_ABSENT', 'ALLOCATED', 'IN_TREATMENT');

-- 12. Khám ban đầu theo thời lượng chính sách trên bàn khám riêng (InitialExamination)
CREATE TABLE initial_examinations (
    id                  UUID PRIMARY KEY,
    visit_id            UUID NOT NULL UNIQUE,
    course_id           UUID NOT NULL,
    FOREIGN KEY (visit_id, course_id) REFERENCES visits(id, course_id),
    exam_desk_id        UUID REFERENCES beds(id),
    examiner_employee_id UUID REFERENCES employees(id),
    planned_range       TSTZRANGE,
    actual_started_at   TIMESTAMPTZ,
    actual_completed_at TIMESTAMPTZ,
    status              VARCHAR(20) NOT NULL DEFAULT 'WAITING'
                        CHECK (status IN ('WAITING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED')),
    confirmed_by_user_id UUID REFERENCES users(id),
    result_snapshot     JSONB CHECK (result_snapshot IS NULL OR jsonb_typeof(result_snapshot) = 'object'),
    version             INT NOT NULL DEFAULT 1 CHECK (version > 0),
    CHECK (status <> 'IN_PROGRESS' OR (exam_desk_id IS NOT NULL AND examiner_employee_id IS NOT NULL
           AND actual_started_at IS NOT NULL AND actual_completed_at IS NULL)),
    CHECK (actual_completed_at IS NULL OR (actual_started_at IS NOT NULL AND actual_completed_at >= actual_started_at)),
    CHECK (status <> 'COMPLETED' OR (actual_completed_at IS NOT NULL
           AND confirmed_by_user_id IS NOT NULL AND result_snapshot IS NOT NULL))
);
CREATE UNIQUE INDEX ux_course_effective_initial_exam ON initial_examinations(course_id)
    WHERE status IN ('WAITING', 'IN_PROGRESS', 'COMPLETED');

-- 13. Chỉ định thủ thuật cho lượt điều trị (TreatmentOrder)
CREATE TABLE treatment_orders (
    id                              UUID PRIMARY KEY,
    visit_id                        UUID NOT NULL UNIQUE REFERENCES visits(id),
    service_package_id              UUID REFERENCES service_packages(id),
    package_snapshot                JSONB,
    sequence_mode                   VARCHAR(16) NOT NULL DEFAULT 'FIXED'
                                    CHECK (sequence_mode IN ('FIXED', 'FLEXIBLE')),
    concurrent_pairs                JSONB NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(concurrent_pairs) = 'array'),
    -- FLEXIBLE chỉ được ghi khi chỉ định cho phép. Lưu phạm vi và người xác nhận cùng snapshot.
    reorder_permission              JSONB,
    CHECK (sequence_mode <> 'FLEXIBLE' OR (reorder_permission IS NOT NULL AND jsonb_typeof(reorder_permission) = 'object')),
    -- Mỗi item có id ổn định: [{orderItemId, procedureId, procedureVersionId, requestedOrder}].
    ordered_items                   JSONB NOT NULL CHECK (jsonb_typeof(ordered_items) = 'array' AND jsonb_array_length(ordered_items) > 0),
    version                         INT NOT NULL DEFAULT 1 CHECK (version > 0),
    clinical_review                 JSONB NOT NULL DEFAULT '{}'::jsonb
                                    CHECK (jsonb_typeof(clinical_review) = 'object'),
    confirmed_by_user_id            UUID NOT NULL REFERENCES users(id),
    amended_at                      TIMESTAMPTZ,
    created_at                      TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (visit_id, id)
);

DO $permissions$
DECLARE
  runtime_name text := current_setting('clinicflow.runtime_role');
BEGIN
  IF NOT has_table_privilege(runtime_name, 'audit_logs', 'INSERT')
     OR has_table_privilege(runtime_name, 'audit_logs', 'UPDATE,DELETE,TRUNCATE') THEN
    RAISE EXCEPTION '020 runtime role required';
  END IF;
  EXECUTE format('GRANT SELECT,INSERT,UPDATE ON patients,patient_diagnoses,treatment_courses,visits,
    initial_examinations,treatment_orders TO %I',runtime_name);
END $permissions$;
