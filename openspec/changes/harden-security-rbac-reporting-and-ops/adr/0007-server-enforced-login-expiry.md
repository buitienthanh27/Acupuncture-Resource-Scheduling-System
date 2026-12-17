# ADR-0007: Phiên đăng nhập tối đa 10 giờ và idle 30 phút

## Status

Accepted

Ngày ghi 02/12/2026, Asia/Bangkok. Chủ dự án chọn “7. A” sau phần giải thích: tối đa 10 giờ và hết hạn sau 30 phút không thao tác. Nguồn tại [ARCH-REVIEW-Q07-Q11-20261202](../../../../Docs/process/records.md#arch-review-q07-q11-20261202).

## Context and Problem Statement

Một tài khoản được dùng nhiều thiết bị. Cần chốt thời hạn đăng nhập và phân biệt nó với buổi điều trị, thời hạn lưu hồ sơ và tín hiệu kết nối nền.

## Considered Options

- A: Absolute 10 giờ, idle 30 phút theo hoạt động người dùng.
- B: Giữ cơ chế expiry nhưng chọn thời lượng khác.

## Decision Outcome

Chọn A, server là nguồn quyết định expiry. Mỗi phiên có absolute deadline cố định từ lúc tạo và idle deadline từ hoạt động hợp lệ gần nhất; dùng deadline đến trước. Không tin timestamp/deadline do client tự gửi.

SSE/đếm giờ/polling/heartbeat nền không tự được coi là người dùng còn thao tác. Thiết kế activity signal cụ thể nằm ở Backend LLD và cần được kiểm chứng; không để heartbeat5m làm idle30m không bao giờ hết. Phiên đã hết hạn không được hồi sinh chỉ nhờ một activity request mới.

Hết phiên yêu cầu đăng nhập lại và đóng dữ liệu/stream ngoài quyền theo Auth hiện hành; không tự kết thúc buổi điều trị, nhả giường/máy hoặc xóa lịch sử.

### Consequences

- Good: Hạn chế phiên bị bỏ quên và giữ giới hạn tuyệt đối ngay cả khi có kết nối nền.
- Bad: Người dùng có thể cần đăng nhập lại trong ngày; UI phải xử lý thông báo/đăng nhập lại rõ ràng.
- Follow-up: Fake-clock/HTTP/SSE tests cho cả hai deadline, hoạt động nền và nhiều thiết bị; runtime Not Run.

Tham khảo nguyên tắc expiry server-side: [OWASP Session Management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html). Mốc 10h/30m là quyết định dự án.
