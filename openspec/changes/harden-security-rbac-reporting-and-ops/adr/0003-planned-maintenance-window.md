# ADR-0003: Cho phép cửa sổ bảo trì ngắn ngoài giờ

## Status

Accepted

Ngày ghi 02/12/2026, Asia/Bangkok. Chủ dự án chọn “2. A”: cho phép bảo trì/cập nhật khoảng 5–10 phút ngoài giờ, có kế hoạch và thông báo. Nguồn tại [ARCH-REVIEW-Q02-Q08-20261202](../../../../Docs/process/records.md#arch-review-q02-q08-20261202).

## Context and Problem Statement

MVP dùng Cloud VPS/Docker Compose. Cần biết có bắt buộc nâng cấp không gián đoạn hay có thể dành cửa sổ bảo trì trước khi chốt phương án triển khai và migration.

## Considered Options

- A: Cho phép dừng dịch vụ ngắn theo lịch ngoài giờ vận hành.
- B: Yêu cầu dịch vụ không gián đoạn kể cả khi nâng cấp.

## Decision Outcome

Chọn A. Chấp nhận cửa sổ bảo trì dự kiến 5–10 phút ngoài giờ, có kế hoạch/thông báo. Đây là mức chấp nhận cho bảo trì có kế hoạch, khác thời gian khôi phục sau sự cố.

Thiết kế runbook cần chuẩn bị trạng thái vận hành, dữ liệu và rollback trước khi dừng dịch vụ; mở lại sau kiểm tra health/data và lấy snapshot mới. “Ngoài giờ” theo tình trạng vận hành thực tế, không dùng giờ ca tham chiếu để tự đóng các buổi đang chạy. Các bước drain/migration/rollback chi tiết còn phải được review và kiểm chứng.

### Consequences

- Good: Không cần thiết kế nâng cấp không gián đoạn chỉ để đáp ứng các lần cập nhật có lịch của MVP.
- Bad: Người dùng không thao tác được trên phần mềm trong cửa sổ đã thông báo.
- Follow-up: Runbook và diễn tập bảo trì, migration/rollback/graceful shutdown; thời gian 5–10 phút là mục tiêu chấp nhận, chưa có kết quả đo.

Quyết định không cấp quyền deploy và không tự chốt HA, cơ chế backup hoặc toàn bộ G3/G4.
