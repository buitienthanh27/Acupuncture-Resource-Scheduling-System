# OC-07 · Vận hành web trên máy phát triển

**27/12/2026 · Chưa phát hành.** Mốc đã lưu trên main là `32a97f84b2dbf61ccfe7990551945b72f3747420`. Các phép thử dưới đây gồm cả thay đổi sau mốc, chưa phải bộ cài cố định. Dữ liệu hoàn toàn giả. Không thay đổi quy tắc khám, chỉ định, phân quyền hay số liệu điều trị. Phạm vi lấy từ LAN-01, LAN-02, LAN-03, LAN-05-S6/S7, LAN-06-S1/S2 và [kế hoạch một tên miền](../../architecture/08-web-vps.md).

## 5.3 và 9.1 · Bản dựng thử

- Cài mới và nâng cấp trong hai schema của CSDL thử bằng `node --env-file=.env scripts/oc07-schema-check.mjs` sau khi build. PostgreSQL 18.7, 39 migration, từ 26 lên 54 bảng. Hai cấu trúc trùng hash `39a4187bb0fe72b46a6941dbed1cc5fd7858fcfcb6a31de78e7ca48458c16c19`. Nâng cấp bảo toàn định danh, 5 bệnh nhân, 5 lượt, 4 chỉ định và 19 dòng nhật ký. Thu hồi 3 phiên cũ. Quay về savepoint trước khi ghi mới khôi phục đúng trạng thái. Chờ duyệt manifest G3.
- Kiểm mã bằng `npm run lint`, `npm run typecheck`, `npm run web:build`, `npm test`, `npm run test:pg` trong cụm thử. Đạt 528/528 kiểm thử unit, HTTP và giao diện, 179/179 kiểm thử PostgreSQL. Đạt lint, kiểm kiến trúc, kiểm kiểu và build. Chạy `node --check` cho 7 script thay đổi. OpenSpec strict 12/12, schema intent-driven hợp lệ, doctor và 9 kiểm tra quy trình đạt. Bản dựng có cảnh báo về chỉ thị `use client` của thư viện UI. Đã thử khởi động, nhận việc, hiển thị và thu hồi trên bundle. `npm audit --omit=dev` trả 0 lỗ hổng đã biết trong phụ thuộc chạy ứng dụng. Giữ nguyên phiên bản pgpass 1.0.5 có trong lockfile, khai báo phụ thuộc trực tiếp cho tác vụ web.
- Dấu đối chiếu phần mã sau mốc trên gồm 12 tệp thay đổi hoặc mới trong src, tests, scripts, package.json và package-lock.json. SHA-256 là `df5a14a87714f56043acc13121ac28c3795bad91c96a0dd1e56c51e58e1e6b0d`. Tính từng tệp UTF-8 sau chuẩn hóa CRLF thành LF, nối các dòng hash chữ thường, hai khoảng trắng và đường dẫn tương đối dấu / theo thứ tự đường dẫn bằng LF không thêm dòng cuối, rồi băm lại. Tài liệu và tệp sinh không thuộc dấu này.
- Lỗi đã xử lý trong vòng kỹ thuật này gồm cảnh báo đọc pgpass lẫn với JSON khi tác vụ thất bại, tệp chưa công bố sau gián đoạn, thay ổ đích, mất khóa và kiểm SSE khi dừng listener. Bài thử chỉ chấp nhận ECONNRESET ở đúng bước chủ động đóng kết nối cũ, yêu cầu kết nối mới xác thực thành công.

## 8.21, 8.11, 8.13 và 8.3 · Hai trạm

Sau build, dùng `node --env-file=.env scripts/oc07-station-smoke.mjs --renew --disconnect --headed` với CSDL thử và `CLINICFLOW_SHOTS` trỏ tới thư mục ảnh. Website chạy bằng loopback, hai hồ sơ Chrome, hai chứng thư máy. Không cài CA vào hệ điều hành.

| Vị trí và thao tác | Kết quả đã kiểm |
|---|---|
| Kỹ thuật vận hành · thay chứng thư máy chủ | Node HTTPS xác minh CA thử, SNI clinic.test, tên miền và fingerprint trước/sau. HTML, JS, API có phiên và SSE ready hoạt động qua hai listener liên tiếp. Giữ nguyên ứng dụng và origin, đăng nhập một lần. Đăng xuất xong API trả 401. |
| Hướng dẫn · Đón người bệnh → tải lại → Hoàn tất | Nhận đúng lượt được giao. Đang làm vẫn hiển thị khi tải lại. Mở xác nhận đúng người. |
| Hướng dẫn · mất mạng, mất phản hồi và phiên bản cũ | Đóng xác nhận, ẩn dữ liệu, kết nối lại để đối chiếu. Lệnh cũ bị chặn 409. Gửi lại khi mất phản hồi sau ghi chỉ có một lần hoàn tất và một nhật ký. |
| Điều phối · theo dõi cập nhật, Chủ thu hồi trạm | Trạm nhận thay đổi trực tiếp. Khi thu hồi, ẩn công việc, tải lại bị chặn 403 và no-store. Trạm Hướng dẫn vẫn dùng được. |

Chrome 159.0.8154.113 có cửa sổ. 24 ảnh từ lượt `renew32b`, gồm 6 trạng thái đón, đang hướng dẫn, xác nhận, mất mạng, phiên bản cũ và trạm bị thu hồi, mỗi trạng thái có 1440×900, 1024×768, 390×844 và 320×680. Không tràn ngang. Thời gian 43 ms từ lúc yêu cầu thu hồi đến khi Chrome hiện cảnh báo ở lần chụp này. Lần kiểm sau cùng cũng đạt, quan sát được 52 ms. Chrome bỏ qua lỗi tin cậy CA thử trên IP loopback. Kiểm danh tính máy chủ do bài Node TLS riêng thực hiện với xác minh đầy đủ. Chưa kiểm DNS, gia hạn tự động, reverse proxy, firewall VPS hoặc hai thiết bị vật lý.

## 8.11 và 8.12 · Tải thử 20 phiên

Chạy `npm run test:station-load`. Cụm PostgreSQL dùng một lần trên Windows 10.0.26300, Ryzen 7 8845HS, 16 luồng, RAM hệ thống làm tròn 15 GiB, Node 24.21.0. 10 người bệnh, 10 lượt, 6 chỉ định. 20 chứng thư trạm, 20 cookie phiên khác nhau, luân phiên 6 vị trí, mỗi phiên có một luồng SSE. Đo HTTPS GET worklist qua kết nối mới tới khi nhận và kiểm tra JSON, đúng vị trí, no-store và SSE chưa đóng. Đo theo đợt 20 yêu cầu, nghỉ 100 ms giữa các đợt, dùng phân vị gần nhất làm tròn lên.

| Lần đo | Thành công | Lỗi | p50 | p95 | RSS Node lớn nhất đã lấy mẫu |
|---|---:|---:|---:|---:|---:|
| Lần đầu | 20 | 0 | 193 ms | 234 ms | 131 MiB |
| Đọc lặp | 120 | 0 | 89 ms | 104 ms | 153 MiB |
| Trong cửa sổ chạy tác vụ sao lưu | 400 | 0 | 100 ms | 161 ms | 208 MiB |

Khi thu hồi trạm thứ nhất, kết nối SSE đóng sau 11 ms tính cả giao dịch. Trạm bị chặn 403. Kiểm lại 19 trạm còn lại, mỗi trạm đọc đúng vị trí trước khi đăng xuất. Không tính các lệnh kiểm quyền vào 540 mẫu. RSS gồm tiến trình Node chạy cả máy chủ và trình thử, không gồm tiến trình DB hoặc tiến trình sao lưu riêng. Tải đo trước bổ sung cờ báo thư mục dở. Đây là mẫu API cục bộ, chưa đo thời gian hiển thị, truy vấn tìm kiếm, gợi ý, dự báo, báo cáo và tải tại cơ sở. NFR-05 và 34C vẫn chờ hồ sơ tải và ngưỡng được duyệt.

### Kiểm lại truy vấn hồ sơ lớn

Lần đầu `npm run bench:patients` báo 42P01 do kịch bản thử chỉ tạo một phần schema cũ và thiếu treatment_order_revisions. Đã sửa [bài đo](../../../scripts/patient-benchmark.mjs) dùng danh sách migration web chung và kiểm đủ 54 bảng. Chỉ trì hoãn 072 và 073 trong schema thử để đo cùng dữ liệu trước và sau 7 chỉ mục. Không sửa lược đồ hoặc truy vấn của ứng dụng.

Lần chạy lại đạt. Tạo 50.000 hồ sơ chính, 1.001 hồ sơ đối chiếu và 254.999 lượt. Đối chiếu kết quả trước sau, trang offset với con trỏ và mẫu trùng đông. Khi ghi, vẫn kiểm đủ 1.001 ứng viên. Các số ở đây là trung vị thời gian thực thi PostgreSQL qua 5 lần EXPLAIN (ANALYZE, BUFFERS) cùng bộ dữ liệu, chưa gồm mạng hoặc vẽ giao diện.

| Truy vấn | Trước 072/073 | Sau 072/073 | Số khối trước → sau |
|---|---:|---:|---:|
| Mã nội bộ | 121,681 ms | 0,717 ms | 1.091 → 110 |
| Tên | 118,950 ms | 0,655 ms | 1.091 → 114 |
| Lượt trong ngày | 47,464 ms | 0,896 ms | 5.204 → 289 |
| Lịch sử | 10,919 ms | 0,100 ms | 10.147 → 60 |
| Kiểm đủ 1.001 người trùng | 8,856 ms | 9,245 ms | 2.476 → 2.476 |

Đổi lại, 7 chỉ mục chiếm khoảng 38,42 MiB. Thêm 1.000 hồ sơ từ 11,895 lên 40,476 ms, cập nhật 1.000 hồ sơ từ 13,098 lên 55,609 ms, thêm 1.000 lượt từ 36,794 lên 41,469 ms. Ở trang sâu, offset 45.000 mất 58,293 ms và con trỏ lấy cùng kết quả mất 0,433 ms. Chưa đo chi phí xây chỉ mục và khóa trên cơ sở thật.

## 8.7 và 8.22–8.24 · Kiểm tác vụ và phục hồi

Chạy `npm run test:restore-drill` với bản PostgreSQL 18 ở `tmp/pgsql/bin` hoặc `CLINICFLOW_DRILL_BIN`, có tar và thư mục tmp. Bài thử tự khởi tạo cụm riêng và dừng các cụm do nó tạo. Chỉ tệp kiểm thử tạm chứa khóa giả, được gỡ trước bước nạp lại. Không dùng khóa của phòng khám.

- Hai ngày đầu mô phỏng đồng hồ lập lịch, ngày thứ ba dùng giờ thật của tiến trình UTC. Unit kiểm đổi ngày Việt Nam lúc 17:00 UTC, bỏ qua nhiều ngày, không lùi thời gian. Hai tiến trình độc lập chạy thường và chạy bù đồng thời, một CREATED, một BUSY. Kiểm lại CURRENT. Dừng PG thử, chạy bù trước khi PG sẵn sàng rồi mở PG cùng cổng. Tác vụ kết nối lại và kiểm đủ hai bản. Chưa restart hệ điều hành hoặc rút điện thật.
- Từ chối đặt vùng tạm trong đích hoặc PGDATA, passfile sai, thiếu khóa xác minh, thiếu chỗ theo mức dự trù, sai dữ liệu hoặc thế hệ, thay đích, đứt khóa giữa chừng, lỗi ghi, lỗi công bố, bản hỏng và qua ngày. Bảo toàn bản ghim và WAL mẫu. Phát hiện thư mục dở do lần trước mà không đếm hoặc tự xóa. Không lấp lịch sử bằng bản giả.
- Sau ba lần thành công còn hai thế hệ. Tắt nguồn ghi, giải mã từng bản, kiểm lại manifest bằng pg_verifybackup, khởi động từng cụm phục hồi với giao dịch mặc định chỉ đọc, thử ghi bị từ chối. Đối chiếu tất cả hàng của 54 bảng ở từng mốc, gồm 10 người bệnh, 10 lượt, 6 chỉ định, 13 liên kết vị trí, 22 nhật ký. Hai mốc chỉ khác revision bảng điều phối và biên nhận lưu tệp kỳ như dự kiến. Không đưa bản cũ lên làm nguồn ghi.
- Lần chạy riêng trước bổ sung cảnh báo tệp dở mất 7,915 và 7,033 giây. Lần kiểm cuối chạy đồng thời với bộ hồi quy mất 24,165 và 13,691 giây. Tính từ giải mã tới dừng từng cụm sau đối chiếu. Mẫu cuối ghi nhận nguồn 89.321.025 byte, cặp lưu 113.020.802 byte, thư mục thử trong hai lần tạo đầu tối đa 257.947.339 byte và khi giữ cả hai lần khôi phục 460.785.947 byte. Đây là số đo tại một số thời điểm, chưa đo đỉnh liên tục hoặc RTO vận hành. Dự trù 5–10 năm đã tính thêm vùng tạm trong [kịch bản tăng trưởng](../../architecture/08-web-vps.md#kịch-bản-dung-lượng-5-và-10-năm).

## Chạy tác vụ riêng và điều kiện còn thiếu

[CLI](../../../scripts/web/backup.mjs) dùng bản dựng backend từ `npm run web:build`. Chạy dưới tài khoản sao lưu riêng. [Mẫu crontab](../../../scripts/web/clinicflow-backup.crontab.example) áp dụng cho daemon UTC. Chỉ cài một lịch vào 17 giờ UTC và kiểm bù khi khởi động. Hai cách gọi để kiểm thủ công trên máy đã cấu hình là `npm run ops:web-backup -- /etc/clinicflow/backup.json --daily` và `npm run ops:web-backup -- /etc/clinicflow/backup.json --catch-up`. Khi PG từ chối kết nối tạm thời, đang khởi động hoặc trả lỗi ETIMEDOUT, cả hai tác vụ thử tối đa 12 lần, cách nhau 5 giây. Hết lượt báo `DATABASE_NOT_READY`, kiểm nguồn và chạy bù lại sau khi PG sẵn sàng. Không lặp thao tác ghi chỉ vì lỗi kiểm chứng, cấu hình hoặc sai cụm.

- JSON ngoài repo chỉ có các trường sau. `datasetId` và `epoch` là UUID đối chiếu nguồn. `database`, `schema`, `user`, `port` xác định cụm PostgreSQL 18 riêng trên 127.0.0.1. Tài khoản đăng nhập sao lưu có REPLICATION và chỉ cần USAGE trên schema cùng quyền SELECT các cột id, dataset_id, recovery_epoch, recovery_review_required của clinic_operational_state. REPLICATION có thể đọc toàn bộ dữ liệu vật lý. Không cấp cho ứng dụng web. Không dùng cụm có ứng dụng khác hoặc tablespace ngoài.
- `bin` trỏ tới công cụ PostgreSQL 18, `passfile` tới tệp pgpass riêng cho máy, cổng, cả kết nối thường và replication. `target` chứa dataset.id khớp bộ dữ liệu. `scratch` là vùng riêng có bảo vệ cho bản vật lý tạm chưa mã hóa. `publicKey` chứa khóa công khai của Chủ. `verifier` là đường dẫn đến chương trình Node đã được kiểm duyệt. Tất cả đường dẫn tuyệt đối, thuộc quyền kiểm soát của người vận hành. Trên Linux dùng 0700 cho thư mục riêng và 0600 cho passfile. Bảo vệ quyền cha, tệp cấu hình và chương trình, không cho tiến trình web ghi. Kiểm ACL riêng trên Windows.
- `requiredBytes` là mức chỗ trống dự trù cho mỗi bản gồm WAL và dư địa tăng. Nếu cùng ổ, kiểm gấp đôi khi cần chứa đồng thời bản vật lý và bản mã hóa. `timeoutMs` là giới hạn từng tiến trình công cụ. Cần đo và điều chỉnh theo tải thực.
- Trình xác minh nhận hai đối số là đường dẫn manifest và datasetId. Chỉ xuất một JSON gồm id, format, at, size sau khi kiểm toàn vẹn và giải mã xác thực. CLI kiểm lại bằng chứng. Không chép khóa bí mật của Chủ lên VPS. Bài thử sử dụng trình xác minh giả lập quyền với giải mã thật trên dữ liệu giả. Chưa có tích hợp xác minh bên ngoài được Chủ cấp quyền. Thiếu hoặc lỗi sẽ chặn công bố.
- Thu thập kết quả JSON qua hệ thống giám sát của người vận hành. FAILED trả mã thoát 1. BUSY phải đối chiếu lần đang giữ khóa. CURRENT và CREATED có ngày, số thế hệ, có thể kèm SECOND_COPY_PENDING hoặc CHECK_UNPUBLISHED_FILES. Cần kiểm tệp dở, thư mục tạm sau mất điện, bản ghim và WAL trước khi dọn. Không xóa bản tốt để giải phóng chỗ. Chưa nối kênh cảnh báo thật.
- Vẫn cần thử trên máy tách biệt, WAL phục hồi theo thời điểm, tệp ngoài DB, bản lưu độc lập, cổng mạng, mất điện, tải và UAT đúng người. Để mở các việc cần bằng chứng đó. Không cài lịch trên máy người dùng, không đưa dữ liệu ra ngoài, không push hay triển khai.
