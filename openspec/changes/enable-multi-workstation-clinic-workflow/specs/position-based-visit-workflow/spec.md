## ADDED Requirements

### Requirement: POS-01 Phân quyền theo công việc và dữ liệu được giao
ClinicFlow MUST hỗ trợ tài khoản cá nhân cho tiếp nhận, điều phối, bác sĩ, người hướng dẫn, kỹ thuật viên và người hoàn thiện hồ sơ. Quyền do máy chủ kiểm tra theo vai trò và phạm vi công việc. Chủ phòng khám và quản trị viên quản lý cấp quyền theo SEC-02. Vị trí máy không tự cấp quyền và đăng nhập không đổi trạng thái đi làm.

#### Scenario: POS-01-S1 Người làm nhiều nhiệm vụ
- **GIVEN** một người được cấp cả vai trò bác sĩ và hồ sơ
- **WHEN** người đó chuyển từ công việc bác sĩ sang hoàn thiện hồ sơ
- **THEN** chỉ phạm vi đang chọn được sử dụng và mỗi thao tác lưu đúng tài khoản, vai trò, máy và giờ
- **AND** vai trò hồ sơ không tự cho phép sửa chỉ định

#### Scenario: POS-01-S2 Truy cập ngoài nhiệm vụ
- **GIVEN** kỹ thuật viên T chỉ được giao bước K1
- **WHEN** T yêu cầu xem chi tiết bước K2 của người khác hoặc xuất báo cáo toàn phòng khám
- **THEN** bị từ chối ngay cả khi biết mã đích, không thấy dữ liệu hạn chế trong danh sách, thông báo hay bản xuất

#### Scenario: POS-01-S3 Thiếu liên kết nhân viên
- **GIVEN** tài khoản chưa được liên kết đúng nhân viên chuyên môn
- **WHEN** quản trị viên định cấp quyền bác sĩ hoặc kỹ thuật viên
- **THEN** yêu cầu bị từ chối kèm lý do, các quyền trước đó được bảo toàn

### Requirement: POS-02 Tiếp nhận và chuyển đúng lượt
Quầy SHALL giữ đúng định danh bệnh nhân, lượt và liệu trình khi chuyển việc. Chỉ đưa vào danh sách khám khi cần khám tại chỗ. Chỉ định có sẵn phải được kiểm tra đúng nguồn, hiệu lực và giới hạn trước khi xếp hàng.

#### Scenario: POS-02-S1 Hai người trùng tên
- **GIVEN** hai bệnh nhân cùng tên có mã khác nhau và người trực đã đối chiếu đúng người P01
- **WHEN** quầy chuyển lượt L01 của P01 sang chờ khám
- **THEN** bàn khám được phân công thấy đúng mã L01 và P01, quầy theo dõi được trạng thái mà không tìm lại từ đầu
- **AND** thời gian khám thực tế chưa bắt đầu

#### Scenario: POS-02-S2 Cùng liệu trình và chỉ định còn hiệu lực
- **GIVEN** bệnh nhân quay lại có sổ đã ký khớp chỉ định còn hiệu lực và mọi điều kiện hiện hành đều đạt
- **WHEN** người trực xác nhận có mặt và đã đối chiếu đúng sổ
- **THEN** lượt mới vào hàng chờ điều trị một lần với căn cứ đúng phiên bản, không tạo cuộc khám giả hoặc tự bắt đầu thủ thuật

#### Scenario: POS-02-S3 Thiếu chứng cứ hoặc thay đổi chỉ định
- **GIVEN** hồ sơ có tiến độ 3/10 nhưng thiếu căn cứ còn hiệu lực, sổ khác chỉ định hoặc cần rà soát
- **WHEN** quầy thử đưa vào hàng chờ điều trị
- **THEN** hiển thị phần phải xác minh hoặc phê duyệt lại, giữ đúng lượt đang mở và chưa giữ giường

### Requirement: POS-03 Bác sĩ nhận và kết thúc khám
Bác sĩ SHALL nhận đúng lượt được giao, ghi kết quả và chỉ định trong phạm vi chuyên môn theo INT-03, INT-05, INT-06, INT-11, INT-14 và INT-15. Phân biệt người thao tác, người thực hiện, người xác nhận và nguồn.

#### Scenario: POS-03-S1 Bàn giao có đủ chỉ định
- **GIVEN** bác sĩ D đã bắt đầu khám L01 và có kết quả, chỉ định, mã bệnh, tổng buổi và căn cứ hợp lệ
- **WHEN** D xác nhận hoàn tất khám
- **THEN** quầy thấy kết quả và trạng thái kế tiếp đúng L01, lịch sử ghi D, trả bàn và nhân viên theo đệm và chỉ chuyển chờ điều trị một lần

#### Scenario: POS-03-S2 Khám xong còn thiếu dữ kiện
- **GIVEN** đã khám thực tế nhưng chưa có tổng buổi cần thiết
- **WHEN** bác sĩ kết thúc khám và ghi nhận phần còn thiếu
- **THEN** lượt chờ bổ sung, bàn và người được trả sau đệm, có thể bổ sung vào kết quả cũ mà không khám lại hay giữ giường

#### Scenario: POS-03-S3 Người khám đã thay đổi
- **GIVEN** D đang giữ bản nháp và nhiệm vụ đã bàn giao hợp lệ sang bác sĩ khác
- **WHEN** D gửi kết quả theo bản phân công cũ
- **THEN** hệ thống từ chối, báo cần đối chiếu và không ghi đè kết quả mới

### Requirement: POS-04 Kỹ thuật viên xác nhận phần việc của mình
Kỹ thuật viên MUST chỉ bắt đầu và hoàn tất từng phần việc được giao sau kiểm tra lại người, giường, bước, năng lực, thời gian, bàn giao và nguồn lực. Lệnh cá nhân lấy người thực hiện từ liên kết tài khoản. Quyền xác nhận phần việc không bao gồm quyền tự phân công, duyệt chuyên môn hoặc chỉnh lịch sử.

#### Scenario: POS-04-S1 Hai người cùng thực hiện
- **GIVEN** T1 làm bước đầu và T2 được giao bước kết thúc của cùng một lần điện châm
- **WHEN** mỗi người xác nhận phần việc đã thực hiện theo thứ tự
- **THEN** lịch sử và báo cáo ghi đúng hai người, thời gian thực và giờ ghi, thủ thuật chỉ được tính một lần

#### Scenario: POS-04-S2 Tranh chấp sau bàn giao
- **GIVEN** bước K1 đã chuyển từ T1 sang T2, T1 còn đang xem dữ liệu cũ
- **WHEN** T1 cố hoàn thành K1
- **THEN** lệnh bị từ chối, dữ liệu của T1 được làm mới theo quyền và chỉ T2 có quyền tiếp tục phần được giao

#### Scenario: POS-04-S3 Tạm dừng cần xác nhận chuyên môn
- **GIVEN** bước máy bị tạm dừng và chưa có xác nhận chuyên môn cho phép tiếp tục
- **WHEN** kỹ thuật viên đề nghị chạy tiếp
- **THEN** bước vẫn tạm dừng, các tài nguyên thực tế còn được giữ và quầy thấy việc cần xử lý

#### Scenario: POS-04-S4 Nhân viên trực quầy nhập thay
- **GIVEN** Điều phối có quyền ghi thay riêng theo POS-14 và EXE-05 và biết người thực hiện thực tế
- **WHEN** Điều phối ghi thay có lý do và căn cứ cho bước đã thực hiện
- **THEN** nhật ký phân biệt người nhập, người làm, căn cứ và các mốc giờ, kỹ thuật viên thử xác nhận lần nữa không tạo lần thực hiện mới

### Requirement: POS-05 Phòng hồ sơ và điều kiện ra viện
Theo POS-15, hệ thống SHALL chỉ chuyển sai lệch trong đợt cho Hồ sơ và yêu cầu rà tổng thể cuối đợt. Chỉ người được cấp quyền hồ sơ được xác nhận hoàn thiện. Hành vi này độc lập với vệ sinh, đếm buổi, đóng liệu trình có căn cứ chuyên môn và tính tiền.

#### Scenario: POS-05-S1 Hồ sơ còn thiếu
- **GIVEN** lượt đã chốt kết quả điều trị, giường đã xác nhận sạch, hồ sơ thiếu một mục
- **WHEN** người phụ trách hồ sơ trả lại kèm lý do
- **THEN** người phụ trách bước tương ứng thấy việc cần bổ sung, chưa được ghi ra viện, giường vẫn sẵn sàng và số buổi không thay đổi

#### Scenario: POS-05-S2 Đủ căn cứ ra viện
- **GIVEN** đã đối chiếu đầy đủ và không còn yêu cầu mở và người có quyền đã kết thúc liệu trình theo INT-16
- **WHEN** người phụ trách hồ sơ xác nhận hoàn thiện và ghi nhận ra viện
- **THEN** quầy thấy thời điểm, người xác nhận và đúng đợt đã ra viện, không tự cộng buổi, tạo dịch vụ hay sửa chỉ định

#### Scenario: POS-05-S3 Xác nhận vượt quyền hoặc lặp
- **GIVEN** một hồ sơ đang chờ và kỹ thuật viên chỉ có quyền thực hiện bước
- **WHEN** kỹ thuật viên thử đánh dấu hồ sơ đã hoàn tất
- **THEN** hồ sơ giữ trạng thái chờ và chỉ người có quyền hồ sơ mới thấy thao tác hoàn thiện

#### Scenario: POS-05-S4 Đính chính sau khi hoàn thiện
- **GIVEN** hồ sơ đã hoàn thiện và dữ kiện cần đối chiếu bị đính chính theo EXE-11
- **WHEN** người phụ trách mở danh sách hồ sơ
- **THEN** thấy yêu cầu rà lại, giữ lịch sử xác nhận trước đó và việc xuất lại báo cáo theo RPT-04
- **AND** không tự ghi mới một lần ra viện hoặc mở lại tài nguyên

### Requirement: POS-06 Màn hình công việc và lỗi giữa các trạm
Mỗi vị trí SHALL có danh sách công việc đúng quyền, nhận diện rõ người, lượt, trạng thái, bước kế tiếp và điểm đang chờ. Khi dữ liệu đổi, hệ thống MUST bảo vệ đích thao tác và nháp còn hợp lệ trong phiên. Nhắc việc chỉ tới người được phép.

#### Scenario: POS-06-S1 Danh sách đổi thứ tự
- **GIVEN** người dùng đang nhập cho L01 và L02 xuất hiện ở đầu danh sách
- **WHEN** người dùng xác nhận bằng bàn phím
- **THEN** hành động vẫn gắn với L01, khi phiên bản đã đổi phải đối chiếu trước khi ghi

#### Scenario: POS-06-S2 Đóng lớp trên cùng
- **GIVEN** người dùng mở hộp xác nhận trên ngăn chi tiết có nháp
- **WHEN** nhấn Escape hoặc nhấp ngoài khi chưa ghi
- **THEN** chỉ lớp xác nhận đóng, nháp được giữ và focus trở về đúng điều khiển
- **AND** trong lúc đang ghi không thể đóng hoặc gửi hai lần

#### Scenario: POS-06-S3 Nhắc việc đúng người
- **GIVEN** một bước của T1 quá hạn trong khi T2 cũng đang trực
- **WHEN** máy chủ phát nhắc việc
- **THEN** T1 và người điều phối có quyền thấy việc cần xử lý, T2 không nhận dữ liệu bước đó
- **AND** xác nhận đã thấy không tự kết thúc bước hoặc giải phóng giường

### Requirement: POS-07 Ghép bàn và duy trì lựa chọn nhận việc
Điều phối SHALL thay đổi độc lập Nhận khám và Nhận điều trị trong năng lực đã duyệt. Cả hai và Đi làm/Nghỉ giữ qua ca và ngày. Tiếp nhận được chuyển khám. Máy chủ tự ghép từng lượt cần khám với một bàn hoạt động sẵn sàng và một bác sĩ đủ điều kiện có lịch trống, kiểm lại khi chốt và cho Điều phối can thiệp.

#### Scenario: POS-07-S1 Chỉ có quyền tiếp nhận
- **GIVEN** A có quyền Tiếp nhận, B kiêm Điều phối
- **WHEN** A chuyển khám rồi thử đổi nhiệm vụ của bác sĩ
- **THEN** lượt được chuyển nhưng A bị từ chối đổi nhiệm vụ, B được đổi trong phạm vi

#### Scenario: POS-07-S2 Hai bàn một người
- **GIVEN** hai bàn trống và bác sĩ duy nhất đang bận
- **WHEN** hai người cùng chờ và bác sĩ rảnh trở lại
- **THEN** chỉ một lượt được ghép, lượt kia vẫn chờ, không giữ hai bàn hay tự tính giờ khám

#### Scenario: POS-07-S3 Qua ngày
- **GIVEN** nhân viên đi làm đã tắt cả hai loại việc và có việc thực tế
- **WHEN** quầy mở ca mới
- **THEN** hai lựa chọn vẫn tắt, tình trạng đi làm và việc thật được giữ, nhân viên mới vẫn nghỉ

#### Scenario: POS-07-S4 Thiếu điều kiện
- **GIVEN** bác sĩ vừa xin nghỉ hoặc hết năng lực trước khi nhận
- **WHEN** điều phối chốt theo danh sách cũ
- **THEN** bị từ chối và xét lại người phù hợp khác, không đợi người quen

### Requirement: POS-08 Hỗ trợ nhập nháp và phạm vi chỉ định
Bác sĩ SHALL tự nhập hoặc chủ động chuyển đúng lượt để Hồ sơ nhập nháp theo sổ ký trên cùng biểu mẫu. Chỉ bác sĩ đủ quyền xác nhận bản hiện hành và phạm vi thay đổi. Giữ riêng người nhập, khám và xác nhận.

#### Scenario: POS-08-S1 Trực tiếp hoặc nhờ hỗ trợ
- **GIVEN** bác sĩ tự hoàn tất L1 và chỉ gửi L2 nhờ nhập
- **WHEN** người hỗ trợ mở danh sách
- **THEN** chỉ thấy yêu cầu L2, không tự sinh việc khi thiếu dữ kiện, không buộc nhập hai lần

#### Scenario: POS-08-S2 Đối chiếu thay đổi
- **GIVEN** sổ ký đúng lượt khác mẫu chọn nhanh ở một mục thêm và một mục bỏ
- **WHEN** Hồ sơ sửa bản nháp theo sổ rồi gửi lại
- **THEN** bác sĩ thấy cả hai chênh lệch trước và sau cùng người sửa, bản cũ không ký được, chưa vào hàng đến khi bác sĩ xác nhận bản mới

#### Scenario: POS-08-S3 Thiếu căn cứ
- **GIVEN** sổ mờ hoặc người hỗ trợ thử sửa bản đã ký
- **WHEN** gửi bản sửa
- **THEN** giữ bản xác nhận, yêu cầu làm rõ và không thay gói dùng chung

#### Scenario: POS-08-S4 Một buổi hoặc cả phần còn lại
- **GIVEN** chỉ định A còn hiệu lực trong cùng đợt
- **WHEN** bác sĩ xác nhận B chỉ buổi này hoặc từ buổi này đến hết đợt
- **THEN** lần sau đối chiếu lần lượt A hoặc B, giữ tổng buổi và lịch sử

### Requirement: POS-09 Đo huyết áp cho lượt mới và quay lại
Cả lượt mới và quay lại SHALL cần xác nhận Đã đo trước phân giường. Chỉ nhân viên y tế có quyền đo tự ghi bằng tài khoản cá nhân. Hai số tùy chọn. Giữ mốc chờ gốc, không suy diễn chuyên môn.

#### Scenario: POS-09-S1 Chưa xác nhận
- **GIVEN** lượt trước đã đo và lượt này mới nhập số
- **WHEN** thử gán tay, gợi ý hoặc Auto
- **THEN** đều chưa xếp được, không giữ giường, lượt sau đủ điều kiện vẫn được xét

#### Scenario: POS-09-S2 Xác nhận không nhập số
- **GIVEN** nhân viên y tế được cấp quyền thực sự đã đo trên lượt đang chờ
- **WHEN** xác nhận ở một máy được phép
- **THEN** lưu xác nhận, người và giờ dù thiếu cả hai số, không thay bằng 0 hoặc số cũ, xét lại theo mốc gốc khi đủ các điều kiện khác

#### Scenario: POS-09-S3 Ngoại lệ
- **GIVEN** đang cần hỏi bác sĩ và chưa xác nhận đủ điều kiện
- **WHEN** hết thời gian chờ hoặc người chỉ có quyền tiếp nhận thử xác nhận
- **THEN** chưa phân giường, xử lý trực tiếp với bác sĩ và điều phối khi cần, không tự duyệt hoặc bắt tạo thông báo

### Requirement: POS-10 Phân biệt quên sổ và chỉ định ngoài
Tiếp nhận SHALL đối chiếu sổ khớp để chuyển thẳng khi hợp lệ. Thiếu sổ giữ lượt cho bác sĩ xác minh. Chỉ định ngoài cần bác sĩ có quyền riêng kiểm phiếu gốc trực tiếp, giữ dữ kiện và nguồn, không lưu ảnh phiếu.

#### Scenario: POS-10-S1 Quên sổ
- **GIVEN** đúng bệnh nhân đã có chỉ định trong đợt
- **WHEN** bác sĩ xác minh trên phần mềm rằng có thể tiếp tục
- **THEN** vào hàng một lần khi đủ điều kiện, chờ đo, không tạo lần khám giả

#### Scenario: POS-10-S2 Hai người cùng thấy phiếu
- **GIVEN** Tiếp nhận nhập nguồn và gửi một yêu cầu chung, hai bác sĩ có quyền cùng mở
- **WHEN** người cầm phiếu xác nhận đủ căn cứ sau đối chiếu và người kia gửi bản cũ
- **THEN** một kết quả, truy được nguồn, người nhập và bác sĩ, người sau phải tải lại, mở xem không giữ độc quyền

#### Scenario: POS-10-S3 Cần khám tại chỗ
- **GIVEN** bác sĩ được phép đã đối chiếu phiếu và yêu cầu khám
- **WHEN** Điều phối thử xác minh thay
- **THEN** bị từ chối, giữ đúng lượt chuyển chờ khám, không giữ giường hoặc phát sinh công khám từ việc xác minh

### Requirement: POS-11 Rà soát loại bệnh theo người
Cơ sở SHALL dùng chính sách phiên bản theo loại, theo thủ thuật hoặc kết hợp. Với khách này cảnh báo loại ở ngày 21, độc lập kỳ hồ sơ 7 ngày. Kiểm lúc duyệt, phân công và trước bước mới. Không tự đổi mã, ép thay thủ thuật, khóa mã theo kỳ, đóng đợt hoặc dừng việc thật. Chỉ bác sĩ đúng quyền xác nhận thay đổi có căn cứ.

#### Scenario: POS-11-S1 Ranh ngày theo W3A
- **GIVEN** bác sĩ xác nhận Vai ngày 01/12, tính ngày lịch Việt Nam gồm cả ngày vắng, đã xuất hai kỳ
- **WHEN** chuyển từ ngày 20 sang 21/12
- **THEN** hiện cảnh báo Vai ngày 21 kèm mốc gốc, ngày 07 và 14 không khóa Vai, việc xuất kỳ ba không xóa cảnh báo

#### Scenario: POS-11-S2 Đánh giá tại mốc
- **GIVEN** bác sĩ có quyền đã xem lịch sử và căn cứ
- **WHEN** xác nhận tiếp tục Vai hoặc có đánh giá mới xác nhận Lưng
- **THEN** ghi người, giờ, căn cứ và kết quả, tiếp tục giữ gốc Vai hoặc tạo mốc Lưng khi thực sự thay đổi, bảo toàn mọi chỉ định trước đó

#### Scenario: POS-11-S3 Ba chế độ
- **GIVEN** ngày 21 của loại và thủ thuật chạm giới hạn theo lần, chưa đủ điều kiện dùng lại
- **WHEN** xét theo loại, theo thủ thuật rồi kết hợp
- **THEN** lần lượt thấy cảnh báo loại, chặn thủ thuật hoặc cả hai, giữ INT-06 độc lập, không dùng số lần hoặc khoảng chờ thay số ngày theo loại

#### Scenario: POS-11-S4 Tách nhóm bệnh
- **GIVEN** một người có hai mã cùng loại, một bệnh kèm và một người khác cũng có cùng loại
- **WHEN** đổi phiên bản mã, thêm bệnh kèm, thay kỹ thuật hay quay lại loại cũ trong cùng đợt
- **THEN** giữ mốc riêng theo người, đợt và loại chính, không đặt lại do các thay đổi trên, không tự thêm bệnh

#### Scenario: POS-11-S5 Thiếu ngày gốc
- **GIVEN** dữ liệu cũ thiếu ngày có căn cứ
- **WHEN** kiểm tra lượt
- **THEN** hiện chưa rõ để đối chiếu, không tự lấy ngày nhập, ngày phân bàn hoặc ngày xuất thay thế

### Requirement: POS-12 Duyệt chuyên môn có phạm vi
Máy chủ SHALL tách quyền đánh giá loại và rà soát chuỗi mã. Khi đã có đủ số lượt hoàn tất liên tiếp cùng mã chính theo ngưỡng được duyệt (khởi tạo 42), từng lượt tiếp theo còn đạt ngưỡng phải rà soát riêng trên đúng lịch sử theo INT-06. Khi chưa có bác sĩ đủ quyền, giữ yêu cầu chờ trên lượt, chưa giữ giường. Mỗi nội dung có kết quả, căn cứ, lý do, người và thời điểm riêng.

#### Scenario: POS-12-S1 Hai nội dung
- **GIVEN** bác sĩ cần đánh giá loại đồng thời có yêu cầu rà chuỗi mã
- **WHEN** bác sĩ có đủ hai quyền xác nhận chung sau khi xem từng mục
- **THEN** ghi hai quyết định trong cùng lần xác nhận, giữ nguyên mã nếu chưa có thay đổi thật, lần sau vẫn rà soát nếu còn ở ngưỡng

#### Scenario: POS-12-S2 Thiếu một quyền
- **GIVEN** bác sĩ đã xử lý phần thuộc quyền mình
- **WHEN** mở danh sách ở máy khác
- **THEN** chỉ phần còn lại xuất hiện cho các bác sĩ đủ quyền, không đổi bác sĩ khám, không ký lại phần đã đạt hoặc giữ giường

#### Scenario: POS-12-S3 Bổ sung và trả lại
- **GIVEN** yêu cầu chung còn thiếu căn cứ
- **WHEN** bác sĩ chọn Yêu cầu bổ sung rồi người phụ trách bổ sung và gửi lại
- **THEN** việc tạm rời hàng duyệt rồi trở lại đúng nhóm, giữ lịch sử và chỉ một người chốt được phiên bản đó

#### Scenario: POS-12-S4 Từ chối và ra về
- **GIVEN** bác sĩ Không phê duyệt, chưa điều trị
- **WHEN** người bệnh thực sự ra về và Tiếp nhận hoặc Điều phối có quyền xác nhận
- **THEN** đóng lượt không điều trị một lần, dùng lại lý do, không cộng buổi hoặc đóng đợt, vẫn vệ sinh khi giường đã dùng, không tự đóng khi vừa từ chối và không chuyển vòng nếu thiếu căn cứ mới

### Requirement: POS-13 Ba cách đếm và ngoại lệ liệu trình
Mỗi bệnh nhân SHALL có giới hạn chung trong ngày Việt Nam trên mọi mã và ca. Bình thường một buổi, ngoại lệ do bác sĩ xác nhận ngày và tổng gồm buổi đầu. Chỉ tiêu hao một lượt khi thực sự bắt đầu bước điều trị đầu tiên. Chờ xác nhận vượt giữ mốc nhưng không giữ giường. Phải kiểm lại khi tiến độ thay đổi. Tách tổng đợt và giá trị dịch vụ.

#### Scenario: POS-13-S1 Trở lại cùng ngày
- **GIVEN** cho phép hai buổi hôm nay và buổi trước chưa chốt vệ sinh
- **WHEN** tiếp nhận trước rồi sau khi lượt cũ đã chốt
- **THEN** lần đầu bị chặn, sau đó tạo riêng một lượt nếu đủ căn cứ, không xin lại chỉ vì cùng ngày, kiểm lại sổ, chỉ định, đo và điều kiện mới

#### Scenario: POS-13-S2 Chưa rõ ngày áp dụng
- **GIVEN** đã dùng một suất và chỉ định hai buổi thuộc ngày khác
- **WHEN** bệnh nhân quay lại với mã khác trong ca sau
- **THEN** giữ lượt chờ bác sĩ xác nhận đúng ngày, chưa xếp giường, Tiếp nhận không tăng tổng

#### Scenario: POS-13-S3 Dừng hẳn
- **GIVEN** bệnh nhân đã dùng giường và bắt đầu bước đầu rồi dừng giữa chừng
- **WHEN** Điều phối có quyền riêng chọn bảo lưu kèm lý do
- **THEN** hủy phần chưa làm, vệ sinh, không cộng tiến độ, vẫn mất một suất ngày, giữ các thủ thuật đã hoàn thành

#### Scenario: POS-13-S4 Tính đúng một lần
- **GIVEN** cùng buổi đã bắt đầu, bàn giao và tạm dừng, người có quyền chọn tính khi ngừng hẳn với lý do
- **WHEN** chốt vệ sinh cuối và gửi lại cùng lệnh
- **THEN** chỉ cộng một buổi vào đợt, một suất ngày, dùng giường chưa bắt đầu vẫn phải vệ sinh nhưng chưa tiêu suất

#### Scenario: POS-13-S5 Vượt tổng
- **GIVEN** liệu trình đang mở đã đạt 10/10
- **WHEN** Tiếp nhận chuyển cho Điều phối được cấp quyền vượt hoặc quản lý có quyền
- **THEN** thấy dự kiến 11/10 và vượt 1, chỉ tiếp tục sau xác nhận có căn cứ và lý do riêng lượt, không tăng tổng duyệt

### Requirement: POS-14 Tự ghi, ghi thay và tiếp tục sau sự cố
Kỹ thuật viên MUST làm đúng việc cá nhân trên trình duyệt được duyệt. Điều phối hoặc Hướng dẫn có quyền riêng được ghi thay việc có thật với căn cứ, lý do, người làm và giờ thực. Duyệt chạy tiếp cần bác sĩ khác với người thực hiện, có quyền riêng, đang làm và đủ năng lực.

#### Scenario: POS-14-S1 Rời máy
- **GIVEN** T đăng nhập bằng mật khẩu và đã hoàn thành một số phần việc
- **WHEN** chọn Xác nhận và đăng xuất cho phần việc cuối đang chọn
- **THEN** ghi một lần rồi kết thúc phiên tại máy, người kế tiếp không thấy nháp, đăng xuất riêng không hoàn tất việc

#### Scenario: POS-14-S2 Ghi thay
- **GIVEN** T báo trực tiếp hoặc Điều phối có quyền đã tự xác minh
- **WHEN** Điều phối chọn lý do và ghi thay giờ thực tế
- **THEN** truy đúng lượt, bước, người làm, người ghi, hai mốc giờ và căn cứ, không yêu cầu tệp hoặc T ký lại

#### Scenario: POS-14-S3 Tự duyệt dưới tên khác
- **GIVEN** bác sĩ D là người thực hiện thực, quầy ghi thay
- **WHEN** D đổi máy và đề nghị duyệt tiếp tục sau sự cố
- **THEN** bị từ chối theo định danh nhân viên thực, giữ tài nguyên đang dùng

#### Scenario: POS-14-S4 Đúng lần dừng
- **GIVEN** bác sĩ khác đang làm, có quyền và đủ năng lực xác nhận căn cứ cho lần dừng thứ nhất
- **WHEN** người được giao kiểm lại và tiếp tục rồi dừng lần hai
- **THEN** phê duyệt không tự chạy máy, không tái sử dụng lần một và không đổi bác sĩ chỉ định

#### Scenario: POS-14-S5 Ghi thay có căn cứ
- **GIVEN** nhân viên hướng dẫn được giao lượt nhưng chưa có quyền ghi thay
- **WHEN** thử xác nhận thay, sau đó được cấp riêng quyền, xác thực lại và cung cấp căn cứ theo Q41
- **THEN** lần đầu bị từ chối, lần sau chỉ ghi bước có thật một lần, lưu riêng người nhập, người làm, lý do và giờ, không tự cấp công hoặc quyền duyệt

### Requirement: POS-15 Kết thúc đợt và xử lý ngoại lệ hồ sơ
Hệ thống SHALL tách kết thúc điều trị khỏi rà soát hành chính. Yêu cầu bổ sung thuộc đợt, truy được lượt và mục liên quan. Hoàn thiện và ghi nhận ra viện theo phương án 17C/19A chờ đối chiếu G2. Không yêu cầu xác nhận lặp mọi buổi đủ dữ kiện.

#### Scenario: POS-15-S1 Kết thúc sớm
- **GIVEN** người bệnh xin ngừng ở 6/15 hoặc được chuyển viện, đã hết lượt, vệ sinh và việc tính buổi
- **WHEN** bác sĩ xác nhận trực tiếp hoặc Điều phối có quyền ghi theo giấy bác sĩ ký
- **THEN** lưu 6/15, lý do, nguồn, bác sĩ, ngày ký, người và giờ nhập, nơi chuyển tùy chọn, không lưu ảnh giấy, không tự ra viện

#### Scenario: POS-15-S2 Còn việc
- **GIVEN** đủ 15/15 nhưng còn việc điều trị hoặc quyết định bảo lưu chưa xử lý
- **WHEN** Hồ sơ hoặc người có quyền kết thúc yêu cầu đóng đợt
- **THEN** đều chưa thể đóng, Hồ sơ không tự quyết định chuyên môn

#### Scenario: POS-15-S3 Sai sót giữa đợt
- **GIVEN** dữ liệu thiếu hoặc giấy khác phần đã nhập ở buổi 6
- **WHEN** Hồ sơ A gửi một yêu cầu có mục và lý do, người có quyền nguồn sửa và gửi lại
- **THEN** cảnh báo tự hết nếu đã đúng nhưng yêu cầu vẫn chờ Hồ sơ, B có quyền kiểm được giải quyết hoặc trả tiếp kèm lý do và toàn bộ lịch sử

#### Scenario: POS-15-S4 Rà soát cuối đợt
- **GIVEN** đợt đã được đóng đúng thẩm quyền, đủ dữ liệu các buổi thực, không còn yêu cầu và đã đối chiếu giấy thủ công
- **WHEN** Hồ sơ có quyền xác nhận theo bác sĩ trực tiếp hoặc ghi nhận căn cứ giấy đã ký
- **THEN** một thao tác lưu hoàn thiện và ra viện đúng một lần, giữ hai nguồn tách biệt với người nhập, không đòi ký từng buổi, không cần quầy bấm lại

#### Scenario: POS-15-S5 Đính chính trước và sau
- **GIVEN** giấy kết thúc đợt bị nhập sai
- **WHEN** Điều phối được cấp quyền đối chiếu bản gốc, sửa có lý do và gửi lại
- **THEN** Hồ sơ kiểm phần sửa, chặn ra viện nếu chưa ghi, nếu đã ghi thì giữ mốc và người gốc, đánh dấu cần kiểm lại, không buộc duyệt quản trị

### Requirement: POS-16 Theo dõi liên tục điều trị
Danh sách theo dõi SHALL chỉ cho tài khoản được cấp riêng lọc theo khoảng trên các đợt mở. Mọi mốc tính theo ngày thực tế Việt Nam. Không tự liên hệ, gán bỏ điều trị, giữ chỗ, đóng đợt hay phát sinh lượt.

#### Scenario: POS-16-S1 Đã bắt đầu
- **GIVEN** buổi gần nhất bắt đầu ngày 10, dừng và bảo lưu, nhập ngày 11
- **WHEN** tra ngày 12 sau lần đến nhưng chưa điều trị thêm
- **THEN** hiện ngày 10 và 2 ngày chưa điều trị, không lấy lần tiếp nhận hay lần làm bước sau

#### Scenario: POS-16-S2 Chưa bắt đầu
- **GIVEN** đợt này có chỉ định đã xác nhận ngày 10 và chưa từng bắt đầu điều trị
- **WHEN** lọc Chưa bắt đầu ngày 12
- **THEN** hiện 2 ngày từ xác nhận trong cùng danh sách, không dùng ngày điều trị đợt cũ, loại nháp và chờ xác minh

#### Scenario: POS-16-S3 Bị thu hồi
- **GIVEN** người có quyền vừa bị thu hồi quyền theo dõi
- **WHEN** tải lại danh sách hoặc mở trực tiếp
- **THEN** không nhận hồ sơ kể cả khi có quyền tiếp nhận

### Requirement: POS-17 Đối chiếu căn cước và quyền ảnh
Tiếp nhận SHALL được tìm và điền trước qua QR hoặc nhập tay, đối chiếu rồi mới ghi. Mã nội bộ là định danh chính, số căn cước tùy có, tách mã ngoài, không lưu chuỗi QR gốc. Ảnh căn cước tùy chọn. Kiểm quyền riêng trên máy chủ.

#### Scenario: POS-17-S1 Quét và nhập tay
- **GIVEN** đã có hồ sơ chưa có số hoặc hai thông tin không khớp
- **WHEN** đọc QR, máy đọc lỗi hoặc người bệnh không mang thẻ
- **THEN** tiếp tục tìm thủ công, không tự gộp, tạo, thay số hay mở lượt, hồ sơ có số không mất số

#### Scenario: POS-17-S2 Bổ sung và sửa
- **GIVEN** Tiếp nhận đã đối chiếu đúng người và bổ sung lần đầu
- **WHEN** sau đó định thay số đã có
- **THEN** chỉ người có quyền đính chính và lý do được thay, quyền xem đầy đủ riêng và không cấp quyền xuất

#### Scenario: POS-17-S3 Ảnh và tệp nhỏ
- **GIVEN** người tiếp nhận có quyền thêm đã chủ động gắn ảnh lần đầu
- **WHEN** tài khoản chỉ có quyền ảnh hoặc chỉ xem đủ số mở ảnh hay hình thu nhỏ
- **THEN** bị từ chối, cần đồng thời hai quyền đúng hồ sơ, thêm không ghi đè hoặc tự cấp quyền đọc

#### Scenario: POS-17-S4 Thay và xóa
- **GIVEN** đã có ảnh và số
- **WHEN** người có quyền riêng thay hoặc xóa ảnh có lý do khi xóa
- **THEN** giữ số, hồ sơ và dấu vết thay đổi, kiểm lịch sử cần quyền riêng, không tự được mở ảnh gốc

### Requirement: POS-18 Trao đổi hồ sơ và lịch sử
ClinicFlow SHALL thay bảng Excel nhập liệu thủ công, cho sao chép từng trường được phép theo bệnh nhân và ngày vào phần mềm cũ. Tách xác nhận đã nhập khỏi thao tác chép. Không yêu cầu bên nhận hỗ trợ import. Giữ INT-10/13 về nhập lịch sử vào ClinicFlow với quyền riêng.

#### Scenario: POS-18-S1 Hai thứ tự tạo
- **GIVEN** đã có tệp đối chiếu được hoặc tạo hồ sơ tại quầy trước khi nhận mã ngoài
- **WHEN** đối chiếu mã sau đó
- **THEN** một bệnh nhân nội bộ, không tự mở lượt, không tự xác nhận chỉ định, giữ đợt cũ làm lịch sử và nối đúng tiến độ đợt dở

#### Scenario: POS-18-S2 Tách quyền nhập
- **GIVEN** người có quyền tải mẫu và xem trước phát hiện nhóm sai
- **WHEN** yêu cầu ghi với quyền xem trước
- **THEN** bị từ chối, không đổi bộ đếm, chỉ người có quyền nguồn sửa lỗi và bác sĩ có thẩm quyền xác minh phần chuyên môn

#### Scenario: POS-18-S3 Ghi nhóm đúng
- **GIVEN** cùng tài khoản được cấp đủ quyền xử lý 95 nhóm hợp lệ và còn 5 nhóm thiếu căn cứ
- **WHEN** xác nhận nhập rồi thử lại cùng lệnh
- **THEN** 95 nhóm ghi một lần, 5 nhóm chờ, không buộc người thứ hai, không tạo việc ra viện hồi tố hay giữ nguồn lực

#### Scenario: POS-18-S4 Bên nhận chưa sẵn sàng
- **GIVEN** phần mềm cũ không có chức năng nhập tệp
- **WHEN** quầy lập hồ sơ trong ngày hoặc chuẩn bị nhập cuối ngày
- **THEN** hiện các trường đúng quyền theo ngày và người, có thể sao chép khi cần, không tự truyền hoặc báo đã nhập

#### Scenario: POS-18-S5 Chặn clipboard và sửa sau xác nhận
- **GIVEN** người có quyền đang đối chiếu đúng phiên bản
- **WHEN** trình duyệt từ chối ghi clipboard, người trực sao chép thủ công rồi xác nhận sau khi đối chiếu
- **THEN** chỉ lưu người, giờ, đối tượng và phiên bản đã nhập, không lưu nội dung clipboard, sửa nguồn sau đó chỉ nhắc lại mục bị ảnh hưởng




### Requirement: POS-19 Ưu tiên nhân sự theo lịch khả thi
Bộ giải SHALL lọc điều kiện cho từng pha gồm năng lực, đi làm, nhận việc, đệm, giám sát và lịch trống trước. Bảo vệ thứ tự, giờ bắt đầu, số lượt kịp và thời gian chờ. Khi ngang nhau ưu tiên người làm trọn, nếu phải chia thì ít đổi giữa thủ thuật, rồi tiêu chí người từng phục vụ hoặc tải đã cấu hình. Giữ lịch thật và bàn giao hợp lệ.

#### Scenario: POS-19-S1 Không đợi người quen
- **GIVEN** An từng phục vụ nhưng bận, Bình đủ điều kiện ngay và cả bước sau
- **WHEN** An rảnh ở bước sau mà đổi người không cải thiện lịch
- **THEN** chọn và giữ Bình, không đổi việc đang chạy

#### Scenario: POS-19-S2 Trọn buổi
- **GIVEN** An quen chỉ rảnh bước đầu, Bình làm trọn với kết quả phục vụ tương đương
- **WHEN** so hai lịch
- **THEN** chọn Bình, gồm chuẩn bị, giám sát và kết thúc khi dùng máy, vẫn cho giám sát trong tải được duyệt

#### Scenario: POS-19-S3 Phải chia
- **GIVEN** hai lịch ngang nhau cùng hai người An và Bình
- **WHEN** so An–Bình–An với Bình–Bình–An
- **THEN** chọn lịch sau do một lần đổi thay vì hai, trước xét người quen

#### Scenario: POS-19-S4 Hai lịch trọn tương đương
- **GIVEN** hai người cùng đủ điều kiện cho mọi pha
- **WHEN** chạy ưu tiên người cũ rồi chạy cấu hình cân bằng tải trên cùng dữ liệu
- **THEN** lần đầu xét người từng phục vụ, lần sau xét tải, không thay đổi điều kiện cứng hoặc việc đã làm

### Requirement: POS-20 Giá trị dịch vụ thực hiện
Hệ thống SHALL chọn phiên bản đơn giá theo lúc bắt đầu thực tế, chỉ tính một lần khi hoàn thành. OWNER/ADMIN cấu hình giá thủ thuật và công khám riêng. Gói chỉ chọn nhanh. Đây là giá trị dịch vụ, không xác nhận thu tiền, lương hay hoa hồng.

#### Scenario: POS-20-S1 Một phần buổi
- **GIVEN** đã làm xong X trước khi dừng hẳn Y và bảo lưu
- **WHEN** xem tổng kỳ
- **THEN** chỉ X có giá trị, không tính Y, không tính thêm gói hoặc kế hoạch, không phụ thuộc việc bảo lưu

#### Scenario: POS-20-S2 Giá đổi giữa chừng
- **GIVEN** X bắt đầu trước mốc giá mới, Y từ đúng mốc, đều hoàn thành
- **WHEN** nhập bù hoặc xuất lại sau mốc
- **THEN** X dùng giá cũ và Y dùng giá mới, ngày báo cáo vẫn theo hoàn thành, không theo ngày nhập

#### Scenario: POS-20-S3 Chưa có giá
- **GIVEN** ba lần xong có giá 0, 80.000 đồng và thiếu giá
- **WHEN** xem báo cáo
- **THEN** hiện 3 lần, 2 có giá, 1 thiếu, 80.000 đã xác định cùng cảnh báo chưa đủ, không chặn điều trị hoặc tự điền 0

#### Scenario: POS-20-S4 Công khám
- **GIVEN** bác sĩ thực khám đã xác nhận kết thúc, lưu kết quả, còn thiếu chỉ định điều trị
- **WHEN** bổ sung thông tin hoặc người bệnh không điều trị tiếp
- **THEN** công khám đủ giá ghi một lần từ lúc xác nhận kết quả, không tính nháp, chờ khám, kiểm sổ, xác minh ngoài hoặc chọn gói

### Requirement: POS-21 Phân bổ theo người thực hiện
OWNER/ADMIN SHALL chọn A chia đều mặc định hoặc C theo người chính cho thủ thuật toàn cơ sở. Đổi có hiệu lực 00 giờ ngày Việt Nam kế tiếp theo giờ bắt đầu thực tế của từng lần, giữ phiên bản. Tính trên toàn nhóm trước khi lọc. Tổng đã biết bằng đã phân bổ cộng chưa phân bổ.

#### Scenario: POS-21-S1 Chia đồng lẻ
- **GIVEN** một lần 100.001 đồng, An làm hai pha, Bình giám sát thực, Chi chỉ ghi thay
- **WHEN** tính A với An bắt đầu trước Bình
- **THEN** An nhận 50.001, Bình 50.000, lọc Bình vẫn 50.000, đồng giờ phân theo mã định danh cố định, không chia cho người chỉ di chuyển máy, vệ sinh hoặc được gán

#### Scenario: POS-21-S2 Bàn giao công đoạn chính
- **GIVEN** ở C công đoạn chính được cấu hình riêng, An làm 8 rồi 6 phút, Bình 12 phút, Chi làm pha khác 20 phút
- **WHEN** hoàn tất sau khi trừ dừng và khoảng chưa có người
- **THEN** An có 14 phút và được ghi 100%, giữ mọi đoạn, không lấy người chính của buổi

#### Scenario: POS-21-S3 Đồng hạng
- **GIVEN** ở C hai người có cùng thời lượng cao nhất trong pha chính và Bình hoàn tất pha đó
- **WHEN** phân bổ
- **THEN** Bình được 100%, nếu chỉ một người làm pha chính thì người đó được toàn bộ

#### Scenario: POS-21-S4 Lịch sử không đủ
- **GIVEN** ở C lần hoàn thành giá 100.000 đồng không xác định được người chính từ lịch sử hợp lệ
- **WHEN** xem báo cáo
- **THEN** tổng có 100.000 và chưa phân bổ 100.000, không đoán thời lượng, chia A hay bắt nhập lại

#### Scenario: POS-21-S5 Bàn giao khám
- **GIVEN** bác sĩ A khám và bàn giao hợp lệ cho B thực sự khám tiếp và hoàn tất
- **WHEN** xem phân bổ công khám
- **THEN** toàn bộ cho B, giữ A trong lịch sử, bác sĩ khám một mình nhận toàn bộ, theo từng người hiển thị Công khám, Thủ thuật và Tổng giá trị

#### Scenario: POS-21-S6 Đổi chế độ
- **GIVEN** chuyển từ A sang C trong ngày, hai lần bắt đầu lúc 23 giờ 59 và 00 giờ hôm sau
- **WHEN** cả hai hoàn tất sau nửa đêm
- **THEN** lần trước vẫn A, lần sau C dù lên lịch trước đó, không tính lại khi xuất

### Requirement: POS-22 Quản trị giá và báo cáo riêng
Chỉ OWNER/ADMIN SHALL được xem tiền và xuất báo cáo giá trị theo ngày, khoảng, tháng, quý hoặc năm. Bảo vệ API, tệp và chi tiết. Phân biệt điền thiếu và đính chính, kiểm phiên bản, lưu dấu vết, không đổi RPT-02.

#### Scenario: POS-22-S1 Điền thiếu
- **GIVEN** có giá trống và giá 0 trong khoảng hiệu lực cùng thủ thuật
- **WHEN** xem trước số lần, phạm vi và tổng rồi xác nhận nhóm hai lần
- **THEN** chỉ điền lần hoàn thành còn thiếu theo giờ bắt đầu, không cần lý do, giữ giá 0 và không nhân đôi

#### Scenario: POS-22-S2 Đính chính
- **GIVEN** ADMIN từng nhập sai 10 lần 80.000 thay vì 70.000 đồng cho một phiên bản
- **WHEN** xem trước phạm vi, số lần, tổng trước sau và giảm 100.000, ghi lý do và xác nhận
- **THEN** ghi một lần có lịch sử, không đòi duyệt chéo, hủy hoặc dữ liệu đổi giữ nguyên và cần xem lại

#### Scenario: POS-22-S3 Bảy trang tính
- **GIVEN** bật cả hai công tắc tiền, X giá 80.000 do hai người làm, Y giá 70.000 do một người làm
- **WHEN** OWNER xuất cùng kỳ với Dashboard
- **THEN** Tổng quan, Theo ngày, Theo thủ thuật, Theo nhân viên, Chi tiết thực hiện, Thiếu đơn giá, Lịch sử điều chỉnh khớp nguồn, 2 dòng chi tiết liệt kê người không lặp và tổng 150.000, Excel ngày vẫn 3 dòng

#### Scenario: POS-22-S4 Kỳ bị ảnh hưởng
- **GIVEN** đã lưu ngày 19, ngày 20 và cả tháng, sửa hoặc bổ sung giá chỉ đổi số liệu ngày 20
- **WHEN** lưu lại đầy đủ ngày 20 theo phiên bản mới nhất
- **THEN** chỉ gỡ nhắc ngày 20, tháng còn chênh lệch và số lần cần xuất lại, ngày 19 và Excel ngày không đổi, bản cũ, thiếu, lỗi, hủy không gỡ

#### Scenario: POS-22-S5 Ngoài quyền
- **GIVEN** người chỉ có quyền xuất báo cáo ngày biết đường tải
- **WHEN** yêu cầu số tiền cả của chính mình
- **THEN** không nhận số tiền, tệp hoặc nhắc có chênh lệch, vẫn xem số lượng trong phạm vi

### Requirement: POS-23 Tổng quan vận hành
Dashboard SHALL ưu tiên lượt tiếp nhận, tách người và buổi hoàn tất BKPI-01, phân biệt dữ liệu trong kỳ với hiện tại tại cùng mốc cập nhật. Giữ BKPI-04/06. Loại mô phỏng, tách nhập bù và gián đoạn.

#### Scenario: POS-23-S1 Lượt và người
- **GIVEN** 50 người đến, 5 người có lượt thứ hai, 45 buổi hoàn tất thường trong kỳ
- **WHEN** xem sau khi gửi lại một lệnh
- **THEN** 55 lượt, 50 người và 45 buổi, không nhân theo nhân viên

#### Scenario: POS-23-S2 Năm nhóm chờ
- **GIVEN** 2 chờ khám, 1 chờ xác minh, 2 chờ đo, 4 chờ phân giường, 1 đã phân chờ bắt đầu và 1 tạm vắng
- **WHEN** một người vừa xác nhận đo đủ điều kiện
- **THEN** tổng có mặt vẫn 10, sẵn sàng phân tăng từ 4 lên 5, tạm vắng riêng, một yêu cầu nhiều bác sĩ chỉ một lượt

#### Scenario: POS-23-S3 Thời gian chờ
- **GIVEN** 45 lượt bắt đầu đủ mốc có tổng 675 phút chờ giường và người còn chờ giường có mặt lâu nhất 38 phút
- **WHEN** xem báo cáo hôm nay
- **THEN** trung bình 15 phút trên 45 lượt, đang chờ lâu nhất 38 phút, không trộn chờ khám, giữ mốc gốc sau tạm vắng, thiếu mẫu thì báo chưa có dữ liệu

#### Scenario: POS-23-S4 Công suất
- **GIVEN** 1.476 phút điều trị trên 1.800 phút giường khả dụng, đang điều trị 7/9, 1 sẵn sàng và 1 vệ sinh
- **WHEN** giường sẵn sàng được giữ
- **THEN** hiện 82% trong ngày, 7/9 tức thời, 0 sẵn sàng và 1 vệ sinh, không suy từ phép trừ, thiếu mẫu số thì báo chưa đủ

### Requirement: POS-24 Sáu tùy chọn toàn phòng khám
OWNER/ADMIN SHALL được bật tắt riêng QR, nháp qua Hồ sơ, nhập lịch sử Excel, mô phỏng, báo cáo giá trị và phân bổ. Bật mặc định cả sáu một lần khi tạo cơ sở mới. Không đổi quyền, bỏ kiểm tra bắt buộc hay xóa dữ liệu.

#### Scenario: POS-24-S1 Tắt khi còn việc
- **GIVEN** có hai yêu cầu nhập nháp
- **WHEN** quản lý xem số việc và tác động rồi xác nhận chung
- **THEN** ngừng tạo mới trên mọi máy, người còn quyền làm nốt hai yêu cầu rồi tự ẩn, bác sĩ tự nhập và hồ sơ cuối đợt vẫn hoạt động

#### Scenario: POS-24-S2 Không liên đới
- **GIVEN** tắt QR, nhập lịch sử và mô phỏng khi không còn việc
- **WHEN** thử thao tác từ trạm cũ
- **THEN** từ chối tạo mới ngay, vẫn nhập tay, nhập bù giấy, dùng lịch sử và dự báo thật

#### Scenario: POS-24-S3 Bốn tổ hợp tiền
- **GIVEN** quản lý chuyển hai tùy chọn báo cáo và phân bổ
- **WHEN** xem và xuất mới ở từng tổ hợp
- **THEN** tắt báo cáo chặn cả hai, chỉ bật báo cáo thấy tổng không có phần tiền theo người trong giao diện, API hoặc tệp, chỉ khi cả hai bật mới xem được phân bổ, quyền vẫn được kiểm

#### Scenario: POS-24-S4 Bảo toàn căn cứ
- **GIVEN** trong lúc tắt có dịch vụ hoàn tất và bàn giao, đổi giá và chế độ
- **WHEN** cấp thêm thiết bị, nâng cấp hoặc phục hồi rồi bật lại
- **THEN** giữ lựa chọn đã lưu, xem được cả giai đoạn tắt với giá, người, đoạn, công đoạn chính và chế độ đúng phiên bản, không nhập lại

### Requirement: POS-25 Danh mục loại và mẫu chi tiết
Cơ sở SHALL tự quản lý loại bệnh và một mẫu hiện hành có phiên bản mỗi loại. Bác sĩ chọn mẫu, một mã chính, các mã kèm, chỉnh danh sách kỹ thuật, số buổi và ghi chú đúng phạm vi trước ký. Gói chỉ chọn nhanh.

#### Scenario: POS-25-S1 Mẫu đã đổi
- **GIVEN** lượt cũ dùng mẫu Vai bản 1
- **WHEN** người có quyền sửa mẫu, phát hành bản 2 rồi ngừng dùng
- **THEN** bản 1 còn truy được, bản 2 không còn gợi ý cho lượt mới sau ngừng, không thay dữ liệu đã ký

#### Scenario: POS-25-S2 Chỉ định thật
- **GIVEN** mẫu có ba kỹ thuật, một mã gợi ý
- **WHEN** bác sĩ thay một mục, thêm mã kèm và xác nhận chỉ lượt này
- **THEN** kiểm số mục theo chính sách, lưu bản đã ký riêng, loại, mã chính, mã kèm và mẫu phân biệt, không tự sửa lượt sau

### Requirement: POS-26 Xuất hồ sơ theo kỳ
Hệ thống SHALL lập danh sách xuất theo chính sách có phiên bản, khởi tạo 7 ngày. Cấu hình ngày lịch hoặc ngày thực điều trị, hỗ trợ lịch tuần và ngày nghỉ lễ. Chỉ tổng hợp dịch vụ thực, tách kỳ xuất khỏi sao chép và ra viện. Người có quyền xác nhận xuất đúng phiên bản.

#### Scenario: POS-26-S1 Đến kỳ theo ngày lịch
- **GIVEN** đợt theo ngày lịch bắt đầu ngày 01, vắng ngày 03 và còn điều trị
- **WHEN** đến ngày 07, chạy kiểm tra hai lần
- **THEN** một kỳ 01–07, ngày 03 không phát sinh dịch vụ, hiện phần thiếu, không khóa loại hoặc tự ra viện

#### Scenario: POS-26-S2 Sửa sau khi xuất
- **GIVEN** kỳ đã xuất, chưa có bằng chứng bên ngoài tiếp nhận
- **WHEN** đính chính chuyển lần thực hiện sang kỳ khác
- **THEN** cả hai kỳ cần đối chiếu lại, giữ bản cũ, tải lại bản cũ không xóa nhắc, không tự báo đã gửi thành công

#### Scenario: POS-26-S3 Kỳ cuối và lỗi tải
- **GIVEN** kết thúc sớm còn ba ngày chưa xuất
- **WHEN** người đủ quyền xuất phần còn lại nhưng đường truyền ngắt
- **THEN** chưa ghi thành công khi chưa xác nhận, cho tải lại đúng bản sau kiểm quyền, không nhân dòng hoặc phát sinh buổi cho đủ bảy ngày

#### Scenario: POS-26-S4 Ngày điều trị thực
- **GIVEN** lịch nghỉ ngày 03, các ngày thực làm là 01, 02, 04, 05, 06, 07 và 08, ngày 02 có hai buổi
- **WHEN** chọn kỳ 7 ngày điều trị thực và đối chiếu với chế độ ngày lịch
- **THEN** kỳ thực đến hạn ngày 08, kỳ lịch ngày 07, cả hai giữ nguyên hai buổi ngày 02 và cảnh báo loại vào ngày 21

#### Scenario: POS-26-S5 Trang lịch nghỉ và mở bù
- **GIVEN** quản lý đang xem lịch tuần, một ngày nghỉ lễ và một ngày mở bù
- **WHEN** đổi lịch và đổi cách tính kỳ khi đã có kỳ đang dùng
- **THEN** hiện ca bị tác động trước xác nhận, không xếp mới ngày đóng, giữ việc thực và phiên bản kỳ đã mở, chỉ áp dụng cách tính mới từ kỳ sau

### Requirement: POS-27 Tìm nhanh và lịch sử ngày
Quầy SHALL tìm theo mã, căn cước theo quyền, tên, ngày hoặc năm sinh, xem lịch sử từng ngày ngay từ dòng và chuyển lượt hôm nay không tìm lại.

#### Scenario: POS-27-S1 Người trùng tên
- **GIVEN** hai người cùng tên và ngày sinh
- **WHEN** quét hoặc gõ để tìm, sau đó xác minh và chọn một người
- **THEN** chỉ điền đúng bản đã chọn, mã sinh chống trùng, không tự gộp hoặc lộ số đầy đủ

#### Scenario: POS-27-S2 Hàng nghìn người
- **GIVEN** danh sách phân trang, một lượt đã xong
- **WHEN** mở Lịch sử ngay trong dòng rồi quay lại
- **THEN** thấy ngày, người và phần thực làm đúng quyền, giữ bộ lọc và vị trí, không tạo lượt mới

### Requirement: POS-28 Phòng và hướng dẫn
Điều phối SHALL chọn phòng còn phù hợp hoặc chờ theo lựa chọn có ghi nhận. Nhân viên hướng dẫn chỉ nhận người được giao, thấy danh sách đã ký và cập nhật tiến độ. Đếm tải riêng, không cấp quyền thực hiện từ nhiệm vụ hướng dẫn.

#### Scenario: POS-28-S1 Tải hướng dẫn
- **GIVEN** một người nhận hai bệnh nhân và đang hướng dẫn cả hai
- **WHEN** đánh dấu một người đã hướng dẫn rồi gửi lại lệnh
- **THEN** tải còn một, người còn lại vẫn đang hướng dẫn, không ghi hoàn thành thủ thuật

#### Scenario: POS-28-S2 Phòng đã đầy
- **GIVEN** quầy chọn Thực hiện và phòng mong muốn vừa hết giường
- **WHEN** xét lại trước ghi
- **THEN** thấy phòng khác hoặc tiếp tục chờ, không tự bắt đầu, không tạo thêm giường, không giữ máy trái phép

### Requirement: POS-29 Khoảng trống và kết hợp các pha
Bộ xếp lịch SHALL ưu tiên hàng chờ và các ràng buộc hiện hành, dồn kế hoạch khả thi trong từng buổi và chỉ ra khoảng còn dùng được cùng giới hạn. Mặc định tuần tự. Chỉ chồng pha cùng lượt trong trường hợp W7A có phê duyệt cụ thể và đủ nguồn lực.

#### Scenario: POS-29-S1 Thiếu đệm
- **GIVEN** cuối sáng còn 45 phút và cần 45 phút cộng đệm 2 phút
- **WHEN** dồn lịch sau khi một khách vắng
- **THEN** báo thiếu 2 phút, không đẩy qua nghỉ trưa, không sửa giờ thực, khách ngắn hơn chỉ được xét theo ưu tiên

#### Scenario: POS-29-S2 Chồng pha có điều kiện
- **GIVEN** hai kỹ thuật trên cùng bệnh nhân có pha máy cho phép kết hợp theo chỉ định
- **WHEN** thử với người trùng việc trực tiếp rồi với nguồn lực đủ
- **THEN** loại lịch xung đột, với lịch hợp lệ giữ giường một lần theo hợp khoảng, hai lần thực hiện riêng và đủ người giám sát

#### Scenario: POS-29-S3 Bổ sung và chuyển giường
- **GIVEN** bước đầu đang chạy và bước mới cần giường chuyên dụng
- **WHEN** bác sĩ bổ sung chỉ định vào phần còn lại khi máy đang bận
- **THEN** tính lại phần chưa chạy, báo chờ hoặc đề xuất hợp lệ, giữ việc thật và dấu vết chuyển, không trả giường theo đồng hồ

### Requirement: POS-30 Kiêm nhiệm và đối chiếu cuối ngày
Cơ sở SHALL phân trách nhiệm hoàn thiện cho phòng riêng hoặc bác sĩ có quyền theo W5A. Cuối ngày liệt kê việc còn thiếu theo người chịu trách nhiệm, tách chờ xác nhận điều trị khỏi đủ điều kiện ra viện.

#### Scenario: POS-30-S1 Thiếu người nhận
- **GIVEN** đang còn hồ sơ cần bổ sung
- **WHEN** quản lý tắt phòng riêng mà chưa có người nhận hợp lệ
- **THEN** từ chối, giữ việc cũ, chỉ chuyển khi xác nhận người đủ quyền và lưu dấu chuyển một lần

#### Scenario: POS-30-S2 Quên bấm
- **GIVEN** một kỹ thuật quá giờ, một đợt đã đóng chuyên môn và một đợt đang điều trị bình thường
- **WHEN** mở danh sách tồn cuối ngày
- **THEN** nhắc kỹ thuật chưa xác nhận và đợt đủ điều kiện chưa hoàn thiện đúng người, không tự chốt, không yêu cầu đợt đang mở ra viện

### Requirement: POS-31 Số thực đến và giá máy
Báo cáo SHALL tách có mặt, vắng có căn cứ, tải hướng dẫn và số kỹ thuật theo người. Phần giá chỉ cho Chủ và Quản trị. Theo W8A chỉ cộng máy khi có giá riêng được duyệt và có lần dùng thật ngoài giá thủ thuật.

#### Scenario: POS-31-S1 Máy nằm trong giá
- **GIVEN** một lần thực hiện có hai người tham gia và máy đã gồm trong giá
- **WHEN** xem giá trị ngày, tải hướng dẫn và chi tiết từng người
- **THEN** mỗi người thấy đúng đóng góp theo quyền, tổng một lần, không cộng lại máy, không gọi giá trị dịch vụ là thực thu

#### Scenario: POS-31-S2 Giá máy độc lập
- **GIVEN** đơn giá máy riêng có hiệu lực và một lần dùng có chứng cứ
- **WHEN** tạo lại cùng báo cáo và mở từ tài khoản hướng dẫn
- **THEN** chỉ cộng một lần cho lần dùng đúng phiên bản, tách dòng giá khỏi số thủ thuật và công khám, chặn xem tiền trái quyền
