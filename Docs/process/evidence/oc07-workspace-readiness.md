# OC-07 · 7.22 · Nhiệm vụ, nháp chỉ định và chờ đo

Ngày 25/12/2026. Kiểm trên thay đổi sau commit `b792301`, với dữ liệu giả trong schema thử riêng. Giao diện dùng lại bảng so sánh, ngăn chi tiết, hộp xác nhận và phiên hiện có.

| OpenSpec | Kết quả kiểm tra |
| --- | --- |
| POS-07-S3 | Điều phối thấy thông báo khi máy chủ không ghép được bàn và bác sĩ. Lượt tiếp tục chờ khám, chưa giữ bàn. Trong schema thử, đặt ca cũ vào hôm trước và mở ca mới bằng API. Hai lựa chọn nhận việc vẫn tắt trên ngăn Giờ của tôi. Nhân viên đang làm giữ công đoạn và giường, nhân viên mới vẫn nghỉ. |
| POS-08-S2 · Rà UX | Bác sĩ dùng gói Điện châm + Cứu, bỏ Cứu và thêm Xoa bóp. Bảng hiển thị mục thêm, mục bỏ, mục giữ khi bỏ lọc, cùng căn cứ đã nhập. Không phát sinh chỉ định trước khi ký. Khi không có cặp được duyệt, màn hình báo xếp tuần tự. |
| POS-09-S1 | Lượt đã ký và chưa xác nhận đo nằm ở nhóm Chờ đo / bác sĩ. Nút phân tay không hiện, thử gọi xem trước phân tay trả 409, Gợi ý và Tự động không giữ giường. Tự động vẫn phân lượt sau đã đủ điều kiện. Sau khi xác nhận đã đo và cần bác sĩ xử lý, dòng phân biệt trạng thái đó với chưa đo. Chỉ sau khi bác sĩ phụ trách xác nhận thì lượt trở lại nhóm Chờ phân giường. Kiểm thử unit hiện có bao phủ trường hợp dùng số đo lượt trước, nhầm người hoặc chỉ nhập số mà chưa xác nhận. |

## Phạm vi còn lại

7.22 hoàn tất phần rà và chỉnh UX trên luồng hiện hành. Chỉnh hai lựa chọn nhận việc từ vị trí Điều phối được theo dõi ở 7.28. Chuyển bản nháp giữa Hồ sơ và Bàn khám, người sửa và phạm vi thay đổi còn ở 2.11, 4.14, 7.29 cùng các mục phụ thuộc. Bảng so sánh hiện dùng gói tham chiếu và nháp của bác sĩ, căn cứ lấy từ trường đã nhập.

## Kiểm thử và chạy lại

- Typecheck, lint, kiểm kiến trúc và build web đạt. Build có cảnh báo `use client` từ thư viện. 447 kiểm thử unit, HTTP, frontend và 165 kiểm thử tích hợp PostgreSQL đạt.
- Bài [7.22 qua Chrome](../../../scripts/demo/workspace-readiness.mjs) dùng bàn phím, thao tác trình duyệt và máy chủ thật. Rà ở 1440×900, 1024×768, 390×844. Cỡ 390 mô phỏng trên Chrome, chưa kiểm trên điện thoại thật.
- Hồi quy 7.20–7.21, Bảng điều phối 10 lượt và truy cập web qua phân quyền đều đạt trên Chrome.

Cấu hình PostgreSQL thử theo [README](../../../README.md). Lần kiểm dùng cụm thử cổng 55441. Có thể đặt `CLINICFLOW_SHOTS` tới thư mục riêng để lưu ảnh.

```powershell
npm run web:build
node --env-file=.env scripts/oc07-clinical-smoke.mjs --workspace-readiness --headed
node --env-file=.env scripts/oc07-clinical-smoke.mjs --workspace-ux
node --env-file=.env scripts/oc07-team-smoke.mjs --dispatch
node --env-file=.env scripts/web-access-smoke.mjs
```
