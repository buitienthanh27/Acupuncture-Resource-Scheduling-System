# Review backend năm tầng trước OC-04

18/12/2026 · [Quyết định B](../records.md#backend-layer-first-20261217) · [ADR-0007](../../../openspec/changes/establish-clinicflow-local-foundation/adr/0007-layer-first-backend.md) · [Bản đồ mã](../../architecture/03-backend-lld.md#1-cấu-trúc-và-dependency) · [Nhóm 7 của OC-01](../../../openspec/changes/establish-clinicflow-local-foundation/tasks.md)

**Đạt phạm vi refactor và hồi quy cục bộ.** Có thể bắt đầu hợp đồng dữ liệu OC-04 theo [kế hoạch 1.2–1.4](../../architecture/13-oc04-readiness.md). Chưa triển khai thuật toán hoặc kiểm năng suất. OC-04 giữ 2/65 đầu việc.

## Phạm vi và revision

- Nền main `62152a0c2f8052e4989679c661108b37b571eb7c` cùng thay đổi chưa commit, tính cả tệp mới. Windows x64, Node.js 24.21.0, npm 12.2.2, Vitest 4.1.12, PostgreSQL 18.7 trong Docker, Chrome 159.0.8154.107 và Electron 45.8.0. Dùng tài khoản, tệp và dữ liệu thử. Không đổi package, lockfile, mã desktop hoặc giao diện.
- SHA-256 của 119 tệp đầu vào là `4d3db75a74e6cd24665d557b19cba3bfc5f9aa9948d8bdc78c759189864382cf`. Gồm mọi tệp dưới `src/backend`, `tests`, thêm `scripts/architecture.mjs` và `docker-compose.yml`. Sắp tăng theo đường dẫn tương đối dùng dấu /, lần lượt băm tên UTF-8, byte 0, nội dung gốc, byte 0. [Kết quả kiểm tài liệu và OpenSpec](backend-layer-first-checks-2026-12-18.json) ghi riêng mã băm các đầu vào tài liệu.
- Bộ kiểm gốc đạt 148 bài ứng dụng và 49 bài PostgreSQL. Lần cuối sau sửa chạy từ 07:11 đến 07:12 giờ máy. Tổng 240 bài Vitest, gồm 189 bài ứng dụng, 49 bài PostgreSQL, hai bài theo luồng tại quầy. Kiểm trình duyệt và Electron bên dưới tính riêng.

## Đối chiếu yêu cầu và kết quả

| Đầu việc | Lệnh và bằng chứng | Kết quả |
|---|---|---|
| 7.1 · FND-11-S1, S6, S7 | `npm run lint` qua `npm run check`, [kiểm phụ thuộc](../../../scripts/architecture.mjs), [fixture đúng và sai](../../../tests/unit/architecture.test.mjs) | Quét 71 tệp TS. Có 13 tệp domain, 29 application, 14 infrastructure, 6 presentation, 6 bootstrap. Ba tệp hỗ trợ là cấu hình, log và điểm vào. Chặn cây cũ, nhóm lạ, sai tầng, sai chủ, truy cập cổng riêng, kiểu, alias, re-export và import động sai. |
| 7.2 · FND-06, FND-11-S2..S5 | `npm run check` gồm lint, `npm test`, `npm run build`, `npm run test:pg`. [Điểm ráp chung](../../../src/backend/bootstrap/container.ts), [giao dịch](../../../tests/integration/postgres.test.ts) | 189/189 bài trong 20 tệp unit, HTTP, React. TypeScript qua cả ba cấu hình. Build mới có đúng 71 tệp JS backend ứng với nguồn, không còn tham chiếu cây cũ. PostgreSQL đạt 49/49 bài trong 7 tệp, gồm commit, rollback, cách ly, quyền và chống lặp. |
| 7.3 · FND-10, FND-11-S8 | `docker compose --profile dev config --quiet`, `npm run db:up`, so SHA-256 và [kiểm nâng cấp](../../../tests/integration/upgrade-040.test.ts) | Sáu SQL khớp Git. Mount chỉ đọc của 001 khớp tệp trong container. Hai extension hiện diện. Từ 031 lên 040 giữ nguyên ba bản ghi giữ chỗ khám, đủ 26 bảng. Trong 50 lần ghi tranh cùng tài nguyên, một lần thành công và 49 lần bị loại với mã 23P01. Dừng bằng `npm run db:stop`, giữ volume dev. |
| 7.4 · FND-07, FND-13, OC-02/03 | `npm run test:intake`, `npm run test:resources` | Đạt 2/2 luồng HTTPS trên Chrome với PostgreSQL thử, gồm tiếp nhận, khám, chỉ định, lịch sử, nguồn lực và phân quyền. Kiểm cả 1024 × 768 và 1440 × 900. |
| 7.4 · Khởi động | `npm run test:browser`, `npm run test:desktop` | Đạt kiểm bundle, kết nối từ Vite và bản build, bốn trạng thái, thử lại bằng bàn phím, tài nguyên cục bộ. Electron kiểm HTTPS, phiên mở, cách ly renderer, từ chối chứng thư sai, chặn lần mở thứ hai, phát hiện tiến trình con lỗi và giải phóng cổng. Hai lỗi tải bị từ chối là kết quả mong đợi trong [bài thử](../../../tests/desktop/smoke.mjs). |
| 7.4 · Quy trình | `node scripts/check-process.mjs --report Docs/process/evidence/backend-layer-first-checks-2026-12-18.json` | Kiểm schema intent-driven, strict validate năm spec nền và sáu gói, doctor, liên kết và quy tắc dự án. Xem JSON để đối chiếu. |

## Tự review ARC-05

1. **Tính đầy đủ.** Dùng TypeScript AST so các khai báo cấp tệp ngoài bootstrap với Git. Bỏ import, export và chuẩn hóa tên kiểu scope. 67 class giữ nguyên nội dung. Số khai báo từ 450 còn 448 do thay ba interface trùng bằng [RepositoryScope<T>](../../../src/backend/application/ports/repository-scope.ts). Cổng của từng nhóm vẫn tách biệt. Giữ lớp nghiệp vụ của hồ sơ, khám và liệu trình trong cùng chủ sở hữu. Đã bỏ các tệp giữ chỗ.
2. **Tính đúng.** Khi tách bootstrap, TypeScript phát hiện thiếu `datasetId` trong kiểu phụ thuộc xác thực. Bổ sung khóa bắt buộc, kiểm lại đăng nhập, phiên, quyền và giao dịch. [Xác thực](../../../src/backend/bootstrap/identity.ts) không còn tạo kho và Use Case lâm sàng. [Tiếp nhận](../../../src/backend/bootstrap/clinical.ts) nhận đúng cổng cùng giao dịch. Chỉ cấp một PgCatalogScope cho lắp ghép danh mục và đọc trạng thái bộ dữ liệu.
3. **Tính nhất quán.** Thử import pg trong router và Express trong kho từng lọt qua bộ kiểm mới. Sau sửa, các fixture đều báo đúng đường dẫn và dòng, kể cả alias trỏ tới kiểu pg thật. Bổ sung trường hợp hợp lệ để tránh chặn nhầm. Đã sửa trạng thái planning cũ trong sáu gói và tách ví dụ khỏi yêu cầu FND-11 dài quá giới hạn của OpenSpec.

### SHA-256 của migration

Đối chiếu từng tệp trong [thư mục hiện tại](../../../src/backend/infrastructure/database/migrations/) với nội dung `git show 62152a0:<đường dẫn gốc>` theo tên từ `git ls-tree -r --name-only 62152a0 -- src/backend`. Không chuẩn hóa xuống dòng. Dùng thêm `docker compose --profile dev exec -T postgres sha256sum /docker-entrypoint-initdb.d/001_extensions.sql` để kiểm mount.

| Tệp | SHA-256 giống bản gốc |
|---|---|
| 001_extensions.sql | `1a5271e26242fb4c35e1e720c6d7dd98ccec0ade633e289424e31eb2655473e2` |
| 010_resources_catalog.sql | `28de7140f5637d53ebb59cc4172223c0e1c3ae11944c115ad4a4d2bb2f3ff5dd` |
| 020_identity_audit.sql | `0539f020d213b776d8f75ee1ee9df026e758f2502c33a6589e3d25826d65aae6` |
| 030_intake_diagnoses.sql | `6cb7801f31ca6359023902caa3a2b1df6f8366f13a5ac2d7589afef950332a52` |
| 031_exam_reservations.sql | `87976e3a21521ef6515c13c49de6fdae90bf0123e5cae5934f9e87c336d837ea` |
| 040_treatment_execution.sql | `7396c51fcbf3576a672957f7cbf17d3a778b131f42dc703c88074170756bb7c8` |

## Giới hạn và xử lý khi cần quay lại

Không còn lỗi chặn trong phạm vi kiểm trên. Vite vẫn cảnh báo về chỉ thị `use client` trong React Router. Kiểm build và trình duyệt đều đạt. Dùng volume hiện có và schema thử tách biệt. Bản cài Windows mới, phục hồi, vận hành thật, UAT, hiệu năng máy đích và điều phối tự động là **Not Run**. Nếu phải quay lại, dùng đồng bộ nguồn, đường dẫn Compose và bộ kiểm của revision gốc rồi build sạch. Không cần đảo migration vì nội dung SQL không đổi.
