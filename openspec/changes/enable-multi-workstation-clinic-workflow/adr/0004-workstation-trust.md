# ADR-0004 · Xác minh thiết bị truy cập website

## Status

Proposed

28/12/2026 · [Chủ dự án chọn 1.11A](../../../../Docs/process/oc07-gates-local.md). Chỉ cho thử chứng thư riêng từng trạm. Chưa chấp nhận cấu hình đích cho tới khi kiểm cấp, gia hạn, mất, đổi, thu hồi trạm và SSE trên hai thiết bị, hai mạng.

OC-07 · 20/12/2026 · [Yêu cầu thay đổi](../../../../Docs/process/records.md#cr-oc07-20261220) · [Thiết kế](../design.md)

## Context and Problem Statement

LAN-02 và LAN-03 yêu cầu đúng máy chủ, đúng cơ sở và có thể thu hồi một trạm mà không khóa các máy còn lại. Phần mềm hiện dựa trên origin và vòng đời cục bộ. Hạ tầng cấp chứng thư tại phòng khám còn Unknown.

## Considered Options

- HTTPS xác thực máy chủ, phiên người dùng và duyệt từng trình duyệt, dễ dùng nhưng khó gắn chặt với máy vật lý.
- HTTPS xác thực hai phía với chứng thư riêng từng trạm và danh sách máy được Owner duyệt qua kênh quản trị riêng.

## Decision Outcome

Thử phương án thứ hai theo 1.11A. Chủ phòng khám xác minh và thu hồi từng trạm độc lập. Cần đủ kết quả trên hai máy, hai mạng, gồm mất máy và thay máy, trước khi xét chấp nhận cấu hình đích. Kiểm danh tính máy trước đăng nhập, còn hiệu lực khi đọc, ghi và mở luồng. Đối chiếu dấu vân tay trực tiếp tại bàn giao. Tách quản lý trạm khỏi quyền dùng chung ứng dụng. Thu hồi phải ngăn cả kết nối đang mở. Không dùng mã do JavaScript tự khai làm danh tính máy. Thử truy cập máy chủ ngoài từ hai mạng khác nhau trên cả máy tính và điện thoại được quản lý.

### Consequences

- Lợi ích. Có thể cô lập một máy, bảo toàn quyền cá nhân và chặn đích sai trước khi gửi thông tin đăng nhập.
- Chi phí và giới hạn. Phải quản lý thời hạn, thay máy, xoay chứng thư, phiên đang mở và kiểm khả năng hoạt động khi mất Internet. Nếu chưa chứng minh được khả năng cấp và thu hồi trên từng nền tảng trình duyệt, giữ việc chọn giải pháp ở G3, không bỏ bước xác minh. Kiểm LAN-02-S1–S3, LAN-03-S1 và LAN-05-S3.
