# Hợp đồng dữ liệu và chuyển trạng thái để review G3

Cập nhật 13/11/2026 theo [đối chiếu phạm vi v0.3](dispatch-scope-reconciliation.md): hướng tự điều phối thay manual-only; các chi tiết mới vẫn Draft, chưa G2/G3. Khi có khác biệt, đọc DSP/SIM và bảng impact trước mô tả v0.2 bên dưới. Chưa đóng schema/aggregate/transaction. DSP-06 bổ sung auto actor/idempotency và expected revisions; state names dưới đây vẫn là logical contract.

| Thuộc tính | Giá trị |
| --- | --- |
| ID / phiên bản | DATA-REQ-001 / 0.2 |
| Trạng thái | Logical contract Proposed; chưa ERD vật lý, schema, API hoặc ADR Accepted |
| Owner / ngày | Chủ dự án / 12/11/2026, Asia/Bangkok |
| Cơ sở | [Review mục 4/6](reviews/2026-11-12-ba-pm-review-source.txt), [mô hình v0.2](business-rules-and-model.md), DOCX mục 18.2/18.3, Q01–05/Q08 |

Phần này làm rõ đầu vào cho G3 theo lát cắt, không tự đóng blocker transaction ownership. Backend vẫn một modular monolith; **Bounded Context** và quyền sở hữu dưới đây là ứng viên. ID là định danh opaque ổn định; tên kiểu/trường không quyết định class/table hoặc endpoint. Domain/Application là TypeScript thuần, không phụ thuộc NestJS hoặc persistence libraries theo DEC-TECH-001.

## 1. Data dictionary logic

`R` là bắt buộc khi thực hiện thao tác được nêu; `O` là có thể thiếu; missing không tự thành 0/false. Thời điểm là instant có timezone/cách hiển thị xác định; khoảng [start,end) phải hợp lệ. Mã nguồn là text, không ép số; actor/revision/provenance áp cho mọi thay đổi có thẩm quyền.

| Record / trường chính | Kiểu logic / bắt buộc | Ràng buộc và chủ sở hữu ứng viên |
| --- | --- | --- |
| PatientRef: PatientRefId, SourceNamespace/SourcePatientCode, DisplayFields, VerificationStatus, Provenance | ID R; cặp mã nguồn O nhưng đi cùng nhau; field hiển thị theo quyền; trạng thái/nguồn R | Scheduling/intake ứng viên sở hữu tham chiếu; namespace+code duy nhất trong scope đã chốt. Chưa có source code dùng ID nội bộ, không tạo master HIS |
| Visit: VisitId, PatientRefId, SourceVisitKey, ArrivedAt, ReadyAt, IntakeStatus | ID/người bệnh/trạng thái R; mã nguồn/mốc thời gian O cho draft | Đủ trường theo use case trước Ready; không dùng upload time thành ReadyAt. Uniqueness key nguồn tách nhiều lượt hợp lệ cùng người bệnh |
| ClinicalOrderRef: OrderRefId, VisitId, SourceEvidence, SourceStatus, VerificationStatus, VerifiedBy/At, Revision | ID/liên kết/revision R; chứng cứ và xác minh R trước đủ điều kiện duyệt | Bản sao tham chiếu trạng thái nguồn, không tự cấp quyền chỉ định. “Không biết” khác revoked; thay đổi revision làm lộ lịch phụ thuộc |
| OrderLine: OrderLineId, OrderRefId, SourceLineKey, ProcedureVersionRef, Sequence/Quantity | ID/liên kết R; mapping R trước lịch, sequence/quantity khi nguồn yêu cầu | Không deduplicate chỉ bằng procedure code; nhiều dòng cùng thủ thuật có thể hợp lệ theo nguồn. Chốt lượng/lặp ở Q01/Q03 |
| ProcedureVersion: ProcedureId, VersionId, Steps, EffectiveFrom/To, Status, ContentRevision, ConfirmedBy/At | ID/nội dung/status R; hiệu lực/xác nhận R trước Active | Catalog ứng viên sở hữu; nội dung đã dùng bất biến, confirm gắn revision, effective interval không mơ hồ |
| StepDefinition: StepId, Kind, Duration, Requirements, Dependencies, ReleaseConditions | ID/kind R; duration/resource/dependency R khi step áp dụng | Missing không 0; N/A có lý do đúng quyền. Duration đơn vị phút/giây cần chốt nhất quán; kiểu quan hệ hỗ trợ chờ Q01 |
| Monitoring/BufferPolicy: PolicyVersion, Scope, EffectiveInterval, Parameters | Version/scope R; limit/nhịp/điều kiện R khi áp dụng; buffer type/resource/duration R | Catalog ứng viên; không tự dùng ví dụ làm trị số. Cấu hình đồng thời không thay điều kiện phải có mặt |
| Staff: StaffId, QualificationRefs, ShiftIntervals, UnavailabilityIntervals | ID/năng lực/khả dụng có hiệu lực R trước phân việc; ShiftIntervals là tham chiếu, ghi nhận nghỉ/vắng tùy thực tế | Workforce & Assets ứng viên; Staff khác Account. DEC-021: hết ca không tự sinh nghỉ/vắng; thiếu cutoff/overtime tùy chọn không là lỗi |
| Bed/Device: ResourceId, Kind, Capability, Capacity, Location, UnavailableIntervals, Revision | ID/kind/revision R; capacity/khả năng R trước giữ chỗ | Workforce & Assets; chỉ dùng capacity được xác nhận; không phải mọi máy đều một kênh hoặc mọi giường giống nhau |
| PlanRevision: PlanId, RevisionId, SessionId, Status, SourceRevisions, ApprovalOperationId, ApprovedBy/At | ID/revision/liên kết/status R; nguồn/xác nhận R trước Approved | Scheduling ứng viên; current revision đơn nghĩa. Định danh thao tác chống retry không phải cùng key cho mọi plan |
| StaffAssignment / ResourceReservation: AssignmentId/ReservationId, PlanRevisionId, StepRef, ResourceOrStaffId, Role/Purpose, Interval, Status | ID/liên kết/đối tượng/interval/status R | Scheduling ứng viên sở hữu giữ chỗ; phân công performer/monitor khác nhau. Không dùng navigation domain model xuyên context |
| SessionActual / StepActual: SessionId, TaskId, SourcePlanRevision, ActualStart/End, Status, Actor, Sequence, Revision | ID/liên kết/status/revision R; Start R khi running, End R khi done | Execution ứng viên sở hữu sự kiện actual; CompleteSession cần primary/mốc đáng tin cậy cho continuity. Chính sách sửa sai có version/lý do, chưa tự cho ghi đè |
| MonitorDuty / Handover: DutyId, StaffId, CoverageFrom/To, TaskRef, HandoverId, Recipient, AcceptanceAt | ID/người/task R khi active; kết thúc/nhận R khi handover/ended | Execution sở hữu trách nhiệm; không bỏ duty vì planned end, cùng lúc chỉ một trách nhiệm nhận được chỉ định rõ theo policy |
| ResourceRelease: ResourceId, ActualConditions, ConfirmedBy/At, EffectiveBufferEnd, Revision | Resource/điều kiện/revision R; từng xác nhận R khi release | Execution xác nhận actual, Scheduling ứng viên dùng contract cập nhật trạng thái giữ chỗ; chưa chốt cơ chế atomic qua context |
| BoardSnapshot / Notice: SnapshotId, Scope, DataAsOf, SourceRevisions; NoticeId, TriggerRevision, RecipientScope, State | ID/scope/cutoff/nguồn R; notice actor/time R khi acknowledge | Read model có độ mới và permission riêng; **Team Lead** xem nhiều trạng thái cùng lúc, không suy “rảnh” từ thiếu direct task |
| ReportRun / ExportManifest: ReportId, DefinitionVersion, Scope, Cutoff, Watermark, Coverage, ExportId/Checksum/Status | Run/source/cutoff R; export fields R nếu scope được duyệt | Analytics ứng viên; RPT-04/05 Candidate, không tạo persistence/export implementation ở bước này |

## 2. Cardinality cần giữ khi review

| Quan hệ | Số lượng đề xuất / điều kiện |
| --- | --- |
| PatientRef -> Visit | 1 -> 0..N; mỗi Visit thuộc đúng 1 PatientRef đã chọn trước duyệt |
| Visit -> ClinicalOrderRef | 1 -> 0..N trong draft; tối thiểu 1 tham chiếu có hiệu lực cho phần được chỉ định trước lịch; không mặc định mọi session dùng mọi order |
| ClinicalOrderRef -> OrderLine | 1 -> 1..N khi intake complete; mỗi dòng có identity riêng |
| Visit -> TreatmentSession | 1 -> 0..N; session có đúng 1 visit; quy tắc nhiều phiên/ngày cần Q03/Q05 |
| Procedure -> ProcedureVersion -> StepDefinition | 1 -> 1..N versions; mỗi version đủ điều kiện có 1..N steps; snapshot/version tham chiếu không đổi ngầm |
| OrderLine -> SessionProcedure | Có thể chưa phân vào session ở draft; mapping số lần/số lượng phải chốt trước code, không tự chọn 1–1 hoặc N–N |
| Session -> PlanRevision | Session có 0..N revision lịch, chỉ một revision current; current không tự có nghĩa Approved |
| PlanRevision -> Assignment/Reservation | 1 -> 0..N khi draft, tập đầy đủ theo requirements khi approved; cùng resource có nhiều interval hợp lệ không overlap độc quyền |
| SessionProcedure -> StepActual | 1 -> 0..N trước execution; số bước phải khớp snapshot áp dụng khi chạy |
| StepActual -> StaffAssignment/MonitorDuty | 0..N tùy loại bước; không bắt primary thực hiện tất cả steps |
| Staff -> Account | Staff có thể chưa có account; Account có thể không gắn Staff; cardinality nhiều account cho một Staff cần Q02, chưa tự cho phép |
| Session -> Primary | 0..1 trước phân công; phải có primary hợp lệ và CompletedAt đáng tin cậy trước coi history hoàn tất đủ dữ liệu |
| Resource -> actual/reservations | 1 -> nhiều interval; overlap có điều kiện phải theo capacity và policy, không một flag global |

## 3. Chuyển trạng thái chi tiết tối thiểu

Các transition là đề xuất, đủ để làm rõ luồng sắp thiết kế. “Đúng quyền” phải qua ma trận thao tác và scope, không chỉ tên role. Retry cùng operation/content trả kết quả cũ; stale revision hoặc operation cùng key khác nội dung bị từ chối. Không dùng complete/release như thao tác sửa lỗi mặc định.

| Đối tượng / chuyển | Actor đề xuất | Guard | Kết quả / lỗi cần quan sát |
| --- | --- | --- | --- |
| Intake DRAFT -> READY_FOR_PLANNING | Người xác nhận intake có quyền | Định danh, tham chiếu, mapping và xác minh đủ; config cho phần lập lịch được đánh giá riêng | Ghi provenance/revision; thiếu dữ liệu giữ draft và nêu lỗi, không tạo giữ chỗ |
| Intake READY -> NEEDS_REVIEW | Người đối chiếu nguồn có quyền / thay đổi nguồn được xác thực | Có revision nguồn mới liên quan | Nêu lịch/việc bị ảnh hưởng; chặn duyệt/start từ dữ liệu không còn hợp lệ |
| Version DRAFT -> CLINICAL_CONFIRMED | Medical Lead | Nội dung cụ thể đủ cấu trúc, actor có quyền xác nhận | Lưu confirmer/content revision; không tự kích hoạt |
| Version CONFIRMED -> ACTIVE | Người có quyền áp dụng | Đúng revision, hiệu lực/scope không mơ hồ, đủ xác nhận | Version dùng được từ hiệu lực; thay đổi nội dung yêu cầu version/xác nhận mới |
| Plan DRAFT -> APPROVED | Team Lead có quyền hoặc system actor theo auto policy được cấp | Intake/config/eligibility/duty/reservation/actual hiện hành đủ; revision current | Ghi toàn bộ hoặc không ghi; conflict không để partial holds |
| Plan APPROVED -> SUPERSEDED | Lead hoặc auto reevaluation trong scope được cấp | Chỉ phần chưa chạy được thay; replacement hợp lệ | Thay tập giữ chỗ/current revision nhất quán; failed giữ plan cũ |
| Plan chưa chạy -> CANCELLED | Lead có quyền hủy | Không hủy nhầm running tasks; lý do rõ | Hủy phần được phép, release planned holds liên quan, không xóa actual |
| Step PENDING -> RUNNING | Practitioner được phân công | Plan/order/config/quyền hiện hành hợp lệ, predecessors/resource actual đủ | ActualStart/actor; thiếu điều kiện từ chối, không dùng board stale làm nguồn quyết định |
| Step RUNNING -> DONE | Người có quyền xác nhận bước | Đúng công việc, actual timestamps hợp lệ, điều kiện kết thúc của bước đủ | Ghi actual end; không tự complete session hoặc cleanup chưa làm |
| Step RUNNING -> PAUSED / INTERRUPTED | Người có quyền xử lý | Lý do và phạm vi ảnh hưởng rõ | Giữ actual/duty/resource bị chiếm tới khi có quyết định hợp lệ; resume/stop tiếp theo cần SOP Q05 |
| Session IN_PROGRESS -> COMPLETED | Người được giao quyền hoàn tất | Tất cả bước bắt buộc và kết thúc duty đủ; primary/completed time đáng tin cậy | Có history cho continuity; tài nguyên cần cleanup vẫn chưa available |
| Duty ACTIVE -> HANDED_OVER | Người giao/nhận theo policy | Bên nhận đủ điều kiện và xác nhận, mốc chuyển rõ | Đổi trách nhiệm từ mốc hợp lệ; pending/rejected vẫn giữ người chịu trách nhiệm trước đó |
| Resource CLEANING -> AVAILABLE | Người xác nhận theo quyền | Đủ cleanup/closeout và hết buffer áp dụng | Cập nhật contract readiness revision; không giải phóng tài nguyên khác chưa đủ điều kiện |
| Notice ACTIVE -> ACKNOWLEDGED | Người nhận có quyền | Trigger còn đúng scope và revision | Ghi đã nhận biết; không Done hoặc release; resolve do nguồn nghiệp vụ |

CANCELLED/INCIDENT/SUSPENDED/resume cụ thể của session, backdating/correction actual và quyền làm thay còn Q05; không đóng bằng bảng này. Mọi transition mới phải nêu guard/side effects/failure/retry trước code.

## 4. Chủ giao dịch và nhất quán cần quyết định ở G3

Phương án ứng viên: Scheduling & Dispatch là chủ lệnh duyệt/thay lịch và tập reservation; Execution & Safety là chủ actual/duty/release confirmations; Workforce & Assets sở hữu eligibility/downtime, Catalog sở hữu version đã xác nhận. Context chỉ trao hợp đồng ID/revision/interval và kết quả, không ghi thẳng bảng/persistence adapter của nhau.

| Điểm phải chốt | Phương án/kiểm chứng cần làm trước code | Trạng thái |
| --- | --- | --- |
| Atomic booking | Chọn aggregate/transaction giữ toàn bộ tập resource/staff/plan revision, database guard và idempotency keys; test tranh chấp/rollback thật | Open Q08; chưa chọn constraint hoặc khóa cụ thể |
| Eligibility/config thay lúc duyệt | Chọn revision/validation token và ordering/recheck/locking protocol có thể chứng minh không ghi từ snapshot đã vô hiệu | Open; in-process call không tự bảo đảm serializable |
| Actual overrun/start/release so với booking | Phân định nguồn authoritative và cơ chế update/lease/gate khiến khoảng đang dùng không bị coi available trong khoảng chuyển giao | Open; không cho gap giữa event và read model thành quyền nhận ca |
| Ownership khác so với một transaction dễ dùng | So sánh hợp đồng trong tiến trình, thay boundary phù hợp invariant hoặc cơ chế phối hợp có recovery; ADR nếu quyết định đáng kể | Proposed alternatives; không âm thầm dùng transaction xuyên mọi schema |
| Board/report nguồn trễ | Xác định watermark/cursor, freshness/read-your-writes, catch-up và quyền; thao tác ghi truy lại authoritative source | Open Q08; không sử dụng read model stale như validator |

Đầu ra G3 cần có ERD vật lý/schema/persistence adapter, aggregate/invariant, API/error/permission contracts và UI state cho lát cắt; design concurrency với PostgreSQL integration cases; ADR thật khi đạt ngưỡng đáng kể. Bảng logical contract này bổ sung căn cứ review nhưng chưa thay các đầu ra đó, không mở task entity/API thiếu ownership.

## Bổ sung contract v0.3 cần review

Attendance phải phân biệt hẹn/có mặt/vắng và thời điểm sẵn sàng. Điều kiện khám đầu tham chiếu liệu trình/ngày đầu, trạng thái và actor xác nhận; một bàn/5 phút là dữ kiện mô phỏng, không tự sinh hồ sơ khám. ResourceConfig có EffectiveFrom/Revision và stop-new-admissions/drain giữ running. DispatchProposal/CommitRequest có profile/policy/objective version, snapshot source revisions, operation/event ID và quyền/system actor; mỗi allocation liên đúng task và mọi resource claims. SimulationRun có dataset/seed/input hash, assumptions/budget, output validator và metrics. Các tên field là đề xuất, cardinality/ownership và commit protocol chốt tại D-DATA/D-BOUND, không tạo bảng theo tên DTO.
