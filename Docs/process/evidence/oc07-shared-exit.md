# OC-07 · Xác nhận công đoạn và đăng xuất

Phạm vi 4.22, POS-14-S1 và LAN-03-S4. Kỹ thuật viên mở công việc đang làm và bấm **Đăng xuất** trên thanh đầu trang. Chọn **Chỉ đăng xuất** để giữ công việc đang chạy hoặc đối chiếu công đoạn rồi chọn **Xác nhận và đăng xuất**. [Bản cập nhật chung cho sáu vị trí](oc07-workstation-menu.md). Nếu có nhiều công đoạn đang đủ điều kiện hoàn tất, phải chọn công đoạn đã làm xong. Xác nhận sớm dùng cùng yêu cầu về lý do với luồng hoàn tất hiện tại.

## Khi mất phản hồi

- Trình duyệt gỡ màn nghiệp vụ và xóa nháp trong phiên. Tải lại hoặc mở tab mới của máy đó đưa người dùng về đăng nhập. Trình duyệt chỉ lưu mã yêu cầu ngẫu nhiên và thời hạn đối chiếu, không lưu thông tin người bệnh, nội dung lệnh hoặc thông tin xác thực.
- Sau khi đăng nhập lại bằng tài khoản ban đầu, người dùng thấy yêu cầu đã ghi, chưa ghi hoặc công đoạn đã thay đổi. Yêu cầu chưa ghi chỉ được gửi lại khi người dùng xác nhận. Máy chủ dùng lại mã và nội dung đã chuẩn bị, kiểm quyền và phiên bản trước ghi. Nếu công đoạn thay đổi, đối chiếu lại công việc hiện tại.
- Migration 079 thêm bản chuẩn bị có hạn 24 giờ. Sau khi máy chủ chuẩn bị, phiên cũ không đọc được màn nghiệp vụ, nhận SSE hoặc làm mới token. Khi ghi thành công, PostgreSQL lưu công đoạn, nhật ký và biên nhận, xóa nội dung bản chuẩn bị và thu hồi đúng phiên trong cùng giao dịch.

## Automation

Chạy `node --env-file=.env scripts/oc07-clinical-smoke.mjs --shared-exit --headed`. Chrome mở trên Windows. Bài thử dùng cổng tạm và schema PostgreSQL 18 riêng với dữ liệu giả.

| Kịch bản | Kết quả |
| --- | --- |
| Đăng xuất riêng trong lúc đang thực hiện | Công đoạn, giường và phiên bản giữ nguyên |
| Cắt yêu cầu xác nhận trước khi đến máy chủ | Màn cũ ẩn ngay. Tab cùng máy về đăng nhập. Phiên chuẩn bị bị chặn đọc và refresh. Người sau không có kết quả hoặc quyền gửi lại. Người ban đầu đăng nhập và thấy chưa ghi |
| Ép lỗi thu hồi phiên sau thay đổi công đoạn | Phản hồi 503 dự kiến. Công đoạn và bản chuẩn bị giữ nguyên. PostgreSQL không lưu nhật ký nghiệp vụ hay biên nhận |
| Cắt phản hồi sau commit khi gửi lại đúng mã | Chỉ một lần xác nhận. Phiên ở máy khác tiếp tục hoạt động. Người sau bị chặn đọc và gửi lại. Người ban đầu thấy đã ghi khi mở lại tab và không còn nút gửi lại |

Kiểm thêm màn xác nhận ở 1440, 1024, 390 và 320 px. Mô phỏng hai điểm mất kết nối qua Playwright. Lỗi PostgreSQL được tạo trong schema thử. Chưa thử đường truyền của phòng khám hoặc triển khai lên máy chủ ngoài.

## Hồi quy

- 437 ca unit, HTTP và frontend, cùng 165 ca PostgreSQL đạt. Kiểm kiểu, lint và kiểm tra kiến trúc năm tầng đạt. Unit đối chiếu kiểm tài khoản sau không có thao tác tiếp tục, người ban đầu gửi lại cùng mã sau xác nhận và bản đã ghi chỉ có nút đóng thông báo.
- Chạy lại đủ bốn bài Clinical, bộ sáu vị trí, POS-13-S5, POS-14-S3, POS-15-S4 và POS-16. Các bài đều trả mã thoát 0.
- Mục kế tiếp 7.33 kiểm xuyên suốt ghi thay trên Bảng điều phối theo POS-14-S2. Phạm vi gồm đúng người thực hiện, lý do và giờ thực tế, tách khỏi xác nhận của KTV.
