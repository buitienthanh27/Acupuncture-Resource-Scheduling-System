# Dispatch nguyên tử, availability trước continuity và simulation (OC-04)

Bản sửa planning 01/12/2026 theo review RV-01..13 và yêu cầu bổ sung; chờ chủ dự án review. Chưa triển khai; xem [specs](specs/), [design](design.md), [ADR index](adr-index.md) và [tasks](tasks.md).

Checkpoint 02/12/2026: phạm vi yêu cầu được chốt cho mốc tài liệu; kiến trúc/ADR kỹ thuật và apply bước 3–4 chờ chủ dự án review theo nền E:/travel-agent và stack ClinicFlow. Xem [DOC-CHECKPOINT-20261202](../../../Docs/process/records.md#doc-checkpoint-20261202).

## Why

Dispatch nguyên tử, availability trước continuity và simulation (OC-04) cần nhất quán với [baseline hiện hành](../../../Docs/requirements/mvp-scope-baseline-v1.md), [verification contracts](../../../Docs/requirements/verification-contracts.md) và [records](../../../Docs/process/records.md). Tài liệu đầy đủ không tự chứng minh Ready/Done/runtime.

## What Changes

- Lọc ACTIVE/ON_DUTY/không pending, qualification, trống direct windows/buffers/closeout và monitor trước continuity.
- Locked revalidation, patient/employee guards, GiST PLANNED/ACTUAL; chỉ commit READY bed, replan phần chưa bắt đầu khi overrun.
- Explicit horizon120m, cohort/unserved waiting cost, deterministic candidate budget/canonical tie-break.
- Worker adapter chạy CPU, watchdog/cancel và best-found timeout; không tuyên bố optimum hoặc không block từ budget đơn thuần.

## Capabilities

### New Capabilities

- configurable-automatic-dispatch: evaluate/commit, resource eligibility, actual/planned và employee capacity.
- dispatch-simulation-evaluation: reproducible horizon/cohort/ranking/budget và capacity comparison.

### Modified Capabilities

Không sửa các capability quy trình đã synced. Bản sửa này chỉnh planning của change chưa apply, không đồng nghĩa sửa code đang chạy.

## Impact

Owner: clinical-operations; giữ 3 module/5 tầng, 26 bảng vật lý cuối cùng. OC-01..03 và SEC slice; 040 tạo session/step rồi ALTER031 giữ exam reservations. Rules đã chốt dùng lại, không hỏi lại D-BUF/AUTO/MON/END/OBJ/DATA.

[HLD](../../../Docs/architecture/01-system-hld.md), [DB manifest](../../../Docs/architecture/02-database-lld.md#4-manifest-migration-va-thu-tu-phu-thuoc), [Backend](../../../Docs/architecture/03-backend-lld.md), [Frontend](../../../Docs/architecture/04-frontend-lld.md) là nguồn chi tiết; không mở microservices hoặc deployment. User cho sửa tài liệu và review lại; không commit/push/apply/archive.
