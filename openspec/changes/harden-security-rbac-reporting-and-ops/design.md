# Thiết kế Auth, truthful reporting, Excel ngày và PITR (OC-06)

> **Phạm vi kiến trúc**. Thiết kế này áp dụng cho bản một máy. [OC-07 v0.4](../enable-multi-workstation-clinic-workflow/design.md) đề xuất thay đổi đối với SEC-01–07, RPT-01–04 và OPS-01–10. Tách quyền cá nhân, trạm và phiên. Bảo vệ ảnh và giá cả trên API, tệp, audit và luồng. Giữ đơn vị dòng Excel ngày. Kỳ tiền xuất riêng. Triển khai host kèm website có kiểm phục hồi chung, năm việc còn mở giữ ở OC-06. Thực hiện và kiểm thử phần web theo [checklist riêng](../enable-multi-workstation-clinic-workflow/tasks.md) sau khi duyệt G2–G4.

[Quyết định ba vai trò tại quầy](../../../Docs/process/records.md#desk-roles-20261218) · Chỉ Chủ phòng khám (OWNER), Quản trị viên (ADMIN) và Điều phối viên (TEAM_LEAD) đăng nhập. Cả ba xử lý trọn lượt tại quầy, gồm ghi nhận theo chỉ định thực tế, theo dõi liệu trình và xử lý ngoại lệ. Chỉ OWNER và ADMIN quản lý cấu hình, danh mục, năng lực và tài khoản. Quyền khôi phục Owner và giữ khóa phục hồi dành riêng cho OWNER. Ghi riêng người thao tác, người thực hiện và căn cứ chuyên môn.

18/12/2026 · [Bố cục năm tầng](#vị-trí-backend-theo-phương-án-b) áp dụng theo [ADR-0007](../establish-clinicflow-local-foundation/adr/0007-layer-first-backend.md). Đối chiếu [tiến độ và phạm vi kiểm chứng](tasks.md) cho từng phần.

## Context

Owner identity-audit-reporting, yêu cầu SEC-01..07, RPT-01..04, OPS-01..10. Xem [proposal](proposal.md), [baseline](../../../Docs/requirements/mvp-scope-baseline-v1.md) và [verification](../../../Docs/requirements/verification-contracts.md). Tham chiếu E:/travel-agent ở inward dependencies/Use Case/mapper/ports; không copy mock auth làm production security.

## Goals / Non-Goals

- Auth/RBAC/audit migration020 là lát cắt sớm sau catalog010, không chờ xong toàn bộ OC-05.
- Permission matrix và stream revocation đang mở, clinical approve không suy từ Admin/Owner; immutable runtime audit grants.
- BKPI-01..11 có formula/source/denominator/history, tách actual/backfill/simulation.
- Daily .xlsx grain execution+actual employee, tối thiểu names theo export permission riêng, no formula text injection.
- Physical base+continuous off-host WAL/PITR cho RPO15m; logical pg_dump riêng; clinical backfill thuộc clinical-operations.

Không triển khai code/database hoặc giả runtime evidence trong lần sửa planning; giữ một backend, React SPA và PostgreSQL18, không microservices/broker.

## Decisions

### Ownership và layer

| Thành phần | Layer | Trách nhiệm |
| --- | --- | --- |
| User/Session/RolePermissions/AuditEntry/KpiCalculator | domain | Auth/RBAC/timeouts/formulas, không clinical write |
| Login/Logout/ValidateSession/ManageUser/GetKpis/ExportDailyExcel | application | Public metrics/execution/resource readers và XlsxWriterPort |
| Audit/Session/Idempotency/Read contract ports | contracts/application | Opaque tx, fields allowlist và explicit export scope |
| Argon2/PgIdentityScope/KPI read adapters/XLSX writer | infrastructure | 020 năm bảng, audit grants/trigger, file types/string cells |
| auth/users/reports/audit routers + auth/RBAC/SSE guards | presentation | Cookie/CSRF/Origin, current roles, revoke streams |
| Auth/report/registry ports và Use Cases | bootstrap/container.ts | Explicit wiring, runtime/migration DB roles tách biệt |
| Login/Users/KPI/DailyExcel/Audit và ops scripts | frontend/infrastructure ops | Public filters, truthful export, encrypted backups và isolated recovery |

### Giao dịch, API và UI

IAM sở hữu 5 bảng. Báo cáo dùng read ports và nhập bù qua clinical-operations. [ADR-0012](adr/0012-windows-standalone.md) thay phiên bản chạy trên VPS. OC-06 sở hữu gói Windows, kiểm tra vị trí dữ liệu, nâng cấp, gỡ và phục hồi. Xem [ánh xạ mã mẫu và luồng cài](../../../Docs/architecture/05-windows-standalone.md).

C4 nhẹ và dynamic flows dùng chung [HLD](../../../Docs/architecture/01-system-hld.md#2-c4-nhẹ-và-các-luồng); [Backend](../../../Docs/architecture/03-backend-lld.md) định nghĩa tx/lock order/permissions/HTTP/SSE; [Frontend](../../../Docs/architecture/04-frontend-lld.md) mô tả UI theo cùng permission. Không vẽ module thành deployable service hoặc lộ PG/HTTP vào core.

ADR-0001 physical base + off-host WAL/PITR Accepted theo19A; ADR-0010 recovery review/RTO theo20A/27A. Dùng formula/profile từ verification contracts; chưa chứng minh runtime.

### Bổ sung theo phỏng vấn03/12/2026

SEC-05 TTL24h theo12A; limited session không vượt temp expiry. Câu19A chốt base/off-host WAL/PITR,16A chốt public read-only snapshot. OPS-05/20A/27A: external restore marker/ledger, đối chiếu physical/history, revoke restored sessions, blueprint epoch/idempotency scope, normal readiness gate. RTO30m bao gồm reconcile tới safe operation; unresolved patient history vẫn chặn mới. Nhà cung cấp, địa chỉ liên hệ và ngưỡng tốc độ vẫn còn mở. Chưa có bằng chứng thực thi. Xem [contract giờ nhận/dự báo](../../../Docs/requirements/shift-intake-and-capacity-forecast.md) và [quyết định12–27](../../../Docs/process/records.md#arch-review-q12-q27-20261203).

### Điều phối ngày 16/12/2026

Phân biệt TEAM_LEAD xác nhận hiện diện, ngoại lệ và bàn giao với OWNER/ADMIN duyệt trần và chuyển trạm. Audit theo cặp lượt bị vượt hoặc đoạn tài nguyên. BKPI-02 tính theo từng giường và ca cho chu kỳ đồng nhất, BKPI-06 giữ mốc ban đầu và nêu thời gian vắng riêng. Gộp theo execution và nhân viên qua các lần chuyển trạm, không tính người chỉ xác nhận hoặc dọn vào Excel.

Xem [quy tắc và tình huống nghiệp vụ](../../../Docs/requirements/business-rules.md).

### Bàn giao tại máy Windows 11 x64

[Câu 34C và 43–54](../../../Docs/process/records.md#arch-review-q34c-q43-q54-20261216) áp dụng cho [bộ cài và cách vận hành](../../../Docs/architecture/05-windows-standalone.md). Tự mở đến đăng nhập trên một tài khoản Windows dùng chung. Không tự mở ca. Owner tự đặt mật khẩu một lần trên dữ liệu mới. Admin không reset Owner. Mã khôi phục tài khoản dùng một lần tách khỏi khóa giải mã. Vô hiệu mã cũ khi phục hồi, không phục hồi quyền bằng bước cài mới.

Kỹ thuật kiểm gói và cập nhật thủ công ngoài giờ. Phòng khám sở hữu, trả phí và cấp quyền tối thiểu tới Cloudinary. Máy thay thế dùng công cụ riêng, Owner trực tiếp mở khóa. Clinical-operations dùng chung quy tắc nhập bù khi triển khai INT-10, phân biệt lịch sử chuyển hệ thống với phiếu giấy sau sự cố. SEC-02 kiểm quyền xem trước riêng với xác nhận ghi tệp .xlsx. Không có dữ liệu cũ vẫn dùng mới bình thường. Khi nhập lại, RPT-02 chỉ xuất một dòng mỗi cặp lần thực hiện và nhân viên.

Payload đóng đủ phụ thuộc runtime, giữ đúng một mẫu Excel đã duyệt và xác minh qua manifest. Smoke chạy ngoài cây repo. Tiền kiểm cài và bảo trì xác nhận danh tính Windows nâng quyền trùng tài khoản đang dùng tại trạm. Bản cài và nâng cấp bảo vệ thư mục private bằng ACL riêng. Tệp tác vụ chỉ giữ thông tin sao lưu. Thông tin bảo trì PostgreSQL vào private/admin dành cho Administrators và SYSTEM. Chuyển tệp cũ dưới khóa bảo trì và có thể chạy lại. LocalService giữ quyền cần thiết cho các tác vụ hiện có. Khi mở lại từ khay, renderer kiểm phiên thụ động khi còn ẩn. Chỉ giữ tài liệu đang mở khi lần xác minh thành công.

### Hợp đồng OC-01 → OC-06

Dùng [hợp đồng khởi động](../../../Docs/architecture/05-windows-standalone.md#khởi-động-và-nhận-diện-dữ-liệu) theo 60A–65A và tín hiệu 66B. Lặp kiểm chứng Electron trên bản cài. Trước ghi, đối chiếu bộ dữ liệu CAT-08, cụm, phiên bản và dấu phục hồi. Không truy cập trực tiếp bảng của module khác. Công cụ ngoài ứng dụng dùng cùng tiêu chuẩn nhận diện với kết nối chỉ đọc trước khi thao tác.

IAM triển khai InitializeOwner sau 010 và 020. Chỉ cho phép phiên mở được bộ cài ủy quyền một lần trên dữ liệu mới, xác minh lại dưới khóa và tạo Owner, vai trò, mã khôi phục dạng băm cùng audit trong giao dịch. Không trả lại bí mật khi mất phản hồi. Nếu tạo đã thành công, yêu cầu đăng nhập rồi cấp lại mã bằng xác thực chính chủ. Quyền khởi tạo không còn hiệu lực dù việc dọn cấu hình ngoài DB bị ngắt.

Sau dừng bất thường, phát hiện và chuyển trạng thái chờ xác nhận tới OC-04 trước khi cho Auto chạy. Khởi động lại không đồng nghĩa phục hồi. Khi có dấu phục hồi, ưu tiên OPS-05 và cấm khởi tạo lại Owner.

### Quyết định ngày 16/12/2026 · Lượt 67–74

Quyền dispatch:mode bao gồm xác nhận sau sự cố. OWNER/ADMIN duyệt kỹ năng, phiên bản và Scenario B theo quyền hiện có. Không suy ra quyền chuyên môn từ người điều phối hoặc người nhập lịch sử. Dùng audit nguyên tử ghi nguồn, phạm vi và phiên bản. Báo cáo dùng snapshot cũ qua cổng đọc. Backfill kiểm cặp ID trong Application và FK của 040. Khi nhập sai, lỗi nằm ở đúng nhóm bệnh nhân.

### Quyết định ngày 16/12/2026 · Lượt 75–82

Không suy quyền chuyên môn từ quyền tiếp nhận hay duyệt nhập. Xác nhận y lệnh, bổ sung kết quả, rà soát theo lượt và đối chiếu nguồn cũ dùng quyền chuyên môn phù hợp. Audit lưu định danh nguồn và người hiện tại theo vai trò, không ghi nội dung nhạy cảm vào log kỹ thuật. Giữ thời gian thật tách khỏi mốc nhập. Báo cáo phân biệt lượt hoãn với lần đến mới và tạm vắng cùng ca. Vệ sinh khi chưa điều trị không sinh dòng thực hiện.

### Quyết định ngày 16/12/2026 · Lượt 83–89

TEAM_LEAD đặt chờ có hạn. Lưu riêng lý do, mốc và thao tác duyệt vượt nếu có. Kiểm quyền hiện hành khi ghi theo nhóm, xác minh người chính mỗi buổi có nhiều người theo INT-13. Không suy người chính từ người nhập hoặc dòng đầu. Kiểm lại bằng chứng đã đối chiếu ở bước ghi. Người chỉ chuyển máy chiếm lịch thực tế, không tự tạo dòng xuất, thời gian điều trị trực tiếp, lượt đã phục vụ hoặc ưu tiên lịch sử. Báo cáo giữ số thực tế tách biệt khỏi ước tính và lịch chưa thực hiện.

### [Đính chính và báo cáo 95A](../../../Docs/process/records.md#arch-review-q90-q96-20261217)

Clinical-operations kiểm lệnh và chịu trách nhiệm bản thực hiện có hiệu lực. Identity-audit-reporting cung cấp cổng ghi audit và đọc lịch sử theo phạm vi. Dùng một TransactionContext cho kiểm quyền, khóa phiên và người, kiểm phiên bản, lưu thay đổi và tăng revision. Không sửa audit cũ. Phân biệt đổi người thực hiện với đổi người bấm hộ. Truy vấn báo cáo theo mốc kết thúc sau hiệu chỉnh, kiểm cả ngày cũ lẫn ngày mới. Không tự viết lại Excel đã xuất. Một lần thực hiện, nhiều người có thể sinh nhiều dòng, không tăng số buổi. Nhắc việc EXE-12 thuộc ứng dụng tại quầy và độc lập lịch trực sự cố OPS-06.

[Quyết định 17/12/2026](../../../Docs/process/records.md#arch-review-q103-q108-20261217). **Quyền và báo cáo.** SEC-02 kiểm độc lập course:ack-overrun, course:close và dispatch:preferences. RPT-03 dùng cổng đọc tiến độ trên một snapshot, chỉ lọc các đợt đã vượt. RPT-04 theo [ADR-0014](adr/0014-daily-export-reconciliation.md) giữ nhắc từng ngày và xác minh lưu tệp. RPT-02 giữ nguyên lược đồ. OPS-05 đối chiếu người dùng, phân quyền trước khi mở lại. OPS-10 đọc cấu hình GB tại máy qua cổng chỉ đọc của OC-02, đo ổ thực, ghi cảnh báo khi Electron đóng. Xem [hợp đồng Windows](../../../Docs/architecture/05-windows-standalone.md).

## Risks / Trade-offs

Workbook chứa names là dữ liệu vận hành được cấp scope riêng: no-store/allowlist/audit/revoke trước send. Thiếu WAL/key hoặc archive lag là Failed. RPO/RTO là target đã chốt, chỉ ghi đạt sau drill đúng profile có số đo.

## Migration Plan

OC-01 + catalog010 trước identity020. Report/Excel/ops slice sau clinical030/031/040 và execution facts OC-05; không đánh cả change Done khi auth slice hoàn thành.

DB manifest là thứ tự thực thi, không chạy các SQL snippet nhóm theo owner từ đầu đến cuối. Kiểm PG18 thật theo AC, giữ baseline data/history khi upgrade. Chưa có Production để thực hiện migration/rollback; release recovery phải kiểm tra riêng theo rủi ro.

## Open Questions

[Review OC-06](../../../Docs/architecture/12-review-oc06.md) ghi 103A–107A và 108B đã chốt. Các giới hạn tham chiếu 21/7/42 là giá trị khởi tạo theo 101A, không tự diễn giải thành quy định bảo hiểm hoặc tự đảo mã. Đã kiểm cục bộ [IAM 020](../../../Docs/process/evidence/oc02-010-iam-020-2026-12-17.md). Phần còn lại trong [tasks](tasks.md) vẫn Not Run.

## Cảnh báo và diễn tập phục hồi ngày 16/12/2026

Các lựa chọn này thuộc phần vận hành của OC-06. Khi dựng khung OC-01 và phần đăng nhập sớm, chỉ cần giữ ranh giới kiểm tra trạng thái dịch vụ và phân quyền đã thiết kế. Khi chuẩn bị vận hành, ưu tiên cấu hình quy tắc gửi, nhắc và tạm ngưng email trên công cụ giám sát độc lập với giao diện nếu công cụ hỗ trợ. Dùng hướng dẫn vận hành để ghi trách nhiệm giữ khóa và các bước diễn tập. Các lựa chọn 28–33 không đòi hỏi thêm module, bảng dữ liệu hoặc màn hình quản lý sự cố riêng.

Theo [câu 28–33](../../../Docs/process/records.md#arch-review-q28-q33-20261216), Admin vận hành nhận cảnh báo ban đầu. Kiểm tra mỗi 30 giây khi ứng dụng dự kiến hoạt động, cảnh báo sau 3 phút lỗi liên tục và xử lý nhắc sau 15 phút, chuyển cấp sau 30 phút khi chưa ai nhận việc. Cảnh báo chính tại máy, email tùy chọn khi có mạng. OPS-06 xử lý bảo trì. Chỉ Owner giữ khóa giải mã tách khỏi máy. Diễn tập phục hồi hằng quý và sau thay đổi lớn về cấu trúc dữ liệu hoặc sao lưu theo [tiêu chí kiểm chứng](../../../Docs/requirements/verification-contracts.md#52-cảnh-báo-và-diễn-tập-phục-hồi). Theo 34C, đo riêng thời gian tìm bệnh nhân, gợi ý xếp lịch và dự báo trên máy đích trước khi chốt ngưỡng p95.

Theo [ADR-0013](adr/0013-local-backups-s3-and-alerts.md), PostgreSQL 18 chạy dưới dạng Windows Service riêng cho ClinicFlow. Windows Task Scheduler gọi công cụ sao lưu OPS-09 lúc 00:00 giờ Việt Nam, lưu ít nhất hai phiên bản hợp lệ trên đĩa và gửi bản mã lên một đích Cloudinary qua API. Giữ toàn bộ lịch sử và WAL. Khi mất mạng ghi trạng thái chờ và gửi lại, máy tắt thì chạy bù. Kiểm riêng mốc phục hồi trên máy và trên Cloudinary.

## Vị trí backend theo phương án B

Phần 020 dùng domain/identity, application/use-cases/identity, application/ports/identity.ts, infrastructure/security và infrastructure/repositories/identity. Giữ cùng chủ sở hữu cho báo cáo tại application/use-cases/reporting khi triển khai. Các chức năng chưa mở vẫn ở kế hoạch. [Bản đồ mã nguồn](../../../Docs/architecture/03-backend-lld.md#1-cấu-trúc-và-dependency). SQL tập trung trong `src/backend/infrastructure/database/migrations` theo [manifest](../../../Docs/architecture/02-database-lld.md#4-manifest-migration-va-thu-tu-phu-thuoc).
