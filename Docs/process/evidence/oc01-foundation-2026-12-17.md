# OC-01 · Kết quả triển khai và tự rà soát ngày 17/12/2026

> Liên kết mã đã cập nhật theo [bố cục B](../../architecture/03-backend-lld.md#1-cấu-trúc-và-dependency). Revision và kết quả dưới đây thuộc lần kiểm gốc.

> Mốc lịch sử 28/29 trước khi nhận Stitch. Xem [kết quả bổ sung 29/29 và ảnh chụp](oc01-ui-2026-12-17.md) để đối chiếu đầu việc 5.1.

**Phạm vi.** `establish-clinicflow-local-foundation`, schema intent-driven, main tại `983fe9b59fcf216197cd7e9a61fe9e262a1eb490` cùng [95 tệp triển khai và kiểm thử chưa commit](oc01-foundation-files-2026-12-17.json). Mã băm SHA-256 theo nội dung trên máy đã kiểm. Codex thực hiện tại Windows x64, múi giờ Asia/Bangkok. [Phê duyệt](../records.md#arch-approval-oc01-20261217) · [Yêu cầu](../../../openspec/changes/establish-clinicflow-local-foundation/specs/local-runtime-foundation/spec.md) · [Đầu việc](../../../openspec/changes/establish-clinicflow-local-foundation/tasks.md).

| Nội dung | Kết quả |
|---|---|
| Độ phủ | 28/29 đầu việc. Đã đối chiếu 13 yêu cầu và 34 kịch bản. 5.1 còn mở. |
| Tính đúng | 40 bài Vitest về đơn vị, ranh giới, HTTP và React. 6 bài có PostgreSQL thật. Kiểm thêm Chrome headless và Electron ẩn. Các phép thử kỹ thuật đã đạt. Chưa nghiệm thu UI. |
| Kiến trúc | Một host Express, ba module, shared và bootstrap riêng. 001 chỉ thêm extension. Không ORM, bảng nghiệp vụ, tài khoản giả hoặc dịch vụ Windows. ReadSnapshotRunner mới có hợp đồng theo kế hoạch. |
| Kết luận | **In Progress.** Chưa đủ điều kiện đóng hoặc archive. G5 chờ review của chủ dự án. |

## Kết quả từng nhóm

| Yêu cầu và kịch bản | Bằng chứng và kết quả |
|---|---|
| FND-01 S1–S2 | [package.json](../../../package.json), lockfile, [preflight](../../../scripts/preflight.mjs). Node 24.21.0, npm 12.2.2 ở lần chạy sạch. Kiểm giả lập runtime 22 trong tiến trình riêng trả 1 và thông báo phiên bản cần dùng. Không sửa cài đặt máy. |
| FND-02 S1–S2, FND-08 S1–S2 | [Router](../../../src/backend/presentation/routers/health.ts), [app](../../../src/backend/bootstrap/app.ts), [HTTP tests](../../../tests/http/health.test.ts). 200 chính xác, OpenAPI development và 404 ngoài development, CORS đúng origin và không cấp credentials. |
| FND-03 S1–S2 | [Hook React](../../../src/frontend/src/shared/api/use-connection.ts) và [bài thử RTL](../../../tests/frontend/connection.test.ts) kiểm đúng dữ liệu, lỗi, thử lại, timeout 3 giây và hủy. Browser và Electron đọc trạng thái kết nối kỹ thuật từ main. **Not Run** cho phần hiển thị, thao tác nút, focus, cỡ màn hình và kiểm trực quan theo Stitch. |
| FND-04 S1–S2 | [Probe](../../../tests/integration/provider.ts) độc lập ứng dụng, kiểm SELECT 1 và major version. Kiểm sai mật khẩu trên PG18 thật. Lệnh node scripts/test-pg.mjs trong môi trường thiếu cấu hình trả 2 và Not Run, không tự nối database khác. |
| FND-05 S1–S2 | [Settings](../../../src/backend/config/settings.ts), [logging](../../../src/backend/common/logging.ts), [kiểm cấu hình](../../../tests/unit/config.test.ts). Mẫu chỉ placeholder. Kiểm file riêng được Git bỏ qua, quét bundle với giá trị thử, mẫu URL DB, mật khẩu local và origin dev. Bundle sạch theo các phép kiểm này. |
| FND-06 S1–S2, FND-11 S1–S5 | [Kiểm ranh giới](../../../scripts/architecture.mjs), [fixture âm](../../../tests/unit/architecture.test.mjs), [PgUnitOfWork](../../../src/backend/infrastructure/database/pg-unit-of-work.ts), [bài thử giao dịch](../../../tests/integration/postgres.test.ts). Kiểm import type, alias, re-export, cùng client, commit, rollback, chạy chồng, context hết hạn, SQL tham số, chuỗi có dấu nháy, NULL, BIGINT và thời gian. Lỗi lấy, trả kết nối và lỗi rollback dùng cổng thử. |
| FND-07 S1–S2 | Các lệnh và giới hạn bên dưới. Giữ 5.1 mở dù các lệnh kỹ thuật đạt. |
| FND-09 S1–S2 | [Readiness](../../../src/backend/infrastructure/database/pg-readiness.ts), [host thật](../../../tests/integration/host.test.ts), [kiểm deadline](../../../tests/unit/pg.test.ts). Cổng không phục vụ cho live 200 và ready 503. DB thật và cổng trạng thái phục hồi thử trả 503, đường startup vẫn hoạt động theo phiên. |
| FND-10 S1–S2 | [Compose](../../../docker-compose.yml) trên Linux engine 29.8.0, Compose 5.5.1. PostgreSQL 18.7, 127.0.0.1:55438, volume clinicflow-oc01_pg18-dev, btree_gist, pg_trgm, 0 bảng public trước và sau. |
| FND-12 S1–S5 | [ReadStartup](../../../src/backend/application/use-cases/system/startup.ts), [đồng hồ giả](../../../tests/unit/startup.test.ts) và Supertest. Kiểm 5 trạng thái, lệnh đồng thời, tự thử thành công ở giây 20, giới hạn 30 giây, thử lại thủ công, hủy và 403. Trạng thái định danh và bàn giao dùng cổng thử. |
| FND-13 S1–S4 | [Lifecycle](../../../src/desktop/lifecycle.ts), [window](../../../src/desktop/window.ts), [kiểm Electron](../../../tests/desktop/smoke.mjs). Electron 45.8.0 trên Windows tải React qua HTTPS, chặn cửa sổ khác và chứng thư sai, không có require/process trong renderer, từ chối mở phiên hai, nhận lỗi tiến trình con, giải phóng cổng. Cờ Auto và worker được thử qua port cho tình huống dừng bất thường. |

## Lệnh đã chạy

- `npm run preflight`, `npm run db:init`, `docker compose --profile dev config --quiet`, `npm run db:up`. Container healthy. Kiểm phiên bản, extension và bảng bằng psql trong container. Không chạy SQL trên cụm ngoài.
- `npm ci --no-audit --no-fund`, `npm run desktop:install` và `npm run check` đạt. Lần cài sạch có 351 package. Check gồm ESLint, kiểm kiến trúc, Vitest, TypeScript strict, Vite và test:pg. Mã thoát 0. Không thực hiện kiểm toán lỗ hổng trực tuyến.
- `npm run test:browser` đạt với hồ sơ trình duyệt thử riêng, kết nối Vite 5173 và Express 3210. `npm run test:desktop`, `npm run desktop` trả 0. Hai cảnh báo ERR_BLOCKED_BY_CLIENT và ERR_FAILED ở hai phép thử từ chối có chủ đích.
- `npm start` kiểm trực tiếp trang gốc 200, live 200, ready 200, OpenAPI 200 và startup thiếu phiên 403. Terminal thử không chuyển Ctrl+C tới tiến trình, đã xác minh PID và dừng đúng tiến trình thử. Không ghi nhận lần dừng đó là graceful shutdown. Đóng có kiểm soát và tái sử dụng cổng được kiểm riêng trong host.test.ts và Electron. `npm run db:stop` đã dừng container, giữ volume. Docker Desktop vẫn chạy.

## Phát hiện và xử lý

- Đã sửa phụ thuộc sai tầng từ pg-pool sang settings, cấu hình strict của Pino và timeout probe pg. Đã chạy lại typecheck, lint và kiểm thử.
- Đã tách cấu hình Vite khỏi .env backend sau khi phát hiện bản build mang địa chỉ phát triển. Kiểm lại đường dẫn tương đối, bản build và trình duyệt thật. Vite còn cảnh báo MODULE_LEVEL_DIRECTIVE với “use client” trong React Router. SPA dùng client rendering, các phép thử tải và kết nối thực tế đạt.
- Kiểm thời hạn ban đầu phụ thuộc yêu cầu đọc lặp. Đã bổ sung tự thử theo cùng ngân sách và thử nghiệm không có yêu cầu thứ hai, kể cả khi đã hết hạn.
- **CRITICAL trước khi đóng · 5.1.** Cần nhận [bản Stitch cho kết nối](../../design/stitch/README.md), rà UX và thực hiện phần nhìn thấy, kiểm người dùng thử lại bằng bàn phím tại 1024×768 và 1440×900 rồi chạy lại kiểm tra. Không dùng kết quả hook thay bằng chứng giao diện.
- Phần sau OC-01 gồm liên kết dataset và cờ thật ở 010, xác thực Owner ở 020, Auto ở 040 và diễn tập phục hồi OPS-05. Chưa chạy cài đặt Windows, UAT, kiểm tải, sao lưu hay phục hồi. Không mở quyền sang các gói khác.
