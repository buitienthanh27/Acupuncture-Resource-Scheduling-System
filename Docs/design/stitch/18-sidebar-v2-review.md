# Sidebar A · rà soát và triển khai V2

18/12/2026 · [Quyết định](../../process/records.md#oc06-sidebar-v2-20261218) · [Ảnh tại máy](../../process/evidence/oc06-v2/index.html) · [Hồ sơ kiểm tra](../../process/evidence/oc06-v2-2026-12-18.md)

## Nguồn và phạm vi

Bản xuất `stitch_clinicflow_desktop_connection_states (8).zip` từ chủ dự án, SHA-256 `bf67f6a112340ef1ef0dbbf03e2afe4e3864d8e76ceb8aca38469ac6c5276dd4`. So với đợt [65–75](17-oc06-review.md), đã đọc cấu trúc và nội dung toàn bộ HTML ngoại tuyến, bỏ script, style, SVG khi so văn bản và chuẩn hóa khoảng trắng. Không chạy mã trong ZIP. Tệp có 571 khung HTML và một tài liệu thiết kế.

| Bộ khung | Kết quả rà soát | Cách áp dụng |
|---|---|---|
| 306 khung cũ | Khớp nội dung văn bản đã chuẩn hóa với đợt trước. Nội dung nhị phân có thay đổi | Giữ làm tham chiếu nghiệp vụ, không kết luận trùng từng điểm ảnh |
| NAV-01–14 | 14 khung điều hướng, gồm hai khung gọn | Một Sidebar dùng chung. Thu gọn trên máy rộng và mở phủ trên máy gọn |
| V2 | 251 khung có điều hướng, 59 bản ghi Compact | Dùng theo trang và trạng thái, không nhân bản 251 component |
| 55 khung độc lập trong bộ gốc | Kết nối, đăng nhập, thiết lập, mật khẩu, in A4, khay, công cụ riêng | Không gắn thanh nghiệp vụ lên màn hình đăng nhập, bản in hoặc cửa sổ ngoài quầy |

Kiểm kê toàn bộ và chạy thử màn hình đại diện là hai loại bằng chứng khác nhau. Chưa đối chiếu ảnh pixel của toàn bộ 571 khung.

## Chỉnh khi đưa vào sử dụng

- 1440×900 mở trái 212 px, có thể gập còn 96 px. Từ 1239 px trở xuống dùng cột gọn 96 px, vẫn đọc được nhãn. Mở rộng bằng lớp phủ 212 px, không đẩy vùng làm việc. Trạng thái thu gọn máy rộng giữ trong bộ nhớ phiên ứng dụng.
- Giữ màu xanh ngọc, nền ấm, nhấn bạc hà, biểu tượng nét mảnh và chữ Be Vietnam Pro cục bộ. Phần nội dung có vùng cuộn riêng. Không dựa vào chiều cao tối thiểu 1024 px của một số mẫu Compact.
- Vận hành có Điều phối, Tiếp nhận, Nguồn lực. Phân tích có Báo cáo, Mô phỏng. Quản trị có Danh mục, Tài khoản và Nhật ký. Điều phối viên chỉ tra cứu Danh mục, ẩn Tài khoản và Nhật ký. API kiểm quyền riêng. Tab cấp hai ở trong vùng nghiệp vụ.
- Tình trạng hệ thống nằm trong menu người trực. Có 15 bản gọn thuộc 69–71 dùng nhầm tab hồ sơ bệnh nhân. Đã tách theo dõi máy, ổ sao lưu và danh sách đối chiếu. Trong chế độ hạn chế, cột trái chỉ dẫn đến các nhóm đối chiếu. Không dùng liên kết điều phối thường. Chỉ Chủ phòng khám thấy nhóm quyền tài khoản.
- Hộp thoại xác nhận chung giữ nguyên bản nháp khi hủy. Escape, nhấp nền và focus chỉ tác động lớp trên. Bản in 67 tách khỏi thanh điều hướng. Mất phiên phải xóa dữ liệu khỏi màn hình, không tái hiện lời nhắc có tên bệnh nhân.
- Các giá trị KPI, dung lượng, thời gian và xác nhận sự cố phải đến từ nguồn thật. Thiếu bằng chứng hiển thị trạng thái chưa xác định. Hết thời gian bảo trì không tự ghi đã xử lý xong. Các nút cài, gỡ, nâng cấp và phục hồi thật chỉ có thể triển khai khi có bộ thực thi và quy trình bảo vệ dữ liệu tương ứng.

## Cách review

1. Tại Điều phối, thu gọn menu rồi mở Tiếp nhận. Kiểm tra đúng mục đang chọn, bấm nhập lịch sử rồi thử chuyển trang với bản nháp. Giữ bản nháp và kiểm lại tập trung bàn phím.
2. Ở kích thước 1024×768, mở rộng menu rồi nhấn Escape. Kích thước hàng chờ và sơ đồ phải giữ nguyên. Thử đổi vai trò sang Điều phối viên trong bản demo.
3. Trong Báo cáo, kiểm bốn tab. Ở Tiếp nhận, kiểm tra Phiếu dự phòng và Nhập bù. Trong menu người trực, mở Tình trạng hệ thống rồi Sao lưu và ổ đĩa. Không cần thiết lập máy thật cho bài xem giao diện.
4. Xem chế độ hạn chế và bộ công cụ kỹ thuật trong bộ ảnh. Không tạo dấu phục hồi hoặc thử ghi đè dữ liệu đang vận hành để xem giao diện.
