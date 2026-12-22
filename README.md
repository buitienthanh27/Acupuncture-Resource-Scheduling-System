# ClinicFlow · Nền tảng, danh mục và tài khoản cục bộ

**Đang review OC-07** · [Bản tổng hợp](Docs/requirements/oc07-web-review.md) · [112 mục truy vết](Docs/requirements/oc07-decisions.md) · [Kế hoạch và giới hạn](openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Các lệnh chạy bên dưới dành cho bản một máy OC-01–06. Chưa có bản website để triển khai.

[Quyết định 18/12/2026 · ba vai trò](Docs/process/records.md#desk-roles-20261218) · Chỉ Chủ phòng khám (OWNER), Quản trị viên (ADMIN) và Điều phối viên (TEAM_LEAD) đăng nhập. Cả ba xử lý trọn lượt tại quầy, gồm ghi nhận theo chỉ định thực tế, theo dõi liệu trình và xử lý ngoại lệ. Chỉ OWNER và ADMIN quản lý cấu hình, danh mục, năng lực và tài khoản. Quyền khôi phục Owner và giữ khóa phục hồi dành riêng cho OWNER. Ghi riêng người thao tác, người thực hiện và căn cứ chuyên môn. Chỉ Owner/Admin chỉnh tham số và ưu tiên thuật toán. Cả ba chọn chế độ, điều phối hàng chờ, đổi trạng thái đi làm, xác nhận vượt và dùng báo cáo theo phạm vi đã triển khai.

Nền tảng phát triển cục bộ trên Windows x64. Một tiến trình Express trên Node.js 24, React 19 qua Vite 8, Electron và PostgreSQL 18. [Kế hoạch](openspec/changes/establish-clinicflow-local-foundation/tasks.md) và [hồ sơ kiến trúc](Docs/README.md).

[Kiểm thử ba vai trò và hướng dẫn dùng thử ngày 18/12/2026](Docs/process/evidence/desk-three-roles-2026-12-18.md)

**OC-06 · KPI vận hành và nhật ký** · [API, kiểm thử và chỉ số còn thiếu nguồn](Docs/process/evidence/oc06-kpis-2026-12-18.md). [Đã rà soát Stitch 65–75](Docs/design/stitch/17-oc06-review.md). [Cách dùng, ảnh và kiểm thử 65–68](Docs/process/evidence/oc06-desk-65-68-2026-12-18.md). [Sidebar A V2 và nhóm 69–75](Docs/design/stitch/18-sidebar-v2-review.md) · [68 ảnh tại hai cỡ](Docs/process/evidence/oc06-v2/index.html) · [Hướng dẫn và giới hạn triển khai](Docs/process/evidence/oc06-v2-2026-12-18.md). Gói Windows dùng NSIS cho tiền kiểm, cài mới và bảo trì. Đích sao lưu ngoài máy hiện hành là Cloudinary. Xem [kết quả hồi quy và đối chiếu Smart Weighbridge](Docs/process/evidence/oc06-windows-2026-12-18.md) cùng [cách chạy thử gói](Docs/architecture/05-windows-standalone.md#chạy-thử-gói-windows).

**OC-06 · Tài khoản và báo cáo tại quầy** · [Luồng 58–64, ảnh và giới hạn](Docs/process/evidence/oc06-ui-2026-12-18.md). Mở **Báo cáo → Thực hiện trong ngày**, chọn **01/12/2025** rồi **Xem trước** để thử với lịch sử giả của BN-005. Mở menu người trực bằng tài khoản Chủ phòng khám hoặc Quản trị viên để quản lý tài khoản.

**OC-05 đã kiểm tại máy · 53/53 đầu việc** · [Báo cáo hồi quy OC-01 đến OC-05 và cách dùng demo](Docs/process/evidence/oc05-final-2026-12-18.md) · [Cách chạy và thao tác tại giường](Docs/process/evidence/oc05-ui-2026-12-18.md) · [Ảnh chụp ứng dụng](Docs/process/evidence/oc05-ui/index.html) · [Review thiết kế 50–57](Docs/design/stitch/12-oc05-review.md) · [Tiến độ kiểm thử](openspec/changes/build-station-dashboard-and-execution-workflow/tasks.md). Sau khi chuẩn bị môi trường thử, chạy `npm run demo` để mở Electron với dữ liệu giả.

**Dùng thử OC-01 đến OC-04** · [Hướng dẫn ngoại tuyến, 30 nhóm thao tác và 26 bảng dữ liệu](Docs/process/evidence/ClinicFlow-Review-OC01-OC04.html). Trên máy phát triển đã chuẩn bị theo hướng dẫn bên dưới, mở Docker Desktop rồi chạy [ClinicFlow-Demo.cmd](ClinicFlow-Demo.cmd) hoặc `npm run demo`. Mỗi lần chạy tạo schema riêng trên `clinicflow_test`. Chỉ dùng dữ liệu giả. Cửa sổ mở ở Điều phối viên. Ctrl+1 chọn Chủ phòng khám, Ctrl+2 chọn Điều phối viên, Ctrl+3 chọn Quản trị viên. Thử tìm hồ sơ và khám đầu ngay tại Ctrl+2. Để thử sửa danh mục, dùng Ctrl+3. Nút X thu nhỏ. Ctrl+Q và xác nhận để thoát và xóa dữ liệu của lượt demo này. Docker vẫn chạy.

**Ngày 18/12/2026** · Đã lưu refactor năm tầng trên main tại `1697c44`. [OC-04 trên máy phát triển](openspec/changes/introduce-configurable-automatic-dispatch/tasks.md) gồm điều phối, dự báo và mô phỏng. [Review và hồi quy cuối OC-04](Docs/process/evidence/oc04-final-2026-12-18.md) · [Chuẩn bị OC-05](Docs/architecture/14-oc05-readiness.md) · [Bằng chứng thuật toán](Docs/process/evidence/oc04-dispatch-2026-12-18.md) · [Đối chiếu Stitch 44–49](Docs/design/stitch/10-oc04-review.md) · [14 ảnh ứng dụng](Docs/process/evidence/oc04-ui/index.html) · [Kiểm thử giao diện và API](Docs/process/evidence/oc04-ui-2026-12-18.md). Sau build, chạy `npm run test:dispatch` với PostgreSQL thử và Chrome hoặc Edge cục bộ. Chạy `node scripts/verify-dispatch.mjs` sau build để kiểm lại cặp mô phỏng bằng dữ liệu giả.

**Tiến độ ngày 17/12/2026.** OC-02 và OC-03 đã lưu trong commit local `62152a0`. OC-01 đã chốt trong commit local `1350d1f`. Đã triển khai backend và giao diện [OC-02](openspec/changes/define-core-clinical-resources-and-catalog/tasks.md) và phần [IAM 020](openspec/changes/harden-security-rbac-reporting-and-ops/tasks.md). [Báo cáo kiểm chứng và giới hạn](Docs/process/evidence/oc02-010-iam-020-2026-12-17.md).

Bản chạy mặc định vẫn hiển thị [kết nối tại máy](Docs/design/stitch/02-connection-review.md). API tài khoản và dữ liệu yêu cầu cấu hình bàn giao được xác minh và cổng chuyên môn tại điểm khởi chạy. Nếu thiếu, ứng dụng không đăng ký các tuyến được bảo vệ. Không có tài khoản mặc định. [Nguồn lực và danh mục](Docs/design/stitch/06-oc02-review.md) dùng `/resources` và `/catalog` trong phiên đã xác thực. [Ảnh giao diện và kết quả kiểm OC-02](Docs/process/evidence/oc02-office-2026-12-17.md). [Kiểm thử trên Chrome](Docs/process/evidence/oc02-resources-2026-12-17.md) dùng HTTPS loopback, tài khoản giả và schema thử riêng.

**OC-03 đã hoàn thành các đầu việc triển khai cục bộ.** [Kết quả và giới hạn kiểm thử](Docs/process/evidence/oc03-final-2026-12-17.md) · [31 ảnh giao diện](Docs/process/evidence/oc03-final/index.html) · [Review và kế hoạch OC-04](Docs/architecture/13-oc04-readiness.md). Quầy `/intake` và nhập lịch sử tùy chọn `/intake/history-import` dùng schema thử 010 → 020 → 030 → 031 → 040. Đã đối chiếu [Stitch (3)](Docs/design/stitch/08-oc03-review.md). Chưa bật điều phối tự động hoặc nghiệm thu máy khách.

## Chuẩn bị môi trường thử

Cần Node.js 24.21.0 theo `.node-version`, npm 12.2.2 để tái lập môi trường đã kiểm và Docker Desktop với Linux engine. Dùng terminal PowerShell tại thư mục gốc. Các lần tải đầu cần mạng. Dùng bản npm do môi trường phát triển cung cấp, không thay PATH hoặc cài CA toàn máy.

```powershell
node --version
npm --version
docker info --format '{{.OSType}}'
npm run preflight
npm ci
npm run desktop:install
npm run db:init
npm run db:up
```

- `db:init` tạo `.env` riêng từ [.env.example](.env.example) với mật khẩu ngẫu nhiên và giữ file có sẵn. Không đưa file này vào Git, ảnh chụp hoặc log. Khi đã có volume, phải giữ đúng mật khẩu đã khởi tạo. Không dùng mật khẩu của phòng khám.
- [Compose](docker-compose.yml) dùng profile dev, dự án clinicflow-oc01, volume riêng và cổng 127.0.0.1:55438. Khi khởi tạo lần đầu, [001_extensions](src/backend/infrastructure/database/migrations/001_extensions.sql) chỉ bật btree_gist và pg_trgm. Tài khoản khởi tạo là tài khoản thử trong container. Không dùng làm tài khoản runtime của bản cài Windows.
- Bộ kiểm tra CSDL chỉ nhận cấu hình local tường minh với `CLINICFLOW_TEST_DB=clinicflow_test`, cùng tên DB và user `clinicflow_dev`. Thiếu cấu hình trả mã 2 với Not Run. Probe ban đầu chỉ SELECT. Bài thử 010 và 020 tạo schema tên ngẫu nhiên trong container này, một vai trò NOLOGIN cho kiểm tra quyền và dữ liệu tổng hợp. Cần quyền tạo schema và vai trò ở cụm thử. Các đối tượng này được dọn sau kiểm thử.
- Khi cổng bận, chọn cổng trống tại file riêng trước khi chạy. Cấu hình `PORT` đi cùng `CLINICFLOW_PUBLIC_API_ORIGIN`. Giữ origin Vite khớp chính xác `SPA_ORIGIN` và địa chỉ máy cục bộ. Backend không dùng thông tin PG mặc định khi thiếu cấu hình.

## Build và chạy

```powershell
npm run build
npm start
```

Với cấu hình mẫu, kiểm trong terminal khác.

```powershell
Invoke-RestMethod http://127.0.0.1:3210/health/live
Invoke-RestMethod http://127.0.0.1:3210/health/ready
Invoke-RestMethod http://127.0.0.1:3210/openapi/v1.json
```

`live` chỉ báo tiến trình. `ready` kiểm PostgreSQL với thời hạn 3 giây. Tài liệu OpenAPI chỉ có trong development. Khởi chạy trực tiếp sẽ từ chối `/api/v1/system/startup` vì thiếu phiên Electron. Khi chưa tích hợp 010 và 020, không cấp ngầm quyền thiết lập hay vận hành. Dùng Ctrl+C để đóng tiến trình.

- `npm run dev` mở Vite trên 127.0.0.1:5173 cho phát triển cùng với API ở terminal riêng.
- `npm run desktop` mở cửa sổ kết nối. Đóng cửa sổ để dừng bản thử. Electron khởi động Node riêng, truyền thông tin phiên qua môi trường tiến trình con và nhận mã băm chứng thư tạm qua IPC. Trình duyệt con dùng HTTPS cùng nguồn trên cổng động, không lưu chứng thư ở Windows. Dấu lần chạy đặt trong tmp riêng của bản thử.

## Chạy kiểm tra

Dừng các terminal API và Vite đang dùng cổng trước khi chạy. Giữ PostgreSQL thử đang hoạt động.

```powershell
npm run check
npm run test:intake
npm run test:browser
npm run test:desktop
```

- `check` chạy lint, kiểm ranh giới, Vitest, typecheck, build và test:pg. Có thể chạy riêng `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:pg`.
- Sau build, chạy `npm run test:resources` trên Windows có Chrome hoặc Edge và PostgreSQL thử đang chạy. Bài kiểm tra tự tạo và dọn schema, vai trò thử và phiên riêng. Đặt `CLINICFLOW_SCREENSHOTS` trỏ đến thư mục cục bộ nếu cần ảnh minh chứng.
- `npm run test:intake` kiểm quầy, khám và sửa chỉ định, tải lại đường dẫn con sau đổi tài khoản, nhập .xlsx tách quyền và tải danh sách lỗi. Dùng dữ liệu giả và thư mục ảnh riêng như bài nguồn lực. [Mẫu Excel v1](Docs/requirements/templates/ClinicFlow-History-v1.xlsx) có dữ liệu từ dòng 7 trên trang Lịch sử. Nếu chưa có lịch sử, bỏ qua và tiếp nhận bình thường.
- `test:browser` cần Chrome hoặc Edge Windows tại đường dẫn mặc định. Playwright Core dùng hồ sơ tạm, kiểm tra Vite, Express và bốn trạng thái, giả lập lỗi trước khi thử lại với API thật. Thêm `-- --screenshots` để ghi tám ảnh vào `tmp/connection/`. `test:desktop` dùng Electron ẩn, kiểm tra tiêu đề, phông chữ, nhận diện, giới hạn chứng thư, cửa sổ, tiến trình và cổng. Hai lỗi tải có chủ đích phải đi cùng xác nhận PASS.
- `npm run db:stop` dừng riêng PostgreSQL thử và giữ volume. Chạy lại bằng `npm run db:up`. Không chạy migration nghiệp vụ, cài Windows Service hay đăng ký Task Scheduler tại OC-01.

## Kiểm tra 010 và 020

- Chạy `npm run test:pg` sau `npm run db:up`. [Tạo schema thử](tests/integration/catalog-fixture.ts) bao gồm [010](src/backend/infrastructure/database/migrations/010_resources_catalog.sql) trong giao dịch có dataset_id và recovery_epoch riêng. [Dữ liệu mẫu](tests/integration/fixtures/oc02-demo.sql) chỉ dùng trong kiểm thử.
- [Kiểm tra IAM tích hợp](tests/integration/identity.test.ts) áp dụng [020](src/backend/infrastructure/database/migrations/020_identity_audit.sql) sau 010. Tên vai trò ứng dụng riêng được truyền vào `clinicflow.runtime_role` trong giao dịch migration. Thử 17 bảng, ràng buộc, tài khoản, phiên, quyền, nhật ký và chống ghi lặp. Không chạy script bằng tài khoản ứng dụng hoặc trên cụm khách hàng.
- [Lắp ghép API](src/backend/bootstrap/container.ts) lấy địa chỉ từ listener HTTPS tại máy, kiểm nguồn và CSRF. Các bên gọi thử dùng cổng bàn giao và trách nhiệm lâm sàng dành riêng cho kiểm thử. Tuyệt đối không lấy các fixture đó làm cấu hình bàn giao.

## Cấu trúc

- [Backend](src/backend/bootstrap/container.ts) lắp các phụ thuộc của ba nhóm theo [năm tầng tập trung](Docs/architecture/03-backend-lld.md#1-cấu-trúc-và-dependency). Cổng giao dịch chỉ nhận context mờ. [PgUnitOfWork](src/backend/infrastructure/database/pg-unit-of-work.ts) ánh xạ mỗi context sang một kết nối trong thời gian giao dịch. [OC-04 đọc nhất quán](src/backend/infrastructure/database/pg-read-snapshot.ts) và trả kết nối trước khi tính.
- Tìm quy tắc ở `domain`, tác vụ ở `application/use-cases`, các cổng và hợp đồng ở `application/ports` và `application/contracts`. `presentation/routers` nhận HTTP. `infrastructure` chứa adapter cùng [sáu migration](src/backend/infrastructure/database/migrations/). `bootstrap` nối các nhóm. Chạy `node scripts/architecture.mjs` để kiểm nhanh ranh giới. Xem [kết quả hồi quy sau khi gom tầng](Docs/process/evidence/backend-layer-first-2026-12-18.md).
- [Frontend](src/frontend/src/app/App.tsx) giữ React Router và kiểm tra kết nối. [Desktop](src/desktop/lifecycle.ts) quản lý vòng đời. Không cung cấp IPC đọc tệp, lệnh hệ thống hoặc truy cập CSDL cho React.
- [Hồ sơ quyết định và kiểm tra](Docs/process/records.md). Kiểm thiết kế và quy trình bằng `node scripts/check-process.mjs` khi có OpenSpec CLI.
