# Thiết kế Auth, truthful reporting, Excel ngày và PITR (OC-06)

Revision 01/12/2026, Proposed để review. Phạm vi nghiệp vụ đã có nguồn ở records; các chi tiết kỹ thuật mới/ADR Proposed không tự Accepted hoặc G3/G4 Approved.

## Context

Owner identity-audit-reporting, yêu cầu SEC-01..04, RPT-01..02, OPS-01..02. Xem [proposal](proposal.md), [baseline](../../../Docs/requirements/mvp-scope-baseline-v1.md) và [verification](../../../Docs/requirements/verification-contracts.md). Tham chiếu E:/travel-agent ở inward dependencies/Use Case/mapper/ports; không copy mock auth làm production security.

## Goals / Non-Goals

- Auth/RBAC/audit migration020 là lát cắt sớm sau catalog010, không chờ xong toàn bộ OC-05.
- Permission matrix và stream revocation đang mở, clinical approve không suy từ Admin/Owner; immutable runtime audit grants.
- BKPI-01..11 có formula/source/denominator/history, tách actual/backfill/simulation.
- Daily .xlsx grain execution+actual employee, tối thiểu names theo export permission riêng, no formula text injection.
- Physical base+continuous off-host WAL/PITR cho RPO15m; logical pg_dump riêng; clinical backfill thuộc clinical-operations.

Không triển khai code/database hoặc giả runtime evidence trong lần sửa planning; giữ một backend, React SPA và PostgreSQL18, không microservices/broker.

## Decisions

### Ownership và layer

| Thành phần | Layer | Trách nhiệm |
| --- | --- | --- |
| User/Session/RolePermissions/AuditEntry/KpiCalculator | domain | Auth/RBAC/timeouts/formulas, không clinical write |
| Login/Logout/ValidateSession/ManageUser/GetKpis/ExportDailyExcel | application | Public metrics/execution/resource readers và XlsxWriterPort |
| Audit/Session/Idempotency/Read contract ports | contracts/application | Opaque tx, fields allowlist và explicit export scope |
| Argon2/PgIdentityScope/KPI read adapters/XLSX writer | infrastructure | 020 năm bảng, audit grants/trigger, file types/string cells |
| auth/users/reports/audit routers + auth/RBAC/SSE guards | presentation | Cookie/CSRF/Origin, current roles, revoke streams |
| Auth/report/registry ports và Use Cases | bootstrap/container.ts | Explicit wiring, runtime/migration DB roles tách biệt |
| Login/Users/KPI/DailyExcel/Audit và ops scripts | frontend/infrastructure ops | Public filters, truthful export, encrypted backups và isolated recovery |

### Giao dịch, API và UI

IAM sở hữu5 bảng, report không SQL join internals các module khác. Backfill API đi tới clinical Use Case. Một Compose profiles dev/prod/restore-drill; physical base+WAL mới làm PITR, dump không thay base.

C4 nhẹ và dynamic flows dùng chung [HLD](../../../Docs/architecture/01-system-hld.md#2-c4-nhẹ-và-các-luồng); [Backend](../../../Docs/architecture/03-backend-lld.md) định nghĩa tx/lock order/permissions/HTTP/SSE; [Frontend](../../../Docs/architecture/04-frontend-lld.md) mô tả UI theo cùng permission. Không vẽ module thành deployable service hoặc lộ PG/HTTP vào core.

ADR-0001 physical base + off-host continuous WAL Proposed; dùng formula/profile từ verification contracts.

## Risks / Trade-offs

Workbook chứa names là dữ liệu vận hành được cấp scope riêng: no-store/allowlist/audit/revoke trước send. Thiếu WAL/key hoặc archive lag là Failed. RPO/RTO là target Proposed, chỉ xác nhận sau drill có số đo.

## Migration Plan

OC-01 + catalog010 trước identity020. Report/Excel/ops slice sau clinical030/031/040 và execution facts OC-05; không đánh cả change Done khi auth slice hoàn thành.

DB manifest là thứ tự thực thi, không chạy các SQL snippet nhóm theo owner từ đầu đến cuối. Kiểm PG18 thật theo AC, giữ baseline data/history khi upgrade. Chưa có Production để thực hiện migration/rollback; release recovery phải kiểm tra riêng theo rủi ro.

## Open Questions

Các chi tiết sửa ngày 01/12/2026 đang chờ chủ dự án review; không hỏi lại stack, duty switch, availability-first hoặc quy tắc21/7 đã được người dùng chỉ dẫn. Clinical-review42 là phương án có kiểm soát, không tự diễn giải thành quy định bảo hiểm hoặc tự đảo code. Exact dependencies/tool patches và measurements ghi Not Run tới apply. [Tasks](tasks.md) thể hiện công việc còn lại, không tự đánh dấu hoàn thành từ việc sửa docs.
