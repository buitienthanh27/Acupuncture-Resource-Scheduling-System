# Thiết kế tiếp nhận, liệu trình và giới hạn theo chính sách (OC-03)

> **Phạm vi kiến trúc**. Thiết kế này áp dụng cho bản một máy. [OC-07 v0.4](../enable-multi-workstation-clinic-workflow/design.md) đề xuất thay đổi đối với INT-01–16. Tách giao khám, nháp, xác nhận và chờ đo. INT-05 chỉ chặn trong chế độ thủ thuật hoặc kết hợp. INT-06 độc lập. Hạn ngày tính theo người khi bắt đầu, tiến độ chốt sau vệ sinh. Hồ sơ cuối đợt tách khỏi đóng chuyên môn. Thực hiện và kiểm thử phần web theo [checklist riêng](../enable-multi-workstation-clinic-workflow/tasks.md) sau khi duyệt G2–G4. POS-11 và 26 tách cảnh báo loại ngày 21 khỏi xuất hồ sơ mỗi 7 ngày.

[Quyết định ba vai trò tại quầy](../../../Docs/process/records.md#desk-roles-20261218) · Chỉ Chủ phòng khám (OWNER), Quản trị viên (ADMIN) và Điều phối viên (TEAM_LEAD) đăng nhập. Cả ba xử lý trọn lượt tại quầy, gồm ghi nhận theo chỉ định thực tế, theo dõi liệu trình và xử lý ngoại lệ. Chỉ OWNER và ADMIN quản lý cấu hình, danh mục, năng lực và tài khoản. Quyền khôi phục Owner và giữ khóa phục hồi dành riêng cho OWNER. Ghi riêng người thao tác, người thực hiện và căn cứ chuyên môn.

18/12/2026 · [Bố cục năm tầng](#vị-trí-backend-theo-phương-án-b) áp dụng theo [ADR-0007](../establish-clinicflow-local-foundation/adr/0007-layer-first-backend.md). Đối chiếu [tiến độ và phạm vi kiểm chứng](tasks.md) cho từng phần.

## Context

Owner clinical-operations, yêu cầu INT-01..16. Xem [proposal](proposal.md), [baseline](../../../Docs/requirements/mvp-scope-baseline-v1.md) và [verification](../../../Docs/requirements/verification-contracts.md). Tham chiếu E:/travel-agent ở inward dependencies/Use Case/mapper/ports; không copy mock auth làm production security.

## Goals / Non-Goals

- Patient identity, course pending total_sessions NULL; ACTIVE có số buổi/gói hợp lệ.
- Exam actual holds và queue OPEN/PAUSED; early reservation migration031 trước dispatch.
- Patient diagnosis có clinical confirmation/snapshot; R phiên (mặc định 42) cùng code yêu cầu review, không tự đổi code để né bảo hiểm.
- MethodGuard theo L và D ngày (mặc định 21 và 7) sau alternate thực hiện thật, patient lock và distinct execution identity; đổi employee/course/version không reset.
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

Theo [85A](../../../Docs/process/records.md#arch-review-q83-q89-20261216), 030 tạo sẵn wait_review_at, wait_reason và wait_requested_by trên visits. Lượt mới có cả ba giá trị trống. OC-04 quản lý hẹn xét lại theo DSP-16. Khi vắng hoặc đóng lượt, xóa mốc đang áp dụng cùng giao dịch và giữ lịch sử trong audit. Không mang mốc sang lượt mới.

C4 nhẹ và dynamic flows dùng chung [HLD](../../../Docs/architecture/01-system-hld.md#2-c4-nhẹ-và-các-luồng); [Backend](../../../Docs/architecture/03-backend-lld.md) định nghĩa tx/lock order/permissions/HTTP/SSE; [Frontend](../../../Docs/architecture/04-frontend-lld.md) mô tả UI theo cùng permission. Không vẽ module thành deployable service hoặc lộ PG/HTTP vào core.

Quy tắc ca truy về DEC-PRODUCT-041 và catalog ADR-0001. Phạm vi duyệt lại theo ADR-0001 của OC-03. Tx/occupancy ADR từ foundation/dispatch đã Accepted theo13A/14A/15A, G3/G4 vẫn chưa mở.

### Bổ sung theo phỏng vấn03/12/2026

INT-04/07/08 theo041: manual OPEN cho từng dated window, server clock kiểm sau singleton lock, cutoff end−20m, Owner/Admin/Leader gia hạn reason/until<=shiftEnd. Khách đến trước cutoff vẫn cần phương án kịp cả cleanup; không kịp được điều phối đóng lượt chờ bằng LEFT_WAITING có lý do và hẹn lại theo INT-12, không cộng buổi. Backfill ghi sự thật không bị current cutoff làm mất lịch sử. Xem [contract giờ nhận/dự báo](../../../Docs/requirements/shift-intake-and-capacity-forecast.md) và [quyết định12–27](../../../Docs/process/records.md#arch-review-q12-q27-20261203).

### Điều phối ngày 16/12/2026

INT-03 ghi phạm vi được phép đảo trên y lệnh. INT-09 giữ TEMPORARILY_ABSENT trong unique index lượt hoạt động, loại khỏi tập phân công. MarkTemporarilyAbsent và ConfirmReturn kiểm quyền Leader và version, ghi audit, giữ queued_for_bed_at và bypass_count. Hủy gán trước tiếp xúc và trả giữ chỗ nguyên tử qua luồng phân công OC-04. Trong cùng ca không tạo thêm check-in. Nếu giường đã dùng, đi qua vệ sinh OC-05.

Xem [quy tắc và tình huống nghiệp vụ](../../../Docs/requirements/business-rules.md).

### Nhập lịch sử Excel tùy chọn

Có thể bỏ qua khi bắt đầu mới và nạp bổ sung sau. Dùng [mẫu Excel v1](../../../Docs/requirements/templates/ClinicFlow-History-v1.xlsx) cho INT-10. Adapter đọc giá trị trên trang Lịch sử, tách khỏi CSV hồ sơ INT-01 và Excel báo cáo RPT-02. Mẫu đi kèm payload, đọc theo vị trí module. Địa chỉ cột được ánh xạ riêng. Ô định dạng rỗng ngoài 16 cột được bỏ qua và ô ngoài mẫu có nội dung bị từ chối. PreviewTreatmentHistory chỉ đọc, kiểm mã nguồn, đối chiếu danh mục và tính chênh lệch theo bệnh nhân. ConfirmTreatmentHistory kiểm lại quyền, dấu vân tay tệp, ánh xạ và phiên bản dữ liệu dưới khóa bệnh nhân. Một giao dịch cho toàn bộ nhóm đã xác nhận của một người. Nhóm lỗi được trả lại để sửa riêng. Xem [mẫu và luồng đối chiếu](../../../Docs/requirements/business-review-guide.md#nhập-lịch-sử-khi-chuyển-sang-clinicflow).

Áp dụng cho toàn bộ lịch sử có thể đối chiếu. Điều phối viên được chuẩn bị và xem trước. OWNER, ADMIN, TEAM_LEAD kiểm tra và xác nhận bằng tài khoản riêng. Có thể nạp lại cùng tệp sau đổi người trực. Với 95 người đúng và 5 người lỗi, ghi 95 nhóm, giữ thông tin lỗi để sửa 5 nhóm rồi nhập lại. Tệp trống hoặc bỏ qua không tạo cờ thiếu lịch sử. Không bỏ qua dữ liệu cũ đã biết hoặc đối chiếu phục hồi bắt buộc.

Dùng chung quy tắc ghi lịch sử với OPS-01 trong clinical-operations. Giữ thời gian, nguồn, lần thực hiện, người phục vụ và xác nhận chuyên môn thực tế. Đối chiếu số buổi, giới hạn 21 lần, mốc 7 ngày và rà soát mã bệnh 42 buổi trước xếp. Không chuyển số tổng thành thủ thuật giả hoặc tạo lịch bận hiện tại.

### Quyết định ngày 16/12/2026 · Lượt 67–74

Theo [ADR-0001](adr/0001-scoped-order-review.md), Use Case xác nhận lưu người, nguồn, lý do, mốc và mục áp dụng. So phiên bản chỉ định, nội dung và các phụ thuộc khi sửa. Chỉ giữ phê duyệt có bằng chứng không bị ảnh hưởng. Khi thay đổi liên quan thứ tự, thực hiện đồng thời hoặc điều kiện chung, xét cả mục phụ thuộc. Không xác định được thì yêu cầu rà toàn chỉ định. Kiểm trạng thái mới nhất qua catalog trong lúc ghi, kể cả khi chưa nhận sự kiện ngừng thủ thuật. Chặn chốt kế hoạch phụ thuộc phần đang giữ. Không xóa lượt hoặc đặt lại mốc chờ chỉ vì rà soát.

Migration 030 lưu ID bản gói, mã bệnh và bản chụp, cặp procedureId và procedureVersionId trong từng mục. Dùng cổng catalog kiểm đúng chủ sở hữu của phiên bản khi ghi JSON, kể cả lịch sử. Mã logic qua nhiều phiên bản dùng cho chuỗi 42. Kiểm riêng bản lịch sử và trạng thái có thể chọn mới. 040 bổ sung khóa ngoại ghép trên bước. Hợp đồng cho y lệnh ngoài, rà soát mốc 42 và duyệt đồng thời xem [review OC-03](../../../Docs/architecture/09-review-oc03.md).

### Quyết định ngày 16/12/2026 · Lượt 75–82

[Quyết định 75A–82A](../../../Docs/process/records.md#arch-review-q75-q82-20261216) bổ sung hai luồng sau.

- **75A–79A.** [ADR-0002](adr/0002-visit-and-course-lifecycle.md). Khóa hồ sơ, tái sử dụng liệu trình đang mở nếu phù hợp. Lượt thuộc một ca theo ngày. Đóng lượt hoãn có lý do, xử lý khám WAITING và giữ chỗ chưa tiếp xúc cùng giao dịch. Nếu đã dùng giường, cần xác nhận rời và dọn theo OC-05. Khi khách thực sự quay lại, tạo lượt mới kiểm lại cửa nhận, không sao chép thứ tự. Lượt cùng ca chỉ tạm vắng vẫn giữ INT-09.
- Y lệnh ngoài chưa xác minh vào PENDING_EXTERNAL, không chiếm nguồn lực. Xác minh đủ căn cứ hoặc chuyển WAITING_INITIAL_EXAM. Khi người khám xác nhận đã khám xong mà thiếu gói hoặc tổng buổi, kết thúc chiếm bàn và nhân viên sau đệm, ghi kết quả và chuyển PENDING_ORDER_DETAILS. Bổ sung trên cùng kết quả có kiểm phiên bản, không tái tạo buổi khám. Chưa đủ điều kiện không vào hàng giường. Không suy ra đồng ý phối hợp thủ thuật từ việc đã khám.
- **80A–81A.** Thử toàn bộ lần độc lập trong chỉ định khi duyệt hoặc sửa. Giữ số thật tách khỏi dự kiến, tránh đếm đôi lần đang chạy. Không tự cắt phần vượt hoặc xếp một phần chỉ định chưa hợp lệ. Kiểm lại khi gán, bắt đầu và khi bổ sung lịch sử. Gắn quyết định sau 42 với đúng lượt, mã logic, căn cứ và lịch sử đã kiểm. Mỗi lượt sau ngưỡng phải được xác nhận riêng.
- **82A.** [ADR-0003](adr/0003-history-evidence.md). Dùng mẫu v1, đối chiếu ngay khi nhập. Xác nhận chuyên môn và xác nhận ghi tách biệt. Ràng buộc bằng chứng với dấu vân tay dữ liệu, bệnh nhân và phiên bản. Đọc lại dưới khóa trước khi ghi. Không sửa lịch sử thật để hợp thức hóa mốc 21/7/42.

### Quyết định ngày 16/12/2026 · Lượt 83–89

Giữ mẫu Excel v1 A–P. Trên bước đối chiếu INT-13, nhóm theo bệnh nhân và mã buổi từ nguồn, hợp nhất nhân viên của mọi lần thực hiện. Nhiều dòng cùng một người vẫn là một người. Với nhiều người, cần bằng chứng nêu một người chính trong tập đã đối chiếu. Dùng quyền history:verify của 82A, kiểm lại tại history:confirm. Ràng buộc lựa chọn với mã buổi, dấu vân tay, ánh xạ, người xác minh, thời điểm và tham chiếu nguồn. Tệp đổi hoặc người chính không khớp thì giữ lỗi cả nhóm bệnh nhân. Ghi primary_employee_id hiện có ở 040. Không làm mất người tham gia khác, không tạo tài khoản giả, không gán theo thứ tự dòng.

### [97A–102A](../../../Docs/process/records.md#arch-review-q97-q102-20261217) · Tiến độ và quyền tiếp tục

INT-14 dùng total_sessions được duyệt riêng cho từng liệu trình. Không suy đóng liệu trình từ tổng. Hiện đã tính, dự kiến và số vượt khi có mặt. Ghi xác nhận của người có quyền kèm lý do vào đúng lượt, với phiên bản liệu trình, số đã tính và tổng. Gửi lại cùng yêu cầu không nhân xác nhận. Giữ hàng chờ, không giữ chỗ khi chưa đủ điều kiện. Tại lúc gán và bắt đầu, đọc lại dưới khóa. Tổng hoặc số đã tính đổi thì xét lại. Đã điều trị phải ghi sự thật. Chỉ xử lý việc tính buổi ở lần đủ điều kiện cuối, tách khỏi số lần từng thủ thuật.

Nhập lịch sử vượt tổng có bằng chứng thì báo và giữ số thật, không nâng tổng hoặc tạo xác nhận ngược thời gian. Hai liệu trình mở hoặc chứng cứ chưa rõ vẫn cần đối chiếu. INT-15 giữ bản chỉ định gốc. Đọc các tham số chuyên môn hiện hành từ cổng catalog theo [hợp đồng cấu hình](../../../Docs/requirements/configurable-dispatch.md).

[Quyết định 17/12/2026](../../../Docs/process/records.md#arch-review-q103-q108-20261217). **Vòng đời liệu trình.** INT-14 và INT-16 tách người xác nhận vượt theo lượt và người kết thúc đợt. CloseCourse khóa bệnh nhân, liệu trình, các lượt và phiên liên quan cùng thứ tự tiếp nhận. Đọc lại trạng thái, phần dọn và số buổi chưa chốt. Hoàn tất ACTIVE một lần với người, thời điểm, version và audit. Bản cũ xung đột trả 409. Giữ xác nhận lịch sử theo nguồn INT-10. Cổng đọc tiến độ trả một dòng mỗi đợt để RPT-03 lọc.

## Risks / Trade-offs

Đếm row nhân viên/phase sai sẽ khóa sớm; COUNT DISTINCT execution ID. Backfill muộn phải giữ sự thật, đánh dấu review/recompute chứ không xóa lịch sử vi phạm. Ngưỡng dự án không tự là quy định bảo hiểm.

## Migration Plan

OC-01 + catalog010 + SEC/IAM020; clinical030 rồi exam-reservations031. Kiểm thử tiếp nhận và khám không cần bảng phiên của OC-04. Phần ghi lịch sử hàng loạt INT-10 và INT-13 chỉ chạy sau migration 040 và khi có các bộ ghi lịch sử của OPS-01.

DB manifest là thứ tự thực thi, không chạy các SQL snippet nhóm theo owner từ đầu đến cuối. Kiểm PG18 thật theo AC, giữ baseline data/history khi upgrade. Chưa có Production để thực hiện migration/rollback; release recovery phải kiểm tra riêng theo rủi ro.

## Open Questions

[Review OC-03](../../../Docs/architecture/09-review-oc03.md) ghi kết quả 75A–82A sau [67A–74A](../../../Docs/process/records.md#arch-review-q67-q74-20261216). Áp dụng các ngưỡng có phiên bản (khởi tạo 21/7/42) và xác nhận chuyên môn đúng thực tế. Kiểm cặp ở 030 qua cổng catalog và kiểm FK bước sau 040. Đã chạy 030/031, kiểm API hồ sơ, cửa nhận và lượt chờ trong schema thử. [Tiến độ](tasks.md) và [giới hạn kiểm chứng](../../../Docs/process/evidence/oc03-intake-2026-12-17.md).

## Kết quả triển khai tại máy ngày 17/12/2026

[Truy vết OC-03 và giới hạn kiểm chứng](../../../Docs/process/evidence/oc03-final-2026-12-17.md). API quầy được lắp qua bootstrap/clinical từ container. Kết thúc khám và xác nhận chỉ định có thể ghi chung giao dịch. Khi thiếu chi tiết vẫn có đường kết thúc riêng và trả bàn sau đệm. Lưu phiên bản và phạm vi duyệt trong treatment_orders, kiểm lại danh mục và lịch sử dưới khóa bệnh nhân. Bộ kiểm khi chốt hoặc bắt đầu do clinical-operations cung cấp, việc gọi từ luồng thật thuộc OC-04 và OC-05.

Sau 040, 3.8 triển khai bộ ghi lịch sử trong clinical-operations dùng cho Excel. Mã đối chiếu ràng buộc trạng thái nhóm và chứng cứ đã xác minh. Kiểm lại khi xác nhận, không tạo phân công hiện tại. Chưa thực hiện luồng OPS-01 độc lập, báo cáo ngày hoặc phục hồi. [Kế hoạch kiểm tích hợp](../../../Docs/architecture/13-oc04-readiness.md).

## Vị trí backend theo phương án B

Hồ sơ và tiếp nhận ở application/use-cases/patients, khám ở examinations, chỉ định và liệu trình ở treatments. Cùng dùng domain/clinical, application/ports/clinical và infrastructure/repositories/clinical. Bộ đọc Excel ở infrastructure/excel. 030 và 031 vẫn thuộc clinical-operations. [Bản đồ mã nguồn](../../../Docs/architecture/03-backend-lld.md#1-cấu-trúc-và-dependency). SQL tập trung trong `src/backend/infrastructure/database/migrations` theo [manifest](../../../Docs/architecture/02-database-lld.md#4-manifest-migration-va-thu-tu-phu-thuoc).
