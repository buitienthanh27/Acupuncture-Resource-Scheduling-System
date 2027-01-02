# ClinicFlow OC-07 · Ứng viên 3cbf202

**02/01/2027 · Đạt kiểm thử cục bộ. Chưa có quyết định G6 hoặc cho phép mở vận hành.** Dữ liệu hoàn toàn giả. Không SSH, không đổi DNS, Nginx của VPS hay Transport.

## Bản đã kiểm

- [Commit trên main](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/3cbf20237d19da5376b770f60aefc42e902341bb) và [GitHub Actions 53227187116](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/actions/runs/53227187116). Verify thành công, deploy bỏ qua. Đối chiếu ZIP số 18436254476 với run, mã commit, dấu GitHub, lô migration và từng tệp bằng `reviewGithub` và `cleanHandoff`.
- G5 chạy từ 08:06:59 đến 08:34:12 giờ Việt Nam. Đạt 28/28, trong đó 687 kiểm thử ứng dụng, 41 kiểm thử gói và 185 kiểm thử PostgreSQL. Dấu nguồn đầu và cuối khớp commit sạch. Trong lúc chạy có tệp ngoài phạm vi xuất hiện ở `Docs/audit`, nên bước đóng gói tại thư mục làm việc đã dừng. Giữ nguyên tệp đó. Dựng lại ứng dụng từ bản sao Git riêng của main sạch cùng commit, sau G5 mới chạy `node scripts/web/pack-fresh.mjs ../release --candidate` ở bản sao này.
- Đủ 414 tệp ứng dụng khớp giữa bản dựng riêng, G5 và GitHub. Gói cài bổ sung 8 tệp cài đặt và vận hành, khớp với mã nguồn. Đã đối chiếu cả 422 tệp và KIT.json trên Linux trước và sau thử. Bộ cài nằm trong thư mục cục bộ `tmp/oc07-rc-3cbf202/release`. Không đổi nhãn gói thử cũ.

| Đối tượng | SHA-256 |
|---|---|
| G5 checks.json | `b53ee094277b4d6d810a43ab72e97e1a85398a85df6c44850f27c599f9e5e03a` |
| ZIP GitHub | `7d1d145b2dcb3cf90e5c8a2a1fa419676f53b02914d176349fd9074e4f51ac27` |
| Kiểm kê ứng dụng | `be831de447e548d9171e8c033c165a9199d977726b3ba0550f73ec0c77cf2ca7` |
| Lô migration | `9d06f343ba8461f4c0dc4882022652cf5b591d67f39ddd0a8755a2974406088c` |
| clinicflow-candidate.tar.gz | `89f590e1e73c2a5b3fa2e3a368bddeed4aeb5e6b9073c9e1feeebf85dd577aff` |
| KIT.json | `3b4f0e038c9317852ef40d4ece9901698a65fbd0c62d31750989601cc5855267` |

## Cài mới và vận hành thử

Áp dụng [quy trình cài máy riêng](../../../deploy/production/README.md), [G1–G4](../oc07-gates-local.md) và LAN-05-S3. Ubuntu Base 26.04.1 amd64 trên WSL2 tách riêng, Node 24.21.0, PostgreSQL 18.7, cài offline 184 gói phụ thuộc theo package-lock sau khi chuẩn bị cache. Gỡ WSL thử và các khóa sau kiểm. Không dùng dữ liệu thật, thiết bị thật hoặc chứng thư của cơ sở.

- `site.mjs target` từ chối miền .test với ứng viên. `site.mjs install` dừng khi thiếu approval.json. Không tạo tệp phê duyệt, không sửa nội dung gói. Kiểm unit bằng systemd-analyze. Chưa chạy dịch vụ production hoặc chuỗi CLI có phê duyệt thật. WSL báo lỗi systemd-modules-load với mã 1. Cần kiểm lại trên Linux đích.
- Kịch bản tách khỏi gói gọi trực tiếp các hàm `installFresh`, `checkRuntime`, `operator`, `serveStationHost` trong bộ cài tại clinic.test trên loopback. Qua Unix socket, hai vai trò CSDL cài và chạy riêng. Tạo 62 bảng trống, chặn cài lần hai, sai kỳ, quyền xóa nhật ký và đọc ảnh. Khởi tạo chủ thử, danh mục, giờ ca, bàn khám, giường, thiết bị, nhân viên và sáu tài khoản. Gọi operator qua chương trình thử riêng, không tính là nghiệm thu giao diện dòng lệnh production.
- Sáu trạm và một chứng thư kiểm tra. Bắt buộc đổi mật khẩu, giới hạn quyền từng vị trí. Qua HTTPS, tiếp nhận gửi lặp vẫn một lượt, bác sĩ đo, khám và ký, hướng dẫn hoàn tất rồi mới phân giường, kỹ thuật viên kết thúc sớm có lý do và chờ vệ sinh. Bác sĩ kết thúc đợt, Hồ sơ hoàn thiện và ghi ra viện. Mỗi mốc tiếp nhận, phân giường, hoàn thiện và ra viện có đúng một bản ghi.

## Phục hồi từ bộ cài

Dùng `scripts/web/backup.mjs` với tài khoản sao lưu riêng và tiến trình xác minh tách quyền, chỉ gửi dữ liệu mã hóa qua Unix socket. Lấy hai mốc trước và sau ca cùng ngày ở **hai thư mục thử**. Mỗi thư mục có một thế hệ, cảnh báo SECOND_COPY_PENDING đúng ở từng nơi. Chạy lại trả CURRENT. Khi chuyển mốc, bộ xác minh thử chỉ nhận thư mục đầu nên từ chối công bố. Đã bổ sung đúng thư mục thứ hai trong bộ thử bên ngoài và kiểm lại. Nội dung gói và 62 bảng giữ nguyên. Phép thử luân phiên theo ngày được thực hiện riêng.

Cô lập nguồn sau khi chốt mốc `oc07_after_one`. PostgreSQL ghi nhận 11 lần lưu thành công và 0 lỗi tại lúc kiểm. Giải mã, kiểm 8 đoạn WAL, kiểm [pg_verifybackup](https://www.postgresql.org/docs/18/app-pgverifybackup.html) rồi khởi động lần lượt ba cụm mới, chỉ đọc và tắt TCP. Đối chiếu số dòng và SHA-256 toàn bộ nội dung từng bảng tại cùng mốc. [Phát lại WAL đến mốc đã đặt](https://www.postgresql.org/docs/18/continuous-archiving.html) khôi phục được lượt phát sinh sau bản nền đầu tiên.

| Nguồn phục hồi | Bảng khớp | Người / lượt / buổi / ra viện | Nhật ký | Kết luận |
|---|---:|---|---:|---|
| Bản trước ca | 62/62 với mốc trước ca | 0 / 0 / 0 / 0 | 122 | Loại nếu cần mốc cuối |
| Bản sau ca | 62/62 với nguồn đã dừng | 1 / 1 / 1 / 1 | 175 | Khớp nguồn |
| Bản trước ca và WAL | 62/62 với nguồn đã dừng | 1 / 1 / 1 / 1 | 175 | Khớp bản sau ca |

- Dấu tổng hợp 62 bảng cuối `842168bcc370cf9db59918c5216295e7b5726adee36dd01a1418403e779f6afc`. Từ chối sai bộ dữ liệu, sai khóa, bản mã hóa hỏng và sai tham chiếu khóa WAL. Không công bố dữ liệu giải mã khi thất bại.
- Trên bản phục hồi đã đối chiếu, gọi BeginRecovery hai lần cùng mốc. Chỉ một sự kiện bắt đầu, thu hồi 6 phiên, từ chối cả 7 chứng thư thuộc kỳ cũ. Sau lần khởi động tiếp theo vẫn 0 phiên cũ, giữ ra viện, quầy PAUSED, yêu cầu rà soát và xác nhận trước khi tự phân.
- Chạy lại từ hai bản gốc vào thư mục mới. Đo bằng CLOCK_MONOTONIC tích lũy 3,129 giây đến hết kiểm bản sao, 6,013 giây đến hết ba lần đối chiếu và 7,491 giây đến hết kiểm khóa và khởi động lại. Loại số đo đầu do date %s%3N trả 19 chữ số. Đây là thời gian thử trên một lượt giả, chưa đo RPO/RTO thực địa hoặc thời gian người có thẩm quyền đối chiếu.

## Kiểm hồi quy riêng trên Linux

- `scripts/oc07-restore-drill.mjs --rollback` kiểm 26 → 62 → 26 bảng và chặn quay lui khi đã đổi phiên bản.
- `--pitr` và `--pitr --onedrive` dùng cụm tạm với 10 bệnh nhân, 10 lượt và 7 chỉ định. Ba bản nền luân phiên còn hai, giữ bản cũ khi thiếu chỗ hoặc dữ liệu hỏng, không chạy trùng lúc nửa đêm mô phỏng. Microsoft Graph giả lập. Từ chối hai mốc sớm. Mốc cuối khớp 62 bảng sau khi phát lại, kiểm OPS-05, thay quyền làm mất hiệu lực từng dòng đối chiếu, từ chối trạm cũ và xác minh lại trạm mới.
- OC-07 giữ 218/260. Còn 39 mục cần bằng chứng và 3 mục xét phát hành. Giữ mở phần thiết bị, mạng, tải, bản sao ngoài máy, Microsoft 365 tổ chức, máy đích độc lập và quyết định của cơ sở. Kết quả này chỉ bổ sung bằng chứng 8.1–8.2, 8.4, 8.8–8.10, 8.14, 8.22–8.24 và 9.4. Không quyết định Go hay thay phê duyệt của phòng khám.
