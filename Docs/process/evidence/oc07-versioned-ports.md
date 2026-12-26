# OC-07 · 3.9 · Mẫu, đính chính kỳ và giá máy

Ngày kiểm 26/12/2026 trên nền `0fb2503`. Dữ liệu giả trong PostgreSQL thử cô lập. Phạm vi là hợp đồng giữa các miền và kiểm hồi quy hai màn hình đã có.

## Căn cứ

- [Bản trích 6, 08:50–10:55](../../requirements/oc07-2026-12-22/6.md) và Q98. Mẫu gợi ý theo nhóm bệnh. Bác sĩ quyết định và ký riêng nội dung thực tế.
- [Bản trích 5, 49:25–50:00](../../requirements/oc07-2026-12-22/5.md) và W2. Dùng quyết định đã đính chính về kỳ xuất cấu hình được. Sửa kỳ không tự đổi nhóm bệnh, chỉ định hay ra viện.
- [Bản trích 2, 03:55–05:05](../../requirements/oc07-2026-12-22/2.md), W8A, POS-20 và POS-31. Chỉ tính máy riêng khi có chứng cứ, máy chưa nằm trong giá thủ thuật và có giá riêng hiệu lực khi bắt đầu thật. Đây là giá trị dịch vụ nội bộ.
- Đã tra [Luật Khám bệnh, chữa bệnh hợp nhất](https://vanban.chinhphu.vn/?classid=0&docid=220829&pageid=27160) và [Quyết định 486/QĐ-BYT về quy trình kỹ thuật y học cổ truyền](https://bvyhctpy.yte.daklak.gov.vn/wp-content/uploads/2026/07/Quyet-dinh-486.2026-cua-BYT-dien-cham.pdf). Giữ nguồn chỉ định, căn cứ và lịch sử sửa. Kỳ xuất, giới hạn trên mẫu và giá máy là cấu hình của phòng khám. Không suy ra điều kiện thanh toán bảo hiểm từ các cấu hình này.

## Đối chiếu từng chức năng

| Kịch bản | Thao tác, quyền và điều kiện | Kết quả kiểm |
| --- | --- | --- |
| POS-25-S2 · Bàn khám | Bác sĩ được giao mở kết quả khám, áp dụng mẫu v2, thay thủ thuật, chọn mã kèm, ký riêng buổi hoặc đến hết đợt | Chrome chặn 4/3, cho ký 3 mục hợp lệ. Giữ nguồn v2, mã chính và kèm riêng. Lượt sau lấy đúng căn cứ theo phạm vi. Kiểm thử cổng đọc bản đã thu hồi, từ chối lệch nhóm, ID, phiên bản và mục không khả dụng |
| POS-26-S2 · Hồ sơ | Điều phối đính chính. Người nhận hồ sơ mở đối chiếu trước và sau ghi ra viện | Chrome kiểm bản cũ, người được giao, hai lần sửa và nhắc báo cáo ngày. Sau ra viện giữ người ghi, giờ, quyết định và số buổi. PostgreSQL kiểm cạnh tranh hai lệnh, một giao dịch thành công, một bị từ chối. Lỗi ghi nhật ký hoàn tác cả giao dịch |
| POS-26-S2 · Kỳ xuất | Kiểm chuyển ngày tới và lui qua 00 giờ Việt Nam, pha cuối và pha trước, hai loại phiên bản kỳ, đổi người, đợt, epoch | Dùng giờ hoàn tất toàn bộ lần thực hiện. Hai ngày theo thứ tự cũ và mới nằm trong `EXECUTION_CORRECT`, không thêm vào phản hồi hay SSE. Hàm đối chiếu lấy đúng các kỳ cũ bị ảnh hưởng. Đọc lại cùng bản giữ nguyên kết quả. Không ghi trạng thái đã gửi |
| POS-31-S1/S2 · Giá máy | Kiểm quyền riêng của Chủ và Quản trị, trạng thái bật, đổi vai trò, thu hồi, thiếu bằng chứng, lặp do bàn giao, dùng máy chưa kết thúc | Từ chối trước khi đọc dữ kiện nếu thiếu quyền hoặc tắt tính năng. Mỗi lần dùng hợp lệ ra một dòng riêng. Đã gồm trong giá thì bỏ qua. Thiếu giá khác giá 0. Sai ID máy, phiên bản, giờ hay dữ kiện xung đột đều bị loại hoặc từ chối. PostgreSQL kiểm biên hiệu lực và bảo toàn số nguyên lớn |

## Kiểm thử và ảnh

- Tiến độ OC-07 là 158/253. Kiểm tra OpenSpec gồm toàn bộ change, spec, schema `intent-driven`, doctor và đối chiếu mã yêu cầu với danh mục việc.

- `npm run typecheck`, `npm run lint` và `npm run web:build` đạt. Kiểm kiến trúc 5 tầng, 3 miền. Vite có cảnh báo về chỉ thị `use client` của thư viện.
- `npm test` đạt 476/476 trên 72 tệp sau khi cập nhật kiểm hồi quy 55 quyền gốc và quyền đọc giá riêng. `npm run test:pg` đạt 167/167 trên 57 tệp. Xem [kiểm cổng](../../../tests/unit/versioned-ports.test.ts), [mẫu](../../../tests/unit/order-templates.test.ts), [sửa qua nửa đêm](../../../tests/unit/execution.test.ts), [quyền](../../../tests/unit/identity.test.ts), [giao dịch](../../../tests/integration/execution-corrections.test.ts) và [truy vấn giá](../../../tests/integration/oc07-web-access.test.ts).
- Đo riêng PostgreSQL với cấu trúc tạm theo migration 061, 1.000 máy × 50 phiên bản, rollback sau đo. Nạp 50.000 dòng trong 5.384 ms. Dung lượng bảng 7.102.464 byte, chỉ mục 13.377.536 byte. `EXPLAIN (ANALYZE, BUFFERS)` dùng khóa chính `service_prices_pkey` cho 1 giá (0,126 ms, 2 khối trúng, đọc 1) và 200 giá (3,378 ms, 495 khối trúng, đọc 105). Đối chiếu đủ 200 số tiền. Không thêm chỉ mục. Đây là một lần đo cục bộ trên bảng tạm.
- Chạy [automation](../../../scripts/oc07-clinical-smoke.mjs) với `--headed` và lần lượt `--template-scope`, `--template-scope --course`, `--record-recheck`. Thư viện ngoài Git `ClinicFlow-OC07-39-review.html` gồm 8 tình huống × 1440×900, 1024×768, 390×844, 320×680. Đã giải mã cả 32 ảnh. Hai ảnh Hồ sơ minh họa sửa trong ngày. Chuyển kỳ và giá máy kiểm ở backend.

## Giới hạn và bước tiếp

Chưa mở API, màn hình mới hoặc sửa lược đồ. Dữ kiện dùng máy trong kiểm thử hợp đồng do bộ thử cung cấp. Truy vấn giá dùng PostgreSQL thật. Bước 4.37 nối danh sách kỳ và xác nhận tải. 4.42 nối tổng hợp giá máy. 5.24 kiểm cạnh tranh lúc xuất, 6.21 kiểm API và 7.46 kiểm trên trình duyệt. Chưa triển khai tính công hay vật tư.
