# OC-07 · Giá dịch vụ và ba kỳ hồ sơ

Ngày 01/01/2027, bản làm việc trên [6e43f6b](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/6e43f6bb949ad95e95ef0074b333db776218013c) có bổ sung các bài kiểm. Dùng Chrome, HTTP, PostgreSQL 18 riêng trên máy và dữ liệu giả. Giữ nguyên mã nghiệp vụ. Đã dọn cụm thử. Chưa xác nhận giá thật, thiết bị, đầu nhận bên ngoài hoặc tải tại cơ sở.

## 8.20 và 1.20 · Một đợt CF7-12

[Diễn tập](../../../scripts/demo/three-periods.mjs) và [đối chiếu trước và sau](../../../scripts/demo/compare-periods.mjs) qua HTTP, PostgreSQL và đầu nhận tệp giả. Các lần diễn tập có mã khác nhau. Bảng dưới dùng lần kiểm có đối chiếu chi tiết theo người và theo mã thủ thuật. Ngày và giờ tại Việt Nam.

| Kỳ 7 ngày lịch | Ngày có mặt | Lần làm trước → sau | Giá trị trước → sau (đồng) | Tệp sử dụng sau sửa |
| --- | --- | ---: | ---: | --- |
| 12–18/12/2026 | 12, 18/12 | 1 → 2 | 80.000 → 160.000 | Kỳ 1 xuất lại |
| 19–25/12/2026 | 22/12 | 2 → 1 | 160.000 → 80.000 | Kỳ 2 xuất lại |
| 26/12/2026–01/01/2027 | 01/01 | 2 → 2 | 170.000 → 170.000 | Kỳ 3 gốc |
| Tổng | 4 lượt | 5 → 5 | 410.000 → 410.000 | Đổi 2 trong 3 kỳ |

- Chạy kiểm ngày 7 hai lần vẫn một kỳ. Ngày 14/12 vắng không phát sinh dịch vụ. Bảy pha tương ứng năm mã thực hiện, gồm bốn Xoa bóp 80.000 đồng và một Điện châm 90.000 đồng. Ba pha Điện châm chỉ tính một lần. Giữ nguyên lượt, đợt và giờ gốc. Không ghi ra viện.
- Một lần Xoa bóp của CF7-T1, mã bắt đầu bằng `6a724d55`, hoàn tất từ 00:01 ngày 19/12 về 23:59 ngày 18/12. Phiên bản 1 lên 2, chỉ một sự kiện đính chính khi gửi lặp. Đúng hai kỳ yêu cầu xuất lại. Tải bản trước giữ nguyên nhắc. W9 rút ba giá trị cũ, yêu cầu kiểm lại, ba trường ngày mới chờ nhập. Lệnh cũ bị từ chối.
- Đầu nhận cục bộ lưu và đọc lại đúng nội dung mới xác nhận từng bản. Sai bằng chứng bị từ chối. Năm tệp, năm xác nhận lưu thử, ba xác nhận W9 trước sửa. Đối chiếu thêm bằng openpyxl trên năm tệp nguyên bản, cùng một người và đợt, đúng ngày có mặt và năm mã duy nhất. Bốn mã còn lại giữ ngày, giờ và phiên bản. Tệp kỳ không có tiền. Các số tiền lấy từ báo cáo giá trị riêng của người có quyền.
- [Kiểm phân bổ](../../../scripts/demo/period-values.mjs) lần theo mã thực hiện, thủ thuật, người thực hiện hoặc giám sát máy, người nhận và tổng theo nhân viên ở từng kỳ. Chỉ áp dụng cho bộ thử A không bàn giao giữa pha. [Bài âm](../../../scripts/demo/check-period-workbook.mjs) tráo 80.000 và 90.000, tráo người, nhân ba người cùng ba pha hoặc tráo tổng theo người đều bị phát hiện dù tổng kỳ không đổi.

## 1.17 và 1.20 · Các ca giá độc lập

[Chrome và báo cáo](../../../scripts/oc07-service-values.mjs) dùng bộ dữ liệu khác CF7-12. Chủ phòng khám vào Báo cáo → Giá trị dịch vụ. Đối chiếu cả bảng giá, nhân viên và lịch sử. Ảnh tại 1440 × 900, 1024 × 768, 390 × 844 và 320 × 680. Mỗi kích thước chỉ có các tình huống được chụp tại kích thước đó.

- 5 dòng, 4 có giá, tổng đã xác định 200.000 đồng. Giá 0 được giữ. Hủy điền thiếu không đổi tiền. Xác nhận thêm 70.000 thành 270.000 đồng. Đính chính hai dòng giảm tổng về 250.000, có hai kỳ bị ảnh hưởng. Kiểm tệp giá 7 trang tính.
- Hai lệnh cùng xác nhận nhận HTTP 200 và 409. Phát lại không ghi trùng. Lỗi trong giao dịch không để lại chỉnh sửa dở dang. Tài khoản chỉ xem báo cáo ngày bị chặn khi đọc, xuất, xem trước và ghi giá. Kiểm cả bốn cấu hình hiển thị và các tab đang mở. Tải về chưa đủ để xóa nhắc.
- Mốc đổi giá riêng. Sửa giờ bắt đầu giữ 80.000 cho đến khi xác nhận sửa giá thành 90.000 đồng. Tổng tương ứng 340.000 rồi 350.000 đồng, giá gốc còn nguyên. Chế độ C hòa 10/10/2 giữ 80.000 chưa phân bổ.
- [Ca phục hồi riêng](../../../scripts/demo/restore-values.mjs) kiểm lần bắt đầu 23:59 theo A và 00:00 theo C cùng hoàn tất sau nửa đêm. Giá 81.001 chia 40.501 và 40.500, 92.000 theo người đủ điều kiện. Sau phục hồi, đọc lại hai lần cùng 173.001 đồng, phân bổ 132.501 và 40.500 đồng.
- Sửa bài tự kiểm từng bỏ qua phân trang vào đầu tháng. Khoảng 20/12/2026–01/01/2027 hiển thị 96 dòng, trang đầu 80, trang sau 16. Tổng 7.550.000 đồng gồm 95 thủ thuật và một công khám.
- Đo thăm dò 30.000 dòng trong giao dịch hoàn tác, ghi 1.842 ms, tổng dung lượng chỉ mục bảng 4.497.408 byte. EXPLAIN ANALYZE BUFFERS trả cùng số dòng với quét tuần tự. Theo ngày 6 dòng, 5 so với 7.521 khối, 0,072 so với 4,563 ms. Theo dịch vụ 3 dòng, 6 so với 7.521 khối, 0,025 so với 3,954 ms. Đây là số khối đệm đọc hoặc trúng và thời gian một lần đo local. Không kết luận ngưỡng 34C.

## Chạy lại và giới hạn

Đã dựng web một lần, dùng [cụm tạm](../../../scripts/demo/trial-database.mjs) và truyền cấu hình thử cho các tiến trình con. Lệnh tương đương trên máy có môi trường `clinicflow_test` cô lập đã cấu hình theo [README](../../../README.md).

```powershell
npm.cmd run web:build
node --env-file=.env scripts/oc07-service-values.mjs
node --test scripts/demo/check-period-workbook.mjs
node --env-file=.env scripts/oc07-shared-calendar.mjs --three-periods
node scripts/oc07-restore-drill.mjs
npm.cmd test
```

- 675/675 bài trong 92 tệp. Chạy riêng lại 42 bài về giá, ưu tiên nhân viên, quyền và hợp đồng. Không cộng trùng với bộ 675. Bốn bài PostgreSQL chọn theo POS-20, POS-31, POS-13/29 đạt, 55 bài ngoài bộ lọc không chạy trong lệnh này. Bốn bài Excel và đối chiếu đạt. Bài ba kỳ giữ thời gian đợi vệ sinh theo cấu hình.
- Báo cáo ngoại tuyến `tmp/ClinicFlow-OC07-6e43f6b-Gia-BaKy.html` có 17 ảnh Chrome của phần giá. ZIP cùng tên gồm báo cáo, ba tệp gốc, hai tệp xuất lại và mã kiểm tra. Hai bài độc lập. Ảnh giá không phải ảnh màn hình hồ sơ CF7-12.
- Giữ mở 1.17, 1.20, 8.20. Còn kiểm 34C trên môi trường đích, xác nhận quy trình với cơ sở và bằng chứng giao nhận thực tế. Không dùng dữ liệu giả trên phần mềm đang phục vụ người bệnh.

## Căn cứ

- [Ghi âm 2, 03:55–05:05](../../requirements/oc07-2026-12-22/2.md) về công khám, giá thủ thuật, máy. [Ghi âm 5, 17:20–20:00 và 49:25–50:00](../../requirements/oc07-2026-12-22/5.md) về công khám lặp và kỳ 7 ngày. Áp dụng quyết định W2, W8, W9, [1.17A và ADR-0005](../../../openspec/changes/enable-multi-workstation-clinic-workflow/adr/0005-service-valuation.md), POS-19-S3, POS-20–22, POS-26-S1/S2 và POS-31-S2.
- [Luật Khám bệnh, chữa bệnh 15/2023/QH15, Điều 69 và 110](https://xaydungchinhsach.chinhphu.vn/toan-van-luat-15-2023-qh15-kham-benh-chua-benh-119231127164453959.htm). Giữ bí mật hồ sơ. Các mức tiền trên là giả định nội bộ của bài thử, không dùng làm bảng giá thu bệnh nhân, tính lương hoặc thanh toán bảo hiểm.
