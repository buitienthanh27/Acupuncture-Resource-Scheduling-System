# OC-07 · Cài mới và vận hành máy chủ trạm

01/01/2027 · Kiểm trong thư mục làm việc sau 683ff5a, chưa có revision sạch của bộ cài này. Chủ dự án chọn cài mới từ CSDL trống, chờ VPS riêng, thiết bị, người nghiệm thu và kho Microsoft 365. Không kết nối VPS dùng chung, không thay đổi Transport.

| Nội dung | Đối chiếu |
| --- | --- |
| Mức hoàn thành | 218/260. [42 mục còn mở và điều kiện từng nhóm](oc07-42-local.md). Chưa archive hoặc phát hành. |
| Tính đúng | 8.1–8.2, 8.13–8.14, 8.16, 8.19, 8.25 và 9.4 có thêm bằng chứng local. Chưa thay thế nghiệm thu thực tế. |
| Tính nhất quán | Dùng lại PgUnitOfWork, nghiệp vụ chủ bảng, PgConditions cho Phòng, TransactionSecurity, BoardEvents, AutoDispatch, ReminderLoop và PgDispatchLease. Không đưa router bàn giao hoặc tài khoản quản trị lên trạm. |

## Bộ cài và cách kiểm

[Hướng dẫn chuẩn bị, cài đặt và xử lý lỗi](../../../deploy/production/README.md) · [Bài cài mới](../../../scripts/web/check-fresh.mjs) · [Kiểm bản giải nén](../../../scripts/web/check-kit.mjs). Chạy tại repo.

```powershell
npm.cmd run web:build
node scripts/web/check-fresh.mjs --archive tmp/oc07-813-825/bo-cai
node scripts/web/check-fresh.mjs --headed
```

Khi chạy lại, chọn thư mục đầu ra mới. Tệp nén thử `tmp/oc07-813-825/bo-cai/clinicflow-rehearsal.tar.gz` có 422 tệp theo danh mục, kèm KIT.json. Không đưa bí mật, chứng thư, dữ liệu giả hoặc node_modules vào tệp nén. Cần npm cache hoặc registry. Không dùng gói này làm bản phát hành.

| Đối tượng | SHA-256 của lần thử |
| --- | --- |
| Tệp nén | `87e60aa9498179045477ab9861b7c1212e2f240f355d8e360c6ecfa4eb7b8bf5` |
| KIT.json | `3e9139792b1f5148d2aa166376c8c6a939d068039d7b5b1c2c1470bb4b7ce720` |
| Thành phần ứng dụng | `808acd1a45a3c8aa6e186c8cbb3eb40b8ed0e40e47521b9f58945bd214f6ac24` |
| Lô 44 migration | `9d06f343ba8461f4c0dc4882022652cf5b591d67f39ddd0a8755a2974406088c` |

Bản giải nén ngoài repo trên Windows đã cài 184 gói runtime. Bài thử đối chiếu dấu vân tay bên ngoài, từ chối sai hash và một tệp bị sửa, rồi chạy lại với tệp đúng. Chỉ dùng cụm PostgreSQL 18 tạm, TCP loopback và mật khẩu sinh riêng. Có thử lỗi giữa giao dịch sau 010, không còn schema dở dang. Thử cài lại trên cụm cũ và trỏ nhầm tài khoản đều bị chặn. Bước tạo DB và extension độc lập với giao dịch tạo bảng. Không thực hiện xóa CSDL đã tồn tại.

## Kết quả theo chức năng

| Ca kiểm | Mong đợi và quan sát được |
| --- | --- |
| Cài trống · scripts/web/install-fresh.mjs:36 | Đủ 62 bảng, chưa có người dùng, thiết bị, bệnh nhân hoặc lượt. Chưa mở nhận, chưa tự phân. Tài khoản dịch vụ không đọc được ảnh, không xóa được nhật ký. |
| Kênh riêng · scripts/web/install-fresh.mjs:103 | Thiếu chủ hoặc trạm chưa đăng ký không vào được. Tạo chủ lần hai bị chặn. Duyệt chứng thư trạm riêng. Khi thu hồi, trạm nhận 403. |
| Liên kết danh mục | Tạo giường trước phòng bị chặn. Tạo phòng rồi thêm giường thành công. Gửi lại cùng khóa chỉ tạo một giường, lệnh khác dùng phiên bản cũ bị chặn. Có tạo máy và ba nhân viên thử. |
| Phân quyền | Bác sĩ thiếu liên kết nhân viên và yêu cầu quyền Đo sai điều kiện bị từ chối. Sau khai báo đúng, sáu tài khoản ở sáu vị trí đăng nhập lần đầu, đổi mật khẩu, đăng nhập lại và đọc danh sách công việc. Mỗi tài khoản chỉ thấy một vị trí. Không có quyền đặc biệt, ba nhân viên vẫn nghỉ. |
| LAN-03 · web-sessions.ts:79,173 | Trước sửa, tài khoản mới bị 401 ngay khi dùng mật khẩu tạm. Sau sửa, chỉ hiện danh tính hạn chế và hạn phiên. Chặn danh sách việc, luồng điều trị, chuyển vị trí và CSRF sai. Đăng xuất, quá hạn và đổi mật khẩu vô hiệu hóa phiên tương ứng. Một nhật ký đổi mật khẩu trước khi kiểm thêm năm vị trí. |
| LAN-01-S2, LAN-05-S2 · scripts/web/uat.mjs:127, web-background.ts:16 | Trước sửa, hai tiến trình HTTPS cùng mở một bộ dữ liệu. Sau sửa chỉ một tiến trình giữ khóa. Thử lỗi ghi audit, mất kết nối giữ khóa, mở lại đúng cổng và chờ người được phép tiếp tục. Khi không còn kết nối trình duyệt, hai lượt được phân đúng một lần và chưa bắt đầu điều trị. Nhắc việc chạy ở máy chủ. |
| LAN-06-S1 · scripts/web/site.mjs:14 | Không chấp nhận gói diễn tập cho tên miền thật. Từ chối sai gói, revision, dataset, epoch, tên miền, thiếu người duyệt hoặc quyền chuyển đổi. Dữ liệu phê duyệt trong test chỉ là giả. |

## Màn hình và hồi quy

Thư viện `tmp/oc07-813-825/ClinicFlow-install-814.html` gồm 22 ảnh. Bốn ảnh đầu là đổi mật khẩu trên Chrome 1366×768, 390×844, quay lại đăng nhập và quầy trống. Kiểm Chrome bằng chứng thư thử, chỉ ngữ cảnh Playwright thử bỏ qua tin cậy CA tự ký. Probe Node kiểm chuỗi TLS và chứng thư máy khách riêng. 18 ảnh tiếp theo là 8.14 trong CSDL giả riêng. Không nạp các hồ sơ này vào CSDL cài mới.

1. Tiếp nhận tạo và đối chiếu lượt. Bàn khám ghi nhận, đối chiếu và ký chỉ định.
2. Điều phối giao đích danh Hướng dẫn. Sau khi hướng dẫn xong, xác nhận phân giường. KTV theo dõi đồng hồ, xác nhận và chờ vệ sinh.
3. Bàn khám chọn người nhận hồ sơ. Hồ sơ đối chiếu, ghi ra viện rồi rời danh sách. Tiếp nhận xem lại lịch sử. Ca trình duyệt đơn ghi 43 thao tác nghiệp vụ, không suy ra thời gian làm việc của người thật. Ca API HTTPS riêng kiểm trùng tên, hai người thực hiện, ba pha, trả bổ sung, một lần ghi ra viện và không sửa chỉ định gốc.

Đối chiếu [bản trích 1, 00:00–00:40](../../requirements/oc07-2026-12-22/1.md) và [bản trích 6, 00:00–03:25](../../requirements/oc07-2026-12-22/6.md) theo [hồ sơ hai trạm](oc07-two-stations-replay.md). Không đổi quy trình chuyên môn. [PostgreSQL 18 về khóa phiên](https://www.postgresql.org/docs/18/explicit-locking.html#ADVISORY-LOCKS) và [xác thực peer](https://www.postgresql.org/docs/18/auth-peer.html) là căn cứ kỹ thuật cho dịch vụ riêng.

- `npm test -- --maxWorkers=3` đạt 687/687 trong 94 tệp. Typecheck, lint, kiến trúc, web build và Prettier các tệp liên quan đạt. Vite còn cảnh báo chỉ thị cấp module.
- Bộ tập trung 94/94 ở bảy tệp về xác thực, giao dịch, lịch và kết nối lại. Kiểm vòng đời 3/3, máy chủ HTTPS 3/3, gói và bàn giao 16/16. Không cộng các bộ có ca trùng.
- `check-fresh.mjs` 2/2 khi giải nén và 2/2 khi chạy Chrome. Kiểm lại Android giả lập Pixel 7, iPhone giả lập WebKit, mất mạng, thay chứng thư, thu hồi quyền và đóng bốn trạm đạt. Xem log cục bộ trong `tmp/oc07-813-825` gồm bo-cai.log, pc.log, reg-all.log, reg1.log, lease.log và 814.log.

## Điều kiện chặn phát hành

- Chưa thử systemd, peer qua Unix socket, console hỏi mật khẩu và chuyển tiếp TCP 443 trên Linux. Máy hiện tại chỉ có WSL docker-desktop đang dừng. Không dùng môi trường chia sẻ để thử. Thử các bước này trên Linux cô lập trước khi mở dịch vụ bên ngoài.
- Cần kiểm hồ sơ tài nguyên, phân quyền, ca làm, năng lực, chính sách và danh mục đã được cơ sở duyệt. Console cài mới chỉ tạo tài nguyên cơ bản. Chưa nghiệm thu ca điều trị từ cấu hình trống của phòng khám.
- Chờ VPS và tên miền riêng, chứng thư và thiết bị thật, người nghiệm thu, tải thực tế, đích nhận hồ sơ, SSD độc lập và kiểm phục hồi OneDrive tổ chức. Không sử dụng thư mục OneDrive cá nhân.
- Chưa chạy lại đầy đủ G5 trên commit sạch của phiên bản này. G6 cần đối chiếu bản ứng viên được duyệt và quyết định có nguồn. G7 chỉ sau quyền triển khai và kiểm tại đích. Không dùng các kết quả này để đóng 9.3–9.6.
