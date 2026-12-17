# ClinicFlow · Rà soát màn hình kết nối

**Nguồn do chủ dự án cung cấp ngày 17/12/2026** · [ClinicFlow Desktop Connection States](https://stitch.google.com/projects/5813312897090601705). Bản đối chiếu là tệp xuất lúc 11:12 Asia/Bangkok cùng ngày, SHA-256 `1699c34e0915ae8c5974b44ebe763349c000cd1de4f8e7c035081b3b1778820e`. Đây là mã nhận diện bản xuất, không gán phiên bản cho dự án Stitch đang mở. Không lưu bản xuất chứa mã chạy bên ngoài vào ứng dụng.

Áp dụng cho [OC-01, đầu việc 5.1](../../../openspec/changes/establish-clinicflow-local-foundation/tasks.md) theo [FND-03](../../../openspec/changes/establish-clinicflow-local-foundation/specs/local-runtime-foundation/spec.md), [prompt ban đầu](02-connection-prompt.txt) và [quy tắc giao diện](../../architecture/07-desktop-ui-review.md). Đã nhận quy chuẩn thiết kế, bốn khung lớn và một khung nhỏ.

| Khung Stitch | Khi nào hiển thị | Thao tác |
|---|---|---|
| 01 · Đang kết nối | Đang kiểm tra dịch vụ tại máy | Chờ phản hồi thật, không tạo phần trăm hoặc trì hoãn |
| 02 · Đã kết nối | Dịch vụ phản hồi đúng hợp đồng | Chỉ xác nhận phản hồi, không mở ca, không kết luận CSDL đã sẵn sàng |
| 03 và 05 · Chưa thể kết nối | Thất bại, hết hạn hoặc phản hồi sai | Thử lại bằng chuột, Tab rồi Enter hoặc Space |
| 04 · Đang kết nối lại | Đã yêu cầu thử lại | Tạm khóa thao tác lặp, giữ vị trí và focus khi lỗi lặp lại |

## Nhận định trước triển khai

Bố cục trái 45%, phải 55% ở 1440×900 có một điểm hành động rõ. Giữ Be Vietnam Pro theo bản bàn giao, nền trắng ấm, màu xanh ngọc, logo và hình lá dạng SVG. Biểu tượng có chữ tương ứng. Nét trang trí ẩn với trình đọc màn hình. Không đưa menu, thông tin kỹ thuật, hồ sơ bệnh nhân hay thông tin phiên vào khung này.

- **Bản nhỏ** chỉ có khung lỗi ở 1024×768. Dùng tỷ lệ 46/54 và khoảng cách của khung 05 cho cả bốn trạng thái. Đây là phần nội suy cần đối chiếu khi xem bản chạy.
- **Kích thước** trong HTML xuất đặt chiều cao tối thiểu 1024 px và ẩn phần tràn. Dùng chiều cao cửa sổ thật, chừa sẵn vùng hai dòng mô tả và nút để tránh nhảy nội dung. Thu gọn hình khi không đủ chỗ.
- **Ngoại tuyến** cần loại bỏ CDN phông chữ, biểu tượng và CSS. Dùng tài nguyên tại máy và CSS Modules. Giữ chính sách cùng nguồn của Electron.
- **Khả năng thao tác** cần một vùng thông báo trạng thái, focus rõ, nút cao tối thiểu 48 px, giới hạn chuyển động theo cài đặt hệ thống. Kiểm thử cả lỗi liên tiếp và hồi phục mà không tải lại trang.
- **Phạm vi** bắt đầu khi React đã tải. Cửa sổ kết nối chỉ kiểm tra dịch vụ tại máy. Việc không thể khởi tạo tiến trình trước khi tải React thuộc kiểm chứng vòng đời Electron FND-13. Không suy ra thiết kế đăng nhập hay phục hồi từ các khung này.
