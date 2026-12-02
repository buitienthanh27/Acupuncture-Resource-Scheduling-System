# 06. Database, Domain Model & System Architecture Review (Tích Hợp Khuôn Mẫu Clean Architecture `E:\travel-agent`)

## 1. Đánh Giá ERD & Mô Hình Dữ Liệu Hiện Tại

### 1.1. Nhận xét về mô hình 36 thực thể (`Entities_36`) và `data-and-state-contracts.md`
Qua đối chiếu `Docs/ClinicFlow_Phan_tich_nghiep_vu_v2.pdf` (mục 18, trang 15–17), sheet `Entities_36` trong `Docs/ClinicFlow_EPICS_Phase123_MoRong_v2.xlsx` và `Docs/requirements/data-and-state-contracts.md`:

1. **Những điểm thiết kế rất đúng đắn cần giữ lại:**
   - Tách bạch `Staff` (nhân sự hành nghề) và `UserAccount` (tài khoản hệ thống).
   - Tách bạch `Visit` (lượt đến phòng khám) và `TreatmentSession` (phiên điều trị trên giường), lưu riêng `primary_practitioner_id` phục vụ ưu tiên nhân viên cũ (`DEC-PRODUCT-002`).
   - Sử dụng khoảng thời gian nửa mở `[starts_at, ends_at)` kiểu `TIMESTAMPTZ` (hiển thị theo `Asia/Ho_Chi_Minh`) và tách rời mốc kế hoạch (`planned_start/end`) với mốc thực tế (`actual_start/end`).
   - Không nhân bản bệnh án điện tử (chỉ lưu tham chiếu `PatientRef` + `ClinicalOrderRef`).

2. **Ba vấn đề nghiêm trọng cần chỉnh sửa trước khi viết Migration đầu tiên:**
   - **Vấn đề 1 — Dư thừa & Overengineering (36 thực thể):** Các bảng như `Clinic` (đa chi nhánh), `Resource` kế thừa trừu tượng phức tạp, `StepDependency` (đồ thị DAG FS/SS/FF tùy ý), `RuleSetVersion` + `ConstraintRule` (`params_json` cho rule engine tổng quát), `KpiSnapshot` vật lý là quá nặng cho một phòng khám châm cứu 9–20 giường.
   - **Vấn đề 2 — Thiếu hụt 4 thực thể cốt lõi của khách hàng:** Dù có tới 36 bảng, mô hình hiện tại lại **thiếu**:
     1. **`TreatmentCourse` (`Liệu trình điều trị`):** Quản lý tổng số buổi chỉ định, số buổi đã hoàn tất, trạng thái liệu trình — cơ sở duy nhất để biết khách đến hôm nay có phải khám ban đầu hay không!
     2. **`InitialExamination` (`Khám ban đầu` + Bàn khám):** Quản lý lượt khám 5 phút đầu liệu trình tại bàn khám riêng.
     3. **`ServicePackage` (`Gói dịch vụ chuẩn`):** Lưu 7 tổ hợp thủ thuật chuẩn để tiếp nhận nhanh và báo cáo cơ cấu gói.
     4. **`StationDeviceAssignment` (`Gắn/tháo máy theo trạm giường`):** Đáp ứng yêu cầu FR-03 bảo toàn lịch sử gắn/thay máy cho trạm.
   - **Vấn đề 3 — Chưa có cơ chế khóa vật lý cấp Database (`Open Q08` / `RR-03`):** `data-and-state-contracts.md` mới dừng ở hợp đồng logic, chưa thiết kế ràng buộc `EXCLUDE USING gist` của PostgreSQL để triệt tiêu race condition đặt trùng tài nguyên.

---

## 2. Đề Xuất Mô Hình Dữ Liệu Tối Thiểu Nhưng Đủ Nghiệp Vụ (17 Thực Thể Cốt Lõi Cho MVP)

Thay vì 36 bảng phức tạp, toàn bộ nghiệp vụ thực tế của phòng khám (bao gồm cả mở rộng 9 → 20+ giường, thêm thủ thuật mới, lịch sử thay máy, kiểm toán và RBAC) được biểu diễn trọn vẹn, chuẩn hóa 3NF (không trùng lặp dữ liệu) chỉ với **17 bảng vật lý**:

| Nhóm | STT | Tên thực thể / Bảng | Khóa chính, Khóa ngoại & Unique Constraints chính | Vai trò nghiệp vụ cốt lõi |
|---|---:|---|---|---|
| **A. Tiếp nhận, Liệu trình & Hàng đợi** | 1 | `patients` (`PatientRef`) | PK `id` (UUIDv7); `UNIQUE (source_namespace, external_code)` WHERE `external_code IS NOT NULL` | Lưu thông tin định danh tối thiểu phục vụ điều phối (mã nội bộ, mã HIS tham chiếu, họ tên hiển thị nội bộ, năm sinh, giới tính, trạng thái `ACTIVE/INACTIVE`). |
| | 2 | `treatment_courses` | PK `id`; FK `patient_id -> patients.id`; `course_no` | Quản lý **Liệu trình**: ngày bắt đầu, tổng số buổi dự kiến (`total_sessions`), số buổi hoàn tất, trạng thái (`PENDING_INITIAL_EXAM -> ACTIVE -> COMPLETED / CANCELLED`). |
| | 3 | `visits` | PK `id`; FK `patient_id`, `course_id (nullable)`; `UNIQUE (source_namespace, source_visit_key)` | Ghi nhận mỗi lần người bệnh đến trong ngày: `arrived_at`, `session_index_in_course`, `intake_channel`, trạng thái hàng đợi (`CHECKED_IN -> IN_INITIAL_EXAM -> QUEUED_FOR_BED -> IN_SESSION -> COMPLETED / LEFT_WAITING / CAPACITY_REJECTED / NO_SHOW`). |
| | 4 | `initial_examinations` | PK `id`; FK `course_id` (`UNIQUE` cho khám đầu), `visit_id`, `examiner_staff_id`, `exam_desk_id` | Ghi nhận ca khám ban đầu 5 phút trên bàn khám riêng (`planned/actual start_end`, trạng thái `WAITING -> IN_PROGRESS -> COMPLETED`). |
| | 5 | `treatment_orders` (`Order + Lines`) | PK `id`; FK `visit_id` (hoặc `course_id`), `service_package_id (nullable)`, `verified_by_user_id` | Lưu tham chiếu y lệnh đã đối chiếu, cờ `allow_concurrent_moxibustion`, và mảng/bảng con `treatment_order_items(order_id, procedure_version_id, sequence_no)` (gộp gọn với bảng cha trong cùng Aggregate). |
| **B. Danh mục Thủ thuật & Gói** | 6 | `procedures` & `procedure_versions` | `procedures(id, code UNIQUE)`; `procedure_versions(id, procedure_id, version_no, UNIQUE(procedure_id, version_no))` | Danh mục thủ thuật mở rộng được + phiên bản bất biến sau khi dùng (`DRAFT -> CLINICAL_CONFIRMED -> ACTIVE -> RETIRED`), nhúng danh sách `steps_jsonb` hoặc bảng con `procedure_steps` tuần tự (`DIRECT`, `MACHINE_RUN`, `CLOSEOUT`) + cấu hình phòng khám `scheduling_policies` (versioned: buffer 1p/2p, cleanup, max monitor, Scenario A/B). |
| | 7 | `service_packages` | PK `id`; `code UNIQUE` | Lưu 7 gói tổ hợp chuẩn (`E`, `C`, `M`, `E+C`, `E+M`, `C+M`, `E+C+M`) và các gói mở rộng, liên kết các `procedure_id` hợp lệ. |
| **C. Nguồn lực: Giường, Máy, Trạm & Nhân sự** | 8 | `beds` | PK `id`; `code UNIQUE` (VD `G01..G10`); `room_code`, `is_exam_desk` (hoặc tách bàn khám `EXAM-01`) | Quản lý giường và bàn khám: `admin_status` (`ACTIVE / DRAINING / MAINTENANCE / RETIRED`), `operational_status` (`READY / RESERVED / IN_TREATMENT / CLEANING`), `version` (optimistic lock). |
| | 9 | `machines` | PK `id`; `code UNIQUE` (VD `M01..M10`); `device_type`, `mobility_mode` | Quản lý máy điện châm & thiết bị khác: `admin_status` (`ACTIVE / MAINTENANCE / RETIRED`), `version`. |
| | 10 | `station_device_assignments` | PK `id`; FK `bed_id`, `machine_id`; `EXCLUDE USING gist` chống 1 máy gắn 2 giường cùng thời điểm | Quản lý **Trạm điều trị**: lịch sử gắn/tháo/thay máy vào giường (`assigned_from`, `unassigned_at`, `assigned_by`, `reason`). Giữ trọn vẹn lịch sử khi thay máy hỏng. |
| | 11 | `employees` (`Staff` + `Qualifications`) | PK `id`; `code UNIQUE`; bảng con `employee_qualifications(employee_id, procedure_id, valid_from, valid_to, verified_by)` | Quản lý nhân sự điều trị & người khám, chức danh, cờ `can_examine`, trạng thái làm việc, không xóa vật lý khi nghỉ việc. |
| | 12 | `staff_shift_assignments` | PK `id`; FK `employee_id`; `shift_date`, `shift_code (MORNING/AFTERNOON)`, `starts_at`, `ends_at`, kèm khoảng vắng/nghỉ `staff_unavailabilities` | Quản lý lịch trực thực tế từng ca (`07:30–11:30`, `13:30–17:00`), nghỉ phép, xin về sớm, đổi ca. |
| **D. Phiên điều trị, Thực thi & Giữ chỗ** | 13 | `treatment_sessions` | PK `id`; FK `visit_id`, `order_id`, `bed_id`, `primary_employee_id`, `policy_version_id`; `version` | Đại diện 1 phiên điều trị trên giường: `status` (`PLANNED -> IN_PROGRESS -> AWAITING_CLEANUP -> COMPLETED / CANCELLED / INTERRUPTED`), `planned_start/end`, `actual_start/end`, `cleanup_confirmed_at`, `cleanup_confirmed_by`. |
| | 14 | `treatment_session_steps` | PK `id`; FK `session_id`, `procedure_version_id`, `assigned_employee_id`, `machine_id (nullable)` | Từng công đoạn thực thi (Đặt kim 5p, Máy chạy 20p, Rút kim, Cứu 15p, Xoa bóp 20p): `step_kind`, `planned_range`, `actual_start/end`, `status`, kèm người chịu trách nhiệm `monitor_employee_id`. |
| | 15 | `resource_reservations` | PK `id`; FK `session_id`, `session_step_id (nullable)`; `resource_kind (BED|MACHINE|STAFF_DIRECT|EXAM_DESK)`, `resource_id`, `occupied_range tstzrange` | **Bảng khiên bảo vệ đồng thời cấp PostgreSQL:** Dùng `EXCLUDE USING gist (resource_kind WITH =, resource_id WITH =, occupied_range WITH &&) WHERE (status = 'ACTIVE')` — đảm bảo vật lý **0% khả năng đặt trùng** giường, máy hoặc thao tác trực tiếp của nhân viên! |
| **E. Tài khoản, RBAC & Kiểm toán** | 16 | `users` & `roles` (`RBAC`) | `users(id, username UNIQUE, password_hash, employee_id NULLABLE, is_active, token_version)`; `user_roles(user_id, role_code)` + `role_permissions(role_code, permission_code)` | Quản lý xác thực, thu hồi phiên tức thời (`token_version++`), kiêm nhiệm nhiều vai trò (`OWNER`, `ADMIN`, `MEDICAL_LEAD`, `TEAM_LEAD`, `FRONT_DESK`, `EXAMINER`, `PRACTITIONER`). |
| | 17 | `audit_logs` (+ `idempotency_keys`) | PK `id` (UUIDv7); append-only | Ghi vết bất biến `actor_id`, `action`, `entity_type`, `entity_id`, `before_jsonb`, `after_jsonb`, `reason`, `occurred_at`; bảng `idempotency_keys(key PK, actor_id, request_hash, response_jsonb, expires_at)` chống bấm đúp/mất mạng. |

### 2.1. Sơ đồ Quan hệ Thực thể Cốt lõi (Conceptual ERD)

```mermaid
erDiagram
    PATIENTS ||--o{ TREATMENT_COURSES : "has"
    PATIENTS ||--o{ VISITS : "arrives"
    TREATMENT_COURSES ||--o{ VISITS : "includes"
    TREATMENT_COURSES ||--o| INITIAL_EXAMINATIONS : "requires once"
    VISITS ||--o{ TREATMENT_ORDERS : "references"
    SERVICE_PACKAGES ||--o{ TREATMENT_ORDERS : "templates"
    PROCEDURES ||--|{ PROCEDURE_VERSIONS : "versions"
    VISITS ||--o{ TREATMENT_SESSIONS : "scheduled into"
    BEDS ||--o{ TREATMENT_SESSIONS : "hosts"
    BEDS ||--o{ STATION_DEVICE_ASSIGNMENTS : "mounts"
    MACHINES ||--o{ STATION_DEVICE_ASSIGNMENTS : "attached via"
    EMPLOYEES ||--o{ STAFF_SHIFT_ASSIGNMENTS : "works"
    EMPLOYEES ||--o{ TREATMENT_SESSIONS : "primary staff"
    TREATMENT_SESSIONS ||--|{ TREATMENT_SESSION_STEPS : "executes"
    EMPLOYEES ||--o{ TREATMENT_SESSION_STEPS : "performs / monitors"
    MACHINES ||--o{ TREATMENT_SESSION_STEPS : "runs"
    TREATMENT_SESSIONS ||--|{ RESOURCE_RESERVATIONS : "locks tstzrange"
    EMPLOYEES |o--o| USERS : "linked optional"
    USERS ||--|{ AUDIT_LOGS : "records"
```

### 2.2. Chính sách Soft Delete, Lưu trữ (Data Retention) & Kiểm soát đồng thời
- **Tuyệt đối không `DELETE` vật lý** các bảng danh mục và nghiệp vụ (`patients`, `beds`, `machines`, `employees`, `procedures`, `treatment_sessions`, `audit_logs`). Sử dụng trạng thái vòng đời (`RETIRED` / `INACTIVE` / `CANCELLED` + `retired_at`) để lịch sử 5 năm trước vẫn hiển thị đúng tên nhân viên, mã giường và mã máy thời điểm đó.
- **Kiểm soát đồng thời 3 lớp:**
  1. `Idempotency-Key` chặn request lặp do mạng chập chờn hoặc bấm đúp.
  2. `Optimistic Locking (version)` trên `treatment_sessions` và `beds` chặn hai người ghi đè trạng thái cũ.
  3. `PostgreSQL GiST Exclusion Constraint` trên `resource_reservations(resource_kind, resource_id, occupied_range)` chặn tuyệt đối hai giao dịch song song chiếm cùng giường/máy/nhân viên.

---

## 3. Đánh Giá Kiến Trúc & Chống Overengineering Cho Phòng Khám Đơn Lẻ

### 3.1. Nhận định thẳng thắn về Kiến trúc hiện tại trong OpenSpec
- **Điểm đúng:** Chọn **Modular Monolith + Clean Architecture + DDD** trên **Node.js 24 + NestJS + TypeScript + PostgreSQL + React/Vite** (`openspec/config.yaml`, `DEC-TECH-001`) là hoàn toàn phù hợp, dễ triển khai trên 1 máy chủ duy nhất.
- **Điểm đang Overengineering cần điều chỉnh ngay:**
  - Trong `Docs/requirements/business-rules-and-model.md` (mục 7) và `data-and-state-contracts.md` (mục 4), hệ thống được tách thành **5–6 Bounded Contexts riêng biệt (`Procedure Catalog`, `Workforce & Assets`, `Scheduling & Dispatch`, `Execution & Safety`, `Analytics & Audit`, `IAM`)** kèm quy định khắt khe không chia sẻ giao dịch cơ sở dữ liệu giữa `Scheduling` và `Execution`.
  - Hệ quả thực tế: Chính việc chia cắt `Scheduling & Dispatch` (giữ chỗ giường) và `Execution & Safety` (bắt đầu/quá giờ/dọn giường/trả giường) thành 2 context riêng biệt đã tạo ra **Blocker `RR-03` / `Open Q08`** (làm sao đảm bảo tính nguyên tử giữa thực thi quá giờ và giữ chỗ phiên kế tiếp mà không có giao dịch phân tán/outbox?).
  - **Giải pháp kiến trúc thực dụng & chuẩn DDD:** Trong nghiệp vụ phòng khám 9 giường, *Phân giường – Thực hiện thủ thuật – Xác nhận vệ sinh trả giường* chia sẻ **cùng một Aggregate invariant vòng đời phiên và chiếm dụng trạm**! Do đó, hợp nhất `Intake + Scheduling + Execution` thành một Bounded Context cốt lõi là **`clinical-operations`** (bên cạnh `catalog-resources` và `identity-audit`, hoặc dùng chung `UnitOfWork` PostgreSQL trong cùng một database). Khi đó, mọi cập nhật đặt chỗ và giải phóng giường diễn ra **atomic 100% trong một PostgreSQL transaction duy nhất**, xóa sổ hoàn toàn bài toán đồng bộ phức tạp mà vẫn giữ ranh giới Clean Architecture sạch tuyệt đối!

---

## 4. Triển Khai Kiến Trúc Chuẩn Dựa Trên Khuôn Mẫu `E:\travel-agent`

Theo yêu cầu của bạn: dùng **`E:\travel-agent`** làm kiến trúc chuẩn cho Clean Architecture và ánh xạ sang stack **Node.js 24 LTS + NestJS + strict TypeScript + PostgreSQL** đã chốt tại `DEC-TECH-001` và `AGENTS.md`.

### 4.1. Bảng ánh xạ đối xứng 1–1 từ `E:\travel-agent` sang `ClinicFlow`

| Thành phần chuẩn trong `E:\travel-agent` (Python / FastAPI) | Bản chất kiến trúc cần kế thừa | Ánh xạ tương đương chuẩn xác trong `ClinicFlow` (Node.js 24 / NestJS / TypeScript) | Điều chỉnh chống Overengineering cho ClinicFlow MVP |
|---|---|---|---|
| `app/domain/entities/` (`@dataclass` thuần, cấm Pydantic/SQLAlchemy) | Thực thể & Aggregate chứa quy tắc nghiệp vụ thuần túy, `0` dependency ngoại lai | `domain/entities/` — Plain TypeScript classes/types. **Cấm tuyệt đối** `@nestjs/*`, `class-validator`, ORM decorators. | Giữ nguyên 100% kỷ luật này. |
| `app/domain/value_objects/` & `services/` | Value Objects bất biến (`TimeRange`, `ResourceId`) & Domain Services (`RollingHorizonDispatcher`, `ScheduleValidator`) | `domain/value-objects/` & `domain/services/` — Toàn bộ logic lập lịch và kiểm tra ràng buộc nằm gọn tại đây, test trong vài mili-giây không cần DB. | Giữ nguyên 100%. |
| `app/domain/repositories/` (`Protocol` interfaces + `UnitOfWork`) | Ports định nghĩa hợp đồng lưu trữ và biên giao dịch (`commit`, `rollback`) | `domain/repositories/` — TypeScript `interface` (pure structural typing, giống hệt Python `Protocol`!) + `UnitOfWork` interface. | Giữ nguyên 100% — giải quyết triệt để `Open Q08`! |
| `app/domain/exceptions/` (`AppBaseError` -> `ConflictError`, `InvalidStateError`...) | Ngoại lệ nghiệp vụ có `code` định danh rõ ràng | `domain/exceptions/` — `DomainError` hierarchy (`ResourceConflictError`, `StaleRevisionError`, `ClinicalRuleViolationError`...). *Cải tiến nhỏ:* Để mã HTTP mapping ở tầng `presentation/filters` thay vì gắn cứng HTTP status trong `domain/`. | Giữ nguyên + làm sạch hơn ranh giới HTTP. |
| `app/application/dto/`, `mappers/`, `use_cases/` | **Mỗi hành động nghiệp vụ = 1 class UseCase độc lập** (`CreateVisitUseCase`, `CommitDispatchUseCase`...) nhận DTO, gọi `uow`, trả Response DTO | `application/dto/` (plain TS interfaces/types), `application/mappers/`, `application/use-cases/<feature>/<action>.use-case.ts` (chỉ có constructor nhận `UnitOfWork`/ports + hàm `execute()`). | Giữ nguyên 100% (1 file / 1 use case + 1 file unit test đi kèm). |
| `app/infrastructure/database/` (`models/`, `session.py`, `unit_of_work.py`, `migrations/`) & `repositories/` | ORM/SQL models tách hẳn khỏi Domain Entity; Repository chuyển đổi `Row/Model <-> Domain Entity`; `UnitOfWork` bọc DB session/transaction | `infrastructure/database/` (`schema/`, `pool.ts`, `pg-unit-of-work.ts`, `migrations/`) & `infrastructure/repositories/pg-*.repository.ts` (dùng `pg` / Drizzle / Kysely gọn nhẹ, có khóa `tstzrange`). | **BỎ `infrastructure/cache (Redis)`, `llm/`, `vector_store/`** của `travel-agent` vì phòng khám 9 giường không cần Redis hay LLM! |
| `app/presentation/api/` (`routers/`, `schemas/`, `middleware/error_handler.py`, `auth.py`) | Tách riêng **API Request/Response Schemas** khỏi Application DTO; Router mỏng chỉ nhận request -> gọi UseCase -> trả kết quả; Global Exception Handler | `presentation/http/` (`controllers/`, `schemas/` dùng Zod hoặc `class-validator` + Swagger OpenAPI, `filters/domain-exception.filter.ts`, `guards/auth.guard.ts`, `guards/permissions.guard.ts`). | Giữ nguyên mô hình **3-tier separation (`Entity !== DTO !== API Schema`)** và cấu trúc `ErrorResponse { error: { code, message, details } }`. |
| `app/bootstrap/` (`providers.py`, `container.py`, `startup.py`) + `main.py` | Composition Root tập trung: tách `Scope.APP` (Settings, Logger, DB Pool) và `Scope.REQUEST`/per-operation (`UnitOfWork`, UseCases) | `bootstrap/` (`tokens.ts`, `providers.ts` dùng NestJS `useFactory`, `app.module.ts`, `lifecycle.ts`) + `main.ts`. Nhờ `bootstrap/providers.ts`, các class trong `application/` không cần gắn `@Injectable()`! | Giữ nguyên triết lý Composition Root của `travel-agent` ngay trên NestJS. |
| `app/config/settings.py` + `app/common/logging.py` | Cấu hình biến môi trường có kiểu chặt chẽ + Structured Logger (`structlog`) | `config/settings.ts` (validate `process.env` ngay lúc khởi động bằng Zod/TypeScript) + `common/logging.ts` (`pino` structured JSON logger có redaction). | **BỎ cụm `otel-collector + prometheus + loki + tempo + grafana`** ở MVP; dùng `pino` JSON log + `/health/live` & `/health/ready` là đủ gọn nhẹ. |
| `docker-compose.yml`, `.env.example`, `justfile`, `tests/{unit,integration}` | Khởi chạy DB local 1 lệnh, file mẫu cấu hình chuẩn, lệnh chạy thống nhất, tách hẳn `tests/unit` (fakes/mocks) và `tests/integration` (PostgreSQL thật) | Giữ nguyên `docker-compose.yml` (chỉ chạy `postgres:18-alpine` có healthcheck), `.env.example`, `package.json` scripts (hoặc `justfile` tùy chọn), `tests/unit/**` (Vitest + Fake `UnitOfWork`) và `tests/integration/**` (Vitest + Supertest + PostgreSQL thật). | Thực thi 100% chiến lược kiểm thử 2 tầng của `travel-agent`. |

---

### 4.2. Sơ Đồ Kiến Trúc Đề Xuất Cho ClinicFlow (Theo Chuẩn `E:\travel-agent` + Modular Monolith)

```mermaid
flowchart TD
    SPA["React 19 + Vite SPA (src/frontend)\nDashboard 3 nhóm · Tiếp nhận · Bàn điều phối · Báo cáo"]
    SPA -->|"HTTP/JSON + Cookie/Bearer + Idempotency-Key"| Pres

    subgraph Backend["Một Backend Deployable — Node.js 24 LTS + NestJS (src/backend)"]
        Pres["presentation/http\nControllers · Request/Response Schemas · Auth/RBAC Guards · Global DomainExceptionFilter"]
        Boot["bootstrap/ + config/ + common/\nNestJS AppModule Composition Root (useFactory Providers) · Typed Settings · Pino Logger"]
        
        subgraph Modules["Các Module Bounded Context Nội Bộ (modules/)"]
            direction LR
            M1["resources-catalog\n(Giường, Máy, Trạm, Nhân viên, Ca, Thủ thuật, Gói)"]
            M2["clinical-operations\n(Tiếp nhận, Liệu trình, Khám đầu, Điều phối, Thực thi, Vệ sinh)"]
            M3["identity-audit-reporting\n(Users, RBAC, Audit Trail, KPI & Capacity Simulator)"]
        end

        AppLayer["application/\nUse Cases (1 class/action) · DTOs · Mappers · Cross-Module Read Ports"]
        DomLayer["domain/ (100% Pure TypeScript)\nEntities · Value Objects · Domain Services (Dispatcher + Validator) · Repository & UnitOfWork Interfaces · Domain Exceptions"]
        InfraLayer["infrastructure/\nPostgreSQL UnitOfWork · Repositories · DB Row Models · Migrations · Password Hasher"]

        Boot -.->|"wires tokens & scopes"| Pres
        Boot -.->|"wires tokens & scopes"| AppLayer
        Boot -.->|"wires tokens & scopes"| InfraLayer
        Pres --> AppLayer
        AppLayer --> DomLayer
        InfraLayer -->|"implements interfaces"| DomLayer
        InfraLayer -->|"implements ports"| AppLayer
    end

    InfraLayer -->|"node-postgres (pg) + ACID Transactions + GiST Exclusion"| PG[("PostgreSQL 18\nSingle Database · Strict Constraints")]
```

- **Ranh giới thực thi (Assumptions & Boundaries):**
  - Một tiến trình backend NestJS duy nhất và một SPA React duy nhất; không có microservice, message broker hay Redis trong MVP.
  - Các module giao tiếp nội bộ qua `Application Read/Command Ports` trong bộ nhớ, và sử dụng `PgUnitOfWork` khi cần cam kết nguyên tử giữa phiên điều trị và bản ghi giữ chỗ/kiểm toán.
  - Mọi quy tắc phụ thuộc (`domain` không được import `application/infrastructure/presentation`; `application` không được import `infrastructure/presentation`) được kiểm tra tự động bằng ESLint boundary rules và unit test kiến trúc trong `tests/unit/bootstrap/`.

### 4.3. Cấu Trúc Thư Mục Mục Tiêu Đề Xuất (`ClinicFlow` Chuẩn Hóa Từ `E:\travel-agent`)

```text
E:\Acupuncture-Resource-Scheduling-System\
├── src/
│   ├── backend/
│   │   ├── main.ts                                # Entrypoint khởi tạo Nest host (giống app/main.py)
│   │   ├── config/
│   │   │   └── settings.ts                        # Validate biến môi trường nghiêm ngặt lúc startup
│   │   ├── common/
│   │   │   └── logging.ts                         # Structured logger có che dữ liệu nhạy cảm
│   │   ├── bootstrap/                             # Composition Root theo mẫu E:\travel-agent\app\bootstrap
│   │   │   ├── tokens.ts                          # Explicit DI Symbols (UOW_TOKEN, REPO_TOKENS...)
│   │   │   ├── providers.ts                       # Factory providers (APP scope: Pool/Settings; Operation scope: UoW/UseCases)
│   │   │   ├── startup.ts                         # Lifecycle hooks & graceful shutdown đóng DB pool
│   │   │   └── app.module.ts                      # Root NestJS Module duy nhất lắp ráp hệ thống
│   │   ├── shared/
│   │   │   └── domain/
│   │   │       ├── exceptions/                    # AppBaseError & các mã lỗi chuẩn hóa
│   │   │       ├── value-objects/                 # TimeRange [start, end), ResourceId...
│   │   │       └── unit-of-work.ts                # Transactional UnitOfWork interface
│   │   └── modules/
│   │       ├── clinical-operations/               # Core Domain (Tiếp nhận, Liệu trình, Khám đầu, Điều phối, Thực thi)
│   │       │   ├── domain/
│   │       │   │   ├── entities/                  # TreatmentCourse, Visit, InitialExamination, TreatmentSession...
│   │       │   │   ├── value-objects/
│   │       │   │   ├── services/                  # RollingHorizonDispatcher, ScheduleValidator (100% pure TS)
│   │       │   │   ├── repositories/              # Interfaces/Ports ONLY
│   │       │   │   └── exceptions/
│   │       │   ├── application/
│   │       │   │   ├── dto/                       # Input/Output DTOs cho UseCases
│   │       │   │   ├── mappers/                   # Entity <-> DTO converters
│   │       │   │   ├── interfaces/                # Cross-module ports (ví dụ ResourceAvailabilityReader)
│   │       │   │   └── use-cases/                 # 1 file = 1 UseCase (intake-visit, evaluate-dispatch, commit-dispatch, confirm-cleanup...)
│   │       │   ├── infrastructure/
│   │       │   │   ├── database/models/           # Ánh xạ bảng SQL vật lý tách rời Entity
│   │       │   │   └── repositories/              # PgVisitRepository, PgSessionRepository, PgReservationRepository
│   │       │   └── presentation/
│   │       │       ├── schemas/                   # HTTP Request/Response validation schemas
│   │       │       └── controllers/               # Thin NestJS Controllers (chỉ validate -> gọi UseCase -> map response)
│   │       ├── resources-catalog/                 # Giường, Máy, Trạm, Nhân viên, Ca, Thủ thuật, 7 Gói dịch vụ
│   │       │   └── {domain,application,infrastructure,presentation}/
│   │       └── identity-audit-reporting/          # Auth, RBAC, AuditLog, KPI & Capacity Simulation
│   │           └── {domain,application,infrastructure,presentation}/
│   └── frontend/                                  # React 19 + Vite 8 + strict TypeScript (tổ chức theo feature)
│       └── src/features/{auth,dashboard,intake,dispatch,resources,reports,audit}/
├── infrastructure/
│   └── migrations/                                # SQL migrations phiên bản hóa (bao gồm btree_gist exclusion constraints)
├── tests/
│   ├── backend/
│   │   ├── unit/                                  # Nhanh, không cần DB: domain/ (validator, dispatcher), application/ (Fake UoW), bootstrap/ (dependency rules)
│   │   └── integration/                           # Chạy trên PostgreSQL thật: tranh chấp 50 luồng đặt giường, idempotency, RBAC guards, migrations
│   └── frontend/                                  # Vitest + React Testing Library cho luồng 3 cột Dashboard & tiếp nhận
├── docker-compose.yml                             # PostgreSQL 18 local kèm healthcheck & named volume
└── .env.example                                   # Mẫu cấu hình an toàn không chứa secrets
```

> [!NOTE]
> Cấu trúc trên kết hợp trọn vẹn **tinh hoa Clean Architecture của `E:\travel-agent`** (`domain` thuần, `1 use-case/file`, `Entity != DTO != Schema`, `UnitOfWork`, `bootstrap` DI tách biệt, `unit` vs `integration` tests) với **quy tắc Modular Monolith theo Bounded Context trong `AGENTS.md` và `openspec/config.yaml`** của ClinicFlow.
