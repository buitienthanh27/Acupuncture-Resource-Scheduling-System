# OC-05 · Thực hiện tại quầy · 18/12/2026

[Stitch](https://stitch.google.com/projects/5813312897090601705) · Bản xuất stitch_clinicflow_desktop_connection_states (5).zip · SHA-256 3CD36197F29AA5ECDC2BA1A0809E4518296D5AB9EB1AE72480967707C04AAFF3. Đối chiếu [prompt](11-oc05-prompts.txt) với canvas và nội dung HTML của 43 khung mới. 132 mục cũ giống bản (4). Bản xuất không có ảnh riêng. Chỉ tham khảo bố cục, không chạy script hay chép dữ liệu mẫu. Đánh giá thiết kế tách khỏi kiểm thử ứng dụng.

| Khung đã đọc | Nhận định và cách áp dụng tại quầy |
|---|---|
| 50 A–D, A nhỏ | Giữ sơ đồ theo khu và danh sách. Mẫu đếm 5 lượt nhưng chỉ thấy 4 dòng. Lấy số từ cùng tập lượt, cuộn độc lập, số trạm theo cấu hình. Tách giường cần xử lý và nhân viên chờ bàn giao. Giữ đủ ba vai trò quầy. |
| 51 A–D, A và C nhỏ | Mã bệnh nhân, giường, người làm đi cùng lệnh. Phân biệt chưa rõ, đã xác minh chưa dùng và đã tiếp xúc. Ghi tiếp xúc sớm hoặc cùng lần bắt đầu. Đổi người tự động chỉ khi đủ điều kiện trước tiếp xúc. |
| 52 A–D, A nhỏ | Hiện kế hoạch và giờ thật trên cùng tiến trình. Đếm theo giờ bắt đầu, quá giờ chỉ nhắc. Xác nhận đã thấy riêng từng việc, tách kết thúc bước và kết thúc buổi. |
| 53 A–D, A nhỏ | Giữ khoảng thiếu giám sát, đổi máy và người theo từng đoạn. Tách xác nhận chuyên môn và thao tác chạy lại. Không tự gán người đang bận. |
| 54 A–D, A và C nhỏ | Mẫu B chuyển từ G04 bận sang xác nhận G05. Yêu cầu chọn và duyệt lại đích. Theo dõi dọn giường cũ độc lập. Bổ sung chỉ định chỉ cho phần chưa chạy, kiểm hạn mức theo phiên bản. |
| 55 A–D, A nhỏ | Không chọn sẵn tính buổi hay bảo lưu. Có thể ghi rời giường và bắt đầu dọn cùng lúc hoặc riêng. Đo từ lúc thực dọn, bỏ thời gian ngưng, xác nhận sạch mới chốt buổi. |
| 56 A–D, A nhỏ | Xác nhận vượt một lượt giữ nguyên tổng đã duyệt. Đính chính đối chiếu trước và sau, yêu cầu căn cứ. Hiện các ngày cần xuất lại, xuất tệp thuộc OC-06. Dữ liệu đổi thì ngăn ghi. |
| 57 A–D, A và B nhỏ | Nhắc ngoài cửa sổ không lộ danh tính. Phân biệt thu nhỏ, thoát, lỗi khởi động và phục hồi dữ liệu. Mẫu C yêu cầu mật khẩu khi mở lại, chỉ áp dụng khi phiên không còn hợp lệ. |

Dùng chung bảng điều phối 08B, ngăn bên, modal xác nhận với nút hủy nhận focus trước. Không tạo thêm 43 tuyến. Ở 1024×768 ưu tiên thao tác sát nội dung, chân ngăn luôn tới được bằng bàn phím. Màu đi cùng chữ. Bằng chứng thực thi được ghi riêng trong [nhật ký](../../process/records.md#oc05-ui-20261218).
