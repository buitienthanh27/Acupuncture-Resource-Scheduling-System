# OC-07 · Tổng quan vận hành và cách chọn nhân viên

23/12/2026 · Windows, Node.js 24.21.0, PostgreSQL 18, Chromium 159.0.8154.113. Nền `main` tại `b792de4` cùng thay đổi đang làm. Chỉ dùng dữ liệu giả, mỗi bộ thử dùng schema riêng trong `clinicflow_test`. [Hướng dẫn mở tại quầy](../../../README.md#xem-tổng-quan-vận-hành).

## Kiểm chứng

| Mục OpenSpec | Kịch bản và kết quả |
| --- | --- |
| 2.22 · POS-23-S1/S2 | 55 lượt, 50 bệnh nhân, 45 buổi hoàn tất thường. Gửi lại mã lượt, nhiều nhiệm vụ và gián đoạn không làm tăng số hoàn tất. Chuyển một lượt từ chờ đo sang chờ phân giữ tổng 10. Tạm vắng hiển thị riêng. |
| 2.23 · POS-23-S3/S4 | 675 phút trên 45 lượt cho trung bình 15 phút. Người có mặt còn chờ giường lâu nhất 38 phút. Gộp khoảng trùng cho đúng 1.476/1.800 phút, tức 82%. Giảm khả dụng 20 phút cho mẫu số 1.780. Giữ giường cuối giảm số sẵn sàng về 0, giữ nguyên 7/9 đang điều trị. Thiếu lịch sử trả về chỉ số chưa xác định. |
| 4.29 · POS-19-S2/S3 | Kiểm trên cùng đầu vào giả, cùng thời hạn với hai chế độ ưu tiên. B có thể làm trọn thì chọn B–B–B. Khi buộc chia, chọn B–B–A, một lần đổi. Lịch xếp thật, mô phỏng và dự báo dùng cùng hàm đánh giá nhân viên. HTTP và chi tiết phương án hiển thị tiêu chí phụ, không hứa rằng mọi kết quả đều do người quen quyết định. |
| 4.34 · POS-23-S2/S3 | Lọc có mặt và đã vào hàng giường trước khi lấy thời gian lớn nhất, gồm lượt giữ giường chưa bắt đầu. Khi lọc một ngày cũ, số theo kỳ có thể bằng 0 trong khi hàng hiện tại vẫn có 10 lượt. |
| 5.22 · POS-23-S1/S4 | Tại PostgreSQL, giữa hai lần đọc trong một báo cáo, một giao dịch khác giữ một giường và đính chính kết thúc điều trị sang ngoài kỳ. Báo cáo đang đọc giữ nguyên hai chỉ số, lần tải sau giảm một giường trống và một buổi hoàn tất. Kiểm Excel có chỉ số mới và loại mã định danh. |
| 6.16 · POS-19-S3, POS-23-S4 | Phiên Điều phối nhận tiêu chí phụ, thông tin nhận trọn, số lần đổi và thời điểm tính. Phiên Chủ phòng khám xem báo cáo có cùng mốc máy chủ cho kỳ và phần hiện tại. Phiên làm việc chuyên trách Điều phối không được dùng trực tiếp API báo cáo. |
| 7.39 · POS-23-S1/S2/S4 | Chromium ở 320, 390, 768, 1024 và 1440 px. Hai phiên độc lập. Chọn ngày cũ, xem bảng chi tiết bằng bàn phím, quay lại tổng quan bằng cảm ứng, kiểm tra giảm chuyển động và chiều rộng. Phân 2 lượt đổi nhóm 2/1/2/4/1 thành 2/1/2/2/3, giường đang điều trị vẫn 1/9. |

## Lệnh và kết quả

- `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd run web:build` đạt. Vite còn cảnh báo chỉ thị `use client` từ React Router.
- `npm.cmd test` đạt 398/398 trên 57 tệp. Lần chạy tích hợp bị gián đoạn lâu và hết thời gian. Sau khi chạy lại `node node_modules/typescript/bin/tsc -p tsconfig.build.json` và `node --env-file=.env node_modules/vitest/vitest.mjs run tests/integration --maxWorkers=3`, đạt 146/146 trên 54 tệp. Không tăng giới hạn thời gian.
- `node --env-file=.env scripts/web-smoke.mjs` và `node --env-file=.env scripts/web-access-smoke.mjs` đạt. Đã kiểm 21 trang, đường dẫn, Excel, phân quyền, sáu vị trí, đổi trạm, JWT và SSE.
- `node --env-file=.env scripts/oc07-team-smoke.mjs` chạy từng lần với `--overview`, `--manual`, `--automatic`, `--background`, `--dispatch`, `--examining`, `--handoff` và không cờ đều đạt. Tái hiện riêng tổng quan bằng `npm.cmd run test:overview`.

## Các điểm đã sửa và giới hạn

- Lần chạy đầu đếm 14 lượt do trộn 4 lượt ca khác vào hàng hiện tại. Đã đồng bộ điều kiện ca và phiên giữ giường với Điều phối, không lọc mất lượt từng tiếp nhận trong kỳ. Khi không có lịch sử khả dụng thì không suy ngược từ số giường hôm nay. Bộ demo có sự kiện mở giường giả lập riêng.
- Mốc cập nhật là lúc đọc báo cáo. Chọn Tải lại để xem thay đổi sau đó. Tệp tổng hợp lấy số liệu tại lần xuất. Không đưa dữ liệu thử vào cơ sở vận hành.
- Chưa kiểm trên hai mạng thực, thiết bị di động vật lý, VPS hay UAT. Kiểm cùng đầu vào không thay thế kiểm tải tại phòng khám. Chưa làm tính công và vật tư.
