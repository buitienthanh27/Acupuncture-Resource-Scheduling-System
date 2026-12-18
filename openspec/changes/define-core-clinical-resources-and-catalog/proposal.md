# Nguồn lực, Đi làm/Nghỉ, CRUD thủ thuật và mã bệnh (OC-02)

[Quyết định ba vai trò tại quầy](../../../Docs/process/records.md#desk-roles-20261218) · Chỉ Chủ phòng khám (OWNER), Quản trị viên (ADMIN) và Điều phối viên (TEAM_LEAD) đăng nhập. Cả ba xử lý trọn lượt tại quầy, gồm ghi nhận theo chỉ định thực tế, theo dõi liệu trình và xử lý ngoại lệ. Chỉ OWNER và ADMIN quản lý cấu hình, danh mục, năng lực và tài khoản. Quyền khôi phục Owner và giữ khóa phục hồi dành riêng cho OWNER. Ghi riêng người thao tác, người thực hiện và căn cứ chuyên môn.

18/12/2026 · Đã chốt 48/48 đầu việc cục bộ. Giữ quyền ghi danh mục và nguồn lực sau khi chuyển tầng. Xem [specs](specs/), [thiết kế](design.md), [ADR](adr-index.md) và [tiến độ](tasks.md).

[Checkpoint 02/12/2026](../../../Docs/process/records.md#doc-checkpoint-20261202) ghi mốc chốt tài liệu. [Duyệt kiến trúc ngày 17/12](../../../Docs/process/records.md#arch-approval-oc01-20261217) và [quyết định B](../../../Docs/process/records.md#backend-layer-first-20261217) là căn cứ hiện hành. Quyền thực hiện theo từng gói.

## Why

Nguồn lực, Đi làm/Nghỉ, CRUD thủ thuật và mã bệnh (OC-02) cần nhất quán với [baseline hiện hành](../../../Docs/requirements/mvp-scope-baseline-v1.md), [verification contracts](../../../Docs/requirements/verification-contracts.md) và [records](../../../Docs/process/records.md). Tài liệu đầy đủ không tự chứng minh Ready/Done/runtime.

## What Changes

- [Review 17/12/2026](../../../Docs/process/records.md#arch-review-q103-q108-20261217). 105A. Chỉ Owner và Admin được đổi tiêu chí phụ trong ca. Lưu người, thời điểm, giá trị trước và sau. Tách khỏi duyệt chính sách chuyên môn.

- [97A–102A](../../../Docs/process/records.md#arch-review-q97-q102-20261217). Quản lý cấu hình có phiên bản, khai báo thủ thuật bằng các bước và yêu cầu nguồn lực. Người dùng có quyền điều chỉnh định mức, các ngưỡng cả hai chiều, số buổi mặc định và quy mô phòng khám tại quầy. Không giới hạn theo dữ liệu mẫu.

- 84A và 86A. Khi trạng thái trực thay đổi, phân biệt công việc thật với phần đã gán chưa dùng giường. Công bố lịch khả dụng của máy và người chuyển.

- 82A. Tra cứu phiên bản lịch sử đã ngừng theo nguồn và ngày thực hiện, tách khỏi quyền dùng cho chỉ định mới.

- 68A–71A. Giữ từng khoảng chứng chỉ và bốn kỹ năng độc lập. Phiên bản gói và mã bệnh mới tồn tại song song với bản đang dùng. Ngừng thủ thuật phải cảnh báo phần chỉ định chưa bắt đầu.

- 63A. Migration 010 lưu định danh bộ dữ liệu trong dòng trạng thái duy nhất. Cung cấp cổng đọc đối chiếu cấu hình Windows trước khi cho ghi.

- Owner/Admin ghi quyết định chuyên môn về trần giám sát riêng, giữ định mức ban đầu có phiên bản và mặc định FIXED.

- CRUD/retire giường, máy, nhân viên, chứng chỉ, thủ thuật/version, gói và mã bệnh; không xóa history đã dùng.
- Đi làm/Nghỉ/Tạm nghỉ + pending handoff; employment/duty/availability là điều kiện trước continuity.
- Exclusion cả machine và bed assignments, policy active duy nhất, đệm vệ sinh theo phiên bản (khởi tạo 2 phút), cấu hình guard21/7/42.
- Public resource/duty/diagnosis/metrics ports, clinical approval riêng; user roles không thay clinical qualification.

## Capabilities

### New Capabilities

- clinical-resources-and-catalog: dynamic resources, attendance, procedures/packages/policies và diagnosis catalog.

### Modified Capabilities

Giữ nguyên năm đặc tả quy trình đã đồng bộ. Quy tắc về bố cục và kiểm phụ thuộc dùng chung được quản lý ở [FND-11](../establish-clinicflow-local-foundation/specs/local-runtime-foundation/spec.md).

## Impact

Owner: resources-catalog; giữ 3 chủ sở hữu nghiệp vụ trong [5 tầng tập trung](../../../Docs/architecture/03-backend-lld.md#1-cấu-trúc-và-dependency), 26 bảng vật lý cuối cùng. Foundation OC-01; 010_resources_catalog tạo12 bảng trước IAM020. Duty UI/API có auth cần lát cắt SEC của OC-06; handoff phối hợp clinical public ports khi OC-05 có mặt.

[HLD](../../../Docs/architecture/01-system-hld.md), [DB manifest](../../../Docs/architecture/02-database-lld.md#4-manifest-migration-va-thu-tu-phu-thuoc), [Backend](../../../Docs/architecture/03-backend-lld.md), [Frontend](../../../Docs/architecture/04-frontend-lld.md) là nguồn chi tiết; không mở microservices hoặc deployment. Lần chuyển tầng chỉ thay cách tổ chức và kiểm chứng mã hiện có.

## Bổ sung phạm vi ngày03/12/2026

CAT-08/DEC-PRODUCT-041: operating calendar có phiên bản, dated active snapshot, cutoff end−20m và gia hạn có hạn trong singleton hiện có. Calendar management không suy clinical approval; seed PAUSED, ca mới cần mở thủ công. Không tăng12 bảng catalog/26 bảng toàn hệ thống. Nguồn: [quyết định12–27](../../../Docs/process/records.md#arch-review-q12-q27-20261203) và [SHIFT-CAPACITY-001](../../../Docs/requirements/shift-intake-and-capacity-forecast.md). Đối chiếu [tiến độ từng đầu việc](tasks.md). Việc đồng bộ tài liệu không tự mở quyền triển khai, commit, push hoặc phát hành.
