# Tasks — harden-security-rbac-reporting-and-ops

[Quyết định ba vai trò tại quầy](../../../Docs/process/records.md#desk-roles-20261218) · Chỉ Chủ phòng khám (OWNER), Quản trị viên (ADMIN) và Điều phối viên (TEAM_LEAD) đăng nhập. Cả ba xử lý trọn lượt tại quầy, gồm ghi nhận theo chỉ định thực tế, theo dõi liệu trình và xử lý ngoại lệ. Chỉ OWNER và ADMIN quản lý cấu hình, danh mục, năng lực và tài khoản. Quyền khôi phục Owner và giữ khóa phục hồi dành riêng cho OWNER. Ghi riêng người thao tác, người thực hiện và căn cứ chuyên môn.

Ngày 19/12/2026 · **83/88 tasks** đã kiểm tại máy. Mốc [IAM 020](../../../Docs/process/records.md#oc02-010-oc06-020-20261217) có 20/87, sau đó R3.1 nâng lên 21/88. [Đợt tiếp tục OC-06](../../../Docs/process/records.md#oc06-reporting-20261218) hoàn thành thêm 13 mục. [Tài khoản và báo cáo tại quầy](../../../Docs/process/evidence/oc06-ui-2026-12-18.md) thêm 3.7 và 3.10. [KPI và nhật ký](../../../Docs/process/evidence/oc06-kpis-2026-12-18.md) thêm 4.3, 4.4, 5.1, 5.5 và 5.8. Các nguồn thiếu căn cứ vẫn trả null. [Đợt 65–68](../../../Docs/process/evidence/oc06-desk-65-68-2026-12-18.md) thêm 5.6, 5.7, 6.1–6.3, 6.33, 6.37, 6.38. [Sidebar A V2 và kiểm vận hành](../../../Docs/process/evidence/oc06-v2-2026-12-18.md) thêm 6.5, 6.8, 6.12–6.14, 6.16 và 6.20. [Đã rà soát thiết kế 65–75](../../../Docs/design/stitch/17-oc06-review.md). Xem [đối chiếu kiểm thử và giới hạn](../../../Docs/process/evidence/oc06-reporting-2026-12-18.md). [Đợt Windows và đối chiếu mã Smart Weighbridge](../../../Docs/process/evidence/oc06-windows-2026-12-18.md). [Bộ cài, gián đoạn bảo trì và đích Cloudinary](../../../Docs/process/evidence/oc06-installer-2026-12-18.md) kiểm thêm 6.19, 6.24–6.26. [Kiểm máy được giao và diễn tập Cloudinary](../../../Docs/process/evidence/oc06-acceptance-2026-12-18.md) thêm 6.23 và 6.39 tại PC được giao, 6.35 ở mức fixture PostgreSQL Windows. Bản đóng gói thử cục bộ. [Checkpoint trên main](../../../Docs/process/records.md#oc05-oc06-local-checkpoint-20261218). Chưa nghiệm thu, push hoặc archive.

Mỗi task là lát cắt mục tiêu dưới khoảng2 giờ gồm verification nêu trong dòng; nếu lớn hơn tách trước khi thực hiện, không cộng thành cam kết tiến độ. Dependency/migration/authority xem design và DB manifest. Mỗi Use Case có unit tests qua fake port, DB-specific dùng PG18 thật. Chỉ đánh Done khi có actual evidence; fixture/AC còn ở kế hoạch là Not Run.

[Thiết kế UI qua Google Stitch](../../../Docs/design/stitch/README.md) · Trước từng phần giao diện, gửi prompt, phong cách và mẫu. Chờ chủ dự án gửi thiết kế tương ứng rồi rà UX trước khi code UI. Các việc độc lập giữ thứ tự theo phụ thuộc.

## 1. Phase1 domain và auth ports

- [x] 1.1 User/Session expiry/roles union/clinical role rules + unit tests. SEC-01 SEC-02
- [x] 1.2 AuditEntry và permission contracts/allowlist + unit tests immutable intent. SEC-03
- [x] 1.3 Khai báo IdentityScope/PasswordHasher/SessionAuthenticator/AuditWriter/Idempotency ports. SEC-01 SEC-02 SEC-03

## 2. Phase1 application

- [x] 2.1 Login/Logout/ValidateSession use cases + unit tests fake clock/hash/session revoke. SEC-01
- [x] 2.2 ManageUser/roles/employee-link use cases + tests revoke và chuyên môn không suy Admin. SEC-01 SEC-02
- [x] 2.3 Unauthorized-attempt audit after rollback/dedup requestId + unit tests no partial write. SEC-02 SEC-03
- [x] 2.4 Issue/ResetTemporaryPassword Use Cases + fake-port tests one-time result/revoke target/limited access; không cache secret. SEC-05 SEC-03
- [x] 2.5 ChangeOwnPassword/activity policies + fake-clock tests current credential/idle/absolute/re-auth; temp TTL24h và limited-session expiry boundary. SEC-01 SEC-05

## 3. Phase1 infrastructure và HTTP

- [x] 3.1 Viết020 identity5 tables sau010, approval FKs và runtime role grants audit INSERT/SELECT only. SEC-01 SEC-03
- [x] 3.2 Implement Argon2/PgIdentityScope/session/idempotency + PG18 expiry/revoke/rollback tests. SEC-01 SEC-03
- [x] 3.3 Auth/Origin/CSRF/permission middleware + API matrix positive/negative tests. SEC-01 SEC-02 Tách quyền xác nhận vượt, tạm vắng, duyệt trần và chuyển giường.
- [x] 3.4 Login rate limiter/settings và tests bounded failure responses không secrets. SEC-01
- [x] 3.5 Wire auth/users routes và container explicit, no clinical repository imports. SEC-01 SEC-02
- [x] 3.6 ConnectionRegistry revoke hooks/<=1s DB sweep phối hợp OC-05 + open-stream tests. SEC-04
- [x] 3.7 Login/Users/roles UI + RTL expiry/kiêm nhiệm/revoke feedback. SEC-01 SEC-02
- [x] 3.8 Hoàn thiện020 users flags/temp expiry và IAM repositories; PG tests reset/change/revoke trong cùng tx, không thêm bảng. SEC-05 SEC-03
- [x] 3.9 Wire activity/change-password/reset schemas/routers và limited-auth guard; Supertest expiry/background/no secret cache/no blind credential retry. SEC-01 SEC-02 SEC-05
- [x] 3.10 ChangePassword/one-time credential UI + RTL first-login restriction/re-auth/no browser persistence. SEC-05 SEC-03
- [x] 3.11 Khởi tạo Owner một lần, giao mã riêng, kiểm đồng thời, bảo vệ vai trò và chặn đường reset qua Admin. SEC-05 SEC-06
- [x] 3.12 Khôi phục tài khoản, thay mã, thu hồi phiên, thử dùng lại sau restore và kiểm không ghi bí mật. Kiểm đổi người tại quầy. SEC-01 SEC-04 SEC-06
- [x] 3.13 Kiểm phiên bàn giao do bộ cài cấp, khóa theo bộ dữ liệu, tạo Owner một lần và xử lý mất phản hồi sau commit. SEC-06
- [x] 3.14 Kiểm ma trận dispatch:mode, qualifications:approve, clinical:approve và xác nhận chỉ định theo phạm vi. Thử kiêm nhiệm, đổi quyền, audit và từ chối sai quyền. SEC-02 SEC-03
- [x] 3.15 Kiểm quyền xác minh y lệnh, bổ sung sau khám, xác nhận từng lượt và đối chiếu lịch sử. SEC-02 SEC-03
- [x] 3.16 Thử quyền đặt chờ của Leader và ngăn suy quyền từ quyền điều phối hoặc duyệt nhập. SEC-02
- [x] 3.17 Kiểm ma trận 103A–105A và thu hồi giữa phiên cho từng quyền độc lập, kể cả tài khoản kiêm nhiệm. SEC-01 SEC-02

## 4. Reporting domain và application

- [x] 4.1 KpiCalculator BKPI-01..05 + unit fixtures timing/denominators/N/A. RPT-01 Kiểm cận từng ca, 117/135 và đệm chung.
- [x] 4.2 KpiCalculator BKPI-06..11 + unit fixtures pending wait/conflicts/mix/marginal assumptions. RPT-01 Kiểm thời gian tạm vắng và mốc chờ gốc.
- [x] 4.3 Khai báo public execution/resource/timeline readers và XlsxWriterPort, row grain DTOs. RPT-01 RPT-02
- [x] 4.4 GetOperationalKpis use case + tests actual/backfill/simulation/snapshot source isolation. RPT-01
- [x] 4.5 ExportDailyTreatmentExcel use case + tests role/filter/actual participant/dedup/read snapshot. RPT-02
- [x] 4.6 Kiểm cổng đọc bản hiệu lực, bỏ thời gian tạm ngừng và chờ dọn, bàn giao hai người một lần, đúng quyền sửa và giữ bản trước. RPT-01 RPT-02 SEC-07
- [x] 4.7 Đọc tiến độ qua cổng công khai, lọc đợt vượt đã tính, phân trang ổn định, đối chiếu số đợt ngay cả khi nhiều người phục vụ và nhập lại. RPT-03
- [x] 4.8 Ghi thay đổi ngày cùng giao dịch sửa, đối chiếu đúng mốc sửa, người, epoch và phạm vi khi nhận xác nhận lưu. SEC-07 RPT-04

## 5. Reporting infrastructure và presentation

- [x] 5.1 Public metrics/execution/resource adapters dùng cùng read-only snapshot, no SQL cross-owner. RPT-01 RPT-02
- [x] 5.2 XLSX writer adapter actual workbook/text cells/filter/freeze/metadata, verify by read-back. RPT-02 SEC-03
- [x] 5.3 Excel integration XLSX-D01/empty/Unicode/local-midnight/multi-staff/backfill/count distinct. RPT-02 Không nhân dòng khi chuyển giường hoặc dọn.
- [x] 5.4 Excel limits/cancel/revoke-before-send/no-store/audit/hash và API permission/PII tests. RPT-02 SEC-03 SEC-04
- [x] 5.5 Reports/audit routers và DTO allowlist, pseudonymized KPI export riêng. RPT-01 SEC-03
- [x] 5.6 Reports/KPI/Excel preview+download UI và RTL filter/error/cancel/empty. RPT-01 RPT-02. Đã kiểm báo cáo ngày, nhắc xuất lại, vượt buổi và KPI 62–65.
- [x] 5.7 Audit UI/review source, không patient-code rotation control. SEC-03
- [x] 5.8 Kiểm báo cáo theo snapshot lịch sử sau khi duyệt bản mới. Nhập sai cặp bị chặn, không xuất nhầm hoặc nhân số dòng. RPT-02 OPS-01
- [x] 5.9 Đối chiếu hai ca có hẹn lại, thời gian chờ, bảo lưu trước thủ thuật và số dòng xuất. RPT-01 RPT-02
- [x] 5.10 Kiểm người chuyển máy chỉ chiếm lịch công việc, người chính không tạo dòng trùng, giữ các nhân viên phục vụ thực tế. RPT-01 RPT-02
- [x] 5.11 PG18 và HTTP. Thử 95A từng vai trò, thiếu căn cứ, lịch trùng, sai phiên bản, lỗi audit, gửi lại, đổi ngày và xuất lại hai ngày. SEC-02 SEC-03 SEC-07 RPT-02
- [x] 5.12 Cung cấp danh sách vượt và ngày cần xuất lại theo quyền. Kiểm lưu qua Electron Main, không nhận đường dẫn hoặc cờ thành công tùy ý từ renderer. RPT-02 RPT-03 RPT-04

## 6. Ops và backfill

- [x] 6.1 Clinical RecordRetroactiveSession use case/ports + unit tests truthful history/no current hold/guard recompute. OPS-01
- [x] 6.2 Clinical backfill/print endpoints + integration tests reason/permission/history labels. OPS-01 SEC-03
- [x] 6.3 Backfill form/print A4 UI + RTL inputs/labels và no current-duty mutation. OPS-01
- [x] 6.4 Tách cấu hình phát triển khỏi Windows đóng gói. Kiểm kết nối chỉ tại máy, không phụ thuộc Internet và không cho truy cập LAN. OPS-01 OPS-07
- [x] 6.5 Logical dump+encryption+isolated restore scripts, key placeholders ngoài Git. OPS-01
- [x] 6.6 Physical base backup + continuous off-host encrypted WAL/archive_timeout/lag monitoring design implementation. OPS-02
- [x] 6.7 PITR restore-to-T isolated drill, manifest26/data/audit/constraint/app-smoke verification và actual RPO/RTO. OPS-02
- [x] 6.8 Failure drills missing WAL/key/failed archive, truthful Failed/Not Run output. OPS-02
- [x] 6.9 Backup inventory/lifecycle scripts theo keep-all, key/manifest references và test không age-delete; chọn storage config trước apply. OPS-04
- [x] 6.10 Restore fixture backup cũ/mới, metadata/công cụ tương thích và phân biệt giữ file với verified recovery. OPS-02 OPS-04
- [x] 6.11 Cấu hình giám sát độc lập với ứng dụng tại máy và cảnh báo tại máy cho Admin vận hành, email tùy chọn. Dùng đồng hồ giả để kiểm nhịp 30 giây, biên 3 phút lỗi liên tục, phục hồi ngắt chuỗi và cảnh báo sao lưu/WAL/dung lượng riêng. OPS-03
- [x] 6.12 OperationalStatusReader adapter + GET ops/status allowlist/permission/stale/unknown API tests. OPS-03 SEC-03
- [x] 6.13 OperationalHealthPanel/email template + RTL status/asOf/permission và kiểm không patient/credential/key. OPS-03 SEC-03

- [x] 6.14 External restore marker/ledger startedAt và bootstrap epoch/review/PAUSED/session-revoke orchestration, failure/restart tests. OPS-05
- [x] 6.15 RecoveryReview Use Cases/public ports và unit tests physical/history evidence, role và safe release gate. OPS-05
- [x] 6.16 Recovery fields/idempotency epoch scope/late FK trong26 bảng và PG tests stale intent/no pre-restore replay. OPS-05
- [x] 6.17 Restricted recovery endpoints/readiness routing và API tests block new intake/allocate/start, allow safe closeout/cleanup/reconcile. OPS-05
- [x] 6.18 RecoveryReviewPage/history warning và RTL role/source/unresolved patient/no fake READY, phối hợp EXE epoch cache. OPS-05
- [x] 6.19 Diễn tập PITR tách biệt hằng quý và sau thay đổi lớn về schema hoặc backup. Kiểm trạng thái OPEN cũ, revision lùi, thiếu lịch sử và đo RTO gồm chờ khóa sau khi bắt đầu, đối chiếu đến lúc an toàn. OPS-02 OPS-05
- [x] 6.20 Kiểm nhắc sau 15 phút, chuyển cấp sau 30 phút, xác nhận nhận việc khi chưa khắc phục và bảo trì có hạn bằng đồng hồ giả và hộp thư thử. Kiểm cả cảnh báo sao lưu trong bảo trì. OPS-03 OPS-06
- [x] 6.21 Ghi quy trình chỉ Owner giữ khóa giải mã tách khỏi máy. Kiểm trường hợp Owner chưa cung cấp được khóa, quyền của người nhận cảnh báo và bằng chứng diễn tập không lộ khóa. OPS-02 OPS-04 OPS-05
- [x] 6.22 Đóng gói Electron, React, Node.js, Express, PostgreSQL 18 và extension đã khóa phiên bản theo danh sách cho phép. Kiểm font, giấy phép và không chứa dữ liệu thật. OPS-07
- [x] 6.23 Triển khai vòng đời ứng dụng và khóa một phiên, kiểm mở hai lần, PostgreSQL 18 chạy dạng Windows Service riêng trên loopback, kiểm định danh và không tác động cụm đã có, khởi động lại và thoát khi còn giao dịch. OPS-07
- [x] 6.24 Làm bộ cài chọn thư mục, kiểm định danh và chặn trùng đường dẫn, ổ mất, sai quyền, thiếu chỗ. OPS-07 OPS-08
- [x] 6.25 Kiểm trước nâng cấp, sao lưu đã xác minh và đối chiếu lại trước migration. Thử ngắt giữa chừng, phục hồi phiên bản tương thích. OPS-08 OPS-05
- [x] 6.26 Kiểm gỡ và cài lại không mất dữ liệu, lịch sử, quyền và bản sao. OPS-08
- [ ] 6.27 Thử bộ cài thực trên Windows 11 x64 sạch không Internet, kiểm luồng quầy và Excel, ghi SHA-256 và bằng chứng. Bắt buộc có smoke riêng từ thư mục ngoài repo theo OPS-07-S10. OPS-01 OPS-07 OPS-08

- [ ] 6.28 Đăng ký lịch 00:00 bằng Windows Task Scheduler. Kiểm khi không đăng nhập, đóng Electron, khởi động lại, PostgreSQL chưa sẵn sàng và chạy bù không trùng. OPS-09
- [x] 6.29 Kiểm hai thế hệ trên đĩa, tệp dở, ổ đầy, mã hóa và phục hồi thử. Kiểm không tự xóa bản đã tạo. OPS-04 OPS-09
- [ ] 6.30 Kiểm API một đích Cloudinary bằng môi trường thử được phép, checksum, mất phản hồi, thử lại, mốc WAL và phục hồi độc lập. OPS-02 OPS-09
- [x] 6.31 Kiểm nền tảng trước cài, tự mở tới đăng nhập, cập nhật thủ công ngoài giờ khi ứng dụng còn dưới khay. OPS-07 OPS-08 [Bằng chứng](../../../Docs/process/evidence/oc06-acceptance-2026-12-18.md#nâng-cấp-trên-pc-thử-ngày-19122026).
- [ ] 6.32 Kiểm quyền Cloudinary của phòng khám, công cụ chuyển máy, Owner trực tiếp mở khóa, RTO gồm chờ khóa, một máy hoạt động. OPS-05 OPS-09 SEC-06

[Quyết định ngày 19/12/2026](../../../Docs/process/records.md#oc06-defer-live-cloudinary-20261219) hoãn kiểm kết nối, quyền và phục hồi từ Cloudinary thật trong 6.30 và 6.32. Phần phục hồi từ ổ đĩa và các ca Windows vẫn được kiểm riêng.

- [x] 6.33 Kiểm Điều phối viên xem trước và xác nhận INT-10 khi đủ căn cứ, phân biệt Excel chuyển lịch sử và phiếu nhập bù, đối chiếu tổng và Excel không trùng. SEC-02 OPS-01 RPT-02
- [x] 6.34 Tích hợp FND-12/13 với bản cài, kiểm 30 giây, trường hợp 503 khi phục hồi, chứng thư và một backend. OPS-05 OPS-07
- [x] 6.35 Kiểm đúng cụm nhưng sai dataset_id, mất cấu hình, nâng cấp bị ngắt, chuyển máy, backup lỡ lịch và không ghi nhầm. OPS-05 OPS-07 OPS-08 OPS-09
- [x] 6.36 Kiểm dấu dừng bất thường qua hai lần mở, phân biệt thoát sạch và restore, chặn Auto trước khi xét tác vụ nền. OPS-05 OPS-07
- [x] 6.37 Kiểm căn cứ đã ngừng qua cùng bộ ghi lịch sử, tách vai trò và không dùng lại xác nhận khi dữ liệu đổi. OPS-01
- [x] 6.38 Kiểm lại bằng chứng từng buổi nhiều người trước ghi nhóm lịch sử qua mọi đường nhập. OPS-01
- [x] 6.39 Đọc ngưỡng GB có phiên bản, đo đúng ổ khi Task Scheduler chạy, lưu lỗi và cảnh báo tại máy. Thử thiếu chỗ khi còn trên ngưỡng và mất ổ. OPS-04 OPS-09 OPS-10

## 7. Verification

- [ ] 7.1 Run NFR-03/05/06/07/10..17 profiles theo verification contract, ghi counts/memory/time/revision; không gửi email thật ngoài quyền được cấp. SEC-01 SEC-04 SEC-05 RPT-01 RPT-02 OPS-02 OPS-03 OPS-04
- [x] 7.2 Self-review security/PII/Excel/history/recovery/monitoring, update records; auth slice done không đóng whole OC-06. SEC-01 SEC-02 SEC-03 SEC-04 SEC-05 RPT-01 RPT-02 OPS-01 OPS-02 OPS-03 OPS-04
- [x] 7.3 Thử sửa trong lúc xuất, hủy, ghi trễ, ngày rỗng, đổi người, khởi động lại, phục hồi và đối chiếu tài khoản trước khi cấp lại quyền. SEC-02 SEC-07 RPT-03 RPT-04 OPS-05 OPS-10

[Xác minh tiếp ngày 19/12/2026](../../../Docs/process/records.md#oc06-boot-nfr-followup-20261219) ghi sao lưu chạy bù trước khi Electron mở, tự mở đến đăng nhập và số đo API/Excel cục bộ. [Lần nâng cấp đã xác minh](../../../Docs/process/records.md#oc06-platform-upgrade-verified-20261219) hoàn tất 6.31. Bằng chứng hiện tại vẫn thiếu ca trước đăng nhập Windows cho 6.28 và hồ sơ đo đầy đủ cho 7.1.

[Đợt kiểm lại và bàn giao](../../../Docs/process/evidence/oc06-desk-handover-2026-12-19.md) ghi kết quả bộ kiểm OC-01 đến OC-06, phép đo và các giới hạn nghiệm thu còn lại.

[Kiểm hồi quy bộ cài](../../../Docs/process/evidence/oc06-release-remediation-2026-12-20.md) bao phủ payload ngoài repo, ACL của tệp riêng, khay và mẫu Excel. 6.27 vẫn chờ Windows sạch không Internet. Các mục 6.28, 6.30, 6.32 và 7.1 giữ mở theo giới hạn đã ghi.

## Bổ sung sau review tại quầy

- [x] R3.1 SEC-02 · IAM 020 ba vai trò, thu hồi phiên và chuyển đổi tài khoản cũ an toàn.

[Bằng chứng R3.1 ngày 18/12/2026](../../../Docs/process/evidence/desk-three-roles-2026-12-18.md) · Kiểm thử cục bộ bằng dữ liệu giả. Chưa nghiệm thu tại phòng khám.
