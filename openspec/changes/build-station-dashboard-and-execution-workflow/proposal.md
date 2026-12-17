# Dashboard, duty UX, actual execution và SSE (OC-05)

Bản sửa planning 17/12/2026 theo review RV-01..13 và yêu cầu bổ sung; chờ chủ dự án review. Chưa triển khai; xem [specs](specs/), [design](design.md), [ADR index](adr-index.md) và [tasks](tasks.md).

Checkpoint 02/12/2026: phạm vi yêu cầu được chốt cho mốc tài liệu; kiến trúc/ADR kỹ thuật và apply bước 3–4 chờ chủ dự án review theo nền E:/travel-agent và stack ClinicFlow. Xem [DOC-CHECKPOINT-20261202](../../../Docs/process/records.md#doc-checkpoint-20261202).

## Why

Dashboard, duty UX, actual execution và SSE (OC-05) cần nhất quán với [baseline hiện hành](../../../Docs/requirements/mvp-scope-baseline-v1.md), [verification contracts](../../../Docs/requirements/verification-contracts.md) và [records](../../../Docs/process/records.md). Tài liệu đầy đủ không tự chứng minh Ready/Done/runtime.

## What Changes

- [Review 17/12/2026](../../../Docs/process/records.md#arch-review-q103-q108-20261217). 103A–105A. Phân biệt xác nhận vượt, kết thúc liệu trình và đổi ưu tiên trong ca theo quyền. Đính chính sau chốt làm phát sinh các ngày cần xuất lại theo 107A.

- [Rà soát 17/12/2026](../../../Docs/process/records.md#arch-review-q90-q96-20261217). 90A–96A. Ghi nhận muộn, ngừng và tiếp tục máy, bàn giao giữa bước, vệ sinh thực tế và ngoại lệ, đính chính có căn cứ sau chốt và nhắc việc theo nhóm. Hiện cảnh báo vượt tổng liệu trình.

- 83A–86A, 88A+B và 89A. Theo dõi gán đồng thời, người thay trước tiếp xúc, mốc xét lại, người chuyển máy và giới hạn của dự báo tại quầy.

- 75A–76A và 80A–82A. Ghi giờ tiếp xúc sớm hoặc cùng lúc bắt đầu. Không trả giường khi chưa xác minh. Kiểm hiệu lực chỉ định ở thời điểm bắt đầu và sửa.

- 67A, 69A, 71A–72A. Phân biệt quyền xác nhận tiếp tục Auto với quyền chuyên môn, giữ phần chưa bắt đầu khi chỉ định mất hiệu lực.

- Thêm cảnh báo chờ, xác nhận tạm vắng, hiển thị người dọn và xử lý chuyển trạm do sự cố có phê duyệt.

- Dashboard trung tâm 3 nhóm đầy đủ chức năng theo permission; EmployeeDutyStrip và recommendation availability-first.
- Step actual holds/performer khác actor, interrupted outcomes qua cleanup, course exactly-once.
- Swap/handoff/amend giữ actual segments; method21/7 và clinical authority không bị bypass.
- Invalidation SSE có durable revision, subscribe-buffer-snapshot, heartbeat/restart recovery và auth rescope.
- Chỉ dùng màn hình trung tâm trên máy Windows. Người có quyền xác nhận thay, ghi riêng người đã phục vụ và tài khoản thực hiện lệnh.
- Nút X thu nhỏ vào khay khi còn điều trị, giữ nhắc việc và phiên trong giới hạn hiện hành. Thoát hẳn cần xác nhận. Cập nhật kết quả Auto khi mở lại.
- 66B. Phân biệt thu nhỏ với lần mở lại sau sự cố. Báo Auto đang chờ xác nhận và đồng bộ công việc đã ghi.

## Capabilities

### New Capabilities

- station-dashboard-and-execution: vận hành tại quầy, ngoại lệ, vệ sinh và cập nhật lại theo phiên bản.

### Modified Capabilities

Không sửa các capability quy trình đã synced. Bản sửa này chỉnh planning của change chưa apply, không đồng nghĩa sửa code đang chạy.

## Impact

Owner: clinical-operations; giữ 3 module/5 tầng, 26 bảng vật lý cuối cùng. OC-01..04 + SEC slice OC-06. Không có migration bảng mới; thêm flag/index phù hợp schema final theo manifest, không tạo duplicate ownership.

[HLD](../../../Docs/architecture/01-system-hld.md), [DB manifest](../../../Docs/architecture/02-database-lld.md#4-manifest-migration-va-thu-tu-phu-thuoc), [Backend](../../../Docs/architecture/03-backend-lld.md), [Frontend](../../../Docs/architecture/04-frontend-lld.md) là nguồn chi tiết; không mở microservices hoặc deployment. User cho sửa tài liệu và review lại; không commit/push/apply/archive.

## Bổ sung phạm vi ngày03/12/2026

EXE-01 tích hợp giờ nhận/gia hạn và forecast4 số kèm profile/exam ratio/asOf/stale/unknown;0 advisory không tựPAUSED. Câu18A chốt SSE minimal invalidation + snapshot. Blueprint OPS-05 thêm epoch+revision cho snapshot/SSE, đổi epoch làm bỏ cache/pending intent và reauth/refetch; không so revision giữa epochs hoặc replay lệnh cũ. Existing actual closeout/cleanup an toàn sau shiftEnd. Nguồn: [quyết định12–27](../../../Docs/process/records.md#arch-review-q12-q27-20261203) và [SHIFT-CAPACITY-001](../../../Docs/requirements/shift-intake-and-capacity-forecast.md). Đồng bộ vào spec/design/tasks hiện hành; mọi task implementation vẫn unchecked, không tự mở quyền code/commit/push/deploy.
