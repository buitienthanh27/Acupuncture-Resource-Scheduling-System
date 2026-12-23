# OC-07 · Rà soát giao diện Danh mục

23/12/2026 · Nền `main` tại `f41284a`, kèm thay đổi cục bộ. Đối chiếu [0.8 và POS-25-S6 đến S8](../../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) và [nghiệp vụ danh mục](../../requirements/oc07-catalog.md). Không sửa API, schema, menu, phân quyền hoặc quy tắc lâm sàng. Bảng giá chưa có màn hình web hay hợp đồng dữ liệu tương ứng để refactor.

## Đường kiểm tra

| Khu vực | Cách sử dụng và kết quả cần thấy |
|---|---|
| Bệnh và mẫu | Tìm `moi co` để mở nhóm Cổ theo bệnh con. Chọn trạng thái để thu hẹp nhóm. Khi chọn một nhóm, dùng phím mũi tên trong thanh tab để chuyển giữa Bệnh chi tiết, Mẫu liệu trình và Quy tắc kết hợp. Sau khi lưu mẫu vẫn xem đúng tab và nhóm. |
| Menu nhóm | Dùng nút ba chấm để sửa, ngừng hoặc dùng lại. Chỉ hiện xóa trong bộ dữ liệu thử và khi có quyền. Nhóm có lịch sử hoặc còn bệnh con phải cho biết lý do bị chặn. Các lần xóa hợp lệ vẫn mở xác nhận chung. |
| Thủ thuật, gói, mã bệnh, chính sách | Lọc theo mã, tên và trạng thái. Chọn tên để xem phiên bản, lịch sử và tác động trong ngăn bên. Khi đang xem bản hiện hành, mỗi giá trị chỉ hiện một lần. Chọn phiên bản khác để đối chiếu. Sửa gói và chính sách giữ vùng biên tập rộng. |
| Tùy chọn điều phối | Ưu tiên, ngưỡng cảnh báo và ảnh hưởng thay đổi nằm trong ba vùng. Giữ điều kiện xác nhận, đối chiếu và lý do trước khi ghi. |
| Nguồn lực | Xem phòng, sơ đồ giường, bảng trạm, máy và hồ sơ nhân viên trong menu hiện có. Bảng hẹp xếp thông tin và thao tác theo hàng, giữ dữ liệu và quyền của từng dòng. |

## Triển khai và kiểm thử

Tái sử dụng `Panel`, `Search`, `Comparison`, `Confirmation`, `Feedback`, hình thiết bị và các trình chỉnh sửa. Chuẩn hóa tiêu đề, bảng và nhãn trạng thái trong Nguồn lực. [Workspace](../../../src/frontend/src/shared/ui/Workspace.tsx) dùng Radix Tabs 1.2.6 và Dropdown Menu 2.3.1, giấy phép MIT. Bảng, form và nội dung xác nhận có nền đặc. Kính mờ chỉ dùng cho menu khi trình duyệt và tùy chọn tương phản cho phép. Dùng CSS với token chuyển động thay vì cài thêm thư viện hiệu ứng.

Chạy trên Windows, Node 24, Chromium 159 và PostgreSQL 18 với dữ liệu giả trong schema riêng.

- `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd test`. Đạt 407 kiểm thử trong 58 tệp và kiểm tra kiến trúc. Vite build web thành công, có cảnh báo về chỉ thị `use client` trong thư viện.
- `node --env-file=.env scripts/catalog-smoke.mjs`. Đạt thêm, sửa, lọc không dấu, xác nhận xóa và hủy, từ chối xóa khi còn liên kết, xem lịch sử, cấp và thu hồi năng lực, cặp pha, sai phiên bản, chống lặp, quyền chỉ đọc, Escape, trả focus và giảm chuyển động.
- `node --env-file=.env scripts/catalog-layout-smoke.mjs`. Kiểm 1440×900, 1024×768, 768×1024, 390×844, 320×700. Thử cả sơ đồ và bảng trạm, máy, ngăn chi tiết, tạo và ngừng nháp mã bệnh, lọc, phục hồi sau lỗi mạng, ngừng và dùng lại nhóm, quyền chỉ xem với cảm ứng mô phỏng.
- `node --env-file=.env scripts/web-smoke.mjs`. Đạt 21 trang với owner, leader và admin, đăng nhập, chuyển trang, hai phiên, SSE, Excel và đăng xuất. Chỉnh tên đích trong kiểm thử theo tab Báo cáo ngày đã thay ở đợt trước.

Chưa kiểm trên thiết bị vật lý, Firefox, Safari, trình đọc màn hình hoặc dữ liệu phòng khám. Chưa đo hiệu năng với danh mục lớn. Không commit, phát hành hay archive.
