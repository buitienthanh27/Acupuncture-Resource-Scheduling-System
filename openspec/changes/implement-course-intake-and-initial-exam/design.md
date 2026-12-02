# Thiết kế Intake, course, diagnosis và guard21/7 ngày (OC-03)

Revision 01/12/2026, Proposed để review. Phạm vi nghiệp vụ đã có nguồn ở records; các chi tiết kỹ thuật mới/ADR Proposed không tự Accepted hoặc G3/G4 Approved.

## Context

Owner clinical-operations, yêu cầu INT-01..06. Xem [proposal](proposal.md), [baseline](../../../Docs/requirements/mvp-scope-baseline-v1.md) và [verification](../../../Docs/requirements/verification-contracts.md). Tham chiếu E:/travel-agent ở inward dependencies/Use Case/mapper/ports; không copy mock auth làm production security.

## Goals / Non-Goals

- Patient identity, course pending total_sessions NULL; ACTIVE có số buổi/gói hợp lệ.
- Exam actual holds và queue OPEN/PAUSED; early reservation migration031 trước dispatch.
- Patient diagnosis có clinical confirmation/snapshot; 42 phiên cùng code yêu cầu review, không tự đổi code để né bảo hiểm.
- MethodGuard21 và >=7 ngày sau alternate thực hiện thật, patient lock và distinct execution identity; đổi employee/course/version không reset.
- Course count exactly-once theo counted_in_course qua cleanup, giữ outcome bảo lưu.

Không triển khai code/database hoặc giả runtime evidence trong lần sửa planning; giữ một backend, React SPA và PostgreSQL18, không microservices/broker.

## Decisions

### Ownership và layer

| Thành phần | Layer | Trách nhiệm |
| --- | --- | --- |
| Patient/Course/Visit/InitialExam/Order/PatientDiagnosis/MethodUsageGuard | domain | Pending/active, identity, guards và history truth |
| CheckInPatientVisit, Start/CompleteInitialExam, ConfirmPatientDiagnosis, GetMethodEligibility, ImportCsv | application | Từng Use Case + tests, khóa patient và public resource/clinical approval ports |
| ClinicalScope, diagnosis/catalog, revision/audit ports | application/contracts | Cùng tx, không join SQL xuyên owner |
| PgPatient/Course/Exam/Diagnosis/UsageHistory readers | infrastructure | 030 sáu bảng +031 exam-only reservations, upgrade giữ data |
| intake/initialExam/patientDiagnosis routers | presentation | Permission, source/reason, expected versions, guard reasons |
| Clinical Use Cases | bootstrap/container.ts | Resource/Audit ports trong cùng PoolClient |
| Intake/DiagnosisHistory/MethodEligibility | frontend | Count/blockedUntil/reason và vai trò xác nhận |

### Giao dịch, API và UI

030 tạo6 bảng clinical,031 tạo1 exam-only resource_reservations; final040 thêm session links. Backfill/historical execution facts qua clinical owner. Backend mục8 và verification FIX-METHOD-01 là nguồn semantics21/7/42.

C4 nhẹ và dynamic flows dùng chung [HLD](../../../Docs/architecture/01-system-hld.md#2-c4-nhẹ-và-các-luồng); [Backend](../../../Docs/architecture/03-backend-lld.md) định nghĩa tx/lock order/permissions/HTTP/SSE; [Frontend](../../../Docs/architecture/04-frontend-lld.md) mô tả UI theo cùng permission. Không vẽ module thành deployable service hoặc lộ PG/HTTP vào core.

Không phát sinh ADR cho business rules; dùng tx/occupancy ADR Proposed từ foundation/dispatch, không tự Accepted.

## Risks / Trade-offs

Đếm row nhân viên/phase sai sẽ khóa sớm; COUNT DISTINCT execution ID. Backfill muộn phải giữ sự thật, đánh dấu review/recompute chứ không xóa lịch sử vi phạm. Ngưỡng dự án không tự là quy định bảo hiểm.

## Migration Plan

OC-01 + catalog010 + SEC/IAM020; clinical030 rồi exam-reservations031. Không đợi session tables OC-04 hoặc tạo schema giả cho exam tests.

DB manifest là thứ tự thực thi, không chạy các SQL snippet nhóm theo owner từ đầu đến cuối. Kiểm PG18 thật theo AC, giữ baseline data/history khi upgrade. Chưa có Production để thực hiện migration/rollback; release recovery phải kiểm tra riêng theo rủi ro.

## Open Questions

Các chi tiết sửa ngày 01/12/2026 đang chờ chủ dự án review; không hỏi lại stack, duty switch, availability-first hoặc quy tắc21/7 đã được người dùng chỉ dẫn. Clinical-review42 là phương án có kiểm soát, không tự diễn giải thành quy định bảo hiểm hoặc tự đảo code. Exact dependencies/tool patches và measurements ghi Not Run tới apply. [Tasks](tasks.md) thể hiện công việc còn lại, không tự đánh dấu hoàn thành từ việc sửa docs.
