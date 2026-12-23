# Security, báo cáo Excel và vận hành

## ADDED Requirements

### Requirement: SEC-01 Session và thu hồi hiện hành

Hệ thống SHALL dùng Argon2id/Pg session cookie HttpOnly/Secure/SameSite=Lax, absolute10h/idle30m do server kiểm. Nhiều phiên/user độc lập; logout một phiên không kết thúc phiên khác. Disable/đổi quyền MUST áp dụng request kế tiếp. SSE/polling/heartbeat nền không tự gia hạn idle/absolute; không tin roles/deadline từ client. Rate-limit login cấu hình. Dùng chung tài khoản Windows không cấp quyền ClinicFlow. Mỗi người trực SHALL đăng nhập riêng.

#### Scenario: SEC-01-S1 Khóa tài khoản đang mở
- **GIVEN** U1 có session hợp lệ
- **WHEN** Admin disable U1 rồi U1 gọi API
- **THEN** API401 và không thực hiện business action

#### Scenario: SEC-01-S2 Absolute TTL không bị heartbeat kéo dài
- **GIVEN** foreground heartbeat liên tục nhưng session tới absolute expiry
- **WHEN** dùng cookie cũ
- **THEN** yêu cầu đăng nhập lại, không gia hạn absolute TTL do heartbeat

#### Scenario: SEC-01-S3 Đăng xuất đúng phiên cục bộ
- **GIVEN** kiểm thử hai phiên độc lập cùng U1 trong cùng máy
- **WHEN** U1 đăng xuất phiên thứ nhất
- **THEN** phiên thứ nhất yêu cầu đăng nhập lại, phiên thứ hai chỉ có quyền đã cấp và không truy cập được từ máy khác

#### Scenario: SEC-01-S4 Kết nối nền không làm mất idle timeout
- **GIVEN** U1 thao tác lần cuối lúc 09:00, vẫn nhận sự kiện/heartbeat nền và đang có buổi điều trị chưa kết thúc
- **WHEN** U1 yêu cầu thao tác lúc 09:30 mà không có hoạt động hợp lệ nào khác
- **THEN** phải đăng nhập lại, buổi điều trị không tự kết thúc và giường không tự được giải phóng

#### Scenario: SEC-01-S5 Đổi người trực trên cùng máy
- **GIVEN** A đang đăng nhập ClinicFlow trong tài khoản Windows chung
- **WHEN** A đăng xuất để B tiếp quản trên cùng máy
- **THEN** thu hồi phiên và stream của A, xóa màn hình và cache nhạy cảm, B đăng nhập riêng và chỉ nhận dữ liệu theo quyền B

#### Scenario: SEC-01-S6 Mở lại từ khay cùng phiên
- **GIVEN** cửa sổ quầy đang ẩn và có bản nháp hoặc bộ lọc
- **WHEN** người trực mở lại từ khay, thông báo hoặc lần mở thứ hai
- **THEN** kiểm phiên trước khi hiện nội dung, giữ nguyên bản nháp và URL nếu phiên và quyền còn hiệu lực. Nếu kiểm thất bại, chỉ hiện màn hình đã qua cổng xác thực. Việc kiểm không gia hạn idle timeout.

### Requirement: SEC-02 Permission matrix và scope

API và Use Case SHALL giới hạn đăng nhập ở OWNER, ADMIN, TEAM_LEAD. Cả ba vận hành trọn lượt, ghi đúng người thực hiện, căn cứ và quyết định chuyên môn. Chỉ OWNER/ADMIN quản lý danh mục, cấu hình, năng lực, tài khoản, audit và sao lưu. Riêng OWNER giữ quyền phục hồi. MUST thu hồi phiên cũ khi nâng cấp, không tự nâng quyền và ghi audit từ chối sau rollback.

> Bản một máy. OC-07 đề xuất thay giới hạn ba vai trò bằng phạm vi theo vị trí và nhiệm vụ (POS-01).

#### Scenario: SEC-02-S1 Từ chối chỉnh chuyên môn vượt quyền
- **GIVEN** user chỉ TEAM_LEAD
- **WHEN** gọi approve policy/procedure/diagnosis code
- **THEN**403, không thay cấu hình và có UNAUTHORIZED_ATTEMPT audit

#### Scenario: SEC-02-S2 Ghi nhận phê duyệt danh mục
- **GIVEN** chủ phòng khám hoặc quản trị viên đã kiểm căn cứ chuyên môn
- **WHEN** lưu và áp dụng phiên bản hợp lệ
- **THEN** cập nhật nguyên tử, giữ bản cũ, căn cứ và tài khoản thao tác

#### Scenario: SEC-02-S3 Quyền điều phối không cấp quyền chuyên môn
- **GIVEN** Leader chỉ có vai trò điều phối
- **WHEN** thử đổi trần giám sát, cho phép đảo ngoài y lệnh hoặc tự duyệt chuyển giường khi thiếu xác nhận chuyên môn
- **THEN** từ chối và lưu vết, vẫn có thể xác nhận khách tạm vắng trước khi dùng giường

#### Scenario: SEC-02-S4 Nhập lịch sử tại quầy
- **GIVEN** điều phối viên đã kiểm tra tệp
- **WHEN** chọn ghi các nhóm đã đối chiếu
- **THEN** chỉ nhóm đủ dữ kiện được ghi, các lỗi chờ sửa, lưu người thao tác

#### Scenario: SEC-02-S5 Kiểm quyền chéo
- **GIVEN** điều phối viên đã đăng nhập
- **WHEN** gọi API cấu hình thuật toán, duyệt kỹ năng hoặc thay trần
- **THEN** từ chối từng yêu cầu, ghi nhận vi phạm và giữ cấu hình

#### Scenario: SEC-02-S6 Ghi nhận thay nhân viên
- **GIVEN** điều phối viên tiếp nhận hồ sơ có chỉ định
- **WHEN** ghi nhận thiếu căn cứ bắt buộc hoặc chọn nhân viên không đủ điều kiện
- **THEN** từ chối, giữ thông tin cũ và yêu cầu đối chiếu

#### Scenario: SEC-02-S7 Đặt chờ tại quầy
- **GIVEN** Admin có phiên hợp lệ
- **WHEN** đặt chờ có lý do và thời hạn hợp lệ trong ca
- **THEN** lưu người thao tác và mốc xét lại, không giữ chỗ

#### Scenario: SEC-02-S8 Phân chia quyền vận hành và cấu hình
- **GIVEN** điều phối viên đã xác nhận lý do vượt
- **WHEN** gửi lệnh đổi ưu tiên và thử đóng đợt đủ điều kiện
- **THEN** từ chối đổi ưu tiên, đóng đúng đợt theo xác nhận riêng có lưu vết

#### Scenario: SEC-02-S9 Nâng cấp tài khoản cũ
- **GIVEN** tài khoản chỉ có vai trò đã bỏ, tài khoản kiêm nhiệm và phiên trước nâng cấp
- **WHEN** chuyển cơ sở dữ liệu sang ba vai trò
- **THEN** khóa tài khoản không còn vai trò, giữ đúng vai trò hợp lệ ở tài khoản kiêm nhiệm, hủy phiên cũ và giữ nguyên nhật ký.

### Requirement: SEC-03 Audit bất biến và PII đúng mục đích

Runtime DB role SHALL chỉ INSERT/SELECT audit_logs, cấm UPDATE/DELETE/TRUNCATE/ALTER; trigger bổ sung bảo vệ. Export KPI SHALL pseudonymized. Excel thực hiện ngày chỉ được chứa patient/employee names và clinical reference allowlist theo permission riêng, không phone/birth-year/notes/secrets; mọi export có audit.

#### Scenario: SEC-03-S1 Audit từ chối sửa xóa
- **GIVEN** kết nối runtime role không sở hữu table/schema
- **WHEN** thử UPDATE/DELETE/TRUNCATE audit_logs
- **THEN** PostgreSQL từ chối và history giữ nguyên

#### Scenario: SEC-03-S2 Bảo vệ báo cáo khi hết phiên
- **GIVEN** phiên đã hết hạn
- **WHEN** gọi API xuất Excel
- **THEN** từ chối trước khi tạo hoặc trả tệp

### Requirement: SEC-04 Thu hồi stream đang mở

Server SHALL kiểm auth/scope trước send, registry đóng stream khi revoke/logout/handoff sau commit, DB sweep<=1s kiểm expiry/revoke ngoài process. MUST không chỉ kiểm auth lúc connect rồi tiếp tục phát dữ liệu ngoài quyền.

#### Scenario: SEC-04-S1 Disable sau khi mở SSE
- **GIVEN** U1 đã mở stream hợp lệ
- **WHEN** Admin disable U1
- **THEN** stream bị đóng, không nhận invalidations/data tiếp theo và reconnect401

#### Scenario: SEC-04-S2 Đổi người vận hành tại quầy
- **GIVEN** A đang mở luồng Dashboard
- **WHEN** A đăng xuất và B đăng nhập trên máy
- **THEN** đóng luồng của A và chỉ cấp snapshot theo quyền đang có của B

### Requirement: SEC-05 Mật khẩu tạm và bắt đổi chính chủ

OWNER/ADMIN SHALL cấp/reset mật khẩu tạm cho tài khoản không có vai trò OWNER hạn24 giờ từ cấp/reset theo server, buộc đổi trước nghiệp vụ. Phiên bắt đổi chỉ có quyền xác thực tối thiểu/đổi chính chủ/logout và không vượt temp expiry. Reset/đổi MUST thu hồi phiên cũ; secret không vào log/audit/idempotency cache. Đúng hạn yêu cầu cấp lại.

#### Scenario: SEC-05-S1 Admin cấp lại mật khẩu tạm
- **GIVEN** Admin có quyền quản lý U1 và U1 đang có hai phiên đăng nhập
- **WHEN** Admin reset mật khẩu của U1
- **THEN** hai phiên cũ mất hiệu lực và Admin nhận credential tạm chỉ tại lần cấp, không đọc lại secret qua hồ sơ/audit

#### Scenario: SEC-05-S2 Bắt đổi mật khẩu trước khi xem nghiệp vụ
- **GIVEN** U1 đang xác thực bằng credential tạm còn hiệu lực và được yêu cầu đổi mật khẩu
- **WHEN** U1 yêu cầu xem Dashboard bệnh nhân
- **THEN** bị yêu cầu đổi mật khẩu, không nhận dữ liệu bệnh nhân và chưa mở stream nghiệp vụ

#### Scenario: SEC-05-S3 Hoàn tất đổi mật khẩu chính chủ
- **GIVEN** U1 có phiên bắt đổi còn hiệu lực và cung cấp credential hiện tại hợp lệ
- **WHEN** U1 đổi sang mật khẩu mới hợp lệ
- **THEN** các phiên cũ mất hiệu lực, mật khẩu tạm không dùng lại được và U1 được yêu cầu đăng nhập bằng mật khẩu mới

#### Scenario: SEC-05-S4 Hết hạn đúng24 giờ
- **GIVEN** mật khẩu tạm cấp03/12/2026 lúc09:00 theo giờ Việt Nam
- **WHEN** đăng nhập bằng mật khẩu đó04/12/2026 lúc09:00
- **THEN** bị từ chối do hết hạn và phải được cấp lại, không mở quyền nghiệp vụ

#### Scenario: SEC-05-S5 Phiên bắt đổi không vượt hạn mật khẩu tạm
- **GIVEN** U1 đăng nhập bằng mật khẩu tạm ngay trước hạn24 giờ
- **WHEN** gửi đổi mật khẩu sau temp expiry bằng phiên hạn chế còn cookie
- **THEN** bị yêu cầu cấp lại, không dùng absolute10 giờ của cookie để kéo dài mật khẩu tạm

### Requirement: SEC-06 Bàn giao và khôi phục tài khoản Owner

Chỉ phiên bàn giao được bộ cài cấp quyền một lần trên dữ liệu mới đã xác minh SHALL được khởi tạo Owner. Kiểm lại dưới khóa, tạo Owner, vai trò và audit nguyên tử. Owner tự đặt mật khẩu và giữ mã khôi phục dùng một lần, tách khỏi khóa sao lưu. Hệ thống MUST chỉ lưu giá trị băm, ngăn Admin đặt lại mật khẩu Owner kể cả qua đổi vai trò. Khôi phục thành công thu hồi mọi phiên Owner và thay mã.

#### Scenario: SEC-06-S1 Bàn giao một lần
- **GIVEN** đang bàn giao bản cài mới và chưa có Owner
- **WHEN** hai yêu cầu khởi tạo đồng thời
- **THEN** chỉ một yêu cầu thành công, Owner nhận mã một lần, không có mật khẩu mặc định, không lưu bí mật vào log, audit hay cache

#### Scenario: SEC-06-S2 Không mở lại khởi tạo
- **GIVEN** đã bàn giao và có dấu nhận diện dữ liệu
- **WHEN** cài lại, nâng cấp, phục hồi hoặc không đọc được ổ dữ liệu đã liên kết
- **THEN** không tạo lại Owner, không cấp mật khẩu mặc định và không chuyển sang thiết lập mới

#### Scenario: SEC-06-S3 Admin không thể chiếm tài khoản Owner
- **GIVEN** Admin có quyền quản lý người dùng
- **WHEN** gửi lệnh đặt lại mật khẩu Owner, gỡ quyền Owner để reset hoặc tự cấp quyền Owner
- **THEN** bị từ chối ngay cả khi gọi trực tiếp API, ghi nhận sự kiện không chứa bí mật

#### Scenario: SEC-06-S4 Hai yêu cầu khôi phục dùng cùng mã
- **GIVEN** Owner còn mã khôi phục tài khoản hợp lệ
- **WHEN** hai yêu cầu cùng dùng mã để đặt lại mật khẩu
- **THEN** chỉ một lần thành công, thay mã, thu hồi phiên và stream cũ, đăng nhập lại bằng mật khẩu mới, không thay khóa giải mã sao lưu

#### Scenario: SEC-06-S5 Không phát lại mã từ bản sao cũ
- **GIVEN** mã tài khoản đã dùng sau thời điểm bản sao
- **WHEN** phục hồi bản sao cũ lên máy thay thế rồi thử dùng lại mã hoặc dùng khóa sao lưu tại màn hình quên mật khẩu
- **THEN** cả hai đều bị từ chối, giữ bước khởi tạo đóng và yêu cầu Owner xác thực riêng để cấp mã mới

#### Scenario: SEC-06-S6 Không có phiên bàn giao
- **GIVEN** bộ dữ liệu chưa có tài khoản nhưng phiên hiện tại không được bàn giao
- **WHEN** gửi yêu cầu tạo Owner
- **THEN** từ chối, không cấp quyền hoặc tạo tài khoản

#### Scenario: SEC-06-S7 Mất phản hồi khi thiết lập
- **GIVEN** tạo Owner đã commit nhưng ứng dụng bị đóng trước khi nhận kết quả
- **WHEN** mở lại và thử tạo lần nữa
- **THEN** không tạo thêm, không phát lại mã cũ, Owner có thể đăng nhập bằng mật khẩu đã đặt để xác thực và thay mã

### Requirement: RPT-01 KPI có định nghĩa và nguồn lịch sử

Reports SHALL cung cấp BKPI-01..11 đúng verification contracts, W/timezone/sample/denominator/history/assumptions; denominator0 hoặc thiếu history hiển thị N/A. MUST tách actual/backfill/simulation, treatment end/cleanup và cận trên/best-found/validated schedule. Theo INT-12 tách thời gian chờ từng lượt và giữ lý do hoãn. Chỉ dùng bản hiệu lực và khoảng làm thật, tách thời gian chờ dọn khỏi thời gian dọn.

#### Scenario: RPT-01-S1 Không cộng simulation vào actual
- **GIVEN**60 phiên actual,3 backfill và2 simulation runs
- **WHEN** xem KPI ngày
- **THEN** simulation tách riêng, backfill được gắn nhãn và formulas có sample/source

#### Scenario: RPT-01-S2 Không suy availability lịch sử từ current duty
- **GIVEN** A đi làm sáng, nghỉ chiều, hiện OFF_DUTY
- **WHEN** xem staff utilization buổi sáng
- **THEN** denominator lấy duty timeline buổi sáng, không thành0 do trạng thái hiện tại

#### Scenario: RPT-01-S3 Thời gian chờ được bảo toàn
- **GIVEN** P chờ từ 08:00, tạm vắng từ 08:10 đến 08:20 rồi bắt đầu lúc 08:35
- **WHEN** tổng hợp chờ giường và rời hàng
- **THEN** tính 35 phút từ mốc gốc, hiển thị đoạn vắng riêng, không tính LEFT_WAITING

#### Scenario: RPT-01-S4 Hai ca cùng ngày
- **GIVEN** P được hẹn lại sau khi đóng lượt sáng rồi hoàn tất lượt chiều
- **WHEN** tổng hợp thời gian chờ và số buổi
- **THEN** giữ mốc sáng và lý do riêng, không cộng quãng nghỉ vào chờ chiều hoặc cộng buổi cho lượt hoãn

### Requirement: RPT-02 Excel thực hiện ngày theo actual participant

Hệ thống SHALL xuất .xlsx theo ngày Việt Nam, một dòng mỗi cặp procedureExecutionId và employeeId thực, gộp các pha cùng người. Giữ bệnh nhân, nhân viên, thủ thuật, mã bệnh, giờ, trạng thái, nhãn nhập bù, metadata và revision. Dùng bản hiệu lực SEC-07. MUST không lấy người bấm hộ, chỉ chuyển máy hay chỉ được chỉ định làm người tham gia, không đếm số dòng thành số lần hoặc tạo công thức từ văn bản. Không sửa tệp đã giao.

#### Scenario: RPT-02-S1 Một phương pháp có hai nhân viên
- **GIVEN** P1 E execution X1 do A setup/monitor và B closeout, M execution X2 do A, Leader L bấm hộ
- **WHEN** xuất Excel ngày
- **THEN**3 dòng X1-A/X1-B/X2-A, actual times/method/patient đúng; L không có dòng performer và usage method=2

#### Scenario: RPT-02-S2 Workbook rỗng và text đặc biệt
- **GIVEN** ngày không có executions hoặc tên chứa chuỗi bắt đầu dấu bằng
- **WHEN** xuất/đọc lại XLSX
- **THEN** ngày rỗng có header/metadata; tên là text cell, không formula hay link chạy tự động

#### Scenario: RPT-02-S3 Chuyển giường không sinh thêm thủ thuật
- **GIVEN** một lần thực hiện của B có hai đoạn ở hai giường, Leader xác nhận vệ sinh
- **WHEN** xuất Excel và tính lượt phương pháp
- **THEN** một dòng cho B và một lần dùng phương pháp, không thêm dòng do chuyển giường hoặc dọn

#### Scenario: RPT-02-S4 Lịch sử Excel không nhân đôi khi nhập lại
- **GIVEN** lịch sử đã nhập có một lần thực hiện với hai nhân viên, không thuộc ca đang chạy
- **WHEN** nhập lại cùng dữ liệu và xuất đúng ngày đã thực hiện
- **THEN** vẫn hai dòng nhân viên có nhãn lịch sử và một lần dùng thủ thuật, không lấy người nhập làm người phục vụ hoặc suy phút làm trực tiếp từ thời lượng chung

#### Scenario: RPT-02-S5 Báo cáo sau khi duyệt phiên bản mới
- **GIVEN** lượt cũ được ghi với phiên bản v1, sau đó công bố v2
- **WHEN** xuất Excel ngày thực hiện cũ
- **THEN** giữ tên và phương pháp tại thời điểm thực hiện theo đúng cặp phiên bản, không nhân dòng do có bản mới

#### Scenario: RPT-02-S6 Lịch sử và công việc phụ trợ
- **GIVEN** Lan và B thực hiện, B được xác minh là người chính, C chỉ chuyển máy
- **WHEN** xuất báo cáo theo ngày thực tế
- **THEN** giữ Lan và B theo lần thực hiện thật, không thêm dòng người chính hoặc C

### Requirement: OPS-01 Đóng gói và backfill đúng owner

Ứng dụng SHALL vận hành ngay trên máy Windows khi mất Internet. Khi máy hoặc dữ liệu không dùng được, hỗ trợ in sẵn mẫu A4 và nhập bù có kiểm soát. Backfill MUST thuộc clinical-operations, ghi thời gian thực tế, người ghi, nguồn và lý do, không tạo giữ chỗ hiện tại hoặc đổi trạng thái đi làm. Khi có dữ liệu, lịch sử chuyển hệ thống theo INT-10 dùng cùng quy tắc nguồn và đối chiếu. Đối chiếu tại chỗ, phân biệt người xác nhận cũ, người đối chiếu và người duyệt nhập.

#### Scenario: OPS-01-S1 Nhập bù không chiếm giường hiện tại
- **GIVEN** đang vận hành bình thường và cần nhập ca hôm qua từ giấy
- **WHEN** user có quyền backfill ghi dữ liệu thật kèm reason
- **THEN** history/report có nhãn nhập bù, bed/duty hiện tại không đổi, guards tương lai được tính lại minh bạch

#### Scenario: OPS-01-S2 Mất Internet tại máy
- **GIVEN** ứng dụng và dữ liệu tại máy hoạt động bình thường
- **WHEN** mất Internet khi đang mở ca
- **THEN** tiếp tục nhận bệnh, xếp lịch và xác nhận tại máy, không chuyển sang nhập bù chỉ vì mất Internet

#### Scenario: OPS-01-S3 Máy không sử dụng được
- **GIVEN** máy ngừng hoạt động giữa một lệnh đang chờ kết quả
- **WHEN** vận hành dự phòng bằng giấy và mở lại phần mềm
- **THEN** đối chiếu lệnh, giường, máy và nhân viên trước khi nhập bù, không nhân đôi lần thực hiện đã ghi

#### Scenario: OPS-01-S4 Lịch sử người cũ
- **GIVEN** chứng cứ hợp lệ có người xác nhận đã nghỉ và mã đã ngừng
- **WHEN** chuyên môn xác minh trước khi duyệt ghi
- **THEN** giữ riêng căn cứ gốc và hai vai trò hiện tại, không tạo tài khoản hoặc kích hoạt lại danh mục

#### Scenario: OPS-01-S5 Không thể bỏ qua xác nhận người chính
- **GIVEN** buổi lịch sử có nhiều nhân viên, thiếu đối chiếu người phụ trách
- **WHEN** gọi bộ ghi lịch sử trực tiếp cho nhóm bệnh nhân
- **THEN** trả lỗi cả nhóm theo INT-13, không chọn dòng đầu hoặc người duyệt, không ảnh hưởng nhóm khác

### Requirement: OPS-02 RPO bằng base backup và WAL thực

Hệ thống SHALL dùng bản sao vật lý và WAL mã hóa liên tục trên đích riêng ngoài máy cho RPO tối đa 15 phút. Chỉ Owner giữ khóa giải mã tách khỏi máy. Hằng quý và sau thay đổi lớn về cấu trúc CSDL hoặc sao lưu, nhóm vận hành MUST diễn tập phục hồi trong môi trường tách biệt, kiểm 26 bảng, dữ liệu, audit, ràng buộc, ứng dụng và đo RTO tối đa 30 phút tới lúc vận hành an toàn theo OPS-05. Không dùng pg_dump làm bản nền để phát lại WAL.

#### Scenario: OPS-02-S1 PITR tới transaction đã biết
- **GIVEN** base backup và chuỗi WAL đầy đủ có known transaction trước/sau mốc T
- **WHEN** restore isolated instance tới T
- **THEN** đối chiếu đúng trạng thái tại T,26 bảng/audit/constraints và ghi thời gian thực đo

#### Scenario: OPS-02-S2 Thiếu WAL hoặc khóa giải mã
- **GIVEN** archive chain có gap hoặc thiếu private key
- **WHEN** chạy restore drill
- **THEN** ghi Failed kèm phần thiếu, không tuyên bố RPO/RTO đạt từ logical dump thành công

#### Scenario: OPS-02-S3 Thay đổi lớn giữa hai kỳ diễn tập
- **GIVEN** phòng khám đã diễn tập quý này và vừa thay đổi lớn cơ chế sao lưu
- **WHEN** kiểm tra kế hoạch phục hồi sau thay đổi
- **THEN** cần diễn tập bổ sung trên môi trường tách biệt và vẫn giữ lịch hằng quý

#### Scenario: OPS-02-S4 Tính cả thời gian chờ khóa khi khôi phục
- **GIVEN** khôi phục bắt đầu lúc 09:00, Owner cung cấp khóa lúc 09:10 và đối chiếu an toàn xong lúc 09:33
- **WHEN** ghi kết quả diễn tập
- **THEN** RTO là 33 phút, vượt mục tiêu 30 phút và hồ sơ diễn tập không chứa khóa giải mã

### Requirement: OPS-03 Cảnh báo tại máy và email tùy chọn

Giám sát SHALL kiểm mỗi 30 giây khi ứng dụng dự kiến hoạt động và cảnh báo tại máy cho Admin vận hành khi lỗi liên tiếp đủ 3 phút, theo OPS-06. Sao lưu, WAL và dung lượng được theo dõi riêng. Email chỉ khi bật và có mạng. MUST không gửi thông tin bệnh nhân, mật khẩu hay khóa. Không báo bình thường nếu thiếu dữ liệu. Ghi nhận cảnh báo bền kể cả khi cửa sổ đóng.

#### Scenario: OPS-03-S1 Ứng dụng ngừng vẫn phát cảnh báo
- **GIVEN** bộ giám sát độc lập đang hoạt động và ứng dụng cục bộ không phản hồi quá ngưỡng đã cấu hình
- **WHEN** giám sát đánh giá tình trạng dịch vụ
- **THEN** ghi cảnh báo độc lập khi ứng dụng chính không chạy, Dashboard đọc lại trạng thái có nguồn và thời điểm khi phục hồi

#### Scenario: OPS-03-S2 Cảnh báo backup không lộ dữ liệu nhạy cảm
- **GIVEN** một lỗi backup được giám sát ghi nhận
- **WHEN** tạo cảnh báo tại máy và email tùy chọn
- **THEN** chỉ có metadata vận hành allowlist, không có thông tin bệnh nhân, mật khẩu hoặc khóa giải mã

#### Scenario: OPS-03-S3 Đủ ba phút lỗi liên tục
- **GIVEN** lần kiểm tra dịch vụ đầu tiên bị lỗi lúc 09:00, ngoài bảo trì
- **WHEN** mọi lần kiểm tra cách nhau 30 giây đều lỗi tới đúng 09:03
- **THEN** phát cảnh báo tại máy cho Admin vận hành lúc 09:03, chỉ gửi email khi bật và có mạng

#### Scenario: OPS-03-S4 Một lần thành công ngắt chuỗi lỗi
- **GIVEN** dịch vụ bắt đầu lỗi lúc 09:00 và kiểm tra thành công lúc 09:02:30
- **WHEN** dịch vụ lại lỗi lúc 09:03
- **THEN** chưa gửi cảnh báo mất dịch vụ và tính chuỗi lỗi mới từ 09:03

#### Scenario: OPS-03-S5 Email tắt hoặc máy mất mạng
- **GIVEN** công cụ nền báo lỗi sao lưu và email tắt hoặc không có mạng
- **WHEN** đọc tình trạng tại máy
- **THEN** có cảnh báo lưu bền và thời điểm lỗi, không báo đã gửi email hay chặn vận hành tại quầy

### Requirement: OPS-04 Giữ mọi backup đã tạo

Backup đã tạo SHALL được giữ không tự hết hạn theo tuổi, cùng thành phần/metadata/key references cần khôi phục. MUST quản lý dung lượng và ghi trạng thái chưa kiểm/Failed đúng sự thật; giữ file không tự chứng minh restore được. Chính sách bản sao lưu không ngăn PostgreSQL quản lý/recycle WAL làm việc sau archive hợp lệ.

#### Scenario: OPS-04-S1 Không xóa backup cũ chỉ vì tuổi
- **GIVEN** backup minh họa B1 tạo năm2024 còn được giữ trong inventory
- **WHEN** tác vụ vận hành năm2026 kiểm các bản backup
- **THEN** B1 không bị age-delete và inventory còn manifest/tham chiếu thành phần cần để đối chiếu khả năng phục hồi

### Requirement: OPS-05 Đối chiếu sau phục hồi trước khi vận hành lại

Sau restore, hệ thống SHALL chặn nhận/phân bổ/start mới tới đối chiếu physical resources và history an toàn; marker ngoài DB không bị backup cũ bỏ qua. Revoke restored sessions, đổi recovery epoch chống stale intent/revision rollback; restart thường không đổi epoch. Patient history chưa rõ MUST chặn điều trị mới. RTO30m gồm restore, đối chiếu và safe readiness từ lúc bắt đầu khôi phục. Máy thay thế MUST dùng công cụ riêng do kỹ thuật vận hành và Owner trực tiếp mở khóa.

#### Scenario: OPS-05-S1 Backup OPEN không tự mở nhận
- **GIVEN** backup đã restore ghi OPEN/READY và review flagfalse, thực tế giường còn bệnh nhân
- **WHEN** bootstrap nhận marker phục hồi và người dùng truy cập lại
- **THEN** yêu cầu đăng nhập lại/đối chiếu, chặn nhận/phân bổ/start mới, không giả giường rảnh từ backup

#### Scenario: OPS-05-S2 Revision lùi sau PITR
- **GIVEN** client giữ epoch E1/revision900 và ý định cũ, backup phục hồi có revision700
- **WHEN** phục hồi tạo epoch E2 và client kết nối lại
- **THEN** bỏ cache/ý định E1 và refetch E2 sau xác thực, không replay kết quả idempotency hoặc loại snapshot chỉ vì700 nhỏ hơn900

#### Scenario: OPS-05-S3 Chưa rõ lịch sử của một bệnh nhân
- **GIVEN** nguồn lực đã đối chiếu nhưng history thủ thuật sau restore point của P1 chưa xác nhận
- **WHEN** mở lại vận hành và xét điều trị mới cho P1
- **THEN** P1 bị chặn với lý do cần đối chiếu history, không tự reset bộ đếm hoặc tạo thủ thuật hoàn tất giả

#### Scenario: OPS-05-S4 RTO gồm đối chiếu và không reset khi restart
- **GIVEN** recovery bắt đầu09:00, DB/app lên09:15 và đối chiếu xong vận hành an toàn09:34
- **WHEN** ghi kết quả drill và restart thường sau đó
- **THEN** RTO là34 phút và không đạt30 phút, restart thường không đổi epoch hoặc bắt lại đối chiếu

#### Scenario: OPS-05-S5 Bàn giao máy thay thế
- **GIVEN** máy thay thế đúng phiên bản và bản sao đúng phòng khám
- **WHEN** người phụ trách kỹ thuật chạy công cụ phục hồi, chờ Owner trực tiếp mở khóa rồi đối chiếu
- **THEN** thiếu khóa thì dừng, tính thời gian chờ vào RTO, không giao khóa cho kỹ thuật, không khởi tạo Owner, chỉ vận hành một máy sau đối chiếu theo quyền

#### Scenario: OPS-05-S6 Quyền từ bản cũ
- **GIVEN** bản phục hồi có người từng giữ quyền quản lý nay đã thôi việc
- **WHEN** thử đăng nhập để tiếp nhận hoặc giải phóng chặn
- **THEN** giữ chế độ đối chiếu hạn chế, kiểm lại tài khoản và vai trò hiện hành với Owner trước mở quyền, không dùng phiên cũ

### Requirement: OPS-06 Nhắc nhận việc và xử lý cảnh báo khi bảo trì

Khi sự cố còn tiếp diễn mà chưa ai nhận xử lý, giám sát SHALL nhắc Admin vận hành sau 15 phút và báo người dự phòng sau 30 phút kể từ cảnh báo đầu tiên. Xác nhận nhận việc dừng nhắc và chuyển cấp, sự cố vẫn được theo dõi. Trong bảo trì đã thông báo có hạn, hệ thống MUST tiếp tục ghi nhận, chỉ tạm ngưng thông báo gián đoạn dự kiến, báo khi quá hạn nếu vẫn đủ điều kiện và giữ cảnh báo riêng về lỗi sao lưu hoặc mất dữ liệu.

#### Scenario: OPS-06-S1 Chưa ai nhận xử lý
- **GIVEN** Admin vận hành nhận cảnh báo lúc 09:03
- **WHEN** sự cố vẫn tiếp diễn và chưa có ai nhận xử lý tới 09:33
- **THEN** Admin được nhắc lúc 09:18 và người dự phòng được báo lúc 09:33

#### Scenario: OPS-06-S2 Đã nhận việc nhưng dịch vụ vẫn lỗi
- **GIVEN** sự cố được báo lúc 09:03 và Admin xác nhận nhận xử lý lúc 09:20
- **WHEN** dịch vụ vẫn chưa hoạt động lại lúc 09:33
- **THEN** giám sát vẫn ghi nhận lỗi, không báo người dự phòng vì thiếu xác nhận và không tự đánh dấu đã khắc phục

#### Scenario: OPS-06-S3 Bảo trì không che lỗi sao lưu
- **GIVEN** trong đợt bảo trì đã thông báo từ 18:00 đến 18:10 có gián đoạn dịch vụ dự kiến
- **WHEN** phát hiện lỗi sao lưu hoặc mất dữ liệu lúc 18:05
- **THEN** gửi cảnh báo riêng cho Admin vận hành, vẫn ghi nhận gián đoạn nhưng tạm ngưng thông báo mất dịch vụ dự kiến

#### Scenario: OPS-06-S4 Gián đoạn vượt hạn bảo trì
- **GIVEN** dịch vụ lỗi liên tục từ 18:01 trong đợt bảo trì kết thúc lúc 18:10
- **WHEN** đến 18:10 mà dịch vụ chưa phục hồi
- **THEN** cảnh báo Admin vận hành ngay do lỗi đã kéo dài hơn 3 phút

### Requirement: OPS-07 Bộ cài Windows dùng ngoại tuyến trên một máy

Bộ cài Windows 11 x64 SHALL chạy ngoại tuyến với Electron, React, Node.js 24, Express và PostgreSQL 18 Windows Service riêng. Không cần Docker. Tách chương trình và dữ liệu, không đóng gói dữ liệu thật hay bí mật. Một phiên ứng dụng trên một máy, vào Windows tự mở đăng nhập sau bàn giao. MUST kiểm cụm, dataset_id với cấu hình máy, schema, nâng cấp và phục hồi. Kiểm lại FND-12/13, báo dừng bất thường cho DSP-05 trước khi chạy Auto.

#### Scenario: OPS-07-S1 Cài trên Windows 11 x64 sạch
- **GIVEN** máy đáp ứng cấu hình hỗ trợ đã ngắt Internet và không có bộ công cụ phát triển
- **WHEN** cài từ gói hoàn chỉnh, thiết lập Owner, khởi động lại và mở ứng dụng
- **THEN** đăng nhập và vận hành tại máy, xem giao diện đầy đủ, lưu được lượt khám và xuất Excel thử mà không cần dịch vụ mạng

#### Scenario: OPS-07-S2 Mở lại ứng dụng đang chạy
- **GIVEN** ClinicFlow đã mở bộ dữ liệu của phòng khám
- **WHEN** người dùng bấm lối tắt lần nữa hoặc thiết bị khác tìm cách truy cập
- **THEN** không mở ứng dụng nghiệp vụ thứ hai hoặc cho thiết bị khác truy cập trực tiếp vào Express hay PostgreSQL, thao tác tại máy đầu không bị mất

#### Scenario: OPS-07-S3 Mất ổ dữ liệu sau khi cài
- **GIVEN** định danh đã gắn còn tồn tại nhưng thư mục biến mất hoặc thuộc phòng khám khác
- **WHEN** mở lại ClinicFlow
- **THEN** dừng trước khi ghi, chỉ dẫn kiểm tra vị trí hoặc phục hồi, không tạo dữ liệu trống hoặc Owner mới

#### Scenario: OPS-07-S4 Dịch vụ Windows độc lập với Electron
- **GIVEN** máy đã có cụm PostgreSQL khác và bộ cài đã đăng ký Windows Service riêng của ClinicFlow
- **WHEN** khởi động lại Windows, mở rồi thoát ClinicFlow
- **THEN** dịch vụ PostgreSQL 18 của ClinicFlow sẵn sàng trước khi mở giao diện và vẫn hoạt động sau khi thoát, cụm có sẵn không bị thay đổi

#### Scenario: OPS-07-S5 Đúng nền tảng trước khi ghi
- **GIVEN** máy không thuộc phạm vi Windows 11 x64
- **WHEN** chạy bộ cài
- **THEN** báo cấu hình chưa hỗ trợ trước khi ghi chương trình, dịch vụ hoặc dữ liệu

#### Scenario: OPS-07-S6 Tự khởi động tại quầy
- **GIVEN** đã bàn giao và chưa mở ca
- **WHEN** người trực đăng nhập Windows rồi bấm thêm biểu tượng ứng dụng
- **THEN** chỉ có một cửa sổ đăng nhập ClinicFlow, không tự xác thực, mở ca hoặc đánh dấu Đi làm

#### Scenario: OPS-07-S7 PostgreSQL khởi động chậm
- **GIVEN** dịch vụ chưa sẵn sàng khi vào Windows
- **WHEN** hết 30 giây và người trực chọn thử lại sau khi dịch vụ hoạt động
- **THEN** không tạo backend thứ hai, đăng nhập vào đúng dữ liệu sau kiểm tra, không tự mở ca

#### Scenario: OPS-07-S8 Đúng cụm nhưng sai bộ dữ liệu
- **GIVEN** cấu hình Windows ghi D1, cụm PostgreSQL đúng nhưng trả về D2
- **WHEN** ứng dụng mở hoặc nâng cấp
- **THEN** BLOCKED trước ghi nghiệp vụ hoặc migration, không tự ghép định danh, không cấp quyền tạo Owner

#### Scenario: OPS-07-S9 Dấu dừng bất thường
- **GIVEN** nguồn điện mất khi Auto đang chạy, không có restore
- **WHEN** khởi động lại trước khi quầy xác nhận
- **THEN** không đổi recovery epoch, không tự gán, kể cả sau lần mở lại tiếp theo

#### Scenario: OPS-07-S10 Bộ cài độc lập với cây mã nguồn
- **GIVEN** Windows x64 và đường dẫn thử không có node_modules của dự án ở thư mục cha
- **WHEN** kiểm payload đi kèm và khởi tạo bộ dữ liệu thử
- **THEN** bộ cài dùng đầy đủ phụ thuộc runtime đi kèm, backend mở được và mẫu Excel lịch sử tải từ chính gói.

#### Scenario: OPS-07-S11 Danh tính Windows và phân quyền tệp riêng
- **GIVEN** cài hoặc bảo trì trạm tại phiên Windows của người trực
- **WHEN** tài khoản chạy nâng quyền khác tài khoản Windows tại máy hoặc tiến trình quầy thường truy cập thư mục private
- **THEN** từ chối cài hoặc bảo trì khác danh tính. Tài khoản quầy không đọc tệp xác thực tác vụ. LocalService đọc tệp tác vụ và không xem tệp thông tin bảo trì dành cho Administrators và SYSTEM.

### Requirement: OPS-08 Nâng cấp và gỡ cài đặt giữ nguyên dữ liệu

Bộ cài SHALL kiểm phiên bản, định danh, dung lượng, quyền ghi, thư mục không chồng nhau và khóa nâng cấp. Trước khi thay schema MUST xác minh bản sao và kiểm lại trạng thái. Không mở dữ liệu bằng phiên bản không tương thích. Gỡ cài đặt phải giữ dữ liệu, dấu nhận diện và bản sao. Kỹ thuật SHALL cập nhật thủ công bằng gói được kiểm tra ngoài giờ, không tự cập nhật.

#### Scenario: OPS-08-S1 Nâng cấp bị ngắt
- **GIVEN** đã có lịch sử, tài khoản, lượt đang chờ và bản sao trước nâng cấp
- **WHEN** mất điện khi đang nâng schema rồi mở lại
- **THEN** phát hiện công việc chưa xong, không mở ghi cho tới khi schema và dữ liệu tương thích, nếu phục hồi thì qua OPS-05

#### Scenario: OPS-08-S2 Gỡ rồi cài lại
- **GIVEN** máy có bộ dữ liệu đã xác thực và bản sao
- **WHEN** gỡ ứng dụng, cài lại từ gói được hỗ trợ và xác nhận bộ dữ liệu cũ
- **THEN** giữ lịch sử, quyền, bộ đếm và bản sao, không khởi tạo lại mật khẩu Owner

#### Scenario: OPS-08-S3 Kiểm tra trước nâng cấp không còn đúng
- **GIVEN** lần kiểm đầu đã qua nhưng ổ đầy, đích thay đổi hoặc bản sao không xác minh được
- **WHEN** xác nhận nâng cấp
- **THEN** dừng trước khi thay dữ liệu, báo nguyên nhân và giữ phiên bản đang hoạt động

#### Scenario: OPS-08-S4 Bản cài mới khi còn cửa sổ ẩn
- **GIVEN** kỹ thuật chuẩn bị cập nhật ngoài giờ nhưng ứng dụng vẫn chạy dưới khay
- **WHEN** kiểm nguồn gói, phiên bản, mã kiểm tra và tiến trình trước nâng cấp
- **THEN** chưa ghi khi còn hoạt động hoặc xác minh lỗi, chỉ nâng cấp sau khi thoát an toàn và có bản sao đã kiểm tra

### Requirement: OPS-09 Sao lưu ổ đĩa lúc 00 giờ và một đích Cloudinary

Windows Task Scheduler SHALL tạo và kiểm bản nền mã hóa lúc 00:00 giờ Việt Nam, giữ ít nhất hai bản hợp lệ trên đĩa và chuyển bản mã cùng WAL tới một thư mục Cloudinary của phòng khám. MUST kiểm định danh, chạy khi Electron đóng hoặc chưa đăng nhập, bù lịch lỡ và thử lại khi có mạng. Tác vụ chỉ có quyền thêm và đọc, không có quyền xóa. Giữ OPS-02/04 và theo dõi mốc phục hồi từng nơi.

#### Scenario: OPS-09-S1 Đóng ứng dụng trước nửa đêm
- **GIVEN** máy bật, đã cấu hình ổ đĩa và Cloudinary, Electron đóng, không có người đăng nhập
- **WHEN** đến 00:00 hai đêm liên tiếp
- **THEN** có hai thế hệ đã kiểm trên đĩa, xác minh bản mã và manifest tương ứng tại cùng một đích Cloudinary

#### Scenario: OPS-09-S2 Mất mạng hoặc mất phản hồi sau upload
- **GIVEN** bản tại máy đã xác minh nhưng chưa biết kết quả Cloudinary
- **WHEN** khởi động lại rồi có mạng
- **THEN** dùng asset raw/authenticated, đối chiếu ID và SHA-256 từng phần, công bố mục lục sau khi xác minh đủ, giữ nguyên bản đã tạo và tiếp tục vận hành tại máy

#### Scenario: OPS-09-S3 Máy tắt qua giờ chạy
- **GIVEN** máy tắt lúc 00:00 và hai tín hiệu chạy bù cùng đến khi máy bật
- **WHEN** kiểm nhật ký lần chạy gần nhất
- **THEN** tạo đúng một bản bù hiện tại, ghi giờ thật và ngày bị lỡ, không dựng bản lịch sử giả

#### Scenario: OPS-09-S4 Lần tiếp theo lỗi
- **GIVEN** có hai bản tốt, ổ đầy hoặc lần kiểm bản mới thất bại
- **WHEN** tác vụ chạy lại
- **THEN** giữ nguyên hai bản tốt và lịch sử, cảnh báo tại máy, không tính tệp dở hoặc báo Cloudinary thành công

#### Scenario: OPS-09-S5 Sao lưu đêm không đủ chứng minh RPO
- **GIVEN** WAL ở Cloudinary thiếu quá 15 phút trong khi vẫn có ghi tại máy
- **WHEN** đọc tình trạng bảo vệ dữ liệu
- **THEN** hiện mốc phục hồi tại đĩa và Cloudinary riêng biệt, báo nguy cơ mất dữ liệu ngoài máy và không xác nhận đã đạt RPO

#### Scenario: OPS-09-S6 Dịch vụ dữ liệu khởi động chậm
- **GIVEN** Windows Task Scheduler gọi tác vụ bù sau khi bật máy, dịch vụ PostgreSQL của ClinicFlow chưa sẵn sàng
- **WHEN** công cụ kiểm tra lần đầu rồi thử lại khi dịch vụ sẵn sàng
- **THEN** ghi nhận chờ, không báo thành công sớm hoặc dùng cụm khác, chỉ tạo một bản hợp lệ sau khi xác minh đúng định danh

#### Scenario: OPS-09-S7 Kho Cloudinary của phòng khám
- **GIVEN** phòng khám cấp quyền gửi và kiểm bản sao tại đúng đích
- **WHEN** kiểm quyền tác vụ và thử gửi trong môi trường kiểm thử
- **THEN** gửi và kiểm được đúng đích, không có quyền xóa, không đưa khóa vào bộ cài hoặc giao diện, sai đích không đánh dấu thành công

#### Scenario: OPS-09-S8 Sai nguồn sao lưu
- **GIVEN** lịch sao lưu chạy khi cấu hình và dữ liệu có định danh khác nhau
- **WHEN** công cụ kiểm nguồn
- **THEN** không tạo hay gửi bản sao từ nguồn sai, giữ bản tốt và cảnh báo tại máy

### Requirement: SEC-07 Quyền đính chính giờ và người thực hiện sau chốt

OWNER, ADMIN và TEAM_LEAD có execution:correct SHALL được đính chính trực tiếp người hoặc giờ trên phiên đã chốt. Lý do, căn cứ, bản hiện tại và kiểm tra lịch thực tế là bắt buộc. MUST lưu bản trước và sau, người, thời điểm, giữ định danh lần thực hiện, quyền chuyên môn và kết quả gốc. Cập nhật dữ liệu dẫn xuất chịu ảnh hưởng, báo cần xuất lại và từ chối lệnh cũ hoặc thiếu quyền.

#### Scenario: SEC-07-S1 Cùng quyền tại quầy
- **GIVEN** phiên đã chốt với giờ ghi nhầm, có bằng chứng hợp lệ
- **WHEN** lần lượt thử bằng Owner, Admin, Leader trên ba bản độc lập
- **THEN** mỗi người sửa được trực tiếp, có audit, không yêu cầu người thứ hai và không mở lại phiên

#### Scenario: SEC-07-S2 Ghi cạnh tranh
- **GIVEN** hai người dựa trên cùng bản gốc
- **WHEN** một lệnh đã sửa xong rồi lệnh kia đến
- **THEN** chỉ một thay đổi có hiệu lực, lệnh cũ phải tải lại, gửi lại cùng khóa không thêm bản

#### Scenario: SEC-07-S3 Đổi ngày báo cáo
- **GIVEN** bản đã xuất có giờ kết thúc sai, giờ đúng thuộc ngày kế tiếp và lịch thực khớp
- **WHEN** đính chính qua nửa đêm
- **THEN** đánh dấu cả hai ngày cần xuất lại, dữ liệu hiện hành chỉ tính ở ngày đúng, giữ bản đã giao và lịch sử sửa

#### Scenario: SEC-07-S4 Thiếu quyền hoặc sai phạm vi
- **GIVEN** phiên bị thu hồi hoặc người trực cố sửa y lệnh qua lệnh đính chính giờ và người thực hiện
- **WHEN** gửi thẳng lệnh
- **THEN** từ chối, không thay đổi dữ liệu nghiệp vụ, có audit bị từ chối

#### Scenario: SEC-07-S5 Đính chính và nhắc cùng giao dịch
- **GIVEN** bản ngày đã xuất
- **WHEN** ghi sự kiện nhắc thất bại sau cập nhật giờ
- **THEN** rollback đính chính và dữ liệu dẫn xuất, không gửi sự kiện thành công

### Requirement: RPT-03 Danh sách liệu trình vượt số buổi

Người có reports:read SHALL lọc theo bệnh nhân, liệu trình và trạng thái, xem một dòng cho mỗi courseId có số buổi đã tính lớn hơn tổng đã duyệt. Hiển thị bệnh nhân, đợt, trạng thái, số thực, tổng và phần vượt. MUST giữ cả đợt đã kết thúc, bỏ tổng chưa xác nhận và lượt chỉ mới dự kiến. Giữ nguyên 11 KPI và cột Excel RPT-02.

#### Scenario: RPT-03-S1 Chưa phát sinh vượt
- **GIVEN** A đã 10/10, có xác nhận cho lần kế và B đang chờ duyệt tổng
- **WHEN** đọc danh sách
- **THEN** cả hai chưa xuất hiện, phát sinh cảnh báo trước lượt của A độc lập

#### Scenario: RPT-03-S2 Hai người cùng phục vụ
- **GIVEN** lần thứ 11 của A được hai người phục vụ và đã tính đúng một buổi
- **WHEN** xem báo cáo và xuất Excel ngày
- **THEN** danh sách có một dòng 11/10 vượt 1, Excel có hai dòng cho thủ thuật đó và giữ nguyên cột

#### Scenario: RPT-03-S3 Hai đợt cùng bệnh nhân
- **GIVEN** đợt trước đã đóng 12/10 từ lịch sử nhập hợp lệ, đợt này đang mở 9/8
- **WHEN** nhập lại cùng nguồn rồi lọc trạng thái
- **THEN** toàn bộ có hai dòng theo hai đợt, lọc đã đóng chỉ còn 12/10 vượt 2

#### Scenario: RPT-03-S4 Phân quyền
- **GIVEN** phiên người trực đã bị thu hồi sau khi xem trước tệp lịch sử
- **WHEN** yêu cầu danh sách trực tiếp
- **THEN** từ chối, không lộ dữ liệu bệnh nhân hoặc kết quả đã lưu của người trước

### Requirement: RPT-04 Theo dõi ngày cần xuất lại sau đính chính

Sau SEC-07 ảnh hưởng bản đã xuất, hệ thống SHALL lưu bền ngày cũ và ngày mới theo actualEndedAt tại Việt Nam, gộp cùng ngày. Chỉ gỡ nhắc đúng ngày khi người có quyền đã lưu thành công bản đầy đủ bao gồm lần sửa mới nhất. MUST giữ nhắc qua khởi động, hủy, lỗi, lọc thiếu hoặc xác nhận cũ, giữ tệp đã giao nguyên vẹn.

#### Scenario: RPT-04-S1 Sửa hai lần cùng ngày
- **GIVEN** ngày D đã xuất rồi đổi người hai lần
- **WHEN** khởi động lại và xem danh sách
- **THEN** D xuất hiện một lần đến khi lưu trọn ngày có cả hai sửa đổi

#### Scenario: RPT-04-S2 Ngày cũ rỗng
- **GIVEN** chuyển lần duy nhất từ D sang D+1 sau khi xuất
- **WHEN** lưu trọn D với tiêu đề và metadata
- **THEN** chỉ gỡ D, vẫn nhắc D+1 tới khi lưu đủ ngày đó

#### Scenario: RPT-04-S3 Không ghi được tệp
- **GIVEN** ngày D đang cần xuất lại
- **WHEN** xem trước, tải một phần, hủy lưu hoặc đĩa báo lỗi sau khi máy chủ tạo xong
- **THEN** D vẫn cần xuất lại, không ghi nhận đã lưu

#### Scenario: RPT-04-S4 Bản cũ đến muộn
- **GIVEN** đang tạo lại báo cáo thì có thêm đính chính của ngày đó
- **WHEN** ghi nhận bản trước lần sửa mới nhất hoặc gửi lại biên nhận cũ
- **THEN** giữ nhắc mới, không xóa hay tạo trùng nhắc

#### Scenario: RPT-04-S5 Đổi người hoặc phục hồi
- **GIVEN** đã tạo bản đầy đủ trước khi đổi người trực hoặc đổi epoch
- **WHEN** gửi xác nhận của phiên cũ
- **THEN** từ chối, vẫn nhắc những ngày chưa đối chiếu, người đủ quyền có thể xuất lại từ dữ liệu hiện tại

### Requirement: OPS-10 Cảnh báo dung lượng ổ sao lưu tại máy

Lịch sao lưu SHALL kiểm ổ đích thực theo ngưỡng GB dương do phòng khám cấu hình. Cảnh báo tại máy khi thấp hơn ngưỡng hoặc không đủ chỗ cho bản kế tiếp, kể cả khi Electron đóng. MUST giữ bản tốt, WAL và trạng thái chưa xác minh nếu thiếu dữ kiện. Không dự báo số ngày, tự xóa hoặc coi cảnh báo dung lượng là thành công sao lưu.

#### Scenario: OPS-10-S1 Biên theo GB
- **GIVEN** đặt 20 GB làm ví dụ và đủ chỗ cho bản kế
- **WHEN** đọc 20 tỷ byte rồi ít hơn một byte
- **THEN** chỉ lần sau báo dưới ngưỡng, vẫn chạy nếu đủ chỗ

#### Scenario: OPS-10-S2 Bản kế lớn hơn chỗ trống
- **GIVEN** ngưỡng 20 GB, ổ còn 25 GB, cần 30 GB
- **WHEN** tác vụ chạy lúc Electron đóng và mất mạng
- **THEN** ghi thiếu chỗ tại máy, không báo thành công, giữ bản tốt và WAL, quầy đọc được cảnh báo khi mở lại

#### Scenario: OPS-10-S3 Ngưỡng thay đổi
- **GIVEN** người có quyền thay ngưỡng và lưu phiên bản
- **WHEN** lịch chạy lại rồi thử gửi giá trị 0, số âm hoặc thay bằng tài khoản thiếu quyền
- **THEN** đọc ngưỡng đã lưu, từ chối thay đổi sai, có audit và không áp giá trị cố định

#### Scenario: OPS-10-S4 Không đo được
- **GIVEN** ổ đích không truy cập được hoặc chưa đủ dữ kiện tính kích thước
- **WHEN** đọc trạng thái
- **THEN** nêu rõ phần chưa xác định, không báo đủ chỗ từ một ước tính trống, phân biệt mất ổ với thấp hơn ngưỡng
