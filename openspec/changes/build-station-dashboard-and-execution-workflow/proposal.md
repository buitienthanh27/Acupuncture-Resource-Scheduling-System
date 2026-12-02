# Dashboard, duty UX, actual execution và SSE (OC-05)

Bản sửa planning 01/12/2026 theo review RV-01..13 và yêu cầu bổ sung; chờ chủ dự án review. Chưa triển khai; xem [specs](specs/), [design](design.md), [ADR index](adr-index.md) và [tasks](tasks.md).

Checkpoint 02/12/2026: phạm vi yêu cầu được chốt cho mốc tài liệu; kiến trúc/ADR kỹ thuật và apply bước 3–4 chờ chủ dự án review theo nền E:/travel-agent và stack ClinicFlow. Xem [DOC-CHECKPOINT-20261202](../../../Docs/process/records.md#doc-checkpoint-20261202).

## Why

Dashboard, duty UX, actual execution và SSE (OC-05) cần nhất quán với [baseline hiện hành](../../../Docs/requirements/mvp-scope-baseline-v1.md), [verification contracts](../../../Docs/requirements/verification-contracts.md) và [records](../../../Docs/process/records.md). Tài liệu đầy đủ không tự chứng minh Ready/Done/runtime.

## What Changes

- Dashboard trung tâm 3 nhóm đầy đủ chức năng theo permission; EmployeeDutyStrip và recommendation availability-first.
- Step actual holds/performer khác actor, interrupted outcomes qua cleanup, course exactly-once.
- Swap/handoff/amend giữ actual segments; method21/7 và clinical authority không bị bypass.
- Invalidation SSE có durable revision, subscribe-buffer-snapshot, heartbeat/restart recovery và auth rescope.
- Practitioner own steps; cleanup/whole-session finish ở Leader/Admin, preview Admin read-only.

## Capabilities

### New Capabilities

- station-dashboard-and-execution: centralized operations, optional own Mobile, exceptions/cleanup và revision-resync.

### Modified Capabilities

Không sửa các capability quy trình đã synced. Bản sửa này chỉnh planning của change chưa apply, không đồng nghĩa sửa code đang chạy.

## Impact

Owner: clinical-operations; giữ 3 module/5 tầng, 26 bảng vật lý cuối cùng. OC-01..04 + SEC slice OC-06. Không có migration bảng mới; thêm flag/index phù hợp schema final theo manifest, không tạo duplicate ownership.

[HLD](../../../Docs/architecture/01-system-hld.md), [DB manifest](../../../Docs/architecture/02-database-lld.md#4-manifest-migration-va-thu-tu-phu-thuoc), [Backend](../../../Docs/architecture/03-backend-lld.md), [Frontend](../../../Docs/architecture/04-frontend-lld.md) là nguồn chi tiết; không mở microservices hoặc deployment. User cho sửa tài liệu và review lại; không commit/push/apply/archive.
