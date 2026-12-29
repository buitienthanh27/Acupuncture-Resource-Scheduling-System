# OC-07 · Hai trạm và gói kiểm thử local · 29/12/2026

[Phiếu chuẩn bị G6](oc07-94-local.md) · [Bảng điều phối và cách kiểm từng màn hình](oc07-dispatch-ux.md) · [73 mục còn mở](oc07-local-queue.md) · [Phục hồi bằng WAL](oc07-web-pitr.md)

## Phạm vi

Dữ liệu giả trên PostgreSQL 18 và phiên Chrome tách biệt trên một máy. Cổng thử chỉ trên máy phát triển. Không dùng dữ liệu cơ sở, không cấp quyền cho tài khoản thật. Các mốc 8.3, 8.16, 8.25 và 9.4 giữ trạng thái mở. Đối chiếu theo [nhóm G1–G4 đã duyệt](../oc07-gates-local.md) và các kịch bản dưới đây.

| Mục | Cách kiểm | Điều kiện đạt cục bộ |
| --- | --- | --- |
| 8.3 · LAN-05-S1/S4 | [Nâng cấp và đổi phiên](../../../scripts/oc07-station-smoke.mjs) với `--upgrade --renew --disconnect` | Nâng bản 26 lên 54 bảng. Đối chiếu dữ liệu cũ theo cột và số hàng. Thu hồi phiên cũ, kiểm không phát quyền ngầm trước khi cấp quyền thử. Lệnh từ tab sai phiên bản nhận 409, che dữ liệu và không tự gửi lại sau tải lại. Mất phản hồi sau ghi vẫn chỉ một FINISH_GUIDE trên đúng lượt, người nhận, bộ dữ liệu và mốc khôi phục. |
| 8.16 · LAN-03-S4 | [Máy dùng chung](../../../scripts/demo/shared-exit.mjs) | Kiểm lần ghi bị hủy và lần đã ghi nhưng mất phản hồi. Người sau không đọc được biên nhận hoặc gửi lại lệnh của người trước, cả hai nhận 404. Kiểm nội dung trang và hai kho lưu trữ web. Người ban đầu đối chiếu được kết quả. Chỉ một lần hoàn tất và một nhật ký. Phiên còn lại trên máy khác giữ hiệu lực. |
| 8.16 · LAN-04-S4 | [Hai bác sĩ](../../../scripts/demo/competing-reviews.mjs) | Tạo phiên bản thử 3, nạp lại danh sách từ máy chủ rồi cho hai bác sĩ cùng gửi duyệt và trả bổ sung. Một 200, một 409, phiên bản lên 4, đúng một nhật ký đúng người. Cả hai đọc lại. Gửi lại cùng khóa không phát sinh quyết định. Không sinh chỉ định hay giữ giường. Kiểm riêng cả hai cùng duyệt. |
| 8.25 · LAN-04-S6 | [Một giường trong phương án nhóm](../../../scripts/demo/one-bed-race.mjs) | Giữ lệnh xác nhận nhóm ba lượt trên đường truyền. Phiên thứ hai xem trước và ghi một lượt thủ công có lý do. Phát lại cùng khóa trả cùng kết quả. Lệnh nhóm và lần gửi lại nhận 409. Chỉ một phiên điều trị RESERVED, giữ kế hoạch và giữ thực cùng một giường và phiên. Không có pha bắt đầu, bốn lượt chưa giữ. Xem lại không ghi. |
| 9.4 · LAN-06-S1 | [Kiểm bàn giao](../../../scripts/web/local-handoff.mjs) và [kiểm sai lệch](../../../scripts/web/check-candidate.mjs) | Đối chiếu dấu giữ riêng của checks.json, đúng 17 bước và thứ tự, mã nguồn, lô migration, cấu trúc, danh mục tệp và nội dung gói gồm web, backend, mẫu Excel và công cụ phục hồi. Từ chối thiếu bước, sai dấu, gói hoặc danh mục khác, sai cấu trúc và đổi phạm vi. |

## Chạy lại

Dùng kho mã tin cậy, môi trường PostgreSQL thử theo README và Chrome. Chạy `npm run verify:local`. Ghi riêng đường dẫn cùng dấu SHA-256 mà lệnh in sau khi hoàn tất. Đối chiếu bằng `node scripts/web/local-handoff.mjs <thư-mục-đợt-kiểm> <dấu-đã-lưu>`. Không lấy lại dấu từ gói đang cần kiểm. Thư mục gốc phải có checks.json, inventory.json và candidate. Bản JSON trong tài liệu chỉ để truy vết. Dấu dùng đối chiếu nội dung khi có nguồn tin cậy, không thay thế chữ ký hay quyền phát hành.

G5 dừng khi mã thay đổi trong lúc chạy, kể cả khi từng bước kiểm đã đạt. Một lượt trung gian bị loại đúng vì giao diện còn được chỉnh. Mọi kết quả bên dưới chỉ áp dụng cho cây làm việc được ghi nhận ở lần kiểm cuối. Không dùng thời gian khi chạy song song để đánh giá tải tại cơ sở.

## Kết quả đợt kiểm cố định

- Ngày 29/12/2026, 09:14:00–09:24:58 giờ Việt Nam. [Dữ liệu kiểm đã lọc](oc07-stations-g6.json) ghi nhận **17/17** bước thành công, gồm 582/582 kiểm thử ứng dụng, 180/180 bài PostgreSQL và hai bài kiểm gói. Kiểm 39 migration. Dữ liệu 26 → 54 bảng được đối chiếu, ba phiên cũ bị thu hồi. Hai bác sĩ ghi trái chiều có đúng một quyết định được lưu. Hai quầy tranh giường có một lệnh thủ công thành công và hai lần từ chối bản cũ.
- Dấu SHA-256 của `checks.json` lưu tại thời điểm G5 hoàn tất là `ccf2128798a6f79e8893a89bedbfdecd6a46255630f040fd3394e4197dc79629`. Bản local gồm 375 tệp, 3.839.399 byte, dấu `ce18bad51d02e850613ee7e7c6be11f612c0e18e3f744fa8f064433d4ad868e0`. Chạy lại công cụ từ thư mục chính đối chiếu thành công. Dấu thử sai bị chặn bằng CHECKS_MISMATCH.
- G5 chạy trên bản chụp mã sau `f578262` có thay đổi chưa commit. Lúc sao chép đã đối chiếu cùng dấu với thư mục chính. Loại các lượt trung gian có thay đổi bản dựng, thiếu cấu hình thử hoặc không qua lint. Ở thư mục chính, agent khác đang tổ chức lại import, hook và quy tắc kiểm mã. Dấu trên chỉ áp dụng cho bản chụp đã kiểm. Khi chốt mã phát hành phải dựng và kiểm lại đúng mã được chọn.
- Kiểm riêng thư mục chính sau khi tổ chức lại hook và định dạng. Prettier, ESLint, kiểm kiến trúc, TypeScript, 582 bài ứng dụng, hai bài kiểm gói và bản dựng web đều đạt. Kiểm lại Chrome cho tranh một giường, 10 lượt, phân thủ công, Tự động, 36 lượt, bàn phím và cảm ứng. Vite có cảnh báo xử lý chỉ thị "use client" từ thư viện. Không thay đổi cấu hình để ẩn cảnh báo. Đã loại khỏi số liệu lượt Vitest chạy trùng với bản sao tạm.

## Còn chờ

- Chạy lại nâng cấp và khôi phục trên môi trường đích với bộ dữ liệu đã được phép. Đối chiếu hai trạm vật lý, sáu vị trí và hai mạng ngoài, ca mất kết nối và thay người, giờ, quyền, chính sách. Đối chiếu điều kiện của LAN-04-S7.
- Cơ sở cần duyệt bộ mẫu, tải, ngưỡng NFR và nghiệm thu người dùng. Vận hành cần xác nhận hạ tầng, quy trình sự cố, người phụ trách, quyền khôi phục và kết quả diễn tập trên máy đích.
- G6 cần xác định đúng gói phát hành và quyết định có nguồn, người duyệt, thời gian, điều kiện. Chưa cấp quyền triển khai hay bàn giao. Tiếp tục loại khỏi đợt đầu phần tính công, vật tư, QR, ảnh căn cước và Cloudinary.
