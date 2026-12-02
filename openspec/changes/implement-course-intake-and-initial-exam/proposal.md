# Intake, course, diagnosis và guard21/7 ngày (OC-03)

Bản sửa planning 01/12/2026 theo review RV-01..13 và yêu cầu bổ sung; chờ chủ dự án review. Chưa triển khai; xem [specs](specs/), [design](design.md), [ADR index](adr-index.md) và [tasks](tasks.md).

Checkpoint 02/12/2026: phạm vi yêu cầu được chốt cho mốc tài liệu; kiến trúc/ADR kỹ thuật và apply bước 3–4 chờ chủ dự án review theo nền E:/travel-agent và stack ClinicFlow. Xem [DOC-CHECKPOINT-20261202](../../../Docs/process/records.md#doc-checkpoint-20261202).

## Why

Intake, course, diagnosis và guard21/7 ngày (OC-03) cần nhất quán với [baseline hiện hành](../../../Docs/requirements/mvp-scope-baseline-v1.md), [verification contracts](../../../Docs/requirements/verification-contracts.md) và [records](../../../Docs/process/records.md). Tài liệu đầy đủ không tự chứng minh Ready/Done/runtime.

## What Changes

- Patient identity, course pending total_sessions NULL; ACTIVE có số buổi/gói hợp lệ.
- Exam actual holds và queue OPEN/PAUSED; early reservation migration031 trước dispatch.
- Patient diagnosis có clinical confirmation/snapshot; 42 phiên cùng code yêu cầu review, không tự đổi code để né bảo hiểm.
- MethodGuard21 và >=7 ngày sau alternate thực hiện thật, patient lock và distinct execution identity; đổi employee/course/version không reset.
- Course count exactly-once theo counted_in_course qua cleanup, giữ outcome bảo lưu.

## Capabilities

### New Capabilities

- course-intake-and-initial-exam: patient/course/intake/exam, diagnosis history và method eligibility.

### Modified Capabilities

Không sửa các capability quy trình đã synced. Bản sửa này chỉnh planning của change chưa apply, không đồng nghĩa sửa code đang chạy.

## Impact

Owner: clinical-operations; giữ 3 module/5 tầng, 26 bảng vật lý cuối cùng. OC-01 + catalog010 + SEC/IAM020; clinical030 rồi exam-reservations031. Không đợi session tables OC-04 hoặc tạo schema giả cho exam tests.

[HLD](../../../Docs/architecture/01-system-hld.md), [DB manifest](../../../Docs/architecture/02-database-lld.md#4-manifest-migration-va-thu-tu-phu-thuoc), [Backend](../../../Docs/architecture/03-backend-lld.md), [Frontend](../../../Docs/architecture/04-frontend-lld.md) là nguồn chi tiết; không mở microservices hoặc deployment. User cho sửa tài liệu và review lại; không commit/push/apply/archive.
