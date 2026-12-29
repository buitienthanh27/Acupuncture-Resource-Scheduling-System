# OC-07 · Quay lui trước ghi và phục hồi tới giao dịch

Ngày 28/12/2026, sau [mốc f578262](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/f578262fe92a5a52a75a234b11500e52e2dca848). Mã bổ sung được kiểm trên cây làm việc local. [73 mục đang mở](oc07-local-queue.md) · [Mã nguồn diễn tập](../../../scripts/oc07-restore-drill.mjs) · [Điều kiện vận hành](../../architecture/08-web-vps.md#wal-và-phục-hồi-tới-mốc-đã-chọn).

**Kết quả trên một máy.** Cả hai bản nền phục hồi đến đúng mốc, giữ giao dịch trước và loại giao dịch sau. Chỉ cụm thử tạm nhận cấu hình lưu WAL. Các bài thử tự tạo dữ liệu giả trên PostgreSQL 18, kết nối loopback, dùng khóa thử và dọn cụm khi dừng xong. Không chỉnh cấu hình cụm đang dùng. Không có thay đổi màn hình, API, quy tắc chuyên môn hoặc migration.

## Bản dựng dùng kiểm cục bộ

[Kết quả đã lọc](oc07-web-pitr.json) · [Lệnh kiểm G5](../../../scripts/oc07-verify-local.mjs) · [Kiểm thành phần gói](../../../scripts/web/check-candidate.mjs)

- `npm run verify:local` đạt 14/14 bước trên Node 24.21.0 và PostgreSQL 18.7 thử. Có 578/578 bài đơn vị, HTTP và frontend, 180/180 bài PostgreSQL và 1 bài kiểm gói. Chromium chạy nền, 284 ảnh trong bộ chính và 32 ảnh kiểm riêng hai trạm. Ảnh dữ liệu giả nằm trong thư mục tạm ngoài Git.
- Đã kiểm hành trình sáu vị trí, ghi ra viện theo quyền, giấy bổ sung và đính chính trước và sau ra viện, mất phản hồi trên trạm dùng chung, chuyển vị trí, nhập và tra cứu 1.200 hồ sơ. Kiểm hai trạm tải báo cáo với bốn biên nhận Excel mỗi phiên bản và chặn cấu hình cũ.
- Gói 375 tệp, 3.150.449 byte. SHA-256 `77defdabcaf8ceb1554f32cde406f367e1e4e916984ba48a9b62c11837c1b781`. Đã nạp mô-đun WAL từ bản sao gói. Dấu thư mục web, backend sau dựng, lô 39 migration và cấu trúc CSDL trùng [lần kiểm liền trước](oc07-gates-checks.json). Có thay đổi công cụ và khai báo lệnh. Chưa chọn gói phát hành.
- Đối chiếu 73 mã chưa hoàn thành, mỗi mã đúng một lần. Giữ 181/254 mục đã đánh dấu. Phần kịch bản cần môi trường đích vẫn mở.

## 8.4 · Trước khi có ghi mới

Chạy `npm run test:web-rollback`. [Kịch bản](../../../scripts/demo/rollback-rehearsal.mjs) lấy bản nền 26 bảng đã qua `pg_verifybackup`, nâng lên 54, đối chiếu cấu trúc và dữ liệu cũ. So giá trị băm của mọi cột trong từng bảng theo thứ tự xác định và kiểm riêng bộ đếm mã bệnh nhân.

- Thay đổi phiên bản bảng điều phối trong giao dịch thử làm bước kiểm từ chối quay lui. Sau khi hủy giao dịch, dữ liệu khớp mới dừng nguồn nâng cấp. Trường hợp có ghi đã commit được kiểm riêng trong 8.5 và 8.10.
- Mở bản 26 bảng ở chế độ chỉ đọc, kiểm bản này bị từ chối khi yêu cầu cấu trúc web. Đối chiếu từng cột gốc, đúng bộ dữ liệu, đúng kỳ, từ chối ghi mặc định. Giao dịch bảo trì thu hồi đúng 3 phiên cũ trước khi cho mở ghi. Kiểm lại các cột còn lại và toàn bộ phiên đã thu hồi. Chỉ một cụm trong bài diễn tập được phép nhận lệnh ghi nhật ký thử. Kiểm lại bản nền gốc vẫn nguyên vẹn.
- Đo 10.668 ms từ lúc bắt đầu thử nâng cấp đến khi kiểm được lệnh ghi thử. Chưa gồm chuẩn bị dữ liệu, tạo bản nền, chuyển lưu lượng hay khởi động lại ứng dụng phiên bản cũ. Cần diễn lại với phiên bản và tất cả trạm đích trước khi ký 8.4.

## 8.10, 8.22–8.24 · Hai bản nền và WAL

Chạy `npm run test:web-pitr`. Cần bộ công cụ PostgreSQL 18 tại `tmp/pgsql/bin` hoặc `CLINICFLOW_DRILL_BIN`. [Bài thử](../../../scripts/demo/wal-rehearsal.mjs) giữ hai trong ba thế hệ, kiểm từng bản bằng công cụ PostgreSQL rồi lần lượt giải nén lại từ tệp đã giải mã. Mỗi lần phát lại có cụm riêng và thư mục WAL giải mã riêng.

| Dữ kiện đo | Bản giữ cũ hơn | Bản giữ mới hơn |
|---|---:|---:|
| Dung lượng tệp tar đã giải mã, byte | 56.627.200 | 56.637.440 |
| Mở bản nền, đối chiếu và dừng, ms | 10.161 | 9.859 |
| Đoạn WAL cần chuẩn bị từ cuối bản nền | 5 | 3 |
| Mở lại từ tệp tar đã giải mã đến khi khớp mốc, ms | 9.461 | 9.305 |
| Bảng khớp hoàn toàn tại mốc | 54/54 | 54/54 |
| Dòng nhật ký ở bản nền → mốc chọn → nguồn cuối | 19 → 20 → 21 | 19 → 20 → 21 |

Hai bản nền có 10 bệnh nhân, 10 lượt, 7 chỉ định và 13 liên kết vị trí. Một biên nhận lưu tệp kỳ và phiên bản bảng điều phối phân biệt hai thế hệ. Trước và sau [mốc phục hồi có tên](https://www.postgresql.org/docs/18/functions-admin.html#FUNCTIONS-ADMIN-BACKUP) đều phát sinh một giao dịch tăng phiên bản và ghi nhật ký. Chỉ mở đọc sau khi PostgreSQL thoát chế độ phục hồi và kiểm đúng chế độ chỉ đọc. Lần thử đầu gặp `57P03` khi tiến trình vừa mở. Bài thử nay chờ có giới hạn và kiểm `pg_is_in_recovery()`. Cả hai bản khớp mốc nhưng còn lệch nguồn cuối. **Không cho phép mở phục vụ từ mốc đó.**

**Độ trễ và dung lượng.** Đặt `archive_timeout` 5 giây để rút ngắn diễn tập. Từ trước ghi đầu tiên tới khi quan sát được WAL chứa mốc, đo 5.558 ms. Không ép đóng đoạn sau ghi. Đây là một mẫu, chưa đo RPO khi mất máy hay RTO tới hết đối chiếu OPS-05.

- Kho WAL thử chiếm 201.346.772 byte. Hai tập đoạn được giải mã độc lập chiếm tổng cộng 134.217.728 byte. Thư mục đích gồm hai bản nền, WAL và metadata chiếm 314.613.334 byte. Không dùng số này làm dung lượng riêng của hai bản nền.
- Lấy mẫu dung lượng trống trên ổ dùng chung khoảng 100 ms một lần. Mức tăng lớn nhất quan sát được khi luân phiên là 145.260.544 byte, khi mở từng bản nền là 114.307.072 và 113.385.472 byte. Riêng pha kiểm lỗi và phát lại hai bản có 198 mẫu, tăng tối đa 418.234.368 byte. Có nhiễu do tải nền, có thể bỏ sót đỉnh ngắn. Không cộng các đỉnh ở những pha khác nhau.
- Theo [mô hình 36.000 lượt/năm](../../architecture/08-web-vps.md#kịch-bản-dung-lượng-5-và-10-năm), dự toán 114–174 GB năm thứ 5 và 174–294 GB năm thứ 10 nếu mỗi lượt tăng 50–100 kB. Mỗi 1 GB WAL vượt phần dự phòng cần khoảng 1,33 GB đĩa để còn 25% trống. Thử nghiệm ép chuyển đoạn khi tạo bản nền nên không ngoại suy tốc độ sinh WAL từ 10 lượt. Đo thực tế cả ổ nguồn, kho độc lập và ổ phục hồi.

### Các lỗi đã kiểm

| Tình huống | Kết quả trên dữ liệu giả |
|---|---|
| Lỗi khóa giải mã, ngưỡng thiếu chỗ, lỗi tác vụ sao lưu, chạy đuổi cùng lúc | Giữ hai bản tốt. Chỉ một tác vụ công bố bản mới khi thành công. Không làm đầy ổ thật. |
| Trả cùng đoạn cho bộ lưu WAL sau khi đã công bố | Chấp nhận nội dung giống hệt, giữ nguyên biên nhận. Trùng tên khác nội dung bị chặn. |
| Nhầm định danh cụm, dấu khóa công khai, bộ dữ liệu hoặc kỳ, thiếu đoạn, tên không hợp lệ | Từ chối. Không tạo bản giải mã dùng được từ đầu vào lỗi. |
| Hỏng nội dung mã hóa, khóa mở không hợp lệ, đường dẫn giải mã nằm trong kho hoặc tệp đích đã có | Chặn, giữ nguyên dữ liệu gốc. Bài thử gây lỗi trên bản sao cách ly. |
| Khởi động lại khi PostgreSQL lên chậm, hai giao dịch đang dở và có thư mục chưa dọn | Thử lại sau khi PostgreSQL sẵn sàng, giao dịch dở không vào nguồn, giữ nguyên thay đổi đã ghi, báo phần cần kiểm. |

## Kiểm lại khi mất mạng, đổi phiên và mở từ bản nền đúng nguồn

**8.3, 8.11, 8.13, 8.21.** Chạy [bài thử hai trạm](../../../scripts/oc07-station-smoke.mjs) với `--renew --disconnect` 5 lần trên Chrome 159.0.8154.113 chạy nền. Hai ngữ cảnh dùng chứng thư riêng tại loopback. Mỗi lần đều kiểm thay chứng thư máy chủ tại cùng địa chỉ, API sau đăng nhập, nối lại SSE, mất mạng trước gửi, mất phản hồi sau commit, một lần hoàn tất và một dòng nhật ký. Trình duyệt không phát lại lệnh từ bản cũ. Chứng thư máy chủ do Node TLS kiểm riêng. Trình duyệt thử bỏ qua lỗi tin cậy CA cục bộ.

Từ lúc yêu cầu thu hồi trạm tới khi Chrome ẩn công việc và báo thiếu quyền mất lần lượt **80, 87, 97, 79 và 30 ms**, trung vị 80 ms. Tải lại trả 403 và không lưu đệm. Trạm còn quyền vẫn truy cập được. 32 ảnh ở lần cuối, gồm bốn cỡ 1440×900, 1024×768, 390×844 và 320×680, đều qua kiểm tràn ngang. Không dùng số đo trên loopback làm ngưỡng cho hai mạng thật.

**8.5 và phần hoạt động của 8.18.** Chạy `npm run test:restore-drill` riêng. Bản cũ thiếu biên nhận và lệch phiên bản nên bị chặn. Ở nhánh nguồn khớp, hai trạm cũ bị từ chối, chỉ chấp nhận một lần mở đã kiểm của Chủ phòng khám. Phiên và trạm được thay mới, tiếp nhận và Auto còn tạm dừng. Giữ phạm vi hoãn về ảnh và nghiệp vụ tài chính.

**8.11–8.12 với 20 phiên.** Chạy `node scripts/oc07-restore-drill.mjs --load` sau khi dựng web. Tổng cộng 2.092 yêu cầu được đo qua các lượt đầu, lặp và sao lưu, không lỗi. Lịch, chỉ định và giữ chỗ giữ nguyên sau các truy vấn. Khi có ghi mới sau bản nền cuối, cả hai bản đều bị chặn mở lại. Phiên bị thu hồi ngắt SSE sau 8 ms tính cả giao dịch. Còn 19 phiên đúng quyền. Phép đo này kết thúc ở luồng máy chủ, khác số đo ẩn nội dung trên màn hình. Cùng lúc có bộ hồi quy nền.

| Luồng trong lúc sao lưu | Yêu cầu | p50 (ms) | p95 (ms) |
|---|---:|---:|---:|
| Danh sách việc qua HTTPS, giữ SSE | 400 | 108 | 176 |
| Tìm bệnh nhân, có người xem báo cáo | 84 | 68 | 98 |
| Lập phương án, có người xem báo cáo | 21 | 143 | 223 |
| Dự báo, có người xem báo cáo | 21 | 266 | 379 |
| Báo cáo ngày | 42 | 55 | 78 |
| Danh sách ra viện | 42 | 20 | 37 |
| Chi tiết đợt | 42 | 19 | 36 |
| KPI | 42 | 19 | 33 |

Dự báo thiếu dữ kiện vẫn trả `UNCERTAIN`. Số liệu trên dùng để so sánh các lần kiểm local. Phải đo lại khi có ngưỡng và hạ tầng được duyệt.

### Giới hạn trước khi xét G6

Dùng [hướng dẫn PostgreSQL 18](https://www.postgresql.org/docs/18/continuous-archiving.html). [Bộ lưu WAL](../../../scripts/web/wal.mjs) chỉ ghi vào đường dẫn được cấu hình. Chưa thiết lập kho độc lập ngoài VPS hay chính sách dọn WAL. Bài diễn tập một dòng thời gian kiểm tối đa 128 đoạn cho mỗi bản. Đồng hồ ngày chạy giả lập, thời gian giao dịch PostgreSQL là thật. Cần kiểm cron qua 00:00, mất máy, cảnh báo, độ trễ chuyển kho, nguồn lưu độc lập, người giữ khóa, hai mạng và kết quả OPS-05 trên thiết bị đích. [Phiếu 9.4](oc07-94-local.md) còn chờ xét. Không cấp quyền triển khai từ các kết quả local.
