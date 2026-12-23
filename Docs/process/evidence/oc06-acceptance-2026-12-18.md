# OC-06 · Kiểm bộ cài trên máy được giao và diễn tập Cloudinary

Ngày 18/12/2026 · main `0c3befb` cùng thay đổi tại máy. Mốc [đợt trước](oc06-installer-2026-12-18.md) là 79/88. Chủ dự án chọn dùng chính PC của mình, chấp thuận thao tác cài và gỡ bản thử ClinicFlow trong thư mục riêng. Không gỡ phần mềm khác, không dùng dữ liệu phòng khám. Cloudinary đầu cuối cần thư mục và API key thử do chủ dự án chuẩn bị.

## Hai môi trường Windows

PC được giao có Windows build 26300 x64, giờ hệ thống SE Asia Standard Time, có đường mạng mặc định và không có Windows Sandbox được cung cấp trong phiên làm việc. Kết quả trên PC này là bằng chứng Windows thật. Không dùng để chấm ca Windows 11 sạch, không Internet. Thử khởi động lại PC cần thời điểm chủ dự án cho phép vì ảnh hưởng phiên làm việc.

`packaging/windows/prepare-acceptance.mjs` tạo hồ sơ mới dưới `tmp/pc-acceptance-…` và xác minh SHA-256 Setup. `acceptance.ps1` chỉ thao tác trên hồ sơ đó, kiểm tên dịch vụ và tác vụ trước khi đăng ký, lưu bằng chứng JSON đã giới hạn trường. Bản thử dùng khóa công khai RSA riêng. Diễn tập PITR bên dưới tự sinh cặp khóa khác cho fixture.

### Kết quả quan sát trước khi sửa

| Lần thử | Quan sát | Thay đổi |
|---|---|---|
| a36af2b9… trên PC được giao | UAC đã mở quyền quản trị. Tiền kiểm dừng trước khi cài vì thiếu giá trị ClinicFlow trong khóa Run, vốn là trạng thái hợp lệ của cài mới. | Dùng đường đọc RegistryKey trả giá trị trống cho khóa chưa có giá trị. Bộ cài và quản lý đăng ký dùng cùng hàm. |
| 55c25532… trên PC được giao | Tệp Setup trả mã 2. Thư mục chương trình thử tồn tại nhưng rỗng. Không có PostgreSQL, Service hoặc Task Scheduler mới. Chạy lại bước stage từ manifest đã xác minh tái hiện `ERR_FS_CP_EEXIST` tại thư mục rỗng. | Xác minh đúng thư mục rồi chép từng mục cấp đầu theo chế độ không ghi đè. Đối chiếu lại manifest sau chép. |
| Cloudinary giả lập, cụm PostgreSQL Windows | Hai bản vật lý và WAL được gửi, tải lại qua transport Cloudinary trong khi nguồn đĩa tách, phát lại tới mốc, kiểm đủ 26 bảng, audit, ràng buộc và tình trạng quầy. Điểm chọn cách lúc bắt đầu tải về 14.656 ms. Quầy sẵn sàng sau 15.839 ms, gồm 262 ms mô phỏng Owner cung cấp khóa. | Ghi thêm mốc tải và mốc sẵn sàng theo từng pha. Không quy số đo giả lập thành RPO/RTO Cloudinary thật. |
| Sau lần diễn tập nói trên | `restore.json` và `monitor.json` cùng bộ dữ liệu nhưng khác kỳ phục hồi. Nếu giữ nguyên, sao lưu nền sẽ từ chối ngay cả sau khi quầy mở lại. | Chỉ chuyển kỳ giám sát khi PostgreSQL đã commit đúng kỳ và xác minh lại nguồn. Ghi thêm kỳ mới và ca sao lưu đầu tiên sau phục hồi. |

## Cloudinary thật

- Công cụ nhận khóa qua input chuẩn hoặc tệp CLIXML được Windows bảo vệ theo người dùng. Không đặt chuỗi bí mật trong lệnh, repo, gói, ảnh hoặc log. Có thể dùng `packaging/windows/cloud-acceptance.ps1 -PrepareCredential -CredentialFile <tệp riêng>`. Bước này chỉ ghi bộ khóa trong kho cục bộ. Sau khi đã xác nhận thư mục thử, `-RunFixture -CredentialFile <tệp riêng>` chạy native release drill với đối số `--cloud-live`.
- Dùng môi trường Cloudinary Dynamic folders và thư mục thử rỗng đã tạo. API key có vai trò Media Library User trong môi trường, cùng vai trò Contributor chỉ tại thư mục thử. Gán quyền thư mục cho API key qua Admin API. [Chế độ thư mục](https://cloudinary.com/documentation/folder_modes). Xác nhận không cấp quyền kế thừa cao hơn trước khi chạy. Cloudinary có endpoint quản lý quyền thư mục, nên hiện trường cần phiếu cấu hình quyền do người có quyền công bố. [Vai trò thư mục](https://cloudinary.com/documentation/permissions_system_roles_policies) · [Admin API folder_operations](https://cloudinary.com/documentation/admin_api).
- Bài chạy tạo một dataset giả mới, mô phỏng mất phản hồi sau lần ghi đầu, xác minh từng phần qua tải lại có chữ ký, lặp lần gửi để kiểm không tạo thêm phần rồi tạm tách nguồn bản sao cục bộ. PostgreSQL phục hồi từ bản vừa tải. Không gửi lên Cloudinary dữ liệu đang cài trong PC. Bản mã thử giữ nguyên, không tự gọi xóa.
- Điểm sau tải chỉ được ghi là sẵn sàng khi API đã từ chối phiên cũ, chặn tiếp nhận sớm và Owner fixture đã đối chiếu. Tách mốc AWS trước đây khỏi kết quả này. Chưa có xác nhận Cloudinary thật ở lần cập nhật này.

## Chứng cứ của 9 mục đang kiểm

| Mục | Kết quả hoặc bằng chứng còn thiếu |
|---|---|
| 6.23 · Đạt | Service PostgreSQL 18 chạy bằng LocalService, chỉ loopback, giữ dịch vụ khi ứng dụng thoát. Đã kiểm khóa một cửa sổ trên PC được giao. |
| 6.27 | Cài từ NSIS trên Windows 11 sạch khi ngắt mạng. Chạy đầy đủ luồng quầy và Excel. PC hiện có mạng và ứng dụng phát triển. |
| 6.28 | Task Scheduler tự chạy trước khi người trực vào Windows, khi ca trực tắt ứng dụng và khi cơ sở dữ liệu lên chậm. Lịch chạy bù giữ một thế hệ theo ngày. |
| 6.30 | Kết quả transport và PITR từ Cloudinary thật, folder đúng, checksum, gửi lại và điểm WAL có chứng cứ. |
| 6.31 | Tự mở đúng một cửa sổ đăng nhập sau đăng nhập Windows và chặn bảo trì khi app ẩn ở khay. |
| 6.32 | Quyền Cloudinary thật và chuyển máy, khóa do Owner mở, đồng hồ gồm thời gian chờ khóa, chỉ một máy nhận bệnh. |
| 6.35 · Đạt | Kiểm sai cụm và sai dataset, mất cấu hình, gián đoạn đổi phiên bản, chạy bù, phục hồi sang đường dẫn và định danh máy thay thế trong fixture PostgreSQL Windows. |
| 6.39 · Đạt | Task Scheduler đo dung lượng thật, phát hiện thiếu chỗ theo ước tính fixture và phát hiện đích tạm không truy cập được. |
| 7.1 | Đo NFR trên bản đóng gói và quy mô đại diện, tách lần đầu/lặp và khi sao lưu. Thời gian fixture không thay cho số đo PC đích. |

### Chuyển nguồn và phục hồi bằng cụm thật trong fixture

Bản payload `d44729e57a0911a3365724957c4b8102403a46e227706014b3a6f6c6851057f0` chạy qua native release drill và Cloudinary loopback. Cụm còn đúng dataset và system identifier nhưng sai đường dẫn chạy bị readiness và tác vụ sao lưu từ chối. Lịch sử inventory giữ nguyên. Bốn mốc ngắt đổi chương trình vẫn giữ bản cũ và phần kiểm gắn lại đăng nhập được Owner cũ. Chờ PostgreSQL khi chạy bù và thử lại cho đúng một bản trong ngày trước khi tạo thêm bản chủ động để thử bảo trì.

Khi phục hồi, fixture tải bản nền và WAL đã kiểm từ Cloudinary loopback trong khi nguồn đĩa đã tách. Bản phục hồi đổi ba mật khẩu dịch vụ PostgreSQL tại cụm clone đã tắt, chứng minh mật khẩu cũ bị từ chối và Owner ClinicFlow vẫn dùng mật khẩu gốc. Phục hồi không tự kích hoạt máy thay thế. Backend chỉ đồng bộ kỳ giám sát sau khi xác minh PostgreSQL đã commit quy trình phục hồi. Tác vụ nền tạo được bản mới thuộc kỳ mới sau khi quầy đối chiếu xong. Phép thử ghi 26 bảng, giữ audit và ràng buộc, 21.843 ms từ lúc bắt đầu tải lại tới quầy sẵn sàng, gồm 255 ms mô phỏng chờ khóa. Bản nền ở kỳ mới được kiểm sau đó trong 3.896 ms. Các số đo này dùng Cloudinary giả lập và khóa fixture. Chưa có bằng chứng phục hồi từ kho thật hoặc thời gian chờ Owner thật.

Gói sau sửa `4ceba666fd6c8876b86992d52745ba4e06b13589e463ac24b70c750f094622b0` đã chạy lại `node scripts/windows/test-release.mjs --cloud-loopback`. Ca đúng PID qua, PID khác bị từ chối. Daily chờ PostgreSQL lên, chạy lại không trùng, và từ chối thư mục dữ liệu sai dù có cùng định danh. Phục hồi từ 190.485.156 byte qua máy chủ Cloudinary thử, kiểm đủ 26 bảng. Quầy sẵn sàng sau 19.917 ms từ lúc bắt đầu tải, gồm 256 ms mô phỏng chờ khóa. Bản nền kỳ mới được xác minh trong 3.065 ms. [Bằng chứng chạy lại](oc06-acceptance/loopback-pitr-final.json).

### Kết quả trên PC chủ dự án

Bản (27510052…) với payload `2a674b6af1c22f43449a8ead5cbf044d707f8c760e60fbaf208986d7ccbced77` chép thành công tới thư mục thử. NSIS dừng ở lúc gọi Setup. Đối chiếu tại máy cho thấy PowerShell 32-bit có ExecutionPolicy `Restricted` còn PowerShell 64-bit có `RemoteSigned`. Không đổi chính sách. Setup đã tiếp tục từ payload đã xác minh qua PowerShell 64-bit, tạo cụm PostgreSQL và đăng ký đủ ba tác vụ, dịch vụ và mục tự mở tại đăng nhập. Mã NSIS tiếp theo chọn PowerShell gốc trên Windows x64. [Kết quả cài tiếp](oc06-acceptance/pc-service-install.json).

Windows Service `ClinicFlowPG18` chạy LocalService, Automatic, chỉ nghe `127.0.0.1`. Daily có BootTrigger và DailyTrigger lúc 00:00 giờ Việt Nam. Watch có BootTrigger. Việc Windows tự chạy trước lần đăng nhập thật và cài khi ngắt Internet chưa thử ở đây. Mở hai lần có đúng một cửa sổ, tiến trình mở thứ hai đã thoát, PostgreSQL vẫn Running. [Kết quả mở hai lần](oc06-acceptance/pc-two-launches.json).

Bàn giao Owner giả một lần thành công. Gửi lại khởi tạo bị từ chối và tiến trình Host xác minh HTTPS loopback. Thay ngưỡng đĩa từ phiên bản 1 lên 2, yêu cầu dùng phiên bản cũ bị từ chối. Watch do Task Scheduler chạy đọc lại và phát hiện LOW khi ổ đĩa còn 157.612.732.416 byte, mức ước tính cho lần sau là 34.954.476 byte. Ngưỡng thử đã hạ về mức bình thường của fixture sau khi kiểm. Ca thiếu chỗ thật dùng đĩa dung lượng giới hạn vẫn còn mở, không thử lấp đầy đĩa của chủ dự án.

Fixture Cloudinary gần nhất truyền 190.485.156 byte mã hóa gồm bản nền và WAL. Một lần chạy thật sẽ tải lên lượng gần mức này và tải lại để xác minh rồi phục hồi.

### Khởi động lại riêng Service và chạy bù

Ca Lifecycle đã chạy các bước đầu trên PC. PostgreSQL Service khởi động lại thành công. Windows Task Scheduler gọi Daily dưới tài khoản dịch vụ LocalService, thoát mã 0 và giữ nguyên bản đã xác minh trong cùng ngày. Bản này đặt lịch 00:00 và kích hoạt lúc khởi động. Thử khi chưa có ai đăng nhập Windows và sau khởi động lại cả máy vẫn Not Run. [Kết quả lần chạy](oc06-acceptance/pc-service-restart-and-daily.json).

Gỡ bằng Setup hỗ trợ PowerShell 64-bit đã vào tới công cụ bảo trì nhưng dừng trước khi ghi. Truy vấn chẩn đoán chỉ đọc trên đúng fixture trả PostgreSQL 42501 khi vai trò chạy ứng dụng đọc `data_directory`. Công cụ bảo trì dùng chung phép kiểm nguồn với startup và tác vụ sao lưu. Bản thử đầu kiểm thời điểm khởi động từ SQL và `postmaster.pid`. Khi chạy lại sao lưu chờ PostgreSQL, hai mốc lệch một giây trên đúng cụm và trả `WRONG_BACKUP_SOURCE`. Bản sửa đối chiếu PID đang giữ cổng loopback trong Windows với PID trong thư mục dữ liệu đã gắn, cùng định danh bộ dữ liệu, cụm và phiên bản PostgreSQL. [Số đo tái hiện](oc06-acceptance/windows-pg-start-times.json) · [PostgreSQL ghi PID](https://raw.githubusercontent.com/postgres/postgres/REL_18_STABLE/src/backend/utils/init/miscinit.c) · [PostgreSQL gán thời gian SQL](https://raw.githubusercontent.com/postgres/postgres/REL_18_STABLE/src/backend/postmaster/postmaster.c) · [Windows netstat](https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/netstat). Không thêm quyền đọc cấu hình PostgreSQL cho tài khoản ứng dụng. Công cụ kiểm số phiên Task Scheduler thực tế trước khi ngừng nếu có tác vụ sao lưu chưa xong.

### Nâng cấp, gỡ và gắn lại trên PC

Gói Windows kiểm bằng manifest `e21f3c44a39344e93e7a833db2372cbe3a88bb6ec2c282ff8119fa9a9ae39628` đã nâng cấp, gỡ và gắn lại bộ dữ liệu giả trong 131 giây bằng công cụ bảo trì native. Bước gỡ xác nhận dịch vụ, ba tác vụ, mục tự khởi động và thư mục chương trình đã rời vị trí chạy. PostgreSQL và bản mã giữ ở vị trí cũ, SHA-256 từng bản được đối chiếu. Gắn lại giữ định danh dataset, dịch vụ hoạt động trên 127.0.0.1 và ba tác vụ xuất hiện lại, kết thúc với hai thế hệ sao lưu hợp lệ. Đăng nhập bằng Owner thử ban đầu thành công, khởi tạo lại bị từ chối. [Kết quả bảo trì](oc06-acceptance/pc-payload-lifecycle.json) · [Kết quả đăng nhập](oc06-acceptance/pc-auth-after-reattach.json).

### Kiểm đường chạy qua NSIS

Tệp Setup có SHA-256 `b2d7d63eb67aa465429754edd22c6a22983739f0b0dcd04ad83fa82ff376e6aa` chạy gỡ rồi gắn lại qua NSIS, trả mã 0. Bộ kiểm xác nhận Windows Service và các tác vụ được đăng ký lại, sao lưu trong ngày không sinh bản trùng, bản mã gốc giữ đúng SHA-256. [Kết quả Setup trong Windows](oc06-acceptance/pc-setup-lifecycle.json).

Sau hai bản sửa hồi quy, Setup cuối có SHA-256 `e6eed4c5f86c4e1c843af452f48fe070b1c7c9538e72a9e0f8470c986b9279a2` đã nâng cấp trên đúng PC, giữ định danh bộ dữ liệu thử. Windows Service Running, Monitor UP, Daily chạy với mã 0 và giữ hai thế hệ sao lưu đã xác minh. Owner thử đăng nhập sau nâng cấp được và API tiếp tục từ chối khởi tạo lại. Bản Setup thử chưa ký số. [Kết quả nâng cấp](oc06-acceptance/pc-final-setup-upgrade.json) · [Kiểm đăng nhập sau nâng cấp](oc06-acceptance/pc-final-setup-auth.json).

### Ngưỡng đĩa và tình trạng không truy cập được ổ thử

Watch trên Task Scheduler được xác nhận chạy dưới SID S-1-5-19 và logon ServiceAccount. Sau kiểm ngưỡng có phiên bản, dùng ước tính thử 176.646.895.616 byte trong bản kê khai của dữ liệu giả. Watch đo thực 156.645.392.384 byte còn trống, vẫn cao hơn ngưỡng cấu hình, và báo `NO_SPACE`. Sau khi trả ước tính về giá trị gốc, tạm đổi tên đúng thư mục sao lưu thử. Watch báo mất đích và ngừng xác nhận sao lưu thành công. Gắn lại chính thư mục cùng nhận dạng, trạng thái đã trở về đọc được. Không lấp đầy đĩa hoặc tháo ổ của chủ dự án. [Số đo và kết quả](oc06-acceptance/pc-scheduler-disk-fixture.json).

### Hồi quy ứng dụng

`npm run test:desktop` qua HTTPS, khóa một phiên, cô lập renderer, chặn chứng thư sai và thoát an toàn. `npm run test:browser` qua kiểm bundle và bốn trạng thái kết nối ở cả 1440×900 và 1024×768.

`npm run test:accounts` ban đầu ghi HTTP 500 và PostgreSQL `40P01` tại `POST /auth/activity`. Ca tích hợp SEC-05 dựng hai yêu cầu cùng phiên, tái hiện 204 và 500. Đổi mật khẩu và thay mã khôi phục nay lấy khóa ghi tài khoản từ đầu, sau đó khóa phiên. Sau sửa, ca tích hợp nhận 204 và 401, phiên cũ bị thu hồi và mật khẩu mới đăng nhập được. Bài trình duyệt tài khoản và báo cáo đã chạy lại thành công. Hồi quy `npm run check` sau sửa qua 306 bài unit, HTTP và frontend, 115 bài tích hợp PostgreSQL. Bài đo Excel NFR-10 chạy riêng với 10.000 dòng giả, mất 405 ms, tệp 775.886 byte và tiến trình đạt đỉnh 219.036 KiB. [Hồ sơ trước đợt thử trên PC](oc06-installer-2026-12-18.md) có các số liệu NFR ban đầu. Đo toàn bộ hồ sơ tải trên PC đích vẫn mở.

## Xác minh tiếp ngày 19/12/2026

Kiểm trên commit `834a93d`, với bài đo mở rộng trong `tests/integration/scheduling-latency.test.ts`. Bản ClinicFlow thử đã cài mang manifest `4ceba666fd6c8876b86992d52745ba4e06b13589e463ac24b70c750f094622b0`. Máy Windows 11 x64 build 26300 dùng AMD Ryzen 7 8845HS, 8 nhân, 16 luồng, 16.387.104.768 byte RAM và ổ E: định dạng NTFS. [Dữ liệu đã lọc, mã kiểm tra và mẫu đo](oc06-acceptance/pc-boot-and-nfr-2026-12-19.json).

### Khởi động Windows và tác vụ sao lưu

Đối chiếu `Get-CimInstance` trên `Win32_OperatingSystem`, `Win32_LogonSession` và `Win32_Process`, mục Run của ClinicFlow và dữ liệu xác minh sao lưu cục bộ của đúng bộ thử. Windows khởi động lúc 10:14:38, phiên người dùng quan sát đăng nhập lúc 10:14:56. Một thế hệ chạy bù mới được xác minh lúc 10:15:25. Electron bắt đầu lúc 10:15:42 từ Windows Explorer. Kiểm lại nguồn lúc 10:22:38 vẫn là `BOUND`, danh sách giữ đúng một thế hệ ngày 19/12 và một thế hệ ngày 18/12. Bằng chứng lần này xác nhận chạy bù trước khi Electron mở. Nhật ký cần UAC chưa đọc được vì yêu cầu UAC bị hủy. Ca trước khi đăng nhập giữ Not Run trong 6.28. [Bằng chứng lần chạy tại máy](oc06-acceptance/pc-boot-and-nfr-2026-12-19.json).

Mở lại từ tệp thực thi của bản thử giữ nguyên một tiến trình Electron chính có thời điểm tạo 10:15:42. Công cụ Computer Use đọc được màn hình đăng nhập có trường mật khẩu và chưa hiện bảng điều phối. Ca thử trình nâng cấp từ trạng thái ứng dụng nằm dưới khay vẫn mở trong 6.31. [Thiết lập tự mở và kiểm tiến trình](oc06-acceptance/pc-boot-and-nfr-2026-12-19.json).

### Đo API cục bộ và hồi quy theo rủi ro

Dùng PostgreSQL 18.7 và Node.js 24.21.0 trong cụm thử tách biệt trên loopback. Chạy `vitest run --maxWorkers=1 --disableConsoleIntercept tests/integration/scheduling-latency.test.ts tests/integration/nfr-excel.test.ts` với `CLINICFLOW_PROFILE=1`. Dữ liệu gồm 10.001 hồ sơ giả, một lượt chờ, chín giường điều trị, 11 máy và ba nhân viên. Gợi ý và dự báo chạy qua API với worker thật. Lấy 20 mẫu lặp cho mỗi luồng và tính p95 theo thứ hạng gần nhất. Luồng bảng điều phối có sẵn một lần đọc để đối chiếu revision trước mẫu đầu. Cấu hình thử giữ nguyên và không chạy sao lưu đồng thời. Mỗi phép đo dưới đây có 0 lỗi.

| Luồng API | Mẫu đầu (ms) | p95 mẫu lặp (ms) | Cao nhất mẫu lặp (ms) |
|---|---:|---:|---:|
| Đọc bảng điều phối | 34,8 | 31,7 | 35,7 |
| Tìm theo mã hồ sơ | 35,4 | 34,9 | 35,3 |
| Gợi ý xếp lịch | 79,3 | 72,8 | 76,0 |
| Dự báo cuối ca | 121,5 | 121,2 | 124,1 |

Tiến trình bài đo API đạt đỉnh 176.256 KiB. Excel xuất và đọc lại đủ 10.000 dòng giả trong 400 ms, 775.886 byte, tiến trình đạt đỉnh 215.988 KiB. Hai bài đo đạt. Chạy tiếp 21 bài thuộc tài khoản, báo cáo, thu hồi stream, cảnh báo và đối chiếu phục hồi trên cụm thử, tất cả đạt. Các bài tương ứng là `accounts-reports.test.ts` trong `tests/desktop` và `identity.test.ts`, `reporting.test.ts`, `restore-review.test.ts`, `execution-stream.test.ts`, `operations.test.ts` trong `tests/integration`.

Mốc 7.1 vẫn mở để đo tương tác UI trên bản cài tại máy đích, khi chạy thường và khi đang sao lưu, cùng xác minh các hồ sơ còn phụ thuộc Cloudinary thật. 6.27 vẫn chờ cài ngoại tuyến trên Windows sạch. 6.30 và 6.32 vẫn chờ tệp khóa thử được cấp, kiểm quyền kho thật và chuyển máy có Owner mở khóa. Trạng thái OpenSpec giữ 82/88.

## Tiếp tục các ca cục bộ sau khi hoãn Cloudinary

Chủ dự án hoãn các ca cần Cloudinary thật ngày 19/12/2026. Tiếp tục với thiết bị và ổ đĩa thử hiện có theo [quyết định](../records.md#oc06-defer-live-cloudinary-20261219). Bản cài mới được biên dịch với manifest `64f6141dde1c1c425ce0d05252089626fd8dcf92cfcd0d0ace82ca902485810e` trên `834a93d` và bản sửa cục bộ. Diễn tập dưới đây dùng bản đóng gói tách biệt. Bản ClinicFlow đã cài trên PC vẫn sử dụng gói trước. [SHA-256 và kết quả kiểm](oc06-acceptance/local-only-package-2026-12-19.json).

### Chặn nền tảng trước ghi chương trình

Ca OPS-07-S5 chạy `fresh.mjs stage` với phiên bản Windows mô phỏng `10.0.19045`. Gói cũ trả mã 0 và đã tạo thư mục chương trình thử. Gói sửa kiểm nền tảng trước ở ba đường chuẩn bị, khởi tạo và bảo trì. Chạy `node scripts/windows/test-release.mjs` trên gói sửa cho mã lỗi `PLATFORM` khi mô phỏng cùng phiên bản, không tạo thư mục chương trình và thư mục dữ liệu còn rỗng. Check hợp lệ trên Windows 11 x64, chặn quyền ghi, thiếu đích và trùng đường dẫn đều chạy qua. Kiểm trên một hệ điều hành Windows sạch và ngoại tuyến thực tế vẫn Not Run trong 6.27. [Ca hồi quy và gói dùng để kiểm](oc06-acceptance/local-only-package-2026-12-19.json).

Ứng dụng thử đã được đưa xuống khay ở lần đầu chạy OPS-08-S4. Yêu cầu UAC mở trình bảo trì bị hủy nên lúc đó chưa chạy được ca kiểm từ chối nâng cấp. Phần tự mở đến màn hình đăng nhập đã xác minh ở lần khởi động buổi sáng. Kết quả lần chạy lại được ghi ở mục nâng cấp dưới đây. [Bằng chứng tự mở](oc06-acceptance/pc-boot-and-nfr-2026-12-19.json).

### Phục hồi bằng bản nền và WAL trên ổ đĩa

Chạy `CLINICFLOW_TEST_RESTORE=1` với `node scripts/windows/test-release.mjs`, không truyền cờ kết nối Cloudinary. Cụm nguồn thử đã dừng trước khi khởi động bản phục hồi trên cùng cổng loopback. Kiểm hai thế hệ tại ổ, từ chối khóa sai, phát lại WAL tới mốc đã chọn, đủ 26 bảng, audit, ràng buộc và thu hồi phiên cũ. Cổng nhận mới bị chặn tới lúc đối chiếu hoàn tất. Mật khẩu PostgreSQL cũ bị từ chối sau khi tạo bộ thông tin kết nối mới. Điểm dữ liệu cách lúc bắt đầu phục hồi 3.430 ms. Quầy sẵn sàng sau 18.874 ms, gồm 254 ms mô phỏng chờ khóa Owner. Bản nền thuộc kỳ phục hồi mới được kiểm sau 3.139 ms. Các số này thuộc fixture cục bộ. Ca chuyển máy thật và Owner thực hiện vẫn chưa đủ bằng chứng cho 6.32. [Kết quả đã đo](oc06-acceptance/local-only-package-2026-12-19.json).

### Giao diện trên bộ dựng thử khi đĩa đang sao lưu

Đo trên PC thử bằng Chromium 159.0.8154.108, 1440×900, Node.js 24.21.0 và PostgreSQL 18.7 riêng với 10.005 hồ sơ giả. Đối chiếu SHA-256 của các tài nguyên giao diện với manifest của Setup mới. Một người thao tác thử ba luồng. Gợi ý tính từ khi tải bảng đến khi hiển thị phương án và lý do. Dự báo tính từ lúc bấm xác nhận giả định đến khi hiện kết quả. Tìm kiếm tính từ lúc nhập mã đến khi dòng kết quả có thể chọn.

Mỗi chế độ có một mẫu đầu và 12 mẫu lặp. p95 dùng thứ hạng gần nhất, bằng mẫu lớn nhất ở cỡ mẫu này. Chế độ có tải chạy `pg_basebackup` trên chính cụm thử, tar và WAL stream với giới hạn 768 KiB/s. Cùng tiến trình sao lưu còn trong pha truyền dữ liệu tại đầu và cuối phép đo, sau đó thoát thành công. Tiến trình điều khiển phép đo đạt đỉnh 174.068 KiB. [Mẫu thô và số đo](oc06-acceptance/local-only-package-2026-12-19.json).

| Luồng | Mẫu đầu thường (ms) | p95 thường (ms) | Mẫu đầu khi sao lưu (ms) | p95 khi sao lưu (ms) |
|---|---:|---:|---:|---:|
| Tìm hồ sơ | 363,7 | 328,5 | 320,1 | 359,3 |
| Tải bảng, gợi ý và lý do | 994,4 | 928,3 | 925,4 | 943,5 |
| Dự báo sau xác nhận giả định | 536,4 | 491,9 | 483,0 | 572,3 |

Chạy thêm `scripts/demo/main.mjs --verify-demo` qua Electron, hồ sơ người dùng tách biệt và cơ sở dữ liệu giả. Đạt kiểm ba vai trò, tìm hồ sơ có lịch sử, lưu và đọc lại Excel ngày qua Electron Main, xuất KPI, ràng buộc theo màn hình, chống ghi đè và mở lại từ khay giữ phiên. 7.1 vẫn chờ đo bản cài trên máy đích, duyệt ngưỡng theo 34C và chạy lại theo ngưỡng đó. [Kết quả Excel và giao diện](oc06-acceptance/local-only-package-2026-12-19.json).

## Nâng cấp trên PC thử ngày 19/12/2026

Chủ dự án xác nhận UAC trên Windows 11 x64 build 26300. `manage.ps1 -Action upgrade` trả `STATION_BUSY_OR_INCOMPLETE` lúc 12:28 khi ứng dụng thử còn dưới khay. Đối chiếu xác nhận chương trình, bộ dữ liệu, hai bản sao lưu đã xác minh và các tiến trình vẫn giữ nguyên. Đã mở lại ứng dụng và xác nhận thoát qua hộp thoại gốc trước khi gọi Setup. Bộ cài NSIS chạy từ 12:29:00 đến 12:30:23, trả mã 0 và đổi manifest sang đúng bản mới. Bộ dữ liệu và SHA-256 của hai bản sao lưu giữ nguyên. PostgreSQL Service chạy và chỉ lắng nghe `127.0.0.1`. Ba tác vụ Scheduled Task và cấu hình tự mở vẫn hiện diện.

Khởi chạy `ClinicFlow-Daily` qua Windows Task Scheduler lúc 12:30:27 với Electron đã đóng. Tác vụ dùng `ServiceAccount`, trả mã 0 và giữ hai thế hệ sao lưu, không tạo bản trùng ngày. `node packaging/windows/verify-installed.mjs <fixture-plan> smoke` xác nhận đăng nhập bằng tài khoản thử có sẵn và từ chối khởi tạo lại trên đúng manifest mới. Mở trực tiếp tệp thực thi vừa nâng cấp cho một cửa sổ Đăng nhập hệ thống. Kết hợp ca kiểm nền tảng mô phỏng và ca tự mở đã ghi ở trên, đủ bằng chứng đóng 6.31. Mục 6.27 vẫn chờ cài ngoại tuyến trên Windows sạch. [SHA-256 và kết quả từng bước](oc06-acceptance/pc-platform-upgrade-2026-12-19.json).

### Đối chiếu lần bật lại qua Fast Startup

Nhật ký System ghi `power off` lúc 14:10:22 và `Kernel-Boot` 27 với `BootType=1` lúc 14:10:50. Fast Startup đang bật và `Win32_OperatingSystem.LastBootUpTime` vẫn là 10:14:37. Quan sát một tiến trình ClinicFlow của bản thử bắt đầu lúc 14:11:42. Dấu xác minh nguồn sao lưu vẫn thuộc lần 12:30:27, cùng bộ dữ liệu và hai thế hệ hợp lệ. Lần tắt và bật lại này diễn ra trong cùng ngày, chưa xác minh lịch chạy bù qua 00:00 hoặc tác vụ sau Restart đứng trước đăng nhập trong 6.28. [Mốc đã lọc](oc06-acceptance/pc-platform-upgrade-2026-12-19.json) · [Fast Startup trên Microsoft Learn](https://learn.microsoft.com/en-us/windows/win32/power/system-power-states#fast-startup-reduced-hibernation-file).
