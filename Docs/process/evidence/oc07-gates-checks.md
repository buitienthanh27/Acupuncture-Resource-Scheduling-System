# OC-07 · Kiểm local sau 14 quyết định G1–G4

Ngày 28/12/2026, [chủ dự án chọn A](../oc07-gates-local.md). Mốc đầu vào `main` trùng `origin/main` tại `c5a395afc0a2ea992a7bd59dd7a07b5a300ed058`. Kết quả dưới đây áp dụng cho phần sửa sau mốc này trên máy phát triển. Chưa xác nhận tại cơ sở. [Phiếu diễn tập](oc07-gates-trial.md) · [Danh sách còn mở](oc07-local-queue.md).

## Kết quả hồi quy

Ngày 28/12 từ 18:35:18 đến 18:43:25 giờ Việt Nam, **14/14 bước kiểm local đạt**. [Kết quả máy đọc, dấu nguồn và bản dựng](oc07-gates-checks.json). Node 24.21.0, Chrome 159 chạy tự động không cửa sổ, PostgreSQL 18. Bản dựng 373 tệp được kiểm lại cùng dấu nguồn cuối lượt. SHA-256 của gói là `1c97fa395ad5bc7276633294ef968797e7bf0faf8fd1eee982be4584ef9bafe9`. Đã lưu tại [f578262](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/f578262fe92a5a52a75a234b11500e52e2dca848). [Kiểm gói mới sau khi thêm WAL](oc07-web-pitr.md).

| Nhóm | Kết quả và phạm vi |
|---|---|
| Mã và bản dựng | Lint, ranh giới năm tầng và frontend, TypeScript, build web, kiểm thành phần gói, lược đồ và 39 migration đạt. Không thay API, quyền, migration hay giao diện ứng dụng. |
| Hồi quy | 578/578 kiểm thử đơn vị, HTTP và frontend trong 85 tệp. 180/180 kiểm thử PostgreSQL trong 57 tệp. Có một kiểm thử riêng cho gói. |
| Diễn tập 8.14 | Đúng người trùng tên, một lần tiếp nhận, đã đo, đúng bác sĩ và chỉ định, hướng dẫn, giao giường, hai người thực hiện, ba pha, một buổi, xác nhận sạch, trả bổ sung trước ghi ra viện. Giữ nguyên chỉ định. |
| Hồ sơ và trạm dùng chung | Tách hoặc gộp ra viện theo đúng quyền. Giữ 6/15 khi kết thúc sớm. Kiểm đính chính trước và sau ra viện. Xử lý mất phản hồi, thu hồi lỗi và gửi lặp, giữ phiên hợp lệ ở máy khác. |
| Báo cáo 8.17 | Hai trạm, hai báo cáo và bốn biên nhận Excel cho mỗi lần đối chiếu ở hai phiên bản bảng. Chặn cấu hình cũ trước SSE. Thu hồi quyền B không ảnh hưởng A. |
| Ảnh tự động | 284 ảnh trong lượt chính, thêm 20 ảnh nhập lịch sử và 32 ảnh trạm. Dùng dữ liệu giả. Ảnh lưu ngoài phần mã nguồn được theo dõi. |

Các bài bổ sung và kiểm tải chạy trong schema hoặc cụm thử riêng, có thời gian trùng bộ hồi quy. Khi đo để nghiệm thu, chạy riêng trên hồ sơ tải đã được duyệt.

## Chuyển tiếp và phạm vi triển khai

| Mục | Căn cứ được duyệt, kiểm và giới hạn |
|---|---|
| 1.7A | OC-01 dùng web, dịch vụ độc lập. Kiểm giao thức, máy, phiên, luồng sự kiện và ngắt kết nối. Trạm có phiên bản cũ bị chặn trước ghi, thử lại thủ công trên phiên bản tương thích. |
| 1.8A | OC-02/03 ưu tiên đợt đang mở và bàn giao đúng đối tượng. Kiểm nhóm trùng tên, nhân viên, quyền sau thay đổi và đợt đang dở khi nhập. Không tự khởi tạo dữ liệu thật. |
| 1.9A | OC-04/05 giữ điều kiện cứng, Gợi ý trước Auto trong diễn tập. [Đối chiếu phân công, tải và ghi thay](oc07-dispatch-peak-proof.md). Giữ tách người ghi và người thực hiện. Không cấp thêm quyền. |
| 1.10A | OC-06 chuyển sang dịch vụ và cron. [Cài mới, nâng cấp 26 → 54 bảng và quay lui](oc07-53-upgrade-restore.md). Kiểm bản sao cục bộ, chưa có đích độc lập trên VPS. |
| 1.11A | [Sổ ADR](../../../openspec/changes/enable-multi-workstation-clinic-workflow/adr-index.md) đã ghi quyết định từng mục. Còn đối chiếu trạm thật, hai mạng, cấp lại khi mất máy và cấu hình G3 đích. |
| 1.12A | Duyệt kiểm theo nhóm local. Đối chiếu 13 tệp kế hoạch trên main, năm tầng, ranh giới miền, migration và phụ thuộc. Chủ dự án duyệt phạm vi. Người triển khai kiểm trên Windows với Node 24, PostgreSQL 18, schema tạm và Chrome. Sai dữ liệu, giữ quyền cũ, lỗi bản dựng hoặc lệch nguồn cần dừng. Không có thao tác chuyển nguồn thật. [Quy tắc quay lui](../oc07-gates-local.md). |

## POS-24-S5 · 1.16A, phần đang mở của 4.35 và 6.18

- Bài thử [oc07-web-access](../../../tests/integration/oc07-web-access.test.ts) dùng HTTPS, chứng thư thử, quyền thật trong PostgreSQL và bảng tính giả. Điểm đồng bộ chỉ trì hoãn lúc hàm chuẩn bị trả kết quả để giao dịch khác cập nhật trước bước giao. Không đổi mã trả về hay giả lập quyết định phân quyền.
- Sau khi tạo mẫu, thu hồi quyền tải làm phiên cũ hết hiệu lực. Yêu cầu và lần dùng lại phiên cũ nhận 401. Đăng nhập lại đúng vị trí nhưng thiếu quyền nhận 403. Không phát tệp.
- Khi danh sách lỗi đã tính xong, tắt nhập lịch sử. Trước sửa, một yêu cầu nhận 403 nhưng sinh hai sự kiện từ chối. [Router](../../../src/backend/presentation/routers/history-import.ts) nay chỉ ghi lỗi chuẩn bị nếu chính bước chuẩn bị thất bại. Bước kiểm cuối tự ghi kết quả một lần. Sau sửa còn đúng một sự kiện từ chối khi tắt và một sự kiện từ chối mẫu ở phiên mới. Không trả dữ liệu, giữ nhắc xuất lại từ trước, danh sách việc độc lập còn truy cập được. Bật lại cho phép lấy danh sách lỗi, quyền tải mẫu đã mất vẫn bị từ chối.
- Chrome thử [nhập lịch sử](../../../scripts/oc07-history-smoke.mjs) với bốn kích thước, hai tài khoản, mất phản hồi và gửi lặp. 95/100 nhóm ghi đúng một lần, 5 nhóm còn lỗi, sửa xong kiểm lại số lượng. Giữ nguyên tài nguyên. Phần tạm hoãn gồm báo cáo giá trị, phân bổ và ảnh. Còn thiếu mẫu ẩn danh của cơ sở.
- Hai ngữ cảnh Chrome dùng chứng thư riêng trên loopback. Thử thay chứng thư máy chủ cùng địa chỉ, API có xác thực, SSE kết nối lại và đăng xuất. Mất mạng trước gửi, mất phản hồi sau commit, gửi lại chỉ một lần hoàn tất và một dòng nhật ký. Thu hồi máy che danh sách trong 38 ms gồm thời gian giao dịch ở **một mẫu**. Kiểm chứng thư máy chủ riêng bằng Node TLS vì Chrome thử dùng CA tự cấp. Không suy ra p95 từ một mẫu.

## LAN-06-S3 · 1.6A, 8.11 và 8.12

Đo thăm dò trên máy phát triển. [Tải quầy](../../../scripts/demo/desk-load.mjs) và [kiểm hai trạm](../../../scripts/demo/report-stations.mjs) dùng chung [nguồn đối chiếu](../../../scripts/demo/report-sample.mjs). Hai phiên có quyền xem báo cáo trong tổng 20 phiên, cùng tìm kiếm, tính phương án, dự báo và xem việc. Có 11 mục trên bảng và 10 tài nguyên. Đọc API với bộ giả một người, hai lần thực hiện, ba đoạn nhân viên, đợt chờ ra viện. Đối chiếu với PostgreSQL theo người, đợt, lượt, phiên, thủ thuật, nhân viên và giờ thực tế. Kiểm phiên bản và chính sách không lưu đệm.

**Từng ô là số yêu cầu / p50 / p95**, hai thời gian tính bằng ms từ lúc gửi đến khi nhận và đọc kết quả. Bài đầu chỉ đo yêu cầu đầu của phiên sau khi chuẩn bị dữ liệu. P95 với một hoặc hai mẫu chỉ có giá trị mô tả.

| Luồng | Đầu | Lặp | Khi chạy sao lưu |
|---|---:|---:|---:|
| Tìm người | 4 / 161 / 187 | 40 / 39 / 45 | 80 / 46 / 84 |
| Lập phương án | 1 / 326 / 326 | 10 / 94 / 141 | 20 / 106 / 177 |
| Dự báo | 1 / 463 / 463 | 10 / 184 / 195 | 20 / 199 / 290 |
| Việc được giao | 12 / 228 / 350 | 120 / 28 / 39 | 240 / 33 / 63 |
| Báo cáo ngày | 2 / 45 / 64 | 20 / 30 / 33 | 40 / 37 / 71 |
| Danh sách ra viện | 2 / 9 / 13 | 20 / 12 / 15 | 40 / 14 / 20 |
| Chi tiết đợt | 2 / 14 / 15 | 20 / 12 / 14 | 40 / 14 / 25 |
| KPI | 2 / 22 / 29 | 20 / 15 / 16 | 40 / 15 / 23 |

Tổng cộng 26 + 260 + 520 = 806 yêu cầu, không lỗi. Trong đó 160 yêu cầu báo cáo khi chạy tác vụ sao lưu, không gồm xuất Excel. Phần xuất Excel dùng bài 8.17 riêng. RSS tiến trình Node cao nhất tại các lần lấy mẫu lần lượt là 323, 344, 373 MiB. Đã so lại phiên bản, số lượt, chỉ định, phiên điều trị, giữ chỗ và dữ liệu bàn giao. Dự báo trả UNCERTAIN vì có sáu lượt chưa đủ dữ kiện. Không đổi thiếu dữ liệu thành 0.

Ở phép thử HTTPS khác, 20 phiên giữ SSE mở. Kiểm danh sách quyền theo vị trí đạt 20 + 120 + 420 yêu cầu. Khi sao lưu, p50 99 ms, p95 197 ms, RSS Node tại các mẫu tối đa 201 MiB. Ngắt SSE một trạm trong 8 ms tính cả giao dịch, 19 trạm còn lại có quyền. Thời gian ngắt luồng khác thời gian che màn hình. Các phép đo cục bộ có tải hồi quy nền. Không dùng để suy ra giới hạn máy thật, nguyên nhân chậm, công suất của phòng khám hoặc thời gian thao tác người dùng.

## Sao lưu và khôi phục · 5.3, 8.5, 8.18, 8.22–8.24

Hai lượt thử trên cụm PostgreSQL tạm riêng, dùng tiến trình UTC, vai trò sao lưu riêng và mô phỏng lịch Việt Nam. Mỗi lượt tạo ba bản, giữ hai bản tốt. Chạy đúng lịch và chạy bù cùng lúc chỉ công bố một bản. Đã thử thiếu chỗ, lỗi, chạy lại sau khi khởi động và hai lệnh chưa commit lúc dừng. Bản hỏng bị loại, nguồn cũ nguyên vẹn. Phục hồi 26 bảng trước nâng cấp và nâng lên 54 bảng lần nữa.

| Lượt kiểm hai bản | Bản 1 | Bản 2 | Kết quả mở lại trong môi trường thử |
|---|---:|---:|---|
| Có ghi mới sau cả hai bản | 11 369 ms | 9 973 ms | Nhận ra số biên nhận hoặc phiên bản bảng đã đổi, không cho mở cả hai bản |
| Nguồn tương thích với bản mới nhất | 9 548 ms | 8 563 ms | Loại bản cũ, đối chiếu bản còn lại. Chỉ mở sau khi tài khoản Chủ thử xác nhận. Đổi phiên, hai trạm cũ bị chặn và phải xác minh trạm mới |

Mỗi bản khôi phục có 54 bảng, 10 người giả, 10 lượt, 7 chỉ định, 13 liên kết tài khoản với vị trí và 19 nhật ký. Kiểm lại đợt mở, nhắc ngày 21, trạng thái chờ, phiên bản cấu hình và kỳ, tiếp nhận và Auto vẫn tạm dừng. Hai bản lưu chiếm 113 266 562 byte trên cụm thử. Thời gian trên chỉ tính bước kỹ thuật từng bản. Chưa có RPO hay RTO cho cơ sở, chưa thử mất cả VPS, nguồn tách rời hoặc cron qua nửa đêm trên máy đích.

## Cách chạy lại

Dùng [môi trường thử](../../../README.md) với `clinicflow_test` đang chạy, biến cổng PostgreSQL thử đúng máy và thư mục công cụ `tmp/pgsql/bin`. Kiểm qua các lệnh riêng, không dùng cấu hình thật.

```powershell
npm run verify:local
node --env-file=.env node_modules/vitest/vitest.mjs run tests/integration/oc07-web-access.test.ts -t POS-24-S5
node --env-file=.env scripts/oc07-station-smoke.mjs --renew --disconnect
node --env-file=.env scripts/oc07-history-smoke.mjs
node scripts/oc07-restore-drill.mjs --load
node scripts/oc07-restore-drill.mjs
```
