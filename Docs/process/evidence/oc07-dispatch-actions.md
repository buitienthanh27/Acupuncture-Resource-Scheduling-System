# OC-07 · Phân thủ công và tự động tại Điều phối

23/12/2026 · Mốc Git `6c218eb` trên `main` và thay đổi đang làm. Windows, Node.js 24, PostgreSQL 18 tách schema trong `clinicflow_test`, Chromium 159.0.8154.113. Chỉ dùng dữ liệu giả. [Thử trên localhost](../../../README.md#phân-thủ-công-và-tự-động).

## Kết quả theo yêu cầu

| Mục | Phép thử và kỳ vọng | Quan sát |
| --- | --- | --- |
| 4.45 · POS-28-S3/S4/S5, LAN-04-S6, POS-29-S10 | Đo xong khi hướng dẫn chưa hoàn tất, bàn giao giữa hai người, mở bản cũ, giao hướng dẫn muộn, thu hồi quyền kết hợp. | Khi đang hướng dẫn không có lựa chọn phân ngay, xem trước gán tay bị từ chối. Người cũ không hoàn tất thay. Khi đã giữ giường nhưng phát sinh hướng dẫn, chặn bắt đầu và giữ phiên. Thu hồi cặp sau khi phân ngăn chạy lịch cũ. Duyệt đồng thời chỉ giữ một nhóm 3 lượt, 2 lượt dự kiến vẫn trống. |
| 5.9 · LAN-01-S2, LAN-05-S2 | Hai vòng Auto cùng bộ dữ liệu, mất kết nối giữ khóa, tắt bình thường trong lúc ghi. | PostgreSQL từ chối chủ thứ hai. Sau mất kết nối, chủ cũ không lấy lại khóa và chủ mới kiểm được khóa. Tắt có kiểm soát trong lúc ghi nhật ký vẫn hoàn tất đúng một lần. Khởi động bất thường giữ nguyên lượt đã phân, phải xác nhận riêng. |
| 6.1 · LAN-01-S1/S2, phạm vi web cục bộ | Hai phiên nhận cùng lượt. Giữ khóa giường, xác nhận tiếp tục rồi đóng cả 4 phiên trước khi thả khóa. | API cùng nguồn đồng bộ được hai trạm. Khi đóng hết trình duyệt vẫn có tín hiệu nhắc đến hạn và hai lượt được giữ trong một lần ghi `DISPATCH_AUTO`. Cả hai chưa bắt đầu. Đây là phép thử vòng nền trên localhost. Hai mạng thực ở cơ sở chưa được kiểm chứng. |
| 6.23 · POS-01-S4, LAN-04-S7, POS-28-S3, POS-19-S5 | Hai trạm đổi chế độ, thu hồi quyền, bàn giao, thử dùng KTV khi bác sĩ đang khám. | Phiên cũ bị từ chối 401, đăng nhập lại thiếu quyền bị 403. Phiên B có quyền ghi đúng một lần, lưu trước/sau. Đổi chế độ không mở khóa sau sự cố. Gợi ý, phân tay và Auto đều chặn Kéo khi bác sĩ bận. Auto vẫn phân lượt Xoa bóp. |

## Tái hiện

Chạy trong thư mục dự án sau khi chuẩn bị môi trường theo README. Mỗi lệnh Chromium tự mở máy chủ tạm riêng và tự dọn dữ liệu sau khi kết thúc.

- `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd run web:build`, `npm.cmd test`. Đã qua kiểm tra kiến trúc, kiểu, build và 392/392 kiểm thử. Một lần chạy lại phát hiện phép thử in phiếu tìm nút khi hộp thoại chưa sẵn sàng. Đã chờ nút “Thử in lại” khả dụng, kiểm lại cả bộ và lặp riêng bài in 3/3 lần đạt. Vite còn cảnh báo chỉ thị `use client` của React Router.
- `npm.cmd run test:pg` lần đầu phát hiện ngắt giao dịch khi dừng Auto và một số bài vượt 5 giây khi máy chạy nhiều bộ cùng lúc. Đã sửa để chờ ghi khi dừng bình thường, vẫn kiểm khóa trước commit. Chạy lại `node --env-file=.env node_modules/vitest/vitest.mjs run tests/integration --maxWorkers=3` đạt 146/146 trên 54 tệp, giữ nguyên ngưỡng thời gian. Lệnh chuẩn `npm.cmd run test:pg` chạy lại độc lập cũng đạt 146/146.
- `node --env-file=.env scripts/oc07-team-smoke.mjs` với từng cờ `--manual`, `--automatic`, `--background` (gộp trong `npm.cmd run test:dispatch-actions`). Đã kiểm chọn G03, Bác sĩ mẫu B, bắt lý do khi phân tay, giữ nháp khi Escape, che hồ sơ khi mất kết nối, khôi phục đúng giường và lý do trong cùng phiên rồi bắt tính lại, chống gửi lặp, không chen lượt, không lấy giường bận, từ chối lựa chọn hoặc phiên bản thay đổi. Auto phân CF7-06 và CF7-07, bỏ qua lượt thiếu máy, chờ hướng dẫn hoặc chưa đo. F5 và chuyển lại Gợi ý không giải phóng giường đã giữ.
- Cùng script với `--examining`, `--dispatch`, `--handoff` và không truyền cờ. Kiểm 10 lượt, 3 trục lịch, khe 22 phút, tăng ca hai lần, phân đúng bác sĩ, bàn giao giữa hai KTV và cạnh tranh duyệt nhóm.
- `node --env-file=.env scripts/web-access-smoke.mjs` và `node --env-file=.env scripts/web-smoke.mjs`. Sáu vị trí, quyền mẫu và quyền riêng, JWT, CSRF, SSE, 21 trang, Excel, F5 và đăng xuất đều đạt.
- `node --env-file=.env scripts/oc07-clinical-smoke.mjs` với `--sequential` và `--recovery`. Đổi người khám, mất kết nối, đối chiếu nháp, lịch tuần tự, chờ bổ sung, báo sự cố, bác sĩ duyệt chạy lại và từ chối dùng khoảng chèn cũ đều đạt. Chạy lại không cờ, một người làm hai pha cùng giường, chặn kết thúc máy sớm rồi thu máy và đợi đủ thời gian vệ sinh trước khi trả giường.
- OpenSpec kiểm chặt toàn bộ đạt 12/12. Schema `intent-driven` hợp lệ, `openspec doctor` không có lỗi, `node scripts/check-process.mjs` đạt 9/9, `git diff --check` sạch.

## Giới hạn

Đã kiểm ngăn phân tay ở chiều rộng 320, 390, 768, 1024 và 1440 px, Escape, xác nhận, nút chờ, quyền bị giới hạn, phiên đồng thời, cảm ứng và giảm chuyển động mô phỏng ở vai trò di động. Chưa kiểm thiết bị di động vật lý, hai nhà mạng thật, mất điện thực tế, triển khai VPS hoặc UAT. Chưa xác nhận toàn bộ mô phỏng và dự báo dùng cùng cách xếp (4.29, 6.16), bổ sung chỉ định và đổi giường giữa chừng (4.40), hay toàn bộ ma trận tranh chấp trên dữ liệu cũ (5.27).
