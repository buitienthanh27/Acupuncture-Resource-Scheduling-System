# 02. Database Low-Level Design (LLD) — Thiết Kế Chi Tiết Cơ Sở Dữ Liệu PostgreSQL 18

**OC-07 · 5.14A.** [Phạm vi đợt đầu](../process/evidence/oc07-g3-values-identity.md) giữ 097 và hai bảng `patient_identity_images`, `patient_image_events` để tương thích. Vai trò web không được quyền bảng hoặc cột, kể cả sau phục hồi. Quyền tra cứu số định danh độc lập. Đối chiếu [ACL trước khởi động](../../deploy/uat/README.md) sau khi nạp dữ liệu thử hoặc thay đổi quyền.

**[OC-07 · 28/12/2026](../process/oc07-gates-local.md)** · 1.8A và 1.11A giữ một chuỗi migration SQL cho cài mới và nâng cấp, [39 migration và 54 bảng web](../process/evidence/oc07-53-upgrade-restore.md). Giữ phiên bản lịch, mốc gốc, liên kết định danh, quyền theo vị trí và nhật ký. 1.19A chỉ dùng 7 ngày lịch làm mặc định khi tạo mới.

**OC-07 · 4.43 · PostgreSQL thử.** [Migration 087](../../src/backend/infrastructure/database/migrations/087_calendar_period_versions.sql) giữ bản lịch trong `operating_calendar_versions` và cách tính kỳ trong `record_period_policy_versions`. Hai bảng thuộc resources-catalog, khóa chính riêng theo phiên bản. Khi đổi cấu hình, trigger lưu bản mới dưới cùng khóa `clinic_operational_state`. Tài khoản chạy ứng dụng chỉ đọc hai bảng lịch sử. Chỉ mục `(effective_at, version)` phục vụ đọc chính sách tại lúc mở và các lần đổi đến mốc đối chiếu. [Giới hạn dữ liệu cũ và đo truy vấn](../process/evidence/oc07-calendar-period-versions.md).

**OC-07 · 082_workbook_permissions.** Sau 081, thay ràng buộc tập quyền trên user_positions trong giao dịch triển khai. Giới hạn quyền Excel ở RECEPTION, RECORDS và DOCTOR. HISTORY_VERIFY yêu cầu DOCTOR và employee_id. Kiểm năng lực và trạng thái liên kết khi cấp và sử dụng quyền. Không cập nhật hàng, không thêm bảng, không cấp ngầm. Dùng UNIQUE của internal_code và external_ref_code khi đối chiếu. Kiểm khóa ALTER TABLE trên bản sao trước triển khai. [Ma trận và quy trình](../process/evidence/oc07-workbook-access.md).

**Nâng cấp bảng lớn.** Chỉ mục 072 dùng `CREATE INDEX` trong đợt nạp schema thử. Trước G3 phải diễn tập trên bản sao đủ lớn, đo thời gian chặn ghi, dung lượng tạm và khôi phục khi dở dang. Với hệ đang liên tục nhận lượt, tách bước tạo chỉ mục đồng thời khỏi giao dịch migration nếu không có cửa sổ bảo trì, kiểm chỉ mục hợp lệ trước chuyển phiên bản. Đo lại khi đổi phân bố từ khóa, quy mô hoặc tần suất ghi. Theo dõi truy vấn chậm bằng số liệu tổng hợp, tránh lưu tham số nhận diện.

073 thêm chỉ mục một phần theo thời điểm đến của lượt vận hành để lọc một ngày, dùng lại khóa duy nhất của lượt chuyển ca. 074 bổ sung dấu cần bác sĩ rà lại sau đo, người và giờ xác nhận. Các trường mới là dữ liệu theo lượt và tách khỏi số đo. Hai migration này dùng trên schema web thử.

075 thêm hàm đính chính số căn cước dùng khóa chính và khóa duy nhất có sẵn. Hàm kiểm mẫu quyền còn hiệu lực, khóa hồ sơ, kiểm phiên bản, cập nhật số đã có và tăng phiên bản trong cùng giao dịch. Vai trò runtime gọi hàm được cấp quyền riêng và không có quyền cập nhật trực tiếp bảng số.

076 thêm ngày lịch nhắc rà nhóm bệnh lên bản chính sách. Truy vấn mốc dùng dữ liệu phiên bản chỉ định và chỉ mục theo đợt đã có. Mốc yêu cầu bằng chứng ký, cùng bệnh nhân, cùng đợt và nhóm.

> **OC-07 · Hồ sơ web.** Migration 070 giữ mã cũ và cấp mã liên tục. 071 thêm `patients.birth_date` chỉ khi biết đủ ngày, ràng buộc khớp `birth_year`. Hai trường cùng rỗng nghĩa là chưa biết năm. Bảng `patient_national_ids` có PK/FK `patient_id` và UNIQUE `national_id`. Chỉ cấp SELECT, INSERT cho vai trò chạy ứng dụng, API không trả số. Migration 072 bổ sung chỉ mục cho tìm kiếm và lịch sử theo [kiểm tra trên dữ liệu giả](../process/evidence/oc07-patient-directory.md). Chỉ áp dụng cho schema web thử. Chưa chốt triển khai G3 trên CSDL vận hành.

> **OC-07 · [069](../../src/backend/infrastructure/database/migrations/069_reservation_identity.sql)** · Lượt chuyển buổi phải cùng người và cùng liệu trình. Trong `resource_reservations`, bốn cột sinh tự động từ trạng thái, loại và ID bảo vệ liên kết đang giữ tới nhân viên, máy hoặc đúng loại bàn/giường. Không đổi ID đã nhả. Giữ EXCLUDE theo pha, kiểm thêm khác chủ giữa dự kiến và thực tế trong giao dịch. [Kiểm nâng cấp và hai quầy](../process/evidence/oc07-shared-calendar.md).

> **OC-07 · Danh mục và chồng pha.** [065–067](../requirements/oc07-catalog.md) bổ sung nhóm, mẫu có phiên bản, bệnh chi tiết, phòng và `condition_phase_rules` thuộc resources-catalog. Khóa ngoại đến nhóm và hai phiên bản thủ thuật có thứ tự. Mỗi bộ ba chỉ có một bản đang dùng. Đổi quy tắc đóng bản cũ và tạo bản mới. Lưu người duyệt và thời gian. Chỉ định lưu nhóm chính, ID bản quy tắc và cặp mục thực tế trong `treatment_orders.clinical_review`. Khóa ngoại của quy tắc bảo vệ danh mục, dịch vụ kiểm lại tham chiếu trong JSON. Khi thu hồi năng lực chưa đến hạn, khoảng rỗng [t,t) không cấp quyền. Không xóa việc đã làm.

> **[OC-07 · Bệnh nhân BN01A–BN08A](../requirements/oc07-patient-review.md)** · Phạm vi web đã chốt ngày 23/12/2026. Giữ ID và mã cũ. Mã hiển thị mới tăng xuyên năm, không phụ thuộc tên hay ngày sinh. Phân biệt ngày sinh đầy đủ, chỉ năm và chưa rõ. Chung điện thoại chỉ gợi ý đối chiếu. Kiểm định danh duy nhất và một lượt hoạt động cả khi hai quầy ghi đồng thời.

> **OC-07 · Hệ thống**. Dự kiến bổ sung lịch sử băm refresh, mẫu quyền có phiên bản và liên kết mẫu với vị trí. Đổi quyền và thu hồi phiên cùng giao dịch. Không tự chuyển tài khoản cũ thành nhân viên y tế. Xem [quyết định B/A/B](../process/current.md#oc07-system).

> **OC-07 · đề xuất 22/12/2026**. [Thiết kế dữ liệu v0.4](../../openspec/changes/enable-multi-workstation-clinic-workflow/design.md) giữ manifest 26 bảng bên dưới làm mốc nguồn. Chuỗi thực tế đã có 060_workstations, 061_web_configuration, 062_visit_assignments, 063_browser_access và 064_system_admin. Phần còn thiếu cho định danh, chu kỳ, hồ sơ và báo cáo cần migration bổ sung sau 064 khi duyệt thiết kế. Tách kỳ xuất theo đợt và rà theo bệnh nhân + đợt + loại, hạn ngày theo bệnh nhân + ngày, yêu cầu hồ sơ theo đợt, giá trị theo loại + ID lần. Không dùng ID phiên bản mã bệnh làm khóa chu kỳ. Chưa duyệt DDL hoặc số bảng đích, bỏ giả định 28 bảng. Thử mới, nâng cấp, quay lui và phục hồi trước khi cập nhật manifest thật.

> **Kiểm trên PostgreSQL 18.7 ngày 23/12/2026.** Hiện 001–062 dựng 33 bảng và 90 khóa ngoại trên schema thử. Xem [436 cột và các khóa](../process/evidence/oc07-table-links-2026-12-23.md) cùng [21 phép thử quan hệ và các điểm chưa khớp](../process/evidence/oc07-data-flow-2026-12-23.md). Đây là ảnh chụp cấu trúc đang thử, chưa chốt manifest đích.

> **Hợp đồng dữ liệu [Điều phối web](../requirements/configurable-dispatch.md#kết-hợp-theo-loại-bệnh-chính).** Danh mục giữ phiên bản cặp pha có hướng theo loại bệnh chính, hiệu lực, điều kiện giám sát và năng lực yêu cầu. Nghiệp vụ lâm sàng giữ căn cứ ký theo mục trên lượt, phiên bản, giờ và người thực tế. Dùng ID nhân viên chung cho khám và thủ thuật. Khóa tải giám sát kể cả khi cùng người giữ một khoảng trực tiếp. Giữ một khoảng giường cho thời gian dùng chung. Không nới khóa chống trùng việc trực tiếp. Giữ cuối ca gốc để đối chiếu giờ cá nhân khi tăng ca. Chờ kiểm 3.10 và 5.27, không sửa migration đã chạy.

| Thuộc tính | Chi tiết |
| --- | --- |
| **Mã tài liệu** | `ARCH-LLD-DB-001` (`v1.10`, 18/12/2026, đã kiểm migration trên PostgreSQL 18 thử) |
| **Hệ quản trị CSDL** | **PostgreSQL 18.x** (Bắt buộc bật `btree_gist` và `pg_trgm`) |
| **Quy mô mô hình** | **26 bảng vật lý**: resources-catalog 12, clinical-operations 9, identity-audit-reporting 5; manifest mục 4 là nguồn đếm migration/restore. Không xóa vật lý lịch sử đã sử dụng. |
| **Múi giờ lưu trữ** | Toàn bộ cột thời gian dùng `TIMESTAMPTZ` (lưu UTC, tầng hiển thị/báo cáo quy đổi theo `Asia/Ho_Chi_Minh`) |

Chủ dự án đã chốt dữ liệu khách hàng theo phạm vi MVP không tự hết hạn/xóa theo số ngày/tháng hoặc kích thước dataset kiểm thử. Giữ hồ sơ, liệu trình, lượt đến, chỉ định, lịch sử mã bệnh/thủ thuật/người thực hiện liên quan; truy vấn lịch sử có phân trang/lọc và quản lý dung lượng theo tăng trưởng. Xem [ADR-0005](../../openspec/changes/harden-security-rbac-reporting-and-ops/adr/0005-preserve-patient-history-without-age-expiry.md). Sau đó câu 8bB chốt giữ mọi bản backup đã tạo, xem [ADR-0006](../../openspec/changes/harden-security-rbac-reporting-and-ops/adr/0006-retain-all-created-backups.md); chính sách backup khác thời gian sống của phiên đăng nhập.

Một tài khoản được có nhiều user_sessions; logout/thu hồi từng phiên không tự làm mất phiên khác. Khóa tài khoản/đổi quyền vẫn áp dụng chính sách Auth hiện hành. Câu 7A chốt absolute10h/idle30m; không đồng nhất user_sessions với treatment_sessions. Thiết kế last_seen_at là mốc hoạt động người dùng được server chấp nhận, không tự cập nhật bởi SSE/polling/heartbeat nền.

Blueprint users thêm must_change_password và temporary_password_expires_at trong 5 bảng IAM hiện có, không thêm bảng reset-token. Ngoài tài khoản Owner, issue/reset tạo hash mật khẩu tạm, bật bắt đổi và thu hồi các phiên cũ trong cùng IAM transaction/audit; không lưu plaintext. Câu12A chốt TTL24 giờ từ lúc cấp/reset; hạn phiên bắt đổi không vượt temp expiry. Với Owner, đặt mật khẩu chính thức khi bàn giao. Hai trường mã khôi phục chỉ lưu băm và epoch, độc lập khóa sao lưu.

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
    current_bed_id      UUID REFERENCES beds(id), -- Vị trí gần nhất của máy lưu động
    storage_zone        VARCHAR(64), -- Nơi cất khi chưa gắn, không thay lịch sử gắn máy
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
    CONSTRAINT chk_assignment_range CHECK (NOT isempty(effective_range) AND lower_inc(effective_range) AND NOT upper_inc(effective_range))
);

-- 4. Nhân sự chuyên môn độc lập tài khoản. Ghi đúng người phục vụ khi điều phối xác nhận thay.
CREATE TABLE employees (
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
    id                  UUID PRIMARY KEY,
    procedure_id        UUID NOT NULL REFERENCES procedures(id),
    version_no          INT NOT NULL,
    required_device_type VARCHAR(32), -- NULL cho quy trình trực tiếp. Loại máy theo dữ liệu danh mục.
    -- Mỗi bước có stepOrder, stepKind (DIRECT, SETUP_DIRECT, MACHINE_RUN, CLOSEOUT),
    -- durationMinutes và allowCloseoutHandoff. Suy kỹ năng từ loại bước và procedure_id.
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
    id                              UUID PRIMARY KEY,
    version_no                      INT NOT NULL UNIQUE,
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
-- Seed clinical records ở DRAFT/inactive; sau 020 tạo tài khoản/role để Owner/Admin approve.
-- Không dùng approved_by giả hoặc active fallback khi chưa có policy được duyệt.

-- 8. Trạng thái vận hành tức thời của Quầy & Bàn điều phối (Singleton Row id = 1)
CREATE TABLE clinic_operational_state (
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
```

---

### 2.3. Module 2: `clinical-operations` (Người Bệnh, Liệu Trình, Khám Đầu, Phiên & Khóa GiST)

```sql
-- 9. Hồ sơ Người bệnh tối thiểu (PatientRef — Data Minimization)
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
CREATE INDEX idx_patients_name_trgm  ON patients USING gin (display_name gin_trgm_ops);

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
    completed_by_user_id UUID REFERENCES users(id), -- 104A. Có thể thiếu tài khoản gốc khi nhập lịch sử
    version             INT NOT NULL DEFAULT 1,
    UNIQUE (patient_id, course_no),
    UNIQUE (patient_id, id),
    CHECK (status NOT IN ('ACTIVE', 'COMPLETED') OR total_sessions IS NOT NULL),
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
    diagnosis_snapshot      JSONB,
    diagnosis_review        JSONB, -- Clinical review decision/source, không tự đổi mã.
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
    checked_in_by_user_id   UUID NOT NULL,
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
CREATE INDEX idx_visits_active_queue ON visits (status, queued_for_bed_at, id)
    WHERE status IN ('WAITING_INITIAL_EXAM', 'IN_INITIAL_EXAM', 'PENDING_EXTERNAL', 'PENDING_ORDER_DETAILS', 'QUEUED_FOR_BED', 'TEMPORARILY_ABSENT', 'ALLOCATED', 'IN_TREATMENT');
CREATE UNIQUE INDEX ux_patient_one_active_visit ON visits (patient_id)
    WHERE status IN ('WAITING_INITIAL_EXAM', 'IN_INITIAL_EXAM', 'PENDING_EXTERNAL', 'PENDING_ORDER_DETAILS', 'QUEUED_FOR_BED', 'TEMPORARILY_ABSENT', 'ALLOCATED', 'IN_TREATMENT');

-- 12. Khám ban đầu 5 phút trên bàn khám riêng (InitialExamination)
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
    ordered_items                   JSONB NOT NULL,
    version                         INT NOT NULL DEFAULT 1 CHECK (version > 0),
    clinical_review                 JSONB NOT NULL DEFAULT '{}'::jsonb
                                    CHECK (jsonb_typeof(clinical_review) = 'object'),
    confirmed_by_user_id            UUID NOT NULL,
    amended_at                      TIMESTAMPTZ,
    created_at                      TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (visit_id, id)
);

-- 14. Phiên điều trị trên Giường (TreatmentSession)
CREATE TABLE treatment_sessions (
    id                      UUID PRIMARY KEY,
    visit_id                UUID NOT NULL REFERENCES visits(id),
    order_id                UUID NOT NULL REFERENCES treatment_orders(id),
    bed_id                  UUID REFERENCES beds(id), -- Bắt buộc cho điều phối tại quầy.
    primary_employee_id     UUID NOT NULL REFERENCES employees(id), -- INT-13 bắt buộc cả lịch sử.
    policy_id               UUID REFERENCES scheduling_policies(id),
    dispatch_source         VARCHAR(20) NOT NULL CHECK (dispatch_source IN ('AUTO_ASSIGN', 'RECOMMENDED_APPROVED', 'MANUAL_OVERRIDE', 'RETROACTIVE')),
    dispatch_explanation    JSONB NOT NULL DEFAULT '{}'::jsonb,
    planned_start_at        TIMESTAMPTZ,
    planned_treatment_end_at TIMESTAMPTZ,
    planned_bed_release_at  TIMESTAMPTZ,
    actual_started_at       TIMESTAMPTZ,
    actual_treatment_end_at TIMESTAMPTZ,
    cleanup_confirmed_at    TIMESTAMPTZ, -- Xác nhận cuối phiên, tách khỏi dọn giường cũ khi chuyển.
    cleanup_confirmed_by    UUID,
    treatment_outcome       VARCHAR(24) CHECK (treatment_outcome IN ('NORMAL', 'INTERRUPTED_COUNTED', 'INTERRUPTED_PRESERVED')),
    status                  VARCHAR(24) NOT NULL DEFAULT 'RESERVED'
                            CHECK (status IN ('RESERVED', 'IN_PROGRESS', 'AWAITING_CLEANUP', 'COMPLETED', 'INTERRUPTED', 'CANCELLED')),
    CHECK (dispatch_source = 'RETROACTIVE' OR
           (bed_id IS NOT NULL AND policy_id IS NOT NULL AND planned_start_at IS NOT NULL
            AND planned_treatment_end_at IS NOT NULL AND planned_bed_release_at IS NOT NULL)),
    CHECK (dispatch_source <> 'RETROACTIVE' OR status IN ('COMPLETED', 'INTERRUPTED')),
    version                 INT NOT NULL DEFAULT 1,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- Chỉ hủy trước tiếp xúc. Giữ nguyên phiên đã hủy khi xếp lại cùng visit.
CREATE UNIQUE INDEX ux_one_non_cancelled_session_per_visit
    ON treatment_sessions (visit_id) WHERE status <> 'CANCELLED';
ALTER TABLE treatment_sessions ADD CONSTRAINT fk_session_visit_order
    FOREIGN KEY (visit_id, order_id) REFERENCES treatment_orders(visit_id, id);
CREATE INDEX idx_sessions_active_beds ON treatment_sessions (bed_id, status)
    WHERE status IN ('RESERVED', 'IN_PROGRESS', 'AWAITING_CLEANUP');
CREATE INDEX idx_sessions_reporting_time ON treatment_sessions (actual_started_at, status);

-- 15. Các công đoạn thực thi chi tiết của Phiên (TreatmentSessionStep)
CREATE TABLE treatment_session_steps (
    id                      UUID PRIMARY KEY,
    session_id              UUID NOT NULL REFERENCES treatment_sessions(id) ON DELETE CASCADE,
    procedure_version_id    UUID NOT NULL,
    procedure_id            UUID NOT NULL,
    CONSTRAINT fk_step_procedure_version FOREIGN KEY (procedure_id, procedure_version_id)
        REFERENCES procedure_versions(procedure_id, id),
    method_snapshot        JSONB NOT NULL, -- code/name/version tại lúc áp dụng, qua catalog port.
    procedure_execution_id UUID NOT NULL, -- Một lần method; chung ID giữa SETUP/RUN/CLOSEOUT.
    order_item_id           UUID NOT NULL, -- ID trong ordered_items; khác ID khi lặp lại method.
    sequence_no             SMALLINT NOT NULL CHECK (sequence_no >= 1),
    step_kind               VARCHAR(20) NOT NULL
                            CHECK (step_kind IN ('SETUP_DIRECT', 'MACHINE_RUN', 'CLOSEOUT', 'DIRECT', 'HISTORICAL')),
    historical_participants JSONB, -- Chỉ INT-10. Cặp employeeId và vai trò theo nguồn, không dựng đoạn giữ chỗ.
    assigned_employee_id    UUID REFERENCES employees(id), -- Người làm trực tiếp (cho SETUP_DIRECT, CLOSEOUT, DIRECT)
    monitor_employee_id     UUID REFERENCES employees(id), -- Người chịu trách nhiệm giám sát (cho MACHINE_RUN)
    machine_id              UUID REFERENCES machines(id),  -- Máy điện châm sử dụng (cho SETUP_DIRECT..CLOSEOUT)
    planned_range           TSTZRANGE, -- Chỉ được thiếu cho lịch sử RETROACTIVE, kiểm với parent tại 040.
    actual_started_at       TIMESTAMPTZ,
    actual_ended_at         TIMESTAMPTZ,
    confirmed_by_user_id    UUID,
    status                  VARCHAR(20) NOT NULL DEFAULT 'PLANNED'
                            CHECK (status IN ('PLANNED', 'IN_PROGRESS', 'PAUSED', 'COMPLETED', 'SKIPPED', 'INTERRUPTED')),
    CHECK (status <> 'PAUSED' OR step_kind = 'MACHINE_RUN'),
    effective_segments      JSONB NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(effective_segments) = 'array'),
    CHECK ((step_kind <> 'HISTORICAL' AND historical_participants IS NULL)
        OR (step_kind = 'HISTORICAL' AND status IN ('COMPLETED', 'INTERRUPTED')
            AND historical_participants IS NOT NULL AND jsonb_typeof(historical_participants) = 'array'
            AND jsonb_array_length(historical_participants) > 0
            AND actual_started_at IS NOT NULL AND actual_ended_at > actual_started_at
            AND actual_ended_at IS NOT NULL AND planned_range IS NULL)),
    UNIQUE (session_id, sequence_no),
    UNIQUE (session_id, id)
);
CREATE UNIQUE INDEX ux_history_execution ON treatment_session_steps (procedure_execution_id)
    WHERE step_kind = 'HISTORICAL';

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
    portable_move_id    UUID, -- 040, liên kết người chuyển với máy, không phải một thủ thuật.
    CHECK (portable_move_id IS NULL OR
           (session_id IS NOT NULL AND resource_kind IN ('MACHINE', 'STAFF_DIRECT'))),
    occupied_range      TSTZRANGE NOT NULL,
    work_ended_at       TIMESTAMPTZ, -- Productive end tách khỏi transition tail của ACTUAL staff.
    bed_contact_at      TIMESTAMPTZ, -- Chỉ BED/ACTUAL, có thể sớm hơn giờ bắt đầu thủ thuật.
    unused_verified_by  UUID REFERENCES users(id),
    unused_verified_at  TIMESTAMPTZ,
    CHECK ((unused_verified_by IS NULL) = (unused_verified_at IS NULL)),
    CHECK (unused_verified_at IS NULL OR (reservation_phase = 'ACTUAL'
           AND resource_kind = 'BED' AND bed_contact_at IS NULL)),
    bed_vacated_at      TIMESTAMPTZ,
    cleanup_started_at  TIMESTAMPTZ,
    cleanup_min_minutes INT CHECK (cleanup_min_minutes > 0),
    cleanup_pauses      TSTZMULTIRANGE NOT NULL DEFAULT '{}',
    cleanup_employee_id UUID REFERENCES employees(id),
    cleanup_confirmed_at TIMESTAMPTZ,
    cleanup_confirmed_by UUID,
    CHECK (num_nonnulls(bed_contact_at, bed_vacated_at, cleanup_started_at, cleanup_min_minutes, cleanup_employee_id, cleanup_confirmed_at, cleanup_confirmed_by) = 0
           OR (reservation_phase = 'ACTUAL' AND resource_kind = 'BED' AND session_id IS NOT NULL)),
    CHECK (bed_vacated_at IS NULL OR (bed_contact_at IS NOT NULL AND bed_vacated_at >= bed_contact_at)),
    CHECK ((cleanup_confirmed_at IS NULL) = (cleanup_confirmed_by IS NULL)),
    CHECK ((cleanup_started_at IS NULL) = (cleanup_min_minutes IS NULL)),
    CHECK (cleanup_started_at IS NULL OR (bed_vacated_at IS NOT NULL AND cleanup_started_at >= bed_vacated_at
           AND cleanup_employee_id IS NOT NULL)),
    CHECK (cleanup_confirmed_at IS NULL OR (cleanup_started_at IS NOT NULL
           AND cleanup_confirmed_at >= cleanup_started_at + make_interval(mins => cleanup_min_minutes))),
    status              VARCHAR(16) NOT NULL DEFAULT 'ACTIVE'
                        CHECK (status IN ('ACTIVE', 'RELEASED')),
    CHECK (NOT (reservation_phase = 'ACTUAL' AND resource_kind = 'BED' AND status = 'RELEASED')
           OR (bed_contact_at IS NULL AND unused_verified_at IS NOT NULL)
           OR (bed_contact_at IS NOT NULL AND cleanup_confirmed_at IS NOT NULL)),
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
```

---

## 3. Reservation, khóa và lịch sử

Mọi range nửa mở [start,end), lower hữu hạn và không rỗng. `reservation_phase=PLANNED` hữu hạn; `ACTUAL` có thể upper unbounded cho tới khi xác nhận. GiST khóa theo `(resource_kind, resource_id, reservation_phase, occupied_range)` khi ACTIVE. Planned không phải quyền bắt đầu trên tài nguyên đang bận thực tế; xem [Backend protocol](03-backend-lld.md#2-transaction-và-ownership).

| Resource | PLANNED | ACTUAL |
| --- | --- | --- |
| BED | Toàn phiên, đệm chuyển và dọn theo bản đã duyệt | Từ RESERVED tới xác nhận dọn từng giường đã dùng. Chỉ hủy giữ chỗ chưa dùng sau xác minh |
| EXAM_DESK | Planned exam duration theo policy | Từ start exam đến confirm complete, không tự nhả theo clock |
| STAFF_DIRECT | Chuyển máy lưu động, pha trực tiếp và hợp các đệm chuyển việc, dọn của người vừa làm | Giữ đến hết đệm và xác nhận dọn cuối nếu có. Không giữ trực tiếp suốt MACHINE_RUN |
| MACHINE | Từ move/setup đến CLOSEOUT, một phút chuyển cùng người khi đổi giường | Từ acquire/move thực tế đến confirm CLOSEOUT; không nhả khi hết planned time |

Trần monitor không được bảo vệ bằng EXCLUDE STAFF_DIRECT: mọi commit/start/handoff và cập nhật trần khóa employee rồi sweep-line max windows, cùng tx và cùng protocol với duty/qualification writers. Dùng trần riêng được OWNER/ADMIN duyệt trên employees, NULL hoặc 0 không nhận giám sát mới. Dùng version hiện có và audit trước/sau để dựng lịch sử. Giảm trần dưới tải đang chạy phải báo vượt tải, giữ thực tế và xét lại kế hoạch chưa chạy. Count mỗi machine-run một lần, dùng actual open range cho IN_PROGRESS. Actual overrun invalidate/replan PLANNED phần chưa bắt đầu thay vì kéo một range hữu hạn vào claim tương lai; không thay actual history. Release/swap/handoff đóng segment cũ, giữ lại row và append audit, mở segment mới. Khi phase/bước đã bắt đầu hoặc hoàn tất, PLANNED claim tương ứng chuyển RELEASED và giữ history; không để planned cũ khóa giả việc đã xong. Future steps chưa bắt đầu vẫn qua revalidation/replan.

**83A, 88A+B.** Khi chốt nhiều lượt đồng thời, dùng một mã nhóm và mốc bắt đầu dự kiến chung trong dispatch_explanation. Không xét thứ tự INSERT để ghi vượt. Khóa cả nhóm và kiểm phiên bản cùng dữ kiện. Nếu một phần mất hiệu lực thì rollback cả nhóm. Lưu chế độ, phiên bản, lý do chọn, trạng thái kết thúc tìm kiếm và số ứng viên đã kiểm. Không ghi phân công từ xem trước, dự báo hoặc mô phỏng.

**84A.** Chỉ đổi người trên phân công Auto chưa tiếp xúc, cùng khách, giường, chỉ định và giờ. Kiểm chế độ hiện hành. Bằng chứng chưa dùng cho lần thay phải gắn với phiên bản hiện tại và đoạn giường, lưu người xác minh, thời điểm và lý do qua audit. Không dùng unused_verified_at của thao tác nhả giường cho lần thay, không suy chưa dùng từ NULL. Giữ BED/ACTUAL và mọi công việc thật. Cập nhật phần PLANNED bị ảnh hưởng và người chính dự kiến nếu cần, lưu vết người cũ, người mới, revision và khóa chống lặp trong cùng giao dịch. Nếu tiếp xúc tới trước thì không tự thay.

**85A.** 030 lưu mốc xét lại, lý do và Leader trên visits, giữ queued_for_bed_at và bypass_count. Kiểm giờ máy chủ dưới khóa và cùng ca, chỉ ghi khi đang chờ giường và không giữ nguồn lực. Mốc phải sau hiện tại và trước shiftEnd. Đến hạn không phụ thuộc vào tác vụ dọn cờ. Đọc lại khi khởi động và trước khi ghi. Khi kết thúc chờ, chuyển vắng hoặc đóng lượt, giữ lịch sử qua audit và xóa ba trường hiện hành cùng nhau. Sau khi vắng, trở lại vẫn kiểm điều kiện và không hồi sinh hẹn đã hết.

**86A.** 040 thêm portable_move_id trên hai dòng MACHINE và STAFF_DIRECT trong cùng phase. Kiểm đúng một máy, một người và cùng lần chuyển, phiên, giờ bắt đầu khi tạo cặp qua Repository trong một giao dịch. Kế hoạch giữ người trọn phút di chuyển. Khoảng máy bắt đầu từ lúc chuyển và tiếp tục qua SETUP tới CLOSEOUT, không đặt thêm một khoảng máy chồng tại đích. Nếu việc chuyển kéo dài, giữ việc thật tới xác nhận rồi tính lại phần chưa làm. Nếu hủy bước điều trị sau khi đã chuyển, phải chốt vị trí và giờ trả máy thực tế. Ghi vị trí đầu và cuối, người, giờ và lý do trong audit. Tách dòng người chuyển khỏi đoạn thực hiện lâm sàng. Không tạo procedure_execution_id riêng cho việc chuyển.

Khóa toàn bộ tập affected theo patient/course/visit/session/employee/bed/machine IDs tăng dần, singleton config/revision cuối. Semantic config_version khác board_revision; cập nhật revision trong cùng tx và chỉ publish sau COMMIT. Mỗi adapter chỉ đọc/ghi bảng owner qua scope/port, cùng opaque context không cấp global repositories.

Employee duty/pending lưu hiện trạng; timeline nằm trong audit_logs: EMPLOYEE_CREATED, DUTY_CHANGE_REQUESTED, DUTY_STATUS_CHANGED, EMPLOYEE_CAPABILITY_CHANGED, RESOURCE_STATUS_CHANGED có effectiveAt và before/after có schema. Khóa employee khi đổi duty hoặc qualifications. Nghỉ pending loại khỏi nhận mới ngay, giữ việc/monitor tới handoff. Seed duty OFF_DUTY; không suy attendance từ login, ngày hoặc giờ ca.

**68A–69A.** OWNER/ADMIN duyệt một tập kỹ năng cho mỗi kỳ [từ, đến) của cặp nhân viên và thủ thuật. NULL ở cuối là chưa định ngày hết hạn. Khi thay một kỹ năng, khóa nhân viên, kết thúc kỳ cũ và ghi tập đầy đủ cho kỳ mới trong cùng giao dịch. Không xóa kỳ đã dùng. Kiểm kỹ năng tương ứng DIRECT, SETUP_DIRECT, MACHINE_RUN và CLOSEOUT suốt bước, kể cả khi có hai kỳ liền nhau. Không lấp khoảng trống bằng suy đoán. Lịch và trần giám sát được kiểm riêng. Dùng [btree_gist](https://www.postgresql.org/docs/18/btree-gist.html) đã có ở 001_extensions cho phép so bằng UUID trong ràng buộc loại trừ.

**Hàng chờ.** Giữ nguyên queued_for_bed_at và bypass_count khi tạm vắng trong cùng ca. Ghi trong audit_logs các lần vắng, trở lại và vượt lượt, gồm thời điểm, lý do, actor hoặc SYSTEM và cặp visit trước/sau. Khóa các visit bị ảnh hưởng theo thứ tự chung, kiểm lại revision cùng điều kiện, chống trùng theo cặp trên lịch sử đã commit trước khi tăng. Chỉ tính người chờ có mặt. Không suy ra vắng từ đồng hồ. Hủy RESERVED chỉ khi xác minh chưa dùng, đóng giữ chỗ và chuyển bước PLANNED sang SKIPPED có lý do trong cùng giao dịch. Lượt trở lại có thể nhận session mới, không hồi sinh lệnh cũ.

**75A, 77A.** Chỉ một liệu trình mở (PENDING_INITIAL_EXAM hoặc ACTIVE) và một lượt hoạt động cho mỗi bệnh nhân. Khóa bệnh nhân trước khi đọc, mở hay nhập liệu trình. Lượt nhận thật có windowKey theo ngày. Sau khi xác minh hoãn, đóng lượt chờ bằng LEFT_WAITING với SHIFT_CAPACITY_DEFERRED, hủy khám WAITING và các kế hoạch chưa dùng trong cùng giao dịch. Không đụng IN_PROGRESS. Khi khách thực sự trở lại ca khác, tạo lượt mới theo cửa nhận, cùng hồ sơ, liên kết deferred_from_visit_id duy nhất đến lượt hoãn đã đóng. Kiểm đúng lý do, thứ tự thời gian và ca khác tại Application. Không sao chép mốc chờ hoặc số lần bị vượt. Lượt cũ chưa giải quyết vẫn chặn tiếp nhận trùng. Khi đã gán nhưng chưa dùng, xác minh chưa tiếp xúc, trả giữ chỗ và đóng lượt hoãn cùng giao dịch, không đưa lại vào hàng giữa hai thao tác.

**78A–79A.** PENDING_EXTERNAL không giữ bàn hoặc giường. Lưu nguồn y lệnh, người chuyên môn, quyết định, lý do, thời điểm và phiên bản vào external_order_evidence. Khi cần khám, chuyển cùng lượt sang chờ khám. FK ghép buộc bản khám khớp liệu trình của lượt. Khám COMPLETED diễn tả đã kết thúc thực tế, kể cả khi còn thiếu gói hoặc số buổi. Lưu kết quả và người xác nhận, giữ đệm rồi trả bàn và người. PENDING_ORDER_DETAILS giữ lượt hoạt động, liệu trình vẫn chờ hoàn chỉnh và initial_exam_done ghi nhận đã khám. Bổ sung trên kết quả đó có audit, không tạo lần khám thứ hai. Nếu lượt đã hoãn, đối chiếu lại kết quả của cùng liệu trình khi nhận lượt mới và ghi chỉ định của lượt mới. Không sửa lịch sử lượt cũ.

**76A.** Đoạn BED/ACTUAL ghi giờ tiếp xúc riêng khi nằm sớm hoặc cùng lần bắt đầu khi trùng giờ. Mọi lệnh ghi, nhả chỗ hoặc chuyển giường khóa cùng phiên và đoạn, so và tăng version của phiên. NULL ở bed_contact_at không chứng minh giường chưa dùng. Chỉ giải phóng khi đã xác minh chưa dùng hoặc khi đã dùng và vệ sinh xong. Nếu rời trước khi thực hiện, ghi bảo lưu và dọn bởi người có mặt, không tạo bước thực hiện hoặc cộng buổi.

**[97A–102A](../process/records.md#arch-review-q97-q102-20261217) · 010/030.** Tham số nằm trong [hợp đồng cấu hình](../requirements/configurable-dispatch.md). Tạo cấu hình vận hành ban đầu ở 010. 050 chỉ nạp dữ liệu mẫu được cho phép, không ghi đè bản đã có. Xác nhận tổng riêng trên treatment_courses và bản gói nguồn. Không thêm số buổi mặc định vào mọi lần đọc. course_overrun_ack chỉ lưu sau xác nhận hợp lệ, gồm visitId, courseId, courseVersion, total, completed, next, actorUserId, reason, recordedAt. Kiểm cấu trúc và số liệu dưới khóa khi ghi và dùng. Thay đổi tổng, tiến độ, lượt hoặc căn cứ làm hết hiệu lực. Audit giữ mọi phiên bản. Chỉ tổng bằng NULL mới là chưa xác định, số 0 không hợp lệ. Lịch sử vượt có chứng cứ không phải lỗi giới hạn CSDL.

**[103A–105A, 108B](../process/records.md#arch-review-q103-q108-20261217) · 010/030.** 010 lưu auto_resume_required trước khi bộ Auto hoạt động sau dừng bất thường. Chỉ lệnh tiếp tục đủ quyền mới gỡ, không xóa khi thoát sạch hoặc đổi chế độ. Đổi tiêu chí phụ tăng config_version. Ngưỡng GB thuộc cổng cấu hình riêng, kiểm backup_config_version và tăng số này cùng audit. NULL nghĩa là chưa cấu hình, phải hiển thị và hoàn tất lúc bàn giao. Không thay lịch do chỉnh ngưỡng ổ.

030 khóa bệnh nhân và liệu trình theo cùng thứ tự khi đóng, tiếp nhận, tính buổi hoặc nhập bù. Đọc lại các lượt và phiên liên quan, cả phần tạm dừng, dọn và kết quả chưa chốt. Khi đủ điều kiện, ghi COMPLETED từ ACTIVE, completed_at, completed_by_user_id, tăng version và audit trong cùng giao dịch. Qua INT-10 giữ nguồn lịch sử nếu không có tài khoản gốc, không gán người nhập làm người kết thúc. RPT-03 đọc completed_sessions > total_sessions với tổng đã xác nhận qua cổng clinical, không nhân dòng theo phiên hoặc người.

**107A · 020/040.** Dùng audit_logs của IAM với entity_type = DAILY_EXPORT và entity_id là ngày YYYY-MM-DD. Cổng audit ghi DAILY_EXPORT_INVALIDATED cho tập ngày bị ảnh hưởng bởi báo cáo đã xuất cùng giao dịch SEC-07. Sự kiện đính chính SEC-07 luôn giữ ngày cũ và mới cùng revision để phát hiện sửa trong lần xuất đầu. Dùng after_state có cấu trúc lưu mã bản xuất, epoch, revision, phạm vi, mốc sửa và tham chiếu cần thiết theo loại sự kiện. Không sao chép tệp hoặc đường dẫn. Lấy mốc sửa mới nhất theo board_revision được cấp dưới khóa singleton, không sắp theo giờ máy. DAILY_EXPORT_SAVED chỉ giải quyết đúng mốc của bản đầy đủ. Các sự kiện lưu và sửa nối thêm qua chỉ mục hiện có. Không xóa nhắc còn hiệu lực khi xoay epoch, không nhận biên nhận cũ. Xem [ADR-0014](../../openspec/changes/harden-security-rbac-reporting-and-ops/adr/0014-daily-export-reconciliation.md).

Các cặp đồng thời ghi rõ hai bước, phiên bản và điều kiện đệm trong phạm vi đã duyệt. Kiểm giao của chính sách, gói, y lệnh và xác nhận từng ca. Mặc định rỗng tức tuần tự, không mở tự động cho thủ thuật mới. Kiểm từng cặp phiên bản qua catalog. Dùng stable orderItemId cho từng vị trí kể cả khi lặp thủ thuật.

**OC-04 · Kiểm chứng 040 ngày 18/12.** [Migration thực thi](../../src/backend/infrastructure/database/migrations/040_treatment_execution.sql) giữ nguyên 26 bảng. [Bài nâng cấp](../../tests/integration/upgrade-040.test.ts) chạy 031 đến 040 rồi áp phần bắt đầu tại `-- OC04-GUARDS-20261218:` trên schema 040 cũ đã có giữ chỗ. Với cơ sở dữ liệu mới chạy cả tệp một lần. Với đúng bản 040 cũ chỉ áp phần bổ sung một lần trong giao dịch sau khi đối chiếu revision và dữ liệu. Nếu ràng buộc không thỏa, rollback và kiểm tra lịch sử, không tự xóa chứng cứ. Chưa áp dụng bản cài khách. Khối này bảo vệ dấu tiếp xúc và xác minh trả giường, trừ `cleanup_pauses` khi xác nhận, kiểm đoạn hiệu lực và cặp máy di động với người chuyển tại commit. `dispatch_explanation.reviewed` giữ các phiên bản đã xét. `pendingReview` đánh dấu các bước phải xét lại sau quá giờ.

**90A–92A, 95A–96A · 040.** effective_segments trên bước giữ các đoạn hiệu lực gồm định danh đoạn, loại, người, vai trò hoặc máy, giờ bắt đầu và kết thúc, nguồn ghi. Chỉ có một đoạn trực tiếp đang mở trên mỗi bước. Tách các khoảng chạy máy, ngừng, mất giám sát và bàn giao. Không suy máy đã chạy từ occupied_range. Giữ các mốc gốc và actor trong audit, kiểm tập đoạn theo session version. Liên kết xác nhận tiếp tục, đã thấy quá hạn và đính chính với đúng lần sự kiện qua audit có cấu trúc. Không sửa ACTUAL cũ khi đính chính. Bản hiệu lực là nguồn đọc thống nhất cho báo cáo và ưu tiên, actual holds vẫn bảo vệ lịch thật. HISTORICAL giữ nguồn riêng theo INT-10.

**Từng giường và người dọn.** Giữ BED/ACTUAL cho đến xác nhận sạch riêng từng đoạn. Giờ bắt đầu dọn không trước giờ rời và kết thúc sử dụng đoạn. Hệ thống lấy cleanup_min_minutes từ bản áp dụng cho đoạn khi bắt đầu dọn, không lấy từ yêu cầu người dùng. Kiểm lại thời gian thực sự dọn, trừ mọi khoảng ngừng có ghi nhận. Mặc định người vừa làm dọn trong đệm. Công việc chuyên môn kết thúc tại work_ended_at. Khi phải thay người theo 94A, kiểm quyền Leader, lý do, lịch người nhận và thời điểm bàn giao, giữ STAFF_DIRECT đúng từng khoảng. Không tính đoạn chỉ dọn vào thời gian điều trị. Dọn giường cũ không chốt buổi. Giường còn hỏng vẫn bị khóa.

**Sự cố.** Audit ghi thời điểm mất nguồn lực, khoảng trống giám sát, xác nhận chuyên môn, lý do và bàn giao theo các ID cũ/mới. Khi chuyển cập nhật bed_id hiện hành, giữ session và procedure_execution_id. Chốt dọn đoạn cũ theo reservation ID, không ghi cleanup cuối phiên hoặc cộng buổi. Không suy ra đang giám sát từ phân công trước khi xảy ra sự cố.

Clinical snapshot: mỗi order item có ID; mọi phase của một lần phương pháp chia sẻ procedure_execution_id, procedure_id, method_snapshot. Repeated method có ID mới. Các đoạn hiệu lực theo 95A và MONITOR_HANDOFF audit lưu ai thực hiện, effectiveAt và role; actor bấm xác nhận là trường khác. MethodGuard/Excel/KPI đếm DISTINCT execution ID; chỉ completed đủ phases hoặc lần lịch sử được xác nhận hoàn tất tăng usage, không lấy số dòng export, planned, SKIPPED hoặc cancelled. MethodGuard khóa patient, không reset theo course/employee/catalog version; đủ L lần rồi cần phương pháp khác hoàn tất và đủ D × 24 giờ mới cho quay lại.

patient_diagnoses là lịch sử clinical được xác nhận; supersede với lý do và nguồn, không xóa. visits lưu diagnosis_snapshot tại thời điểm thực hiện và review decision riêng cho từng lượt khi đã có đủ ngưỡng R (khởi tạo 42) lượt hoàn tất liên tiếp cùng mã chính. Không đổi mã tự động theo bộ đếm; trạng thái bảo hiểm không được suy từ việc thay code. Active code không sửa code identity sau khi dùng; đổi label có version/audit, snapshot cũ không đổi.

**80A–82A.** Kiểm theo từng procedure_id, hợp nhất các lần đã hoàn tất, đang thực hiện và các mục dự kiến chưa thực hiện, loại trùng cùng lần. Kết quả dự kiến không tăng số thực tế. Ràng buộc diagnosis_review với visit, mã logic, phiên bản và căn cứ đã đọc, ghi quyết định, người, mốc và nguồn. Xác nhận lượt 43 không cho phép lượt 44. Với dữ liệu nhập, historical_evidence giữ nguồn, tham chiếu người xác nhận gốc có căn cứ, phiên bản lịch sử, dấu vân tay và kết quả đối chiếu. confirmed_by_employee_id và confirmed_by_user_id định danh chuyên môn xác nhận trong ClinicFlow, verified_at ghi thời điểm đối chiếu, effective_from giữ ngày hiệu lực gốc. Người duyệt ghi lưu riêng trong audit theo nhóm. Không dùng tài khoản hiện tại giả danh nguồn hoặc tự dựng người cũ. Không hồi tố áp điều kiện dùng mới lên sự thật lịch sử.

**70A.** Trong từng danh mục, code là định danh logic bất biến, không tái sử dụng cho nghĩa khác. id là UUID của từng bản. version là số bản nội dung, row_version dùng phát hiện sửa đồng thời. Soạn DRAFT riêng, kiểm phiên bản kỳ vọng, khóa bản đang dùng nếu có, chuyển bản cũ sang SUPERSEDED và công bố bản mới trong một giao dịch. [Chỉ mục duy nhất có điều kiện](https://www.postgresql.org/docs/18/indexes-partial.html) chặn hai ACTIVE cùng mã. Nếu xung đột, rollback toàn bộ rồi đọc lại. Không sửa nội dung đã duyệt. Các mục gói và FK đến gói, mã bệnh đều trỏ đúng bản. So chuỗi cùng mã bằng code logic, hiển thị theo snapshot. Không tự nâng phiên bản chỉ định cũ.

**71A–72A.** treatment_orders.version tăng khi sửa. clinical_review lưu bằng chứng theo orderItemId, nhóm phụ thuộc hoặc toàn chỉ định, phiên bản nội dung đã duyệt, người, thời điểm, nguồn và lý do. Lưu vết trước và sau trong audit. Khi sửa, liên kết rõ các xác nhận còn giá trị sang bản mới sau đối chiếu, không sửa chứng cứ cũ. Kiểm hiệu lực khi phân công và bắt đầu kể cả khi chưa cập nhật bản ghi sau khi danh mục ngừng dùng. Thiếu chứng cứ hoặc không xác định được phạm vi thì giữ phần chưa làm để duyệt lại toàn bộ. Giữ nguyên phần thực tế.

**73A–74A.** Repository dùng pg, SQL tham số hóa và PgUnitOfWork. Application kiểm mọi cặp thủ thuật và phiên bản qua cổng catalog, kể cả JSON và lịch sử. [FK ghép](https://www.postgresql.org/docs/18/ddl-constraints.html#DDL-CONSTRAINTS-FK) bảo vệ thêm các dòng bước ở 040. Tính đúng cặp và quyền dùng phiên bản tại thời điểm nghiệp vụ được kiểm riêng. Không áp tình trạng hiện tại ngược lên lịch sử đã đối chiếu.

**OC-07 POS-25-S9.** Drizzle ánh xạ `condition_groups`, `condition_details`, `clinic_rooms` theo 065–066 và chỉ đọc `beds.id`, `beds.room_zone` để đếm trạm, kể cả phòng trống. Migration SQL quản lý DDL, mặc định, quyền, khóa và ràng buộc. Khi đổi cột hãy kiểm ánh xạ và đối chiếu với PostgreSQL thật. Không dùng Drizzle Kit để đồng bộ schema.

Normal hoặc interrupted finish đều qua AWAITING_CLEANUP với treatment_outcome. Cleanup NORMAL -> COMPLETED; interrupted outcome -> INTERRUPTED terminal. visits.counted_in_course chốt ở finish/interrupt, course_counted_at chỉ ghi một lần dưới course/visit/session lock; bảo lưu=false không cộng buổi. Cleanup cuối đủ thời gian thực kể từ cleanup_started_at hợp lệ và có người xác nhận. Reconfirm không cộng lại. Course pending cho total_sessions NULL; chuyển ACTIVE/COMPLETED bắt buộc có số buổi >=1 và cho phép số thực vượt tổng theo INT-14. Foreign-key cross patient/course/order được repository kiểm dưới aggregate lock; không tin IDs ghép từ client.

### 3.1. Snapshot ca và phục hồi

Calendar/active window thuộc resources-catalog, strict schema và config_version bảo vệ thay đổi. Seed PAUSED; mở từng dated window bằng hành động có quyền, không tự mở theo clock. Lưu snapshot đang mở và extension duyệt có reason/actor/until<=shiftEnd; audit mọi lần duyệt/hủy/gia hạn. Sửa calendar chỉ áp dụng ca chưa mở. Deadline đọc bằng Clock port ánh xạ DB wall-clock sau khóa, không dùng transaction-start now() hoặc client time khi request đợi qua cutoff. Check-in ghi intake_window_snapshot; expiry không cần job chạy đúng giây để chặn lượt mới.

**Tự gán (câu 52 đã chốt)**. Giữ mặc định RECOMMEND_ONLY. Giao dịch tự gán đọc lại dispatch_mode và phiên bản dưới khóa. Ghi actor_kind SYSTEM, không gắn actor_user_id của người trực, kèm nguồn AUTO_ASSIGN, phiên bản và lý do. Lệnh nền dùng khóa lượt, version và chỉ mục duy nhất trên phiên chưa hủy để chống trùng. Khóa idempotency của người dùng vẫn yêu cầu actor_user_id.

Restore runbook có marker/startedAt ngoài DB được phục hồi. Bootstrap restore xoay recovery_epoch, bật review_required, PAUSED và revoke toàn bộ user_sessions đã restore trước normal readiness; restart thông thường không làm vậy. Đối chiếu physical state/history, ghi audit/evidence; patient còn history chưa rõ giữ history_review_required và không nhận điều trị mới. FK recovery_reviewed_by_user_id bổ sung trong020 sau users. Epoch+revision đi qua public DTO/SSE/commands; idempotency namespace theo epoch để revision rollback sau PITR không replay lệnh cũ. Không đưa credential commands vào idempotency cache.

**Owner (46A/53A)**. Khóa khởi tạo theo định danh bộ dữ liệu, kiểm dấu bàn giao cùng trạng thái IAM. Tạo Owner một lần với must_change_password=false và không có hạn tạm. Ghi băm mã khôi phục cùng recovery_epoch hiện tại. Dùng mã dưới khóa hàng user, đối chiếu epoch rồi thay băm, đổi mật khẩu, tăng token_version và thu hồi phiên trong một giao dịch. Phục hồi phải vô hiệu hai trường trước khi cho phép đăng nhập. Cài lại không bật thiết lập mới.

**63A · Định danh bộ dữ liệu.** Migration 010 nhận ID đã tạo ở lần cài mới có xác minh, seed singleton PAUSED. Resources-catalog giữ dataset_id bất biến qua các cổng cập nhật ca. Đối chiếu với cấu hình cài đặt trước khi ghi. Không tái sinh ID do thiếu dòng hoặc mất cấu hình. Dữ liệu cũ thiếu định danh cần quy trình đối chiếu trước nâng cấp. ID nhận diện bộ dữ liệu, recovery_epoch nhận diện lần phục hồi. Không dùng một giá trị thay giá trị kia. 020 mới cấp khả năng tạo Owner theo phiên bàn giao 62A.

Mọi field trên là blueprint trong26 bảng hiện có; external recovery marker không được lấy duy nhất từ cờfalse trong backup. RTO gồm restore, đối chiếu và safe readiness; không ghi đạt từ app smoke. Xem OPS-05/ADR-0010.

## 4. Manifest migration va thu tu phu thuoc

Nguồn SQL hiện hành ở [infrastructure/database/migrations](../../src/backend/infrastructure/database/migrations/). Dùng thứ tự 001 → 010 → 020 → 030 → 031 → 040. [Khởi tạo danh mục](../../src/backend/infrastructure/database/initialize-catalog.ts) nhận SQL 010 trong giao dịch khởi tạo. Việc di chuyển tệp không thay nội dung, chủ bảng hoặc thứ tự thực thi và không yêu cầu chạy lại migration trên dữ liệu hiện có.

| Migration dự kiến | Owner/change | Bảng mới | Kiểm chứng bắt buộc |
| --- | --- | --- | --- |
| 001_extensions | OC-01 infrastructure foundation | 0: btree_gist, pg_trgm | PG18 thật, PgUnitOfWork commit/rollback/cách ly, readiness và test database |
| 010_resources_catalog | OC-02 | 12: beds, machines, station_device_assignments, employees, employee_qualifications, procedures, procedure_versions, service_packages, service_package_items, scheduling_policies, clinic_operational_state, diagnosis_codes | Định danh bộ dữ liệu và PAUSED, cờ chờ Auto và ngưỡng GB riêng, machine+bed assignment exclusion, policy single active, đệm và ngưỡng dương theo bản, gợi ý số buổi, tiêu chí phụ và ngưỡng nhắc, kỳ kỹ năng không chồng và phiên bản gói/mã bệnh |
| 020_identity_audit | OC-06 phần SEC, sau 010 | 5: users, user_roles, user_sessions, audit_logs, idempotency_keys | Auth/runtime DB role riêng, audit ngày xuất và trigger và REVOKE, links approvals/users thêm bằng ALTER sau users |
| 030_intake_diagnoses | OC-03, sau 010/020 | 6: patients, patient_diagnoses, treatment_courses, visits, initial_examinations, treatment_orders | Xác nhận vượt trên lượt, kết thúc theo quyền, đếm thực, pending course NULL, valid clinical diagnosis, không trùng liệu trình mở hoặc lượt hoạt động, ca, lượt hoãn và hẹn xét lại, FK khám đúng cặp, căn cứ lịch sử, history và identity FK, phiên bản và phạm vi duyệt chỉ định |
| 031_exam_reservations | OC-03, sau 030 | 1: resource_reservations bản exam-only | Chỉ có initial_exam_id NOT NULL; chưa có session_id/session_step_id; check owner initial exam và GiST phase, trả sau xác nhận và đệm kể cả chờ bổ sung; exam/direct contention trên PG18 thật |
| 040_treatment_execution | OC-04, sau 031 | 2: treatment_sessions, treatment_session_steps; ALTER resource_reservations | Thêm session/step IDs và FKs, initial_exam_id nullable + owner XOR; FK ghép thủ thuật và phiên bản, procedure execution identity/actual holds, đoạn hiệu lực, tạm ngừng, tiếp xúc, giờ dọn theo cấu hình, xác minh chưa dùng và cặp chuyển máy; 50x contention |
| 050_integrity_and_seed | OC-02/03/04/06 | 0 | FK/check/index bổ sung và seed synthetic có nhãn, clinical seed DRAFT/inactive chờ Owner/Admin duyệt sau IAM020; đối chiếu manifest cuối 26 bảng |

Không đòi OC-03 tạo bảng session giả hoặc chờ xong OC-04 mới kiểm exam. OC-06 SEC là lát cắt sớm có dependency 010; KPI/Ops/export là lát cắt sau, không đóng cả OC-06 từ auth pass. 031 -> 040 là migration ALTER giữ nguyên reservations khám, không drop/create mất dữ liệu. Test up trên database trống và upgrade từ 031 có exam data trên PostgreSQL 18 thật; down/forward recovery theo rủi ro, không dùng PostgreSQL giả.

DDL trong mục 2 mô tả schema cuối; 031 là tập con đã nêu. Extension/DDL chạy bằng migration role; runtime role không sở hữu schema/table, không ALTER/DROP/disable trigger. Runtime chỉ INSERT/SELECT audit_logs, không UPDATE/DELETE/TRUNCATE; trigger bổ sung chặn mutation. Grants phải liệt kê trong 020, không chỉ ghi trigger là đủ quyền tối thiểu. Constraints chống DELETE lịch sử không dựa vào ON DELETE CASCADE làm quy tắc nghiệp vụ: HTTP không cung cấp physical delete cho đối tượng đã dùng, runtime catalog writes chỉ qua soft-retire; test preservation.

Backfill chỉ ghi historical actual facts và audit trong clinical owner, không ACTIVE current claims, không làm giường đổi trạng thái hiện tại. Kiểm duplicate command/patient/time, count-course/usage/review minh bạch; dữ liệu cũ vi phạm policy được gắn cờ, không sửa sự thật để vượt giới hạn. Export/metrics REPEATABLE READ READ ONLY chốt revision/data snapshot, dùng public read ports cùng tx; không SQL join xuyên owner. Restore manifest tính cả 26 bảng, FK/index/trigger/sequence-of-migrations và audit counts/checksums.

**INT-10 sau migration 040**. Mã nguồn buổi kết hợp hệ thống, định danh bệnh nhân, mã liệu trình và mã buổi ổn định, duy nhất trên toàn bộ lần nhập. Cùng khóa và dữ kiện thì bỏ qua. Cùng khóa nhưng dữ kiện khác hoặc trùng nghi vấn với phiếu đã nhập thì đối chiếu. Mã lần thực hiện ổn định trong buổi ánh xạ tới một procedure_execution_id, dùng chung qua các bước và nhiều nhân viên. Không tăng completed_sessions theo số dòng tệp. Ghi dữ liệu và kiểm lại bộ đếm trong giao dịch theo bệnh nhân.

**87B · INT-13.** Đối chiếu theo khóa buổi gốc, hợp nhất nhân viên tham gia trên tất cả các thủ thuật. Với nhiều nhân viên, người có quyền xác minh phải xác định một người chính trong tập đã đối chiếu và có căn cứ. Lưu primary_employee_id bắt buộc cùng liên kết chứng cứ, phiên bản và nguồn. Giữ riêng tất cả người thực hiện trong historical_participants. Tính vào dấu vân tay nghiệp vụ cả lựa chọn người chính để phát hiện nạp lại khác dữ kiện. Thiếu, sai hoặc không rõ thì không ghi cả nhóm bệnh nhân. Không ép nạp lịch sử khi bắt đầu mới.

Một lần đã làm trong tệp v1 chỉ có cặp thời điểm ở cấp thủ thuật. Ghi một bước HISTORICAL trên phiên RETROACTIVE cho lần đó, kèm danh sách nhân viên và vai trò đã đối chiếu. Không tạo SETUP, RUN, CLOSEOUT giả. Migration 040 và bộ ghi lịch sử kiểm đúng loại phiên, định danh nhân viên hợp lệ qua cổng danh mục, không trùng người hoặc trộn với các bước vận hành cho cùng một lần. Không suy số phút làm trực tiếp của mỗi người từ độ dài thủ thuật. Xem [hợp đồng báo cáo](../requirements/verification-contracts.md#3-excel-thực-hiện-hằng-ngày) nếu cần tính riêng thời gian.

Không cần đánh dấu đã chuyển hệ thống trước khi dùng mới. Thiếu tệp, hủy, dòng trống hoặc nhóm Excel chưa chốt không tự đặt history_review_required. Chỉ cập nhật lịch sử khi xác nhận từng bệnh nhân hợp lệ. Không ghi một phần người có lỗi, không xóa hay đặt lại dữ liệu có sẵn. Sau khi bổ sung, tính lại theo thời điểm thực tế trên cả lịch sử mới và cũ. Các cờ đối chiếu sau phục hồi có vòng đời riêng.

Chỉ lịch sử RETROACTIVE đã kết thúc được thiếu kế hoạch, chính sách điều phối hoặc giường khi nguồn không ghi. Migration 040 kiểm planned_range của bước theo phiên cha và chặn tạo giữ chỗ ACTIVE từ lịch sử. Lưu dữ kiện thực tế theo nguồn, tách người nhập, không tự tạo thông số kế hoạch. Đối chiếu trước khi ghi nếu thiếu dữ kiện bắt buộc. Không bổ sung bảng nhập tạm hoặc thay tổng 26 bảng.

### Môi trường Windows một máy

Cụm PostgreSQL 18 cục bộ chạy dưới dạng Windows Service riêng của ClinicFlow, giữ 26 bảng và các ràng buộc lịch. Cả ứng dụng và công cụ sao lưu do Windows Task Scheduler gọi đều phải kiểm tra đúng định danh cụm và so dataset_id bằng truy vấn chỉ đọc trước ghi hoặc sao lưu. Mỗi hồ sơ nhân viên có thể tồn tại không cần tài khoản. ba vai trò tại quầy vẫn tách khỏi người thực sự thực hiện, kể cả khi Owner/Admin/Leader ghi nhận thay. Chưa có migration sản xuất cần chuyển đổi. Nếu gặp dữ liệu từ mô hình quyền khác thì dừng và đối chiếu trước khi nâng cấp, không tự gán quyền thay thế.

Cài đặt, lịch sao lưu, trạng thái gửi lên Cloudinary và dấu phục hồi thuộc công cụ vận hành ngoài CSDL nghiệp vụ. Kiểm đúng định danh cụm, phiên bản PostgreSQL, extension, schema và mốc phục hồi trước khi mở ghi. Xem [bộ cài Windows](05-windows-standalone.md).

## Cập nhật quầy ngày 18/12/2026

Trong 020, user_roles.role_code chỉ nhận OWNER, ADMIN, TEAM_LEAD. Khi nâng từ mô hình cũ, sao lưu trước và chạy riêng đoạn DESK-ROLES-20261218 của [migration 020](../../src/backend/infrastructure/database/migrations/020_identity_audit.sql) trong bảo trì. Khóa bảng, thu hồi phiên, bỏ quyền cũ, giữ các quyền hợp lệ, vô hiệu hóa tài khoản mất hết vai trò. Người quản lý kiểm từng tài khoản trước khi cấp quyền mới. Không sửa lịch sử audit. Bản cài mới chạy toàn bộ 020. Không chạy lại toàn bộ migration trên cơ sở dữ liệu có sẵn.
