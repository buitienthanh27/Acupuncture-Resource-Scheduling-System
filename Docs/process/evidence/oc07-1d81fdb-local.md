# OC-07 · G5 và đối chiếu GitHub cho 9.4 · 29/12/2026

## Phạm vi đã kiểm

- [Commit 1d81fdb trên main](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/1d81fdb07cec1ceca814aef8ed2d7bfb2203f54c) đã đẩy lên GitHub. [Actions 52539446979](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/actions/runs/52539446979) kiểm thành công, bỏ qua triển khai. Chỉ dùng dữ liệu giả, không truy cập VPS hoặc thay đổi Transport.
- Chạy `npm run verify:local` từ 21:17:32 đến 21:40:01 giờ Việt Nam. Đủ **28/28** bước đúng thứ tự, cùng mã nguồn sạch trước và sau. [Biên bản G5 nguyên gốc](oc07-1d81fdb-checks.json) có trạng thái và thời gian từng bước.
- 592/592 bài ứng dụng, 181/181 bài PostgreSQL, 16/16 bài kiểm gói. Đã kiểm cấu trúc 54 bảng, nâng cấp, quyền từng trạm, ghi đồng thời, bàn giao, đăng xuất mất phản hồi, đính chính, ba kỳ và sao chép khi đổi ngày. Các phản hồi từ chối theo quyền, tranh chấp và lỗi mô phỏng được kiểm theo từng kịch bản.
- Chromium 159.0.8154.113 tạo 826 ảnh trong thư mục G5. Đã kiểm bộ xem riêng 112 ảnh cho 28 tình huống ở 1440×900, 1024×768, 390×844 và 320×680, gồm bàn phím và xem đúng kích thước. Ảnh và gói tạm để ngoài Git.

## 9.4 · LAN-06-S1

[Biên bản đối chiếu](oc07-1d81fdb-delivery.json) ghi mã commit, gói, dấu kiểm từng nhóm, kết quả kiểm sai và đối chiếu 73 mã còn mở. Kiểm SHA-256 của ZIP theo GitHub trước khi đọc hai tệp bên trong. Dùng trình nhận từ mã nguồn đã kiểm để đọc nội dung gói, không chạy mã tải về. Đóng gói đối chứng trên cùng commit sạch bằng `scripts/web/bundle-uat.mjs`, kiểm cả hai bằng `scripts/web/review-local.mjs`.

| Đối tượng | SHA-256 |
| --- | --- |
| checks.json | `6112b820bc7575f264856d2674135bac020f367ab593c69213b40a66f74ac282` |
| ZIP GitHub · 18152057329 | `8996fa114f4d80df44882aadcd3cb722e3bdfd72690c8c0a2a98547f2194b21b` |
| clinicflow.tar.gz trong ZIP | `31d0d205135fd27141d4f2918a836baeff10ee5669b563bb13baffb07d99d961` |
| Tệp nén đóng gói lại trên PC | `60e5d0c05e05f914406e4b1859c52222f6f9d5423e81f7ba8edef9bebcce7f28` |
| Danh sách nội dung chung | `fb2dbeb9b30f96b61ec8dc1978155ca01e674ffc7d53328facdcf3139c10b335` |

Hai tệp nén có dấu riêng. Tên, độ dài và SHA-256 của **381/381 tệp** bên trong trùng nhau và khớp G5, tổng 3.314.307 byte. Đã đối chiếu lô migration. Thử sai commit, sai dấu biên bản, sai dấu gói và gói cũ e5d1e4e đều bị chặn lần lượt với `WRONG_COMMIT`, `CHECKS_MISMATCH`, `DIGEST_MISMATCH` và `CANDIDATE_MISMATCH`.

**Giữ mở 9.4.** G6 chưa quyết định phát hành. Còn [bằng chứng tại cơ sở](oc07-local-queue.md#thứ-tự-tiếp-theo), cấu hình đích, tải theo ngưỡng được duyệt, kiểm mạng và thiết bị thật, UAT do đúng người thực hiện và phương án ứng phó trên môi trường đích. Không tự cắt chuyển hoặc mở CD.

## Sau commit · 8.22–8.24 · LAN-05-S6/S7

**Phạm vi phiên bản.** Phần này chỉ ở máy phát triển, chưa có trong gói 18152057329. Cần chạy G5 và đối chiếu gói mới nếu chọn bản sửa để bàn giao.

### Lỗi tái hiện và cách kiểm

Dùng schema PostgreSQL thử tách riêng, hai kết nối và đồng hồ mô phỏng trong tiến trình kiểm thử. Giữ nguyên giờ hệ điều hành. Bắt đầu chạy bù lúc 23:59:59 giờ Việt Nam ngày 03/01/2030, chuyển qua 00:00 trong khi tạo bản tạm. Trên mã gốc, cron gặp `BUSY` và tác vụ giữ khóa gặp `WRONG_GENERATION`. Ngày mới không có bản sao sau hai lần gọi.

- [Tác vụ định kỳ và chạy bù](../../../scripts/web/backup.mjs) cho phép [bộ luân phiên](../../../src/backend/infrastructure/repositories/identity/web-daily.ts) thử lại đúng một lần khi phát hiện chuyển sang ngày sau. Giữ khóa trên cùng kết nối, kiểm lại nguồn, đích, dung lượng và các bản đã có. Chỉ công bố sau xác minh. Xem [khóa theo phiên PostgreSQL 18](https://www.postgresql.org/docs/18/explicit-locking.html#ADVISORY-LOCKS).
- [Kiểm tích hợp](../../../tests/integration/oc07-midnight-backup.test.ts) cho kết quả còn ngày 02 và 04, không tạo giả ngày 03. Chạy lại trả `CURRENT`. Nếu đổi ngày khi đang kiểm bản đã có thì giữ 04 và 05. Nếu đổi ngày lần hai, lùi đồng hồ, bộ xác minh ném lỗi cùng tên hoặc nguồn chuyển sang cần rà soát thì dừng, không sinh thêm thế hệ. Các [kiểm thử cũ](../../../tests/unit/oc07-web-daily.test.ts) tiếp tục kiểm mất khóa, đích sai, tệp hỏng và bản giữ riêng.
- [Diễn tập phục hồi](../../../scripts/oc07-restore-drill.mjs) bằng `node scripts/oc07-restore-drill.mjs --pitr` đã tái hiện giao ngày khi đang xác minh bản cũ. Tiến trình cron trả `BUSY`, tác vụ chạy bù tạo một bản vật lý mới. Qua ba lần sao lưu giữ hai bản cuối, bản giữ lại từ ngày trước không đổi byte nào.

### Kết quả kiểm bản sửa trên máy phát triển

| Phạm vi | Kết quả |
| --- | --- |
| Kiểm kiểu, ESLint, kiến trúc, dựng web | Đạt. Bản dựng vẫn cảnh báo chỉ thị `use client` từ thư viện. |
| Ứng dụng, PostgreSQL, kiểm gói | 592/592, 182/182 và 16/16. Ba bài kiểm riêng của hai tệp sao lưu nằm trong các tổng này. |
| Bản phục hồi thứ nhất | Phát lại 6 đoạn WAL, 54 bảng, 20 dòng nhật ký, 8.936 ms. |
| Bản phục hồi thứ hai | Phát lại 3 đoạn WAL, 54 bảng, 20 dòng nhật ký, 7.868 ms. |
| Đối chiếu mốc | Cả hai đạt đúng điểm đặt tên, loại trừ lần ghi sau mốc. Từ chối WAL hỏng và sai nguồn. |

Hai bản lưu chiếm 348.173.160 byte. Thư mục diễn tập khi phục hồi hai bản được lấy mẫu ở 856.318.322 byte. Đây là số đo trên dữ liệu giả, chưa xác nhận RPO, RTO hay dung lượng sử dụng thực tế. Chưa kiểm mất điện trên VPS, SSD riêng hoặc bàn giao tại cơ sở. Giữ mở 8.22–8.24. Xem [phân loại các mục còn lại](oc07-local-queue.md#phân-loại-73-mục-theo-điều-kiện-còn-thiếu--29122026).
