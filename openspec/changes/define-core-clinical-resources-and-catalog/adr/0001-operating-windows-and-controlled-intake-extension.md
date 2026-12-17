# ADR-0001: Ca theo ngày, mở thủ công và gia hạn giờ nhận có kiểm soát

## Status

Accepted

Ngày ghi03/12/2026, Asia/Bangkok; chủ dự án chốt DEC-PRODUCT-041 và câu21/25B/26A tại [records](../../../../Docs/process/records.md#arch-review-q12-q27-20261203). Chi tiết persistence/API là blueprint tiếp tục review.

## Context and Problem Statement

OPEN không giới hạn giờ trong baseline031 cũ không đáp ứng yêu cầu ngừng nhận20 phút trước hết ca. Cần giữ attendance thủ công và xử lý an toàn việc đã bắt đầu, đồng thời không để OPEN hoặc gia hạn ca trước tự mở ca sau.

## Considered Options

- OPEN toàn cục không cutoff: đơn giản nhưng trái yêu cầu mới.
- Đồng hồ tự mở/đóng cả ca và duty: ít thao tác, suy diễn sai nhân viên có mặt và có thể làm dừng việc thật.
- Ca theo ngày được mở thủ công, cutoff và ngoại lệ nhận có hạn: kiểm soát được, cần snapshot/version/audit.

## Decision Outcome

Chọn phương án3. Catalog sở hữu cấu hình calendar và snapshot ca hiện tại trong clinic_operational_state hiện có, không thêm bảng. Mặc định end−20 phút; chỉ Owner/Admin/Leader duyệt gia hạn nhận có lý do/hạn không quá shiftEnd. Manual PAUSED và recovery gate vẫn ưu tiên; sửa calendar cho ca tương lai không âm thầm đổi ca đang mở. Clinical kiểm cutoff dưới khóa khi tiếp nhận và kiểm kịp cả điều trị/đệm/vệ sinh khi xếp mới. Việc đã chạy và attendance không bị clock tự kết thúc.

### Consequences

- Good: Định danh ca ngăn kế thừa OPEN/gia hạn qua ngày; cutoff được kiểm lại sau chờ khóa.
- Bad: Thêm cấu hình, quyền ngoại lệ và xử lý queue không kịp; không đảm bảo mọi người đến trước cutoff đều được phục vụ.
- Follow-up: CAT-08, INT-04/07/08, DSP-12 và fixtures trong [SHIFT-CAPACITY-001](../../../../Docs/requirements/shift-intake-and-capacity-forecast.md); runtime Not Run.
