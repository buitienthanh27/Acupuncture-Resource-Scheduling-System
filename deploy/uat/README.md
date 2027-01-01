# ClinicFlow · SSH, VPS dùng chung và CI/CD thử

Mục tiêu đầu tiên là đo ClinicFlow trong ngân sách **4 GiB RAM, SSD 50 GB** trên máy 16 GB đang chạy hai dự án. VPS miễn phí này chỉ dùng cho UAT với dữ liệu giả. Khách hàng sẽ có VPS riêng sau khi đo tải. Cấu hình mới khóa SSH, chứng thư, bí mật và kho sao lưu của khách trên máy riêng. Không chuyển khóa, bộ dữ liệu hay cấu hình CD của UAT sang máy khách. Chưa có quyền cắt chuyển, đổi DNS, nâng CSDL tự động hay phát hành thật. Các lệnh cài đặt phụ thuộc kết quả khảo sát hệ điều hành và mức tải.

**Ca tạm 29/12.** Chủ dự án cho phép thử từ xa qua tên miền phụ do miền chính đã được sử dụng. [Kết quả và giới hạn](../../Docs/process/evidence/oc07-94-vps.md#kiểm-vps-thử-qua-internet--29122026). Dùng bộ chuyển tiếp TCP riêng trên IP ngoài cổng 18444 đến loopback, giữ mTLS. Nginx chung chỉ chuyển hướng hai đường dẫn chính xác `/phong-kham` và `/phong-kham/` sang trang đăng nhập trên bí danh riêng. Khi đóng đợt thử, đối chiếu cấu hình hiện hành và gỡ riêng hai lối vào nếu hết sử dụng. Không chuyển lưu lượng ứng dụng qua Nginx chung. Dùng CNAME www đã trỏ tới máy chủ, chỉ DNS. Khối HTTP-01 riêng của www trên cổng 80 chỉ phục vụ cấp chứng thư. Thử qua `/phong-kham` tại cổng 18444 trên máy đã cấp chứng thư trạm. Mặc định chỉ chấp nhận tên thử uat. Khi dùng bí danh, đặt `CLINICFLOW_UAT_ALIAS` trong môi trường riêng của dịch vụ bằng đúng origin HTTPS dạng `https://www.clinic.test:18444` khớp target.json và chứng thư máy chủ. Không đặt biến này toàn hệ thống. Để kết thúc ca, dừng clinicflow-port.service trước, kiểm đã thu hồi quy tắc UFW 18444, dừng clinicflow-edge.socket cùng clinicflow-edge.service rồi dừng web và PG. Không dùng vùng RAM tạm để kiểm CD, khả năng lưu bền hay sao lưu.

## 1. Tạo khóa trên Windows

Trong PowerShell trên PC, tạo khóa riêng cho tài khoản khảo sát nếu chưa có khóa. Nếu đã có tệp thì giữ nguyên, kiểm tra cặp khóa trước khi dùng. Nhập mật khẩu bảo vệ trực tiếp hai lần. Chỉ sao chép tệp đuôi `.pub`.

```powershell
$key = Join-Path $HOME '.ssh\clinicflow-operator'
New-Item -ItemType Directory -Force -Path (Split-Path $key) | Out-Null
if ((Test-Path -LiteralPath $key) -or (Test-Path -LiteralPath "$key.pub")) { throw 'Tên khóa đã có, giữ nguyên.' }
ssh-keygen -t ed25519 -f "$key" -C "clinicflow-operator"
if ($LASTEXITCODE) { throw 'Chưa tạo được khóa.' }
Get-Content -LiteralPath "$key.pub" | Set-Clipboard
```

Trong console của nhà cung cấp, dùng Bash của tài khoản thường riêng clinicflow-operator cho khảo sát. Không cấp nhóm docker hay sudo chung. Giữ kết nối quản trị đang có. Nếu nhà cung cấp cho phép thêm khóa vào **máy đang chạy**, dán khóa công khai vào đúng tài khoản. Nếu không có tùy chọn này, dùng lệnh dưới đây trong console **của người dùng đó**. Dán khóa công khai khi Bash hỏi. Chỉ làm tiếp khi dấu khóa người dùng đúng với tệp .pub trên Windows. Lệnh nối thêm, giữ các khóa cũ. Không tạo lại VPS, không khởi động lại sshd.

```bash
(
set -eu
[ "$(id -un)" = clinicflow-operator ] || exit 1
[ ! -L "$HOME/.ssh" ] && [ ! -L "$HOME/.ssh/authorized_keys" ] || exit 1
umask 077
mkdir -p "$HOME/.ssh"
chmod 700 "$HOME/.ssh"
read -r -p 'Dán một dòng khóa .pub từ Windows, rồi nhấn Enter: ' pub
if [[ "$pub" =~ ^ssh-ed25519\ [A-Za-z0-9+/]{68}(\ .*)?$ ]] && printf '%s\n' "$pub" | ssh-keygen -E sha256 -lf -; then
  grep -Fqx -- "$pub" "$HOME/.ssh/authorized_keys" 2>/dev/null || printf '\n%s\n' "$pub" >> "$HOME/.ssh/authorized_keys"
else
  echo "Khóa công khai không hợp lệ"
  exit 1
fi
chmod 600 "$HOME/.ssh/authorized_keys"
for f in /etc/ssh/ssh_host_{ed25519,rsa,ecdsa}_key.pub; do
  if [ -s "$f" ]; then ssh-keygen -E sha256 -lf "$f"; fi
done
)
```

Lệnh cuối cho dấu máy chủ để đối chiếu độc lập. Máy thử có khóa máy chủ RSA 3072 và chấp nhận khóa người dùng Ed25519. Giữ thuật toán an toàn mặc định của OpenSSH và đối chiếu đúng dấu khóa máy chủ. Trên Windows, thêm mục sau vào `$HOME\.ssh\config` trước các thiết lập chung, giữ nguyên các mục cũ. Thay máy, cổng và người dùng. Chọn bí danh chưa dùng.

```sshconfig
Host clinicflow-uat
    HostName VPS_IP_OR_DNS
    Port 22
    User VPS_USER
    IdentityFile ~/.ssh/clinicflow-operator
    IdentitiesOnly yes
    PreferredAuthentications publickey
    ForwardAgent no
```

```powershell
ssh -G clinicflow-uat | Select-String '^(hostname|port|user|identityfile|forwardagent) '
ssh -o StrictHostKeyChecking=ask clinicflow-uat 'id -un; uname -s'
```

Chỉ nhập `yes` khi SHA256 đúng với console. Nếu lệch, dừng để xác minh. Không xóa known_hosts để bỏ qua cảnh báo. Mật khẩu khóa nhập ngay trên Windows. Nếu muốn công cụ trên máy này truy cập mà không hỏi lại, chủ máy có thể bật [ssh-agent của Windows](https://learn.microsoft.com/en-us/windows-server/administration/openssh/openssh_keymanagement) tạm thời bằng PowerShell quản trị (`Set-Service -Name ssh-agent -StartupType Manual` rồi `Start-Service -Name ssh-agent` nếu đang tắt). Tại PowerShell của chính người dùng, chạy `ssh-add "$HOME\.ssh\clinicflow-operator"`, sau đó kiểm `ssh -o BatchMode=yes -o StrictHostKeyChecking=yes clinicflow-uat 'id -un'`. Khi xong, gỡ riêng khóa bằng `ssh-add -d "$HOME\.ssh\clinicflow-operator"`. Khôi phục trạng thái dịch vụ cũ nếu không ảnh hưởng người khác. Không gửi khóa riêng, mật khẩu, tệp cấu hình thật hay thông tin người bệnh. Chỉ báo bí danh, kết quả đăng nhập và dấu máy chủ công khai.

Nếu dùng Git Bash, chạy lệnh đọc tệp .pub trên máy Windows. Khi kết nối gặp lỗi, đối chiếu dấu công khai giữa hai máy bằng ssh-keygen -lf, kiểm tên authorized_keys và quyền 0700, 0600. Tránh dán nội dung nhạy cảm vào log hoặc chat.

## 2. Đo nền trước khi cài

[Trạng thái đã kiểm trên máy thử](../../Docs/process/evidence/oc07-94-vps.md#kiểm-môi-trường-linux-trước-uat). Hiện chỉ có bộ mẫu trong thư mục riêng. Không cho tài khoản khảo sát cài các tệp này lên hệ thống.

Từ thư mục dự án trong PowerShell, gửi [chương trình chỉ đọc](observe.py) qua stdin. Yêu cầu Python 3 trên Linux. Nếu thiếu, khảo sát thủ công trước khi cân nhắc cài. Không tải mã dự án hay khóa lên máy này để khảo sát.

```powershell
Get-Content -Raw -LiteralPath .\deploy\uat\observe.py | ssh -T -o BatchMode=yes -o StrictHostKeyChecking=yes clinicflow-uat 'python3 -B -'
Get-Content -Raw -LiteralPath .\deploy\uat\observe.py | ssh -T -o BatchMode=yes -o StrictHostKeyChecking=yes clinicflow-uat 'python3 -B - --seconds 1800 --interval 5'
```

Đo lúc hai hệ thống cũ bận và lúc sao lưu. Ghi riêng từng khoảng. Kiểm bản Linux, systemd, cgroup v2, CPU, RAM khả dụng thấp nhất, I/O, dung lượng thật, cổng và dịch vụ hiện có. Chỉ đọc tên và trạng thái dịch vụ có liên quan, không đọc biến môi trường hay nhật ký của hai dự án. Kiểm đường cứu hộ, lịch backup, UID, tên unit, mount, địa chỉ loopback IPv4/IPv6 và xung đột cổng trực tiếp trên máy. Kết quả `listening` chỉ là ảnh chụp TCP tại thời điểm đầu. Nếu trùng tên hoặc cổng, thiếu đường cách ly hoặc có dấu hiệu cạn tài nguyên, dừng tại khảo sát. Không dừng dịch vụ hiện hữu để nhường chỗ.

### Ngân sách thử và cách ước tính

Đọc `measurements.volume_status` trước khi dùng số đo đĩa. `non_block` bao gồm vùng tạm trong RAM, `shared` bao gồm hai phân vùng cùng đĩa, `unknown`, `not_mounted` hoặc `changed` cần kiểm tra lại. Các trường hợp này không đưa ra dự toán ổ. `separate_block` chỉ cho biết Linux nhìn thấy thiết bị khối tách biệt với ổ hệ thống và ổ cha. Vẫn cần đối chiếu với nhà cung cấp về SSD, nhận dạng volume, nơi chứa Transport, vị trí WAL và kho sao lưu. Không tự gắn, định dạng hoặc dùng chung ổ để lấp khoảng trống bằng chứng.

Với ổ riêng đã xác nhận, lấy nhiều mẫu có thời gian cách nhau. `measurements.volume_io` ghi tổng yêu cầu, byte, MiB/giây và thời gian chờ trung bình của từng chiều đọc và ghi cho cả thiết bị. Theo [bộ đếm Linux](https://docs.kernel.org/block/stat.html), mỗi sector trong thống kê là 512 byte. Không coi trung bình này là p95 API hay độ trễ riêng của PostgreSQL. Bỏ số đo I/O khi thiếu mẫu, mất bộ đếm hoặc bộ đếm bị đặt lại. Không đo I/O của ổ chung.

Trên PC thử, chạy `npm run web:build` rồi `node scripts/oc07-restore-drill.mjs --writes` cho ca tranh chấp nhanh. Dùng `npm run test:station-load` để thử đồng thời với sao lưu và đối chiếu bản chụp sau ghi, `npm run test:web-pitr` để thử phát lại WAL. Mỗi lệnh dùng cụm PostgreSQL 18 riêng trong `tmp`. Đối chiếu `overlap` với số đợt lệnh có tiến trình sao lưu hoạt động ở cả hai lần kiểm đầu và cuối. Nếu bằng 0, chưa chứng minh ghi trong lúc sao lưu vật lý. Kết quả trên PC và VPS xem [biên bản đo tải](../../Docs/process/evidence/oc07-write-load.md).

| Thành phần | Cấu hình ban đầu |
|---|---|
| [Nhóm ClinicFlow](clinicflow.slice) | Tối đa tổng một lõi CPU, ưu tiên CPU và I/O thấp. RAM bắt đầu thu hồi ở 2.5 GiB, trần 3 GiB, không dùng swap của nhóm. Dự trù thêm 1 GiB hệ điều hành cho máy riêng. |
| [Web và API](clinicflow-uat.service) | Một tiến trình Node, heap cũ 512 MiB, cả dịch vụ tối đa 1 GiB. Pool 8 kết nối. |
| [Cụm PostgreSQL 18 riêng](postgresql.conf) | Tối đa 1.5 GiB, 24 kết nối, bộ đệm 256 MiB, work_mem 4 MiB cho từng phép xử lý. Giữ cơ chế ghi bền. |
| Cài gói và sao lưu | Tối đa 512 MiB mỗi tác vụ, chạy lệch giờ, cùng chịu trần nhóm. Build và kiểm thử trên GitHub. |
| Đĩa | Hệ tệp riêng tối đa 50.000.000.000 byte dưới `/srv/clinicflow-uat`. Dự trù 8 GB hệ điều hành và 2 GB cho lần cập nhật kế tiếp, còn ít nhất 25% trống. |

Đây là giới hạn thử, không bảo đảm tài nguyên riêng như máy ảo. Hai dự án kia vẫn chia sẻ CPU, thiết bị đĩa, mạng và nhân hệ điều hành. Mức 8 GB cho OS, 2 GB cho lần cài và 25% dự phòng là giả định cần đo lại. Bộ nhận kiểm trước cài và trước chuyển bản. Máy dùng chung cần còn ít nhất 4 GiB RAM khả dụng ở hai thời điểm đó. Dung lượng thiếu thì giữ bản đang chạy và kiểm cache, thư mục chưa kích hoạt, WAL và sao lưu. Không tự xóa dữ liệu. Lưu ý riêng phần áp lực đĩa trong ca, việc chặn CD chỉ bảo vệ lúc cập nhật.

1. So nền với cùng khung giờ khi có ClinicFlow. Thử 1, 6 rồi 20 phiên giả lập, gồm điều phối, nhập liệu, báo cáo, SSE và sao lưu. Ghi p95, tỷ lệ lỗi, độ chậm khi có tải nền và ảnh hưởng đến hai ứng dụng cũ. Dừng khi có OOM, thiếu đĩa, nghẽn kéo dài hoặc suy giảm ứng dụng khác. Không lấy chênh lệch tổng RAM toàn VPS làm RAM ClinicFlow.
2. Chạy lại lệnh đo khi nhóm hoạt động. Trong bài thử ưu tiên `--interval 1`. So đỉnh mẫu `memory.current` với `memory.peak` từ khi tạo nhóm, lưu delta OOM, high và số kỳ giới hạn CPU. Khi có áp lực RAM, bộ đếm giảm, thiếu nhóm hoặc mẫu ngắn, không lấy kết quả làm căn cứ chọn RAM. Không đặt lại bộ đếm hệ thống.
3. Ước tính RAM máy riêng bằng 1.25 × đỉnh mẫu ClinicFlow cộng 1 GiB. Đĩa bằng (đỉnh dung lượng chiếm trên ổ riêng + 8 GB + 2 GB) chia 0.75. Đo qua ít nhất hai lần sao lưu đã kiểm và một lần tạo bản kế tiếp để tính phần tạm. Ghi thêm chi phí nhật ký hệ thống, WAL, tăng trưởng dữ liệu và thử khôi phục trên ổ riêng. Không suy ra tuổi thọ 5–10 năm từ vài ngày thử. [Dự toán dài hạn](../../Docs/architecture/08-web-vps.md).
4. Lần đầu đo thăm dò. Chủ dự án chốt ngưỡng, sau đó chạy lại độc lập theo [G1–G4](../../Docs/process/oc07-gates-local.md). Không dùng kết quả Windows hoặc ước tính của script để đóng G6.

Nguồn cấu hình gồm [giới hạn systemd](https://manpages.ubuntu.com/manpages/noble/man5/systemd.resource-control.5.html) và [bộ nhớ PostgreSQL](https://www.postgresql.org/docs/18/runtime-config-resource.html).

## 3. Chuẩn bị máy sau khảo sát

Chỉ áp dụng khi đã kiểm đúng máy, có thể cách ly và có thời gian bảo trì. Mẫu nhắm Linux có systemd và cgroup v2. Không cài đè Node, PostgreSQL, proxy, tường lửa, đồng hồ hay cron của dự án khác. Không tự phân vùng hoặc định dạng đĩa đang có.

1. Cấp mount riêng do root quản lý, kiểm dung lượng vật lý bên dưới. Không dùng chung ổ gốc hay tệp sparse có thể làm đầy ổ của dự án khác. Cấp Node 24.21.0 và npm 12.2.2 riêng ở `/opt/clinicflow-uat/node/bin`, PostgreSQL 18 có hỗ trợ systemd notify tại `/usr/lib/postgresql/18/bin`, GNU tar, sudo, util-linux và OpenSSH. Không chạy lệnh cài PostgreSQL nào có thể tự tạo cụm mặc định hoặc restart dịch vụ cũ. Nếu đường dẫn khác thì điều chỉnh mẫu và kiểm lại trước khi áp dụng.
2. Tạo các tài khoản riêng. Web dùng `clinicflow_uat_web`, PG dùng `clinicflow_pg`, sao lưu dùng `clinicflow_backup`, không cho đăng nhập. Bot `clinicflow_deploy` chỉ dùng lệnh SSH cố định. Tạo `app` và `app/releases` dưới mount, chủ `clinicflow_deploy:clinicflow_release` mode 2750. Web được đọc qua nhóm clinicflow_release. Tạo `app/tmp` 0700 cho deploy. Đặt `app/HOLD` trước khi cấu hình và dùng `flock` trên `app/deploy.lock` khi đặt hoặc bỏ HOLD. Tách thư mục `pgdata`, `wal` của PG, `backups`, `scratch` của tài khoản sao lưu, mỗi thư mục 0700.
3. Cài Python 3 tại `/usr/bin/python3` nếu máy thử chưa có và đã được phép. Đặt [observe.py](observe.py), [receive.mjs](receive.mjs), [dispatch.sh](dispatch.sh) và [run.sh](run.sh) vào `/usr/local/lib/clinicflow/`, root sở hữu, chỉ root được sửa. Kiểm [sudoers](sudoers.example) bằng `visudo -cf` trước khi đặt tệp riêng mode 0440. Trước khi cấp quyền CD, dùng tài khoản triển khai chạy `/usr/bin/python3 -I -B /usr/local/lib/clinicflow/observe.py --verify-volume`. Chỉ đi tiếp khi lệnh trả về mã thiết bị ổ riêng và đã xác nhận đúng volume. Bộ nhận gói kiểm lại trước khi nhận tệp, trước giải nén và trước chuyển bản. Thiếu công cụ, sai ổ hoặc thiết bị thay đổi đều dừng. Bộ chuyển lệnh chỉ khởi chạy [systemd-run](https://manpages.ubuntu.com/manpages/noble/man1/systemd-run.1.html) dưới UID deploy. Không thực thi gói bằng root. Cài slice và các unit vào `/etc/systemd/system/`, kiểm bằng `systemd-analyze verify` rồi mới `systemctl daemon-reload`. Không bật tự khởi động khi chưa kiểm bản thử.
4. Tạo cụm mới độc quyền bằng initdb của PG18 với chủ clinicflow_pg, xác thực local peer và host scram-sha-256. Đặt [postgresql.conf](postgresql.conf) và [pg_hba.conf](pg_hba.conf) ở `/etc/clinicflow-uat`, chỉ root sửa, PG được đọc. Kiểm cấu hình thực tế kể cả postgresql.auto.conf. [Dịch vụ PG](clinicflow-pg.service) dùng loopback 55439 cho sao lưu và socket `/run/clinicflow-pg` cho ứng dụng. Không đụng cụm 5432.
5. Tạo CSDL tách biệt `clinicflow_uat`, schema `clinicflow` và tài khoản LOGIN `clinicflow_uat_web` dùng peer qua socket `/run/clinicflow-pg`. Tài khoản không sở hữu bảng, không có quyền CREATE trên DB, public hay clinicflow, không kế thừa vai trò khác. Cài `btree_gist` và `pg_trgm`. Người quản lý CSDL nạp riêng bộ dữ liệu giả đã rà gồm 62 bảng theo `physicalTables` của `scripts/web-migrations.mjs` và cấp quyền đúng migration cho runtime. Áp dụng 5.14A bên dưới trước khi khởi động, kiểm quyền bằng tài khoản dịch vụ. Không trỏ vào bộ thật, không chạy script demo, không nhập tay phiên, tài khoản hoặc quyền. Thiếu bộ giả, người quản trị ban đầu hay trạm được phê duyệt thì dừng trước CD.
6. Đối chiếu SQL thực tế và lịch sử nâng cấp với [danh sách chuẩn](../../scripts/web-migrations.mjs) bằng người có quyền. Sau khi khớp, quản trị ghi riêng SHA-256 của lô SQL vào `/etc/clinicflow-uat/approved-batch` cho deploy chỉ đọc. Cập nhật [target.json](target.json.example) bằng tên miền HTTPS, datasetId và epoch của bộ giả cùng dấu này. Không chép dấu từ gói chưa kiểm để bỏ qua lỗi. Khi đổi schema, khóa CD, sao lưu, thử nâng cấp và phục hồi độc lập trước khi duyệt lại. Kiểm lúc khởi động chỉ kiểm điều kiện cơ bản, không thay đối chiếu cấu trúc.
7. Thư mục `/etc/clinicflow-uat` do root quản lý. Chỉ cho tiến trình web đọc `target.json`, `host.key`, `fullchain.pem`, `stations.pem` (CA cấp cho trạm), `probe.key`, `probe.pem` và `server-ca.pem` (CA tin cậy cho máy chủ). Đặt khóa riêng root:clinicflow_uat_web 0640. Tài khoản deploy chỉ cần quyền đi qua thư mục và đọc approved-batch. Tạo chứng thư riêng từng trạm và một trạm kiểm tra không có tài khoản người dùng. Đăng ký qua cơ chế phê duyệt trạm có nhật ký trên đúng epoch trước khi khởi động. Giữ khóa ký CA ngoài máy. Không lấy chứng thư tự ký trong test đưa lên VPS.
8. Trên VPS thử, cổng 18443 có dịch vụ khác. Mẫu dùng 18444. Kiểm lại trước khi mở. Origin có cổng tường minh phải khớp cổng nghe và cổng ở hai đầu đường hầm. Không tự đổi cổng khi có xung đột. Dùng đường hầm [SSH](https://man.openbsd.org/ssh.1) của người vận hành cho lần thử đầu. Trên máy thử riêng, ánh xạ tên `uat.clinic.test` về `127.0.0.1`, dùng chứng thư đúng tên và mở `https://uat.clinic.test:18444`. Kiểm người dùng SSH được phép chuyển tiếp cục bộ. Nếu bị cấm, không nới quyền của tài khoản khác. Không dùng tài khoản bot để chuyển tiếp.

```powershell
ssh -N -o ExitOnForwardFailure=yes -L 127.0.0.1:18444:127.0.0.1:18444 clinicflow-uat
```

[Host UAT](../../scripts/web/uat.mjs) phục vụ web, API và SSE qua cùng địa chỉ. Kiểm GET /login bằng trạm đã đăng ký trước khi báo sẵn sàng. Không thay `localhost:5173` khi phát triển. Không bật proxy 80/443 trên VPS chung. Hai trạm ở hai mạng thật cần tuyến VPN hoặc TCP được duyệt giữ mTLS tới Node. Không tin header thay chứng thư.

### Kiểm quyền ảnh trước khi mở web · 5.14A

Sau nâng cấp qua 097, cấp quyền lại hoặc khôi phục, giữ HOLD. Chủ CSDL được ủy quyền kiểm đúng cụm và áp dụng trên bộ UAT giả riêng. Không sửa checksum của migration cũ.

```sql
BEGIN;
DO $$
BEGIN
  IF current_database() <> 'clinicflow_uat' THEN
    RAISE EXCEPTION 'Sai CSDL UAT';
  END IF;
END $$;
REVOKE ALL PRIVILEGES ON TABLE clinicflow.patient_identity_images, clinicflow.patient_image_events
  FROM clinicflow_uat_web;
COMMIT;
```

Web tự kiểm cả hai bảng trước khi nhận kết nối. Nếu gặp `UAT_IMAGE_PRIVILEGES_REFUSED`, giữ HOLD và rà quyền cột, quyền qua PUBLIC, quyền kế thừa và chủ sở hữu. Không cấp thêm quyền để vượt kiểm tra. Khi tạo lại CSDL từ bản sao phải kiểm lại bằng tài khoản web. Không tự xóa bảng, ảnh hoặc dấu vết trong bản sao. [Quyết định và bằng chứng G3](../../Docs/process/evidence/oc07-g3-values-identity.md).

## 4. Kết nối GitHub Actions

[Workflow](../../.github/workflows/clinicflow.yml) chạy trên GitHub khi push lên main hoặc chạy thủ công. PR chỉ kiểm tra. Commit nằm trên máy chưa kích hoạt CI. Runner phải đến được SSH qua đường đã duyệt. Nếu chưa có đường kết nối phù hợp, giữ CD tắt. Không mở rộng tường lửa SSH cho toàn Internet.

- Bảo vệ `main`, rà riêng thay đổi workflow, script, package-lock và quyền triển khai. Tạo [Environment](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments) tên `clinicflow-uat` chỉ cho nhánh main, không cho tag hoặc PR. Kiểm gói GitHub hỗ trợ môi trường và giới hạn nhánh. Nếu chưa hỗ trợ, giữ CD tắt.
- Tạo cặp SSH **khác** cho bot bằng `ssh-keygen -t ed25519 -f "$HOME/.ssh/clinicflow-actions-uat" -C "clinicflow-uat-actions"` ở máy quản trị, tránh ghi đè. Luồng này dùng khóa chuyên dụng không hỏi mật khẩu lúc chạy. Chỉ cấp phần công khai theo [mẫu restrict và forced command](authorized_keys.example) cho clinicflow_deploy, dùng tệp authorized_keys do root quản lý, chặn shell tự do, mật khẩu và chuyển tiếp. Kiểm `sshd -t`, xác nhận lệnh sai bị từ chối. Xem [OpenSSH](https://man.openbsd.org/sshd.8#AUTHORIZED_KEYS_FILE_FORMAT).
- Đặt hai biến môi trường GitHub `UAT_HOST` (DNS SSH hoặc IPv4, không kèm giao thức) và `UAT_PORT`. Đặt hai **environment secrets** là `UAT_SSH_KEY` chứa khóa bot nhiều dòng và `UAT_KNOWN_HOSTS` chứa đúng dòng khóa công khai máy chủ đã đối chiếu console. Định dạng `uat.tenmien.vn ssh-ed25519 AAAA…` cho cổng 22 hoặc `[uat.tenmien.vn]:2222 ssh-ed25519 AAAA…` cho cổng khác. Không dùng ssh-keyscan chưa kiểm, không tắt StrictHostKeyChecking. Không đưa khóa quản trị, mật khẩu DB hay khóa CA vào GitHub.
- Sau khi workflow đã lên main, kiểm CI trước với CD tắt. Thực hiện lần thử đầu ngoài ca, bỏ HOLD có kiểm soát, bật **repository variable** `OC07_UAT_ENABLED=true` rồi chạy Actions → ClinicFlow web → Run workflow trên main. Từ đó mỗi push lên main chạy tự động. Nếu cần khóa, tắt biến và đặt HOLD trên VPS dưới flock, kiểm cả lần chạy đang tiến hành. Không hủy ngang lúc chuyển phiên bản. Khi mở lại chạy một lần mới trên main. Khởi động lại làm người dùng phải đăng nhập lại, không cập nhật giữa ca.
- CI dùng quyền đọc source, các action [ghim theo SHA](https://docs.github.com/en/actions/reference/security/secure-use), DB Docker tạm qua compose, kiểm spec, lint, type, test, build, mTLS và Chrome. CD chỉ lấy gói từ job đạt, so SHA và HEAD, chuyển qua SSH có kiểm khóa. [Khóa đồng thời](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency) và số lần chạy tăng dần ngăn chồng bản. Giữ inventory và lần chạy bên ngoài VPS. CI không thay audit phụ thuộc hay G5 phát hành.

## 5. Kiểm sau cập nhật và xử lý sự cố

Đối chiếu `current`, `previous`, `last-run`, `systemctl status clinicflow-uat` và nhật ký đã lược thông tin. Thử HTTPS từ hai mạng đã cấp, login, nhận đúng việc, SSE và thu hồi. Thử bản sai dấu, HOLD, phiên bản cũ, trạm bị thu hồi. Nếu chưa từng kích hoạt thành công, không có previous. Nếu cùng số lần chạy đã nhận hoặc thư mục còn lại sau lỗi, kiểm rồi dùng Run workflow mới. Không giữ các bản cũ vô hạn, kiểm dung lượng và lưu bằng chứng trước dọn. Không xóa bản hiện tại hoặc bản cần để quay về.

Trước chuyển bản, lỗi cài hoặc sai dấu phải giữ nguyên bản chạy. Sau chuyển, lỗi restart tạo HOLD. Nếu mất kết nối, timeout hoặc kết quả chưa rõ thì khóa cập nhật, dừng ghi, đối chiếu tiến trình và giao dịch trước khi thử lại. Nếu chưa có ghi mới, kỹ thuật kiểm tương thích rồi chuyển bản cũ theo quy trình được phê duyệt. Nếu đã ghi, giữ dữ liệu phát sinh, lập chênh lệch và chỉ mở đúng một nguồn sau khi người có quyền duyệt. Không phục hồi đè bằng script CD. Xem [ca C06–C07](../../Docs/process/evidence/oc07-94-vps.md).

## 6. Sao lưu và phục hồi thử

Giữ công cụ đã kiểm ở `/opt/clinicflow-uat/ops` do root quản lý tách khỏi release. `backup.json` dùng database clinicflow_uat, schema clinicflow, TCP 127.0.0.1 cổng 55439, user clinicflow_backup chỉ có quyền đọc và replication cần thiết. Passfile riêng 0600, cấu hình kiểm đúng dataset, epoch, bin, người xác minh độc lập và khóa công khai của chủ. Đặt kho thế hệ và scratch riêng ngoài PGDATA. Đặt `wal.json` của PG riêng, kiểm systemId và kho WAL nằm ngoài hai thư mục trên. Khóa giải mã do chủ giữ ngoài máy.

Sau khi kiểm đường ghi và chuyển đi độc lập, thử [archive.conf](archive.conf.example) trên cụm thử duy nhất. Mốc 300 giây là giá trị thăm dò, đo dung lượng WAL thực và cảnh báo khi lưu lỗi hoặc chậm. Kiểm chuyển đoạn, đọc lại và khôi phục trước khi bật lịch. [Unit sao lưu](clinicflow-backup@.service) dùng chung giới hạn ClinicFlow. Dùng duy nhất [cron UAT](backup.cron.example) theo múi giờ daemon có sẵn, 00:00 Việt Nam và chạy bù khi khởi động. Không cài đồng thời cron cũ. Theo dõi lỗi unit và cảnh báo thiếu bản thứ hai. Giữ hai bản đã kiểm cùng WAL cần thiết và bản mã hóa độc lập ngoài VPS. Thử khôi phục cả hai sang cụm cách ly. Không cài cron tự động bằng CI. Cloudinary tiếp tục hoãn. Xem [biên bản 9.4](../../Docs/process/evidence/oc07-94-vps.md).
