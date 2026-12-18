# OC-02 · Rà soát bản Stitch 19:15 ngày 17/12/2026

**Cập nhật ngày 18/12/2026.** Áp dụng [ba vai trò tại quầy](../../process/records.md#desk-roles-20261218) cho mọi ảnh và prompt đã nhận. Tên vai trò cũ trong ảnh chỉ phản ánh thời điểm thiết kế. Điều phối viên tiếp nhận và điều phối trong một phiên. Owner/Admin có thêm quyền quản lý. Áp dụng hộp thoại xác nhận chung và đóng lớp trên cùng theo [UI-09/10](../../architecture/07-desktop-ui-review.md).

[Nguồn của chủ dự án](https://stitch.google.com/projects/5813312897090601705) · `stitch_clinicflow_desktop_connection_states (2).zip` · SHA-256 `BBFD472728E65D1205724297F39BF25F2C2F9EEFB36E9F098198BE867A028A79`. Bản xuất gồm hệ thống thiết kế và 55 tệp HTML. Đã đọc cấu trúc, nội dung và kiểu trình bày. Không chạy script hoặc tải tài nguyên bên ngoài của bản mẫu. [Kết nối](02-connection-review.md) và [Giường và máy](03-resources-review.md) có 19 khung trước đó, gồm cả bản thay thế. 36 khung còn lại được đối chiếu dưới đây.

## Điểm nên giữ

Nền ngà ấm, thanh xanh ngọc, chữ Be Vietnam Pro và hàng chọn có dấu hiệu rõ. Bảng phù hợp cho so sánh tải của nhiều nhân viên. Ngăn bên cạnh giữ ngữ cảnh, ngăn phủ ở cửa sổ nhỏ. Biểu đồ độ dài từng bước giúp phát hiện nhập nhầm phút. Tách bản đã duyệt và bản đang sửa, đặt ảnh hưởng cạnh hành động quyết định. Không đưa tài khoản minh họa, đồng bộ giả, menu chưa có chức năng hay số lượng cố định vào sản phẩm.

## Điều chỉnh theo nghiệp vụ và quyền

| Khung | Rà soát và xử lý |
|---|---|
| 12, 13, 12–13 nhỏ, 14A/B | Giữ thứ tự theo mã, bộ lọc, loại hồ sơ, tải thực và đã xếp. Phân biệt trần 0 với chưa duyệt. Tạo hồ sơ mặc định Nghỉ, mã bất biến. Tách người làm khỏi người đăng nhập. |
| 15A/C, 16A, 17A | Không suy từ Đi làm rằng đủ kỹ năng, trống lịch hay ca đã mở. Yêu cầu nghỉ khi còn việc chuyển sang chờ bàn giao, giữ trách nhiệm. Chỉ Phụ trách chuyên môn xét thời hạn kỹ năng và trần riêng. Hiển thị cả khi tải vượt trần mới. |
| 18, 19A/B, 19B nhỏ, 20A | Tổng thời lượng lấy từ các bước, kiểm thiết lập → chạy máy → kết thúc và cho phép bàn giao ở bước kết thúc. Tách lưu nháp khỏi duyệt. Bản cũ bất biến. |
| 21, 22A/C/E | Chọn thủ thuật đã duyệt, giữ đúng trình tự, mặc định cố định. Chỉ cho khai báo cặp được phép. Thời gian tuần tự là tham chiếu, tránh hứa trước số phút tiết kiệm khi chưa kiểm đủ nguồn lực. |
| 23, 24A/D | Giữ mã logic qua các phiên bản. Hiển thị hiệu lực, lịch sử, so sánh tên và ngừng dùng có lý do. Không xoay mã hoặc đặt lại bộ đếm. |
| 25, 26B, 27A | Tách cấu hình chuyên môn có duyệt khỏi tùy chọn vận hành. Đệm đã bao gồm dọn, không cộng lần hai. Ưu tiên phụ chỉ khi lịch tương đương. |
| 28, 29A, 28–29A nhỏ | Mẫu đặt số phút ngừng nhận ở từng ca. Hợp đồng CAT-08 dùng chung một số phút cho các ca tương lai. Đặt rõ phạm vi, tính lại từng mốc, khóa khung đang chạy, không sửa bản chụp hay tự mở ca. |
| 30A–D | Cho gắn lần đầu, tháo riêng và đưa máy vào bảo trì. Kiểm cả giường, máy và quan hệ gắn khi xác nhận. Lưu vị trí cất cùng giao dịch tháo. Không giải phóng việc đang thực hiện. |
| 31A/F/I/J/N | Phân biệt đang tải, chỉ xem, chưa rõ kết quả và xung đột. Giữ nháp để đối chiếu trong cùng phiên, không tự gửi lại. Xóa dữ liệu nghiệp vụ khỏi màn hình khi phiên hết hạn. Đăng nhập mới vẫn thuộc IAM của OC-06. |

Các thao tác cùng nghiệp vụ dùng lại biểu mẫu và trạng thái quyền trong khung tương ứng. Không suy ra màn hình tiếp nhận, điều phối, KTV, bàn giao lâm sàng hoặc quản trị tài khoản từ thiết kế OC-02. Ảnh kiểm tra lấy từ ứng dụng chạy với dữ liệu thử. Không coi HTML xuất từ Stitch là bằng chứng ứng dụng đã chạy.
