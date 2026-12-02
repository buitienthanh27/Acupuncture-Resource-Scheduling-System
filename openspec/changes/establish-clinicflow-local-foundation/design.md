# Thiết kế Foundation Express/React/PostgreSQL18 (OC-01)

Revision 01/12/2026, Proposed để review. Phạm vi nghiệp vụ đã có nguồn ở records; các chi tiết kỹ thuật mới/ADR Proposed không tự Accepted hoặc G3/G4 Approved.

## Context

Owner shared/bootstrap, yêu cầu FND-01..11. Xem [proposal](proposal.md), [baseline](../../../Docs/requirements/mvp-scope-baseline-v1.md) và [verification](../../../Docs/requirements/verification-contracts.md). Tham chiếu E:/travel-agent ở inward dependencies/Use Case/mapper/ports; không copy mock auth làm production security.

## Goals / Non-Goals

- Pin toolchain/lockfile, config Zod, Pino redaction, Express5 host và React19/Vite8 shell.
- Có cả liveness và readiness SELECT1 timeout, OpenAPI development-only.
- Compose PG18/extensions và integration probe thật, không test-only probe trong production host.
- Scaffold ba module/public contracts, opaque TransactionContext và kiểm imports shared/modules/aliases/reexports; chưa tạo tables nghiệp vụ.

Không triển khai code/database hoặc giả runtime evidence trong lần sửa planning; giữ một backend, React SPA và PostgreSQL18, không microservices/broker.

## Decisions

### Ownership và layer

| Thành phần | Layer | Trách nhiệm |
| --- | --- | --- |
| Settings/logging | config/common | Env validation và redaction |
| TimeRange, DomainError, TransactionContext, UnitOfWork | shared/domain | Thuần TS, không global repos |
| Pool/readiness/probe | shared/infrastructure + tests | PoolClient theo transaction; test probe riêng |
| healthRouter, error middleware, Zod | shared/presentation | /health/live, /health/ready, /openapi/v1.json |
| createAppContainer/app/startup | bootstrap | new Pool/adapters, routers, graceful shutdown |
| Health shell | frontend | Retry/timeout/cancel, chưa báo MVP ready |

### Giao dịch, API và UI

001_extensions, 0 bảng nghiệp vụ. /health/ready 200/503, SELECT1 timeout3s; loopback/CORS allowlist. Production Compose/PITR ở OC-06.

C4 nhẹ và dynamic flows dùng chung [HLD](../../../Docs/architecture/01-system-hld.md#2-c4-nhẹ-và-các-luồng); [Backend](../../../Docs/architecture/03-backend-lld.md) định nghĩa tx/lock order/permissions/HTTP/SSE; [Frontend](../../../Docs/architecture/04-frontend-lld.md) mô tả UI theo cùng permission. Không vẽ module thành deployable service hoặc lộ PG/HTTP vào core.

ADR-0001 Superseded, ADR-0002/0003 Accepted; ADR-0004 module-scoped transaction ports Proposed.

## Risks / Trade-offs

Boundary config có thể chỉ đẹp trên giấy: negative import fixtures phải thực sự fail; driver test-only không thay readiness adapter. Runtime/browser checks chưa chạy.

## Migration Plan

Không phụ thuộc change nghiệp vụ; trước apply cần planning checkpoint đúng revision trên main và môi trường local. Không tự commit/cài toàn máy.

DB manifest là thứ tự thực thi, không chạy các SQL snippet nhóm theo owner từ đầu đến cuối. Kiểm PG18 thật theo AC, giữ baseline data/history khi upgrade. Chưa có Production để thực hiện migration/rollback; release recovery phải kiểm tra riêng theo rủi ro.

## Open Questions

Các chi tiết sửa ngày 01/12/2026 đang chờ chủ dự án review; không hỏi lại stack, duty switch, availability-first hoặc quy tắc21/7 đã được người dùng chỉ dẫn. Clinical-review42 là phương án có kiểm soát, không tự diễn giải thành quy định bảo hiểm hoặc tự đảo code. Exact dependencies/tool patches và measurements ghi Not Run tới apply. [Tasks](tasks.md) thể hiện công việc còn lại, không tự đánh dấu hoàn thành từ việc sửa docs.
