# OC-06 · Cài đặt và bảo trì Windows

Ngày 18/12/2026 · main 0c3befb và thay đổi tại máy · Ngưỡng trước đợt này 75/88. [Kết quả đợt trước](oc06-windows-2026-12-18.md).

## Mã tái sử dụng

| Nguồn Smart Weighbridge 4b2c2e4 | Áp dụng trong ClinicFlow |
|---|---|
| standalone-installer.nsh · customInit khóa qua Win32 CreateFileW | manage.ps1 dùng FileStream với FileShare.None trên hồ sơ ngoài chương trình. Khóa được giải phóng khi tiến trình chết. |
| standalone-storage.mjs · verifyUpdate, kiểm lại fingerprint và biên nhận | manage.mjs kiểm hồ sơ gốc, cụm, trạng thái ca, bản sao vừa tạo và đúng SHA-256, rồi đọc lại mốc nghiệp vụ trước khi cho thay chương trình. |
| maintenance/index.mjs · swapLedger và recoverSwap | release-swap.mjs ghi nhật ký trước rename, giữ bản chương trình trước, kiểm dấu nhận dạng thư mục và đưa về bản trước khi sửa lỗi. |
| standalone-builder.json · giữ app data khi uninstall | Chỉ ngừng đăng ký do bộ cài sở hữu và chuyển thư mục chương trình ra khỏi đường dẫn đã đăng ký. Giữ nguyên dữ liệu, hồ sơ và archive. |

Bản được chuẩn bị trên Windows 11 x64. Ca triển khai có quyền quản trị, đăng ký dịch vụ thật, thử không đăng nhập và S3 thật được ghi riêng. Kết quả fixture Windows không thay cho các ca này.

## Điều kiện kiểm

- Cài mới phải từ chối gói sai SHA-256, thư mục không hợp lệ, ổ mất, thư mục không ghi được hoặc dữ liệu đã tồn tại. Tiền kiểm thành công không tạo PostgreSQL.
- Nâng cấp chỉ bắt đầu khi quầy đã thoát, ca đã dừng nhận và không còn giữ tài nguyên thật. Bản sao mới phải được xác minh rồi đối chiếu lại trước khi đổi chương trình. Gói SQL khác chuỗi đã duyệt phải dừng.
- Ngắt ở từng bước đổi thư mục phải giữ bản cũ để quay lui. Gỡ và gắn lại phải giữ ba thư mục ngoài chương trình. Bản chạy đã đưa ra khỏi đường dẫn cũ không được gắn vào hồ sơ đang vận hành.

## Chuyển đích ngoài máy sang Cloudinary

Ngày 18/12/2026, chủ dự án chọn Cloudinary và dừng dùng AWS. Gói Windows và bộ kiểm thử hiện hành không chứa AWS SDK. Lưu bản sao tại máy, quyền giữ khóa của Owner và quy tắc cảnh báo tiếp tục áp dụng. [ADR-0013](../../../openspec/changes/harden-security-rbac-reporting-and-ops/adr/0013-local-backups-s3-and-alerts.md).

`test:transfer` đã kiểm một Cloudinary giả lập tại loopback. API xác minh chữ ký yêu cầu, từ chối thư mục sai, cấm ghi đè, mất phản hồi sau khi nhận phần, gửi lại không tăng số phần, tải và ghép khi nguồn cục bộ đã tách ra, và từ chối phần đã bị sửa. Bản nền 10.200.000 byte tách làm ba phần. Một mẫu WAL giữ mốc dữ liệu nguồn cũ dù tải lên sau. Không dùng khóa hoặc dịch vụ bên ngoài trong phép thử.

Cloudinary nhận phần đã mã hóa dưới dạng raw/authenticated. Chỉ xác nhận bản ngoài máy sau khi tải lại và kiểm checksum từng phần. Ghi mục lục cuối và kiểm checksum cả bản khi ghép. API key triển khai phải gắn Media Library User và Contributor chỉ tại thư mục chuyên dụng. Điều kiện tài khoản, khả năng đọc sau khi gửi, từ chối xóa, hạn mức lưu trữ và tốc độ thực tế chưa kiểm trên Cloudinary của phòng khám. [Vai trò thư mục](https://cloudinary.com/documentation/dam_admin_system_roles_permissions) · [Giới hạn gói](https://cloudinary.com/pricing/compare-plans).

## Hồi quy

- `npm run check` đạt kiến trúc, lint, typecheck, build, 306 test HTTP/unit/frontend và 114 test PostgreSQL.
- `test:browser`, `test:demo`, `test:station` và `test:windows` kiểm trạng thái kết nối, vai trò, Excel, khay hệ thống, hết phiên và màn hình công cụ tại 1024×768 và 1440×900.
- `test:release` trên gói có SHA-256 manifest `750499adf22bd073b662a7539306965ad56eda3010d6299583175a7e2d01f826` đã diễn tập gắn lại bằng đúng Owner, giữ checksum cả hai bản mã và kiểm từ chối bản chương trình đã cất. Phát lại WAL mất 14.532 ms đến sẵn sàng sau đối chiếu. Mốc chọn cách lúc bắt đầu 11.905 ms. Windows Service và Task Scheduler không được đăng ký để thử trên máy này.

## Kết quả theo đầu việc còn lại

| Mục | Bằng chứng hoặc điều kiện còn thiếu |
|---|---|
| 6.19 | Cụm Windows phục hồi từ trạng thái OPEN với revision lùi. Tính từ trước lúc chờ khóa thử tới lúc đối chiếu xong và sẵn sàng. Kiểm lịch sử chưa chắc bằng restore-review và recovery-closeout. Quy trình lặp hằng quý và khi đổi schema/backup ở tài liệu Windows. |
| 6.24 | Bộ kiểm offline không tạo PostgreSQL. Từ chối thư mục lồng, đường dẫn mất, ACL từ chối ghi, thiếu chỗ, công cụ cài chạy trùng và đúng marker nhưng sai thư mục thật. |
| 6.25 | Kiểm bản nền mới trước nâng, từ chối lúc quầy còn kết nối, đối chiếu lại trạng thái và khóa thư mục. Bốn điểm ngắt đều quay lui được. Gói khác checksum chuỗi SQL bị chặn vì MVP chỉ có chuỗi đến 040, không áp migration thiếu đường chuyển đã duyệt. |
| 6.26 | Ca Windows native cất bản chương trình, không mở lại được bản đã cất, gắn đúng gói, đăng nhập Owner cũ và không cho bàn giao lại. Hai bản mã giữ đúng SHA-256. Kiểm lại dữ liệu fixture và nhật ký trong PostgreSQL. |
| 6.23, 6.27, 6.28, 6.31, 6.39 | Tiền kiểm, tự mở, đăng ký và quản lý dịch vụ có mã. Đã thử chờ PostgreSQL khởi động và chạy bù một lần bằng tiến trình tách biệt. Chưa có bằng chứng cài sạch, không đăng nhập, khởi động lại và quyền ổ đích dưới Windows Service/Task Scheduler thật. |
| 6.30, 6.32, 6.35 | Cloudinary giả lập và tải độc lập đạt, cấu hình mất hoặc sai bộ dữ liệu bị chặn, công cụ chuẩn bị phục hồi chạy với khóa thử. Cần tài khoản Cloudinary thử được cấp quyền, Windows thay thế, kiểm chuyển máy một máy hoạt động và đo thời gian chờ Owner thật. |
| 7.1 | Chạy lại hồi quy, bảo vệ phiên và các bài kiểm phục hồi. Đo đầy đủ tải và lưu tệp trên máy đích vẫn Not Run. |

Lần chạy native cuối dùng manifest `cf83340a3b863f2c66da781e9e625bc6c823c15c720dda84e22a7e3707a9613a`. PostgreSQL và ứng dụng sẵn sàng sau đối chiếu sau 17.846 ms trong fixture. Mốc chọn cách lúc bắt đầu khôi phục 17.335 ms. Số đo gồm thời gian chờ khóa mô phỏng và không thay cho RPO/RTO ngoài máy của phòng khám.

## Bộ cài NSIS thật và số đo tại máy thử

Đã dùng makensis từ bộ công cụ Smart Weighbridge có trên máy. `packaging/windows/clinicflow.nsi` dùng khóa CreateFileW từ nguồn mẫu và một luồng chung cho chế độ có giao diện và chế độ `/S`. Bản Check có quyền người dùng thường, bị khóa ở chế độ tiền kiểm ngay cả khi truyền `/MODE=install`. Bài thử chạy tệp EXE thực ngoại tuyến, xác minh đường dẫn hợp lệ không tạo chương trình hay PostgreSQL, từ chối chồng đường dẫn và ổ không truy cập được. SHA-256 của tệp Check `b414c784f6c9c1de7c82df653eb980798d942be709a9a035257b85b25f4d8b9a`.

NFR-10 lần này tạo 10.000 dòng từ dữ liệu thử trong 354 ms, 775.886 byte và đỉnh RSS 201.948 KiB ở tiến trình kiểm thử. Số này chỉ đo tạo và đối chiếu workbook từ fixture.

Hồ sơ OpenSpec 79/88 sau đợt này. Tệp Setup có quyền quản trị vẫn cần ca cài thật trong môi trường Windows sạch. Phiên thử không có token quản trị để đăng ký dịch vụ hoặc tác vụ nền của hệ điều hành. Kho Cloudinary thật chưa được cấp. Phục hồi, đổi chương trình và cài lại đều dùng cụm và bản gói cô lập.

Tệp NSIS cuối đã biên dịch ngoại tuyến, chưa ký và chưa cài lên máy phòng khám. Tệp là `ClinicFlow-Setup-6c618ea2-6313-4f2e-bf1d-fe8a21241439.exe`. SHA-256 tệp `a36af2b9b042a32c9708f3f2cc564ed2c2e10b6910c554ff59c78ed60349ebad`. SHA-256 manifest payload `df747847c3e6f978e51c9317efd9b3a0153633a56db1bbe45555e47804240ee7`. Manifest cuối có 0 đường dẫn AWS SDK hoặc cấu hình S3. OpenSpec strict, schema, doctor, check-process và git diff --check đều đạt.
