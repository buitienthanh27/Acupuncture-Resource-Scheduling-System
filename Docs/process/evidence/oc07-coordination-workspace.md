# OC-07 · Điều phối tại quầy và giao Hướng dẫn

## Phạm vi

- `/board` giữ sidebar, hợp đồng bảng điều phối, đánh giá lịch, dự báo và lệnh thực hiện. Dùng lại Drawer, Confirmation, AnimatedTabs của Radix, Feedback, hình giường, token và các hàm xác định mốc thời gian sẵn có. Không thêm phụ thuộc. Quá giờ và đã đọc cảnh báo vẫn cần người có quyền xử lý.
- `/worklist` giữ luồng 6 vị trí. 4.39, 7.44 nối giao và nhận Hướng dẫn. Trường đọc `guidanceDone` trong `GET /flow` của Điều phối được suy từ phân công đã hoàn tất. Ghi qua lệnh referral hiện hành. 7.45 vô hiệu hóa xác nhận phương án đã cũ, giữ nháp để người trực xem lại.
- [Đầu việc](../../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) · [Kịch bản](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) · [Cách thử](../../../README.md#sơ-đồ-giường-và-hướng-dẫn)

## Bố cục trên Chromium 159

`scripts/oc07-board-layout.mjs` đăng nhập quầy, đọc bộ 10 lượt từ PostgreSQL thử độc lập qua API. Phần thử mật độ thay phản hồi đọc trong trình duyệt bằng bản sao có 9 giường đang sử dụng, gồm giường vệ sinh, sự cố máy, quá giờ và hết nhận. Không ghi chín lượt giả vào hệ thống và không lấy cấu hình này để kết luận công suất.

| Khung trình duyệt | Lưới | Kết quả |
| --- | --- | --- |
| 1366×768, 1440×900, 1920×1080 | 3 × 3 | Cả 9 giường trong vùng nhìn, chênh chiều cao cuộn bằng 0 px, điểm sát đáy từng thẻ không bị lớp khác che |
| 1024×768 | 3 × 3 | Đủ 9 giường, không tràn ngang hoặc dọc |
| 768×1024 | 2 cột | Đủ 9 giường, hàng cuối còn một giường |
| 390×844, 320×680 | 1 cột | Cuộn trang theo chiều dọc, không tràn ngang hoặc cắt khung thẻ |

Đã thử tìm lượt thiếu chỉ định, đổi tab bằng phím mũi tên, danh sách và sơ đồ, lọc bàn khám, xem nhật ký, trả focus khi đóng, Tab và Escape trong hộp xác nhận, giảm chuyển động. Kiểm tra lý do không mang sang thao tác sau, modal bàn giao, báo hỏng và dừng buổi trên 390×844. Không gửi các lệnh có hậu quả bằng dữ liệu giả lập mật độ.

## Kiểm tra nhiều phiên

| Kịch bản | Kết quả |
| --- | --- |
| POS-28-S1 · `--guidance` | Hai lượt cùng người, đo theo phân công, không đề xuất trong khi hướng dẫn, gửi lại lệnh vẫn còn một lượt. Bàn giao khi đang mở xác nhận, ẩn việc cũ, máy chủ từ chối 404. Người mới nhận và hoàn tất, đóng tab, quầy thấy lượt chờ chưa có giường hay bước điều trị. |
| POS-28-S2 · `--room` | Hai phiên tranh giường duy nhất của phòng thử. Giao dịch sau gặp 409, đóng xác nhận cũ, giữ lý do và hiện giường khác. Lượt thua còn chờ, máy không đổi, số giường không tăng. |
| POS-29 · `--dispatch`, `--manual` | Lọc phòng, xem ba trục lịch, khe 22 phút cho gói 17 phút, tăng ca, kiểm bác sĩ cho bước Kéo, từ chối giường bận và giữ nháp khi mất mạng. |
| 7.44 · `--handoff`, `scripts/web-access-smoke.mjs` | Bàn giao KTV giữ giường và giờ thật, chỉ người mới được ghi. Đổi vị trí, giới hạn người nhận, đăng xuất, thu hồi phiên và SSE. |

Các cờ trên dùng `node --env-file=.env scripts/oc07-team-smoke.mjs` sau khi build. `npm.cmd run test:coordination` gom kiểm tra bố cục, `--guidance` và `--room`. Đã chạy từng lệnh riêng trên bản build cục bộ. TypeScript, ESLint và kiểm kiến trúc đạt. `npm.cmd test` đạt 411/411. PostgreSQL qua `tests/integration/oc07-web-access.test.ts` đạt 29/29. Chỉ dùng dữ liệu giả. Mô phỏng cảm ứng trên Chromium cục bộ, chưa thử điện thoại vật lý, Internet bên ngoài, Safari hay UAT phòng khám.
