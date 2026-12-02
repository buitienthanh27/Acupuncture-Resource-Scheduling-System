# 01. System HLD — ClinicFlow

| Thuộc tính | Giá trị |
| --- | --- |
| Mã / phiên bản | ARCH-HLD-001 / v1.1, 01/12/2026, bản sửa chờ review |
| Nguồn | [Baseline v1.1](../requirements/mvp-scope-baseline-v1.md), DEC-PRODUCT-007/022..040, DEC-TECH-001..003 |
| Tham chiếu | E:/travel-agent: inward dependency, Use Case/DTO/mapper/port, composition root |
| Thực trạng | Chưa có app; sơ đồ là thiết kế tương lai, không phải deployment evidence |

## 1. Các nguyên tắc

- Một Node.js 24/Express Modular Monolith, một React 19/Vite 8 SPA, PostgreSQL 18; 3 module nội bộ, 5 tầng. Không Redis/broker/microservices/AI.
- Nguồn lực, procedures, diagnosis catalog, gói, timing và policy là dữ liệu cấu hình. Seed 9 giường + 1 bàn khám, 3 thủ thuật và 7 gói; không là giới hạn code.
- Màn hình trung tâm có mọi chức năng theo permission; tách thẩm quyền clinical và điều phối, hỗ trợ kiêm nhiệm. Mobile /my-tasks bật/tắt, scoped own work; clinic vận hành được khi Mobile tắt.
- Nhân viên Đi làm/Nghỉ thủ công, đủ kỹ năng và trống lịch trước khi xét continuity. Không kéo lịch để chờ người cũ đang bận khi có người phù hợp đang rảnh. Duty thay đổi không tự ngừng intake hoặc auto-complete công việc.
- Planned schedule và actual occupancy là hai phase. GiST ngăn overlap mỗi phase; actual holds mở bảo vệ giường/máy/staff đang bận tới xác nhận. Capacity monitor còn cần employee row lock và locked revalidation.
- Mọi ghi nghiệp vụ, public port cập nhật resource, audit/idempotency dùng cùng opaque TransactionContext. Không global repository collection xuyên module.
- Excel ngày dùng actual executions/participants; procedure counter theo patient/method (21 lần, đổi method và đủ 7 ngày mới mở lại). Diagnosis history có clinical confirmation; ngưỡng 42 kích hoạt clinical review, không tự đổi mã để né bảo hiểm. Đây là yêu cầu nội bộ chưa xác minh thành quy định bảo hiểm.

## 2. C4 nhẹ và các luồng

Giữ Mermaid flowchart/sequenceDiagram nhẹ đã chọn trong handbook. Container là đơn vị chạy; module/layer là component trong App. Giả định deployment một process API trên một VPS; thay đổi sang nhiều replica cần review lại event invalidation/session registry. Không còn câu hỏi format; các ADR kỹ thuật mới Proposed đang chờ review, không có benchmark runtime.

### 2.1. System context

```mermaid
flowchart LR
  FD[Lễ tân] -->|Walk-in và intake gate| CF[ClinicFlow]
  EX[Người khám và Medical Lead] -->|Khám đầu, xác nhận mã bệnh và policy| CF
  TL[Admin và Team Lead] -->|Đi làm Nghỉ, điều phối, tiến độ và vệ sinh| CF
  PR[Practitioner Mobile tùy chọn] -->|Own tasks và monitored beds| CF
  OW[Chủ phòng khám] -->|KPI và Excel ngày theo quyền| CF
  CF -->|Bản in A4| Paper[Giấy dự phòng]
  CF -->|Encrypted backups và WAL| Store[Kho backup độc lập]
```

### 2.2. Container và deployment

```mermaid
flowchart TD
  Browser[PC Tablet và Mobile browser] -->|HTTPS| Caddy[Caddy reverse proxy]
  subgraph VPS[Cloud VPS Việt Nam - Docker Compose]
    Caddy --> App[ClinicFlow Node Express và static React SPA]
    App -->|pg Pool ACID| PG[(PostgreSQL 18)]
    App --> Worker[Worker thread search và simulation]
    PG --> Backup[Base backup và WAL archiver]
    PG --> Dump[Logical pg_dump 12h và 17h45]
  end
  Backup -->|Mã hóa và kiểm archive lag| Store[Object Storage riêng tư]
  Dump -->|Mã hóa| Store
```

Một docker-compose.yml với profiles dev/prod/restore-drill; không cần thêm service lập lịch qua mạng. Caddy đảm nhiệm TLS/reverse proxy, compression chuẩn; login rate-limit nằm ở Express. SSE tắt proxy buffering. Resource estimate 2vCPU/4GB/40GB chỉ là đầu vào test, không cam kết độ trễ/RTO.

### 2.3. Component và quyền sở hữu

```mermaid
flowchart TD
  HTTP[Express HTTP Zod Auth RBAC SSE] --> Cat[Resources Catalog Use Cases]
  HTTP --> Ops[Clinical Operations Use Cases]
  HTTP --> IAM[Identity Audit Reporting Use Cases]
  Ops -->|Public resource transaction ports| Cat
  Cat -->|AuditWriterPort cùng tx| IAM
  Ops -->|AuditWriterPort cùng tx| IAM
  IAM -->|Metrics và execution read ports| Ops
  Cat --> CatDomain[Catalog pure domain]
  Ops --> OpsDomain[Clinical pure domain và validator]
  IAM --> IAMDomain[Identity rules và KPI calculator]
  Infra[Infrastructure implements ports - shared PoolClient mỗi tx] --> CatDomain
  Infra --> OpsDomain
  Infra --> IAMDomain
  Infra --> PG[(PostgreSQL 18 - 26 bảng vật lý)]
  Boot[Bootstrap constructor composition root] -.-> HTTP
  Boot -.-> Infra
```

Mũi tên ports là hợp đồng in-process, không import internal Application/Domain của module khác. Domain không phụ thuộc Infrastructure; sơ đồ không biểu diễn chuỗi layer tuyến tính.

## 3. Ownership và transaction

| Module | Bảng vật lý | Public ports |
| --- | --- | --- |
| resources-catalog | 12: beds, machines, station_device_assignments, employees, employee_qualifications, procedures, procedure_versions, service_packages, service_package_items, scheduling_policies, clinic_operational_state, diagnosis_codes | ResourceCatalogReader, ResourceCommitPort, EmployeeDutyPort, DiagnosisCatalogPort, BoardRevisionPort |
| clinical-operations | 9: patients, patient_diagnoses, treatment_courses, visits, initial_examinations, treatment_orders, treatment_sessions, treatment_session_steps, resource_reservations | OpenStaffResponsibilitiesReader, OperationalMetricsReader, TreatmentExecutionReader |
| identity-audit-reporting | 5: users, user_roles, user_sessions, audit_logs, idempotency_keys | SessionAuthenticator, AuditWriterPort, IdempotencyStorePort, AuditTimelineReader |

Tổng 26 bảng; số 17 trước đây là nhãn nhóm thực thể không còn dùng để đếm migration/restore. Backfill thuộc clinical-operations, report/export chỉ đọc public DTO. [DB manifest](02-database-lld.md#4-manifest-migration-va-thu-tu-phu-thuoc) xác định các lát cắt migration, trong đó reservation cho khám có trước OC-04; không tạo bảng giả để kiểm thử OC-03.

[Backend mục 2](03-backend-lld.md#2-transaction-và-ownership) định nghĩa tx/lock order/revalidation, per-employee monitor count và phân biệt config version với board revision. Scope repositories giới hạn từng module; cùng tx không đồng nghĩa quyền đọc/ghi mọi bảng.

## 4. Luồng nghiệp vụ

### 4.1. Tiếp nhận, khám đầu và gợi ý

```mermaid
sequenceDiagram
  actor FD as Lễ tân
  participant API as Express
  participant UC as Clinical Use Cases
  participant DB as PostgreSQL UoW
  actor TL as Team Lead
  FD->>API: Check-in Walk-in với command key
  API->>UC: CheckInPatientVisit
  UC->>DB: Course PENDING total_sessions NULL, Visit WAITING_INITIAL_EXAM
  DB-->>UC: COMMIT và boardRevision
  UC-->>TL: SSE invalidation, refetch snapshot
  Note over API,DB: EXAMINER hoặc MEDICAL_LEAD xác nhận khám, mã bệnh, gói và số buổi
  API->>UC: CompleteInitialExam
  UC->>DB: Chốt ACTIVE course và order, Visit QUEUED_FOR_BED
  UC->>UC: Lọc đi làm, kỹ năng, trống lịch trước rồi continuity
  TL->>API: Commit gợi ý hoặc auto trigger
  API->>UC: Locked revalidation và MethodGuard
  UC->>DB: Session, planned reservations, ACTUAL BED, audit, idempotency cùng tx
  DB-->>UC: COMMIT
  UC-->>TL: Invalidation revision mới
```

Chỉ commit READY bed. PAUSED ngăn khách mới nhưng phục vụ queue hiện tại. Y lệnh ngoài được clinical role xác nhận, không chỉ tin chuỗi mã người nhập.

### 4.2. Thực thi, gián đoạn và vệ sinh

Start bước kiểm actual resource và method eligibility; lấy actual holds. Sau SETUP chuyển MACHINE_RUN thủ công, giải phóng staff sau transition nhưng giữ machine/bed và monitor owner. Hết thời gian chỉ cảnh báo, không complete/release. CLOSEOUT là direct task có actual start/end và nhân viên hợp lệ; finish-treatment chỉ khi đủ required steps.

| Trigger | Session/visit | Bed/hold | Số buổi |
| --- | --- | --- | --- |
| Điều trị xong bình thường | AWAITING_CLEANUP, treatment_outcome NORMAL, counted_in_course=true | CLEANING, ACTUAL BED còn mở | Chưa ghi lại nhiều lần |
| Interrupt chọn Tính buổi | AWAITING_CLEANUP, outcome INTERRUPTED_COUNTED, visit vẫn INTERRUPTED | CLEANING; giữ history actual | counted_in_course=true |
| Interrupt chọn Bảo lưu | AWAITING_CLEANUP, outcome INTERRUPTED_PRESERVED, visit INTERRUPTED | CLEANING | counted_in_course=false |
| Cleanup đủ >= policy, confirm | NORMAL -> COMPLETED; hai outcome interrupted -> INTERRUPTED terminal | Chốt actual BED, READY | Cộng đúng 1 chỉ nếu counted=true và course_counted_at NULL |

Khóa course/visit/session và expected version bảo vệ exactly-once, kể cả Leader/Mobile bấm trùng. Reconfirm đích đã đạt trả snapshot sau auth, không cộng tiếp. Practitioner chỉ complete own step; Leader/Admin finish/cleanup. Đã hoàn tất method vẫn tính usage method độc lập lựa chọn bảo lưu buổi; phương pháp mới chỉ làm một phần không giả completed.

### 4.3. Nhân viên nghỉ

Đi làm cho phép xét nhận mới. Yêu cầu Nghỉ/Tạm nghỉ tạo pending ngay để chặn mới; nếu đang làm/monitor thì giữ trách nhiệm, yêu cầu handoff đủ kỹ năng/trống lịch/còn capacity. Sau hoàn tất/handoff mới xác nhận nghỉ. Không có người thay -> cảnh báo cần xử lý của Leader; không giả bàn giao. Thao tác có audit, revision và re-evaluate queue.

## 5. Security, SSE và vận hành

Permission matrix chuẩn ở [Backend mục 5](03-backend-lld.md#5-ma-tran-quyen-hanh-dong). Owner/Admin không tự có clinical approval; có thể kiêm role theo DEC-PRODUCT-007. Stream self không chứa full board; preview Admin read-only endpoint riêng. Server thu hồi stream trong process ngay sau auth change và sweep DB <=1s; xác thực lại trước send.

SSE chỉ invalidation và durable revision string; subscribe-buffer-snapshot, bỏ event cũ, reconnect/restart refetch, heartbeat DB revision 5s phục hồi commit-publish gap. UI stale không báo resource rảnh. Chi tiết [Backend mục 7](03-backend-lld.md#7-sse-session-và-thu-hồi-quyền).

Daily logical pg_dump 12:00/17:45 chỉ là bản sao logic tiện phục hồi độc lập. RPO mục tiêu <=15 phút cần base backup vật lý đêm + WAL archive liên tục mã hóa ra storage độc lập, archive_timeout seed 60s và giám sát lag/failed archive. Không replay WAL trên pg_dump. Giữ chuỗi WAL/base backup đủ cửa sổ PITR 30 ngày; bản tháng 12 tháng là archive độc lập, không hứa PITR 12 tháng. Restore drill vào instance riêng kiểm schema/data/audit/guards và app smoke; RTO mục tiêu <=30 phút chỉ được ghi đạt khi đo đúng profile. Backup mất khóa, archive gap hoặc quá RPO là Failed, không success giả.

[NFR và KPI](../requirements/verification-contracts.md) ghi profile/ngưỡng/đơn vị/bằng chứng, chưa là benchmark hoặc nghiệm thu. Không sửa mã bệnh tự động để đổi eligibility bảo hiểm, không import dữ liệu thật hoặc deploy từ việc sửa kế hoạch.
