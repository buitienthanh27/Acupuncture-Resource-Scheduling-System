# Intake, course, diagnosis và guard21/7 ngày (OC-03)

Bản sửa planning 17/12/2026 theo review RV-01..13 và yêu cầu bổ sung; chờ chủ dự án review. Chưa triển khai; xem [specs](specs/), [design](design.md), [ADR index](adr-index.md) và [tasks](tasks.md).

Checkpoint 02/12/2026: phạm vi yêu cầu được chốt cho mốc tài liệu; kiến trúc/ADR kỹ thuật và apply bước 3–4 chờ chủ dự án review theo nền E:/travel-agent và stack ClinicFlow. Xem [DOC-CHECKPOINT-20261202](../../../Docs/process/records.md#doc-checkpoint-20261202).

## Why

Intake, course, diagnosis và guard21/7 ngày (OC-03) cần nhất quán với [baseline hiện hành](../../../Docs/requirements/mvp-scope-baseline-v1.md), [verification contracts](../../../Docs/requirements/verification-contracts.md) và [records](../../../Docs/process/records.md). Tài liệu đầy đủ không tự chứng minh Ready/Done/runtime.

## What Changes

- [Review 17/12/2026](../../../Docs/process/records.md#arch-review-q103-q108-20261217). 103A–104A. Owner/Admin/Leader xác nhận vượt từng lượt. Chỉ EXAMINER hoặc MEDICAL_LEAD được kết thúc đợt, giữ số thực và chặn đóng khi còn công việc chưa xong. Cấp dữ liệu liệu trình qua cổng đọc cho 106A.

- [97A–102A](../../../Docs/process/records.md#arch-review-q97-q102-20261217). Phân biệt tổng buổi được duyệt của từng liệu trình và giới hạn theo từng thủ thuật. Lấy gợi ý từ gói và cho chỉnh riêng. Báo trước mỗi lượt vượt tổng, cho tiếp tục có xác nhận và lý do, lưu cả số vượt. Kiểm điều kiện hiện hành trước phần chưa chạy.

- 87B. Đối chiếu người phụ trách chính của từng buổi trước khi ghi lịch sử nhiều nhân viên. Thiếu căn cứ giữ lỗi nhóm, không tự suy từ thứ tự dòng.

- 75A–82A. Tách lượt theo ca, giới hạn một liệu trình mở, phân biệt chờ xác minh và chờ bổ sung. Xác minh tiếp xúc trước trả giường, kiểm cả chỉ định, rà soát từng lượt sau 42 và đối chiếu lịch sử ngay khi nhập.

- 70A–72A, 74A. Chốt đúng phiên bản gói, mã bệnh và thủ thuật, rà soát theo phạm vi khi ngừng hoặc sửa chỉ định. Kiểm cặp thủ thuật và phiên bản trong cả dữ liệu nhập.

- Giữ thứ tự y lệnh nếu thiếu quyền đảo. Khi khách tạm vắng trước tiếp xúc, giữ cùng lượt và mốc chờ, trả giữ chỗ đã xác minh.

- Patient identity, course pending total_sessions NULL; ACTIVE có số buổi/gói hợp lệ.
- Exam actual holds và queue OPEN/PAUSED; early reservation migration031 trước dispatch.
- Patient diagnosis có clinical confirmation/snapshot; 42 phiên cùng code yêu cầu review, không tự đổi code để né bảo hiểm.
- MethodGuard21 và >=7 ngày sau alternate thực hiện thật, patient lock và distinct execution identity; đổi employee/course/version không reset.
- Course count exactly-once theo counted_in_course qua cleanup, giữ outcome bảo lưu.
- Tùy chọn nhập trực tiếp lịch sử Excel .xlsx của tất cả bệnh nhân, cả liệu trình cũ. Cho phép bắt đầu mới ngay, bổ sung sau, xem trước và chỉ ghi nhóm đã đối chiếu, chống trùng theo INT-10. CSV danh sách liên hệ vẫn ở INT-01.

## Capabilities

### New Capabilities

- course-intake-and-initial-exam: patient/course/intake/exam, diagnosis history và method eligibility.

### Modified Capabilities

Không sửa các capability quy trình đã synced. Bản sửa này chỉnh planning của change chưa apply, không đồng nghĩa sửa code đang chạy.

## Impact

Owner: clinical-operations; giữ 3 module/5 tầng, 26 bảng vật lý cuối cùng. OC-01 + catalog010 + SEC/IAM020; clinical030 rồi exam-reservations031. Kiểm thử tiếp nhận và khám không cần bảng phiên của OC-04. Phần ghi lịch sử hàng loạt INT-10 chỉ chạy sau migration 040 và khi có các bộ ghi lịch sử của OPS-01.

[HLD](../../../Docs/architecture/01-system-hld.md), [DB manifest](../../../Docs/architecture/02-database-lld.md#4-manifest-migration-va-thu-tu-phu-thuoc), [Backend](../../../Docs/architecture/03-backend-lld.md), [Frontend](../../../Docs/architecture/04-frontend-lld.md) là nguồn chi tiết; không mở microservices hoặc deployment. User cho sửa tài liệu và review lại; không commit/push/apply/archive.

## Bổ sung phạm vi ngày03/12/2026

INT-04/07/08 theo041: manual OPEN cho từng dated window, server clock kiểm sau singleton lock, cutoff end−20m, Owner/Admin/Leader gia hạn reason/until<=shiftEnd. Khách đến trước cutoff vẫn cần phương án kịp cả cleanup; không kịp được điều phối LEFT_WAITING/chuyển ca có history, không cộng buổi. Backfill ghi sự thật không bị current cutoff làm mất lịch sử. Nguồn: [quyết định12–27](../../../Docs/process/records.md#arch-review-q12-q27-20261203) và [SHIFT-CAPACITY-001](../../../Docs/requirements/shift-intake-and-capacity-forecast.md). Đồng bộ vào spec/design/tasks hiện hành; mọi task implementation vẫn unchecked, không tự mở quyền code/commit/push/deploy.
