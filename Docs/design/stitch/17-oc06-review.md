# ClinicFlow · Rà soát Stitch 65–75

18/12/2026 · [Dự án Stitch](https://stitch.google.com/projects/5813312897090601705) · [Yêu cầu thiết kế](16-oc06-remaining-prompts.txt) · [OC-06](../../../openspec/changes/harden-security-rbac-reporting-and-ops/tasks.md)

Bản xuất `stitch_clinicflow_desktop_connection_states (7).zip` có SHA-256 `00d16b2ae5377b0418bf4232d52e558e2cc783d632573ec5c2ae536791c7d301`. Đối chiếu nội dung từng tệp với bản (6) cho thấy 211 HTML và một tệp thiết kế cũ giữ nguyên. Có đủ 47 mã × hai cỡ và một bản in riêng, tổng cộng 95 HTML mới. Đã đọc cấu trúc, nhãn, dữ liệu minh họa, hành động và biến thể gọn trong tệp. ZIP không có ảnh chụp. Không thực thi mã nhúng hay tải các thư viện từ mạng của bản thiết kế. Bằng chứng chạy ứng dụng tách riêng.

## Các điều chỉnh áp dụng cho cả hai cỡ

Giữ nền ấm, bảng trắng, đầu trang xanh ngọc và thứ bậc của mẫu. Dùng thanh điều hướng đã có tại quầy để không mất Danh mục, Báo cáo vượt buổi hoặc Mô phỏng. Nhân viên và người trực là hai đối tượng riêng. Các tên trong bản mẫu không tạo thêm vai trò đăng nhập. Tránh nút chỉ có biểu tượng khó hiểu. Ở 1024×768 giữ đủ hành động, lọc và phản hồi lỗi. Ngăn chi tiết, modal, thứ tự Tab và trả focus theo UI-09/10. Dùng dữ liệu theo thời điểm và cấu hình thật. Chỉ hiển thị từng trạng thái phù hợp.

| Mẫu | Đánh giá và cách xử lý |
|---|---|
| 65A–E | Giữ tóm tắt, lọc, bảng, cách tính, cơ cấu và modal lưu. Tách thực tế, lịch sử và mô phỏng. Không sao chép ca đến 12:00/17:30, 14 giường, đệm 10 phút hoặc phần trăm minh họa. Chờ từ lúc vào hàng giường đến khi bắt đầu. Vắng mặt nằm trong khoảng này. Hiển thị đúng mẫu số và nguồn thiếu. Không hiện số liệu cá nhân trong KPI tổng hợp. Phương án không khả thi không có chênh lệch bằng 0. Tệp KPI không gỡ nhắc xuất lại ngày. |
| 66A–C | Bảng lọc chỉ đọc và đối chiếu trước/sau. Dữ liệu theo danh sách trường cho phép. Chỉ hiện mốc, thay đổi và tình trạng căn cứ đã ghi. Không tự suy nhân viên cũ, trạng thái xuất lại hoặc văn bản căn cứ. Điều phối viên truy cập thẳng phải có đường về bảng. |
| 67A–C và A4 | Bản gọn phải giữ chọn số bản và in, trạng thái lỗi phải có hủy. Bổ sung ô đợt, buổi, mã bệnh, nguồn, vai trò, xác nhận và đối chiếu. Bỏ ngày, tên điền mẫu và yêu cầu bắt buộc bệnh nhân ký. Dùng hộp in hệ điều hành. Không thêm dịch vụ xuất PDF. |
| 68A–E | Giữ tìm hồ sơ, nhiều thủ thuật và đối chiếu. Sửa 68C ở cả hai cỡ. Người đã nghỉ và thủ thuật đã ngừng vẫn là sự kiện lịch sử. Không thay bằng người hoặc phương pháp hiện tại. Yêu cầu đúng bản và căn cứ, tách người ghi, người xác nhận gốc, người duyệt. Phát hiện trùng trước khi ghi. Không giữ giường hoặc sửa lịch trực. Mất phản hồi cần kiểm lại cùng mã phiếu. |
| 69A–D | Giữ trạng thái từng thành phần và mốc nhận việc. Không suy an toàn dữ liệu từ kết nối S3. Nhận việc dừng nhắc, vẫn theo dõi phục hồi. Bảo trì không che lỗi sao lưu hay nguy cơ mất dữ liệu. Cảnh báo kỹ thuật không có dữ liệu lâm sàng. |
| 70A–E | Bỏ xoay vòng 30 ngày ở 70A và tự nén sau 14 ngày ở 70D. Chỉ một ngưỡng GB có phiên bản và kiểm riêng có đủ chỗ cho bản kế tiếp. Phân biệt mất ổ, thiếu chỗ, dưới ngưỡng, chưa đo được. Giữ bản tốt và WAL. Một lần chạy bù theo giờ thật. Phân biệt đã lưu, đã xác minh và đã diễn tập. Không suy ra quyền sao lưu thủ công từ nút minh họa. |
| 71A–F | G07 có thể lệch theo cả hai hướng. Giữ việc thật, cần căn cứ và người xác minh. Không cho đánh dấu xong hàng loạt. Chủ xác minh quyền. Hai bảng cùng số dòng vẫn cần đối chiếu phần sửa và ngày phải xuất lại. Mở vận hành an toàn không tự mở ca. Mốc 09:34 sau 34 phút vượt mục tiêu. |
| 72A–C | Phân biệt lỗi kết nối, sai bộ dữ liệu, phiên bản lệch và mở ứng dụng lần hai. Giữ cửa sổ duy nhất. Thông báo ngoài ứng dụng không chứa định danh. Đóng xuống khay khác với thoát hẳn. Không kết thúc điều trị bằng lệnh thoát. |
| 73A–D | Công cụ cài riêng. RAM 8 GB và ổ trống 30 GB chỉ là dữ liệu giả. Kiểm thư mục tách biệt, dịch vụ riêng, lịch 00:00 và dữ liệu đúng trước bàn giao. Không suy quyền tạo Chủ từ số bảng. |
| 74A–D | Không hứa tự quay lui khi nâng cấp hỏng. Kiểm bản sao, giao dịch, ứng dụng dưới khay và tính tương thích trước ghi. Gỡ giữ dữ liệu. Cài lại giữ tài khoản, kiểm đúng bộ dữ liệu, không cần hiển thị số bệnh nhân. |
| 75A–E | Giữ nhánh chọn nguồn, mở khóa, tiến độ, kết quả và thử lại. Nguồn chuyển máy phải có bằng chứng hợp lệ. Không mặc định hỗ trợ định dạng .cfbak. Khóa của Chủ tách mật khẩu đăng nhập. Kiểm đủ chuỗi WAL, dữ liệu và ràng buộc trước chuyển sang 71. Tại 75D, 18 phút mới là thời gian kỹ thuật. Chỉ kết luận RTO sau đối chiếu an toàn. Bổ sung phân biệt diễn tập cô lập và phục hồi thật. |

Đây là đánh giá thiết kế cho toàn bộ khung. Trạng thái triển khai theo từng đầu việc và bằng chứng thực thi tại [hồ sơ dự án](../../process/records.md).
