# OC-07 · 8.8 · Sao lưu ngoài máy bằng OneDrive Microsoft 365

**31/12/2026 · Kiểm trên máy phát triển, dùng dữ liệu giả.** Theo [1.10A](../oc07-gates-local.md), [quyết định của chủ dự án](../current.md) và [LAN-05, LAN-06](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md), OneDrive của tổ chức thay Cloudinary cho web. Chưa kết nối tài khoản thật, sửa VPS hay kích hoạt tác vụ từ xa. 8.8 vẫn mở.

## Đường đi của bản sao

1. [Cron tại máy](../../../scripts/web/clinicflow-backup.crontab.example) tạo bản nền lúc 00:00 Việt Nam và chạy bù sau khi máy lên. Kho local giữ hai bản tốt gần nhất, giữ riêng bản ghim và WAL cần thiết. Không gọi Microsoft Graph trong giao dịch, tiến trình lưu WAL hoặc tác vụ tạo bản nền.
2. [Tác vụ sao chép](../../../scripts/web/onedrive.mjs) đọc hai ngày mới nhất đã công bố và WAL đã đóng của đúng cụm, bộ dữ liệu, kỳ khôi phục và khóa. Chỉ gửi khối dữ liệu đã mã hóa, tối đa 8 MiB mỗi khối, và một chỉ mục kỹ thuật gồm thông tin nguồn, ngày, mã băm, tên đoạn WAL và manifest chứa khóa phiên đã bọc. Định danh kỹ thuật và ngày có thể đọc được. Không gửi tên tệp người dùng, khóa giải mã riêng, dữ liệu rõ hoặc mật khẩu PostgreSQL.
3. [Bộ kết nối Graph](../../../scripts/web/onedrive-graph.mjs) lấy từng khối về so từng byte, kiểm mã băm toàn tệp và công bố chỉ mục sau cùng. Gửi lại cùng dữ liệu dùng cùng tên theo SHA-256. Mất phản hồi thì đọc lại trước khi thử ghi. Không ghi đè tệp sai, tự xóa hay đồng bộ xóa từ máy lên cloud.
4. Chỉ nhận biên nhận `COPY_VERIFIED` khi đã đọc lại đúng cả chỉ mục. Lưu giá trị `snapshot` trong sổ có kiểm soát ngoài máy và ngoài OneDrive cùng hai ngày và khoảng WAL. Nếu mất VPS, quản trị cần cấu hình nguồn đã đối chiếu, biên nhận độc lập và quyền truy cập kho. Chủ giữ riêng khóa phục hồi.

## Cách kiểm khi có môi trường thử

- Quản trị cấp ứng dụng Microsoft Entra riêng trong một tổ chức, phê duyệt [quyền ứng dụng Files.ReadWrite.AppFolder](https://learn.microsoft.com/en-us/graph/onedrive-sharepoint-appfolder). Chỉ dùng ứng dụng này cho ClinicFlow. Microsoft cho phép ứng dụng truy cập các thư mục của chính nó, cấu hình công cụ ghim thêm một ổ và một tên máy tải. Không dùng thư mục OneDrive cá nhân.
- Cấp một ổ thử không có hồ sơ thật. Kiểm tra `driveId`, địa chỉ SharePoint HTTPS của ổ và tên máy trả trong [chuyển hướng tải tệp](https://learn.microsoft.com/en-us/graph/api/driveitem-get-content?view=graph-rest-1.0). Nếu tên máy khác cấu hình thì dừng kiểm và xác minh với quản trị. Không chuyển tiếp token Graph tới URL tải, không ghi URL tạm vào log.
- Trên máy thử, đặt cấu hình và tệp bí mật [của ứng dụng](https://learn.microsoft.com/en-us/graph/auth-v2-service) trong thư mục riêng 0700, tệp 0600 ngoài PGDATA, kho sao lưu, nơi nhận và mã nguồn. Chỉ dùng đường dẫn tuyệt đối. `secretFile` trỏ đến tệp chỉ chứa giá trị bí mật, không đưa giá trị vào tham số, Git hay chat. Không sử dụng khóa giải mã của Chủ làm bí mật ứng dụng.

Cấu trúc cấu hình minh họa, thay mọi chỗ trong ngoặc nhọn bằng thông tin đã xác minh. Năm trường đầu lấy theo cấu hình WAL của nguồn.

```json
{
  "target": "/srv/clinicflow/backup",
  "datasetId": "<UUID bộ dữ liệu>",
  "epoch": "<UUID kỳ khôi phục>",
  "systemId": "<mã cụm PostgreSQL dạng số>",
  "keyRef": "<SHA-256 khóa công khai, 64 ký tự hex thường>",
  "tenantId": "<UUID tổ chức>",
  "clientId": "<UUID ứng dụng>",
  "driveId": "<mã ổ OneDrive thử>",
  "downloadHost": "<tổ-chức>-my.sharepoint.com",
  "secretFile": "/etc/clinicflow/mirror/credential"
}
```

Sau khi được cấp môi trường, chạy trong gói đã dựng. Dùng biên nhận đã lưu riêng cho biến `SNAPSHOT_SHA256`. Thư mục nhận phải có sẵn, riêng tư và tách khỏi kho nguồn, kể cả khi kho nguồn không còn.

```sh
node scripts/web/onedrive.mjs --push /etc/clinicflow/mirror/config.json
node scripts/web/onedrive.mjs --fetch /etc/clinicflow/mirror/config.json "$SNAPSHOT_SHA256" /srv/clinicflow/restore-test
```

`CIPHERTEXT_VERIFIED` xác nhận đã dựng đủ tệp mã hóa vào thư mục mới. Công cụ không tự đổi nguồn, giải mã hay khởi động PostgreSQL. Trên máy tách biệt, Chủ mở khóa, xác thực dữ liệu, chạy `pg_verifybackup`, [phát lại WAL đến mốc đã chọn](oc07-web-pitr.md), đối chiếu OPS-05 và cấp lại trạm an toàn. Nếu còn sai lệch, giữ chặn ghi. Chưa coi kết quả tải tệp là đủ để mở vận hành.

## Gửi bổ sung và kiểm ổ nhận sau mốc 60a7d85

Chỉ chạy khi có biên nhận độc lập của lần gửi thành công gần nhất. Không chọn biên nhận bằng cách liệt kê tệp trên OneDrive. Chạy tuần tự và giữ biên nhận cũ để còn phục hồi về mốc trước.

```sh
node scripts/web/onedrive.mjs --append-wal /etc/clinicflow/mirror/config.json "$SNAPSHOT_SHA256"
```

- `WAL_APPENDED` trả mã `snapshot` mới, số tệp bổ sung `added`, hai ngày và dải WAL. Lưu biên nhận mới riêng rồi cập nhật biến `SNAPSHOT_SHA256` từ sổ trước lần dùng tiếp theo. `WAL_UNCHANGED` giữ mốc cũ, không gửi tệp.
- Khi có tệp mới, công cụ đối chiếu biên nhận của đoạn WAL cuối với nguồn và đọc lại toàn bộ đoạn đó trên kho trước khi gửi thêm. Nếu không có tệp mới, chỉ đọc chỉ mục từ kho. `WAL_UNCHANGED` chưa chứng minh nội dung trên kho còn đủ.
- Khi gặp `REMOTE_RETRY`, giữ biên nhận cũ để thử lại sau khi khôi phục kết nối. Khi gặp `REMOTE_MISMATCH`, `WAL_GAP` hoặc `WAL_MISMATCH`, đối chiếu nguồn và kho, không bỏ qua đoạn lỗi. Nếu một khối mất và nguồn còn nguyên, `--push` kiểm đủ và có thể gửi bù. Công cụ từ chối ghi đè khối sai nội dung. Vẫn cần `--push` định kỳ để kiểm các khối cũ hơn và khi đổi bản nền (`GENERATION_CHANGED`).
- Khi nhận về, công cụ kiểm thông tin nguồn từng tệp trước khi tải dữ liệu. Sau khi nhận đủ các khối, kiểm lại bản nền, từng đoạn WAL và biên nhận trên đĩa trước khi chuyển thư mục tạm thành `snapshot`. Xem [diễn tập lỗi đoạn nối và tệp tạm](oc07-wal-link-recovery.md).
- Chưa bật lịch gửi. Tốc độ tăng WAL, độ trễ, hạn mức và khôi phục trên ổ thử của tổ chức cần đo riêng.

Trước khi tải, kiểm dung lượng trống trên đúng ổ nhận bằng biên nhận đã chọn.

```sh
node scripts/web/onedrive.mjs --check-space /etc/clinicflow/mirror/config.json "$SNAPSHOT_SHA256" /srv/clinicflow/restore-test
```

`CIPHERTEXT_SPACE_OK` trả số byte ước tính `requiredBytes` và đang trống `availableBytes` dạng chuỗi. Phép tính làm tròn theo khối cho tệp mã hóa, thông tin kèm theo và thư mục. Chưa tính vùng giải mã, PostgreSQL và dung lượng phát sinh khi phát lại WAL. Lệnh không giữ chỗ. `--fetch` kiểm lại trước khi tải khối dữ liệu và xác minh toàn bộ khi tải. Nếu thiếu chỗ, kiểm mã `SPACE`, cấp đủ dung lượng rồi thử lại. [Bằng chứng diễn tập](oc07-60a7d85-local.md).

## Kiểm khoảng WAL cần phục hồi

Khi đã được cấp môi trường thử, lấy `SNAPSHOT_SHA256` từ biên nhận độc lập. Xác định `FIRST_WAL` và `LAST_WAL` từ bản nền cần dùng và mốc đã ghi nhận riêng tại nguồn. Mỗi tên đoạn có 24 ký tự hex viết hoa, thuộc cùng một dòng thời gian. Có thể dùng cùng một đoạn cho hai đầu nếu chỉ kiểm sự hiện diện của một điểm. Không lấy đầu và cuối từ chính chỉ mục đang cần kiểm.

```sh
node scripts/web/onedrive.mjs --verify-range /etc/clinicflow/mirror/config.json "$SNAPSHOT_SHA256" "$FIRST_WAL" "$LAST_WAL"
```

- Lệnh chạy được khi mất máy nguồn. Kiểm biên nhận, hai bản nền, thông tin nguồn, khóa và thứ tự các đoạn. Khoảng không hợp lệ trả `INVALID_WAL_RANGE`. Thiếu một đầu trả `WAL_RANGE_MISSING`, gián đoạn ở giữa trả `WAL_GAP`.
- Khi đủ dải, lệnh đọc toàn bộ dữ liệu mã hóa theo khối tối đa 8 MiB, kiểm từng khối và SHA-256 của từng tệp. Kết quả `CIPHERTEXT_RANGE_VERIFIED` kèm số byte tệp đã kiểm. Không ghi ra ổ, không cần khóa riêng, không tải lên. Có chi phí tải xuống toàn bộ.
- Khi đã định phục hồi ngay, có thể dùng thẳng `--fetch` với hai mốc, tránh tải toàn bộ hai lần. `--check-space` cũng nhận hai mốc và chỉ đọc chỉ mục. Hai lệnh cũ bỏ qua cặp tham số cuối vẫn hoạt động, không kết luận đủ WAL cho một mốc cụ thể.

```sh
node scripts/web/onedrive.mjs --check-space /etc/clinicflow/mirror/config.json "$SNAPSHOT_SHA256" /srv/clinicflow/restore-test "$FIRST_WAL" "$LAST_WAL"
node scripts/web/onedrive.mjs --fetch /etc/clinicflow/mirror/config.json "$SNAPSHOT_SHA256" /srv/clinicflow/restore-test "$FIRST_WAL" "$LAST_WAL"
```

Có đủ tên đoạn và đúng mã băm vẫn cần đối chiếu [WAL-Ranges trong manifest PostgreSQL](https://www.postgresql.org/docs/18/backup-manifest-wal-ranges.html), giải mã, phát lại thực tế và kiểm OPS-05. [Bằng chứng sau fff666d](oc07-fff666d-local.md).

## Kiểm thử hồi quy

Chạy `npm run test:web-onedrive` với PostgreSQL 18 thử. [Bộ kiểm Graph](../../../scripts/web/check-onedrive.mjs) và [diễn tập phục hồi](../../../scripts/oc07-restore-drill.mjs) dùng [đầu nhận giả](../../../scripts/demo/onedrive-fixture.mjs) trên đĩa. Không cần tài khoản Microsoft.

- Kiểm sai ổ, sai máy tải, không chuyển token, giới hạn kích thước, mất phản hồi sau ghi, xung đột 409/412, từ chối 403, hết dung lượng 507 và [thử lại có giới hạn theo Retry-After](https://learn.microsoft.com/en-us/graph/throttling).
- Kiểm thiếu một bản nền, sai khóa, sai bộ dữ liệu, thiếu WAL ở giữa, đổi thế hệ khi gửi, hỏng khối hoặc chỉ mục, tách tệp bí mật và dựng lại khi đường dẫn nguồn đã mất. Đối chiếu lại cả hai bản bằng khóa thử.

### Kết quả local ngày 31/12/2026 sau mốc d8ebc0d

| Phạm vi | Kết quả quan sát |
| --- | --- |
| 8.8 · Gửi và tải | 7/7 kiểm thử OneDrive. Cụm PostgreSQL 18 tạo 3 thế hệ, giữ 2. Gửi 14 đoạn WAL cùng hai bản nền và tệp kèm, tổng 49 đối tượng. Gửi lại cùng nội dung không thêm đối tượng. Kiểm 147 lần đọc cho ba lượt gửi, gửi lại và phục hồi. |
| 8.9, 8.24 · Khôi phục | Cả hai bản đã tải về qua Graph mô phỏng đều giải mã, qua `pg_verifybackup` và khớp 54 bảng tại từng mốc gốc. Khi phát lại đến mốc trước giao dịch cuối, hai lần dùng 6 và 3 đoạn WAL, mất 8,020 và 7,729 giây. Đều giữ giao dịch đầu, loại giao dịch sau và bị chặn dùng làm nguồn hiện hành. |
| 8.10, 8.18 · Đối chiếu | Lần thứ ba phát lại từ bản nền mới hơn tới giao dịch cuối bằng 3 đoạn WAL. Khớp cả 54 bảng với nguồn đã dừng. Đổi quyền giữa chừng làm mất hiệu lực kết quả cũ. Hai trạm cũ bị chặn, đăng ký lại một trạm, phiên cũ bị thu hồi, tiếp nhận và tự động điều phối vẫn dừng. Giữ đúng cấu hình, mốc rà 21 ngày và lịch sử tệp kỳ. |
| 8.10, 8.24 · Đo thăm dò | 10,631 giây từ khi bắt đầu dựng lại lần cuối từ tệp tar đã giải mã đến khi xong OPS-05 và đăng ký trạm thử. Không gồm tải qua Internet, mở khóa hoặc thời gian chờ người đối chiếu. Dung lượng tăng lớn nhất quan sát được trong 247 lần lấy mẫu khi phát lại ba lượt là 607.907.840 byte. Đây chưa phải đỉnh toàn quy trình hay số cam kết RTO. |
| 9.4 · Kiểm gói cục bộ | 29/29 ca đóng gói, UAT loopback, bàn giao, phạm vi và Graph, đã gồm 7 ca OneDrive. Gói thử có cả hai mô-đun vận hành. CI và bước kiểm gói G5 đã bổ sung bộ kiểm Graph. Chưa có G5 trên commit mới hoặc gói GitHub tương ứng. |

Bản vá phụ thuộc phát triển đi cùng đợt này cập nhật `minimatch` 11.0.13 → 11.0.31 và hai phụ thuộc gián tiếp. Lint, kiểm kiểu, dựng web, 626/626 kiểm thử ứng dụng đạt. `npm audit --package-lock-only --ignore-scripts` trả 0 cảnh báo khi kiểm. G5 28/28 gần nhất thuộc mốc [fff666d](oc07-fff666d-local.md).

## Giới hạn trước nghiệm thu 8.8, 8.9, 8.10 và 8.24

- Chỉ mục tối đa 16 MiB. Mỗi lần `--push` đọc kiểm toàn bộ cửa sổ WAL hiện có. Có thể tốn băng thông khi lịch sử dài. Kiểm một dòng thời gian liên tục, chưa tự nối các nhánh WAL. Chỉ diễn tập phát lại mới chứng minh đủ WAL từ từng bản tới mốc yêu cầu.
- Lệnh cron gửi riêng chỉ là ví dụ đang tắt. Lỗi quyền, quota hoặc bản hỏng cần báo vận hành, giữ bản tốt cùng biên nhận trước đó. Đối chiếu ngày mới nhất với lịch mong đợi sau mỗi lần chạy. Thử mất Internet, hết dung lượng, thu hồi quyền, chạy bù và phục hồi bằng dữ liệu giả trên hạ tầng đích. Đo băng thông, dung lượng, độ trễ lưu ngoài máy và thời gian tới khi đối chiếu xong. Lịch gửi một lần mỗi ngày chưa chứng minh đạt RPO ngắn khi mất máy.
- Kho ngoài có thể tăng qua nhiều lần gửi. Cần thống nhất hạn lưu, kiểm soát xóa và quy trình cứu dữ liệu với quản trị trước khi bật lịch. Chưa có xác nhận lưu bất biến. Không đưa dữ liệu bệnh nhân lên dịch vụ thật trong đợt thử này. Áp dụng [giới hạn bảo mật hồ sơ](../yhct-vietnam.md) và quy trình phê duyệt riêng trước triển khai.
