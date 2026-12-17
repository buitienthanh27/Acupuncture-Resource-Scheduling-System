# Foundation Express/React/PostgreSQL18 (OC-01)

Bản sửa planning 01/12/2026 theo review RV-01..13 và yêu cầu bổ sung; chờ chủ dự án review. Chưa triển khai; xem [specs](specs/), [design](design.md), [ADR index](adr-index.md) và [tasks](tasks.md).

Checkpoint 02/12/2026: phạm vi yêu cầu được chốt cho mốc tài liệu; kiến trúc/ADR kỹ thuật và apply bước 3–4 chờ chủ dự án review theo nền E:/travel-agent và stack ClinicFlow. Xem [DOC-CHECKPOINT-20261202](../../../Docs/process/records.md#doc-checkpoint-20261202).

## Why

Foundation Express/React/PostgreSQL18 (OC-01) cần nhất quán với [baseline hiện hành](../../../Docs/requirements/mvp-scope-baseline-v1.md), [verification contracts](../../../Docs/requirements/verification-contracts.md) và [records](../../../Docs/process/records.md). Tài liệu đầy đủ không tự chứng minh Ready/Done/runtime.

## What Changes

- [Review 17/12/2026](../../../Docs/process/records.md#arch-review-q103-q108-20261217). Kiểm thứ tự khởi động và bàn giao trạng thái dừng bất thường trước khi OC-04 được phép tự gán. OC-01 chỉ cung cấp hợp đồng và kiểm thử tích hợp tối thiểu. Cài đặt tại máy thuộc OC-06.

- 73A. Giữ pg, Repository Pattern, PgUnitOfWork và migration SQL. Kiểm câu lệnh tham số hóa và ánh xạ kết quả trong Infrastructure.

- Pin Electron, toolchain và lockfile, config Zod, Pino redaction, Express5 host và React19/Vite8 shell.
- Có cả liveness và readiness SELECT1 timeout, OpenAPI development-only.
- Compose phát triển PG18/extensions và integration probe thật, không test-only probe trong production host.
- Giữ khung ba module và kiểm cả alias, type và re-export. Triển khai PgUnitOfWork thật với pg, SQL tham số hóa và opaque TransactionContext. Chỉ định nghĩa cổng ReadSnapshotRunner cho OC-04. Không tạo bảng nghiệp vụ.
- [60A–65A](../../../Docs/process/records.md#arch-review-q60-q66-20261216) bổ sung hợp đồng startup riêng, thời gian thử lại và kiểm chứng kỹ thuật Electron trên Windows. OC-02 cấp dữ liệu định danh, OC-06 tích hợp bàn giao Owner, bộ cài và phục hồi.

## Capabilities

### New Capabilities

- local-runtime-foundation: runtime, health, startup, Compose cho phát triển, ranh giới module, giao dịch PostgreSQL và kiểm chứng Electron tối thiểu.

### Modified Capabilities

Không sửa các capability quy trình đã synced. Bản sửa này chỉnh planning của change chưa apply, không đồng nghĩa sửa code đang chạy.

## Impact

Owner: shared/bootstrap; giữ 3 module/5 tầng, 26 bảng vật lý cuối cùng. Không phụ thuộc change nghiệp vụ; trước apply cần planning checkpoint đúng revision trên main và môi trường local. Không tự commit/cài toàn máy.

[HLD](../../../Docs/architecture/01-system-hld.md), [DB manifest](../../../Docs/architecture/02-database-lld.md#4-manifest-migration-va-thu-tu-phu-thuoc), [Backend](../../../Docs/architecture/03-backend-lld.md), [Frontend](../../../Docs/architecture/04-frontend-lld.md) là nguồn chi tiết; không mở microservices hoặc deployment. User cho sửa tài liệu và review lại; không commit/push/apply/archive.

## Bổ sung phạm vi ngày03/12/2026

Câu13A/16A chấp thuận module-scoped transaction/public read ports. ReadSnapshotRunner dùng opaque context nhất quán, core thuần TS; health readiness sau OPS-05 gồm recovery gate, không chỉ SELECT1. Worker/clock/recovery adapters được wire tường minh ở Bootstrap. Nguồn: [quyết định12–27](../../../Docs/process/records.md#arch-review-q12-q27-20261203) và [SHIFT-CAPACITY-001](../../../Docs/requirements/shift-intake-and-capacity-forecast.md). Đồng bộ vào spec/design/tasks hiện hành; mọi task implementation vẫn unchecked, không tự mở quyền code/commit/push/deploy.
