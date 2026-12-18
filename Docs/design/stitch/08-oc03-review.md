# OC-03 · Quầy tiếp nhận, khám và chỉ định

**Cập nhật ngày 18/12/2026.** Áp dụng [ba vai trò tại quầy](../../process/records.md#desk-roles-20261218) cho mọi ảnh và prompt đã nhận. Tên vai trò cũ trong ảnh chỉ phản ánh thời điểm thiết kế. Điều phối viên tiếp nhận và điều phối trong một phiên. Owner/Admin có thêm quyền quản lý. Áp dụng hộp thoại xác nhận chung và đóng lớp trên cùng theo [UI-09/10](../../architecture/07-desktop-ui-review.md).

Ngày 17/12/2026 · [Dự án Stitch](https://stitch.google.com/projects/5813312897090601705) · [Yêu cầu thiết kế](07-intake-prompts.txt) · [Đặc tả INT-01 đến INT-16](../../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md)

## Nguồn và phạm vi

Chủ dự án gửi `stitch_clinicflow_desktop_connection_states (3).zip` lúc 20 giờ 11 theo thời gian tệp tại máy. Kích thước 409757 byte. SHA-256 `A0769962A075C5FACFFCA4D47E56BBF2630BD4FF71B29554224ABEEA18E5163B`. Đối chiếu theo nội dung tệp với [bản (2)](06-oc02-review.md) cho thấy 55 HTML và một tài liệu thiết kế giữ nguyên. Trong 97 HTML của bản này có **42 khung mới thuộc 12 nhóm**. Chỉ đọc nội dung, cấu trúc, lớp trình bày, trường và hành động trong HTML. Không chạy mã nhúng, tải tài nguyên mạng hay đưa dữ liệu lên Stitch. Không suy diễn các biến thể thiếu từ tên nhóm. Ảnh kiểm ở dưới là ảnh React chạy với dữ liệu giả.

## Nhận định

Giữ phong cách 08B và thanh điều hướng của OC-02. Quầy cần tìm đúng người, biết họ đang ở đâu và hành động nào có thể thực hiện. Mẫu có thứ bậc khá rõ nhưng một số lời nhắc tự quyết định thay người vận hành. Dùng bảng gọn, tên và mã cùng hiển thị ở bước xác nhận, ngăn chi tiết giữ ngữ cảnh, màu xanh ngọc đậm trên nền trắng ấm, Be Vietnam Pro cục bộ. Dành màu cảnh báo cho tình trạng cần xử lý. Ưu tiên hiển thị bằng chữ bên cạnh biểu tượng. Cố định tên và mã trong đầu ngăn, cuộn nội dung dài trong ngăn. Ở 1024 × 768, đưa thông tin phụ vào chi tiết và giữ cột nhận diện, trạng thái, thao tác. Ngăn CSV rộng hơn để đọc lỗi theo dòng. Tách chọn gói và xác nhận mã bệnh thành hai bước.

## Đối chiếu từng khung

| Nhóm và khung thực nhận | Vấn đề cần xử lý và cách áp dụng | Phạm vi |
|---|---|---|
| 32 A B D E F | Hai người trùng tên cần nhìn thấy mã, năm sinh và đuôi điện thoại trước khi chọn. Không tự chọn hàng đầu. Chặn trùng theo lượt còn hoạt động, không theo cả ngày. | INT-01, 02 |
| 33 A C | Chỉ mã và tên bắt buộc khi lập hồ sơ. Tên trùng chưa đủ kết luận. Khi tên và điện thoại trùng phải đối chiếu, không tự gộp. Hiển thị hồ sơ có cùng bốn số cuối ngay khi nhập để đối chiếu, giữ quyền quyết định ở người trực. | INT-01 |
| 34 A B D | Trạng thái trong nội dung quan trọng hơn hậu tố tệp. Y lệnh ngoài chưa xác minh không giữ bàn hay giường. Quầy xác nhận có mặt, người chuyên môn xác minh nguồn hoặc yêu cầu khám đầu. | INT-02, 03 |
| 35 B E F I | Mẫu có lúc tự mở và hiển thị 17 giờ 30. Mỗi ca mở thủ công, dùng giờ từ máy chủ, mặc định ca chiều kết thúc 17 giờ và ngừng nhận 16 giờ 40. Gia hạn phải có quyền, lý do, thời hạn trong ca. Không tự bật lại khi tạm ngừng. | INT-04, 07, 08 |
| 36 A C F H | Mốc 15 phút cộng 5 phút trong mẫu chỉ là minh họa. Khám giữ bàn và người đến lúc xác nhận, áp dụng thời gian đệm riêng theo phiên bản. Thiếu chỉ định vẫn ghi kết quả khám và chờ bổ sung. | INT-03 |
| 37 A E H | Không suy ra làm đồng thời từ danh sách thủ thuật. Mặc định cố định, kiểm từng cặp thủ thuật và phiên bản. Tổng riêng tách khỏi gợi ý. Đã có luồng xác nhận lần đầu sau khám và xác minh ngoài. Đã kiểm duyệt riêng, xác nhận cặp và mất hiệu lực khi sửa phần phụ thuộc. | INT-03, 11, 14 |
| 38 A E G | Không chọn sẵn mã hay gợi ý đổi mã. Hiển thị mã trước đó nếu có và chuỗi hoàn tất, yêu cầu quyết định mới cho từng lượt còn đủ ngưỡng, gắn nguồn và lý do. Cho xem lại mã của các lượt hoàn tất theo bản chụp đã lưu trong ngăn chuyên môn. Còn thiếu đối chiếu phiên bản cũ từ tệp nhập. | INT-06 |
| 39 A B E | Chờ đủ ngày đơn thuần không mở lại. Phải hoàn tất thủ thuật khác sau lần cuối rồi chờ đủ số ngày cấu hình. Đếm từng lần độc lập của cả chỉ định. Không tự đề nghị thay thủ thuật hoặc giảm tổng. Không mở khóa bằng đồng hồ trình duyệt. | INT-05 |
| 40 A E I K | Tách xác nhận vượt cho đúng lượt và đóng liệu trình. Giữ số thật 11/10, không nâng tổng. Kiểm lại cả công việc dở và vệ sinh. Không cộng buổi khi mới vào chờ. | INT-14 đến 16 |
| 41 A C D G | Tạm vắng cùng ca giữ mốc chờ và số lượt bị vượt, không bảo đảm vị trí tuyệt đối. Hẹn lại giữ liên kết khi thực sự đến ca mới. Chỉ cho trả giường đã gán khi có quyền và xác minh chưa sử dụng cho đúng phiên. | INT-09, 12 |
| 42 A B | CSV chỉ nhập hồ sơ với bảy cột theo mẫu API. Xem trước, trả dòng lỗi và kiểm lại cả tệp khi ghi. Mẫu nhập một phần 95/100 và cột mã bệnh thuộc bài toán khác. | INT-01 |
| 43 A D G I L | Nhập lịch sử là tùy chọn. [Mẫu Excel v1](../../requirements/templates/ClinicFlow-History-v1.xlsx) có hai trang Hướng dẫn và Lịch sử, dữ liệu A–P từ dòng 7. Không áp dụng bố cục ba trang hoặc gộp quyền. Tách người xác nhận gốc, người rà chuyên môn và người duyệt nhập. Kiểm từng nhóm, giữ lỗi để sửa. Đã kiểm ghi nhóm OC-03 qua bộ ghi dùng chung. Các luồng vận hành khác của OPS-01 nằm ngoài 020. | INT-10, 13 |

## Kiểm lại khi hoàn thiện OC-03

[31 ảnh từ ứng dụng](../../process/evidence/oc03-final/index.html) · [Rà soát chỉ định](../../process/evidence/oc03-final/index.html#review-order) · [Đối chiếu Excel](../../process/evidence/oc03-final/index.html#history-preview). Quầy có thể lưu kết quả khám kèm chỉ định hoặc bổ sung sau. Khi sửa mục, hiển thị tên cũ, tên mới và phạm vi cần duyệt. Chỉ bật xác nhận sau khi kiểm đủ căn cứ. Dữ liệu bổ sung dùng cùng mẫu Excel, cho phép bắt đầu mới và quay lại nhập sau. Giữ các bản chụp ban đầu để so sánh.

## Tiêu chí trước khi đóng

[Ảnh tại quầy](../../process/evidence/oc03-desk/index.html) · [Bằng chứng, giới hạn và việc còn mở](../../process/evidence/oc03-desk-2026-12-17.md). Số khung đã đọc không phải số chức năng đã nghiệm thu. Còn phải kiểm cài đặt thật, bàn phím và khôi phục với các vai trò tại máy quầy. Không dùng ảnh hoặc các giá trị minh họa để thay thế việc đối chiếu trên dữ liệu thực tế khi bàn giao.
