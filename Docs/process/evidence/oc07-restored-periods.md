# OC-07 · 8.18 và 8.5 · Phục hồi hồ sơ và chọn nguồn ghi

27/12/2026 · Trên nhánh `main` sau `fe0f7228bf5051e096cb6a70b3ebe0d9a6f6b169`. Mã đang kiểm chưa commit. SHA-256 do `verify:local` tính cho phần mã và kiểm thử là `7ee85e0a8c6e3000d36c889172d3c9a7d85eb182ea793f2668cb76aad34b12e5`. Không phải mã bộ phát hành.

## Phạm vi

- **8.5 · LAN-06-S2**. Đã diễn tập trên máy phát triển việc dừng nguồn ghi, so hai bản với nguồn sau khi có giao dịch mới, ghi nhận người xác nhận và chỉ mở một bản tương thích. Hai kết nối ghi, tài khoản và máy trạm thử đều giả lập. Chưa chuyển hệ thống của phòng khám.
- **8.18 · LAN-05-S5, POS-24-S4**. Giữ mở. Đã kiểm đợt còn hoạt động, mốc rà loại bệnh chính, yêu cầu tồn, hai phiên bản giá nền, cấu hình, quyền trạm và nhắc kỳ. Kiểm quyền ảnh và danh sách ảnh xóa sau mốc còn hoãn cùng lưu ảnh căn cước. Chưa có kiểm thử phân bổ công theo người, công đoạn chính và chế độ trong thời gian tắt. Không bật tính công.
- Đây là thay đổi backend và bộ thử. Không có màn hình, tài khoản thật, tuyến quản trị mới hoặc thay đổi quyền. Thao tác phục hồi chạy trong cụm riêng. Không cho trình duyệt công khai gọi chức năng quản trị phục hồi.

## Kết quả theo tình huống

| Thử gì | Kết quả quan sát |
|---|---|
| Phục hồi lần lượt hai thế hệ dữ liệu sau nâng cấp lên lược đồ web | Giữ hai thế hệ đã xác minh. Mỗi bản phục hồi khớp dữ liệu tại đúng mốc trên 54 bảng, gồm 10 người bệnh, 10 lượt, 7 chỉ định, 13 liên kết vị trí, 22 sự kiện nhật ký. CSDL mở thử ở chế độ chỉ đọc từ chối ghi với mã 25006 |
| Bản cũ đã có tệp hồ sơ nhưng chưa có xác nhận lưu | So hai bản thấy đúng hai bảng khác nhau, `record_period_saves` và `clinic_operational_state`. Loại bản thiếu biên nhận. Không tự tạo lại biên nhận hoặc xóa giao dịch mới |
| Hai kết nối đang ghi vào hai đăng ký trạm khác nhau | Dừng cụm nguồn khi cả hai giao dịch chưa commit. Cả hai mất kết nối, không thể commit. Khởi động lại nguồn thử, so từng bảng với mốc trước khi dừng. Dữ liệu đã commit còn nguyên. Dừng nguồn trước khi thử bản phục hồi |
| Cả hai bản đều cũ sau khi chạy tải | Cả hai bản không khớp nguồn đã phát sinh thêm hoạt động. Không bản nào được mở ghi. Giữ nguyên tắc dừng để đối chiếu. Không tự chọn theo ngày tạo tệp |
| Bản khớp nguồn duy nhất | Kiểm lại trước khi bắt đầu phục hồi. Từ chối sai bộ dữ liệu, xác nhận mở lại quá sớm và xác nhận dùng phiên bản cũ. Gửi lại cùng mốc không tạo kỳ phục hồi thứ hai. Trạng thái chưa xử lý không được tính là đã khớp |
| Xác nhận mở lại trong kênh quản trị riêng | Tài khoản Điều phối chưa được duyệt bị chặn. Tài khoản Chủ thử đối chiếu từng mục, chỉ có một lần mở lại ghi đúng tài khoản và phiên bản. Phiên dùng để xác nhận bị thu hồi. Hai dấu nhận dạng trạm cũ không hợp lệ. Chủ đăng nhập lại và duyệt một trạm mới thành công. Tiếp nhận vẫn tạm dừng và Auto cần kiểm lại |
| Phục hồi đợt còn hoạt động | Đúng đợt và lượt có truy vấn Hồ sơ chưa trả lời, còn việc rà lâm sàng. Đọc lại mốc ký của nhóm bệnh chính và tính bằng hàm nghiệp vụ thật. Ngày lịch thứ 21 vẫn là **đến hạn rà**, không tự đổi bệnh. Giá tại lúc thực hiện thuộc phiên bản 1, không lấy phiên bản 2 có hiệu lực sau đó. Không đặt lại các công tắc đã tắt |
| Chuyển ngày thực hiện giữa hai kỳ, xác nhận lại một kỳ rồi phục hồi hai lần | PostgreSQL giữ đúng một kỳ cần xuất lại và một kỳ đã lưu. Tải, xác nhận hoặc phát lại lệnh thuộc phiên cũ bị từ chối. Kiểm riêng việc tạo tệp mới sau phục hồi, số liệu đính chính không cùng đợt hoặc ngoài chuỗi đã duyệt và biên nhận gốc không bị ghi đè |
| Sau một lần phục hồi thiếu liên kết nguồn, thêm một lần đủ liên kết và xác nhận | Tái hiện trên PostgreSQL thử việc chuỗi mới mất gốc vẫn qua kiểm tra. Bổ sung kiểm tra phải lần được về đúng một gốc. Nếu không, từ chối đọc danh sách kỳ với `RECOVERY_REQUIRED`, kể cả khi lần gần nhất đã duyệt |

## Vì sao phải sửa nhắc kỳ

Trước thay đổi, truy vấn lịch sử chỉ lấy tệp của kỳ phục hồi hiện tại. Đổi kỳ có thể làm mất dấu những lần đã lưu. Mã nội dung cũng chứa kỳ phục hồi nên chỉ mở rộng truy vấn sẽ tạo nhắc sai cho tệp không đổi.

- [Bắt đầu phục hồi](../../../src/backend/application/use-cases/identity/recovery.ts) lấy kỳ trước từ đúng bộ dữ liệu đã khóa. [Nhật ký](../../../src/backend/infrastructure/repositories/identity/recovery.ts) lưu quan hệ này trong cùng giao dịch. Không nhận kỳ trước do máy trạm khai.
- [Kho kỳ](../../../src/backend/infrastructure/repositories/identity/record-periods.ts) lần theo các lần phục hồi đã được xác nhận của cùng cơ sở. Chỉ đọc thông tin mô tả tệp của đúng người, đúng đợt. Chặn khi còn đang đối chiếu hoặc khi lần phục hồi hiện tại thiếu dấu xác nhận hay thiếu liên kết nguồn. Trước khi nâng cấp một bộ đã từng phục hồi bằng bản cũ, cần kiểm chứng chuỗi nhật ký. Không tự suy đoán kỳ trước hoặc tự sửa nhật ký.
- [Xử lý xuất](../../../src/backend/application/use-cases/reporting/record-exports.ts) so nội dung theo kỳ của tệp đã lưu, giữ ranh giới và chính sách cũ. Yêu cầu mới dùng kỳ hiện tại. Quyền tải lại, người, phiên và điều kiện xác nhận tệp không được kế thừa. Giữ nguyên hợp đồng HTTP, không thêm bảng, migration hay chỉ mục.
- [Ca PostgreSQL](../../../tests/integration/period-reconciliation.ts) kiểm hai lần chuyển kỳ trong giao dịch thử rồi hoàn tác. [Ca đơn vị](../../../tests/unit/record-exports.test.ts) kiểm cả đính chính sau khi đã xuất lại. Phần thử trên bản sao vật lý kiểm tệp, biên nhận và chuỗi phục hồi. Các trạng thái nghiệp vụ chi tiết được kiểm riêng bằng hai bộ này.

## Cách chạy lại trên dữ liệu giả

Dùng [hướng dẫn local](../../../README.md). Công cụ PostgreSQL 18 cho diễn tập nằm trong `tmp/pgsql/bin` hoặc thư mục `CLINICFLOW_DRILL_BIN`. Trên Windows, chạy tuần tự các lệnh từ gốc dự án.

| Lệnh | Mục đích |
|---|---|
| `npm run test:restore-drill` | Tạo cụm tạm, các bản sao vật lý mã hóa và kiểm phục hồi. Tự dọn đúng thư mục tạm sau khi các tiến trình PostgreSQL đã dừng |
| `npm run test:station-load` | Thêm tải HTTPS và SSE của sáu vị trí sau bản sao cuối. Kỳ vọng không bản nào được mở lại |
| `npm run bench:periods` | Đo lại kế hoạch truy vấn trên 50.000 tệp tổng hợp trong schema thử riêng |
| `npm run verify:local` | 13 bước hồi quy của dự án, có PostgreSQL và Chrome. Hai lệnh diễn tập vật lý ở trên chạy riêng |

[Điều khiển cụm](../../../scripts/oc07-restore-drill.mjs) · [Kiểm mở lại và người duyệt](../../../scripts/demo/restore-review.mjs) · [Dữ liệu giả](../../../tests/integration/fixtures/oc07-restore-review.sql). Cách so toàn bộ hàng trong bộ thử nhỏ chỉ dành cho cụm tạm, không dùng để lấy toàn bộ dữ liệu phòng khám vào bộ nhớ. Không in nội dung hồ sơ, cookie hay khóa vào báo cáo.

## Kiểm hiệu năng và rà lỗi

Máy phát triển Windows, Node.js 24.21.0 và PostgreSQL 18.7. Bản chạy có dữ liệu giả. Thư mục tạm, khóa thử và phiên đăng nhập không đưa vào Git.

- `tmp/ws-818-root-drill.log` ghi nhận cả hai lần giải mã, kiểm `pg_verifybackup`, phục hồi và đọc đối chiếu. Thời gian theo từng bản là 8.275 ms và 7.499 ms, chưa gồm việc người vận hành kiểm tra và cho phép mở lại. Số byte lấy mẫu cho cặp bản lưu là 113.246.082. Kết quả này không dùng để ước lượng 5–10 năm.
- `tmp/ws-818-root-load.log` chạy với 20 phiên HTTPS và SSE của sáu vị trí. Lúc tác vụ sao lưu chạy, 400 yêu cầu đạt, không lỗi, p95 là 152 ms. Loạt riêng trên cổng web gồm 100 tra cứu, 25 phương án, 25 dự báo và 350 lần đọc danh sách, không lỗi. Khi cả hai bản thiếu giao dịch mới, không mở ghi bản nào. Đây là tải tổng hợp chưa có số liệu thực tế của phòng khám.
- [Đo bằng EXPLAIN (ANALYZE, BUFFERS)](../../../scripts/bench-record-periods.mjs) trên 50.000 tệp giả, 10 kỳ trong đợt được đọc, 5 kỳ đã xác nhận. So kết quả trước và sau bỏ chỉ mục trong schema thử. Nhật ký `tmp/ws-818-verified-bench.log`.

| Phép đo trên bản cuối | Thời gian | Khối có sẵn / đọc thêm |
|---|---:|---:|
| Kiểm chuỗi phục hồi, dữ liệu chưa từng phục hồi | 0,105 ms | 7 / 0 |
| Lịch sử có chỉ mục | 0,159 ms | 58 / 0 |
| Lịch sử bỏ chỉ mục | 6,750 ms | 5.591 / 0 |
| Thêm tệp có chỉ mục | 0,349 ms | 13 / 0 |
| Thêm tệp bỏ chỉ mục | 0,430 ms | 12 / 0 |

Giữ `record_period_by_course` (4.734.976 byte) và `idx_audit_logs_entity` hiện có. Phép đo ghi nằm trong giao dịch hoàn tác. Thời gian từng mẫu chịu ảnh hưởng tải và bộ nhớ đệm. Chưa đo được chuỗi rất nhiều lần phục hồi hoặc tốc độ trên dữ liệu thật.

**Tự rà soát ARC-05.** Phát hiện bộ lọc chỉ xét kỳ mới làm mất nhắc và nguy cơ thừa nhận dữ liệu sau khi chỉ bỏ cờ khóa. Đã kiểm trường hợp sai kỳ, cùng tệp sau hai lần phục hồi, thiếu liên kết, thiếu ghi nhận người xác nhận và từ chối phiên cũ. Lần dựng dữ liệu đầu thiếu thời điểm gửi yêu cầu chuyên môn nên PostgreSQL từ chối với mã 23502. Sửa dữ liệu giả và chạy lại, giữ nguyên ràng buộc. Không thêm quyền truy cập, tự phê duyệt trên hệ thống thật hoặc mở đường dẫn phục hồi qua web.

## Hồi quy và đối chiếu

- `npm run verify:local` hoàn tất 13/13 bước ở `tmp/oc07-check-sXaMDM/checks.json`. Cả 13 mã thoát đều bằng 0. Kiểm ranh giới kiến trúc, lint, kiểu, build, 531/531 kiểm thử ứng dụng (79 tệp), 179/179 kiểm thử PostgreSQL (57 tệp), lược đồ, hành trình từ tiếp nhận đến ra viện qua HTTPS và sáu bước trình duyệt. Trên trình duyệt kiểm hoàn thiện và ghi ra viện cùng lần, kiểm lại hồ sơ, kết thúc theo giấy, thoát máy chung và quyền truy cập. Bước cuối so báo cáo giữa hai trạm thử. Nhật ký `tmp/ws-818-final-full.log`.
- `tmp/ws-818-chainpg.log` chạy riêng kịch bản 5.24 / 8.18 bao gồm trường hợp trước đó từng mất liên kết. Đã chạy lại bản sao vật lý và tải trên cùng mã ứng dụng. Kết thúc đã dừng cụm thử cổng 55441.
- Mã SHA-256 ở đầu trang ứng với đợt 13 bước. Sau đợt đó, ngoài tài liệu chỉ sửa công cụ `bench-record-periods.mjs`. Trước sửa công cụ trả dữ liệu mô phỏng thiếu trạng thái gốc khi đọc kế hoạch và bị từ chối. Sau sửa lấy kết quả thật cho cả truy vấn chuỗi và danh sách. Không lặp lệnh ghi đã thực hiện trong EXPLAIN. Kiểm riêng `node --check` và `npm run bench:periods` đều đạt, đối chiếu kết quả trước và sau bỏ chỉ mục. Các tệp trong `tmp` chỉ nằm ở máy thử.
- Kiểm OpenSpec nghiêm ngặt 12/12. Schema `intent-driven` hợp lệ, `doctor` đạt, `check-process` đạt 9/9 và `git diff --check` không báo lỗi. OC-07 đã xong 171/253 việc, 8.5 đã đánh dấu sau diễn tập local và 8.18 giữ mở.

## Căn cứ và phần chưa kiểm

[Bản trích 5](../../requirements/oc07-2026-12-22/5.md) 17:20–20:00, 26:40–28:15 và 56:10–57:30 về nhiều đợt, kỳ xuất và đối chiếu giấy tờ. [Bản trích 2](../../requirements/oc07-2026-12-22/2.md) 03:55–05:05 về giá. Chốt W2, W3 tách kỳ hồ sơ khỏi mốc rà chuyên môn. [Điều 69 khoản 2 Luật Khám bệnh, chữa bệnh](https://xaydungchinhsach.chinhphu.vn/toan-van-luat-15-2023-qh15-kham-benh-chua-benh-119231127164453959.htm) và [Điều 52 khoản 2 Thông tư 32/2023/TT-BYT](https://soytequangninh.gov.vn/upload/1002610/20240105/Thong_tu_32_2023_TT-BYT_Quy_dinh_chi_tiet_mot_so_dieu_cua_Luat_Kham_benh_chua_benh_df434dafab.pdf#page=41) là căn cứ rà lưu giữ, bảo mật, thời gian và người ghi. Cách chọn nguồn ghi và liên kết kỳ là quyết định kỹ thuật của dự án.

Phụ trách kỹ thuật cần cô lập nguồn cũ, bảo toàn mọi thay đổi và xử lý phần lệch trước khi người có quyền xác nhận. Nếu chưa đối chiếu được thì không mở nguồn ghi. Cần diễn tập lại trên hạ tầng được cấp, kiểm mạng thật, WAL, nguồn độc lập, hai thiết bị và người vận hành tại cơ sở. Chưa chứng minh RPO 15 phút, RTO 30 phút, nghiệm thu người dùng hoặc khả năng phát hành.
