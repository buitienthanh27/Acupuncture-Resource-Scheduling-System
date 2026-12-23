# OC-07 · Kiểm thử Hệ thống trên web local

23/12/2026 · main `9750a4911ec93c1e1f1f1d7ce94a3ff3102d8f2e` và thay đổi chưa commit. Windows, Node.js 24.21.0, PostgreSQL thử qua Docker, Chromium 159.0.8154.113. Schema riêng, toàn bộ ca thử dùng dữ liệu giả. [Rà 81 khung](../../design/stitch/oc07-system-review.md) · [kế hoạch](../../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) · [chạy tại máy](../../../README.md).

## Kết quả thực thi

| Lệnh | Đã quan sát |
|---|---|
| `npm run typecheck` và `npm run lint` | Thành công. Kiểm ranh giới 5 tầng, 3 miền, 191 tệp. |
| `npm test` | 371/371 đạt trong 54 tệp unit, HTTP và frontend. |
| `npm run test:pg` | 142/142 đạt trong 54 tệp tích hợp. |
| `npm run web:build` | Thành công. Vite cảnh báo chỉ thị use client trong React Router. |
| `node --env-file=.env scripts/web-smoke.mjs` | 21 trang, tài khoản quầy, F5, liên kết trực tiếp, Excel, phân quyền, SSE và đăng xuất. |
| `node --env-file=.env scripts/web-access-smoke.mjs` | Sáu vị trí, hai phiên, khám và hướng dẫn qua API, thu hồi phiên, cookie, vai trò, SSE và chuyển vị trí trên trình duyệt. |
| `node --env-file=.env scripts/system-smoke.mjs` | Đạt các bước mô tả dưới đây. Chạy lại bằng `npm run test:system` để dựng cả môi trường. |

Kịch bản Hệ thống dùng Playwright và dữ liệu riêng, gồm cả migration 064. Đặt `CLINICFLOW_SCREEN_DIR` đến một thư mục thử để lưu 16 ảnh. Kiểm tra kèm ảnh chỉ dùng dữ liệu giả. Không đưa ảnh vào Git.

## Điều kiện quan sát

- **0.4, 7.1, 7.7** · Chủ mở danh sách và tìm mã không tồn tại. Bác sĩ thiếu liên kết bị chặn. Escape, nhấp ngoài, bỏ hoặc giữ thay đổi và trả focus đúng nút. Mẫu trùng tên báo lỗi tại trường. Thành công có đúng một thông báo. Trình duyệt giả lập giảm chuyển động trả thời lượng bằng 0.
- **POS-01-S5/S6** · Chủ tạo mẫu Hướng dẫn, gán đúng người. Phiên cũ bị từ chối. Quản trị sửa mẫu từ cửa sổ khác. Lần ghi cũ bị chặn. Ngừng mẫu rồi khóa được người gắn mẫu, vẫn giữ liên kết. Gửi thiếu CSRF hoặc liên kết sai không tạo tài khoản.
- **7.4, LAN-03-S1, POS-01-S3** · API trả 403 kèm INVALID_EMPLOYEE_LINK khi thử gán bác sĩ hoặc kỹ thuật viên thiếu liên kết. Đối chiếu lại quyền và phiên bản cũ không đổi. Tài khoản vị trí thử mở API quản lý bị 403, phiên cũ vẫn hợp lệ. Chọn Bàn khám rồi Hồ sơ, đổi mật khẩu cá nhân, đăng xuất. Đăng nhập tài khoản bị khóa bị từ chối. Sửa tên khi đang khóa, mở khóa rồi đăng nhập Tiếp nhận trên cùng trình duyệt. Mở trang đổi mật khẩu và quay lại thấy đúng vị trí mới.
- **POS-06** · Chặn phản hồi sau khi máy chủ ghi thành công. Gửi biểu mẫu hai lần chỉ phát một lệnh. Màn hình báo chưa biết kết quả và chặn gửi tiếp. Đóng ngăn, tải lại thấy mẫu đã tạo. Chưa kiểm đủ tình huống SSE lặp khi chỉnh sửa mọi trang.
- **LAN-03** · Chủ tạo tài khoản chỉ có vị trí Tiếp nhận. Xác nhận mật khẩu tạm một lần, đổi khi vào lần đầu, đăng nhập lại rồi khóa. Quản trị viên bị từ chối quản lý phiên. Chủ thu hồi phiên quản trị và kiểm lần đọc sau bị từ chối. Điều phối viên quầy bị chặn cả màn hình và API danh sách. Bác sĩ chọn Bàn khám rồi chuyển Hồ sơ.
- **POS-24 và POS-26** · Tắt mô phỏng có một xác nhận, mục biến mất, đường dẫn trực tiếp bị chặn, API trả 403. So sánh ví dụ 7 ngày lịch với 7 ngày điều trị, đổi sang ngày điều trị và đọc lại. Lưu ngày nghỉ 01/01/2031 và ngày mở bù 05/01/2031. Hai trình duyệt mở cùng lịch. Bên ghi sau nhận 409 STALE_REVISION, vẫn thấy nội dung và nút lưu bị khóa. Khi Chủ thu hồi phiên còn mở biểu mẫu, sau khi kiểm lại lúc nhận focus, biểu mẫu được gỡ. Nhật ký hiển thị trước và sau của cách tính kỳ. Mốc 21 ngày độc lập.
- **Bố cục** · 1440×900 quản lý, 1024×768 danh sách mẫu và 390×844 đăng nhập, chọn và chuyển vị trí. Kiểm chiều rộng trang tại các bước chụp. Không chụp màn hình chứa mật khẩu. Chrome chạy không giao diện trên cổng loopback tạm, tự đóng khi xong.

## Lỗi phát hiện khi thử

1. Lịch tương lai từng bị từ chối khi ca hiện hành dùng khóa mô phỏng. Chỉ áp dụng kiểm tra thay đổi ca mở nếu lịch hôm nay thật sự đổi. Đã thử thêm ngày nghỉ và mở bù khi ca hiện tại đang hoạt động.
2. Phép kiểm giảm chuyển động so sánh 0ms và 0s như hai chuỗi khác nhau. Đã kiểm cả giá trị bằng không lẫn thời lượng chuyển tiếp trên nút.
3. Khi chuyển từ xem sang sửa tài khoản, trình duyệt có thể dùng lại nút vừa bấm để gửi biểu mẫu. Đã tách nút sửa, ngăn lưu khi chưa đổi và kiểm không có xác nhận trước lúc người dùng chủ động lưu.
4. Sau khi lọc danh sách người nhận, ngăn gán mẫu chỉ cho xác nhận nếu người được chọn còn xuất hiện. Kiểm cả thông báo sau khi tạo mẫu không che nút tạo tiếp.

## Giới hạn

Chưa nghiệm thu toàn OC-07. 7.5–7.6 còn kiểm SSE trùng kết quả, đối chiếu nháp và mất quyền ngay lúc chuyển động. 7.40 mới lưu cấu hình QR và nháp, chưa nối toàn bộ nghiệp vụ. Kỳ minh họa không xuất dữ liệu thật. Chưa thử nhận diện máy ngoài, khởi tạo và khôi phục Chủ từ kênh bảo vệ, VPS, thiết bị cảm ứng thật, zoom 200%, đo tương phản toàn bộ, React Profiler hay UAT. Không thay đổi dịch vụ Windows, Cloudinary, tính công hoặc vật tư.

Kiểm OpenSpec tại máy bằng validate --all --strict, schema validate intent-driven, doctor, node scripts/check-process.mjs và git diff --check. Đã kiểm 12 mục hợp lệ, không có lỗi quy trình. Cảnh báo Git về chuyển LF sang CRLF trên Windows không thay đổi kết quả.
