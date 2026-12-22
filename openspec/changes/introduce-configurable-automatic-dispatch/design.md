# Thiết kế Dispatch nguyên tử, availability trước continuity và simulation (OC-04)

> **Phạm vi kiến trúc**. Thiết kế này áp dụng cho bản một máy. [OC-07 v0.4](../enable-multi-workstation-clinic-workflow/design.md) đề xuất thay đổi đối với DSP-02, 05, 08–11, 13 và 18 và SIM-05. Kiểm chờ đo, duyệt và lựa chọn nhận việc trên cả ba đường gán. Bảo vệ hàng chờ, thời điểm, số lượt kịp và thời gian chờ trước khi so trọn buổi, số lần đổi rồi mới dùng ưu tiên cấu hình. Không chuyển việc đang chạy vì người quen vừa rảnh. Thực hiện và kiểm thử phần web theo [checklist riêng](../enable-multi-workstation-clinic-workflow/tasks.md) sau khi duyệt G2–G4. POS-29 bổ sung khoảng trống và điều kiện chồng pha trong lượt.

[Quyết định ba vai trò tại quầy](../../../Docs/process/records.md#desk-roles-20261218) · Chỉ Chủ phòng khám (OWNER), Quản trị viên (ADMIN) và Điều phối viên (TEAM_LEAD) đăng nhập. Cả ba xử lý trọn lượt tại quầy, gồm ghi nhận theo chỉ định thực tế, theo dõi liệu trình và xử lý ngoại lệ. Chỉ OWNER và ADMIN quản lý cấu hình, danh mục, năng lực và tài khoản. Quyền khôi phục Owner và giữ khóa phục hồi dành riêng cho OWNER. Ghi riêng người thao tác, người thực hiện và căn cứ chuyên môn.

18/12/2026 · [Bố cục năm tầng](#vị-trí-backend-theo-phương-án-b) áp dụng theo [ADR-0007](../establish-clinicflow-local-foundation/adr/0007-layer-first-backend.md). Đối chiếu [tiến độ và phạm vi kiểm chứng](tasks.md) cho từng phần.

## Context

Owner clinical-operations, yêu cầu DSP-01..18, SIM-01..05. Xem [proposal](proposal.md), [baseline](../../../Docs/requirements/mvp-scope-baseline-v1.md) và [verification](../../../Docs/requirements/verification-contracts.md). Tham chiếu E:/travel-agent ở inward dependencies/Use Case/mapper/ports; không copy mock auth làm production security.

## Goals / Non-Goals

- Lọc ACTIVE/ON_DUTY/không pending, qualification, trống direct windows/buffers/closeout và monitor trước continuity.
- Locked revalidation, patient/employee guards, GiST PLANNED/ACTUAL; chỉ commit READY bed, replan phần chưa bắt đầu khi overrun.
- Explicit online horizon120m cap tại shiftEnd; forecast full remaining ca, cohort/unserved waiting cost và deterministic candidate budget/canonical tie-break.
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

ADR-0001/0002 giữ lịch sử Accepted; ADR-0003/0004 Accepted theo14A/15A, ADR-0005 worker theo17A và ADR-0006 forecast theo042/21–24. Chi tiết ngân sách/thuật toán còn review/đo.

### Bổ sung theo phỏng vấn03/12/2026

DSP-11/12 theo041/042: read-only forecast dùng full [asOf,shiftEnd], profile/mix/tỷ lệ khám, existing queue trước additional demand và4 số/unknown/asOf/assumptions. Online horizon120m được cap ở shiftEnd, không thay forecast full-ca. Worker qua port đóng read tx trước CPU search; best-found khác proven bound. Kế hoạch mới kịp cleanup, việc đã bắt đầu không clock-stop. Xem [contract giờ nhận/dự báo](../../../Docs/requirements/shift-intake-and-capacity-forecast.md) và [quyết định12–27](../../../Docs/process/records.md#arch-review-q12-q27-20261203).

### Điều phối ngày 16/12/2026

DSP-13 là điều kiện bắt buộc trong generator và validator trước SIM-05. Xét mốc vào hàng rồi visitId. Với từng lượt bị vượt, ghi nguyên nhân chưa khả thi hoặc ngoại lệ Leader duyệt. Khóa các visit liên quan, đọc lại revision, ghi đúng một lần cho mỗi cặp lượt khi gán trước thành công. DSP-14 trả mốc nhắc theo giờ máy chủ. Không ghi từ evaluate, simulation hay forecast. Chỉ gán mới sau khi kiểm trần cá nhân, FIXED theo chỉ định và hợp khoảng dọn cấu hình, khởi tạo 1/2 phút, của giường và người vừa thực hiện. Sau khi hủy vì tạm vắng, vẫn giữ lịch sử và chỉ cho một session không bị hủy trên mỗi visit.

Xem [quy tắc và tình huống nghiệp vụ](../../../Docs/requirements/business-rules.md).

### Điều phối khi đổi người trực

[Câu 52 đã chốt](../../../Docs/process/records.md#arch-review-q52-confirmed-20261216). Giữ hai chế độ hiện có. Tác vụ nội bộ chạy trong Express khi ứng dụng còn hoạt động. Chỉ AUTO_ASSIGN đã bật trong ca hợp lệ được gán cho người đang chờ, độc lập cookie. Ghi SYSTEM, nguồn AUTO_ASSIGN, phiên bản chính sách và lý do. Không chấp nhận SYSTEM từ HTTP. Khi ghi phải đọc lại chế độ, ca, đối chiếu, dữ liệu và ràng buộc dưới khóa. RECOMMEND_ONLY cần duyệt. Khóa hoặc hết phiên không xác nhận bước và không tự đổi chế độ. NFR-05/16 đo riêng trên máy thật theo 34C.

### Tiếp tục Auto sau sự cố

[ADR-0007](adr/0007-resume-auto-after-interruption.md) áp dụng khi ứng dụng dừng bất thường. Bootstrap đưa tín hiệu sự cố vào kiểm tra trước khi bộ điều phối chạy. Giữ trạng thái chờ qua lần khởi động tiếp theo. Clinical-operations kiểm lại tại điểm ghi, kể cả tác vụ nền và phương án đã tính. Ghi người xác nhận và kiểm lại ca, phiên bản, chế độ, lượt và nguồn lực trước khi xét mới. Theo [67A](../../../Docs/process/records.md#arch-review-q67-q74-20261216), dùng dispatch:mode cho OWNER, ADMIN và TEAM_LEAD. Không phát lại lệnh cũ, không tự mở ca, không dùng xác nhận này để vượt OPS-05.

### Quyết định ngày 16/12/2026 · Lượt 67–74

Lọc nhân viên theo khoảng hiệu lực và năng lực của đúng bước, rồi kiểm trống lịch gồm đệm và tải. Chỉ xếp ưu tiên người cũ trong tập khả thi. Nếu thiếu kỹ năng, đánh dấu phần chưa bắt đầu cần tính lại. Không tự dừng bước đang chạy. Dự báo và mô phỏng cũng dùng đúng phiên bản và ràng buộc, không tự xác nhận thay quầy.

Khi chốt, tải lại quyền, trạng thái chờ duyệt, phiên bản chỉ định và trạng thái thủ thuật qua cổng. Nếu có thay đổi liên quan, không dùng kế hoạch cũ. Kiểm cặp thủ thuật và phiên bản trong Application qua catalog. Migration 040 áp dụng FK ghép với khóa duy nhất có từ 010 kể cả HISTORICAL. Nếu sai, hoàn tác nguyên giao dịch, không giữ giường hoặc phát sự kiện thành công.

### Quyết định ngày 16/12/2026 · Lượt 75–82

So windowKey theo ngày trong snapshot và khi ghi. Lượt khác ca hoặc thiếu căn cứ ca bị loại khỏi gán mới, không tự hủy. Việc thực tế tiếp tục chiếm nguồn lực. Chỉ xét lượt của liệu trình hợp lệ đang mở, đã có chỉ định đủ căn cứ. Tách chờ xác minh hoặc bổ sung khỏi hàng đủ điều kiện, không giả giờ được duyệt. Đánh giá tổng số lần trong chỉ định, xác nhận riêng từng lượt sau ngưỡng 42 và kiểm lại nếu nhập lịch sử. Khi hủy giữ chỗ phải có xác minh chưa tiếp xúc theo EXE-02. Cùng quy tắc cho gợi ý, Auto, thủ công, dự báo và mô phỏng.

### Quyết định ngày 16/12/2026 · Lượt 83–89

[Quyết định 83–89](../../../Docs/process/records.md#arch-review-q83-q89-20261216). [ADR-0008](adr/0008-parallel-dispatch-and-timeout.md) tách so sánh lịch đồng thời khỏi tự động ghi. [ADR-0009](adr/0009-staff-replacement-wait-and-move.md) ghi nhận các thay đổi trong ca.

- **83A.** Sinh phương án trên tập giường khả dụng, không loại người mới ngay khi tìm thấy người quen. Kiểm khả thi, thứ tự DSP-13 và mốc sớm nhất của người trước. Chọn lịch phục vụ được nhiều khách hơn trong cùng kỳ mà không làm chậm người trước. So chi phí chờ rồi mới xét lịch sử, người chính đã xác minh, độ liên tục, tải và khóa phân định ổn định. Chốt nhóm đồng thời theo cùng mốc, cùng giao dịch, không tăng lượt vượt giả.
- **84A.** Chỉ đổi người cho phân công Auto khi còn ở Auto, nhân viên nghỉ đột xuất và đã xác minh khách chưa dùng giường. Không suy từ mốc trống. Giữ khách, giường, chỉ định, giờ bắt đầu và phần thực tế, kiểm lại toàn bộ. Không đủ điều kiện thì báo điều phối, giữ tài nguyên. Không tự thay người trên phân công thủ công hoặc đang thực hiện.
- **85A.** Leader đặt lý do và mốc xét lại trong ca cho người đang chờ. Không giữ chỗ. Cờ chờ không phải duyệt vượt. Giữ mốc gốc, số lần vượt và cảnh báo. Đọc lại theo đồng hồ máy chủ khi đến hạn, sau khởi động và trước khi ghi, không tự gia hạn hoặc vượt chặn sau sự cố.
- **86A.** Một lần chuyển có một khoảng chung theo cấu hình, mặc định một phút, cho máy và người thật. Giữ MACHINE và STAFF_DIRECT theo cùng định danh chuyển, không tạo lần điều trị. Nếu người chuyển còn bận, phải tìm người phù hợp khác hoặc đổi lịch. Không nhả theo đồng hồ. Chuyển thực tế phải giữ lịch sử khi đổi người trước bước điều trị.
- **87B.** Người từng phục vụ căn cứ lần thật đã hoàn tất. Người phụ trách chính căn cứ buổi hoàn tất đã đối chiếu đúng INT-13. Giữ primary_employee_id bắt buộc, không suy từ dòng đầu hoặc người nhập.
- **88A+B.** Khi hết thời gian, chỉ phương án đã kiểm xong mới được chuyển sang xử lý theo chế độ. Auto kiểm lại dưới khóa rồi ghi, Gợi ý chỉ hiển thị chờ duyệt. Không tự hạ điều kiện, đổi chế độ hoặc ghi hai lần. Ghi nguyên nhân dừng và số ứng viên đã kiểm tra xong. Hủy, thiếu bằng chứng thứ tự hoặc không có phương án hợp lệ không được ghi.
- **89A.** Khi hồ sơ giả định hợp lệ nhưng một số người thật còn thiếu chỉ định, báo số có thể nhận thêm sau nhóm đủ dữ liệu, kèm số chưa tính và giả định. Không loại người chưa rõ khỏi tổng chờ. Dự báo không cấp quyền vượt, tiếp nhận hoặc bắt đầu.

### [97A–102A](../../../Docs/process/records.md#arch-review-q97-q102-20261217) · Một bộ quy tắc cho mọi cách xếp

Theo [ADR-0010](adr/0010-versioned-dispatch-inputs.md), nhận bản chụp chỉ định và bước, chính sách đang hiệu lực, quyền xác nhận, tài nguyên và lịch thực. Dựng lịch kể cả mã chưa từng có trong bộ mẫu. Kiểm INT-14/15, đủ pha và khoảng trống trước điểm số. So thứ tự và giờ khách trước, số lượt kịp và chi phí chờ trước tùy chọn 100A. Chỉ đổi thứ tự giữa nhóm ưu tiên lịch sử và nhóm tải. Giữ khóa ổn định cuối cùng. Kiểm lại phiên bản trước khi ghi, tính lại phần chưa chạy. Giữ đoạn thực tế, giường chờ dọn, máy tạm ngừng còn chiếm và người đã nhận bàn giao. Dự báo, mô phỏng và kiểm lịch dùng cùng quy tắc.

[Quyết định 17/12/2026](../../../Docs/process/records.md#arch-review-q103-q108-20261217). **Đổi giữa ca.** 105A chỉ thay thứ tự CONTINUITY hoặc BALANCE_LOAD sau khi so hàng chờ, thời điểm, công suất và thời gian chờ cho các phương án khả thi. Kiểm lại configVersion và xác nhận vượt của đúng lượt cả khi tự gán. DSP-05 khóa singleton cuối cùng, kiểm cờ sau sự cố khi ghi. Chỉ xác nhận chủ động có dispatch:mode mới gỡ cờ sau khi kiểm lại, không tự gán trong lệnh đó.

## Risks / Trade-offs

Actual holds mở có thể làm forecast đổi: start phải revalidate và refetch. Wall timeout không hoàn toàn deterministic; ghi exploredCount. Resource locks phải cùng thứ tự tránh deadlock, retries bounded.

## Migration Plan

OC-01..03 và SEC slice; 040 tạo session/step rồi ALTER031 giữ exam reservations. Rules đã chốt dùng lại, không hỏi lại D-BUF/AUTO/MON/END/OBJ/DATA.

DB manifest là thứ tự thực thi, không chạy các SQL snippet nhóm theo owner từ đầu đến cuối. Kiểm PG18 thật theo AC, giữ baseline data/history khi upgrade. Chưa có Production để thực hiện migration/rollback; release recovery phải kiểm tra riêng theo rủi ro.

## Open Questions

Xem [review OC-04](../../../Docs/architecture/10-review-oc04.md) cho kết quả 83–89 và [review OC-05](../../../Docs/architecture/11-review-oc05.md) cho 90A–96A. Các quyết định từ câu 75 đến câu 105 đã được phản ánh trong kiểm tra điều kiện. Giữ nguyên ưu tiên hàng chờ và kiểm trống lịch trước người cũ. Định mức tính toán, độ trễ và kiểm chứng giao dịch cần đo khi triển khai theo [tasks](tasks.md).

## Vị trí backend theo phương án B

Bộ sinh, bộ kiểm lịch và mô phỏng thuần sẽ đặt trong domain/scheduling. Luồng đánh giá và chốt lịch sẽ ở application/use-cases/scheduling. Cả hai do clinical-operations sở hữu. Dùng lại cổng lâm sàng và hợp đồng nguồn lực. 040 nằm cùng chuỗi migration. Chỉ tạo thư mục mới khi triển khai đầu việc tương ứng. [Bản đồ mã nguồn](../../../Docs/architecture/03-backend-lld.md#1-cấu-trúc-và-dependency). SQL tập trung trong `src/backend/infrastructure/database/migrations` theo [manifest](../../../Docs/architecture/02-database-lld.md#4-manifest-migration-va-thu-tu-phu-thuoc).
