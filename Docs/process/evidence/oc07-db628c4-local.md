# OC-07 · Biên bản chuẩn bị 9.4 ngày 30/12/2026

**G5 local đã qua 28/28 bước. G6 chờ quyết định.** [Phạm vi đợt đầu](../oc07-first-release.md) · [Commit db628c4 trên main](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/db628c47d0c260461b9755f1587fb5e321447265) · [GitHub Actions 52706204419](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/actions/runs/52706204419).

## 9.4 · Đối chiếu bản sạch với GitHub

- [Biên bản gốc 28 bước](oc07-db628c4-checks.json) mất 23 phút 25 giây. Trước và sau lượt kiểm, HEAD trùng main đã đẩy và không có thay đổi nguồn. Dấu SHA-256 của biên bản là `a188d60088e3cf55b3543359314a0afafe7959f37d8b4adc1f63dd1005883b9c`. Chụp 872 ảnh thử trong thư mục cục bộ của G5. Tất cả các bước có mã thoát 0. Trong đó có 611 kiểm thử ứng dụng, 183 tích hợp PostgreSQL và 16 kiểm tra bản dựng, nhận gói và UAT.
- [Đối chiếu kỹ thuật](oc07-db628c4-delivery.json) giữa biên bản, gói dựng trên máy và artifact GitHub 18222117573. GitHub kiểm thành công, bước triển khai bỏ qua. Mỗi tệp nén có SHA riêng. Ba danh mục khớp 388 tệp, 3.399.092 byte với SHA-256 `662b324827c0cf72ea4b79d863a68c52016079d09d118a246426e7a9a0749e8b`, cùng lô migration `169172b22b626afe89530dd9e6d8dd9961bcdc863f1d5b6ab1c2346e49ad3a91`. Không chạy mã từ gói tải xuống.
- Bốn kiểm tra âm đều từ chối đúng trường hợp sai mã biên bản, sai commit, sai mã gói và lượt G5 chưa đủ bước. Giữ `releaseDecision: null`.
- [Lượt đầu bị gián đoạn](oc07-db628c4-interrupted-checks.json) tại bước 17. Playwright báo `Network.getResponseBody` khi đọc danh sách chờ duyệt sau reload, trước hai yêu cầu quyết định. Chạy lại từ bước 1 trên cùng commit sạch, không ghép kết quả. Trạm trả bổ sung thắng, trạm còn lại nhận 409. Hai bên đọc lại phiên bản 4, đúng một nhật ký, không ký hay phân giường.
- Kiểm riêng [đồng bộ Playwright](../../../scripts/demo/competing-reviews.mjs) sau mốc commit. Gắn yêu cầu GET vào tài liệu chính mới sau chuyển trang. Vẫn buộc hai trạm cùng gửi phiên bản 3, đúng một 200 và một 409, không tự thử lại quyết định. Ở lần kiểm riêng đầu, trạm duyệt thắng. Khi chạy lại trong Chrome có cửa sổ từ mã đã định dạng, trạm trả bổ sung thắng. Phần hỗ trợ kiểm thử, tách phạm vi và tài liệu mới nằm ngoài commit được đối chiếu.
- Kiểm sáu vị trí, bàn giao, máy dùng chung, tranh chấp phân giường, thu hồi và mất phản hồi. Hai trạm đọc KPI và hai báo cáo, đối chiếu 6 tệp Excel ở từng cặp phiên bản bảng/cấu hình 12/1, 13/2, 14/3. Đối chiếu 4 lượt, 7 công đoạn và 5 lần thực hiện qua ba kỳ. Gửi lặp bản sửa chỉ phát sinh một lần, hai kỳ cần xuất lại, giữ ba tệp gốc. W9 chặn 403 khi thu hồi trong lúc xác nhận và xóa biên nhận cũ khi đổi ngày.

## 8.11 và 8.12 · Phiên, sao lưu và phục hồi

[Bài thử](../../../scripts/oc07-restore-drill.mjs) chạy với `--load` trên cụm PostgreSQL tạm trên cùng PC, độc lập với CSDL G5. [Số đo và kiểm tra từng chặng](oc07-db628c4-stations.txt). Không khởi động lại dịch vụ trên VPS hoặc đụng đến Transport.

- 20 phiên HTTPS có SSE ở sáu vị trí, lượt đầu 20 mẫu p95 367 ms, lặp 120 mẫu p95 180 ms, trong lúc sao lưu 400 mẫu p95 202 ms. Không lỗi. Khóa một phiên, luồng dừng sau 10 ms tính cả giao dịch, 19 phiên còn hiệu lực.
- Với Chrome ở bước 16 của G5, tính từ lúc gửi PATCH thay quyền, API trả sau 21 ms. Hai trạm nhận sự kiện sau 743 và 449 ms, ẩn danh sách sau 748 và 458 ms. Ca kết nối lại mất 29 ms. Đây là các quan sát độc lập với số đo ngắt luồng phía trên.
- Đợt hỗn hợp báo cáo và cổng làm việc dùng mẫu nhỏ, 11 dòng trên bảng, 10 tài nguyên. p95 lặp và khi sao lưu lần lượt là 81/94 ms cho báo cáo ngày, 32/135 ms cho danh sách ra viện và 304/405 ms cho dự báo. Trạng thái dự báo vẫn là `UNCERTAIN`. Không đổi lịch, chỉ định hay chỗ giữ.
- Ghi trong lúc sao lưu có 40 lần tạo hồ sơ và 4 lần tiếp nhận thành công. Bốn yêu cầu phân giường có 2 phản hồi 200 và 2 phản hồi 409 do phiên bản cũ. Đếm riêng 409 dự kiến, không gộp vào lỗi của bài đọc. Đối chiếu số dòng và băm nội dung 54 bảng sau phục hồi khớp. Hai lệnh ghi dở khi dừng dịch vụ được hoàn tác.
- Giữ hai bản đã kiểm tra, không thay bản cũ khi thiếu dung lượng hoặc dữ liệu hỏng. Hai lần phục hồi mẫu nhỏ mất 9.014 ms và 8.160 ms. Đây là thời gian kỹ thuật trên máy phát triển, chưa gồm nghiệm thu quy trình phục hồi ở máy đích. Cả cặp bản giữ lại dùng 113.368.962 byte, vùng thử hai lần phục hồi ghi nhận 1.060.363.098 byte. Đây là các mẫu dung lượng, không phải giới hạn cấp phát.

## HTTP và giao diện trên dữ liệu lớn

[Chương trình đo](../../../scripts/oc07-report-load.mjs) · [sinh dữ liệu giả và kiểm liên kết](../../../scripts/demo/report-archive.mjs) · [số đo đầy đủ](oc07-db628c4-load.json).

- Windows x64, Ryzen 7 8845HS, 16 luồng, khoảng 15 GiB RAM, Node 24.21.0, PostgreSQL 18, Chrome 159.0.8154.113. Một PC, máy chủ loopback, schema thử tách biệt. Bài đo chạy trong lúc G5 chờ tiến trình ở bước 25. Không đại diện cho thiết bị thật hoặc mạng đích.
- 100.000 hồ sơ trong bộ đo, gồm một trường hợp bàn giao, 119 trường hợp nhập bù của ngày lọc và 99.880 trường hợp ở các ngày trước. Còn dữ liệu nền để sáu vị trí có việc. Giờ tạo khối chỉ để thử truy vấn, không dùng làm lịch điều trị. Đã kiểm liên kết bệnh nhân, đợt, lượt, chỉ định, lần thực hiện và bước tương ứng.
- 18 phiên HTTP gồm 16 phiên làm việc tại sáu vị trí và 2 phiên đọc báo cáo. Thêm hai ngữ cảnh Chrome độc lập, máy tính 1440 × 900 và giả lập cảm ứng 390 × 844 có giảm chuyển động. Mỗi đợt một màn thao tác trong khi ngữ cảnh kia gọi API bằng phiên của mình. Không tính lần đăng nhập, nạp KPI ban đầu, ảnh chụp hay luồng sự kiện thành mẫu mở tab.
- 84 đợt gồm một vòng đầu và 20 vòng lặp, mỗi vòng mở hai báo cáo ở hai kích thước. Kiểm 1.512 phản hồi HTTP, 84 lượt đọc nền và 84 lần mở tab. Không có lỗi ngoài dự kiến. Mỗi lần mở đều đối chiếu đủ mã và thứ tự 50 dòng đầu với phản hồi, không tràn ngang. Dữ liệu lọc có 120 bệnh nhân, 121 lần thực hiện, 122 phần tham gia, 119 đợt ra viện và một đợt chờ. Sau thử, phiên bản bảng và cấu hình, số lượt, chỉ định, phiên điều trị và chỗ giữ đều không đổi.
- Trong 29,73 giây đo theo đợt kể cả kiểm tra và chụp ảnh, tiến trình Node dùng 15,09 giây CPU và RSS cao nhất lấy mẫu là 389 MiB. Bao gồm mã đo lẫn máy chủ, chưa cộng Chrome hoặc PostgreSQL. Schema thử ghi nhận 298.835.968 byte gồm bảng và chỉ mục. Không nội suy nhu cầu VPS từ RSS này.

Đơn vị ms. HTTP từ khi gọi tới khi đọc xong JSON. Giao diện tính từ lúc bắt đầu thao tác Playwright tới khi có phản hồi, hàng đầu hiển thị và qua hai khung hình. Lần đầu tính sau khi đăng nhập, không phải thời gian khởi động trình duyệt. Các phân vị tính riêng cho lượt lặp theo thứ hạng gần trên.

| Luồng | Mẫu đầu | Cao nhất vòng đầu | Số mẫu lặp | p50 lặp | p95 lặp | Cao nhất lặp |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| HTTP · Công việc được giao | 40 | 519,89 | 800 | 37,5 | 59,58 | 91,43 |
| HTTP · Tìm bệnh nhân | 12 | 792,62 | 240 | 313 | 357,35 | 407,24 |
| HTTP · Điều phối | 12 | 819,78 | 240 | 268,88 | 310,75 | 462,03 |
| HTTP · Báo cáo ngày | 2 | 164,63 | 40 | 56 | 69,79 | 80,35 |
| HTTP · Hồ sơ ra viện | 2 | 53,07 | 40 | 34,33 | 41,95 | 161,25 |
| HTTP · Chi tiết đợt | 2 | 398,78 | 40 | 79,15 | 95,02 | 185,64 |
| HTTP · KPI | 2 | 272,72 | 40 | 185,55 | 221,27 | 223,27 |
| Phiên nền · Ngày | 2 | 378,25 | 40 | 62,63 | 75,84 | 87,61 |
| Phiên nền · Ra viện | 2 | 57,97 | 40 | 40,73 | 52,73 | 81,67 |
| Chrome máy tính · Ngày | 1 | 645,27 | 20 | 121,79 | 134 | 143,44 |
| Chrome máy tính · Ra viện | 1 | 132,48 | 20 | 103,45 | 121,11 | 149,08 |
| Chrome cảm ứng · Ngày | 1 | 150,57 | 20 | 99,83 | 113,63 | 142,26 |
| Chrome cảm ứng · Ra viện | 1 | 143,13 | 20 | 96,09 | 111,39 | 111,78 |

### Tra cứu sau khi nạp khối lớn

[Đối chứng riêng](oc07-db628c4-maintained.json) dùng schema mới cùng quy mô. [Phép kiểm](../../../scripts/demo/lookup-after-load.mjs) lấy SQL tham số hóa từ chính `PgPatientIdentities.directory`, theo luồng tra cứu Tiếp nhận. Chạy `EXPLAIN (ANALYZE, BUFFERS, TIMING OFF)` 5 lần cho mỗi mã, trước và sau `VACUUM (ANALYZE)` chỉ trên bảng bệnh nhân giả. So khớp từng kết quả trước và sau. Không ghi mã, tham số, định danh phiên hoặc dữ liệu trả về vào biên bản.

| Trung vị theo mã thử | Sau nạp và ANALYZE | Sau bảo trì | Khối hit trước → sau |
| --- | ---: | ---: | ---: |
| 1 | 151,982 ms | 1,289 ms | 1.451 → 107 |
| 2 | 148,323 ms | 0,958 ms | 1.451 → 112 |
| 3 | 148,625 ms | 0,986 ms | 1.451 → 118 |

Cả ba kế hoạch trung vị đều có 0 khối đọc mới. Trước bảo trì PostgreSQL quét tuần tự `patients`, sau đó dùng lại các chỉ mục có sẵn cho mã, tên và điện thoại. Kết quả này chưa tách riêng tác động của từng thao tác bên trong VACUUM, thống kê hay bộ nhớ đệm.

Đo lại cùng kịch bản 84 đợt khi G5 sang bước 26, không có lỗi. Với 240 lần tra cứu lặp mỗi lượt, p95 HTTP giảm từ 357,35 xuống 71,71 ms. p95 lượt lặp của điều phối còn 264,62 ms, KPI còn 214,84 ms. Mở báo cáo ngày và ra viện còn 129,66/119,21 ms trên máy tính, 107,16/104,54 ms trên màn nhỏ. Hai lần đo dùng cùng cấu hình tải, khác schema và trạng thái máy. Chỉ nên dùng chênh lệch để điều tra, chưa suy rộng thành mức cải thiện được bảo đảm.

**Khi thử chuyển dữ liệu lớn**, đo tra cứu ngay sau nạp và sau khi tiến trình bảo trì hoàn tất. Kiểm thời điểm autovacuum, autoanalyze và kế hoạch thực thi ở môi trường thử đích. Ghi số dòng, khối đọc và p95 ở cả hai thời điểm trước khi cân nhắc thay đổi cấu hình hay chỉ mục. Chưa sửa SQL ứng dụng, migration hoặc lịch bảo trì. Không chạy bảo trì trên VPS.

## Chạy lại và giới hạn

Trên máy local đã chuẩn bị theo [README](../../../README.md) với `clinicflow_test`, PostgreSQL 18 và Chrome, đặt `CLINICFLOW_DB_PORT` đúng cụm thử. Chạy G5 trên cây sạch của bản cần kiểm, lưu dấu vân tay được in cuối lượt. Dùng [công cụ so gói](../../../scripts/web/review-local.mjs) trong bản mã tin cậy. Công cụ so gói không thực thi mã tải về.

```powershell
npm run verify:local
node scripts/oc07-restore-drill.mjs --load
```

Các công cụ dưới đây được bổ sung sau mốc G5. Khi thử tải kèm Chrome, dùng thư mục ảnh khác nhau để giữ hai lần đo. Tùy chọn `--small` dùng 120 hồ sơ để kiểm đường chạy. Tùy chọn `--maintained` chỉ chạy trên khối lớn và có bảo trì riêng trong schema thử vừa tạo.

```powershell
npm run review:scope
$env:CLINICFLOW_SHOTS = 'tmp/bao-cao-sau-nap'
npm run bench:reports:web -- --headed
$env:CLINICFLOW_SHOTS = 'tmp/bao-cao-sau-bao-tri'
npm run bench:reports:web -- --headed --maintained
Remove-Item Env:CLINICFLOW_SHOTS
```

### Kiểm công cụ sau khi chốt biên bản

- Đã qua 5/5 kiểm thử phân loại, đối chiếu 73 mã, kiểm cú pháp và Prettier cho sáu tệp kiểm thử, 9/9 bước quy trình gồm OpenSpec strict, schema và doctor.
- Hai lượt 100.000 và ca 120 hồ sơ chạy trực tiếp bằng Node từ bản thử trong thư mục tạm để giữ nguồn G5 sạch. Đã so khớp toàn bộ mã với tệp đưa vào dự án sau khi điều chỉnh đường dẫn tương đối và định dạng Prettier. Đã kiểm đường dẫn import. Lần chạy bổ sung qua lệnh npm mới với --small chưa khởi chạy vì hệ thống phê duyệt tự động báo hết credit. Không tính lần này vào kết quả đo. Cụm PostgreSQL thử 55441 đã dừng sau khi xác minh không còn phiên dùng.

## Điều kiện còn thiếu cho 9.4

- [37 mã cần bằng chứng](../oc07-first-release.md) còn phụ thuộc thiết bị, mẫu, đầu nhận, chữ ký hoặc môi trường đích. Thiếu đối chiếu W9 và hồ sơ qua ba kỳ trên hệ thống thật có thể gây nhầm trạng thái bên nhận. Phụ trách Hồ sơ đối chiếu theo từng trường và phiên bản.
- Chủ phòng khám chốt tải cao điểm và chủ trì G2. Sáu vị trí thực hiện UAT có ghi nhận riêng. Vận hành kiểm G3, chứng thư, sao lưu, phục hồi và hoàn tác sau ghi mới trên hạ tầng riêng. Chưa đủ căn cứ cho cấu hình VPS, chất lượng mạng thật hoặc thời gian phục hồi tại cơ sở.
- Áp dụng [LAN-06-S1/S3](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md) và [phiếu 1.2A, 1.6A](oc07-gates-trial.md). Giữ mở 9.4–9.6, không tự công nhận G6 hoặc triển khai.
