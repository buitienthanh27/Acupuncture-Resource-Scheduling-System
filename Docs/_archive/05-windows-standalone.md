# ClinicFlow trên một máy Windows

> **OC-07 · đề xuất 22/12/2026**. [ADR-0001 và 0004 đề xuất](../../openspec/changes/enable-multi-workstation-clinic-workflow/adr-index.md) tách máy chủ và trạm. Trạm không khởi tạo dữ liệu, chạy vòng gán, giữ khóa sao lưu hay có kết nối pg. Kiểm đóng trạm, ghép/thu hồi, cập nhật lệch phiên bản, máy chủ lỗi, cô lập nguồn cũ và đổi kỳ phục hồi. Áp dụng tiêu chí LAN-05 trên dữ liệu giả, không coi kết quả bản đơn là bằng chứng cho web. Cloudinary thật còn hoãn. Website triển khai tập trung, không cài Electron ở máy sử dụng. Xem [máy chủ ngoài và cron theo giờ Việt Nam](../architecture/08-web-vps.md) cho OC-07.

**Mô hình đã chốt ngày 16/12/2026** · [Câu 34C và 43–54](../process/records.md#arch-review-q34c-q43-q54-20261216) · [Quyết định triển khai](../../openspec/changes/harden-security-rbac-reporting-and-ops/adr/0012-windows-standalone.md) · [Tiêu chí nghiệm thu](../requirements/verification-contracts.md#53-nghiệm-thu-bộ-cài-windows-một-máy)

Phòng khám cài **một ứng dụng trên một máy Windows 11 x64**. Quầy dùng chung một tài khoản Windows. Mỗi người vận hành đăng nhập ClinicFlow bằng tài khoản riêng. Người có quyền ghi nhận thay nhân viên thực hiện phải chọn đúng người đã phục vụ để giữ chính xác lịch sử và báo cáo. Toàn bộ công việc tại quầy tiếp tục khi mất Internet. Không cho máy khác hoặc điện thoại truy cập.

**Đã chốt** Electron + React, Node.js + Express nội bộ, PostgreSQL 18 chạy dưới dạng **Windows Service** riêng, **Windows Task Scheduler** gọi công cụ sao lưu lúc 00:00 giờ Việt Nam. Chỉ dùng màn hình trung tâm. Không có `/my-tasks`, API cá nhân, tài khoản đăng nhập riêng cho KTV hay công tắc Mobile. KTV vẫn là nhân viên thực hiện. ba vai trò điều hành dùng chung giao diện theo quyền. Mất Internet chỉ ảnh hưởng các tác vụ cần mạng như gửi bản sao lên Cloudinary hoặc email tùy chọn.

Bảng dưới đây ghi các câu đã trả lời. Chủ dự án đã xác nhận [quyết định 60A–66B](../process/records.md#arch-review-q60-q66-20261216) và cách vận hành ở câu 52. Chưa tạo bộ cài, chuyển dữ liệu hoặc đo hiệu năng thực tế.

| Lựa chọn | Áp dụng cho bản Windows |
|---|---|
| 43A | Hỗ trợ và nghiệm thu trên Windows 11 x64. Máy ngoài phạm vi này phải được nhận diện trước khi cài hoặc thay dữ liệu. |
| 44A | Một tài khoản Windows tại quầy. Tài khoản ClinicFlow riêng xác định quyền, người thao tác và nhật ký. |
| 45A | Khi đang điều trị, bấm X thu nhỏ xuống khay hệ thống và tiếp tục nhắc việc. Thoát hẳn là lệnh riêng có xác nhận. |
| 46A | Khi bàn giao bản cài mới, chủ phòng khám tự đặt mật khẩu Owner lần đầu. |
| 47A | Phòng khám sở hữu tài khoản, kho Cloudinary và thanh toán phí lưu trữ. |
| 48A | Người phụ trách kỹ thuật dùng công cụ phục hồi riêng trên máy thay thế. Owner trực tiếp mở khóa. |
| 49A | Người phụ trách kỹ thuật giao bộ cài mới và cập nhật thủ công ngoài giờ. |
| 50A | Đăng nhập Windows tự mở ClinicFlow tới màn hình đăng nhập sau bàn giao. |
| 51B | Thu nhỏ vẫn giữ phiên còn hiệu lực. Không cần đăng nhập lại khi mở từ khay nếu phiên còn hạn. |
| 52 · Đã chốt | Giữ chế độ đã chọn. Auto tiếp tục gán hợp lệ khi không còn phiên người trực. Gợi ý chờ duyệt. |
| 53A | Owner giữ mã khôi phục tài khoản dùng một lần. Admin không đặt lại mật khẩu Owner. |
| 54B, 55A–59A | [Nhập Excel lịch sử](../requirements/business-review-guide.md#nhập-lịch-sử-khi-chuyển-sang-clinicflow) là tùy chọn, hỗ trợ mọi bệnh nhân. Có thể dùng mới khi không có dữ liệu. |
| 34C | Chỉ chốt ngưỡng thời gian sau khi đo trên máy thật. Đo riêng tìm bệnh nhân, gợi ý xếp lịch và dự báo cuối ca. |
| 60A, 61A | Phân biệt trạng thái khởi động với health. Chờ PostgreSQL tối đa 30 giây tự động, từng lần kiểm tối đa 3 giây. |
| 62A, 63A | Bàn giao Owner một lần, đối chiếu định danh trong cấu hình máy với dữ liệu. |
| 64A, 65A | OC-01 có PgUnitOfWork thật và kiểm chứng tối thiểu vòng đời Electron. |
| 66B | Khi dừng bất thường, giữ chế độ và chờ xác nhận trước khi tiếp tục Auto gán mới. |
| [67A](../process/records.md#arch-review-q67-q74-20261216) | Chỉ Owner, Admin hoặc Leader dùng dispatch:mode được xác nhận tiếp tục Auto. Đăng nhập lại hay đổi chế độ không gỡ chặn. |

## Cách chạy các thành phần trên máy

```mermaid
flowchart TD
  subgraph PC["Windows 11 x64 tại quầy"]
    Main["ClinicFlow.exe · Electron Main"] -->|Mở cửa sổ| UI["React 19 · giao diện đóng gói"]
    Main -->|Khởi động và dừng| API["Node.js 24 · Express"]
    Main -->|Kiểm định danh, phiên bản| Data["Dữ liệu phòng khám"]
    UI -->|HTTPS cùng nguồn, chỉ loopback| API
    UI <-->|Preload giới hạn| Main
    API -->|pg và PgUnitOfWork| PG["PostgreSQL 18 · Windows Service của ClinicFlow"]
    PG --> Data
    Job[Windows Task Scheduler · 00 giờ và chạy bù] --> Agent[Công cụ sao lưu nội bộ]
    Agent --> PG
    Agent --> Disk[Ổ đĩa · ít nhất 2 bản đã kiểm]
    PG -->|WAL liên tục| Disk
    API --> Jobs["Worker · dự báo và xuất báo cáo"]
  end
  Disk -->|API qua HTTPS, tự gửi lại| Copy["Kho Cloudinary của phòng khám"]
```

- **Electron Main** giữ khóa ứng dụng, kiểm tra bộ dữ liệu và phiên bản, khởi động các thành phần chỉ thuộc ClinicFlow. Cửa sổ chờ trạng thái sẵn sàng hoặc mở chế độ xử lý sự cố. Dùng trình chọn tệp Windows qua các lệnh giới hạn, kiểm cửa sổ gửi, dữ liệu đầu vào và quyền. Không cho trang gọi tùy ý IPC, đọc tệp, khởi chạy tiến trình hoặc truy cập CSDL.
- **React 19 và Vite 8** được build thành tài nguyên tĩnh phân phối cùng ứng dụng, không chạy Vite dev server trên máy khách. Bật sandbox và context isolation, tắt Node trong renderer. Không tải trang hoặc tài nguyên ngoài danh sách cho phép.
- **Node.js 24 và Express** chạy bằng runtime đóng gói riêng, phục vụ SPA, REST và SSE trên cùng nguồn HTTPS nội bộ. Chỉ bind loopback, dùng cổng riêng do launcher cấp và kiểm origin chính xác. Gắn phiên khởi động với cửa sổ do ứng dụng tạo. Đề xuất chứng thư riêng cho từng bản cài, chỉ tin đúng chứng thư và đích của ứng dụng, không cài CA toàn máy hay bỏ qua lỗi TLS chung. Giữ cookie Secure/HttpOnly, CSRF, RBAC và audit. Phiên đăng nhập Windows không cấp quyền nghiệp vụ.
- **PostgreSQL 18** có runtime và thư mục dữ liệu riêng, bao gồm `btree_gist`, `pg_trgm` và công cụ sao lưu/phục hồi tương thích. Windows quản lý dịch vụ riêng của ClinicFlow với quyền tối thiểu. Khi máy khởi động lại, dịch vụ cần sẵn sàng cho tác vụ sao lưu trước cả khi người dùng mở giao diện. Bộ cài phải nêu rõ quyền cần thiết cho dịch vụ và tác vụ nền, khác chế độ cài chỉ theo người dùng của phần mềm cân. Tách tài khoản quản lý schema khỏi tài khoản ứng dụng, chỉ lắng nghe cục bộ. Không dùng nhầm dịch vụ PostgreSQL đã có, không chiếm cổng đang bận, không thay PATH máy. Xác thực ID cụm và phòng khám ngay cả khi kết nối thành công. Giữ `EXCLUDE USING gist`, giao dịch, khóa nhân viên và kiểm tra lại tải. Cần thử bản phân phối Windows, quyền cài, thư viện kèm theo và giấy phép trước bàn giao.
- **Mở và thoát**. Lấy khóa ứng dụng, kiểm cấu hình và tiến trình rồi kiểm đúng dịch vụ, cụm, dữ liệu, phiên bản và dấu phục hồi. Chỉ quy trình cài hoặc nâng cấp đã xác minh mới được chạy migration. Mở lần hai đưa cửa sổ hiện có lên trước. Khởi động bình thường giữ recoveryEpoch.

Sau bàn giao, đăng nhập tài khoản Windows tại quầy tự mở duy nhất một cửa sổ đăng nhập ClinicFlow. Không dùng tài khoản Windows để cấp quyền, khôi phục phiên người trực cũ, mở ca hoặc bật Đi làm. Việc mở từ khay trong cùng phiên Windows tuân theo 51B.

### Khi bấm X tại quầy

Trong lúc còn bệnh nhân đang điều trị, Electron ẩn cửa sổ vào khay hệ thống, giữ tiến trình nội bộ và nguồn nhắc việc hoạt động. Dùng biểu tượng khay để mở lại cùng cửa sổ. Cập nhật tình trạng trạm và kiểm lại quyền trước khi hiển thị. Thông báo bên ngoài màn hình chỉ nhắc có việc đến hạn, không hiển thị dữ liệu bệnh nhân. Tín hiệu nền và thông báo không kéo dài phiên đăng nhập.

Bấm X không khóa phiên. Nếu đã đăng xuất, bị thu hồi, đủ 30 phút không thao tác hoặc hết 10 giờ từ đăng nhập, xóa dữ liệu của phiên và yêu cầu đăng nhập lại. Đổi người trực thì đăng xuất trước. Nhắc việc chung không dựa vào việc duy trì luồng dữ liệu của người cũ.

**Auto và Gợi ý khi vắng người trực**. Giữ chế độ đã chọn khi thu nhỏ, khóa, đăng xuất hoặc hết phiên. Auto được gán dưới danh tính hệ thống nếu ứng dụng còn chạy, ca đã mở, đủ điều kiện và kịp cả vệ sinh. Ngừng nhận khách mới vẫn cho xét hàng chờ. Gợi ý luôn chờ duyệt. Không tự bắt đầu điều trị. Mở lại bảng sẽ thấy kết quả theo quyền.

## Khởi động và nhận diện dữ liệu

Electron Main giữ một phiên khởi chạy, kiểm đích HTTPS và cửa sổ do ứng dụng tạo. Nếu Express chưa phản hồi, Main nhận biết lỗi tiến trình, không suy diễn thành cài mới. Khi Express phục vụ được, dùng GET /api/v1/system/startup riêng cho phiên hợp lệ trước đăng nhập. Health công khai chỉ báo tình trạng kỹ thuật. Kiểm lại điều kiện ở mọi lệnh có tác động.

| Trạng thái | Điều kiện và hành động |
|---|---|
| STARTING | Đang kiểm tra hoặc PostgreSQL chưa kết nối được. Mỗi lần chờ cả kết nối và truy vấn tối đa 3 giây và không vượt phần còn lại của 30 giây tính từ lần đầu. Không xếp chồng yêu cầu. Hết hạn dừng tự thử và cho thử lại thủ công. |
| BLOCKED | Thiếu ổ đã gắn, sai định danh, phiên bản không tương thích hoặc nâng cấp dang dở. Dừng trước ghi, yêu cầu kiểm tra hoặc phục hồi. Không tự tạo dữ liệu để khắc phục. |
| RECOVERY_REQUIRED | Dữ liệu đúng nhưng đang phục hồi. Ưu tiên dấu phục hồi ngoài DB, không tin cờ OPEN từ bản sao. Khi bước bảo vệ sau restore hoàn tất, đăng nhập và đối chiếu theo quyền dù readiness 503. |
| SETUP_REQUIRED | Chỉ cho dữ liệu mới đã xác minh trong phiên bàn giao được cấp quyền một lần. Không mở khi thiếu dữ liệu, phục hồi, cài lại hay vì bảng users trống. |
| READY | Dữ liệu đã bàn giao và có thể đăng nhập bình thường. Vẫn cần đúng quyền, ca và điều kiện vận hành. Không tự bật Auto sau sự cố. |

**Định danh kép.** Khi tạo mới đã xác minh, ghi cùng định danh vào cấu hình cài đặt Windows và clinic_operational_state.dataset_id ở migration 010. Kiểm đúng cụm, phiên bản và định danh qua kết nối chỉ đọc trước khi ghi. Trên Windows, đối chiếu PID của tiến trình giữ cổng PostgreSQL loopback với `postmaster.pid` trong thư mục dữ liệu đã gắn. Khi cài đặt bị ngắt, không suy chỉ dấu thiếu là bộ mới. Công cụ sao lưu kiểm nguồn trước khi tạo và gửi. Công cụ phục hồi đối chiếu nguồn đã chọn với bản khai và dữ liệu phục hồi trên đích tách biệt. Chuyển máy giữ định danh dữ liệu, chỉ ghi liên kết máy mới sau xác minh và vẫn qua OPS-05.

**Phân biệt ba trường hợp.** Thu nhỏ hoặc hết phiên khi tiến trình còn chạy giữ quy tắc 52. Sau dừng bất thường, giữ dữ liệu và ca, đọc lại trạng thái đã commit rồi chờ người trực có quyền xác nhận trước khi Auto gán mới. Mở lại, đăng nhập hay đổi chế độ không tự xóa yêu cầu này. Nếu thực sự phục hồi từ backup thì OPS-05 ưu tiên. Không xoay epoch do mất điện thông thường.

**66B.** Giữ dấu lần chạy chưa kết thúc ngoài CSDL trước khi khởi chạy. Chỉ đánh dấu đóng sạch sau khi các tiến trình dừng đúng trình tự. Sau dừng bất thường, xác minh dataset rồi lưu cờ chờ Auto ở 010 trước khi bật tác vụ. Nếu không xác định được tình trạng thì không tự gán. Thoát sạch khi cờ còn bật vẫn giữ yêu cầu xác nhận. OPS-05 có chặn phục hồi độc lập.

**Ranh giới nghiệm thu.** OC-01 kiểm một backend, sai chứng thư hoặc cửa sổ, mở hai lần, tiến trình con lỗi và giải phóng cổng khi thoát. Chỉ dùng dữ liệu thử. OC-06 lặp các phép thử trên bộ cài Windows sạch với IAM, dữ liệu thử trên PostgreSQL thật, Windows Service và Task Scheduler.

Lệnh **Thoát ClinicFlow** yêu cầu xác nhận riêng, nêu rõ việc đang xử lý và việc nhắc tại quầy cùng tự gán sẽ dừng. Hủy xác nhận thì ứng dụng tiếp tục chạy. Nếu xác nhận, ngừng nhận lệnh mới, chờ giao dịch đang ghi kết thúc, đóng kết nối của ứng dụng và dừng Express. Không tự đổi trạng thái nhân viên, xác nhận thủ thuật, giải phóng giường hoặc tăng buổi. PostgreSQL và tác vụ sao lưu tiếp tục độc lập. Khi gỡ cài đặt, chỉ ngừng tác vụ và dịch vụ thuộc đúng bản cài, giữ nguyên dữ liệu và bản sao.

### Ranh giới mã dự kiến

| Vị trí | Trách nhiệm |
|---|---|
| `src/desktop/` | Electron Main, preload, vòng đời, chọn tệp, đối chiếu định danh, điều phối tiến trình. Không nhân bản logic điều phối hoặc xác thực nghiệp vụ. |
| `src/frontend/` | SPA, màn hình trung tâm và điều khiển theo quyền. Dùng chung hợp đồng API. |
| `src/backend/` | [Năm tầng tập trung](../architecture/03-backend-lld.md#1-cấu-trúc-và-dependency). Bootstrap lắp application ports và adapters. Infrastructure quản lý kết nối, migration, khóa và worker. |
| `packaging/windows/` | Cấu hình NSIS, lệnh tạo tệp cài ngoại tuyến và ca kiểm tệp Setup. Mã cài, nâng và gỡ gọi công cụ đã kiểm ở scripts/windows. |

`docker-compose.yml` của OC-01 chỉ phục vụ phát triển hoặc diễn tập độc lập. Gói Windows không yêu cầu Docker, Caddy hoặc dịch vụ VPS. Không đóng gói song song hai CSDL.

## Dùng lại từ Smart Weighbridge

Nguồn đối chiếu ngày 16/12/2026 là `E:\Smart Weighbridge & Business Management System`, mục Standalone Desktop trong `Docs/architecture.md`, ADR 0025/0026 và mã tại `apps/scale-agent/`. Các đường dẫn sau tính từ thư mục ứng dụng đó. Tuyến web thử nghiệm và bản portable đọc cổng cân không phải bộ cài đang tham chiếu.

| Thành phần gốc | Áp dụng cho ClinicFlow |
|---|---|
| `desktop/standalone-builder.json`, `scripts/build-foundation.mjs` | Dùng Electron, electron-builder và NSIS, đóng gói theo danh sách cho phép. Mỗi lần build có thư mục riêng. Chỉ phát hành bộ cài hoàn chỉnh sau kiểm tra. Đổi app ID, tên, phiên bản, biểu tượng và danh sách file sang ClinicFlow. |
| `desktop/standalone-installer.nsh` | Chọn riêng thư mục chương trình và dữ liệu, khóa tiến trình cài, kiểm tra trước rồi xác nhận lại ngay trước khi thay phiên bản. Khi gỡ chỉ xóa phần mềm. |
| `desktop/standalone-storage.mjs` | Kiểm đường dẫn thật, quyền ghi, dung lượng, định danh bộ dữ liệu và cờ đang phục hồi. Phát hiện nhầm ổ, mất ổ hoặc dữ liệu khác phòng khám thì dừng, không tự mở bộ dữ liệu trắng. |
| `desktop/standalone-main.mjs`, `desktop/standalone-preload.cjs` | Chỉ một phiên ứng dụng dùng bộ dữ liệu. Cửa sổ chỉ tải tài nguyên đã đóng gói. Giới hạn thao tác hệ điều hành qua preload có kiểu, kiểm tra nguồn gọi và quyền ở phía nhận. |
| `desktop/infrastructure/sqlite/ledger.mjs`, `transaction.mjs` | Dùng nguyên tắc xác thực định danh, kiểm phiên bản, nâng schema theo thứ tự, hoàn tác khi lỗi. Một ca sử dụng điều phối giao dịch, chỉ báo thành công sau commit. |
| `desktop/maintenance/daily.mjs`, `pairs.mjs` | Tách ghi tạm, kiểm tính toàn vẹn, công bố bản hợp lệ, kiểm tra lại ở đích và xử lý gián đoạn. Giữ chính sách lưu toàn bộ bản sao của ClinicFlow. Không lấy quy tắc xoay vòng hai ngày của trạm cân. |
| `desktop/report-worker.mjs`, `scripts/smoke-foundation-setup.mjs`, `scripts/check-foundation-boundaries.mjs` | Công việc nặng chạy ngoài luồng giao diện. Mở chính bộ cài vừa đóng gói để kiểm tài nguyên, phiên bản, font, giấy phép và ranh giới module. |

Kiến trúc nghiệp vụ kế thừa `E:\travel-agent\docs\project-structure.md`, `docs/clean-architecture-fastapi-ai-prompt-v2.md`, cách lắp phụ thuộc trong `app/bootstrap/providers.py` và vòng đời giao dịch trong `app/infrastructure/database/unit_of_work.py`. Chỉ bootstrap biết implementation cụ thể. Domain và application không nhập Electron, trình điều khiển CSDL hay thư viện giao diện. Giữ ba module và một chủ sở hữu cho mỗi bảng. Không lấy cổng COM, nghiệp vụ cân, mẫu phiếu, tài khoản, tệp cấu hình thật hay dữ liệu khách hàng của dự án mẫu.

## Bộ cài và dữ liệu

**Máy build của nhóm phát triển** dùng mã nguồn, lockfile và phiên bản công cụ đã khóa. Kiểm tra ranh giới, build React/Vite và các phần chạy cục bộ. Gom runtime, migration, tài nguyên, font, thông tin bản quyền và hướng dẫn vào thư mục tạm của lần build. Kiểm tra gói không chứa dữ liệu thật, khóa, mật khẩu, cấu hình pilot hay liên kết CDN bắt buộc. Đóng gói, kiểm tra nội dung và thử chính bộ cài trên Windows 11 x64 sạch khi ngắt Internet. Thử thêm trên máy có sẵn cụm PostgreSQL khác để đảm bảo không ghi vào cụm đó. Phát hành `ClinicFlow-<version>-Setup-x64.exe`, SHA-256, thông tin phiên bản ứng dụng/schema và hướng dẫn phục hồi tương ứng. Tên tệp là đề xuất, Windows 11 x64 là đích đã chọn.

**Máy tại phòng khám** nhận bộ cài từ người phụ trách kỹ thuật, có thể qua USB. Kiểm tra Windows 11 x64 trước khi thay đổi máy. Chọn vị trí dữ liệu, ổ sao lưu, tạo lối tắt và đăng ký tác vụ nền. Cài đặt và vận hành tại quầy không cần Git, npm, Docker Desktop hay terminal. Gói cài có đủ thư viện để mở lại khi không có Internet.

**Bàn giao Owner.** Chỉ khi xác nhận bộ dữ liệu thực sự mới, chủ phòng khám trực tiếp nhập và xác nhận mật khẩu trong bước thiết lập tại máy. Không phát mật khẩu mặc định, không dùng mật khẩu tạm do người cài đặt đặt hộ. Chỉ lưu giá trị băm. Khi đã hoàn thành, khóa bước khởi tạo. Cài lại, nâng cấp, phục hồi hoặc không tìm thấy dữ liệu không được phép mở lại bước này. Tài khoản Windows dùng chung không tự trở thành Owner.

Theo 62A, bộ cài cấp quyền cho đúng phiên bàn giao và đúng bộ mới. Owner phải có mặt. Express kiểm lại dưới khóa và chỉ nhận một lần thành công. Nếu mất phản hồi sau commit, không cho khởi tạo lần nữa. Owner đăng nhập và xác thực lại để thay mã bị thất lạc.

**Quên mật khẩu Owner**. Chủ phòng khám giữ riêng mã dùng một lần được cấp khi bàn giao. Admin không đặt lại mật khẩu Owner. Khi Owner dùng mã hợp lệ để đặt mật khẩu mới, thu hồi phiên cũ và thay mã. Không dùng khóa sao lưu làm mã đăng nhập hoặc ngược lại. Nếu mất cả mật khẩu và mã, không tự cấp lại qua bộ cài.

**Bắt đầu sử dụng**. Cho phép bỏ qua nhập lịch sử, mở ca theo quyền và dùng mới ngay. Khi có dữ liệu, [mẫu Excel](../requirements/templates/ClinicFlow-History-v1.xlsx) hỗ trợ nhập bổ sung bất cứ lúc nào. Tệp lỗi hoặc không có dữ liệu không ngăn bàn giao. Việc nạp Excel khác với phục hồi một CSDL đã có. Không dùng “Bắt đầu mới” để ghi đè bộ dữ liệu cũ không đọc được.

**Bàn giao Cloudinary.** Phòng khám quản lý tài khoản và chi trả dung lượng cùng chi phí sử dụng Cloudinary. Cấu hình một đích riêng của phòng khám tại chỗ và kiểm thử bằng bản mã hóa được phép. Không dùng tài khoản của đơn vị triển khai. Khi thiếu cấu hình, hiển thị chưa có bản ngoài máy. Vẫn làm việc và lưu bản tại đĩa, không báo đã bảo vệ trên Cloudinary.

| Vị trí | Nội dung và nguyên tắc |
|---|---|
| Thư mục chương trình | Mã đã đóng gói và runtime theo phiên bản. Nâng cấp được phép thay mã. |
| Thư mục dữ liệu | Bộ dữ liệu duy nhất của phòng khám trên ổ cục bộ, tách khỏi chương trình, không nằm trong thư mục đồng bộ hoặc thư mục mạng. Chỉ cấp quyền cho tài khoản cần thiết. |
| Hồ sơ cài đặt | Đường dẫn, định danh đã gắn, phiên bản, dấu nâng cấp và phục hồi lưu ngoài CSDL. Giữ dấu nhận diện khi cài lại. Không đặt khóa giải mã vào đây. |
| Bản sao và xuất báo cáo | Đích sao lưu tách khỏi dữ liệu đang chạy. Người có quyền chọn nơi lưu Excel qua hộp thoại Windows. Không cấp cho React quyền đọc tùy ý hệ thống tệp. |
| Ghi nhận lưu Excel 107A | Electron Main lấy đúng tệp đã cấp từ Express theo phiên, tự quản lý hộp thoại và ghi tệp. Chỉ xác nhận qua kênh nội bộ đã kiểm nguồn sau khi đóng tệp thành công. Preload không cho renderer truyền đường dẫn, nội dung tùy ý hay tự xác nhận. Khi nghi ngờ, giữ nhắc. |

### Cài mới, nâng cấp và gỡ

1. **Nhận diện.** Phân biệt cài mới với nâng cấp, cài lại và gắn dữ liệu đã có. Khóa cài đặt và kiểm cả chương trình đang chạy. Xác minh đường dẫn thực không lồng nhau, danh tính, phiên bản và khả năng đọc ghi. Chỉ khởi tạo khi người dùng chọn cài mới rõ ràng và thư mục trống. Nếu trước đó đã có dữ liệu mà nay không thấy, hướng dẫn kết nối lại ổ hoặc phục hồi.
2. **Chuẩn bị.** Người phụ trách kỹ thuật giao bộ cài đúng phiên bản, xác minh nguồn và mã kiểm tra, cập nhật thủ công ngoài giờ đã báo trước. Kiểm cả ứng dụng đang thu nhỏ, đối chiếu phiên đang xử lý, ngăn ghi mới khi bảo trì, chờ giao dịch kết thúc. Không tự kết thúc buổi điều trị. Giữ bản cài trước và kiểm bản sao có thể phục hồi trước khi thay đổi schema. Nếu tình trạng đã thay đổi kể từ lần kiểm tra đầu thì dừng và kiểm lại.
3. **Nâng cấp.** Không tự tải hoặc tự cài bản mới trong lúc vận hành. Chạy migration đúng thứ tự trên cùng bộ dữ liệu, kiểm phiên bản, quyền, lịch sử và khả năng mở phiên mới. Chỉ chuyển sang bản mới khi kiểm tra đạt. Ghi lại bước cuối để phát hiện mất điện giữa chừng. Khi lỗi, không khởi chạy mã cũ với schema mới không tương thích. Nếu cần phục hồi, giữ bản lỗi để đối chiếu, khôi phục cặp phiên bản tương thích rồi áp dụng OPS-05.
4. **Gỡ và cài lại.** Giữ dữ liệu, chỉ dấu liên kết và mọi bản sao. Cài lại xác minh đúng bộ dữ liệu trước khi mở. Không tạo lại Owner mặc định trên dữ liệu cũ. Khi chuyển máy, chỉ cho một máy hoạt động sau đối chiếu.

### Phục hồi lên máy thay thế

1. Người phụ trách kỹ thuật tiếp nhận máy Windows 11 x64 thay thế và chạy công cụ phục hồi riêng. Kiểm đúng phòng khám, phiên bản phần mềm, bản sao từ ổ đĩa hoặc Cloudinary và chuỗi WAL cần thiết. Không chạy trình khởi tạo Owner mới.
2. Owner trực tiếp mở khóa trên công cụ. Không giao khóa cho người hỗ trợ, lưu khóa vào cấu hình hoặc đưa vào nhật ký. Tách thao tác mở khóa bản sao khỏi việc đăng nhập ClinicFlow. Nếu thiếu khóa hoặc sai bộ dữ liệu thì dừng, không ghi đè.
3. Phục hồi vào môi trường tách biệt. Giữ tài khoản và lịch sử đã lưu, thu hồi phiên cũ, đổi recoveryEpoch và vô hiệu mã khôi phục tài khoản trong bản sao. Owner đăng nhập và xác thực lại để nhận mã mới. Người được phân quyền đối chiếu tình trạng giường, máy, nhân viên và lịch sử theo OPS-05. Chỉ một máy được vận hành sau khi chuyển. Ghi thời gian chờ Owner trong RTO tính từ khi bắt đầu phục hồi.

## Khi có sự cố tại quầy

| Hiện tượng | Hành động |
|---|---|
| Mất Internet | Tiếp tục đăng nhập, tiếp nhận, xếp lịch, theo dõi, xác nhận và xuất Excel từ dữ liệu trên máy. |
| Đóng nhầm cửa sổ hoặc khởi động lại | Đọc dữ liệu đã lưu, đối chiếu lệnh chưa rõ kết quả bằng mã lệnh. Không tự nhả giường, xác nhận vệ sinh, hoàn tất thủ thuật hoặc tăng buổi. |
| Máy hoặc dữ liệu không dùng được | Dùng biểu mẫu dự phòng. Khi có thể mở lại, đối chiếu thực tế và lệnh đã ghi trước khi nhập bù theo quyền. Không phát lại thao tác hàng loạt. |
| Phục hồi từ bản sao | Đổi mốc phục hồi, bỏ phiên và dữ liệu giao diện cũ. Kiểm lịch sử chưa chắc chắn, giường, máy, nhân viên và công việc dang dở trước khi cho nhận và xếp mới theo OPS-05. |

## Sao lưu lúc 00:00 và gửi lên Cloudinary

**Yêu cầu của khách** là sao lưu tự động mỗi ngày lúc 00:00 theo giờ Việt Nam, có ít nhất hai phiên bản trên ổ đĩa máy và một nơi lưu trữ trên Cloudinary qua API. Cloudinary chỉ lưu bản sao, không tham gia giao dịch khám chữa bệnh. [ADR-0013](../../openspec/changes/harden-security-rbac-reporting-and-ops/adr/0013-local-backups-s3-and-alerts.md) ghi thay đổi so với phương án VPS.

1. **Đến lịch.** Windows Task Scheduler gọi công cụ sao lưu đã đóng gói dù đã thoát Electron và không có người đăng nhập. Đặt múi giờ nghiệp vụ `Asia/Ho_Chi_Minh`, kiểm cấu hình đồng hồ. Bật [chạy sau thời điểm bị lỡ](https://learn.microsoft.com/en-us/windows/win32/taskschd/tasksettings-startwhenavailable) và đối chiếu nhật ký khi máy hoạt động lại. Khóa theo bộ dữ liệu và ngày lịch. Nếu máy tắt qua nhiều đêm, tạo một bản bù hiện tại và ghi các ngày thiếu. Không gán thời điểm giả, chạy trùng hoặc phục hồi lùi dữ liệu để dựng cho đủ ngày.
   - Trước khi sao lưu, công cụ kiểm tra dịch vụ PostgreSQL của ClinicFlow và xác minh đúng cụm và khớp dataset_id với cấu hình máy. Nếu dịch vụ chưa sẵn sàng, giữ lịch chờ, ghi lý do và thử lại. Nếu sai định danh, dừng và cảnh báo. Không chuyển sang cụm khác hoặc khởi tạo CSDL trống. Chỉ đánh dấu bản tại máy hoàn thành sau khi đã xác minh.
2. **Ghi tại máy trước.** Tạo bản nền vật lý PostgreSQL 18 nhất quán có WAL cần thiết bằng công cụ cùng phiên bản. Không sao chép trực tiếp thư mục dữ liệu đang chạy. Dùng thư mục tạm được bảo vệ, kiểm [pg_verifybackup](https://www.postgresql.org/docs/18/app-pgverifybackup.html), mã hóa bằng khóa công khai của Owner và kiểm mã băm bản mã. Ghi manifest gồm ID bản sao, ID bộ dữ liệu, thời điểm thực, phiên bản, timeline, phạm vi WAL, mã băm và tham chiếu khóa. Chỉ công bố thành công sau kiểm tra. Không coi kiểm tra tệp là bằng chứng phục hồi thành công.
3. **Giữ phiên bản.** Mỗi bản có mã riêng. Giữ tối thiểu **hai thế hệ hoàn chỉnh gần nhất** tại máy, kể cả khi lần thứ ba lỗi. Trước khi có đủ hai bản, hiển thị đúng số đã có. Nên chọn ổ vật lý khác nếu có. Không tự xóa bản đã tạo theo tuổi hay vì đủ hai bản. Giữ cả bản chờ gửi và WAL cần khôi phục. Khi thiếu dung lượng, báo và yêu cầu xử lý, không xóa bản tốt để thay bằng bản chưa kiểm.
4. **Gửi lên một đích Cloudinary.** Công cụ nền dùng API Cloudinary qua HTTPS đến thư mục dành riêng trong product environment đã chọn. Quyền ghi và kiểm tra tối thiểu, không cấp xóa cho bộ gửi. Bảo vệ thông tin xác thực trong cấu hình hệ điều hành, tách khỏi trình cài và giao diện. Không gửi khóa giải mã, hồ sơ thô, tên bệnh nhân hoặc báo cáo rời. Dùng ID không định danh bệnh nhân, khóa đối tượng duy nhất theo thế hệ, kiểm SHA-256 bằng cách tải lại qua API có xác thực sau khi gửi và công bố manifest cuối. Không suy ra thành công chỉ từ việc đã gọi API.
5. **Mất mạng hoặc mất phản hồi.** Nhật ký bền ngoài CSDL nghiệp vụ tách trạng thái “đã lưu tại máy”, “chờ Cloudinary”, “Cloudinary đã xác minh” và “lỗi”. Khi có mạng, kiểm bản đã có và checksum trước khi thử lại theo cùng ID, không ghi đè nội dung khác. Không cần mở ứng dụng để gửi bù. Sự cố Cloudinary không khóa điều phối hoặc làm mất bản tại máy.
6. **Phục hồi trong ngày.** Giữ mục tiêu RPO 15 phút, RTO 30 phút đã chốt. Bản nền lúc 00:00 thay bản nền ban đêm chưa quy định giờ. Duy trì [WAL liên tục để phục hồi theo thời điểm](https://www.postgresql.org/docs/18/continuous-archiving.html), lưu bền cục bộ rồi đẩy bản mã lên cùng đích Cloudinary trong ngày. Bản `pg_dump` 12:00 và 17:45 trước đây là bản logic bổ sung theo thiết kế hiện hành, không thay thế bản nền. Theo dõi riêng mốc cuối có thể phục hồi từ máy và từ Cloudinary. Mất mạng kéo dài có thể khiến mốc Cloudinary tụt quá 15 phút, phải hiện rủi ro mất máy, không ghi đạt RPO khi chưa chứng minh được. Chỉ Owner giữ khóa giải mã ngoài máy.

### Cảnh báo và nghiệm thu

Tại quầy hiển thị thời điểm sao lưu thành công gần nhất, số bản hợp lệ, dung lượng còn lại, trạng thái Cloudinary, mốc WAL đã bảo vệ và lần thử tiếp theo. Kiểm mỗi 30 giây khi ứng dụng dự kiến chạy, báo Admin vận hành tại máy sau 3 phút lỗi liên tiếp. Nhắc sau 15 phút và chuyển cấp sau 30 phút chưa nhận xử lý. Khi đóng ứng dụng có chủ đích, không báo nhầm ứng dụng hỏng. Tác vụ sao lưu, dung lượng và lỗi dữ liệu được theo dõi độc lập. Lưu cảnh báo để xem khi mở lại nếu không có người đăng nhập. Không thể cảnh báo tức thời từ máy đã mất điện.

**108B.** Tác vụ đọc ngưỡng cấu hình của đúng dataset qua quyền chỉ đọc giới hạn, đo dung lượng dùng được trên ổ đích thực. So theo byte trước làm tròn, 1 GB = 1.000.000.000 byte. Cảnh báo khi còn dưới ngưỡng hoặc không đủ cho đỉnh dung lượng cần trong lần sao lưu kế, kể cả phần tạm và bản mã cùng tồn tại. Dưới ngưỡng nhưng đủ chỗ vẫn chạy. Thiếu chỗ thì báo thất bại hoặc hoãn có lý do, giữ bản tốt, WAL và hàng chờ Cloudinary. Không đo được thì nêu rõ phần chưa biết. Giữ nhật ký ngoài CSDL khi Electron tắt, đọc lại lúc mở. Không cần dự báo ngày đầy đĩa.

Email chỉ dùng khi được bật và có mạng. Khi tắt email, vẫn ghi nhận và hiển thị tại máy, không nhận là đã gửi. Không chứa dữ liệu bệnh nhân, bí mật hoặc khóa trong email hay log. Xem [tiêu chí Windows](../requirements/verification-contracts.md#53-nghiệm-thu-bộ-cài-windows-một-máy).

**Còn phải kiểm chứng** trên máy đích gồm quyền cài dịch vụ, khả năng chạy tác vụ khi không đăng nhập, dung lượng, quyền Cloudinary, diễn tập phục hồi cả từ ổ đĩa và Cloudinary. Chưa có thư mục Cloudinary, thông tin xác thực hoặc địa chỉ email nào được đưa vào dự án. Trước mở lại, Owner đối chiếu tài khoản và quyền với thay đổi từ mốc đã khôi phục. Người chưa xác minh không dùng lại quyền cũ. Đối chiếu cả ngày báo cáo cần xuất lại và báo cáo đã giao sau mốc phục hồi.

Theo 34C, lưu thông số phần cứng, phiên bản bản cài, quy mô bộ dữ liệu thử, số lần đo, lỗi và p95 của từng thao tác trên chính máy đích. Chốt ngưỡng sau khi xem số liệu. Kế hoạch chi tiết ở [mục kiểm chứng hiệu năng](../requirements/verification-contracts.md#54-đo-hiệu-năng-trên-máy-đích).

## Nhắc việc quá hạn tại quầy theo [96A](../process/records.md#arch-review-q90-q96-20261217)

Khi ứng dụng chạy, nhắc ngay rồi gộp theo chu kỳ vận hành (khởi tạo hai phút). Electron Main chỉ nhận tín hiệu chung, không có thông tin bệnh nhân. Mở lại cần kiểm phiên và tải lại theo quyền. Xác nhận đã thấy gắn từng lần quá hạn, không tự hoàn tất hoặc gia hạn đăng nhập. Khi đã thoát hẳn thì không có nhắc việc tại quầy. Khởi động lại đối chiếu việc thật và xác nhận đã lưu, không phát lại toàn bộ các kỳ nhắc đã lỡ. Tách khỏi OPS-03/06 và tác vụ sao lưu Windows.

## Mã được lấy từ Smart Weighbridge

Tại revision 4b2c2e4, `apps/scale-agent/desktop/maintenance/pairs.mjs` cung cấp hàm nhận dạng thư mục theo hệ thống tệp, kiểm thư mục tách nhau và thử ghi. Hàm SHA-256 theo luồng lấy từ `maintenance/index.mjs`. ClinicFlow dùng chúng trong tiền kiểm bộ cài, xác minh gói và bảo vệ đường dẫn lưu WAL. `standalone-installer.nsh` và OpenSpec `guard-standalone-update` cung cấp mẫu khóa bộ cài, kiểm bản sao trước nâng cấp và cách ghi bằng chứng cài sạch. [Đối chiếu mã và kết quả thử](../process/evidence/oc06-windows-2026-12-18.md).

### Chạy thử gói Windows

- `npm run package:windows` tạo gói kỹ thuật và manifest SHA-256. Dùng bộ nhị phân đã khóa trong `scripts/windows/package.mjs`. Gói thử chưa ký. `test:release` tạo bản sao riêng để thử, gói đầu ra vẫn sạch khi phép thử thành công.
- Kỹ thuật chuẩn bị ba thư mục trống tách nhau cho cấu hình, PostgreSQL và sao lưu. Đặt các đường dẫn vào `directory`, `data`, `target`, chọn cổng loopback `port`, dung lượng dự trù `requiredBytes`, hồ sơ giờ giám sát `expected` theo phút của ngày, cùng giới hạn xác thực `attemptsPerMinute`, `failureLimit`, `cooldownMs`. `publicKeyFile` trỏ tới khóa công khai RSA của Owner. Owner giữ khóa riêng trong thiết bị hoặc kho của mình.
- Chạy Node đi kèm gói với `scripts/windows/install.mjs check <profile.json> <SHA-256-manifest>` để tiền kiểm. Lệnh `initialize` với cùng tham số chuẩn bị cụm mới và từ chối thư mục đã có dữ liệu. Tệp cấu hình chỉ dùng trong khâu chuẩn bị, không chứa mật khẩu hoặc khóa riêng.
- `scripts/windows/integrate.ps1` kiểm liên kết. Tham số `-Register` đòi quyền Windows quản trị để đăng ký dịch vụ và lịch. Chỉ thực hiện trên máy đã được giao để cài. Bằng chứng chạy tiến trình PostgreSQL bằng tài khoản thử không thay thế ca kiểm Service và Task Scheduler.
- `scripts/windows/daily-task.mjs before-update` kiểm tiến trình quầy và tạo một thế hệ mới khi không còn kết nối của tài khoản ứng dụng. Sau khi có bản sao đã kiểm vẫn phải xác nhận khả năng quay lui, giữ phiên bản tương thích và đối chiếu theo OPS-08. Chưa dùng gói thử để tự nâng cấp, gỡ cài hoặc thay máy thật.
- Khi diễn tập, ghi mốc bắt đầu trước khi chờ Owner đến mở khóa. Không có khóa hoặc tệp không khớp thì dừng. Chỉ Owner giữ khóa riêng. Admin nhận tình trạng, không nhận khóa. Ghi thời điểm chọn phục hồi, lúc giải mã, lúc đối chiếu xong và lúc quầy sẵn sàng. Tệp đã mã hóa, được kiểm SHA-256, đã lên Cloudinary và đã phục hồi là bốn bằng chứng riêng.

### Cài và bảo trì gói hiện hành

- Công cụ Windows 73–75 để chọn và kiểm thư mục. Cấu hình đã đối chiếu đưa vào hồ sơ `profile.json`. Kỹ thuật dùng `setup.ps1 -Action Check -ProfileFile ... -ManifestHash ...` từ gói offline để tiền kiểm. Sau khi xác minh đúng máy 11 x64, dùng `-Action Install` bằng tài khoản Windows chạy quầy và được cấp quyền quản trị lúc cài. Giữ đúng danh tính Windows khi thiết lập DPAPI và bàn giao. Service và Task Scheduler chạy riêng bằng LocalService.
- Tiền kiểm danh tính xác nhận tài khoản nhận UAC trùng tên đăng nhập Windows qua SID của phiên tại máy. Quyền ở thư mục `private` dành cho Administrators, SYSTEM và LocalService. Riêng `private/admin` chỉ có Administrators và SYSTEM. Nâng cấp chuyển thông tin bảo trì cũ khỏi tệp tác vụ trong lúc đã dừng tác vụ, giữ quyền đọc cần thiết cho sao lưu. Khay kiểm lại phiên trước khi hiện tài liệu đang nhập.
- `manage.ps1` nằm trong một bản gói giải nén riêng đã xác minh, bên ngoài thư mục chương trình đang chạy. Truyền `-Program`, `-Profile` và SHA-256 của manifest từ bản gói đang gọi. `-Action upgrade` yêu cầu kết thúc ca, thoát từ khay, không giữ giường đang dùng và có bản sao mới. Chỉ nâng khi danh sách và checksum migration giống bản cũ. Migration mới cần kịch bản tương thích riêng trước khi hỗ trợ nâng.
- Nếu ngắt khi đổi chương trình, giữ dấu trên hồ sơ và dùng `-Action repair` trên gói kỹ thuật để đưa về bản trước đã kiểm. Không chỉnh dấu bằng tay. `-Action uninstall` gỡ đăng ký thuộc đúng bản cài và cất bản chương trình ngoài đường dẫn đã chạy, giữ dữ liệu và hồ sơ. `-Action reattach` dùng đúng gói đã ghi trong hồ sơ, so định danh trước khi gắn lại. Không chạy cài mới lên dữ liệu đã có.
- `restore-stage.mjs` đọc các manifest và SHA-256 đã tin cậy, khóa riêng do Owner trực tiếp mở, và thư mục đích trống tách riêng. Tạo bản PostgreSQL cùng WAL đã xác minh để diễn tập. Công cụ không tự chuyển điểm phục vụ, không thay Owner và không đụng cụm đang chạy. Kỹ thuật diễn tập ít nhất hằng quý và sau thay đổi lớn về schema hoặc backup, ghi thời gian chờ khóa và đối chiếu.
### Cloudinary ngoài máy

- Dùng một product environment dạng thư mục động của phòng khám. API key mang vai trò Media Library User cùng Contributor tại đúng thư mục. Kiểm quyền thêm, đọc và từ chối xóa bằng dữ liệu thử. Không dùng khóa Master Admin cho tác vụ nền. [Quyền thư mục Cloudinary](https://cloudinary.com/documentation/dam_admin_system_roles_permissions).
- `configure-cloudinary.mjs` nhận JSON từ hệ quản lý bí mật qua stdin, với `folderRole` là `Contributor`. `config` gồm `cloudName`, `assetFolder`, `apiKey`, `apiSecret`. Bí mật được DPAPI bảo vệ ở thư mục riêng của máy. Tác vụ chỉ gửi phần đã mã hóa dạng raw/authenticated, từng phần tối đa 5.000.000 byte. Kiểm bằng tải lại qua API có xác thực, giữ manifest khai báo các phần ở cuối.
- `fetch-cloudinary.mjs` nhận cấu hình đích trống, `datasetId`, `epoch` và danh sách ID bản từ biên nhận. Lấy khóa Cloudinary từ stdin. Công cụ tải và ghép lại bản mã trong thư mục độc lập để tiếp tục với `restore-stage.mjs`. Khóa Cloudinary và khóa Owner giải mã PostgreSQL là hai khóa riêng.
- Cần thử kích thước bản nền và WAL với tài khoản thật, dung lượng tổng, độ trễ và chính sách giữ lâu dài trước khi nghiệm thu ngoài máy. [Giới hạn Cloudinary](https://cloudinary.com/pricing/compare-plans).
