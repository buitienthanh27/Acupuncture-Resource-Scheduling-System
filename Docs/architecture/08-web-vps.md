# OC-07 · Một tên miền và một VPS cho phòng khám

**[OC-07 · 28/12/2026](../process/oc07-gates-local.md)** · 1.2A, 1.6A, 1.10A và 1.11A giữ một tên miền, một VPS có thể mở rộng, bản dự phòng độc lập và người giữ khóa trước vận hành thật. Mô phỏng 20 phiên và dự toán 120 lượt/ngày. Đo hai lượt tách biệt trên hạ tầng đích, chốt ngưỡng ở giữa. Chưa chốt ngân sách mua, cấu hình mTLS hay SLA.

**22/12/2026 · Phương án mua và vận hành để review.** Chủ dự án dự kiến dùng một tên miền, một VPS và cron lúc 00:00 mỗi ngày, giữ hai phiên bản gần nhất. [Quyết định W1–W9](../requirements/oc07-web-review.md) xác định website có truy cập từ xa. Chưa chọn nhà cung cấp, mua dịch vụ, đổi DNS, cài cron hoặc sao chép hồ sơ thật.

## Chọn cấu hình

**29/12/2026 · Ngân sách thử đã chốt**. Thử 4 GiB RAM, SSD 50 GB. VPS miễn phí 16 GB có hai dự án chỉ phục vụ thử nghiệm ClinicFlow. Đo tải nền của máy trước khi chạy thử. Sau khi đo, mua VPS riêng cho khách hàng và kiểm lại trên máy đó trước khi vận hành. Dùng nhóm dịch vụ riêng tối đa 3 GiB và một lõi CPU, dự trù 1 GiB cho OS khi ước tính máy riêng. Web qua đường hầm SSH, cụm PostgreSQL 18 riêng, không dùng CSDL hay proxy của hai dự án. Xem [cấu hình và cách đo](../../deploy/uat/README.md). Nếu không đủ tài nguyên cô lập thì dừng ở khảo sát. Mức 50 GB chưa đáp ứng dự toán dài hạn bên dưới. Đo dung lượng thật qua vòng sao lưu trước khi chọn máy vận hành.

**Dự toán dài hạn ban đầu**. Mốc tham khảo **4 vCPU, RAM 16 GB, 200 GB NVMe có thể mở rộng**. Nếu phải mua đĩa cố định và muốn dự trù kịch bản cao bên dưới, xét 320 GB. Ưu tiên gói cho tăng đĩa và RAM tại chỗ, xuất dữ liệu để chuyển máy, có quyền quản trị, theo dõi tài nguyên và kênh phục hồi khi không truy cập được máy. Chưa có số đo sản xuất để bảo đảm cấu hình cố định trong 10 năm. Không cần thêm tên miền riêng cho API.

| Thành phần | Cách vận hành đề nghị |
|---|---|
| Một tên miền | Dùng một địa chỉ HTTPS cho React, API và SSE. Quản lý gia hạn tên miền và chứng thư. Không đưa thông tin người bệnh vào URL. |
| Một VPS Linux | Điểm kết thúc HTTPS kiểm máy theo ADR-0004, chuyển tới Express trên giao diện riêng. Một tiến trình sở hữu điều phối và nhắc việc. Trình duyệt đóng không dừng dịch vụ. Linux là đề xuất để chạy cron. |
| PostgreSQL 18 | Cùng VPS, chỉ kết nối riêng. Quyền ứng dụng, sao lưu, quản trị và khôi phục tách biệt. Không công khai cổng DB hoặc công cụ khôi phục. |
| Thiết bị mất Internet | Chặn ghi, giữ nháp trong phiên hợp lệ, đối chiếu lệnh cũ trước gửi lại. Dùng phiếu dự phòng và nhập bù có kiểm tra khi nối lại. |
| Mất cả VPS | Một miền lỗi cho dịch vụ, dữ liệu và bản sao cùng đĩa. Muốn phục hồi khi mất máy cần bản mã hóa độc lập và khóa do Chủ giữ ngoài máy. [OneDrive Microsoft 365 của tổ chức](../process/evidence/oc07-onedrive.md) là đích đã chọn. Chưa thử với ổ thật. |

### Kịch bản dung lượng 5 và 10 năm

Giả định để thử, 120 lượt/ngày × 300 ngày/năm = 36.000 lượt/năm. Dùng một trong hai tốc độ tăng **50 hoặc 100 kB mỗi lượt**, bao gồm dữ liệu có cấu trúc, chỉ mục, nhật ký. Tính GB thập phân. Đây là biến đầu vào để thay bằng số đo, không phải kết quả benchmark. Chưa có ảnh, video, bộ hồ sơ cũ và kho WAL dài hạn.

| Tăng mỗi lượt | Sau 5 năm, 180.000 lượt | Sau 10 năm, 360.000 lượt | Đĩa 5 năm | Đĩa 10 năm |
|---|---:|---:|---:|---:|
| 50 kB | 9 GB | 18 GB | 114 GB | 174 GB |
| 100 kB | 18 GB | 36 GB | 174 GB | 294 GB |

Với [tác vụ web hiện tại](../../scripts/web/physical-base.mjs) và cùng một ổ, làm tròn lên `(5 × D + 40 GB) / 0,75`. D là dung lượng một bộ dữ liệu. Tính cả dữ liệu đang chạy, hai bản tốt, một bản vật lý tạm để kiểm và một bản đang mã hóa. Chưa giả định nén. Dự phòng 40 GB cho hệ điều hành, dịch vụ, WAL ngắn hạn, log và vùng tạm khác, giữ 25% trống. Nếu tách ổ, tính riêng đỉnh của từng ổ. Cộng thêm bản ghim và WAL ngoài dự phòng khi có. Phục hồi thử trên máy tách biệt. Ảnh tùy chọn, dữ liệu có sẵn và tốc độ tạo WAL có thể làm kết quả khác đáng kể.

Khi chạy thử với `--load --samples`, [công cụ đối chiếu](../../scripts/web/load-resources.mjs) tách giả định trong bảng khỏi dung lượng tệp thực đo. Mức giảm dung lượng trống giữa các mẫu cách khoảng 100 ms chịu ảnh hưởng của tiến trình khác. RSS của Node không đại diện cho toàn bộ máy. [Kết quả đo local](../process/evidence/oc07-42-local.md).

Đo kích thước cơ sở dữ liệu, thư mục tệp và mức đỉnh khi sao lưu trong 30 ngày đầu. Lấy mẫu ngày cao điểm, đo độ trễ tìm kiếm và điều phối khi sao lưu, thử 20 phiên giả lập theo NFR-05 trước khi chốt tải. Dự báo lại theo quý hoặc khi thay đổi lượng ảnh, người dùng và thủ thuật. Dùng mốc 75% như ngưỡng xem xét nâng đĩa đề xuất, đồng thời kiểm đủ chỗ tạo bản kế tiếp. Không xóa lịch sử người bệnh để đạt mục tiêu dung lượng.

**Vòng đời công nghệ.** Lập lịch bảo trì, thử nâng phiên bản chính trên bản sao và kiểm khả năng quay lui. PostgreSQL công bố ngày kết thúc hỗ trợ 18 là 14/11/2030 theo [chính sách phiên bản](https://www.postgresql.org/support/versioning/). Cần có kế hoạch nâng trước đó kể cả khi VPS còn dư tải.

## Cron và hai bản sao

[Hướng dẫn chạy và kết quả thử trên máy phát triển](../process/evidence/oc07-local-operations.md) · [Mẫu crontab cho hệ thống UTC](../../scripts/web/clinicflow-backup.crontab.example). Chưa cài lịch trên VPS. Cần cấu hình riêng bên xác minh do Chủ kiểm soát và nơi nhận cảnh báo trước khi vận hành.

1. Chọn đúng **một** lịch theo múi giờ bộ lập lịch. Với cron dùng Asia/Ho_Chi_Minh chạy `0 0 * * *`. Nếu cron dùng UTC, chạy `0 17 * * *` của ngày UTC liền trước. Xác định kỳ theo giờ Việt Nam, kể cả ngày nghỉ và ngày lễ. Kiểm thực tế giờ chạy theo [cú pháp crontab](https://manpages.debian.org/trixie/cron/crontab.5.en.html) trên hệ điều hành đã chọn. Đây là biểu thức lịch, chưa phải lệnh đã cài.
2. Khóa theo bộ dữ liệu. Mỗi ngày nghiệp vụ chỉ công bố một bản định kỳ thành công. Nếu máy tắt lúc 00:00, kiểm tra và chạy bù khi dịch vụ sẵn sàng. Ghi thời điểm thực, không tạo giả nhiều điểm phục hồi cho những ngày máy không chạy.
   Nếu cron gặp tác vụ đang giữ khóa đúng lúc giao ngày, tác vụ giữ khóa kiểm lại ngày Việt Nam sau khi tạo và kiểm bản sao. Khi đã sang ngày mới, thử lại tối đa một lần trên cùng kết nối sau khi kiểm nguồn và đích. Không dùng lại bản tạm của kỳ trước. Lùi đồng hồ, mất khóa, sai nguồn, lỗi xác minh hoặc đổi ngày lần hai đều phải dừng và báo lỗi. [Kiểm giao ngày trên PC](../process/evidence/oc07-1d81fdb-local.md).
3. Kiểm dung lượng, quyền và khóa. Tạo bản vật lý vào vị trí tạm riêng, kiểm manifest bằng [pg_verifybackup](https://www.postgresql.org/docs/18/app-pgverifybackup.html), bảo vệ tệp đi kèm cùng phiên bản, mã hóa, kiểm khả năng giải mã và toàn vẹn trước công bố. Xác định nguồn cấu hình cần khôi phục. Không đưa mật khẩu vào cron, log hoặc thư mục sao lưu.
4. Chỉ sau công bố thành công mới xét loại thế hệ cũ thuộc cùng bộ dữ liệu, đúng loại bản định kỳ, đủ tuổi theo thứ tự thời điểm phục hồi. Giữ **hai bản thành công mới nhất trên VPS**. Không xóa bản ghim phục vụ nâng cấp, bản của cơ sở khác, khóa, WAL còn phụ thuộc hoặc kho độc lập theo quy tắc này. Bản đầu tiên chưa đủ hai phải hiển thị trạng thái thiếu thế hệ.
5. Lỗi hết chỗ, mất khóa, checksum, gián đoạn hoặc chạy trùng phải giữ bản tốt và cảnh báo người quản lý. Nếu dọn dẹp lỗi, chấp nhận tạm có hơn hai bản và báo lỗi dọn dẹp. Không xóa trước để lấy chỗ.
6. Thử khôi phục từng thế hệ trên môi trường tách biệt, kiểm dữ kiện, lịch, quyền, tệp đính kèm và đối chiếu an toàn theo OPS-05. Thử theo quý và sau thay đổi lớn. [Kiểm manifest](https://www.postgresql.org/docs/18/app-pgverifybackup.html) không thay được thử phục hồi.

**Ví dụ luân phiên**. Đêm 01 và 02 tốt, đêm 03 lỗi thì giữ 01 và 02. Chạy bù thành công ngày 03 thì giữ 02 và 03. Cron gọi lại không sinh bản trùng. Đêm 04 thành công mới chuyển sang 03 và 04.

### Bản sao ngoài máy · 8.8

Tách [tác vụ sao chép](../../scripts/web/onedrive.mjs) khỏi cron tạo bản nền và khỏi tiến trình lưu WAL. Cấp quyền ứng dụng vào thư mục riêng trên OneDrive của tổ chức. Lần gửi đủ đọc kiểm từng khối mã hóa. Giữa hai lần đổi bản nền, có thể nối tiếp WAL từ biên nhận đã lưu riêng, kiểm đoạn nối và đọc lại các khối mới trước khi công bố chỉ mục độc lập. Khi phục hồi, kiểm chỗ trống trước khi tải và đối chiếu lại toàn bộ khối. Lưu mã băm chỉ mục ở một nơi độc lập. Lịch gửi và giới hạn lưu cần đo riêng, mất mạng không chặn sao lưu tại máy. [Cách kiểm và điều kiện mở lịch](../process/evidence/oc07-onedrive.md).

### WAL và phục hồi tới mốc đã chọn

[Thử nghiệm local](../process/evidence/oc07-web-pitr.md) dùng [bộ lưu WAL](../../scripts/web/wal.mjs) trên cụm PostgreSQL 18 riêng, cùng định dạng mã hóa hiện có. PostgreSQL chuyển từng đoạn nhật ký đã đóng cho `archive_command`. Kho WAL tách khỏi thư mục thế hệ ngày. Luân phiên hai bản nền không dọn WAL. Khôi phục bắt đầu từ bản nền đã kiểm, cần đủ chuỗi WAL đúng nguồn tới mốc. Xem [nguyên tắc lưu liên tục của PostgreSQL 18](https://www.postgresql.org/docs/18/continuous-archiving.html).

- Tệp cấu hình thử nằm ngoài PGDATA và kho lưu. `data`, `bin`, `publicKey`, `target` là đường dẫn tuyệt đối do người vận hành quản lý. `datasetId` và `epoch` phải khớp bộ dữ liệu và kỳ lưu đã đối chiếu. `target/dataset.id` nhận diện đích. `systemId` là định danh cụm dạng chuỗi, kiểm bằng `pg_controldata`. `keyRef` là SHA-256 của khóa công khai SPKI DER. Cấu hình không chứa mật khẩu CSDL hay khóa mở bản sao. Trình lưu WAL không truy vấn CSDL. Khi thay kỳ hoặc đổi cụm, phải dừng luồng cũ, đối chiếu lại cấu hình được cấp và tạo bản nền mới trước khi nhận ghi.
- Tiến trình ghi kiểm tra nguồn, tên đoạn, khóa và đích. Chỉ công bố sau khi đã ghi xong, kiểm tệp mã hóa và đồng bộ tệp. Gọi lại cùng đoạn phải có cùng nội dung. Khi trùng tên khác dữ liệu, dừng và giữ bản tốt. Dùng [wal-status](../../scripts/web/wal-status.mjs) để đo tuổi hàng đợi, mục chưa công bố và chỗ trống ở PGDATA và đích. Kết hợp với lỗi từ archive_command. Khi kiểm nguồn ngoài máy, [đối chiếu khoảng WAL](../process/evidence/oc07-onedrive.md) theo mốc cần phục hồi trước khi dựng dữ liệu. Windows chưa kiểm được đồng bộ thư mục khi mất điện.
- Chỉ mở khóa tại nơi phục hồi được kiểm soát. Giải mã vào vùng riêng mới, kiểm toàn vẹn trước khi dùng. Kho thiếu đoạn hay nhầm kỳ phải dừng. Đối chiếu trước khi mở lại, kể cả khi PostgreSQL báo đã sẵn sàng. Không cho API truy cập bản đang kiểm.
- Cấu hình [`archive_timeout`](https://www.postgresql.org/docs/18/runtime-config-wal.html) 5 giây chỉ dành cho diễn tập. Đo tốc độ sinh WAL và thời gian chuyển sang kho độc lập trên đích trước khi chọn giá trị thật. Dành thêm dung lượng cho WAL cần từ bản nền cũ nhất còn phải phục hồi, bản ghim và khoảng mất kết nối. Chưa bật tự xóa WAL.

**Giới hạn cần thấy khi nghiệm thu.** Chỉ dựa vào một bản mỗi 24 giờ thì sự cố ngay trước lần kế tiếp có thể thiếu gần một ngày dữ liệu, lâu hơn nếu lần trước lỗi. Giữ mục tiêu NFR-07 là RPO 15 phút và RTO 30 phút ở trạng thái chưa chứng minh. Cần [lưu WAL liên tục và phục hồi theo thời điểm](https://www.postgresql.org/docs/18/continuous-archiving.html) với bản nền và đích tách khỏi VPS nếu cần chịu mất máy. Kiểm độ trễ lưu WAL, thử mất máy thật trên hệ thống thử được cấp quyền, tính cả đối chiếu trước mở lại. Quy tắc hai phiên bản chỉ điều chỉnh phần định kỳ tại VPS của OC-07. Chính sách lưu lịch sử và bản lưu độc lập vẫn tách riêng.
