# Auth, truthful reporting, Excel ngày và PITR (OC-06)

[Quyết định ba vai trò tại quầy](../../../Docs/process/records.md#desk-roles-20261218) · Chỉ Chủ phòng khám (OWNER), Quản trị viên (ADMIN) và Điều phối viên (TEAM_LEAD) đăng nhập. Cả ba xử lý trọn lượt tại quầy, gồm ghi nhận theo chỉ định thực tế, theo dõi liệu trình và xử lý ngoại lệ. Chỉ OWNER và ADMIN quản lý cấu hình, danh mục, năng lực và tài khoản. Quyền khôi phục Owner và giữ khóa phục hồi dành riêng cho OWNER. Ghi riêng người thao tác, người thực hiện và căn cứ chuyên môn.

18/12/2026 · Đã có phần IAM 020. Các phần báo cáo, đóng gói và phục hồi vẫn theo kế hoạch. Xem [specs](specs/), [thiết kế](design.md), [ADR](adr-index.md) và [tiến độ](tasks.md).

[Checkpoint 02/12/2026](../../../Docs/process/records.md#doc-checkpoint-20261202) ghi mốc chốt tài liệu. [Duyệt kiến trúc ngày 17/12](../../../Docs/process/records.md#arch-approval-oc01-20261217) và [quyết định B](../../../Docs/process/records.md#backend-layer-first-20261217) là căn cứ hiện hành. Quyền thực hiện theo từng gói.

## Why

Auth, truthful reporting, Excel ngày và PITR (OC-06) cần nhất quán với [baseline hiện hành](../../../Docs/requirements/mvp-scope-baseline-v1.md), [verification contracts](../../../Docs/requirements/verification-contracts.md) và [records](../../../Docs/process/records.md). Tài liệu đầy đủ không tự chứng minh Ready/Done/runtime.

## What Changes

- [Review 17/12/2026](../../../Docs/process/records.md#arch-review-q103-q108-20261217). 103A–108B. Tách quyền theo thao tác, bổ sung danh sách vượt tổng mỗi liệu trình một dòng, nhắc xuất lại theo ngày và ngưỡng trống ổ sao lưu theo GB. Giữ cấu trúc Excel thực hiện ngày.

- [Rà soát 17/12/2026](../../../Docs/process/records.md#arch-review-q90-q96-20261217). 95A. Owner, Admin hoặc Leader được đính chính người hoặc giờ có căn cứ sau chốt. Bảo toàn bản gốc, dùng dữ liệu đã đính chính trong báo cáo và lịch sử. Áp dụng quyền riêng cho xác nhận chuyên môn.

- 85A, 86A, 87B, 88A+B và 89A. Bảo vệ lệnh chờ của Leader, lịch chuyển máy và đối chiếu người chính, phân biệt phương án dự kiến với phục vụ thực tế.

- 75A, 78A–82A. Tách quyền chuyên môn, đối chiếu tại chỗ với hồ sơ cũ và tính thời gian chờ riêng từng ca.

- 67A–72A, 74A. Kiểm quyền tiếp tục Auto, duyệt kỹ năng, phiên bản và chỉ định trước khi ghi. Truy vết bản dùng thực tế và bảo vệ ghi lịch sử.

- Phát hành [bộ cài Windows 11 x64 một máy](../../../Docs/architecture/05-windows-standalone.md) dùng ngoại tuyến. Kiểm định danh dữ liệu, nâng cấp, gỡ và phục hồi theo OPS-01/07/08. Không mở dịch vụ cho điện thoại hoặc máy khác.
- Tự mở màn hình đăng nhập sau khi vào Windows. Tách người dùng tại quầy, khởi tạo và khôi phục Owner bằng quy trình riêng. Admin không thể cấp lại mật khẩu Owner.
- Tích hợp FND-12/13 với bộ cài. Kiểm đúng cụm, phiên bản và định danh kép, thử lại hữu hạn, bàn giao Owner trong phiên được phép một lần. Truyền dấu dừng bất thường cho bộ điều phối theo 66B, tách khỏi phục hồi OPS-05.
- Phòng khám sở hữu và trả phí Cloudinary. Kỹ thuật cập nhật thủ công ngoài giờ và dùng công cụ riêng để phục hồi máy thay thế, Owner trực tiếp mở khóa.

- Kiểm quyền duyệt trần và chuyển giường, giữ mốc chờ gốc, không nhân đôi năng suất hay dữ liệu Excel do dọn hoặc đổi trạm.

- INT-10 là tùy chọn. Điều phối viên chuẩn bị và xem lỗi Excel lịch sử. Owner, Admin và Leader được xác nhận nhóm hợp lệ, giữ đúng quyền chuyên môn và tách dữ liệu nhập lại khi báo cáo.
- Auth/RBAC/audit migration020 là lát cắt sớm sau catalog010, không chờ xong toàn bộ OC-05.
- Permission matrix và stream revocation đang mở, clinical approve không suy từ Admin/Owner; immutable runtime audit grants.
- BKPI-01..11 có formula/source/denominator/history, tách actual/backfill/simulation.
- Daily .xlsx grain execution+actual employee, tối thiểu names theo export permission riêng, no formula text injection.
- Physical base+continuous off-host WAL/PITR cho RPO15m; logical pg_dump riêng; clinical backfill thuộc clinical-operations.

## Capabilities

### New Capabilities

- security-rbac-reporting-and-ops: server session/RBAC/audit, scoped reports/XLSX, packaging/backup/PITR.

### Modified Capabilities

Giữ nguyên năm đặc tả quy trình đã đồng bộ. Quy tắc về bố cục và kiểm phụ thuộc dùng chung được quản lý ở [FND-11](../establish-clinicflow-local-foundation/specs/local-runtime-foundation/spec.md).

## Impact

Owner: identity-audit-reporting; giữ 3 chủ sở hữu nghiệp vụ trong [5 tầng tập trung](../../../Docs/architecture/03-backend-lld.md#1-cấu-trúc-và-dependency), 26 bảng vật lý cuối cùng. OC-01 + catalog010 trước identity020. Report/Excel/ops slice sau clinical030/031/040 và execution facts OC-05; không đánh cả change Done khi auth slice hoàn thành.

[HLD](../../../Docs/architecture/01-system-hld.md), [DB manifest](../../../Docs/architecture/02-database-lld.md#4-manifest-migration-va-thu-tu-phu-thuoc), [Backend](../../../Docs/architecture/03-backend-lld.md), [Frontend](../../../Docs/architecture/04-frontend-lld.md) là nguồn chi tiết; không mở microservices hoặc deployment. Lần chuyển tầng chỉ thay cách tổ chức và kiểm chứng mã hiện có.

## Bổ sung phạm vi ngày03/12/2026

SEC-05 TTL24h theo12A; limited session không vượt temp expiry. Câu19A chốt base/off-host WAL/PITR,16A chốt public read-only snapshot. OPS-05/20A/27A: external restore marker/ledger, đối chiếu physical/history, revoke restored sessions, blueprint epoch/idempotency scope, normal readiness gate. RTO30m bao gồm reconcile tới safe operation; unresolved patient history vẫn chặn mới. Nhà cung cấp, địa chỉ liên hệ và ngưỡng tốc độ vẫn còn mở. Chưa có bằng chứng thực thi. Nguồn: [quyết định12–27](../../../Docs/process/records.md#arch-review-q12-q27-20261203) và [SHIFT-CAPACITY-001](../../../Docs/requirements/shift-intake-and-capacity-forecast.md). Đối chiếu [tiến độ từng đầu việc](tasks.md). Việc đồng bộ tài liệu không tự mở quyền triển khai, commit, push hoặc phát hành.

## Cảnh báo và diễn tập phục hồi ngày 16/12/2026

Theo [câu 28–33](../../../Docs/process/records.md#arch-review-q28-q33-20261216), Admin vận hành nhận cảnh báo ban đầu. Kiểm tra mỗi 30 giây khi ứng dụng dự kiến hoạt động, cảnh báo sau 3 phút lỗi liên tục và xử lý nhắc sau 15 phút, chuyển cấp sau 30 phút khi chưa ai nhận việc. Cảnh báo chính tại máy, email tùy chọn khi có mạng. OPS-06 xử lý bảo trì. Chỉ Owner giữ khóa giải mã tách khỏi máy. Diễn tập phục hồi hằng quý và sau thay đổi lớn về cấu trúc dữ liệu hoặc sao lưu theo [tiêu chí kiểm chứng](../../../Docs/requirements/verification-contracts.md#52-cảnh-báo-và-diễn-tập-phục-hồi). Theo 34C, đo riêng thời gian tìm bệnh nhân, gợi ý xếp lịch và dự báo trên máy đích trước khi chốt ngưỡng p95.

Theo [ADR-0013](adr/0013-local-backups-s3-and-alerts.md), PostgreSQL 18 chạy dưới dạng Windows Service riêng cho ClinicFlow. Windows Task Scheduler gọi công cụ sao lưu OPS-09 lúc 00:00 giờ Việt Nam, lưu ít nhất hai phiên bản hợp lệ trên đĩa và gửi bản mã lên một đích Cloudinary qua API. Giữ toàn bộ lịch sử và WAL. Khi mất mạng ghi trạng thái chờ và gửi lại, máy tắt thì chạy bù. Kiểm riêng mốc phục hồi trên máy và trên Cloudinary.
