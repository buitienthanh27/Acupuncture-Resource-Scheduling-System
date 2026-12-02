# Business Rules và mô hình nghiệp vụ MVP

Cập nhật 13/11/2026 theo [đối chiếu phạm vi v0.3](dispatch-scope-reconciliation.md): hướng tự điều phối thay manual-only; các chi tiết mới vẫn Draft, chưa G2/G3. Khi có khác biệt, đọc DSP/SIM và bảng impact trước mô tả v0.2 bên dưới.

| Thuộc tính | Giá trị |
| --- | --- |
| ID / phiên bản | BRM-CLINICFLOW-001 / 0.3 |
| Trạng thái | Draft for review; mô hình và ownership ứng viên, chưa là G3 |
| Owner / ngày ghi | Chủ dự án / 12/11/2026, Asia/Bangkok |
| Cơ sở | [Discovery mục 4–8, 13–18](../discovery/overview.md), [backlog và source locators](product-backlog.md#2-nguồn-quy-ước), DEC-PRODUCT-001–010 |

## 1. Ngôn ngữ và phạm vi mô hình

Tái sử dụng [glossary nghiệp vụ](../../glossary/business.md). **Lượt đến (Visit)** là lần tiếp nhận; **Lượt điều trị (TreatmentSession)** là phiên điều phối/thực hiện và tham chiếu continuity. Người bệnh có thể có nhiều lượt hợp lệ. **Y lệnh tham chiếu (ClinicalOrderRef)** dẫn tới chỉ định có thẩm quyền bên ngoài ClinicFlow; tài khoản nhập liệu hoặc duyệt lịch không được vì thế mà tự ra chỉ định.

**Thủ thuật (Procedure)** có **Phiên bản thủ thuật (ProcedureVersion)**; **Công đoạn (ProcedureStep)** mô tả thứ tự, thời lượng, vai trò/kỹ năng và tài nguyên. **Giám sát (Monitor Duty)**, **Kết thúc thủ thuật (Closeout)** và **Thời gian đệm (Buffer)** có ý nghĩa riêng. **Giữ chỗ tài nguyên (ResourceReservation)** khác phân công nhân viên và khác trạng thái actual đang chiếm dụng.

Rules dưới đây là hợp đồng đề xuất để review; cột cơ sở phân biệt hướng đã chốt với chi tiết mới. Không ghi Confirmed cho toàn bộ rule chỉ vì có DEC liên quan. Không có trị số/SOP thực tế nào được tự phê duyệt bởi mô hình này.

## 2. Business Rules

| ID | Quy tắc đề xuất có thể kiểm chứng | Cơ sở / mức xác nhận | Story / nhóm AC chính |
| --- | --- | --- | --- |
| BR-01 | Chỉ dùng chỉ định tham chiếu đã được xác minh theo quyền/quy trình nguồn cho lập lịch đủ điều kiện và thực hiện; thiếu/hủy/không rõ hiệu lực phải được báo, không tự sinh chỉ định | S-INT; DISC-R01; detail Proposed | INT-01/04, EXE-01 |
| BR-02 | Thêm thủ thuật bằng cấu hình trong tập kiểu bước/nhu cầu tài nguyên được hỗ trợ; không cố định ba tên thủ thuật ban đầu | S-CAT; DISC-R02; hướng đã có trong nguồn | CAT-01 |
| BR-03 | Thiếu giá trị bắt buộc khác với 0 và khác N/A có lý do; bản nháp được lưu thiếu nhưng không đủ điều kiện kích hoạt/duyệt lịch phụ thuộc giá trị thiếu | DEC-004/005/006 và discovery mục 15/17; detail Proposed | CAT-01/03, SCH-02 |
| BR-04 | Quyền xác nhận chuyên môn của Medical Lead khác quyền lập/duyệt lịch của Team Lead; cùng tài khoản có thể được giao cả hai, không tự có quyền từ Admin/Owner | DEC-007 chốt hướng | CAT-02, IAM-02 |
| BR-05 | Xác nhận gắn đúng version/nội dung; bản đã dùng không sửa ngầm; bản mới không kế thừa xác nhận, lịch cũ giữ version/snapshot và lịch bị ảnh hưởng được nêu để review | S-CAT; DISC-R09; detail Proposed | CAT-02, SCH-03 |
| BR-06 | Khi máy chạy, nhân viên có thể làm việc khác nhưng nghĩa vụ giám sát theo policy áp dụng vẫn tồn tại. Nếu policy có numerical limit/nhịp theo dõi thì phải kiểm; missing không là vô hạn, 0 cấm duty mới trong policy đó. ResourceFeasibleOnly có thể không mô hình numerical capacity nhưng phải khai giới hạn, không là phê duyệt vận hành thật | DEC-004, DEC-012/015; DSP-09; trị số/SOP thật Unknown | CAT-03, SCH-02, EXE-03, DSP-01 |
| BR-07 | Chuẩn bị/closeout/vệ sinh có điều kiện, người, thời lượng và tài nguyên rõ; hoàn tất điều trị không tự xác nhận vệ sinh hoặc giải phóng mọi tài nguyên | DEC-005; detail Proposed | CAT-03, EXE-02 |
| BR-08 | Buffer áp theo loại chuyển tiếp và tài nguyên; DEC-019 đề xuất 1 phút giữa thủ thuật cùng người bệnh, 2 phút đổi người trên giường, không mặc định khóa staff. Scope còn chờ xác nhận khi chốt policy; quan hệ vệ sinh/closeout/movement phải rõ, không tự cộng/chồng hoặc coi bằng 0 | DEC-006/019; DSP-04; detail Proposed | CAT-03, SCH-02, DSP-01 |
| BR-09 | Phân công xét khả dụng thực tế, nghỉ/vắng đã ghi nhận và năng lực có hiệu lực phủ khoảng được giao. Ca tham chiếu không tự tạo mốc nghỉ/ngừng nhận; cutoff/overtime không có không là thiếu cấu hình. Ghi nhận nghỉ của một người không chặn cả cơ sở | S-RES; DEC-021 sửa hướng; detail Proposed | RES-01, SCH-02/06, DSP-08 |
| BR-10 | Tài nguyên bị khóa/hỏng/bảo trì không nhận phân công mới trong khoảng ảnh hưởng; thay đổi phải lộ lịch chịu tác động và giữ dấu vết | S-RES/S-EXE; Proposed | RES-02, EXE-04 |
| BR-11 | Một nhân viên không nhận hai việc trực tiếp chồng nhau; giường/máy độc quyền không giữ chỗ/chiếm dụng chồng nhau; capacity nhiều kênh chỉ dùng nếu được mô hình và xác nhận | S-SCH; DISC-R03/04; Proposed | RES-02, SCH-02/03 |
| BR-12 | Nhận diện bằng ID nội bộ ổn định và mã nguồn kèm namespace khi có; không ghép người/lượt chỉ từ tên, không biến mã nội bộ thành mã HIS hoặc cắt số 0 đầu | DEC-003; discovery mục 14 Proposed | INT-01/03, CON-01 |
| BR-13 | Cả nhập tay và Excel dùng chung trường bắt buộc, mapping, quyền và quy tắc xác minh; mã/thời gian mơ hồ hoặc ô công thức ở trường nhập phải báo lỗi, không tự đoán hoặc thực thi | DEC-003 chốt hai kênh; detail Proposed | INT-01/02 |
| BR-14 | Preview chưa tiếp nhận; một nhóm lượt cùng các dòng chỉ định được ghi đầy đủ hoặc không ghi nhóm đó; nhóm khác hợp lệ có thể xác nhận riêng và được báo kết quả từng nhóm | Discovery mục 14 Proposed | INT-02 |
| BR-15 | Cùng khóa nguồn và nội dung đã tiếp nhận trả kết quả đã tồn tại; nội dung khác báo xung đột, không ghi đè; nhận đồng thời hoặc qua hai kênh không tạo bản trùng | Discovery mục 14 Proposed | INT-03 |
| BR-16 | Trước duyệt và bắt đầu phải kiểm tra hiệu lực đầu vào/quyền/config liên quan; thay đổi y lệnh/nguồn lực làm lộ lịch bị ảnh hưởng, không mặc định bản nhập cũ còn đúng mãi | S-INT/S-EXE; Proposed | INT-04, SCH-03, EXE-01 |
| BR-17 | Khoảng thời gian đề xuất là nửa mở [start,end), end phải sau start; sát đầu-cuối không overlap nhưng vẫn xét buffer; planned khác actual, lưu mốc thời gian có định danh múi giờ hiển thị | DOCX mục 18.3; Proposed | SCH-01/02, EXE-01 |
| BR-18 | Chỉ xếp trong thứ tự/quan hệ đồng thời được chỉ định/config cho phép. Có thể đổi thứ tự, giữ cùng giường và staff chuyển giường; không suy cho phép Cứu đồng thời máy khi điều kiện chưa xác nhận hoặc bỏ bước để tăng score | DEC-015/017; DSP-03; detail Proposed | SCH-01/02, DSP-01 |
| BR-19 | Mỗi thao tác kiểm tra định danh, quyền hiện hành, phạm vi và đối tượng ở backend; giao diện/role do client gửi không cấp quyền; thu hồi có hiệu lực chặn lệnh mới phụ thuộc quyền đó | DEC-007; detail Proposed | IAM-01/02, EXE-01/03 |
| BR-20 | Giao/duyệt chỉ trong quyền và policy hiện hành: auto có system actor/scope được cấp, manual có người được phép. Không cần Lead duyệt từng lần auto; trước ghi kiểm snapshot/revisions và toàn bộ constraint, ghi assignment/reservations all-or-none | DEC-012; DSP-05/06; permission/transaction Proposed, Q02/Q08 | SCH-03/04, DSP-01 |
| BR-21 | Lịch cạnh tranh cùng tài nguyên được phân xử nhất quán; chỉ một phương án xung đột được chấp nhận; phương án còn lại nhận conflict và phải kiểm tra lại | S-SCH; DISC-R04; Proposed | SCH-03 |
| BR-22 | Lệnh duyệt lặp cùng định danh/nội dung không tạo lịch/giữ chỗ mới; cùng định danh khác nội dung bị từ chối; request cũ không ghi đè revision mới | Discovery mục 16; Proposed | SCH-03/04 |
| BR-23 | Nhân viên cũ là primary của phiên COMPLETED gần nhất trước cutoff tra cứu, theo actual completed time; phân xử cùng mốc bằng khóa ổn định; thiếu primary không fallback ngầm phiên cũ hơn, lịch sử không đọc được khác không có lịch sử | DEC-002 chốt định nghĩa; query detail Proposed | CON-01, RPT-03 |
| BR-24 | Continuity chỉ gợi ý; không tự giữ lượt/giữ chỗ hoặc duyệt để chờ người cũ; Lead chọn người khác hoặc chờ vẫn qua kiểm tra lịch bình thường | DEC-008 chốt hướng | CON-02 |
| BR-25 | Không tự dời/hủy công việc đang chạy để sửa lịch; phần chưa bắt đầu được sửa bằng revision có kiểm tra; gián đoạn là sự kiện có quyền/lý do, không xóa actual đã xảy ra | S-SCH/S-EXE; detail Proposed | SCH-04, EXE-04 |
| BR-26 | Hết timer không tự Done/release; actual duty còn mở vẫn tính sau planned end; complete/handover phải do người có quyền xác nhận và lệnh lặp không nhân đôi sự kiện | S-EXE; DEC-004/005; detail Proposed | EXE-01/02/03/04 |
| BR-27 | KPI dùng actual và định nghĩa/cửa sổ/mẫu số xác định; thiếu dữ liệu hoặc mẫu số 0 thể hiện N/A/độ bao phủ, không thay planned thành actual hoặc trộn dữ liệu giả với thực tế | S-RPT; DISC-R07; detail Proposed | RPT-01/02/03 |
| BR-28 | Ghi actor thực tế, thao tác, đối tượng/version/revision, thời điểm, kết quả và lý do khi cần; lịch sử không bị sửa/xóa ngầm qua use case thường; log/export không sao chép secret/dữ liệu thừa | S-IAM; DISC-R08/09/11; detail Proposed | IAM-03 |
| BR-29 | Trước phân công phải chọn đúng PatientRef/Visit và y lệnh tham chiếu đủ điều kiện. Tạo tham chiếu nội bộ không tạo master patient trong HIS; kết quả tìm nhiều/xung đột hoặc chưa đối chiếu không tự chọn/ghép | DEC-003; review mục 5B; detail Proposed | INT-05 |
| BR-30 | Board phân biệt direct work, nghĩa vụ giám sát, actual chiếm dụng và planned; công bố độ mới/scope nguồn. Lỗi hoặc snapshot cũ không biến thành mọi nguồn lực rảnh; lệnh ghi kiểm tra lại authoritative state | Review mục 5A; detail Proposed | SCH-05 |
| BR-31 | Nhắc việc có trigger/version/recipient được phép, không nhân bản theo refresh. Acknowledge khác xử lý xong; thông báo không tự Done/release hoặc thay SOP; đổi nguồn/duty phải cập nhật nhắc đúng người | Review mục 4/5A; detail Proposed | EXE-05 |
| BR-32 | Bản đối soát/xuất phải gắn report definition, scope, cutoff/watermark, coverage và actor; dữ liệu đến muộn tạo bản mới. Kiểm quyền lúc tạo/tải, không cắt dòng ngầm hoặc coi xuất thành công là chứng nhận tuân thủ | Review mục 5C; Candidate theo người dùng, chưa Must-MVP | RPT-04/05 |

## 3. Actor và quyền đề xuất

Hai quyền xác nhận chuyên môn và duyệt lịch đã chốt theo DEC-007. Phần mở rộng bên dưới là proposal để giải quyết REQ-Q02; phải được duyệt trước implementation IAM. Dùng quyền thao tác riêng thay vì mặc định một role có mọi quyền. Vai trò được giao trong phạm vi một cơ sở thử nghiệm; phạm vi triển khai thật còn cần xác nhận.

| Thao tác | Vai trò được đề xuất | Điều kiện và giới hạn |
| --- | --- | --- |
| Tạo/khóa tài khoản, cấp/thu hồi role | Admin được ủy quyền | Bootstrap tài khoản đầu tiên và cơ chế xác thực cần design; không tự cấp thẩm quyền chuyên môn |
| Soạn config nháp | Medical Lead; người khác được cấp quyền soạn riêng | Soạn không đồng nghĩa được xác nhận hoặc kích hoạt |
| Xác nhận nội dung chuyên môn | Medical Lead | Đúng version/nội dung, theo DEC-007 |
| Kích hoạt/retire version | Medical Lead với quyền áp dụng riêng | Đề xuất để review; đủ cấu trúc, hiệu lực và xác nhận; phải chỉ ra ảnh hưởng lịch |
| Quản lý ca/vắng mặt/giường/máy | Team Lead có quyền quản lý tương ứng | Năng lực chuyên môn do Medical Lead/người được ủy quyền xác nhận |
| Nhập tay/preview/xác nhận Excel | Front Desk hoặc Team Lead được cấp quyền intake | Không tự có quyền xác minh y lệnh hoặc chỉ định |
| Xác minh tham chiếu và ghi nhận nguồn đổi/hủy | Medical Lead hoặc người được cơ sở ủy quyền đối chiếu | Chỉ ghi trạng thái/chứng cứ nguồn, không tạo y lệnh trong ClinicFlow |
| Lập/duyệt/sửa lịch | Team Lead | Kiểm tra đúng revision, dữ liệu và phạm vi; không vượt hard constraints |
| Start/complete công đoạn | Practitioner được phân công và đủ quyền thao tác | Đúng trạng thái; trường hợp Lead làm thay cần quyền riêng, không mặc định |
| Xác nhận vệ sinh/bàn giao duty | Người được giao công việc và quyền xác nhận tương ứng | Bên nhận bàn giao đủ điều kiện và xác nhận; duty cũ không mất trước chuyển giao hợp lệ |
| Xem báo cáo tổng hợp | Owner; Team Lead trong phạm vi vận hành | Không mặc định tên/chẩn đoán; dữ liệu cá nhân chỉ khi được phép và cần cho công việc |
| Xem audit/xuất dữ liệu | Quyền riêng do Owner ủy quyền | Không tự mở cho mọi Owner/Admin; export yêu cầu scope/fields và audit |

Kết hợp vai trò cộng những quyền thực sự được giao, không bỏ qua điều kiện dữ liệu. Một người xác nhận config và duyệt lịch được ghi đúng một actor qua hai thao tác; không mô tả thành review độc lập của hai người.

## 4. Dữ liệu nghiệp vụ tối thiểu cần review

Đây là logical model, không phải schema PostgreSQL, persistence model hoặc danh sách packages. Primary của session khác người thực hiện từng bước và khác người giám sát. User account có thể không gắn với Practitioner; người bệnh ngoài ClinicFlow vẫn do hệ thống/hồ sơ nguồn sở hữu.

| Khái niệm | Thuộc tính/quan hệ cần có để kiểm chứng | Ownership ứng viên / điểm mở |
| --- | --- | --- |
| PatientRef / Visit | ID nội bộ; namespace + mã nguồn nếu có; thông tin hiển thị tối thiểu; ReadyAt và provenance | Intake thuộc Scheduling ứng viên; Q03/Q08 |
| ClinicalOrderRef / dòng chỉ định | ID/chứng cứ nguồn; trạng thái xác minh/hiệu lực; thủ thuật được mapping, số lần/thứ tự nếu nguồn có; người đối chiếu | Chỉ dẫn chiếu; không sở hữu chẩn đoán/y lệnh gốc |
| Procedure / version / steps | Mã, loại bước, thứ tự/quan hệ hỗ trợ, duration/đơn vị, nhu cầu tài nguyên/kỹ năng; approval/effective/version | Procedure Catalog; config unknown khác N/A |
| Policy giám sát/buffer | Giới hạn đồng thời, nhịp/khả năng đáp ứng, bước closeout/vệ sinh, scope tài nguyên, hiệu lực và revision | Catalog ứng viên; Q01/Q04/Q08 |
| Staff / qualifications / shifts | ID, kỹ năng/phạm vi có hiệu lực, ca/nghỉ/vắng, khoảng ngừng hoạt động | Workforce & Assets; Staff không đồng nhất account |
| Bed / Device | ID, loại/capability, vị trí/quan hệ khi cần, capacity, hiệu lực, drain/maintenance/unavailable intervals | Workforce & Assets; 9 giường ban đầu, số máy và staff độc lập |
| Plan / revision / assignment | Visit/session, primary mới, từng bước/interval/performer/monitor, version nguồn/config, actor/policy auto hoặc người duyệt thủ công và kết quả | Scheduling & Dispatch; aggregate/transaction cần G3 |
| ResourceReservation | Resource ID, interval, purpose, plan revision, trạng thái và actor | Scheduling ứng viên là chủ giữ chỗ; cách phối hợp actual cần Q08 |
| Session / step actual / monitoring / release | Mốc actual, người thực hiện/xác nhận, trạng thái, bàn giao, lý do gián đoạn, từng điều kiện giải phóng | Execution & Safety; nguồn actual cho continuity/report |
| Audit / KPI read model | Correlation, actor/action/object/revision/result; định nghĩa KPI và thời điểm dữ liệu | Audit ghi tại chủ lệnh qua contract; Analytics đọc tổng hợp; placement chưa Accepted |
| Account / quyền | ID ổn định, hiệu lực/quyền/scope; liên kết Staff tùy chọn | Chưa chọn identity module/provider; Q02/Q08 |

Đề xuất **Phiên bản thủ thuật (ProcedureVersion)** hỗ trợ bước trực tiếp, máy, duty giám sát, closeout và turnover cùng tham số đã định nghĩa; thêm kiểu bước/chủng tài nguyên/hàm điều kiện ngoài tập hỗ trợ là change có impact. Không hứa cấu hình tùy ý có thể thực thi mọi SOP mà không phát triển thêm. Danh sách trường/kiểu bước và khả năng tổ hợp tối thiểu cần REQ-Q01/Q04; không tự quyết định loại kết hợp lâm sàng.

## 5. Workflow và vòng đời đề xuất

```mermaid
flowchart TD
  Input["Nhập tay hoặc preview Excel"] --> Draft["Nháp tiếp nhận / lỗi cần đối chiếu"]
  Draft -->|"Đủ nguồn, có mặt và điều kiện khám đầu"| Ready["Lượt đủ điều kiện điều phối"]
  Config["Version cấu hình được phép áp dụng + nguồn lực"] --> Plan["Dispatch chọn việc; manual fallback có quyền"]
  Ready --> Plan
  Plan --> Check["Kiểm tra ràng buộc và revision hiện hành"]
  Check -->|"Thiếu / xung đột"| Plan
  Check -->|"Auto policy hoặc manual: giữ chỗ toàn bộ"| Approved["Phân công được chấp nhận"]
  Approved --> Start["Nhân viên đủ quyền xác nhận bắt đầu"]
  Start --> Actual["Thao tác / giám sát / actual"]
  Actual --> Closeout["Xác nhận công đoạn kết thúc"]
  Closeout --> Completed["Phiên COMPLETED khi đủ điều kiện"]
  Closeout --> Cleanup["Vệ sinh / buffer / giải phóng từng tài nguyên"]
  Completed --> Report["Continuity và báo cáo từ actual"]
  Cleanup --> Available["Tài nguyên sẵn sàng khi đủ điều kiện riêng"]
```

- Sơ đồ mô tả hệ thống tương lai theo Mermaid nhẹ đã chọn, không là chứng cứ workflow đã chạy.
- Một phiên có thể hoàn tất trước khi mọi tài nguyên hết vệ sinh/buffer; kết thúc duty giám sát phải thỏa điều kiện riêng.
- Phương án nháp không giữ chỗ. Giữ chỗ cạnh tranh được phân xử tại duyệt, không dựa vào ảnh availability đã đọc trước.
- SOP và các nhánh gián đoạn thực tế còn mở; hoàn tất bản giả lập nội bộ không xác nhận vận hành phòng khám.

| Đối tượng | Chuyển trạng thái tối thiểu đề xuất | Điều kiện / nhánh chưa chốt |
| --- | --- | --- |
| Tiếp nhận | DRAFT -> READY_FOR_PLANNING | Đủ tham chiếu/xác minh/config cần thiết; có thể quay về NEEDS_REVIEW khi nguồn đổi; Q03 |
| Version | DRAFT -> CLINICAL_CONFIRMED -> ACTIVE -> RETIRED | Đổi nội dung sau xác nhận phải tạo/review version; retire không xóa lịch sử; Q01/Q02 |
| Plan revision | DRAFT -> APPROVED -> SUPERSEDED hoặc CANCELLED | Chỉ sửa phần chưa chạy, giữ chỗ được thay atomically sau kiểm tra; một current revision xác định; Q05/Q08 |
| Session | WAITING -> READY -> IN_PROGRESS -> COMPLETED | READY không là APPROVED plan; cần plan hợp lệ trước start. SUSPENDED/CANCELLED/INCIDENT cần quyền/lý do và bảo toàn actual; Q05 |
| Step | PENDING -> RUNNING -> DONE | Không complete bước chưa start; pause/resume/cancel theo transition được duyệt, không tự SKIPPED bước bắt buộc; Q05 |
| Resource | AVAILABLE / RESERVED / OCCUPIED / CLEANING / UNAVAILABLE; drain chặn nhận mới | Nhìn theo thời gian; drain giữ occupied/running chứ không thay bằng rảnh. Không dùng một flag tĩnh thay reservation/actual; Q04/Q08 |
| Duty giám sát | ASSIGNED -> ACTIVE -> HANDED_OVER hoặc ENDED | Bàn giao đổi người sau xác nhận nhận hợp lệ; hết planned end không ENDED; Q04/Q05 |

Các tên là đề xuất ngôn ngữ trạng thái, chưa là enum/API contract. Cần bảng transition chi tiết với actor, điều kiện, side effects và lỗi trong design của change tương ứng.

## 6. Nhất quán và xử lý ngoại lệ cần thiết kế

Tại duyệt, phải đọc đúng version/revision của intake, config, nguồn lực và nghĩa vụ/reservation liên quan; kiểm tra đủ quyền và điều kiện; bảo đảm tất cả phân công/giữ chỗ của lệnh được chấp nhận hoặc không có. Dữ liệu nguồn thay trong lúc duyệt phải được phát hiện hoặc phân xử bằng cơ chế nhất quán được review. PostgreSQL là kiểm tra bắt buộc cho tranh chấp, rollback và idempotency, không suy ra tính đúng từ một lần đọc rồi ghi.

Chưa chọn transaction chung xuyên context, distributed transaction, event bus hoặc outbox. G3 cần giải quyết: chủ invariant booking; cách xác nhận snapshot/availability vẫn còn hiệu lực; thay đổi asset/config và start/overrun tác động thế nào tới reservation; lỗi sau commit và đồng bộ read model. Không dùng in-process contract như một bảo đảm tự động atomic.

| Ngoại lệ | Hành vi tối thiểu đề xuất | Chưa tự làm |
| --- | --- | --- |
| Mất phản hồi khi duyệt/import | Tra cứu hoặc thử lại theo định danh thao tác, giữ kết quả nhất quán | Không báo thất bại chắc chắn khi chưa biết commit; không tạo mới vì người dùng bấm lại |
| Hai Lead duyệt / revision cũ | Chỉ một phương án cạnh tranh hợp lệ; trả conflict/revision và cho kiểm tra lại | Không giữ chỗ một phần hoặc last-write-wins |
| Nguồn đổi/hủy trước start | Đánh dấu cần review, chặn bắt đầu từ bản không còn hợp lệ | Không âm thầm đổi chỉ định |
| Nguồn đổi/hủy trong ca | Báo cho người phụ trách có quyền, ghi sự kiện và áp dụng quy trình gián đoạn được chốt | Không tự đưa hướng xử trí chuyên môn hoặc xóa actual |
| Quá planned end / duty chưa bàn giao | Giữ nghĩa vụ/chiếm dụng thực tế; nêu lịch tương lai bị ảnh hưởng và Lead xử lý | Không tự giải phóng/complete hoặc optimizer toàn cục |
| Máy hỏng / nhân viên vắng | Khóa khả năng nhận việc mới liên quan, hiện lịch ảnh hưởng, sửa phần chưa chạy qua kiểm tra | Không dời ca đang chạy như việc chưa bắt đầu |
| Thay config đang dùng | Giữ snapshot/history, chỉ ra phần cần xem lại trước áp dụng | Không sửa duration/approval lịch cũ ngầm |

## 7. Ranh giới hệ thống và ownership ứng viên

```mermaid
flowchart LR
  Source["HIS / hồ sơ và y lệnh nguồn bên ngoài"] -->|"Tham chiếu nhập tay / Excel"| Intake["Intake ứng viên trong Scheduling"]
  User["Owner / Lead / Medical Lead / nhân viên / lễ tân"] --> UI["React SPA"]
  UI -->|"HTTP contracts sau review"| Host
  subgraph Host["Một backend NestJS/Node.js — các module nội bộ ứng viên"]
    Catalog["Procedure Catalog: version / policy"]
    Assets["Workforce & Assets: điều kiện nguồn lực"]
    Intake --> Scheduling["Scheduling & Dispatch: plan / giữ chỗ"]
    Catalog -->|"Version / xác nhận"| Scheduling
    Assets -->|"Eligibility / thay đổi"| Scheduling
    Scheduling -->|"Plan / revision được duyệt"| Execution["Execution & Safety: actual / duty / release"]
    Execution -->|"Actual / overrun / release"| Scheduling
    Scheduling --> Analytics["Analytics & Audit: dữ liệu đọc / truy vết"]
    Execution --> Analytics
  end
```

- Một host backend triển khai chung; các hộp nội bộ là ứng viên **Bounded Context**, không phải microservices hoặc container độc lập.
- Các mũi tên nội bộ là hợp đồng trong tiến trình; không truy cập thẳng EF entities/persistence adapter của nhau. Infrastructure/persistence sẽ được thiết kế sau ownership.
- ClinicFlow chỉ sở hữu tham chiếu intake; không sở hữu chỉ định gốc. API HIS hai chiều chưa phải dependency MVP.
- Identity và vị trí audit còn REQ-Q02/Q08; hình không âm thầm chốt thêm module chung cho mọi dữ liệu.
- Domain/Application giữ TypeScript thuần, độc lập NestJS, persistence libraries và Infrastructure theo baseline. Chưa tạo schema/layer rỗng hoặc ADR Accepted từ sơ đồ này.

Mô hình phục vụ review G2 và đầu vào G3; entity cardinality, aggregate/transaction boundary, API/OpenAPI và UI chi tiết phải gắn với lát cắt đã chọn. [README mục 4](README.md#4-danh-sách-điểm-cần-chốt) giữ owner và các câu hỏi chặn.

## 8. Bổ sung sau review BA/PM

[Luồng tiếp nhận/board/thông báo](operational-workflows.md) cụ thể hóa BR-29–31. [Data dictionary, cardinality và state contracts](data-and-state-contracts.md) bổ sung đầu vào review G3, nêu actor/guard/failure/retry và chủ giao dịch ứng viên. [Report Catalog](report-catalog.md) cụ thể hóa BR-32 ở mức Candidate theo quyết định người dùng. Không có module/transaction strategy/clinical SOP nào được chuyển từ Proposed sang Accepted bởi việc thêm những tài liệu này.
