# OC-07 · Bàn giao công đoạn và phân theo nhóm

23/12/2026 · Bản làm việc trên main, nền e9f2b2c. Windows, PostgreSQL 18, Chromium 159.0.8154.113. Mỗi kịch bản dùng schema thử riêng, người bệnh và nhân sự giả. Trình duyệt dùng các phiên độc lập trên cùng máy.

## Kết quả kiểm tra chính

| Kịch bản | Kiểm tra và kết quả |
|---|---|
| 7.15 · POS-04-S1, S2 | CF7-04 ở G01 đang được A thực hiện. B không đọc hoặc xác nhận được trước khi nhận. A báo, Điều phối nhận và bàn giao với lý do. B nhận qua SSE, giữ mã bước, giường, giờ bắt đầu và hạn kiểm tra. A mất nút, đọc và ghi bị từ chối với cả phiên bản cũ và mới. B hoàn tất và giường chuyển sang vệ sinh. |
| 7.51 · POS-28-S5, S6 | Hai phiên Điều phối 1440×900 và 1024×768 mở cùng nhóm gồm ba người có ba giường, ba KTV riêng. Xác nhận đồng thời cho một kết quả HTTP 200 và một 409 STALE_REVISION. Gửi lại khóa của lệnh thắng trả cùng biên nhận. Chỉ có ba lượt RESERVED, toàn bộ bước PLANNED, không tự bắt đầu, không tạo hướng dẫn và không giữ hai lượt dự kiến sau. |
| POS-04-S6, S7 và POS-23-S7 | So sánh cùng mã bước giữa KTV và Điều phối. Kết thúc thiết lập sớm trong ca thử làm giờ máy thực tế sớm hơn kế hoạch. Giữ giờ kế hoạch riêng, lấy hạn bằng giờ bắt đầu thật cộng thời lượng bước. Tải lại khi hai bước cùng chạy vẫn khớp hai bộ mốc. G01 quá giờ vẫn hiện đang điều trị. |
| POS-03-S4 | Chọn một mã từ vùng gợi ý, áp dụng mẫu, xác nhận trường gói đã thu gọn, mở điều chỉnh và so mã gói. Thay thủ thuật hoặc nhóm phải chọn lại kết hợp. Có xác nhận đo mà chưa nhập trị số hiển thị đúng trạng thái. Không tự lấy căn cứ của lượt cũ để ký. |

## Tái hiện

- `npm.cmd run test:team` chạy hai ca trên. Để thao tác thủ công, dùng [hướng dẫn web nhóm](../../../README.md#thử-bàn-giao-và-phân-nhóm). Ca phân nhóm cố ý có năm lượt sẵn sàng, ba KTV đang rảnh và một người đang điều trị. Bộ giải trả CANDIDATE_LIMIT trong ca mẫu. Ba lượt là phương án khả thi tìm được, chưa chứng minh tối ưu toàn cục.
- `npm.cmd run test:clinical` gồm ba lần chạy scripts/oc07-clinical-smoke.mjs với --sequential, --recovery và không cờ. Kiểm các cỡ 1440, 1024, 390, 320 px. Kiểm giờ sớm bằng thao tác thực trên dữ liệu thử, vẫn chờ đủ đệm và thời gian vệ sinh.
- Hồi quy bằng `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd test`, `npm.cmd run test:pg` và `node --env-file=.env scripts/web-access-smoke.mjs`. Ca PostgreSQL phát hiện bộ lọc nhật ký loại mất trường early. Đã bổ sung trường vào danh sách cho phép và giữ kiểm tra cả lý do và cờ.

## Kết quả hồi quy

- Đạt 389/389 kiểm thử đơn vị, HTTP và giao diện trong 56 tệp, 144/144 kiểm thử PostgreSQL trong 54 tệp. TypeScript, ESLint, kiểm tra kiến trúc và build đều qua.
- Chromium chạy đạt hai ca web nhóm, ba luồng lâm sàng (kết hợp, tuần tự, phục hồi), kiểm quyền nhiều phiên và kiểm tra 21 trang bằng scripts/web-smoke.mjs. Đã chạy lại tuần tự, phục hồi, hai ca nhóm, kiểm quyền và 21 trang sau khi đưa giường đang điều trị vào dữ liệu thử chung.
- OpenSpec kiểm tra nghiêm ngặt đạt, schema intent-driven hợp lệ, doctor báo healthy, 9 kiểm tra quy trình đạt. Bản web nhóm trên máy thử trả HTTP 200 tại /login.

## Phạm vi còn lại

Đã kiểm tình huống duyệt nhóm của 7.51. Chưa đóng toàn bộ 7.51 vì còn các ca riêng với khe ngắn, giờ cá nhân trong ca kéo dài, thủ thuật cần bác sĩ trực tiếp và bộ dữ liệu đủ mười lượt. Chưa thử hai điện thoại vật lý, mạng tại cơ sở hay UAT. Không mở tính công và vật tư.
