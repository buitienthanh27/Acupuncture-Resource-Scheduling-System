# Thiết kế Dispatch nguyên tử, availability trước continuity và simulation (OC-04)

Revision 01/12/2026, Proposed để review. Phạm vi nghiệp vụ đã có nguồn ở records; các chi tiết kỹ thuật mới/ADR Proposed không tự Accepted hoặc G3/G4 Approved.

## Context

Owner clinical-operations, yêu cầu DSP-01..10, SIM-01..05. Xem [proposal](proposal.md), [baseline](../../../Docs/requirements/mvp-scope-baseline-v1.md) và [verification](../../../Docs/requirements/verification-contracts.md). Tham chiếu E:/travel-agent ở inward dependencies/Use Case/mapper/ports; không copy mock auth làm production security.

## Goals / Non-Goals

- Lọc ACTIVE/ON_DUTY/không pending, qualification, trống direct windows/buffers/closeout và monitor trước continuity.
- Locked revalidation, patient/employee guards, GiST PLANNED/ACTUAL; chỉ commit READY bed, replan phần chưa bắt đầu khi overrun.
- Explicit horizon120m, cohort/unserved waiting cost, deterministic candidate budget/canonical tie-break.
- Worker adapter chạy CPU, watchdog/cancel và best-found timeout; không tuyên bố optimum hoặc không block từ budget đơn thuần.

Không triển khai code/database hoặc giả runtime evidence trong lần sửa planning; giữ một backend, React SPA và PostgreSQL18, không microservices/broker.

## Decisions

### Ownership và layer

| Thành phần | Layer | Trách nhiệm |
| --- | --- | --- |
| Dispatcher, ScheduleValidator, Resource/Monitor/Method rules | domain | Pure deterministic candidate generator và validator độc lập |
| Evaluate/CommitDispatch, ReplanUnstarted, RunSimulation | application | Snapshot/public ports, availability-first, whole-tx commit |
| ResourceCommit/ClinicalScope/Audit/Revision/Worker ports | application/contracts | Không lộ PG/Worker types lên core |
| PgUoW adapters/reservations, worker_threads adapter | infrastructure | 040, actual/planned exclusion và capacity locks |
| dispatch/simulation routers | presentation | HTTP contracts, idempotency/version/reason |
| Dispatcher/validator/worker/ports/Use Cases | bootstrap/container.ts | Explicit constructors, per-run transaction |
| Recommendation/ManualDispatch/Simulation | frontend | Freshness/reason, người cũ chỉ trong nhóm rảnh |

### Giao dịch, API và UI

HLD/Backend2..4/DB4 là nguồn contract. Phân biệt config_version và board_revision. PG18 contention same employee/different beds là bắt buộc, không PostgreSQL giả. Manifest simulation không ghi allocation thật.

C4 nhẹ và dynamic flows dùng chung [HLD](../../../Docs/architecture/01-system-hld.md#2-c4-nhẹ-và-các-luồng); [Backend](../../../Docs/architecture/03-backend-lld.md) định nghĩa tx/lock order/permissions/HTTP/SSE; [Frontend](../../../Docs/architecture/04-frontend-lld.md) mô tả UI theo cùng permission. Không vẽ module thành deployable service hoặc lộ PG/HTTP vào core.

ADR-0001/0002 Accepted giữ history; ADR-0003 employee/patient locking và ADR-0004 planned/actual Proposed để review.

## Risks / Trade-offs

Actual holds mở có thể làm forecast đổi: start phải revalidate và refetch. Wall timeout không hoàn toàn deterministic; ghi exploredCount. Resource locks phải cùng thứ tự tránh deadlock, retries bounded.

## Migration Plan

OC-01..03 và SEC slice; 040 tạo session/step rồi ALTER031 giữ exam reservations. Rules đã chốt dùng lại, không hỏi lại D-BUF/AUTO/MON/END/OBJ/DATA.

DB manifest là thứ tự thực thi, không chạy các SQL snippet nhóm theo owner từ đầu đến cuối. Kiểm PG18 thật theo AC, giữ baseline data/history khi upgrade. Chưa có Production để thực hiện migration/rollback; release recovery phải kiểm tra riêng theo rủi ro.

## Open Questions

Các chi tiết sửa ngày 01/12/2026 đang chờ chủ dự án review; không hỏi lại stack, duty switch, availability-first hoặc quy tắc21/7 đã được người dùng chỉ dẫn. Clinical-review42 là phương án có kiểm soát, không tự diễn giải thành quy định bảo hiểm hoặc tự đảo code. Exact dependencies/tool patches và measurements ghi Not Run tới apply. [Tasks](tasks.md) thể hiện công việc còn lại, không tự đánh dấu hoàn thành từ việc sửa docs.
