# OC-07 · Đối chiếu bản bàn giao và phục hồi trên máy thử

[Commit đã đẩy lên main](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/899cc621d436f34cd86991b9cfd970d9fbe74e4e) · [Danh sách còn mở](oc07-local-queue.md) · [Điều kiện G1–G4](../oc07-gates-local.md)

Ngày 29/12/2026. Chỉ dùng dữ liệu giả và PostgreSQL 18 trên loopback. Phần A kiểm đúng mã đã đẩy. Phần B kiểm thay đổi sau commit, chưa phát hành. Các ca không thay quyền, chỉ định hay dữ liệu người dùng thật.

## A · Bản sạch 899cc62

- G5 từ 19:01:26 đến 19:12:08 giờ Việt Nam. [18/18 bước](oc07-899cc62-checks.json) trên mã sạch. Gồm 592 kiểm thử ứng dụng, 181 PostgreSQL, 13 kiểm gói và 406 ảnh tự động. Đã so 40 migration, 26 bảng trước nâng cấp, 54 bảng sau nâng cấp. Chrome 159 chạy luồng sáu vị trí, tranh một giường, hai bác sĩ duyệt, đổi quyền giữa các trạm và mất phản hồi khi ghi.
- [Công cụ mới đối chiếu gói cũ](oc07-899cc62-delivery.json) ghi nhận 182/255, 73 mục mở khớp đúng một lần. `releaseDecision` để trống. Cần giữ SHA-256 bên ngoài gói.
- Thư mục kiểm trên máy `tmp/oc07-check-EenBQO`. Thư mục đóng gói `tmp/oc07-899cc62-tar`. Bản nén, bản dựng và ảnh nằm ngoài Git.

Dựng đối chứng từ `git archive` của đúng commit với LF, không chép `.env`. Chạy `npm ci --offline --ignore-scripts --no-audit --no-fund`, `npm ls --all`, `npm run web:build` và [hàm đóng gói UAT](../../../scripts/web/bundle-uat.mjs) trong thư mục riêng. Node 24.21.0, npm 11.19.0 tại máy khác npm 12.2.2 của CI. Đây là bản dựng tại máy, chưa xác nhận kết quả GitHub Actions hoặc tệp tải về từ GitHub.

| Dấu đối chiếu | SHA-256 |
|---|---|
| Biên bản G5 gốc, giữ LF | `f03a13bf998b24151c48c9b7ed6cb2c61b06600c74c8fc86a6c82e9cc91cc52c` |
| Tệp nén được tạo để đối chiếu tại máy | `1d0b6dff6367188cb91ee8a94d67fdcf6ecaed608a8d222d831f236173562909` |
| Nội dung 381 tệp, 3.314.007 byte, hai lần dựng khớp | `8c427ec4cfb6c436f14bb7801017a35397cd41b09fac97fa0cc8b73855f7bb50` |

Lệnh đối chiếu lại từ mã tin cậy khi còn hai thư mục trên máy

```sh
node scripts/web/review-local.mjs tmp/oc07-check-EenBQO f03a13bf998b24151c48c9b7ed6cb2c61b06600c74c8fc86a6c82e9cc91cc52c 899cc621d436f34cd86991b9cfd970d9fbe74e4e tmp/oc07-899cc62-tar 1d0b6dff6367188cb91ee8a94d67fdcf6ecaed608a8d222d831f236173562909
```

Tệp nén có thể khác dấu giữa hai lần tạo. Khi kiểm một tệp khác phải dùng dấu nén từ đúng lượt đóng gói độc lập. Nội dung sau giải nén vẫn phải khớp bản G5 được chọn.

## B · Phần bổ sung sau commit

### 8.22–8.23 · Tránh công bố bản sao hỏng

Trên mã trước sửa, cố ý làm hỏng tệp trong thư mục tạm sau khi xác minh nó, đúng lúc đang đọc lại bản hôm trước. Tác vụ báo `ARCHIVE_DAMAGED` nhưng ngày 03 đã xuất hiện cạnh 01 và 02. Tệp hỏng có thể cản lần chạy bù. [Mã luân phiên](../../../src/backend/infrastructure/repositories/identity/web-daily.ts) nay kiểm lại thuộc tính của tệp dữ liệu và manifest sau khi so nguồn, ngay trước đổi tên. Vẫn xác minh lại sau công bố và trước khi dọn. Kiểm này không thay kiểm toàn vẹn khi đọc lại hoặc bảo đảm chống mọi lỗi phần cứng.

- [Bài thử đơn vị](../../../tests/unit/oc07-web-daily.test.ts) bắt đúng `GENERATION_CHANGED`, chỉ còn hai ngày cũ. Đã kiểm mất khóa, thiếu chỗ, qua nửa đêm Việt Nam, nhầm đích, xung đột tên và không xóa bản ghim.
- [Bài thử vật lý](../../../scripts/oc07-restore-drill.mjs) dùng bản tạm riêng, làm thay đổi kích thước tệp sau bước kiểm đầu. Lần lỗi giữ hai bản tốt. Hai tiến trình UTC chạy định kỳ và chạy bù trả một `CREATED`, một `BUSY`, chạy lại trả `CURRENT`. Chỉ có hai thế hệ chính thức. Chưa diễn tập cron qua nửa đêm thật hoặc mất điện trên VPS.

### 8.10 và 8.24 · Phục hồi và đối chiếu

Chạy `npm run test:web-pitr` trong bản đối chứng đã áp dụng sửa 8.23. Hai bản nền có 54 bảng, 10 bệnh nhân giả, 10 lượt, 7 chỉ định, 13 phân công vị trí và 19 dòng nhật ký trong bộ dữ liệu so sánh. Kiểm `pg_verifybackup`, khởi động riêng từng cụm và so lại dữ liệu. Đạt cả trường hợp thiếu hoặc hỏng WAL, sai khóa, sai bộ dữ liệu, ghi lại đoạn giống nhau và phát hiện xung đột.

| Bản giữ lại | Mở và đối chiếu bản nền | Số đoạn WAL | Phục hồi lại tới mốc |
|---|---:|---:|---:|
| Cũ hơn | 10.558 ms | 6 | 11.460 ms |
| Mới hơn | 11.643 ms | 3 | 10.844 ms |

Hai lượt phát lại độc lập đều có 20 dòng nhật ký tại mốc, giữ giao dịch trước mốc và loại đúng giao dịch sau mốc. Có chênh lệch với nguồn nên không mở ghi từ hai cụm này. Hai phép đo thời gian ở mỗi dòng thuộc các lượt riêng. Với `archive_timeout` thử 5 giây, thời gian từ ghi đầu đến thấy WAL chứa mốc là 5.957 ms. Thư mục đích gồm bản nền và WAL đạt 331.393.247 byte. Mẫu lớn nhất của vùng phục hồi hai bản là 839.540.667 byte. Các số đo này không đủ dự báo dung lượng dài hạn hoặc xác nhận RPO/RTO.

Lượt riêng với `node scripts/oc07-restore-drill.mjs` chọn bản mới nhất khớp nguồn và [chạy đối chiếu OPS-05](../../../scripts/demo/restore-review.mjs). Sau khi danh sách đã đủ, bài thử bỏ quyền tiếp tục Tự động trên đúng tài khoản Điều phối giả của cụm phục hồi. Chỉ dòng đó mất hiệu lực. Máy chủ trả 409 với lệnh mở dùng phiên bản cũ, lệnh mở mới khi chưa rà lại và xác nhận dựa trên phiên bản cũ. API vận hành vẫn trả 503.

Lúc đầu bài kiểm đếm nhầm nhật ký theo phiên bản trước thay đổi. Đã sửa phép so và chạy lại toàn bộ luồng. Sau khi Chủ xác nhận lại dòng bị thay đổi, chỉ có một bản ghi mở trong kỳ, đúng người và phiên bản cuối. Không còn phiên đăng nhập cũ. Hai trạm trước phục hồi bị chặn, một trạm được đăng ký mới. Tiếp nhận và Tự động vẫn tạm dừng. Từ lúc bắt đầu giải mã bản được chọn tới khi đối chiếu tự động và kiểm đăng ký lại trạm mất 12.320 ms trong một lượt. Chưa tính thời gian phát hiện sự cố, chuẩn bị máy, vận chuyển bản sao hoặc thao tác thực tế của người giữ khóa.

### 8.11, 8.12 và 8.25 · Tải khi sao lưu

Chạy `node scripts/oc07-restore-drill.mjs --load` với **cụm mới** trong lúc G5 chạy ở cùng máy. Máy Windows 11, Ryzen 7 8845HS, 16 luồng, RAM hệ điều hành thấy khoảng 15 GiB. [Số mẫu và độ trễ](oc07-899cc62-load.json). Không quy đổi sang cấu hình VPS 4 GiB hay kết luận đạt ngưỡng tại cơ sở.

- 20 phiên HTTPS có chứng thư và luồng SSE qua cả sáu vị trí. Danh sách có p95 lần đầu 396 ms (20 mẫu), lặp 172 ms (120 mẫu), trong tác vụ sao lưu 234 ms (420 mẫu). Không có lỗi đọc. Thu hồi một trạm và đóng SSE trong 14 ms tính cả giao dịch. Trạm bị chặn trả 403, 19 trạm khác vẫn có quyền.
- Trong bài riêng 20 phiên hỗn hợp khi sao lưu, mỗi đường báo cáo có 40 mẫu. p95 báo cáo ngày 138 ms, danh sách ra viện 35 ms, chi tiết đợt 31 ms và KPI 31 ms. Dự báo có 20 mẫu, p95 423 ms và trả `UNCERTAIN`. Đọc không tạo giữ chỗ. RSS lấy mẫu lớn nhất của tiến trình Node trong bài này là 304 MiB, chưa bao gồm PostgreSQL, trình duyệt hay hệ điều hành.
- Ở bài ghi sáu phiên, 9 đợt ghi quan sát cùng tiến trình `pg_basebackup` cả trước và sau. Hai quầy tạo 20 người và gửi lại cùng khóa, được 40 phản hồi 200 nhưng chỉ 20 dòng và 20 nhật ký. Cùng một người đến có hai yêu cầu độc lập và hai lần gửi lại. Máy chủ trả cùng mã lượt, hai nhật ký tiếp nhận. Hai quầy chọn một giường, một lệnh được giữ, lệnh kia nhận 409 `STALE_REVISION`. Gửi lại trả cùng kết quả, chỉ một phiên và một nhật ký phân giường.
- Đã sao lưu thêm **sau khi các lệnh hoàn tất**, khôi phục vào cụm chỉ đọc, so khớp số dòng và dấu nội dung của 54 bảng trong lược đồ thử ghi. Các bản cũ có trước đợt ghi không được chọn để mở lại. Không giả định bản đang tạo đã chứa mọi lệnh đồng thời.

### 9.4 · Gói chuyển giao

[Kiểm gói](../../../scripts/web/review-local.mjs) giữ lệnh ba tham số để rà G5. Thêm thư mục gói và dấu nén lưu độc lập để dùng [bộ đọc UAT](../../../deploy/uat/receive.mjs) giải nén trong thư mục tạm. Kiểm bản sạch, commit, lô SQL, danh sách tệp, số byte, dấu từng tệp và toàn bộ gói. Không chạy mã trong gói, không kết nối VPS. [Các ca âm](../../../scripts/web/check-candidate.mjs) gồm thiếu hoặc thừa tham số, sai SHA-256, sai commit, đổi lô SQL, sai số tệp, thiếu dòng và thay HTML rồi nén lại với dấu mới.

### Hồi quy sau sửa

[Biên bản G5 sau sửa](oc07-899cc62-after-checks.json) · 19:13:02–19:23:14 giờ Việt Nam. 18/18 bước, 592/592 bài ứng dụng, 181/181 PostgreSQL, 14/14 kiểm gói và 406 ảnh. Đã rà ESLint sáu tệp mã, Prettier bốn tệp và vùng chỉnh sửa của hai kịch bản cũ. Quy trình đạt 9/9. OpenSpec strict đạt 12/12, schema và doctor đạt. Còn cảnh báo chỉ thị `use client` của thư viện khi dựng web.

- SHA-256 biên bản `a8269ae4ff3ff16a4b12f47fa084b253f6fcd8bc0e37dd6260c0b00ae839ffdb`. Gói sau sửa `7f0263f69902ccbf1302ad4f4f05c1aaa47addba0a89a976e65eaee66d0fef3c` có 381 tệp, 3.314.150 byte. Trong gói, chỉ `dist/backend/infrastructure/repositories/identity/web-daily.js` đổi nội dung. Giao diện, lô SQL và cấu trúc CSDL giữ nguyên. Thư mục `tmp/oc07-check-ul71CS`.
- Bài Chrome riêng của 8.11/8.19 đo từ lúc gửi lệnh gỡ quyền. API trả sau 34 ms, yêu cầu đang chờ bị từ chối 401, hai màn hình ẩn dữ liệu sau 770 và 521 ms, kiểm lại khi kết nối mất 28 ms. Lần trên commit sạch tương ứng 68, 109, 120 và 34 ms. Mỗi lần chỉ có hai mẫu hiển thị, không suy ra hồi quy hoặc xác nhận ngưỡng. Không dùng thời gian đóng SSE trong bài 20 phiên thay cho thời gian ẩn trên màn hình.
- Công cụ nhận đúng biên bản G5 của bản sau sửa và chặn xét gói sạch với `SOURCE_NOT_CLEAN` do thay đổi chưa commit. Không dùng biên bản phần A thay cho mã đang sửa.

## Điều kiện còn thiếu

Chưa có hai máy và hai mạng đích, kho sao lưu độc lập, diễn tập với người giữ khóa, ngưỡng tải đã duyệt, UAT do người dùng ký hay quyết định G6. Kỹ thuật cần kiểm lại **đúng bản sạch** được chọn và đối chiếu gói chuyển giao thực tế. Chủ phòng khám cùng người trực cần diễn tập trên máy đích trước khi quyết định. SSD riêng và Cloudinary tiếp tục hoãn. Không tự triển khai, không sửa Transport.
