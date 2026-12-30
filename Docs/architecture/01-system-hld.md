# 01. System HLD — ClinicFlow

**[OC-07 · 31/12/2026](../process/evidence/oc07-onedrive.md)** · Bản web dùng OneDrive Microsoft 365 của tổ chức cho bản sao ngoài máy. Các mô tả Cloudinary bên dưới thuộc thiết kế cũ tại quầy.

**[OC-07 · 28/12/2026](../process/oc07-gates-local.md)** · 1.7A và 1.10A chọn web. Trình duyệt chỉ là trạm. Máy chủ giữ điều phối, nhắc việc, phiên và một nguồn ghi. ADR-0001–0003 đã duyệt. ADR-0004 còn thử mTLS, chưa cho phép mở ra Internet.

> **[OC-07 · Bệnh nhân BN01A–BN08A](../requirements/oc07-patient-review.md)** · Phạm vi web đã chốt ngày 23/12/2026. Cùng một người và lượt đi qua Tiếp nhận, Bác sĩ, Điều phối và các vị trí tiếp theo. Tra cứu không ghi nhận có mặt. Xác nhận tại quầy trả lượt và bước tiếp theo, kể cả khi còn chờ đo.

> **OC-07 · Hệ thống**. Website cùng nguồn React và Express. Thử tại `http://localhost:5173`, triển khai ngoài máy qua HTTPS. Phần Windows bên dưới chỉ dùng để đối chiếu. Xem [quyết định B/A/B](../process/current.md#oc07-system).

> **OC-07 · đề xuất 22/12/2026**. [C4 và trình tự nhiều trạm](../../openspec/changes/enable-multi-workstation-clinic-workflow/design.md) giữ ba bounded context, một dịch vụ Express độc lập tại máy chủ ngoài, nhiều trình duyệt truy cập từ xa. PostgreSQL 18 riêng, WAL và tác vụ sao lưu ở phía máy chủ. Đóng trạm không dừng điều phối. G3 cần kiểm chứng danh tính máy và một nguồn ghi trước thay mô hình đơn máy. Xem [máy chủ ngoài và cron theo giờ Việt Nam](08-web-vps.md) cho OC-07.

> **[Điều phối OC-07](../requirements/oc07-dispatch-review.md).** Các góc nhìn phòng, bảng và lịch dùng chung nguồn dữ liệu. Bảy module điều hướng giữ nguyên sáu vị trí và ba miền backend. Danh mục quản lý phiên bản cặp pha và năng lực, nghiệp vụ lâm sàng kiểm chỉ định, giờ và phân công, miền định danh kiểm quyền và lưu vết trong cùng giao dịch. Trạm khác chỉ thấy thay đổi sau commit.

[Quyết định 18/12/2026 · ba vai trò](../process/records.md#desk-roles-20261218) · Chỉ Chủ phòng khám (OWNER), Quản trị viên (ADMIN) và Điều phối viên (TEAM_LEAD) đăng nhập. Cả ba xử lý trọn lượt tại quầy, gồm ghi nhận theo chỉ định thực tế, theo dõi liệu trình và xử lý ngoại lệ. Chỉ OWNER và ADMIN quản lý cấu hình, danh mục, năng lực và tài khoản. Quyền khôi phục Owner và giữ khóa phục hồi dành riêng cho OWNER. Ghi riêng người thao tác, người thực hiện và căn cứ chuyên môn. Chỉ Owner/Admin chỉnh tham số và ưu tiên thuật toán. Cả ba chọn chế độ, điều phối hàng chờ, đổi trạng thái đi làm, xác nhận vượt và dùng báo cáo theo phạm vi đã triển khai.

| Thuộc tính | Giá trị |
| --- | --- |
| Mã / phiên bản | ARCH-HLD-001 / v1.11, 17/12/2026. Cập nhật cấu hình và thực hiện tại quầy, đang review |
| Nguồn | [Baseline v1.11](../requirements/mvp-scope-baseline-v1.md), DEC-PRODUCT-007/022..050, DEC-TECH-001..003 |
| Tham chiếu | E:/travel-agent: inward dependency, Use Case/DTO/mapper/port, composition root |
| Thực trạng | OC-01..03 đã có mã và kiểm thử cục bộ. Các sơ đồ bao gồm cả phần chưa triển khai. Xem [kế hoạch tích hợp](13-oc04-readiness.md). |

## 1. Các nguyên tắc

- Một Node.js 24/Express Modular Monolith, một React 19/Vite 8 SPA, PostgreSQL 18; 3 module nghiệp vụ dùng chung [5 tầng tập trung](03-backend-lld.md#1-cấu-trúc-và-dependency). Không Redis/broker/microservices/AI.
- Nguồn lực, procedures, diagnosis catalog, gói, timing và policy là dữ liệu cấu hình. Seed 9 giường + 1 bàn khám, 3 thủ thuật và 7 gói; không là giới hạn code.
- Một màn hình trung tâm trên Windows, ba vai trò điều hành theo quyền. KTV là nhân viên thực hiện, không có giao diện hoặc quyền đăng nhập cá nhân riêng. Phân biệt thẩm quyền chuyên môn, người xác nhận và người thực hiện.
- Nhân viên Đi làm/Nghỉ thủ công, đủ kỹ năng và trống lịch trước khi xét continuity. Không kéo lịch để chờ người cũ đang bận khi có người phù hợp đang rảnh. Duty thay đổi không tự ngừng intake hoặc auto-complete công việc.
- Planned schedule và actual occupancy là hai phase. GiST ngăn overlap mỗi phase; actual holds mở bảo vệ giường/máy/staff đang bận tới xác nhận. Capacity monitor còn cần employee row lock và locked revalidation.
- Mọi ghi nghiệp vụ, public port cập nhật resource, audit/idempotency dùng cùng opaque TransactionContext. Không global repository collection xuyên module.
- Excel ngày dùng actual executions/participants; procedure counter theo patient/method (mức khởi tạo 21 lần, đổi method và đủ 7 ngày mới mở lại). Diagnosis history có clinical confirmation; ngưỡng cấu hình (khởi tạo 42) kích hoạt clinical review, không tự đổi mã để né bảo hiểm. Đây là yêu cầu nội bộ chưa xác minh thành quy định bảo hiểm.

## 2. C4 nhẹ và các luồng

Giữ Mermaid flowchart/sequenceDiagram nhẹ đã chọn trong handbook. Container là đơn vị chạy; module/layer là component trong App. Giả định deployment một tiến trình API nội bộ trên máy Windows; thay đổi sang nhiều replica cần review lại event invalidation/session registry. Năm ADR transaction/capacity/reservations/SSE/PITR đã Accepted theo13A/14A/15A/18A/19A;17A chốt bounded workers. ADR mới ghi nhận ca/gia hạn, forecast và recovery review; Phạm vi được giao xem [records](../process/records.md#backend-layer-first-20261217). Chưa có benchmark runtime.

### 2.1. System context

```mermaid
flowchart LR
  FD[Điều phối viên] -->|Walk-in và intake gate| CF[ClinicFlow]
  EX[Người khám và Owner/Admin] -->|Khám đầu, xác nhận mã bệnh và policy| CF
  TL[Admin và Team Lead] -->|Đi làm Nghỉ, điều phối, tiến độ và vệ sinh| CF
  PR[Nhân viên thực hiện] -->|Báo tiến độ cho người trực quầy| TL
  OW[Chủ phòng khám] -->|KPI và Excel ngày theo quyền| CF
  CF -->|Bản in A4| Paper[Giấy dự phòng]
  CF -->|Qua tác vụ nền, bản sao mã hóa| Store[Ổ đĩa máy và Cloudinary]
  Mon[Giám sát tại máy] -->|Trạng thái dịch vụ và sao lưu| CF
  Mon -->|Cảnh báo tại máy, email tùy chọn| Operator[Admin vận hành và người dự phòng]
```

### 2.2. Container và deployment

```mermaid
flowchart TD
  subgraph PC[Máy Windows 11 x64 duy nhất của phòng khám]
    Main[Electron Main] --> UI[React và tài nguyên tĩnh]
    UI -->|HTTPS loopback và SSE| App[Node.js 24 và Express]
    Main -->|Một backend và phiên khởi chạy| App
    Main -->|Định danh cài đặt| Config[Liên kết dữ liệu tại máy]
    App -->|Đối chiếu dataset_id trước ghi| PG
    App -->|pg Pool ACID| PG[(PostgreSQL 18 · Windows Service)]
    App --> Worker[Worker dự báo và báo cáo]
    PG --> Backup[WAL liên tục và bản nền lúc 00 giờ]
    Job[Windows Task Scheduler] -->|Gọi công cụ sao lưu lúc 00 giờ| Backup
    Backup --> Disk[Kho mã hóa tại máy, ít nhất hai phiên bản]
    Monitor[Giám sát tại máy] -->|Health và readiness| App
    Backup -->|Trạng thái và mốc bảo vệ| Monitor
    Monitor -->|Thông báo tại máy| Main
  end
  Disk -->|API HTTPS, kiểm checksum| Store[Một đích Cloudinary riêng tư]
  Monitor -->|Email tùy chọn khi có mạng| Recipient[Admin vận hành và người dự phòng]
```

[Bản cài Windows 11 x64](05-windows-standalone.md) đóng gói Electron, React, Node.js, Express và PostgreSQL 18. Chỉ giao tiếp nội bộ trên máy. Không mở LAN, không cần Caddy, Docker hoặc VPS tại quầy. Compose chỉ phục vụ phát triển và kiểm thử tách biệt. Giữ giới hạn đăng nhập và SSE từ Express. Sau bàn giao, đăng nhập Windows chung mở đến màn hình đăng nhập ClinicFlow. Mở ca và Đi làm vẫn là thao tác độc lập. Khi còn điều trị, X thu nhỏ và giữ nhắc việc, giữ phiên còn hạn. Thoát hẳn phải xác nhận.

- [60A–63A](05-windows-standalone.md#khởi-động-và-nhận-diện-dữ-liệu) tách health khỏi trạng thái khởi động, chờ PostgreSQL có giới hạn, chỉ bàn giao Owner một lần trên đúng bộ dữ liệu. Cấu hình máy và dữ liệu trong 010 giữ cùng định danh.
- 64A và 65A đưa PgUnitOfWork thực tế và kiểm chứng Electron tối thiểu vào OC-01. OC-06 tích hợp bản cài, quyền, sao lưu và phục hồi. Không có bảng nghiệp vụ trong OC-01.

- Tách thư mục phần mềm, bộ dữ liệu và bản sao. Một tiến trình ứng dụng cho một bộ dữ liệu. PostgreSQL 18 chạy dưới dạng Windows Service riêng. Windows Task Scheduler gọi công cụ sao lưu độc lập với Electron và phiên đăng nhập.
- Công cụ nền ghi cảnh báo ngay tại máy. Chỉ gửi email khi bật và có mạng. Nếu máy đang tắt, kiểm tra lại khi mở và báo khoảng gián đoạn.
- App đọc trạng thái qua port/adapter cho Dashboard khi truy cập được, payload chỉ gồm metadata vận hành; người trực trong giờ vận hành khác giám sát tự động.
- Theo [quyết định 28–31](../process/records.md#arch-review-q28-q33-20261216), khi cần vận hành, kiểm tra dịch vụ mỗi 30 giây, báo Admin vận hành khi lỗi liên tục đủ 3 phút. Sự cố chưa ai nhận được nhắc sau 15 phút và chuyển cho người dự phòng sau 30 phút. Bảo trì có thời hạn chỉ tạm ngưng cảnh báo gián đoạn dự kiến. Giám sát và cảnh báo sao lưu, mất dữ liệu vẫn hoạt động. Nhà cung cấp và địa chỉ nhận cụ thể còn mở.

Mất Internet vẫn dùng được mọi chức năng tại quầy. Đưa bản sao vào danh sách chờ Cloudinary nếu mất mạng. Khi máy hoặc CSDL không khả dụng, dùng giấy và đối chiếu lệnh chưa rõ trước khi nhập bù. Xem [ADR-0012](../../openspec/changes/harden-security-rbac-reporting-and-ops/adr/0012-windows-standalone.md) và [ADR-0013](../../openspec/changes/harden-security-rbac-reporting-and-ops/adr/0013-local-backups-s3-and-alerts.md).

Các mục tiêu đã chốt ở [lượt 2–8](../process/records.md#arch-review-q02-q08-20261202): bảo trì/cập nhật khoảng 5–10 phút ngoài giờ, có kế hoạch/thông báo; mốc 20 thiết bị trước đây chỉ còn dùng làm tải thử tổng hợp cho bản một máy, RPO<=15 phút; RTO<=30 phút từ bắt đầu khôi phục tới đối chiếu xong và có thể vận hành an toàn theo27A. Đây là mục tiêu được chấp nhận, chưa có bằng chứng runtime. Cửa sổ bảo trì khác RTO sự cố; theo [34C](../requirements/verification-contracts.md#54-đo-hiệu-năng-trên-máy-đích) đo từng luồng trên máy đích trước khi chốt ngưỡng p95.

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

**[67A–74A](../process/records.md#arch-review-q67-q74-20261216).** Catalog sở hữu kỳ kỹ năng, mã logic và các phiên bản. Clinical-operations giữ bằng chứng duyệt theo mục và quan hệ phụ thuộc, kiểm lại hiệu lực tại lúc gán và bắt đầu. Identity-audit-reporting kiểm quyền, ghi vết và đọc snapshot để báo cáo. Tất cả dùng cùng giao dịch pg qua PgUnitOfWork với SQL tham số hóa trong Infrastructure. [OC-07 phương án B](../process/current.md#oc07-catalog) cho phép thử Drizzle trong ba danh mục trên cùng kết nối, giữ nguyên các bảng. Cổng catalog và FK ghép trên bước điều trị cùng bảo vệ cặp thủ thuật và phiên bản.

## 4. Luồng nghiệp vụ

**Khởi tạo và bổ sung lịch sử**. Khi không có dữ liệu cũ, dùng mới ngay. Có thể nhập sau. Luồng [INT-10](../requirements/business-review-guide.md#nhập-lịch-sử-khi-chuyển-sang-clinicflow) đọc mẫu Excel .xlsx riêng, áp dụng cho mọi bệnh nhân có dữ liệu. Cả ba vai trò xem trước và xác nhận nhóm hợp lệ, trả lỗi từng nhóm còn lại. Clinical-operations đối chiếu theo bệnh nhân qua các cổng danh mục và lịch sử, hiển thị chênh lệch trước ghi. Mỗi nhóm được xác nhận ghi trong một giao dịch, giữ nguồn, kết quả và người thực hiện. Tính lại giới hạn trên toàn bộ lịch sử. Không chiếm nguồn lực hiện tại. 82A cho phép chuyên môn xác minh ngay trong luồng nhập đối với mã đã ngừng và nguồn cũ có căn cứ. Tách người xác nhận gốc, người đối chiếu và người duyệt ghi. Theo 87B, khi một buổi có nhiều nhân viên, phải xác minh người phụ trách chính trước khi ghi nhóm bệnh nhân.

### 4.1. Tiếp nhận, khám đầu và gợi ý

```mermaid
sequenceDiagram
  actor FD as Điều phối viên
  participant API as Express
  participant UC as Clinical Use Cases
  participant DB as PostgreSQL UoW
  actor TL as Team Lead
  FD->>API: Check-in Walk-in với command key
  API->>UC: CheckInPatientVisit
  UC->>DB: Khóa hồ sơ, kiểm một liệu trình mở và một lượt hoạt động, kiểm ca
  UC->>DB: Tạo lượt đúng ca, liên kết lượt hoãn nếu có
  DB-->>UC: COMMIT và boardRevision
  UC-->>TL: SSE invalidation, refetch snapshot
  Note over API,DB: người trực quầy xác nhận chuyên môn
  opt Y lệnh ngoài chưa rõ
    UC->>DB: PENDING_EXTERNAL, xác minh hoặc chuyển chờ khám
  end
  opt Cần khám đầu
    API->>UC: Xác nhận khám thực tế
    UC->>DB: Kết thúc khám, giữ đệm rồi trả bàn và nhân viên
    opt Thiếu gói hoặc tổng số buổi
      UC->>DB: PENDING_ORDER_DETAILS, chờ bổ sung vào kết quả cũ
    end
  end
  Note over UC,DB: Kiểm tiến độ, xác nhận vượt và ngưỡng chuyên môn theo phiên bản
  UC->>DB: Chốt ACTIVE course và order, Visit QUEUED_FOR_BED
  UC->>UC: Lọc lịch trống, giữ ưu tiên hàng chờ, so công suất, chờ rồi lịch sử hoặc tải
  Note over API,UC: Hết thời gian chỉ dùng phương án đã kiểm đủ, theo đúng chế độ
  alt Gợi ý chờ duyệt
    TL->>API: Duyệt gợi ý theo quyền
    API->>UC: Yêu cầu chốt theo tài khoản
  else Đã bật Auto
    UC->>UC: Tác vụ nội bộ yêu cầu chốt dưới SYSTEM
  end
  UC->>DB: Khóa cả nhóm, kiểm lại chế độ, ca của lượt, phiên bản xác nhận, nguồn lực và giới hạn
  UC->>DB: Session, planned reservations, ACTUAL BED, audit, idempotency cùng tx
  DB-->>UC: COMMIT
  opt Người trực còn phiên hợp lệ và có quyền
    UC-->>TL: Invalidation revision mới
  end
  opt Bệnh nhân sử dụng giường
    API->>UC: Ghi tiếp xúc sớm hoặc đồng thời khi bắt đầu
    UC->>DB: Giữ giờ tiếp xúc thực trên đoạn giường, không nhả trước vệ sinh
  end
```

Chỉ commit READY bed. PAUSED ngăn khách mới nhưng phục vụ queue hiện tại. Y lệnh ngoài được clinical role xác nhận, không chỉ tin chuỗi mã người nhập.

**[75A–81A](../process/records.md#arch-review-q75-q82-20261216).** Tạm vắng và trở lại cùng ca giữ mốc. Khi hoãn sang ca khác, xác minh và đóng lượt chờ cũ có lý do. Nhận lại khi có mặt và đúng cửa nhận, tính mốc chờ mới. Lượt cũ còn mở không tự chuyển, không tự nhả. Kiểm chỉ định ở cấp toàn bộ các lần độc lập, yêu cầu quyết định riêng mỗi lượt sau ngưỡng đã duyệt, mặc định 42 lượt hoàn tất liên tiếp cùng mã chính. Không tự đổi chỉ định hoặc mã bệnh.

**[83A–86A, 87B, 88A+B và 89A](../process/records.md#arch-review-q83-q89-20261216).** Clinical-operations xét các giường đồng thời trước khi ưu tiên người cũ. Khi đổi trực, chỉ Auto đã xác minh chưa tiếp xúc mới được đổi người theo DSP-15 nếu giữ nguyên khách, giường, chỉ định và giờ. Leader có thể yêu cầu chờ có hạn trong ca, không giữ tài nguyên. Việc chuyển máy chiếm cả máy và người thực sự chuyển trong cùng khoảng cấu hình (mẫu một phút), không tạo hoạt động điều trị. Kết quả hết thời gian được xử lý theo chế độ hiện tại sau kiểm tra. Dự báo hiển thị số nhận thêm có điều kiện và số khách chưa tính.

**[90A–102A](../requirements/configurable-dispatch.md) · Luồng cấu hình tại máy.** Quầy gửi thay đổi có phiên bản qua Express. Resources-catalog kiểm quyền và điều kiện, công bố bản hợp lệ, ghi audit qua cổng rồi thông báo sau commit. Clinical-operations đọc bản chụp chỉ định và điều kiện hiện hành, tính lại phần chưa làm, kiểm lại trong giao dịch trước khi ghi. Đính chính, giờ thực, ngừng máy, bàn giao và dọn gắn đúng đoạn. Identity-audit-reporting xuất theo bản hiệu lực, giữ nguồn ban đầu. Không thêm module, hàng đợi ngoài hoặc ngôn ngữ lập trình cho người dùng.

**Câu 52 đã chốt**. Tách chế độ điều phối khỏi phiên cá nhân. Nếu ứng dụng còn hoạt động trong ca đã mở, Auto không cần mượn phiên để xử lý hàng chờ hợp lệ. Gợi ý cần duyệt. Đăng xuất đóng luồng dữ liệu của người cũ. Khi đăng nhập lại, bảng lấy trạng thái hiện tại, kể cả lượt gán tự động. Không tự bắt đầu hoặc chốt buổi. Thoát ứng dụng dừng tác vụ tự gán.

**66B.** Dừng bất thường giữ chế độ và ca, tạm ngưng Auto gán mới cho tới khi Owner, Admin hoặc Leader dùng dispatch:mode xác nhận (67A). Kiểm lại trước khi ghi. Sự cố không tự xoay recovery epoch, không tự nhả trạm. Khi có phục hồi thực sự, OPS-05 vẫn ưu tiên.

Hàng chờ giường giữ mốc gốc. Chỉ vượt có lý do theo DSP-13. Mặc định Leader nhận cảnh báo từ 2 lần bị vượt hoặc 30 phút. Trần giám sát được OWNER/ADMIN duyệt riêng cho mỗi nhân viên. Lập lịch giữ FIXED trừ khi y lệnh cho phép đảo trong phạm vi gói và chính sách. Dự báo và mô phỏng dùng cùng quy tắc.

### 4.2. Thực thi, gián đoạn và vệ sinh

Start bước kiểm actual resource và method eligibility; lấy actual holds. Sau SETUP chuyển MACHINE_RUN thủ công, giải phóng staff sau transition nhưng giữ machine/bed và monitor owner. Hết thời gian chỉ cảnh báo, không complete/release. CLOSEOUT là direct task có actual start/end và nhân viên hợp lệ; finish-treatment chỉ khi đủ required steps.

| Trigger | Session/visit | Bed/hold | Số buổi |
| --- | --- | --- | --- |
| Leader xác nhận vắng trước tiếp xúc | TEMPORARILY_ABSENT, hủy gán chưa dùng, khi trở lại giữ mốc và lượt | Nhả giữ chỗ đã xác minh | Không tăng |
| Sự cố cần chuyển giường | Cùng phiên và lần thực hiện, cần xác nhận chuyên môn và bàn giao | Giường cũ đã dùng chờ dọn, giữ đích mới | Không cộng khi dọn giường cũ |
| Điều trị xong bình thường | AWAITING_CLEANUP, treatment_outcome NORMAL, counted_in_course=true | CLEANING, ACTUAL BED còn mở | Chưa ghi lại nhiều lần |
| Interrupt chọn Tính buổi | AWAITING_CLEANUP, outcome INTERRUPTED_COUNTED, visit vẫn INTERRUPTED | CLEANING; giữ history actual | counted_in_course=true |
| Interrupt chọn Bảo lưu | AWAITING_CLEANUP, outcome INTERRUPTED_PRESERVED, visit INTERRUPTED | CLEANING | counted_in_course=false |
| Xác nhận dọn cuối đủ thời gian | NORMAL -> COMPLETED; hai outcome interrupted -> INTERRUPTED terminal | Chốt giường và người dọn, READY nếu đủ điều kiện | Cộng đúng 1 chỉ nếu counted=true và course_counted_at NULL |

Khóa course/visit/session và expected version bảo vệ exactly-once, kể cả người điều phối bấm trùng. Reconfirm đích đã đạt trả snapshot sau auth, không cộng tiếp. Owner/Admin/Leader finish/cleanup. Đã hoàn tất method vẫn tính usage method độc lập lựa chọn bảo lưu buổi; phương pháp mới chỉ làm một phần không giả completed.
Mặc định người vừa phục vụ dọn trong đệm 1 phút giữa thủ thuật hoặc ít nhất 2 phút cuối buổi. Hợp nhất phần đệm nhân viên trùng giờ. Giữ CLOSEOUT riêng. Máy không có phương án thay, giường hỏng hoặc mất giám sát thực tế đều báo ngay Leader và OWNER/ADMIN. Ghi nhận khoảng trống thực tế, không tự chuyển hoặc giả bàn giao.

### 4.3. Nhân viên nghỉ

Đi làm cho phép xét nhận mới. Yêu cầu Nghỉ/Tạm nghỉ tạo pending ngay để chặn mới; nếu đang làm/monitor thì giữ trách nhiệm, yêu cầu handoff đủ kỹ năng/trống lịch/còn capacity. Sau hoàn tất/handoff mới xác nhận nghỉ. Không có người thay -> cảnh báo cần xử lý của Leader; không giả bàn giao. Thao tác có audit, revision và re-evaluate queue.

### Luồng kết thúc và đối chiếu theo [103A–107A, 108B](../process/records.md#arch-review-q103-q108-20261217)

- Clinical-operations kiểm riêng xác nhận vượt của quầy và lệnh kết thúc đợt của chuyên môn. Cùng thứ tự khóa với tiếp nhận, phiên và chốt buổi. Đợt đã kết thúc còn nguyên số thực. Resources-catalog lưu ưu tiên phụ có phiên bản, cờ chờ tiếp tục Auto và cấu hình dung lượng riêng.
- Identity-audit-reporting đọc tiến độ qua cổng clinical và lọc mỗi đợt đã vượt một lần. Khi sửa giờ hoặc người, cổng audit ghi nhắc theo ngày cùng giao dịch. Qua cầu nối lưu Excel có giới hạn, Electron Main trả xác nhận lưu cho backend. Chỉ giải quyết ngày đã lưu đủ bản mới nhất. Không thêm kho tệp hay dịch vụ.
- Khi phục hồi, kiểm lại quyền thực tế với Owner trước khi vận hành. Tác vụ Windows đo dung lượng và ghi cảnh báo độc lập với việc có người đăng nhập.

## 5. Security, SSE và vận hành

Permission matrix chuẩn ở [Backend mục 5](03-backend-lld.md#5-ma-tran-quyen-hanh-dong). Owner/Admin có quyền ghi nhận phê duyệt cấu hình theo căn cứ chuyên môn. Điều phối viên chỉ xem danh mục đang dùng. Đổi tài khoản phải đóng luồng của phiên trước và tải lại theo quyền. Server thu hồi stream trong process ngay sau auth change và sweep DB <=1s; xác thực lại trước send.

Bản Windows chỉ dùng trên một máy. Mỗi phiên vẫn được quản lý và thu hồi riêng theo câu 6A, khi đổi người trực cần đăng nhập lại. Câu 7A chốt absolute10h/idle30m do server kiểm, tín hiệu nền không tự kéo dài idle. Owner/Admin cấp/reset mật khẩu tạm cho tài khoản không có vai trò OWNER, bắt đổi trước truy cập nghiệp vụ theo câu 11A; câu12A chốt hạn24 giờ từ lúc cấp/reset, phiên bắt đổi không vượt mốc đó. Dữ liệu khách hàng trong MVP không tự xóa theo tuổi; câu 8bB chốt giữ mọi bản backup đã tạo không tự hết hạn. Xem [lượt 7–11](../process/records.md#arch-review-q07-q11-20261202).

Theo [46A và 53A](../process/records.md#arch-review-q34c-q43-q54-20261216), chủ phòng khám tự tạo mật khẩu lúc bàn giao bản mới và giữ mã khôi phục tài khoản dùng một lần. Không cho Admin đặt lại Owner. Mã này không mở được bản sao. Đổi người trực phải đăng xuất, xóa dữ liệu hiển thị rồi đăng nhập bằng tài khoản riêng.

SSE chỉ invalidation và durable recoveryEpoch + revision string; subscribe-buffer-snapshot, bỏ event cũ, reconnect/restart refetch, heartbeat DB revision 5s phục hồi commit-publish gap. UI stale không báo resource rảnh. Chi tiết [Backend mục 7](03-backend-lld.md#7-sse-session-và-thu-hồi-quyền).

Bản logic bổ sung pg_dump 12:00/17:45 chỉ là bản sao logic tiện phục hồi độc lập. Phương án19A đã chấp thuận cho mục tiêu RPO<=15 phút đã chốt: bản nền vật lý lúc 00:00 giờ Việt Nam và WAL liên tục mã hóa, giữ trên đĩa máy tối thiểu hai phiên bản và gửi qua API tới một đích Cloudinary độc lập, archive_timeout seed 60s và giám sát lag/failed archive. Không replay WAL trên pg_dump. Theo ADR-0006 giữ mọi backup đã tạo cùng WAL/timeline/manifest cần thiết, tham chiếu khóa và thông tin tương thích; không age-delete sau30 ngày/12 tháng. Phải kiểm inventory, dung lượng và khả năng giải mã/restore. RTO<=30 phút chỉ được ghi đạt khi đo đúng profile, không là cam kết mọi bản nhiều năm trước phục hồi trong30 phút. Mất khóa, archive gap hoặc quá RPO là Failed. Người trực trong giờ vận hành và thời gian chờ phản hồi được phân biệt với RTO tính từ bắt đầu khôi phục.

Theo câu 32B, chỉ Owner giữ khóa giải mã tách khỏi máy. Câu 33B quy định diễn tập trong môi trường tách biệt hằng quý và sau thay đổi lớn về cấu trúc CSDL hoặc sao lưu. Ghi thời gian chờ khóa và tính phần chờ sau khi bắt đầu khôi phục vào RTO. Xem [tiêu chí diễn tập](../requirements/verification-contracts.md#52-cảnh-báo-và-diễn-tập-phục-hồi).

Phòng khám sở hữu và trả phí Cloudinary. Người phụ trách kỹ thuật kiểm gói và cập nhật thủ công ngoài giờ. Khi chuyển sang máy khác, dùng công cụ phục hồi riêng, Owner trực tiếp mở khóa. Chỉ một máy vận hành sau đối chiếu. Xem [quy trình tại máy](05-windows-standalone.md#phục-hồi-lên-máy-thay-thế).

### 5.1. Ca, dự báo và phục hồi an toàn

Mở thủ công từng dated window, ngừng nhận end−20m; Owner/Admin/Leader có thể gia hạn nhận có lý do/hạn không quá giờ kết thúc ca. Ca hiện tại lưu snapshot; OPEN ca trước không tự mở ca sau. Kế hoạch mới gồm cả vệ sinh phải kịp shiftEnd; actual đang chạy không bị clock dừng. [SHIFT-CAPACITY-001](../requirements/shift-intake-and-capacity-forecast.md) là contract hành vi.

Forecast read-only qua public readers/snapshot trên toàn thời gian còn lại của ca, tách waiting/feasible/unserved/additional và dữ liệu chưa đủ. Profile mix/tỷ lệ khám do điều phối chọn, assumptions/asOf/epoch/revision hiển thị;0 trước cutoff chỉ cảnh báo. CPU tính qua bounded worker port; không giữ tx đọc/connection trong suốt tìm kiếm và không tạo allocation thật.

Restore phải có marker bền vững ngoài DB, đóng nhận và bật đối chiếu thực tế/history trước normal readiness; không tin trạng thái OPEN/READY trong backup. Blueprint xoay recovery_epoch và revoke các phiên đã restore, client bỏ intent/cache cũ khi epoch đổi, giải quyết revision có thể lùi sau PITR. RTO30m bao gồm đối chiếu và safe readiness, không chỉ process alive/DB ping; restart thường không kích hoạt quy trình restore. Quyền và chi tiết ở Backend/DB LLD, OPS-05; runtime vẫn Not Run.

[NFR và KPI](../requirements/verification-contracts.md) ghi profile/ngưỡng/đơn vị/bằng chứng, chưa là benchmark hoặc nghiệm thu. Không sửa mã bệnh tự động để đổi eligibility bảo hiểm, không import dữ liệu thật hoặc deploy từ việc sửa kế hoạch.
