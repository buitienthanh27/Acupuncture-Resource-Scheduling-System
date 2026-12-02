# Nguồn lực, Đi làm/Nghỉ, CRUD thủ thuật và mã bệnh (OC-02)

Bản sửa planning 01/12/2026 theo review RV-01..13 và yêu cầu bổ sung; chờ chủ dự án review. Chưa triển khai; xem [specs](specs/), [design](design.md), [ADR index](adr-index.md) và [tasks](tasks.md).

Checkpoint 02/12/2026: phạm vi yêu cầu được chốt cho mốc tài liệu; kiến trúc/ADR kỹ thuật và apply bước 3–4 chờ chủ dự án review theo nền E:/travel-agent và stack ClinicFlow. Xem [DOC-CHECKPOINT-20261202](../../../Docs/process/records.md#doc-checkpoint-20261202).

## Why

Nguồn lực, Đi làm/Nghỉ, CRUD thủ thuật và mã bệnh (OC-02) cần nhất quán với [baseline hiện hành](../../../Docs/requirements/mvp-scope-baseline-v1.md), [verification contracts](../../../Docs/requirements/verification-contracts.md) và [records](../../../Docs/process/records.md). Tài liệu đầy đủ không tự chứng minh Ready/Done/runtime.

## What Changes

- CRUD/retire giường, máy, nhân viên, chứng chỉ, thủ thuật/version, gói và mã bệnh; không xóa history đã dùng.
- Đi làm/Nghỉ/Tạm nghỉ + pending handoff; employment/duty/availability là điều kiện trước continuity.
- Exclusion cả machine và bed assignments, policy active duy nhất, cleanup>=2, cấu hình guard21/7/42.
- Public resource/duty/diagnosis/metrics ports, clinical approval riêng; user roles không thay clinical qualification.

## Capabilities

### New Capabilities

- clinical-resources-and-catalog: dynamic resources, attendance, procedures/packages/policies và diagnosis catalog.

### Modified Capabilities

Không sửa các capability quy trình đã synced. Bản sửa này chỉnh planning của change chưa apply, không đồng nghĩa sửa code đang chạy.

## Impact

Owner: resources-catalog; giữ 3 module/5 tầng, 26 bảng vật lý cuối cùng. Foundation OC-01; 010_resources_catalog tạo12 bảng trước IAM020. Duty UI/API có auth cần lát cắt SEC của OC-06; handoff phối hợp clinical public ports khi OC-05 có mặt.

[HLD](../../../Docs/architecture/01-system-hld.md), [DB manifest](../../../Docs/architecture/02-database-lld.md#4-manifest-migration-va-thu-tu-phu-thuoc), [Backend](../../../Docs/architecture/03-backend-lld.md), [Frontend](../../../Docs/architecture/04-frontend-lld.md) là nguồn chi tiết; không mở microservices hoặc deployment. User cho sửa tài liệu và review lại; không commit/push/apply/archive.
