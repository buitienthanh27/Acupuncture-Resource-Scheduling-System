# ClinicFlow · Cài mới máy riêng

Bộ diễn tập dùng tên miền đuôi `.test`, cơ sở dữ liệu trống và chứng thư thử. Không dùng dữ liệu thật. Không chạy trên máy có Transport, trên máy UAT dùng chung hoặc trên CSDL đã có. Không đổi cấu hình DNS, proxy hoặc dịch vụ của dự án khác.

## 1. Kiểm gói

Trên máy dựng có PostgreSQL 18 trong `CLINICFLOW_DRILL_BIN` hoặc `tmp/pgsql/bin`, chạy tại repo với Node đúng `package.json`. Chọn thư mục đầu ra chưa tồn tại.

```sh
npm run web:build
node scripts/web/check-fresh.mjs --archive tmp/rehearsal-01
```

Lệnh thử dùng PostgreSQL tạm và npm cache hoặc registry đã cấu hình. Lệnh `node scripts/web/check-fresh.mjs --headed` chạy riêng kiểm Chrome. Gói `rehearsal` không dùng để mở cho khách. Sau khi kiểm G5 trên main sạch, mới dùng `node scripts/web/pack-fresh.mjs tmp/release-01 --candidate` và thử đúng gói ứng viên trước G6. Không sửa nhãn trên gói đã dựng. Luồng GitHub cho UAT độc lập với máy này.

Đối chiếu SHA-256 của tệp nén với giá trị nhận qua kênh độc lập trước khi giải nén. Giải nén vào thư mục mới bằng tài khoản dựng. Dùng bản `deploy/production/verify.mjs` đáng tin cậy từ nguồn đã duyệt. Đối số cuối là SHA-256 của `KIT.json`, khác SHA-256 của tệp nén.

```sh
umask 022
node /trusted/verify.mjs ./clinicflow "$MANIFEST_SHA256"
cd clinicflow
npm ci --omit=dev --ignore-scripts --no-audit --no-fund
```

Thư viện được cài theo package-lock, cần cache tương ứng hoặc registry. Gói không mang node_modules, tệp môi trường, mật khẩu hoặc khóa. Đặt cây đã kiểm ở `/opt/clinicflow`, thuộc root và chỉ đọc với tài khoản ứng dụng. Giữ cả node_modules chỉ đọc. Kiểm kê lúc chạy đối chiếu phần đóng gói, không bao gồm thư viện npm đã cài.

Giải nén với `--no-same-owner --no-same-permissions` trên Linux. Kiểm toàn bộ cây cài đặt kể cả thư viện thuộc root và không cho nhóm hoặc người khác ghi. Lệnh dưới phải không trả dòng nào. Nếu sai, dừng và dựng lại trong thư mục sạch từ nguồn tin cậy.

```sh
find /opt/clinicflow ! -type l \( ! -user root -o -perm /022 \) -print
```

## 2. Máy Linux mới

Dùng Linux x64 có systemd, Node đúng bản tại `/usr/bin/node`, PostgreSQL 18 cùng pg_trgm, btree_gist, psql và cụm riêng. Tạo hai tài khoản hệ điều hành không mật khẩu, không sudo, không dùng chung nhóm ghi. Giữ quyền quản trị cụm riêng. Đặt PostgreSQL ở cổng 5432, socket `/var/run/postgresql`, chỉ lắng nghe localhost. Đối chiếu `pg_hba.conf.example` với [peer của PostgreSQL 18](https://www.postgresql.org/docs/18/auth-peer.html) và giữ đường quản trị cục bộ. Không mở cổng DB ra ngoài.

Chuẩn bị `/etc/clinicflow` do root quản lý. Trong thư mục đó ghi riêng `manifest.sha256` một dòng ở chế độ chỉ đọc. Hai tài khoản được đọc tệp này, target.json và approval.json. Dùng umask 077 khi tạo. Từ `/opt/clinicflow`, quản trị viên lưu đầu ra của lệnh sau thành `target.json` **một lần**, đối chiếu và lưu ngoài máy cùng hồ sơ triển khai. Không tạo lại datasetId hoặc epoch để khắc phục lỗi.

```sh
node scripts/web/site.mjs target https://clinic.test
```

Với ứng viên dùng tên miền riêng đã duyệt. Bắt buộc có `approval.json` độc lập do người có thẩm quyền cấp, thuộc root và không cho nhóm hoặc người khác ghi. Phải có `manifest`, `revision`, `datasetId`, `epoch`, `origin` khớp, `g6` là GO, `approvedBy` và `deploymentAuthorization` trỏ tới quyết định thật. Đây là rào chắn vận hành do người quản trị máy kiểm soát, không xác minh chữ ký của người duyệt. Gói thử chỉ dùng .test, không có quyết định thật. Giữ riêng thông tin đăng nhập, khóa và cấu hình ngoài cây cài đặt.

Chỉ thực hiện trên cụm trống. Chạy bằng đúng tài khoản ở từng dòng. Hai bước đầu không chạy lại để nâng cấp.

```sh
sudo -u postgres psql -X -d postgres -f deploy/production/prepare.sql
sudo -u clinicflow_install /usr/bin/node scripts/web/site.mjs install
sudo -u clinicflow_web /usr/bin/node scripts/web/site.mjs check
```

Kết quả mong đợi là 62 bảng, chưa có người dùng, trạm, bệnh nhân hoặc lượt, chưa mở nhận, chưa tự phân. Tác vụ tạo CSDL và hai extension tách khỏi giao dịch tạo bảng. Nếu bị ngắt sau prepare, kiểm tra thủ công hai vai trò và CSDL trước khi tiếp tục. Nếu lỗi trong giao dịch cài bảng, xác minh chưa có schema clinicflow rồi mới thử lại lệnh install. Không xóa schema hoặc ghi đè CSDL. Ngừng dùng quyền cài đặt sau bàn giao.

## 3. Bàn giao qua console riêng

Chỉ thực hiện trên thiết bị quản trị tin cậy, tắt ghi màn hình, không đưa bí mật vào tham số hay chat. Chạy trực tiếp bằng `clinicflow_web` dưới kiểm soát của quản trị hệ thống. Lệnh owner hỏi mật khẩu hai lần và hiện mã khôi phục một lần. Lưu mã ngoại tuyến. Các lệnh tiếp theo xác thực Chủ bằng mật khẩu, kiểm quyền và đóng phiên quản trị. Đối chiếu chứng thư, nguồn cấp, mục đích và hạn dùng trước khi ghi. Đăng ký riêng chứng thư kiểm tra dịch vụ và từng trạm. Không chia sẻ khóa riêng giữa các trạm.

```sh
node scripts/web/site.mjs owner "$OWNER_LOGIN" "$OWNER_NAME"
node scripts/web/site.mjs register "$OWNER_LOGIN" /etc/clinicflow/probe.pem
node scripts/web/site.mjs register "$OWNER_LOGIN" "$STATION_CERTIFICATE"
node scripts/web/site.mjs version "$OWNER_LOGIN"
node scripts/web/site.mjs catalog "$OWNER_LOGIN"
node scripts/web/site.mjs resource "$OWNER_LOGIN" "$REVIEWED_RESOURCE_JSON"
node scripts/web/site.mjs account "$OWNER_LOGIN" "$REVIEWED_PROFILE_JSON"
```

Lệnh `version` đọc `expectedConfigVersion` và `expectedRecoveryEpoch`. Khi dịch vụ chưa mở nhận, khai báo từng nguồn lực đã đối chiếu bằng `resource`. Mỗi lệnh dùng một UUID v4 mới cho `key`, lưu lại đúng nội dung và khóa để thử lại khi mất phản hồi. Nếu có thay đổi phiên bản, đối chiếu lại trước khi lập lệnh mới. Ví dụ khung lệnh cho dữ liệu giả, thay các giá trị trong dấu <> bằng giá trị thực từ lần diễn tập.

```json
{"kind":"room","key":"<UUID-v4>","request":{"expectedConfigVersion":1,"expectedRecoveryEpoch":"<epoch>","reason":"Cài thử","data":{"code":"P01","name":"Phòng thử","notes":""}}}
```

| Thứ tự | kind | data trong yêu cầu |
| --- | --- | --- |
| 1 | room | code, name, notes |
| 2 | bed | code, name, kind (TREATMENT_BED hoặc EXAM_DESK), zone trùng mã phòng, sortOrder |
| 3 | machine | code, name, device, mobility (PORTABLE_POOL hoặc FIXED_TO_STATION), storageZone nếu có |
| 4 | employee | code, name, jobTitle, canExamine, canTreat. Tạo mới không cần nhập reason |
| 5 | mount | bedId, expectedVersion của giường, remove bằng null, install là ID máy cố định. Không gắn máy di động |
| 6 | calendar | expectedVersion từ schedule.version và calendar gồm timezone Asia/Ho_Chi_Minh, windows (code, start, end), cutoffBeforeEndMinutes, transferHoldMinutes do cơ sở chọn. Xem lại weekly, exceptions và ca đang chạy trước khi ghi |
| 7 | preferences | tieBreakMode, waitAlertBypasses, waitAlertMinutes, overdueReminderMinutes |
| 8 | group rồi detail | code, name, notes. Bệnh chi tiết ghi thêm groupId |
| 9 | draft | family và definition gồm code, data. Tạo procedures và diagnosis-codes trước, sau đó policies (code DEFAULT), packages. Chỉ tạo nháp |
| 10 | approve | family, code, id, rowVersion từ nháp đã xem, approver theo căn cứ duyệt, replaces bằng null và affected bằng mảng trống. Chỉ dùng cho lần công bố đầu |
| 11 | publish | id và version của nhóm, template gồm fields, notes, sessions, procedures là ID **phiên bản** thủ thuật, diagnoses là ID phiên bản mã bệnh |
| 12 | qualifications | id và expectedVersion của nhân viên, procedureId, start, end, skills theo căn cứ và pha. Gói và năng lực dùng **procedureId**, khác ID phiên bản |
| 13 | limit | id, expectedVersion của nhân viên, limit đã được duyệt |
| 14 | duty | id, expectedVersion của nhân viên, targetStatus. Chỉ ghi theo tình trạng làm việc thực tế. Kiểm pending nếu còn việc phải bàn giao |

Đọc lại `catalog` trên console tin cậy trước khi duyệt. Đối chiếu nội dung nháp trong definitions, giờ và phiên bản lịch trong schedule, nhóm bệnh, mẫu, giường, máy và nhân viên. Xem dữ liệu giả trong `exerciseSetup` ở `scripts/web/check-fresh.mjs` của kho nguồn. Thiếu căn cứ thì giữ nháp. Khi gặp STALE_REVISION, kiểm lại phiên bản và đối tượng liên quan. Không thay khóa để bỏ qua xung đột.

Sau khi bàn giao tài khoản, Điều phối có quyền mở nhận trong ca, nhân viên xác nhận giờ cá nhân, đối chiếu khả năng nhận khám và điều trị. Mở nhận và ghi hồ sơ đi qua các vị trí trên web. Console cấu hình không tạo bệnh nhân hoặc xác nhận thay người thực hiện.

Dùng ID nhân viên trả về làm employeeId trên tài khoản Hướng dẫn, Bác sĩ và KTV tương ứng. Kiểm năng lực từ căn cứ đã duyệt riêng. Không suy từ tên, chức danh hay vị trí. Nhân viên mới mặc định nghỉ. Tạo máy chưa gắn máy vào giường.

Profile tài khoản dùng hợp đồng tạo tài khoản Hệ thống. Ví dụ cấu trúc dưới đây chỉ dùng diễn tập. Không cấp quyền y tế hoặc tài khoản tự động. Mật khẩu tạm chỉ hiện một lần, người nhận phải tự đổi trên trạm đã duyệt trong thời hạn 24 giờ.

```json
{"username":"reception-test","displayName":"Quầy thử","employeeId":null,"roles":[],"grants":[{"position":"RECEPTION","templateId":null,"templateVersion":null,"medicalStaff":false,"permissions":[]}]}
```

Thu hồi một trạm bằng `node scripts/web/site.mjs revoke "$OWNER_LOGIN" "$STATION_CERTIFICATE"`. Kiểm chứng phiên bị chặn. Các lệnh này không gán nhân viên, năng lực, giá hoặc chỉ định mặc định. Trước khi mở ca phải nghiệm thu kênh quản trị danh mục, cấu hình ca, phòng, giường, máy, lịch, quyền theo vị trí và liên kết nhân viên thật. Không dùng fixture hoặc SQL trực tiếp để mở ca.

## 4. Dịch vụ, phục hồi và bàn giao

Chuẩn bị `host.key`, `fullchain.pem`, `stations.pem` (CA trạm), `probe.key`, `probe.pem` và `server-ca.pem` (CA máy chủ) trong /etc/clinicflow. Tệp khóa thuộc root, nhóm clinicflow_web, quyền 0640. Trạm kiểm tra phải được duyệt. Cấu hình phân giải tên .test cục bộ cho diễn tập. Đặt unit `clinicflow.service` trong /etc/systemd/system, kiểm bằng systemd-analyze verify, chạy daemon-reload và start. Kiểm nhật ký, trạng thái active và thử khởi động lại trước khi enable. Dịch vụ chỉ nghe 127.0.0.1 cổng 18445 sau khi thử mTLS. Khi mất [khóa phiên PostgreSQL](https://www.postgresql.org/docs/18/explicit-locking.html#ADVISORY-LOCKS), dịch vụ dừng nhận việc. Sau restart ở chế độ tự phân, Điều phối có quyền phải rà và xác nhận tiếp tục.

Chỉ trên máy riêng sau khi được phép, dùng stream TCP 443 theo mẫu để chuyển nguyên TLS tới 18445. Kiểm nginx -t, kiểm trạm hợp lệ và từ chối trạm chưa đăng ký trước khi mở bên ngoài. Không mở cổng 18445. Không dùng proxy HTTP chuyển tên chứng thư bằng header. Gỡ đường vào riêng và dừng unit nếu smoke lỗi. Không hạ phiên bản trên schema chưa tương thích.

Trước dữ liệu thật cần ổ sao lưu độc lập, tài khoản sao lưu riêng, khóa tách khỏi dữ liệu, trình kiểm giải mã độc lập, kiểm dung lượng và phục hồi thử. Dùng `scripts/web/clinicflow-backup.crontab.example` theo đúng múi giờ chạy cron. Mục tiêu 00:00 Việt Nam mỗi ngày, giữ hai bản tốt, kiểm WAL và nhắc bỏ lỡ. Chưa bật OneDrive cho đến khi kho Microsoft 365 tổ chức được kiểm tải lại và phục hồi. Không dùng OneDrive cá nhân. Thiếu bản phục hồi kiểm chứng, không mở nhận thật.

Chỉ ký G7 sau ca thực tế đủ sáu vị trí, thu hồi trạm, kiểm ngắt mạng, không lộ phiên cũ, sao lưu và chạy thử quy trình sự cố. Lưu bằng chứng gắn với đúng phiên bản, người kiểm và thời điểm. Gói diễn tập không xác nhận các điều kiện này.
