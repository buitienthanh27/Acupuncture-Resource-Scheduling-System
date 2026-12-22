# Thiết kế Dashboard, duty UX, actual execution và SSE (OC-05)

> **Phạm vi kiến trúc**. Thiết kế này áp dụng cho bản một máy. [OC-07 v0.4](../enable-multi-workstation-clinic-workflow/design.md) đề xuất thay đổi đối với EXE-01–12. Kỹ thuật viên tự xác nhận đúng phần việc. Ghi thay, duyệt tiếp tục của bác sĩ khác, tính/bảo lưu và sửa sau chốt kiểm riêng. Vệ sinh không chờ duyệt hồ sơ. Bản web kiểm tra thông báo khi tab đóng. Thực hiện và kiểm thử phần web theo [checklist riêng](../enable-multi-workstation-clinic-workflow/tasks.md) sau khi duyệt G2–G4.

[Quyết định ba vai trò tại quầy](../../../Docs/process/records.md#desk-roles-20261218) · Chỉ Chủ phòng khám (OWNER), Quản trị viên (ADMIN) và Điều phối viên (TEAM_LEAD) đăng nhập. Cả ba xử lý trọn lượt tại quầy, gồm ghi nhận theo chỉ định thực tế, theo dõi liệu trình và xử lý ngoại lệ. Chỉ OWNER và ADMIN quản lý cấu hình, danh mục, năng lực và tài khoản. Quyền khôi phục Owner và giữ khóa phục hồi dành riêng cho OWNER. Ghi riêng người thao tác, người thực hiện và căn cứ chuyên môn.

18/12/2026 · [Bố cục năm tầng](#vị-trí-backend-theo-phương-án-b) áp dụng theo [ADR-0007](../establish-clinicflow-local-foundation/adr/0007-layer-first-backend.md). Đối chiếu [tiến độ và phạm vi kiểm chứng](tasks.md) cho từng phần.

## Context

Owner clinical-operations, yêu cầu EXE-01..12. Xem [proposal](proposal.md), [baseline](../../../Docs/requirements/mvp-scope-baseline-v1.md) và [verification](../../../Docs/requirements/verification-contracts.md). Tham chiếu E:/travel-agent ở inward dependencies/Use Case/mapper/ports; không copy mock auth làm production security.

## Goals / Non-Goals

- Dashboard trung tâm 3 nhóm đầy đủ chức năng theo permission; EmployeeDutyStrip và recommendation availability-first.
- [Mẫu Stitch để trao đổi](../../../Docs/design/stitch/01-board.md) đề xuất sơ đồ vị trí ổn định, lọc ba nhóm tại chỗ và hàng chờ bên phải. Giữ trạng thái đã giữ khác đang thực hiện. Chờ thiết kế của chủ dự án trước khi làm từng chức năng UI.
- Step actual holds/performer khác actor, interrupted outcomes qua cleanup, course exactly-once.
- Swap/handoff/amend giữ actual segments; method21/7 và clinical authority không bị bypass.
- Invalidation SSE có durable revision, subscribe-buffer-snapshot, heartbeat/restart recovery và auth rescope.
- Chỉ thao tác tại quầy. Bỏ tuyến cá nhân và công tắc Mobile. KTV là người thực hiện trong phân công, không phải vai trò đăng nhập riêng.

Không triển khai code/database hoặc giả runtime evidence trong lần sửa planning; giữ một backend, React SPA và PostgreSQL18, không microservices/broker.

## Decisions

### Ownership và layer

| Thành phần | Layer | Trách nhiệm |
| --- | --- | --- |
| Session/Step/Outcome và scope policies | domain | State transitions, execution identity, course counted-once |
| Start/CompleteStep, FinishTreatment, Cleanup, Swap/Handoff/Amend/Interrupt | application | Từng Use Case + tests, public resource/audit ports |
| EventInvalidationPort, board snapshot ports | contracts/application | Revision DTO string, không full board trong events |
| Actual segment repositories, ConnectionRegistry/invalidation adapter | infrastructure | Giữ history, publish sau commit, auth sweep |
| execution/stationSse routers | presentation | Quyền theo thao tác, SSE heartbeat và cập nhật lại dữ liệu tại máy |
| Scope adapters/Use Cases/event registry | bootstrap/container.ts | Cùng tx, server lifecycle/cleanup connections |
| Dashboard/EmployeeDutyStrip/Exception drawer | frontend | State/version/reason và resync theo Backend7 |

### Giao dịch, API và UI

Session treatment_outcome + visits.counted_in_course/course_counted_at; ACTUAL phase và participant segments, monitor handoff audit. Backend kiểm quyền, ghi trạng thái qua REST và phát tín hiệu SSE sau commit. [Bằng chứng PostgreSQL và phạm vi giao diện còn mở](../../../Docs/process/evidence/oc05-execution-2026-12-18.md).

C4 nhẹ và dynamic flows dùng chung [HLD](../../../Docs/architecture/01-system-hld.md#2-c4-nhẹ-và-các-luồng); [Backend](../../../Docs/architecture/03-backend-lld.md) định nghĩa tx/lock order/permissions/HTTP/SSE; [Frontend](../../../Docs/architecture/04-frontend-lld.md) mô tả UI theo cùng permission. Không vẽ module thành deployable service hoặc lộ PG/HTTP vào core.

ADR-0001 SSE invalidation/snapshot/revocation Accepted theo18A; không coi event bus là replay log. Epoch safety chi tiết theo OPS-05/Backend/Frontend LLD.

### Bổ sung theo phỏng vấn03/12/2026

EXE-01 tích hợp giờ nhận/gia hạn và forecast4 số kèm profile/exam ratio/asOf/stale/unknown;0 advisory không tựPAUSED. Câu18A chốt SSE minimal invalidation + snapshot. Blueprint OPS-05 thêm epoch+revision cho snapshot/SSE, đổi epoch làm bỏ cache/pending intent và reauth/refetch; không so revision giữa epochs hoặc replay lệnh cũ. Existing actual closeout/cleanup an toàn sau shiftEnd. Xem [contract giờ nhận/dự báo](../../../Docs/requirements/shift-intake-and-capacity-forecast.md) và [quyết định12–27](../../../Docs/process/records.md#arch-review-q12-q27-20261203).

### Điều phối ngày 16/12/2026

Dùng clock đồng bộ từ server cho nhắc chờ kể cả không có SSE. Lưu từng đoạn BED và người dọn trong đệm hiện có. RecordResourceIncident ghi mất nguồn lực độc lập với việc có người thay, báo Leader và OWNER/ADMIN. TransferBed chỉ khi có xác nhận chuyên môn, đủ tải và bàn giao, khóa trạm cũ/mới và giữ nguyên session/execution. Cả hai lệnh ConfirmCleanup kiểm cleanup:confirm và cùng quy tắc thời gian trên đúng đoạn giường. Chỉ lệnh cuối phiên có thể tăng buổi đủ điều kiện một lần. Giữ trạng thái hỏng tới khi đủ điều kiện.

Xem [quy tắc và tình huống nghiệp vụ](../../../Docs/requirements/business-rules.md).

### Ẩn cửa sổ và đổi người trực

Electron giữ nhắc việc chung khi bấm X trong lúc điều trị. Không khóa ngay, không gia hạn bằng hoạt động nền. Hết hạn hoặc đăng xuất thì đóng stream và xóa dữ liệu của người cũ. Nhắc việc chung không cần dùng phiên đã hết hạn. Khi mở lại, xác thực và đồng bộ bảng, hiển thị các lượt hệ thống đã gán theo quyền. Khi chọn Thoát, cảnh báo sẽ dừng nhắc và tự gán, chờ xác nhận rồi đóng an toàn theo EXE-08.

Theo 66B, nhận trạng thái chờ tiếp tục Auto riêng với chế độ và trạng thái nhận. Sau sự cố, tải lại các lượt thực và đối chiếu lệnh chưa rõ kết quả. Chỉ gửi xác nhận chủ đích của người có quyền sang OC-04. Không tự gửi qua login, SSE, khôi phục phiên, mở lại cửa sổ hoặc khởi động lại. Giữ quyền và xử lý đối chiếu của OC-06.

### Quyết định ngày 16/12/2026 · Lượt 67–74

EXE-04 kiểm lại kỹ năng ở đúng bước trước khi bàn giao. Quầy không tự sửa chỉ định. Lệnh bắt đầu hoặc sửa phải đối chiếu nội dung được duyệt qua INT-11, không làm mất bước đang chạy, nhả tài nguyên hay tăng buổi. Xác nhận tiếp tục Auto dùng dispatch:mode của Owner, Admin và Leader. Ghi rõ người xác nhận và người phục vụ.

### Quyết định ngày 16/12/2026 · Lượt 75–82

Ghi bed_contact_at vào đoạn giường BED/ACTUAL theo reservationId. Ghi độc lập nếu nằm sớm hoặc nguyên tử cùng lần bắt đầu đầu tiên nếu cùng thời điểm. Giữ giờ sớm thực tế qua retry. Khóa lượt, phiên và đoạn giường theo thứ tự chung. Kiểm version trước khi trả hoặc ghi tiếp xúc. Không suy chưa dùng từ giờ trống. Nếu đã nằm rồi rời trước thủ thuật, ghi gián đoạn bảo lưu, xác nhận người thực sự dọn, không tính buổi hay lần thực hiện. Giữ chỗ qua thay ca tới khi xác minh và hoàn tất dọn. Hết hạn nhận không tự dừng chăm sóc. Kiểm lại giới hạn và bằng chứng đúng lượt khi sửa hoặc bắt đầu.

### Quyết định ngày 16/12/2026 · Lượt 83–89

Quầy đọc kết quả cùng revision của nhóm bắt đầu đồng thời. Hiển thị người cũ, người thay, lý do và thời điểm. Chỉ gửi xác minh chưa tiếp xúc theo đúng phiên và đoạn giường, không dùng giờ trống như xác nhận. Khi đã tiếp xúc, mất giám sát hoặc chưa thể giữ điều kiện cũ thì báo người trực, xử lý công việc thật theo EXE-04/07. Lệnh chờ của Leader giữ mốc gốc và mốc xét lại riêng. Nhắc vẫn hoạt động khi không có SSE. Ghi nhận người chuyển và máy cùng khoảng, không sinh người điều trị giả. Với kết quả tìm kiếm có giới hạn, chỉ hiển thị đúng nhánh của chế độ hiện tại. Dự báo ghi rõ phần đã tính và số khách chưa có chỉ định đầy đủ.

### [90A–96A tại quầy](../../../Docs/process/records.md#arch-review-q90-q96-20261217)

- EXE-09 lưu giờ thực tế và giờ ghi độc lập. Với báo muộn, kiểm cả dữ liệu tại thời điểm khai báo và quyền hiện tại. Xung đột phải giữ lịch thực tế để đối chiếu. Không phát lệnh bắt đầu trước khi đủ điều kiện. Mỗi lần tạm ngừng đóng khoảng máy chạy nhưng không tự giải phóng tài nguyên. Tiếp tục cần xác nhận chuyên môn gắn với đúng lần dừng, kiểm máy, người, thời gian và phiên bản, không tự cộng phút. Bàn giao đổi đoạn nhân viên trong cùng bước, cùng mã lần, không đổi người bằng cách ghi đè lịch sử.
- EXE-10 cho phép ghi rời và bắt đầu dọn trong một lệnh hoặc ghi sau. Giường chờ dọn vẫn bận. Mặc định người vừa làm dọn, trường hợp không có người vừa làm hoặc có sự cố thì Leader giao người trống, kiểm lại dưới khóa và lưu lý do. Nếu đổi người giữa lúc dọn, không tính khoảng chưa ai dọn. Xác nhận các đoạn cũ và cuối dùng chung điều kiện thời gian. Chỉ chốt buổi đủ điều kiện một lần.
- EXE-11 cho người có quyền đính chính giờ hoặc người đã chốt bằng phiên bản mới theo [ADR-0002](adr/0002-execution-segments-and-corrections.md), xem SEC-07. EXE-12 phát thông báo quá hạn chung ngay, gộp nhắc theo chu kỳ đến khi đã xác nhận thấy hoặc đã xử lý. Một sự kiện gắn bước và lần quá hạn, không gộp xác nhận các việc chưa chọn. Sử dụng giờ máy chủ, dựng lại việc còn hạn từ dữ liệu đã ghi khi mở lại. Không cần phiên riêng của KTV hoặc tiến trình nhắc bên ngoài Electron.

[Quyết định 17/12/2026](../../../Docs/process/records.md#arch-review-q103-q108-20261217). **Từ phiên sang báo cáo.** Trả tiến độ thực và thao tác theo quyền. EXE-11 tính tập ngày cũ và mới theo giờ kết thúc thủ thuật hiệu lực, chuyển cùng TransactionContext sang cổng audit để ghi nhắc cho RPT-04. Nếu giao dịch hỏng, mọi thay đổi cùng hủy. Chờ dọn, dừng máy và bàn giao còn mở vẫn chặn INT-16. Xác nhận đã thấy quá hạn không tính buổi.

## Risks / Trade-offs

EventEmitter không durable: heartbeat/snapshot phục hồi commit-publish gap. Thông báo âm thanh khi cửa sổ ở nền không bảo đảm delivery; banner luôn đủ. Interrupted bảo lưu không được cleanup cộng buổi.

## Migration Plan

OC-01..04 + SEC slice OC-06. Không có migration bảng mới; thêm flag/index phù hợp schema final theo manifest, không tạo duplicate ownership.

DB manifest là thứ tự thực thi, không chạy các SQL snippet nhóm theo owner từ đầu đến cuối. Kiểm PG18 thật theo AC, giữ baseline data/history khi upgrade. Chưa có Production để thực hiện migration/rollback; release recovery phải kiểm tra riêng theo rủi ro.

## Áp dụng Stitch 50–57 tại quầy

[43 khung đã rà](../../../Docs/design/stitch/12-oc05-review.md) dùng chung /board. Giữ mốc thực tế và phiên bản theo buổi. Chỉ gửi người thực hiện, mã đoạn và dữ liệu cần cho từng thao tác. Tên người ghi lấy từ phiên xác thực. Duyệt chuyển gắn với sự cố, giường đích và phiên bản trạm. Khi trạng thái đích thay đổi, xác nhận lại trước khi chuyển. Cập nhật chỉ định yêu cầu căn cứ, không bỏ phần đã bắt đầu, đang được tham chiếu hoặc có ghép cặp chưa đối chiếu.

GET /api/v1/dispatch/completed kiểm quyền đọc bảng và đính chính. Dữ liệu đối chiếu là các đoạn trực tiếp và giám sát đã chốt, dùng bản hiệu lực và giữ bản gốc. Tra cứu theo tên hoặc mã, tối đa 60 đoạn gần nhất. Kiểm phiên bản lần nữa trong giao dịch ghi. Nhắc việc dựa trên thời hạn đang mở và xác nhận bền vững theo bước. Node chỉ báo tín hiệu chung cho Electron khi đến mốc. X ẩn cửa sổ vào khay. Mở lại nạp mới tuyến được bảo vệ, nội dung đang nhập không được tự lưu. Thoát cần xác nhận riêng.

## Open Questions

[Review OC-05](../../../Docs/architecture/11-review-oc05.md) đã chốt 90A–96A. Đối chiếu cấu hình với CAT-09, INT-14 và DSP-18. Xem [review OC-06](../../../Docs/architecture/12-review-oc06.md). Theo dõi kiểm thử thực thi theo [từng đầu việc](tasks.md).

## Vị trí backend theo phương án B

Luồng thực thi tiếp tục thuộc clinical-operations, dùng domain/clinical và application/use-cases/treatments. Router đặt trong presentation/routers, kho ở infrastructure/repositories/clinical, dùng lại ngữ cảnh giao dịch. Không tạo cây tầng riêng cho từng màn hình. [Bản đồ mã nguồn](../../../Docs/architecture/03-backend-lld.md#1-cấu-trúc-và-dependency). SQL tập trung trong `src/backend/infrastructure/database/migrations` theo [manifest](../../../Docs/architecture/02-database-lld.md#4-manifest-migration-va-thu-tu-phu-thuoc).
