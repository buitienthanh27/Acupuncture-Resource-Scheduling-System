# Thiết kế Nguồn lực, Đi làm/Nghỉ, CRUD thủ thuật và mã bệnh (OC-02)

Revision 01/12/2026, Proposed để review. Phạm vi nghiệp vụ đã có nguồn ở records; các chi tiết kỹ thuật mới/ADR Proposed không tự Accepted hoặc G3/G4 Approved.

## Context

Owner resources-catalog, yêu cầu CAT-01..07. Xem [proposal](proposal.md), [baseline](../../../Docs/requirements/mvp-scope-baseline-v1.md) và [verification](../../../Docs/requirements/verification-contracts.md). Tham chiếu E:/travel-agent ở inward dependencies/Use Case/mapper/ports; không copy mock auth làm production security.

## Goals / Non-Goals

- CRUD/retire giường, máy, nhân viên, chứng chỉ, thủ thuật/version, gói và mã bệnh; không xóa history đã dùng.
- Đi làm/Nghỉ/Tạm nghỉ + pending handoff; employment/duty/availability là điều kiện trước continuity.
- Exclusion cả machine và bed assignments, policy active duy nhất, cleanup>=2, cấu hình guard21/7/42.
- Public resource/duty/diagnosis/metrics ports, clinical approval riêng; user roles không thay clinical qualification.

Không triển khai code/database hoặc giả runtime evidence trong lần sửa planning; giữ một backend, React SPA và PostgreSQL18, không microservices/broker.

## Decisions

### Ownership và layer

| Thành phần | Layer | Trách nhiệm |
| --- | --- | --- |
| Bed/Machine/Employee/Qualification/ProcedureVersion/DiagnosisCode/Policy | domain | Lifecycle, immutable IDs/version và clinical approval |
| ManageBed, ManageMachine, PublishProcedureVersion, ManageDiagnosisCode, RequestEmployeeDutyChange | application | Mỗi action một Use Case/DTO; duty coordinator dùng clinical responsibilities port |
| ResourceCommitPort, EmployeeDutyPort, DiagnosisCatalogPort | contracts/application ports | Snapshot/tx DTO thuần TS, không mở repository cho module khác |
| PgCatalogScope/repositories | infrastructure | 12 bảng catalog, employee locks, assignment exclusion |
| resourcesRouter/catalogRouter/policyRouter | presentation | Duty PATCH, CRUD draft/approve/retire, permission matrix |
| Catalog/duty adapters + Use Cases | bootstrap/container.ts | Cùng opaque tx, không tự khởi transaction lồng |
| EmployeeDutyStrip/Table, Procedure/Diagnosis editors | frontend | Duty pending/reason, publish đúng quyền |

### Giao dịch, API và UI

010 tạo12 bảng theo DB manifest; 020 thêm users/FKs approvals. Handoff ghi clinical qua port cùng tx. GET/POST/PATCH catalog và soft-retire, /resources/employees/:id/duty.

C4 nhẹ và dynamic flows dùng chung [HLD](../../../Docs/architecture/01-system-hld.md#2-c4-nhẹ-và-các-luồng); [Backend](../../../Docs/architecture/03-backend-lld.md) định nghĩa tx/lock order/permissions/HTTP/SSE; [Frontend](../../../Docs/architecture/04-frontend-lld.md) mô tả UI theo cùng permission. Không vẽ module thành deployable service hoặc lộ PG/HTTP vào core.

Không thêm ADR routine catalog; dùng foundation-0004 và dispatch-0003/0004 Proposed cho tx/capacity/occupancy.

## Risks / Trade-offs

Nghỉ khi còn monitor phải pending và chặn mới ngay; không giả handoff. Đổi tên/version không reset usage hoặc đổi diagnosis snapshots. Không triển khai clinical diagnosis rotation.

## Migration Plan

Foundation OC-01; 010_resources_catalog tạo12 bảng trước IAM020. Duty UI/API có auth cần lát cắt SEC của OC-06; handoff phối hợp clinical public ports khi OC-05 có mặt.

DB manifest là thứ tự thực thi, không chạy các SQL snippet nhóm theo owner từ đầu đến cuối. Kiểm PG18 thật theo AC, giữ baseline data/history khi upgrade. Chưa có Production để thực hiện migration/rollback; release recovery phải kiểm tra riêng theo rủi ro.

## Open Questions

Các chi tiết sửa ngày 01/12/2026 đang chờ chủ dự án review; không hỏi lại stack, duty switch, availability-first hoặc quy tắc21/7 đã được người dùng chỉ dẫn. Clinical-review42 là phương án có kiểm soát, không tự diễn giải thành quy định bảo hiểm hoặc tự đảo code. Exact dependencies/tool patches và measurements ghi Not Run tới apply. [Tasks](tasks.md) thể hiện công việc còn lại, không tự đánh dấu hoàn thành từ việc sửa docs.
