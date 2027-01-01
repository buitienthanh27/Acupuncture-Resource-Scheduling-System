# OC-07 · Giá máy riêng, bàn giao và đính chính qua ba kỳ

01/01/2027 · Bản làm việc sau [44f91d3](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/44f91d3f4039a3a8292903d775f4385fe50ae3bc). Chỉ sửa kịch bản thử và bằng chứng. PostgreSQL 18 tạm, web cục bộ, dữ liệu giả tách riêng từng bài. Giờ Việt Nam. Không dùng thiết bị, hồ sơ hoặc máy chủ phòng khám.

## 1.17 · Phân bổ theo thời gian thực

[Kiểm bảy lần thực hiện](../../../scripts/demo/handoff-values.mjs) đi qua cổng ghi hoàn tất, giao dịch PostgreSQL, báo cáo HTTP và tệp Excel. T1 là A, T2 là B, T3 là C. T4 chỉ ghi thay hoặc hỗ trợ. Đây là dữ kiện dựng ở đầu vào sổ giá. Kiểm bàn giao trên giao diện dùng bộ riêng.

| Chế độ | Đối chiếu | Kết quả thực tế khớp dự kiến (đồng) |
| --- | --- | --- |
| A | C → B → A → C, 3 lần đổi người, không chia hai phần cho C | C 33.334, B 33.334, A 33.333 |
| A | B làm hai pha, C giám sát, bắt đầu 23:59, hoàn tất sau 00:00 | B 50.001, C 50.000, giữ giá và chế độ v1 |
| C | Bắt đầu đúng 00:00, A làm 8 + 6 phút, B 12 phút, C 20 phút ở pha khác | A 90.000, giá và chế độ v2 |
| C | A 14 phút với hai khoảng dừng giao nhau, B 10 phút, C 2 phút | B 90.000 |
| C | A và B mỗi người 10 phút, C hoàn tất với 2 phút | Chờ đối chiếu 90.000 |
| C | A và B mỗi người 10 phút, B hoàn tất | B 90.000 |
| C | Thiếu căn cứ pha chính | Chờ đối chiếu 90.000 |

Tổng 650.002 = 470.002 đã phân bổ + 180.000 chưa phân bổ. A 123.333, B 263.335, C 83.334. Kiểm từng người, từng lần, từng đoạn, số phiên bản, danh sách người nhận tiền và số tiền. Người chỉ được gán, chuyển máy, vệ sinh hoặc ghi thay không hưởng phần phân bổ. Lệnh khi chưa hoàn tất không tạo dòng. Hai lệnh cùng nguồn chạy đồng thời và gửi lại cùng dữ liệu chỉ có một bản ghi. Đổi người hoặc đổi lượt trên cùng mã nguồn bị từ chối, bản gốc giữ nguyên.

Bài giá cũ trong Chrome kiểm thêm hai lệnh tranh cùng phiên bản (HTTP 200 và 409), lỗi giữa giao dịch, giữ giá khi sửa giờ qua mốc, sửa riêng có xác nhận, tải tệp, thu quyền và bốn tổ hợp hiển thị. Trang danh sách 96 dòng trả 80 + 16. Đo thăm dò 30.000 dòng trong giao dịch hoàn tác. Ghi mất 1.625 ms, chỉ mục 4.431.872 byte. Theo ngày 6 dòng, 5 khối so với 7.521 khi quét, 0,083 so với 3,87 ms. Theo nhóm 3 dòng, 6 khối so với 7.521, 0,017 so với 3,201 ms. Chưa dùng số đo cục bộ để kết luận ngưỡng 34C.

## 1.20 · W6–W9

- Hướng dẫn không có quyền riêng bị chặn. Sau khi cấp quyền và đăng nhập lại đúng vị trí, lệnh ghi thay phát lại giữ một nhật ký. Điều phối bị chặn khi sai người, bước, giờ, căn cứ hoặc thiếu lý do. Kiểm riêng người ghi và người trực tiếp. Bàn giao KTV qua Chrome giữ giường và mốc thực, chặn người cũ, chỉ người mới hoàn tất.
- Kiểm quyền chồng pha, một hoặc hai người, tiếp xúc giường và khoảng đệm thực. Khi đổi người giám sát hoặc rút cấu hình cặp, đề xuất cũ và sau làm mới đều không cho chèn. Giữ nguyên lần khám, giường và máy đang chạy.
- M08 trong [kịch bản giá máy](../../../scripts/demo/three-periods.mjs) có v1 12.000 và v2 15.000 từ ngày kế tiếp. Lệnh ghi giá với phiên bản cũ trả 409. Trước khi dùng không phát sinh giá trị. Đối chiếu khóa pha, máy, thời điểm chạy thật và phiên bản lưu. Mở lại báo cáo và xuất Excel trước, sau đính chính chỉ có một dòng máy và không chia cho nhân viên. Chặn Hướng dẫn đọc và xuất. Bài tích hợp riêng kiểm tạm dừng, đổi người giám sát, chạy lại, vệ sinh và không áp giá hồi tố cho máy đã nằm trong thủ thuật khi bắt đầu.
- W9 đối chiếu ba trường thủ thuật, mã nhân viên và giờ. Sau sửa ngày, ba xác nhận cũ phải kiểm lại, dữ liệu mới chờ xác nhận. Sai người, sai đợt, sai vị trí, thu quyền hoặc dùng bằng chứng kỳ khác bị chặn. Bài Chrome không có biên nhận vẫn chờ, kể cả khi đã tải tệp.

## 8.20 · Hai bộ ba kỳ

[Kiểm hồ sơ](../../../scripts/demo/compare-periods.mjs) và [so với giá](../../../scripts/demo/course-values.mjs) cho CF7-12. Mỗi bộ có bốn lượt, bảy pha và năm lần làm thủ thuật. Không thêm dịch vụ ngày vắng 14/12. Chuyển một Xoa bóp 80.000 đồng từ 00:01 ngày 19/12 về 23:59 ngày 18/12, giữ nguyên mã. Lệnh phát lại chỉ có một đính chính.

| Kỳ | Số lần trước → sau | Giá trị thủ thuật trước → sau | M08 tính riêng | Tệp |
| --- | --- | --- | --- | --- |
| 12–18/12/2026 | 1 → 2 | 80.000 → 160.000 | 0 | Xuất lại |
| 19–25/12/2026 | 2 → 1 | 160.000 → 80.000 | 0 | Xuất lại |
| 26/12/2026–01/01/2027 | 2 → 2 | 170.000 → 170.000 | 12.000 | Giữ nguyên |

Hai bộ giữ tổng tương ứng 410.000 và 422.000. Phần phân bổ thủ thuật vẫn 410.000. Báo cáo giá dùng phiên bản trước sửa bị từ chối khi xuất mới (409). Ba bản hồ sơ gốc vẫn tải lại đúng từng byte. Kiểm năm biên nhận thử mỗi bộ sau khi lưu và đọc lại, gồm ba bản đầu và hai bản thay thế. Đọc độc lập bằng openpyxl cả 15 tệp, đối chiếu mã, ngày, phiên bản, người nhận, dòng máy và tổng. Tệp hồ sơ theo kỳ tách khỏi tệp giá trị.

## Chạy lại và phạm vi

Dùng cơ sở dữ liệu thử riêng và bản dựng từ `npm run web:build`. Chạy từng lệnh không ghép dữ liệu từ các lần chạy. Đợt này dùng cụm PostgreSQL tạm và truyền biến kết nối trực tiếp thay cho tệp môi trường của máy.

- `npm run test:service-handoffs`, `npm run test:three-periods`, `npm run test:three-periods:machine`. Hai ca ba kỳ giữ đủ thời gian chờ vệ sinh, tranh giữ tạm, kiểm hết hạn, đối chiếu và xử lý thiết bị.
- `node scripts/oc07-service-values.mjs`, `node scripts/oc07-team-smoke.mjs --handoff --headed`. Với `node scripts/oc07-clinical-smoke.mjs --headed`, lần lượt thêm `--proxy-completion`, `--proxy-completion --guide-proxy`, `--insert-handoff`, `--insert-rule`, `--record-recheck --midnight --delivery-grants`.
- `npm test` đạt 675/675, 92 tệp. 42 ca tập trung nằm trong bộ này. `node --test scripts/demo/check-period-workbook.mjs` đạt 4/4. Riêng `tests/integration/oc07-web-access.test.ts` chạy chọn lọc 11 ca POS-20, POS-26, POS-28, POS-29, POS-31 và một ca POS-13/29 với `CLINICFLOW_WAIT_CLEAN=1`, tổng 12/12. Không tính các ca ngoài bộ lọc.
- Gói xem cục bộ `tmp/ClinicFlow-OC07-44f91d3-GiaMay-BanGiao.html` có 23 ảnh trình duyệt. ZIP cùng tên gồm báo cáo, 15 Excel và danh sách SHA-256. Không đưa ảnh, tệp sinh hoặc cơ sở dữ liệu vào Git.

Báo cáo HTML mở đủ 23 ảnh trong Chrome, không tràn ngang ở 1.440, 1.024, 390 và 320 px. Kiểm OpenSpec strict 12/12, schema intent-driven, doctor, quy trình 9/9, phạm vi 16/16, ESLint, kiến trúc, cú pháp 6 script, Prettier hai script mới và `git diff --check` đều đạt.

Giữ mở 1.17 cho ngưỡng 34C và tải tại đích, 1.20 cho đối chiếu G2 tại cơ sở, 8.20 cho mẫu đã ẩn danh và bằng chứng từ đầu nhận thật. Chưa chạy G5 toàn bộ hoặc kiểm phát hành trong đợt này.

Căn cứ tùy chỉnh từ [tệp 2, 03:55–05:05](../../requirements/oc07-2026-12-22/2.md), [tệp 5, 17:20–20:00 và 49:25–50:00](../../requirements/oc07-2026-12-22/5.md), W2, W6–W9, [ADR-0005](../../../openspec/changes/enable-multi-workstation-clinic-workflow/adr/0005-service-valuation.md) và POS-19–22, 26, 28, 29, 31. Đối chiếu [Điều 69 và 110 Luật Khám bệnh, chữa bệnh](https://xaydungchinhsach.chinhphu.vn/toan-van-luat-15-2023-qh15-kham-benh-chua-benh-119231127164453959.htm). Chỉ thử giá trị nội bộ, không dùng kết quả để tính lương, thu bệnh nhân hoặc quyết toán bảo hiểm.
