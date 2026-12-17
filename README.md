# ClinicFlow · OC-01

Nền tảng phát triển cục bộ trên Windows x64. Một tiến trình Express trên Node.js 24, React 19 qua Vite 8, Electron và PostgreSQL 18. [Kế hoạch](openspec/changes/establish-clinicflow-local-foundation/tasks.md) và [hồ sơ kiến trúc](Docs/README.md).

**Trạng thái hiện tại.** [Màn hình kết nối](Docs/design/stitch/02-connection-review.md) hiển thị lúc kiểm tra dịch vụ trên máy, thành công, thất bại và thử lại. “Đã kết nối” xác nhận phản hồi của `/health/live`. Đăng nhập, hồ sơ bệnh nhân, bàn giao Owner và điều phối thuộc các gói sau.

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
- [Compose](docker-compose.yml) dùng profile dev, dự án clinicflow-oc01, volume riêng và cổng 127.0.0.1:55438. Khi khởi tạo lần đầu, [001_extensions](src/backend/shared/infrastructure/migrations/001_extensions.sql) chỉ bật btree_gist và pg_trgm. Tài khoản khởi tạo là tài khoản thử trong container. Không dùng làm tài khoản runtime của bản cài Windows.
- Bài thử CSDL chỉ nhận bộ cấu hình local tường minh với `CLINICFLOW_TEST_DB=clinicflow_test`, cùng tên DB và user `clinicflow_dev`. Thiếu cấu hình trả mã 2 với Not Run. Kiểm chứng driver chỉ SELECT. Bài thử giao dịch dùng bảng tạm tự mất khi đóng kết nối.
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
npm run test:browser
npm run test:desktop
```

- `check` chạy lint, kiểm ranh giới, Vitest, typecheck, build và test:pg. Có thể chạy riêng `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:pg`.
- `test:browser` cần Chrome hoặc Edge Windows tại đường dẫn mặc định. Playwright Core dùng hồ sơ tạm, kiểm tra Vite, Express và bốn trạng thái, giả lập lỗi trước khi thử lại với API thật. Thêm `-- --screenshots` để ghi tám ảnh vào `tmp/connection/`. `test:desktop` dùng Electron ẩn, kiểm tra tiêu đề, phông chữ, nhận diện, giới hạn chứng thư, cửa sổ, tiến trình và cổng. Hai lỗi tải có chủ đích phải đi cùng xác nhận PASS.
- `npm run db:stop` dừng riêng PostgreSQL thử và giữ volume. Chạy lại bằng `npm run db:up`. Không chạy migration nghiệp vụ, cài Windows Service hay đăng ký Task Scheduler tại OC-01.

## Cấu trúc

- [Backend](src/backend/bootstrap/container.ts) lắp các phụ thuộc của shared và ba module. Cổng giao dịch chỉ nhận context mờ. [PgUnitOfWork](src/backend/shared/infrastructure/pg-unit-of-work.ts) ánh xạ mỗi context sang một kết nối trong thời gian giao dịch. OC-04 sẽ triển khai cổng đọc snapshot.
- [Frontend](src/frontend/src/app/App.tsx) giữ React Router và kiểm tra kết nối. [Desktop](src/desktop/lifecycle.ts) quản lý vòng đời. Không cung cấp IPC đọc tệp, lệnh hệ thống hoặc truy cập CSDL cho React.
- [Hồ sơ quyết định và kiểm tra](Docs/process/records.md). Kiểm thiết kế và quy trình bằng `node scripts/check-process.mjs` khi có OpenSpec CLI.
