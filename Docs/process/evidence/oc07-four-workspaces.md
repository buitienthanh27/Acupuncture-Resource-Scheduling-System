# OC-07 · Bàn khám, Bảng điều phối, Lịch tài nguyên và Thực hiện thủ thuật

23/12/2026 · Bản làm việc trên main, nền e9f2b2c. Kiểm cục bộ trên Windows, PostgreSQL 18 và Chromium 159.0.8154.113. Toàn bộ dữ liệu kiểm là giả, mỗi kịch bản web khởi tạo môi trường riêng và đóng khi kết thúc.

## Phạm vi đã kiểm

| Màn hình | Việc kiểm và kết quả |
|---|---|
| Bàn khám · 7.13 | Phân biệt lần đầu với lượt có lịch sử hoàn tất. Thử xác nhận đã đo không điền hai trị số, trả bàn chờ bổ sung và ký. Mẫu Vai gáy đưa đúng gói theo phiên bản và thứ tự. Chưa tự chọn mã bệnh hay duyệt chồng. Đổi nhóm hoặc bỏ Cứu trong ngăn điều chỉnh làm mất lựa chọn kết hợp. Mất mạng ẩn dữ liệu, cùng phiên khôi phục nháp và phải chọn lại cặp. |
| Bảng điều phối · 7.51 một phần | Năm bộ lọc, sơ đồ chín giường, giữ phòng và lượt qua các tab. Xác nhận một lượt có hai thủ thuật cùng người. Khi một phiên đã ghi thì bản cũ bị từ chối, không nhân đôi lượt. |
| Lịch tài nguyên · 7.51 một phần | Kiểm ba trục giường, nhân viên, máy, các mức 5, 15 và 30 phút, mở ngăn khoảng trống và chi tiết. Hai công đoạn nằm trên hai hàng cùng tài nguyên khi có khoảng giao. Xem phương án chưa giữ giường. |
| Kỹ thuật viên · 7.15 một phần | Bước chưa sẵn sàng chỉ hiện trong tiến độ. Dùng cảm ứng giả lập, bắt đầu từng bước sau đệm thực. Tải lại khi máy và Cứu đang chạy, đối chiếu hai bộ mốc bắt đầu và đến hạn từ máy chủ. Máy chưa thể kết thúc khi phần chèn còn chạy. Kiểm trả giường sau vệ sinh. |
| Báo tình huống · 7.16 | Gửi báo cáo máy, nhận ở phiên Điều phối qua SSE, so sánh từng pha, người, giường và trạng thái trước và sau. Chặn báo trùng, báo cho bước của người khác, KTV nhận báo cáo, tự dừng cả lượt, tự chuyển người và Điều phối nhận lặp. Báo sai lệch thời gian trước khi kết thúc, sau khi vệ sinh vẫn nhận được và giường giữ trạng thái sẵn sàng. |

## Cách tái hiện

- Chạy `npm run test:clinical` trên máy đã cấu hình web local. Đợt kiểm này dùng `npm run web:build` và chạy riêng `node --env-file=.env scripts/oc07-clinical-smoke.mjs` với `--sequential`, `--recovery` và không cờ. Kiểm kích thước 1440×900, 1024×768, 390×844, 320×680, không tràn ngang khung. Lịch có cuộn riêng. Có kiểm giảm chuyển động, phím Escape và thao tác chạm.
- Phát hiện thông báo chặn thao tác chạy lại máy. Đã đổi vị trí thông báo trong không gian khám, điều phối và KTV. Ca phục hồi kiểm điểm giữa nút nhận tương tác ở 390 px rồi chạy lại sau duyệt. Máy không được dùng lại khoảng chèn trước khi tạm dừng.
- `node --env-file=.env scripts/web-access-smoke.mjs` kiểm người nhận nhắc đúng phạm vi, phân quyền sáu vị trí, đổi quyền và phiên. `node --env-file=.env scripts/web-smoke.mjs` kiểm hồi quy 21 trang. Cả hai đạt.
- `npm run typecheck`, `npm run lint` và kiểm kiến trúc đạt. `npm test` đạt 389 ca, gồm kiểm quá giờ chỉ nhắc, chuyển lượt xem và ẩn thao tác thiếu quyền. `npm run test:pg` đạt 144 ca. Bản dựng web thành công, Vite cảnh báo chỉ thị `use client` của React Router.
- Không có migration. Báo cáo gắn với công đoạn trong `treatment_sessions.dispatch_explanation.workIssues`. Ghi có khóa, kiểm phiên bản, quyền và phạm vi, dùng nhật ký cùng giao dịch. Nhận báo cáo chỉ ghi nhận người nhận và thời điểm. Tạm dừng máy, dừng hẳn và bàn giao có lệnh và điều kiện riêng.

## Kiểm quy trình

- `openspec validate --all --strict --json --no-interactive` đạt cả 7 change và 5 spec. `openspec schema validate intent-driven --json` hợp lệ và `openspec doctor --json` báo healthy.
- `node scripts/check-process.mjs` đạt 9 kiểm tra. `git diff --check` đạt. Mục 7.16 đã đủ bằng chứng, tiến độ OC-07 là 80/250.

## Giới hạn

Giữ mở 7.12, 7.15 và 7.51. Chưa nghiệm thu bàn giao trong lúc có nháp khám, bàn giao thực trên hai máy KTV, đồng duyệt nhiều lượt, ca tăng giờ và khe ngắn trên trình duyệt. Chưa kiểm thiết bị cầm tay vật lý hoặc UAT tại phòng khám. Không triển khai nhận dạng giọng nói, kéo thả sửa lịch hay tự sửa giờ thực hiện. Không mở phần tính công hoặc vật tư.
