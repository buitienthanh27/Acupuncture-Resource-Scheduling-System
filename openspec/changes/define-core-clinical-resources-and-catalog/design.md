# Thiết kế Nguồn lực, Đi làm/Nghỉ, CRUD thủ thuật và mã bệnh (OC-02)

> **Phạm vi kiến trúc**. Thiết kế này áp dụng cho bản một máy. [OC-07 v0.4](../enable-multi-workstation-clinic-workflow/design.md) đề xuất thay đổi đối với CAT-01, 03–09. Lưu riêng nhận khám và nhận điều trị qua ca. Thêm chế độ giới hạn theo phiên bản, công đoạn chính, giá theo khoảng và sáu lựa chọn. Giữ trạng thái đi làm, kỹ năng, lịch sử và kiểm tải. Thực hiện và kiểm thử phần web theo [checklist riêng](../enable-multi-workstation-clinic-workflow/tasks.md) sau khi duyệt G2–G4. POS-25 thêm mẫu có phiên bản cho từng loại.

[Quyết định ba vai trò tại quầy](../../../Docs/process/records.md#desk-roles-20261218) · Chỉ Chủ phòng khám (OWNER), Quản trị viên (ADMIN) và Điều phối viên (TEAM_LEAD) đăng nhập. Cả ba xử lý trọn lượt tại quầy, gồm ghi nhận theo chỉ định thực tế, theo dõi liệu trình và xử lý ngoại lệ. Chỉ OWNER và ADMIN quản lý cấu hình, danh mục, năng lực và tài khoản. Quyền khôi phục Owner và giữ khóa phục hồi dành riêng cho OWNER. Ghi riêng người thao tác, người thực hiện và căn cứ chuyên môn.

18/12/2026 · [Bố cục năm tầng](#vị-trí-backend-theo-phương-án-b) áp dụng theo [ADR-0007](../establish-clinicflow-local-foundation/adr/0007-layer-first-backend.md). Đối chiếu [tiến độ và phạm vi kiểm chứng](tasks.md) cho từng phần.

## Context

Owner resources-catalog, yêu cầu CAT-01..09. Xem [proposal](proposal.md), [baseline](../../../Docs/requirements/mvp-scope-baseline-v1.md) và [verification](../../../Docs/requirements/verification-contracts.md). Tham chiếu E:/travel-agent ở inward dependencies/Use Case/mapper/ports; không copy mock auth làm production security.

## Goals / Non-Goals

- CRUD/retire giường, máy, nhân viên, chứng chỉ, thủ thuật/version, gói và mã bệnh; không xóa history đã dùng.
- Đi làm/Nghỉ/Tạm nghỉ + pending handoff; employment/duty/availability là điều kiện trước continuity.
- Exclusion cả machine và bed assignments, policy active duy nhất, đệm dương và ngưỡng có phiên bản theo CAT-09 (mẫu 2 phút và 21/7/42).
- Public resource/duty/diagnosis/metrics ports, clinical approval riêng; user roles không thay clinical qualification.

Không triển khai code/database hoặc giả runtime evidence trong lần sửa planning; giữ một backend, React SPA và PostgreSQL18, không microservices/broker.

## Decisions

**CAT-03-S8/S9 và CAT-06-S7 · 20/12/2026.** Chỉ `POST /resources/employees` nhận lý do tùy chọn, tối đa 255 ký tự sau khi bỏ khoảng trắng hai đầu. Nếu thiếu hoặc trống, máy chủ dùng “Tạo hồ sơ nhân viên” trước khi kiểm lệnh chống lặp. Lý do được nhập thì giữ nội dung đã chuẩn hóa. Lệnh tạo vẫn đòi quyền quản lý, ghi sự kiện `EMPLOYEE_CHANGED` với người thao tác từ phiên và giờ máy chủ. Khởi tạo OFF_DUTY khác thao tác đổi trực. `PATCH /resources/employees/:id/duty` vẫn yêu cầu lý do kể cả khi cần bàn giao. Dùng giao dịch, bảng và phân quyền hiện có.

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

Theo [63A](adr/0002-dataset-identity.md), migration 010 nhận dataset_id từ bước tạo mới đã xác minh, đặt một lần với PAUSED trong clinic_operational_state. Giá trị thử phải tách khỏi khách. Resources-catalog sở hữu cổng đọc, không tạo API sửa định danh qua quản lý ca. Bootstrap và công cụ độc lập kiểm cấu hình ngoài DB, cụm, định danh và schema. OC-01 cung cấp PgUnitOfWork trước repository thật. Ghi có yêu cầu IAM, phê duyệt và audit chờ 020.

### Giao dịch, API và UI

010 tạo12 bảng theo DB manifest; 020 thêm users/FKs approvals. Handoff ghi clinical qua port cùng tx. GET/POST/PATCH catalog và soft-retire, /resources/employees/:id/duty.

C4 nhẹ và dynamic flows dùng chung [HLD](../../../Docs/architecture/01-system-hld.md#2-c4-nhẹ-và-các-luồng); [Backend](../../../Docs/architecture/03-backend-lld.md) định nghĩa tx/lock order/permissions/HTTP/SSE; [Frontend](../../../Docs/architecture/04-frontend-lld.md) mô tả UI theo cùng permission. Không vẽ module thành deployable service hoặc lộ PG/HTTP vào core.

CRUD routine không cần ADR trùng; ADR-0001 mới ghi nhận operating windows/gia hạn Accepted theo041/21/25B/26A. Foundation-0004 và dispatch-0003/0004 đã Accepted riêng.

### Bổ sung theo phỏng vấn03/12/2026

CAT-08/DEC-PRODUCT-041: operating calendar có phiên bản, dated active snapshot, cutoff end−20m và gia hạn có hạn trong singleton hiện có. Calendar management không suy clinical approval; seed PAUSED, ca mới cần mở thủ công. Không tăng12 bảng catalog/26 bảng toàn hệ thống. Xem [contract giờ nhận/dự báo](../../../Docs/requirements/shift-intake-and-capacity-forecast.md) và [quyết định12–27](../../../Docs/process/records.md#arch-review-q12-q27-20261203).

### Điều phối ngày 16/12/2026

Lưu trần, người duyệt và thời điểm trên employees, dùng version và audit hiện có. Không lấy trần từ scheduling_policies. Cập nhật qua port khóa nhân viên, so tải thực và báo vượt tải, đánh giá lại việc chưa chạy. NULL hoặc 0 không thể nhận giám sát mới. Danh mục mới mặc định FIXED. Phiên bản khởi tạo Điện châm 5/20/2, Cứu 15 và Xoa bóp 20 cần đối chiếu thực tế trước khi hiệu chỉnh.

Xem [quy tắc và tình huống nghiệp vụ](../../../Docs/requirements/business-rules.md).

### Quyết định ngày 16/12/2026 · Lượt 67–74

[ADR-0003](adr/0003-qualification-periods.md) dùng khoảng hiệu lực [từ, đến) không chồng theo người và thủ thuật. OWNER/ADMIN duyệt năng lực DIRECT, SETUP_DIRECT, giám sát MACHINE_RUN và CLOSEOUT độc lập. Đổi một kỹ năng giữ lịch sử và các quyền khác đã duyệt. Phải đủ kỹ năng cho toàn khoảng chuyên môn được giao. Kiểm lịch cả đệm và trần giám sát riêng.

[ADR-0004](adr/0004-versioned-catalog.md) giữ mã logic, từng UUID đại diện một bản. Không sửa nội dung hay thành phần bản đã công bố. Công bố thay phiên bản theo khóa và kiểm phiên bản, giữ lịch sử phê duyệt. Một bản nháp chưa ảnh hưởng lịch đang vận hành.

Khi ngừng thủ thuật, tăng phiên bản cấu hình trong giao dịch của catalog, phát thay đổi sau commit. Catalog chỉ cung cấp trạng thái và đúng cặp ID cho clinical-operations qua cổng. OC-03 giữ phần chưa bắt đầu cần rà soát, OC-04 và OC-05 kiểm lại trước khi ghi. Không lấy sự kiện làm điều kiện duy nhất. Các trường phê duyệt tham chiếu người dùng qua FK sau 020.

### Quyết định ngày 16/12/2026 · Lượt 75–82

Cho luồng đối chiếu INT-10 truy vấn đúng mã, phiên bản, trạng thái và thời điểm áp dụng qua cổng catalog theo quyền. Đối chiếu nhân viên lịch sử tách khỏi quyền đăng nhập, kỹ năng hiện tại và trạng thái trực. Không tự tạo nhân viên đang hoạt động hoặc đưa bản cũ trở lại danh mục có thể chọn. Thiếu căn cứ phân biệt các bản thì trả kết quả cần đối chiếu. Giữ lịch sử công bố và ngừng dùng.

### Quyết định ngày 16/12/2026 · Lượt 83–89

Cổng tài nguyên trả thay đổi trực, phiên bản, giữ chỗ và khả năng nhận việc. Clinical-operations xét lại phân công sau khi thay đổi trực đã ghi, không giữ giao dịch ghi trạng thái trong khi tìm người thay. Không ghi thay đổi lịch bệnh nhân trong catalog. Khoảng chuyển máy lưu động, mặc định một phút, cần cả người và máy rảnh. Người đang chuyển chưa hoàn tất việc thật vẫn chịu quy tắc bàn giao.

### [97A–102A](../../../Docs/process/records.md#arch-review-q97-q102-20261217) · Cấu hình trong ứng dụng

Resources-catalog giữ bước có thứ tự, thời lượng, loại máy tương thích, kỹ năng bắt buộc, quy tắc chuyển bước, gói và số buổi gợi ý trong phiên bản. Dùng các loại bước hiện có. Kiểm tổng, thứ tự, bước kết thúc, máy, người và khoảng hợp lệ trước khi duyệt. Khi thiếu nguồn lực đang trực thì báo không xếp được, không sửa nội dung thủ thuật. Không phân nhánh theo mã mẫu. Mọi giá trị mẫu chỉ khởi tạo khi tạo bản đầu.

Giữ bộ L lần, D ngày, R lượt theo phiên bản chính sách. Số nguyên dương ở cả hai chiều so với giá trị khởi tạo. Đổi bản phải có người duyệt, thời điểm, cấu hình cũ và mới, danh sách chỉ định chịu ảnh hưởng và tăng configVersion sau kiểm tra dưới khóa. Muốn quay lại giá trị cũ, tạo bản mới. Lựa chọn tiêu chí phụ và ngưỡng nhắc vận hành dùng quyền riêng trên singleton. Xem [hợp đồng cấu hình](../../../Docs/requirements/configurable-dispatch.md). Gửi thay đổi sau commit để OC-04 tính lại. Khi giảm nguồn lực, DRAINING hoặc chờ nghỉ chặn việc mới tức thì. Không hủy giữ chỗ thực tế đang dùng.

[Quyết định 17/12/2026](../../../Docs/process/records.md#arch-review-q103-q108-20261217). **Trạng thái 010.** Giữ auto_resume_required qua lần thoát bình thường kế tiếp. CAT-09 chỉ đổi tiêu chí phụ sau kiểm dispatch:preferences, expectedConfigVersion và audit, không đổi chế độ Auto. Cùng singleton giữ ngưỡng trống ổ theo GB cho OPS-10 qua cổng riêng với phiên bản riêng. Đổi ngưỡng ổ không làm mất hiệu lực lịch.

## Risks / Trade-offs

Nghỉ khi còn monitor phải pending và chặn mới ngay; không giả handoff. Đổi tên/version không reset usage hoặc đổi diagnosis snapshots. Không triển khai clinical diagnosis rotation.

## Migration Plan

Foundation OC-01; 010_resources_catalog tạo12 bảng trước IAM020. Duty UI/API có auth cần lát cắt SEC của OC-06; handoff phối hợp clinical public ports khi OC-05 có mặt.

DB manifest là thứ tự thực thi, không chạy các SQL snippet nhóm theo owner từ đầu đến cuối. Kiểm PG18 thật theo AC, giữ baseline data/history khi upgrade. Chưa có Production để thực hiện migration/rollback; release recovery phải kiểm tra riêng theo rủi ro.

## Open Questions

Các quyết định thuộc phạm vi gói đã được đối chiếu với [review tổng thể](../../../Docs/architecture/06-precode-review.md). Xem [mốc chốt OC-02/03](../../../Docs/process/records.md#oc02-oc03-checkpoint-20261217) và [kết quả kiểm tại quầy thử](../../../Docs/process/evidence/oc02-office-2026-12-17.md).

## Vị trí backend theo phương án B

Nguồn lực dùng domain/resources, application/use-cases/resources, application/ports/resources.ts và infrastructure/repositories/resources. Công bố kiểu qua application/contracts/resources.ts. Lắp ghép tại bootstrap/resources.ts. 010 vẫn thuộc resources-catalog. [Bản đồ mã nguồn](../../../Docs/architecture/03-backend-lld.md#1-cấu-trúc-và-dependency). SQL tập trung trong `src/backend/infrastructure/database/migrations` theo [manifest](../../../Docs/architecture/02-database-lld.md#4-manifest-migration-va-thu-tu-phu-thuoc).
