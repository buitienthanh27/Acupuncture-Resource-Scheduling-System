# Auth, truthful reporting, Excel ngày và PITR (OC-06)

Bản sửa planning 01/12/2026 theo review RV-01..13 và yêu cầu bổ sung; chờ chủ dự án review. Chưa triển khai; xem [specs](specs/), [design](design.md), [ADR index](adr-index.md) và [tasks](tasks.md).

Checkpoint 02/12/2026: phạm vi yêu cầu được chốt cho mốc tài liệu; kiến trúc/ADR kỹ thuật và apply bước 3–4 chờ chủ dự án review theo nền E:/travel-agent và stack ClinicFlow. Xem [DOC-CHECKPOINT-20261202](../../../Docs/process/records.md#doc-checkpoint-20261202).

## Why

Auth, truthful reporting, Excel ngày và PITR (OC-06) cần nhất quán với [baseline hiện hành](../../../Docs/requirements/mvp-scope-baseline-v1.md), [verification contracts](../../../Docs/requirements/verification-contracts.md) và [records](../../../Docs/process/records.md). Tài liệu đầy đủ không tự chứng minh Ready/Done/runtime.

## What Changes

- Auth/RBAC/audit migration020 là lát cắt sớm sau catalog010, không chờ xong toàn bộ OC-05.
- Permission matrix và stream revocation đang mở, clinical approve không suy từ Admin/Owner; immutable runtime audit grants.
- BKPI-01..11 có formula/source/denominator/history, tách actual/backfill/simulation.
- Daily .xlsx grain execution+actual employee, tối thiểu names theo export permission riêng, no formula text injection.
- Physical base+continuous off-host WAL/PITR cho RPO15m; logical pg_dump riêng; clinical backfill thuộc clinical-operations.

## Capabilities

### New Capabilities

- security-rbac-reporting-and-ops: server session/RBAC/audit, scoped reports/XLSX, packaging/backup/PITR.

### Modified Capabilities

Không sửa các capability quy trình đã synced. Bản sửa này chỉnh planning của change chưa apply, không đồng nghĩa sửa code đang chạy.

## Impact

Owner: identity-audit-reporting; giữ 3 module/5 tầng, 26 bảng vật lý cuối cùng. OC-01 + catalog010 trước identity020. Report/Excel/ops slice sau clinical030/031/040 và execution facts OC-05; không đánh cả change Done khi auth slice hoàn thành.

[HLD](../../../Docs/architecture/01-system-hld.md), [DB manifest](../../../Docs/architecture/02-database-lld.md#4-manifest-migration-va-thu-tu-phu-thuoc), [Backend](../../../Docs/architecture/03-backend-lld.md), [Frontend](../../../Docs/architecture/04-frontend-lld.md) là nguồn chi tiết; không mở microservices hoặc deployment. User cho sửa tài liệu và review lại; không commit/push/apply/archive.
