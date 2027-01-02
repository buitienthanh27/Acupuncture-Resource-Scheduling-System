# OC-07 · Cài mới Linux và mở ca từ CSDL trống

Ngày 01/01/2027. Phạm vi kỹ thuật cho 8.1, 8.2, 8.14 và 9.4. Không dùng hồ sơ thật, mạng cơ sở, VPS dùng chung, SSH hay cấu hình Transport. [CI của 54acf7d](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/actions/runs/53143600814) đạt, bước deploy bị bỏ qua.

## Máy thử và gói đã kiểm

- Dựng Ubuntu Base 26.04.1 amd64 trên WSL2 riêng, PID 1 là systemd 259. Tắt interop và tự gắn ổ Windows cho máy này. PostgreSQL 18.7, Node 24.21.0, Nginx 1.28.3. Gói thử dùng clinic.test. Truy cập qua [stream TCP](https://nginx.org/en/docs/stream/ngx_stream_proxy_module.html) tại 127.0.0.1 cổng 443 tới cổng 18445, xác thực chứng thư ngay tại Node. Không công bố ra Internet.
- Dùng [bộ cài và quy trình bàn giao](../../../deploy/production/README.md). Hai cụm riêng đều bắt đầu từ PostgreSQL trống, xác thực [peer](https://www.postgresql.org/docs/18/auth-peer.html) qua Unix socket. Hai tài khoản hệ điều hành và hai vai trò CSDL tách cài và chạy. Không cấp mật khẩu PostgreSQL cho ứng dụng. Cụm thứ hai tắt TCP.
- Lần đầu trên 54acf7d tạo 62 bảng, chặn cài đè với NEW_DATABASE_REQUIRED. Console thực qua TTY và systemd-ask-password khởi tạo Chủ, duyệt trạm và probe. Trạm hợp lệ nhận 200 trước và sau restart, chưa duyệt nhận 403, thiếu chứng thư không vào được.
- Bản tar đầu từ Windows có chế độ 0777/0666. Chuẩn hóa trong bộ đóng gói, thêm kiểm header tar và kiểm quyền cây cài đặt khi chạy. Gói sau có 422 tệp và KIT.json. Kiểm toàn vẹn trước cài, npm ci 184 gói theo khóa, không có tệp hoặc thư mục thường cho nhóm hay người khác ghi. Đổi một tệp sang 0664 trong máy thử khiến lệnh dừng với KIT_PERMISSIONS. Khôi phục 0644 sau phép thử.
- Bản sau là **rehearsal**, mã nền `54acf7d0488e27d34525a23fb9c52555054b78a4` cùng thay đổi sau commit. SHA-256 tar `cd06f9b9d580718a6d128feb88574830b239378b44cf3096722a5420285ee26f`. KIT.json `c3d2e503c1bd61b30b76a1d116a6c5359fb68711e39a7988d77a3830bb92fae8`. Kiểm kê ứng dụng `be831de447e548d9171e8c033c165a9199d977726b3ba0550f73ec0c77cf2ca7`. Không dùng gói này làm ứng viên phát hành.

## Cấu hình và diễn tập một lượt bằng dữ liệu giả

[Trao đổi 9.m4a, 00:00–02:00 và 02:50–04:20](../../requirements/oc07-2026-12-22/9.md) cùng quyết định cài mới của chủ dự án. Khởi tạo danh mục có đối chiếu và liên kết nhân viên, thiết bị. [Điều 39 Luật Khám bệnh, chữa bệnh](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/12/214-vbhn-vpqh.signed.pdf#page=26) là căn cứ để tách quyền thao tác và phạm vi hành nghề. Cơ sở vẫn cần xác minh người được làm, căn cứ duyệt và thời gian thực hiện. Các ví dụ trong kiểm thử chỉ là dữ liệu giả.

Cụm thứ hai dùng lệnh site.mjs và các use case hiện hành. Không dùng seed, không sửa bảng để mở nhận, đổi giờ hoặc hoàn tất nghiệp vụ. Tạo phòng, bàn, giường, máy cố định và liên kết, lịch, tùy chọn, nhóm, chi tiết, thủ thuật, mã bệnh, chính sách, gói và mẫu. Từng bản định nghĩa qua nháp rồi duyệt. Ba nhân viên được khai báo trạng thái trực riêng. Năng lực và giới hạn giám sát của KTV được cấp riêng. Lệnh xem lại cho thấy quầy vẫn tạm ngừng.

| Kiểm | Kết quả quan sát |
|---|---|
| Phòng, giường, thiết bị | Chặn thiếu phòng, sai máy và gắn máy di động. Ghi lại cùng khóa trả đúng kết quả ban đầu. |
| Lịch | Từ chối khung chồng và phiên bản cũ. Linux từ chối thêm ca đã bắt đầu với WINDOW_ALREADY_STARTED. Chọn ca 20:30 trước giờ mở rồi chờ đúng giờ. Bài hồi quy dùng ngoại lệ ngày sau để tránh phụ thuộc giờ chạy. |
| Danh mục, nhân viên | Chặn duyệt khi để trống người duyệt, phiên bản nháp cũ, nhầm ID thủ thuật với phiên bản và cập nhật nhân viên cũ. Không tự cấp quyền, chuyển trạng thái trực hay cho phép tiếp nhận khi tạo tài khoản. |
| Sáu phiên HTTPS | Sáu chứng thư trạm riêng, một probe. Sáu tài khoản bắt buộc đổi mật khẩu, bị chặn danh sách trước khi đổi. Từng trạm sau đó đọc được danh sách theo vị trí. |
| Điều phối và Tiếp nhận | Chặn Tiếp nhận mở quầy. Điều phối mở ca, từng người khai báo giờ. Tiếp nhận gửi lại cùng khóa vẫn một lượt, đúng bác sĩ được giao. |
| Bác sĩ và Hướng dẫn | Xác nhận đo, khám, ký, giao hướng dẫn. Khi đang hướng dẫn chưa có gợi ý tức thời. Xong mới phân giường. |
| KTV và Hồ sơ | Nhận giường, bắt đầu và kết thúc có lý do sớm trên dữ liệu giả, rời giường, chờ đủ vệ sinh. Bác sĩ kết thúc đợt, Hồ sơ hoàn thiện và ghi ra viện riêng. Sau đó lượt rời danh sách. |
| Đối chiếu chỉ đọc sau restart | 1 người, 1 lượt, 1 đợt, 1 chỉ định, 1 buổi. COMPLETED, giờ kết thúc sau giờ bắt đầu, giường READY. Có 1 WEB_CHECK_IN, 1 WEB_ALLOCATE, 1 WEB_COMPLETE_RECORD, 1 WEB_DISCHARGE. Người ghi thuộc Hồ sơ. |
| Thu hồi và khởi động | Thu hồi Hướng dẫn rồi khởi động lại cả WSL. Unit tự chạy với 0 lần tự khởi động lại. Hướng dẫn 403, Tiếp nhận và Bác sĩ 200. Giữ nguyên một đợt đã ghi ra viện. |

Bài kiểm mới có thể chạy bằng `npm run web:build` rồi `node scripts/web/check-fresh.mjs --archive tmp/kit-local-01` vào thư mục mới. Kịch bản này kiểm cài đặt và bàn giao trên CSDL tạm. Ca sáu trạm trên Linux là lần kiểm HTTPS riêng, sau khi hoàn tất bàn giao. Ảnh G5 là từ Chromium cục bộ, không phải ảnh của sáu thiết bị thật.

## Hồi quy G5

Cả hai lượt kiểm chạy trên máy phát triển với PostgreSQL tạm, tách khỏi phép thử HTTPS trên Linux. Chạy `npm run verify:local`, sau đó kiểm lại `checks.json` và cây ứng dụng bằng `node scripts/web/local-handoff.mjs <thư-mục-lượt> <SHA-256>`. Danh sách tệp và dấu migration được so sánh riêng với gói đã cài.

| Phạm vi | Kết quả | SHA-256 của checks.json |
|---|---|---|
| Bản sạch 54acf7d, modified=false | 28/28 | `a1839f8289e2af2b175e812a2d8e6ee85ca313289d8cc4a5014c58943dc0dfc9` |
| Bản bổ sung cấu hình và sửa quyền Linux, modified=true | 28/28 | `48bb89a6b4016b628508ebb96b05538667ce7b8b374007e279234cc15ab66e9d` |

- Mỗi lượt đạt 687/687 kiểm thử ứng dụng, 41/41 kiểm thử gói và vận hành, 185/185 kiểm thử PostgreSQL. Các số này nằm trong 28 bước. Phép thử cài mới `check-fresh.mjs --archive` chạy riêng đạt 2/2.
- G5 trên mã bổ sung có 414/414 tệp ứng dụng khớp đường dẫn và SHA-256 với gói Linux, cùng lô migration. Tám tệp thêm là hai lệnh cài và sáu tệp vận hành. `KIT.json` kiểm kê cả 422 tệp. Bản sạch trước đó có dấu ứng dụng riêng `808acd1a45a3c8aa6e186c8cbb3eb40b8ed0e40e47521b9f58945bd214f6ac24`.
- Qua ba kỳ với 4 lượt và 5 lần thực hiện, đính chính chuyển 80.000 từ kỳ 2 sang kỳ 1. Tổng giá trị nội bộ giữ 410.000. Chỉ hai kỳ cần xuất lại, ba tệp gốc nguyên vẹn. W9 chặn xác nhận sau thu hồi, chuyển ngày không mang theo xác nhận cũ.
- Tệp xem tại máy thử `tmp/oc07-linux54/ClinicFlow-Linux-G5.html` gồm 4 ảnh cài mới và 16 ảnh G5. Đã mở đủ 20 ảnh ở 1366×768, kiểm bộ chọn ảnh và thu phóng 1:1 ở 390×844.

## Điều kiện còn mở

WSL báo degraded riêng ở systemd-modules-load.service, mã 1. Nhật ký unit không cung cấp thêm chi tiết. PostgreSQL và ClinicFlow đều active khi thử. Không suy kết quả khởi động của WSL thành kết quả VPS. Đã dừng các dịch vụ thử, tắt tự chạy và gỡ riêng bản WSL thử cùng CSDL và khóa tạm. Cần thử lại trên Linux đích sạch, tên miền và chứng thư thật, thiết bị thật, mạng và tải tại cơ sở, phục hồi từ ổ độc lập và OneDrive Microsoft 365 tổ chức, phê duyệt G6/G7. Giữ mở các đầu việc hiện trường.
