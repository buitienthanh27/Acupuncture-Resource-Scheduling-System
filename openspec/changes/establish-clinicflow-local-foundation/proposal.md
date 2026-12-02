# Foundation Express/React/PostgreSQL18 (OC-01)

Bản sửa planning 01/12/2026 theo review RV-01..13 và yêu cầu bổ sung; chờ chủ dự án review. Chưa triển khai; xem [specs](specs/), [design](design.md), [ADR index](adr-index.md) và [tasks](tasks.md).

Checkpoint 02/12/2026: phạm vi yêu cầu được chốt cho mốc tài liệu; kiến trúc/ADR kỹ thuật và apply bước 3–4 chờ chủ dự án review theo nền E:/travel-agent và stack ClinicFlow. Xem [DOC-CHECKPOINT-20261202](../../../Docs/process/records.md#doc-checkpoint-20261202).

## Why

Foundation Express/React/PostgreSQL18 (OC-01) cần nhất quán với [baseline hiện hành](../../../Docs/requirements/mvp-scope-baseline-v1.md), [verification contracts](../../../Docs/requirements/verification-contracts.md) và [records](../../../Docs/process/records.md). Tài liệu đầy đủ không tự chứng minh Ready/Done/runtime.

## What Changes

- Pin toolchain/lockfile, config Zod, Pino redaction, Express5 host và React19/Vite8 shell.
- Có cả liveness và readiness SELECT1 timeout, OpenAPI development-only.
- Compose PG18/extensions và integration probe thật, không test-only probe trong production host.
- Scaffold ba module/public contracts, opaque TransactionContext và kiểm imports shared/modules/aliases/reexports; chưa tạo tables nghiệp vụ.

## Capabilities

### New Capabilities

- local-runtime-foundation: runtime, health/readiness, Compose local, boundary và transaction contracts.

### Modified Capabilities

Không sửa các capability quy trình đã synced. Bản sửa này chỉnh planning của change chưa apply, không đồng nghĩa sửa code đang chạy.

## Impact

Owner: shared/bootstrap; giữ 3 module/5 tầng, 26 bảng vật lý cuối cùng. Không phụ thuộc change nghiệp vụ; trước apply cần planning checkpoint đúng revision trên main và môi trường local. Không tự commit/cài toàn máy.

[HLD](../../../Docs/architecture/01-system-hld.md), [DB manifest](../../../Docs/architecture/02-database-lld.md#4-manifest-migration-va-thu-tu-phu-thuoc), [Backend](../../../Docs/architecture/03-backend-lld.md), [Frontend](../../../Docs/architecture/04-frontend-lld.md) là nguồn chi tiết; không mở microservices hoặc deployment. User cho sửa tài liệu và review lại; không commit/push/apply/archive.
