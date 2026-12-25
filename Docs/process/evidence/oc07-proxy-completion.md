# OC-07 · Điều phối ghi thay hoàn tất công đoạn

Mục 7.33, POS-14-S2. Vào **Bảng điều phối**, mở giường đang điều trị và chọn **Ghi thay** ở đúng công đoạn. Người thực hiện hiện từ phân công và không sửa trong biểu mẫu. Chọn căn cứ nhân viên báo trực tiếp hoặc Điều phối đã xác minh, nhập giờ hoàn tất theo giờ Việt Nam cùng lý do, rồi xác nhận. Nếu công đoạn cuối đã xong, giường vẫn qua quy trình trả và vệ sinh.

## Chrome và PostgreSQL

Chạy `node --env-file=.env scripts/oc07-clinical-smoke.mjs --proxy-completion --headed`. Thêm `--observed` để thử căn cứ Điều phối trực tiếp xác minh. Automation mở Chromium trên Windows, dùng cổng tạm và schema PostgreSQL riêng với dữ liệu giả.

| Kịch bản | Kết quả |
| --- | --- |
| Điều phối thiếu quyền ghi thay | Không thấy nút. API trả 403 |
| Người, bước, căn cứ hoặc giờ không khớp và lý do trống | API từ chối, trạng thái và giường giữ nguyên. Biểu mẫu báo lỗi giờ tại trường |
| Nhân viên đã báo hoặc Điều phối đã đối chiếu | Dùng một hộp thoại xác nhận. Lưu đúng lượt, bước, KTV, tài khoản Điều phối, nguồn, lý do, giờ thực tế và giờ nhập |
| Gửi lại hoặc KTV xác nhận từ bản cũ | Cùng khóa trả cùng biên nhận. Đổi nội dung trên khóa cũ hoặc dùng phiên bản công đoạn đã cũ bị từ chối. Chỉ một nhật ký ghi thay |
| Bàn phím, cảm ứng và cửa sổ nhỏ | Escape đóng hộp xác nhận, trả focus, giữ nội dung đã nhập. Chạm để xác nhận. Kiểm 1440, 1024, 390 và 320 px |

Cả hai căn cứ đã ghi thật trên schema thử. Hai mốc thời gian được đối chiếu trực tiếp trong PostgreSQL. Chưa thử trên máy chủ ngoài hoặc bằng dữ liệu phòng khám.

## Hồi quy

- 437 ca unit, HTTP và frontend, 165 ca PostgreSQL, kiểm kiểu, lint và kiểm kiến trúc năm tầng đều đạt. Bài KPI RPT-01 vượt giới hạn 5 giây ở lượt chạy đồng thời nhiều bộ. Chạy riêng đạt 5/5 bài KPI và chạy lại toàn bộ PostgreSQL đạt 165/165.
- Đạt đủ bốn bài Clinical cũ, bộ sáu vị trí và các bài POS-13-S5, POS-14-S1, LAN-03-S4, POS-14-S3, POS-15-S4 và POS-16.
- Tiếp theo là 7.34, kiểm kết thúc sớm và đính chính hồ sơ trước hoặc sau khi ghi ra viện theo POS-15-S1 và POS-15-S5.
