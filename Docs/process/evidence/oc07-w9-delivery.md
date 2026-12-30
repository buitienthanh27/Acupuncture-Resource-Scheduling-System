# OC-07 · Quyền W9, tệp Excel theo kỳ và truy vấn báo cáo

Bản làm việc sau [f3e0604](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/f3e06046537fdcf769085eb396fbafe9d127eb90). Chỉ kiểm thử trên máy phát triển với dữ liệu giả. Không cấp quyền thật hay thay đổi VPS, Transport hoặc phần mềm đích.

## Quyết định và phạm vi

- [Tệp 2, 00:00–02:30](../../requirements/oc07-2026-12-22/2.md) về người kiêm nhiệm và phân công. [Tệp 5, 26:40–28:15, 30:00–32:30 và 56:10–57:30](../../requirements/oc07-2026-12-22/5.md) về nhập phần mềm cũ, ngày vắng, kỳ và xác nhận. Theo [W2, W5, W9](../../requirements/oc07-web-review.md) và hai quyết định bổ sung của chủ dự án, chỉ Hồ sơ được giao dùng W9 và tệp kỳ. Excel phục vụ đối chiếu nội bộ. Chưa có mẫu đích.
- [Điều 69 Luật Khám bệnh, chữa bệnh 15/2023/QH15](https://xaydungchinhsach.chinhphu.vn/toan-van-luat-15-2023-qh15-kham-benh-chua-benh-119231127164453959.htm) là căn cứ giới hạn tiếp cận và bảo mật hồ sơ. Chín quyền và định dạng tệp là lựa chọn của phòng khám. Việc xuất không thay đổi chẩn đoán, y lệnh, ngày thực hiện hay tình trạng ra viện.
- [POS-18-S4/S5, POS-26-S2/S3 và POS-32](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md). Không gộp W9 với quyền nhập lịch sử Excel, giấy, quyền xem Báo cáo ngày hoặc quyền ghi ra viện.

## Duyệt từng màn hình

Bộ duyệt gồm 38 ảnh của 9 cảnh. Các cảnh 01–07 trong Chrome dùng 1440 × 900, 1024 × 768, 390 × 844 và 320 × 680. Hai cảnh Báo cáo có thêm cỡ 768 px. Cỡ 320 bật giảm chuyển động. Thử bằng bàn phím và trình duyệt mô phỏng cảm ứng, chưa kiểm trên thiết bị tại cơ sở.

| Cảnh | Mở và thao tác | Kết quả mong đợi và quan sát được |
| --- | --- | --- |
| 01 | Hệ thống → Mẫu phân quyền → Tạo mẫu mới → Hồ sơ, tìm “Chép dữ liệu” | Có 6 ô trống, xem và xác nhận riêng cho thủ thuật, mã nhân viên, thời gian. Không sao chép ngầm các quyền này từ mẫu khác. |
| 02 | Cùng màn hình, tìm “Hồ sơ theo kỳ” | Ba ô xem kỳ, xuất Excel và tải tệp, mặc định tắt. Năm vị trí khác không có các lựa chọn này. |
| 03 | Tài khoản → Chỉnh sửa → Hồ sơ → Quyền cấp riêng | Mẫu chỉ giới hạn quyền. Bỏ xem thời gian khi đã chọn xác nhận thì hiện nhắc thiếu quyền. Không tự chọn thay. Khi có mẫu, cả mẫu và tài khoản phải cho phép. API chặn quyền sai vị trí. |
| 04 | Chuyển sang Hồ sơ, chọn đợt được giao → Sao chép dữ liệu | Tài khoản thử được chép thủ thuật, chép và đối chiếu giờ. Mã nhân viên bị ẩn. Người nhập tự đối chiếu ở phần mềm cũ trước khi xác nhận. Khi clipboard bị chặn có thể chép thủ công. |
| 05 | Hồ sơ được giao → Đối chiếu kỳ → Mở kỳ → Xuất Excel | Kiểm quyền xem, xuất và tải vì phản hồi xuất chứa tệp. Khóa xuất khi thiếu xác nhận nghiệp vụ. Tệp có trang đối chiếu và thông tin kỳ, tách ngày có mặt với giờ hoàn tất theo Việt Nam. Chỉ có mã và dữ kiện thuộc hợp đồng kỳ, không suy tên dịch vụ hoặc tự điền ngày vắng. |
| 06 | Chọn Tải lại tệp | Cần quyền xem và tải, kiểm lại phiên cấp tệp, người bệnh, đợt, phân công và phiên bản dữ liệu. Hai lần tải trùng từng byte, 1 tệp, 0 xác nhận lưu. Tải bản trước không xóa nhắc xuất lại. |
| 07 | Thử phản hồi tải lại bị thay nội dung | Chrome chặn tệp sai SHA-256, báo lỗi tại kỳ, giữ nút thử lại và trạng thái chờ. Đây là lỗi mô phỏng trong bài kiểm thử. |
| 08 | Báo cáo → Báo cáo ngày → Theo nhân viên | Hai lần thực hiện, ba phần tham gia. Lọc theo nhân viên giữ đủ người cùng làm, xem được từng khung giờ và xuất Excel. |
| 09 | Báo cáo → Bệnh nhân ra viện → Chờ ra viện | Lọc theo ngày hoàn thiện với hồ sơ đang chờ. Đổi sang Đã ra viện dùng ngày ra viện. Đúng đợt khi mở chi tiết và xuất hai trang tính. |

## Kiểm soát khi giao nhận

Chín quyền mới đều tắt trên tài khoản cũ. Chỉ cấp thủ công cho người làm việc ở vị trí Hồ sơ. Người kiêm nhiệm phải chuyển đúng vị trí. Cần quyền đọc chi tiết, trạm và phiên hợp lệ, bàn Hồ sơ riêng được bật và đúng một phân công hiện hành cho người bệnh và đợt. Lượt nhập bù không tạo quyền quản lý đợt. Không lấy phân công nhập nháp thay cho phân công hồ sơ.

Quyền xác nhận W9 chỉ có hiệu lực khi xem được cùng trường. Khi gửi lại phải đúng nguồn, phiên bản và ngày. Sau bàn giao, người cũ bị chặn. Không lưu nội dung clipboard. Đổi phiên không được dùng mã tệp phiên trước. Trình duyệt chỉ nhận tệp, không gọi xác nhận lưu. Chính sách web hiện từ chối bằng chứng do trình duyệt tự khai. Bằng chứng đầu nhận giả chỉ dùng trong bài kiểm đối chiếu.

## Báo cáo dữ liệu lớn

[Phép đo tái lập](../../../scripts/report-window-benchmark.mjs) dùng bảng tạm trên PostgreSQL cục bộ, 100.000 đợt, phiên và bước giả. Cùng ngày 30/03/2026, giờ Việt Nam. Đo thời gian thực thi SQL, không gồm mạng, dựng trang và Excel. Dùng EXPLAIN (ANALYZE, BUFFERS), trung vị 5 mẫu sau một lượt đọc. Dựng lại điều kiện và thứ tự phân trang trước 095 trên cùng phép chiếu. So khớp toàn bộ kết quả, gồm ca chuyển giờ qua nửa đêm theo hai hướng.

| Truy vấn | Số dòng | Trước → sau (ms) | Khối đọc local | Khối local trúng bộ đệm | Khối tạm đã ghi |
| --- | ---: | ---: | ---: | ---: | ---: |
| Tổng hợp ra viện theo giờ | 24 | 13,769 → 0,214 | 1.403 → 0 | 0 → 149 | 0 → 0 |
| Ra viện, bỏ qua 50 dòng, lấy 50 | 50 | 30,059 → 0,688 | 2.517 → 0 | 826 → 454 | 0 → 0 |
| Ngày, theo lần thực hiện | 288 | 494,349 → 18,821 | 5.332 → 1.782 | 2.819 → 4.953 | 6.925 → 0 |

- [095](../../../src/backend/infrastructure/database/migrations/095_report_windows.sql) thêm ba chỉ mục. Khóa thời điểm ra viện hoặc hoàn thiện và mã đợt dùng 3.768.320 byte. Giờ kết thúc gốc và mã phiên dùng 4.112.384 byte. Phiên có đính chính dùng 49.152 byte. Tổng 7.929.856 byte, khoảng 7,56 MiB trên dữ liệu thử.
- Chi phí chèn 1.000 dòng, một lượt đo mỗi bảng. Đợt 8,867 → 15,382 ms, phiên 14,817 → 16,646 ms, bước 30,600 → 33,470 ms. Không suy ra mức chịu tải hay thời gian khóa trên VPS từ bảng tạm. Trước nâng cấp thật cần đo chi phí tạo chỉ mục trên bản sao đủ lớn và bố trí thời gian bảo trì.
- [Truy vấn](../../../src/backend/infrastructure/repositories/clinical/reporting.ts) chọn ứng viên bằng ngày gốc và ngày đính chính rồi xét đủ pha trước khi xác định giờ kết thúc. Không lọc bỏ người đã bàn giao. Báo cáo ra viện tra chi tiết sau phân trang, giữ mốc ngày và thứ tự hiện có.

## Kiểm thử cục bộ

- 609/609 unit, HTTP và frontend. 183/183 PostgreSQL. Đạt kiểm kiểu, ESLint, ranh giới kiến trúc và dựng web. Trình đóng gói cảnh báo chỉ thị use client của Radix. Cài mới và nâng cấp cùng 54 bảng với 42 migration, kiểm rollback trên cơ sở thử. [094](../../../src/backend/infrastructure/database/migrations/094_record_delivery.sql) giữ nguyên quyền cũ.
- [Kiểm HTTPS](../../../tests/integration/oc07-web-access.test.ts) kiểm sai vị trí, chưa được giao, sai trường, sai phiên, thiếu quyền tải, gửi lại và bàn giao. [Chrome](../../../scripts/demo/record-recheck.mjs) kiểm cấp qua API quản trị, 28 ảnh, tệp lỗi và tải lại. Chạy lại 7.49 qua nửa đêm và 7.46 qua hai kỳ, gồm thu hồi quyền, mất phản hồi, mất mạng, kết nối lại và đính chính.
- [8.17 và POS-32](../../../scripts/demo/report-stations.mjs) chạy trên hai phiên trạm thử. Kiểm bộ lọc, ca bàn giao, tải Excel, cấu hình cũ, tắt tính năng trước SSE và thu hồi quyền trạm B trong khi trạm A giữ nguyên. Các biên nhận của báo cáo độc lập với xác nhận lưu tệp kỳ.
- [8.20 qua ba kỳ](../../../scripts/demo/compare-periods.mjs) đạt trên 4 lượt, 7 pha, 5 lần thực hiện. Kiểm ngày 7 hai lần và bỏ ngày vắng. Đính chính từ ngày 8 về ngày 7 rồi gửi lại chỉ làm hai kỳ cần xuất lại. Giữ cả 3 tệp gốc. W9 ngày cũ nhắc đối chiếu và ngày mới chờ nhập. Bài này dùng đầu nhận thử có bằng chứng giả, tách khỏi bài Chrome dùng Excel nội bộ chờ xác nhận.
- Lệnh kiểm bổ sung sau khi dựng web và cấu hình cơ sở dữ liệu thử biệt lập.

```powershell
npm run bench:reports
node --env-file=.env scripts/oc07-team-smoke.mjs --overview --headed
node --env-file=.env scripts/oc07-clinical-smoke.mjs --record-recheck --midnight --delivery-grants --headed
node --env-file=.env scripts/oc07-clinical-smoke.mjs --record-recheck --midnight --legacy-entry --headed
node --env-file=.env scripts/oc07-clinical-smoke.mjs --record-recheck --midnight --period-review --headed
node --env-file=.env scripts/oc07-shared-calendar.mjs --three-periods
```

## Còn chờ nghiệm thu

Chưa thử phần mềm cũ, chứng cứ lưu tại đầu nhận thật, máy quét, ảnh hay phần giá đã hoãn. Chưa chạy toàn bộ G5 hoặc phát hành. Giữ mở các mục ghép 1.14, 6.21, 7.46, 8.15 và 8.20. Đề nghị duyệt 7 cảnh và phạm vi cột Excel nội bộ trước khi đối chiếu mẫu đích đã ẩn danh.
