## ADDED Requirements

### Requirement: POS-01 Phân quyền theo công việc và dữ liệu được giao
ClinicFlow MUST kiểm quyền tài khoản theo vị trí và việc được giao cho Tiếp nhận, Điều phối, Bác sĩ, Hướng dẫn, Kỹ thuật viên và Hồ sơ. Owner/Admin quản lý mẫu quyền theo SEC-02, mỗi mẫu thuộc một vị trí và không thay điều kiện chuyên môn. Trạm không cấp quyền. Đăng nhập không đổi trạng thái đi làm. Đổi Gợi ý/Tự động cần quyền Điều phối riêng theo ĐP04B, không suy từ quyền phân giường.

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

#### Scenario: POS-01-S4 Quyền đổi chế độ
- **GIVEN** A và B đều được duyệt phân công, chỉ B có quyền đổi chế độ
- **WHEN** mỗi người yêu cầu chuyển từ Gợi ý sang Tự động
- **THEN** chỉ B thay đổi được, lưu người, thời điểm và chế độ trước sau, không tự bắt đầu điều trị hoặc bỏ chặn phục hồi

#### Scenario: POS-01-S5 Quản lý mẫu và thu hồi quyền
- **GIVEN** quản trị viên được phép tạo mẫu cho một vị trí và gán cho tài khoản đủ điều kiện
- **WHEN** bỏ một quyền trong mẫu đã gán với phiên bản hiện tại
- **THEN** mọi phiên bị ảnh hưởng bị thu hồi, lần vào sau chỉ nhận quyền mới, lưu người sửa và thay đổi trước sau
- **AND** tài khoản không thuộc mẫu giữ nguyên quyền

#### Scenario: POS-01-S6 Chặn cấp quyền sai
- **GIVEN** mẫu có phạm vi Hướng dẫn
- **WHEN** người dùng thêm quyền ngoài vị trí, tự nâng quyền, gửi phiên bản cũ hoặc dùng mẫu để cấp Owner
- **THEN** từ chối nguyên lệnh, giữ quyền và lịch sử hiện hành

### Requirement: POS-02 Tiếp nhận và chuyển đúng lượt
Quầy SHALL giữ đúng định danh bệnh nhân, lượt và liệu trình khi chuyển việc. Chỉ đưa vào danh sách khám khi cần khám tại chỗ. Chỉ định có sẵn phải được kiểm tra đúng nguồn, hiệu lực và giới hạn trước khi xếp hàng. Tiếp nhận SHALL ưu tiên tìm hoặc quét và việc còn mở. Với khách mới có mặt, quầy dùng “Tạo và tiếp nhận”. Với sổ đã ký khớp cùng đợt còn hiệu lực, quầy được xem tóm tắt và xác nhận trực tiếp. Không bắt nhập lý do cho hai thao tác thông thường.

#### Scenario: POS-02-S1 Hai người trùng tên
- **GIVEN** hai bệnh nhân cùng tên có mã khác nhau và người trực đã đối chiếu đúng người P01
- **WHEN** quầy chuyển lượt L01 của P01 sang chờ khám
- **THEN** bàn khám được phân công thấy đúng mã L01 và P01, quầy theo dõi được trạng thái mà không tìm lại từ đầu
- **AND** thời gian khám thực tế chưa bắt đầu

#### Scenario: POS-02-S2 Cùng liệu trình và chỉ định còn hiệu lực
- **GIVEN** bệnh nhân quay lại có sổ đã ký khớp chỉ định còn hiệu lực và mọi điều kiện hiện hành đều đạt
- **WHEN** quầy mở “Đối chiếu sổ” từ dòng tìm tại Tiếp nhận hoặc hồ sơ, kiểm đúng người, đợt, chỉ định và tiến độ, rồi chọn “Tiếp nhận theo sổ” trong cùng hộp để xác nhận có mặt và sổ khớp
- **THEN** lượt mới vào hàng chờ điều trị một lần với căn cứ đúng phiên bản, không tạo cuộc khám giả hoặc tự bắt đầu thủ thuật

#### Scenario: POS-02-S3 Thiếu chứng cứ hoặc thay đổi chỉ định
- **GIVEN** hồ sơ có tiến độ 3/10 nhưng thiếu căn cứ còn hiệu lực, sổ khác chỉ định hoặc cần rà soát
- **WHEN** quầy thử đưa vào hàng chờ điều trị
- **THEN** hiển thị phần phải xác minh hoặc phê duyệt lại, giữ đúng lượt đang mở và chưa giữ giường
- **AND** nếu phiên bản đã đổi sau khi quầy xem, không áp dụng bản cũ hoặc tự nhận bản mới, chỉ rõ cần đối chiếu lại và chuyển đúng người có quyền
- **AND** Khi Tiếp nhận chỉ có quyền yêu cầu xác minh và xem lượt, vẫn cho gửi yêu cầu quên sổ nếu hợp lệ. Không trả thủ thuật, mã và phiên bản chỉ định cũ cho người thiếu quyền dùng lại. Kiểm cùng căn cứ khi đối chiếu, mở lượt và ghi.

#### Scenario: POS-02-S4 Mở Tiếp nhận khi vừa có khách đến
- **GIVEN** người trực có quyền tiếp nhận và có cả bệnh nhân đang chờ lẫn bệnh nhân chỉ có lịch sử
- **WHEN** mở Tiếp nhận
- **THEN** ô tìm sẵn sàng nhập hoặc quét, phía dưới là lượt còn việc thuộc phạm vi được xem, tìm được cả người chưa đến hôm nay
- **AND** tìm, quét hay mở kết quả không tự ghi nhận có mặt, tạo người hoặc giữ tài nguyên

#### Scenario: POS-02-S5 Khách mới cần khám tại phòng khám
- **GIVEN** khách mới có mặt, đã đối chiếu, đủ dữ liệu, chưa trùng và ca còn nhận
- **WHEN** quầy chọn “Tạo và tiếp nhận”
- **THEN** thấy một mã bệnh nhân, một lượt và bước chờ khám ngay tại quầy, không phải nhập mã, lý do hay tìm lại
- **AND** chưa có cặp bàn và bác sĩ phù hợp thì thấy việc còn chờ, chưa tính thời gian khám hoặc buổi điều trị

#### Scenario: POS-02-S6 Ca ngừng nhận sau khi đã tạo hồ sơ
- **GIVEN** hồ sơ P01 đã được tạo và ca ngừng nhận trước khi mở lượt, không có gia hạn hợp lệ
- **WHEN** máy chủ kiểm điều kiện tiếp nhận
- **THEN** quầy thấy “Đã lưu hồ sơ” cùng mã P01 và “Chưa tiếp nhận” cùng nguyên nhân, không có lượt hoặc chỗ giữ trước
- **AND** lần tiếp nhận hợp lệ tiếp theo dùng đúng P01, kiểm lại hiện diện, quyền, ca và lượt đang mở
- **AND** Điều phối có quyền tạm ngừng hoặc mở lại đúng ca, quầy giữ nháp và kiểm lại khi ghi. Mở lại không vượt giờ nhận, kín giường không tự ngừng nhận

#### Scenario: POS-02-S7 Sổ khớp nhưng chưa xác nhận đo
- **GIVEN** khách có mặt, đợt còn hiệu lực, sổ khớp và chưa xác nhận đo cho lượt mới
- **WHEN** người trực xác nhận đã đối chiếu sổ và tiếp nhận
- **THEN** đúng một lượt chờ đo, không tạo khám giả, không phân giường hay cộng buổi
- **AND** khi đủ điều kiện thì xét lại theo mốc chờ gốc, nếu đã giao hướng dẫn còn phải hoàn tất việc đó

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

#### Scenario: POS-03-S4 Mẫu chỉ định đúng dữ liệu đã duyệt
- **GIVEN** bác sĩ đang khám lượt được giao và chọn nhóm bệnh chính có mẫu hiệu lực
- **WHEN** gói khớp thứ tự các thủ thuật còn hiệu lực và bác sĩ áp dụng mẫu
- **THEN** giữ nhận định, căn cứ và số buổi đã duyệt, gợi ý mã bệnh, chỉ thay danh sách trên lượt và bỏ lựa chọn kết hợp cũ
- **AND** khi thiếu mẫu, gói không khớp hoặc có nhiều lựa chọn thì không tự chọn thay bác sĩ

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

- **AND** bàn giao giữ nguyên mã công đoạn, người bệnh, giường, mốc bắt đầu và hạn kiểm tra. Điều phối chọn người nhận đủ quyền, còn trống cho phần còn lại, lưu lý do và xác nhận riêng. Không chuyển các pha khác theo công đoạn này

#### Scenario: POS-04-S3 Tạm dừng cần xác nhận chuyên môn
- **GIVEN** bước máy bị tạm dừng và chưa có xác nhận chuyên môn cho phép tiếp tục
- **WHEN** kỹ thuật viên đề nghị chạy tiếp
- **THEN** bước vẫn tạm dừng, các tài nguyên thực tế còn được giữ và quầy thấy việc cần xử lý

#### Scenario: POS-04-S4 Nhân viên trực quầy nhập thay
- **GIVEN** Điều phối có quyền ghi thay riêng theo POS-14 và EXE-05 và biết người thực hiện thực tế
- **WHEN** Điều phối ghi thay có lý do và căn cứ cho bước đã thực hiện
- **THEN** nhật ký phân biệt người nhập, người làm, căn cứ và các mốc giờ, kỹ thuật viên thử xác nhận lần nữa không tạo lần thực hiện mới

#### Scenario: POS-04-S5 Báo và nhận tình huống tại giường
- **GIVEN** kỹ thuật viên có quyền REPORT_ISSUE đang phụ trách công đoạn chưa kết thúc
- **WHEN** người đó báo từ chối thủ thuật, sự cố máy, cần bàn giao, cần dừng hoặc chênh thời gian và Điều phối có quyền ACK_ISSUE nhận báo cáo
- **THEN** lưu người và giờ của từng thao tác, báo đúng lượt, chặn báo lặp cùng loại trên cùng bước đang chờ nhận và chặn người không được giao
- **AND** cả hai lệnh giữ nguyên trạng thái, thời gian, người làm và tài nguyên, bàn giao hoặc dừng là lệnh riêng phải kiểm lại quyền và phiên bản
- **AND** sau khi giường đã trả vẫn nhận được báo cáo còn tồn mà không mở lại lượt

#### Scenario: POS-04-S6 Đồng hồ từng công đoạn
- **GIVEN** hai công đoạn đang chạy với thời điểm bắt đầu thật và thời lượng riêng
- **WHEN** mở lại trang, chuyển lượt hoặc một công đoạn đến hạn
- **THEN** lấy mốc giờ máy chủ, hiển thị từng đồng hồ và nhắc kiểm tra công đoạn đến hạn, không tự hoàn thành, không kết thúc máy khi phần chèn còn chạy
- **AND** khi thủ thuật trước đã hoàn tất nhưng vượt lịch làm mất hiệu lực phần dự kiến, KTV được giao thấy thời gian đệm và có thể yêu cầu kiểm lại khi bắt đầu thủ thuật tuần tự kế tiếp. Máy chủ chỉ cho bắt đầu nếu đúng lượt, đúng bước chịu ảnh hưởng, phiên bản, chỉ định, người, tài nguyên, đệm và ca còn hợp lệ. Không tự đổi phân công hay giải tỏa yêu cầu rà soát khác.

#### Scenario: POS-04-S7 Hoàn thành sớm theo giờ thực
- **GIVEN** công đoạn được giao đang chạy và chưa đến giờ dự kiến theo máy chủ
- **WHEN** KTV yêu cầu hoàn tất sớm
- **THEN** yêu cầu lý do, từ chối lệnh thiếu lý do, giữ mốc bắt đầu thật và ghi giờ kết thúc thực, người làm, cờ hoàn thành sớm và lý do trong nhật ký
- **AND** không sửa lịch đã duyệt, không bỏ qua bước còn chạy hoặc thời gian đệm, không bắt nhập lý do ở thao tác hoàn tất bình thường đúng hoặc sau hạn

### Requirement: POS-05 Phòng hồ sơ và điều kiện ra viện
Theo POS-15, hệ thống SHALL chỉ chuyển sai lệch trong đợt cho Hồ sơ và yêu cầu rà tổng thể cuối đợt. Chỉ người có quyền hoàn thiện được xác nhận hồ sơ. Quyền ghi ra viện cấp riêng, bắt buộc có quyết định chuyên môn trước đó và lưu căn cứ. Hành vi này độc lập với vệ sinh, đếm buổi, đóng liệu trình có căn cứ chuyên môn và tính tiền.

#### Scenario: POS-05-S1 Hồ sơ còn thiếu
- **GIVEN** lượt đã chốt kết quả điều trị, giường đã xác nhận sạch, hồ sơ thiếu một mục
- **WHEN** người phụ trách hồ sơ trả lại kèm lý do
- **THEN** người phụ trách bước tương ứng thấy việc cần bổ sung, chưa được ghi ra viện, giường vẫn sẵn sàng và số buổi không thay đổi

#### Scenario: POS-05-S2 Đủ căn cứ ra viện
- **GIVEN** đã đối chiếu đầy đủ và không còn yêu cầu mở và người có quyền đã kết thúc liệu trình theo INT-16
- **WHEN** người có quyền hoàn thiện xác nhận hồ sơ và người có quyền ghi ra viện đối chiếu quyết định chuyên môn, lưu căn cứ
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
Mỗi vị trí SHALL chỉ thấy công việc và nhắc việc đúng quyền, rõ người, lượt, trạng thái, điểm chờ và bước tiếp. Khi dữ liệu đổi, hệ thống MUST giữ đích thao tác và nháp còn hợp lệ trong phiên. Theo ĐP05A và ĐP07A, Lịch nguồn lực SHALL mặc định một hàng mỗi giường theo phòng, đổi được sang người hoặc máy. Phòng thủ thuật dùng cùng sơ đồ ở góc nhìn một phòng, giữ định danh giường, lượt và bộ lọc còn hợp lệ. Phản hồi và chuyển động tuân thủ ARC-09.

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

#### Scenario: POS-06-S4 Xem lịch và phòng trên cùng lượt
- **GIVEN** người trực chọn lượt L tại giường G trong phòng P
- **WHEN** mở Lịch theo giường, đổi sang máy, xem riêng phòng P và quay lại Bảng
- **THEN** thấy cùng trạng thái mới nhất của G, giữ bộ lọc và L nếu còn quyền, không tạo phân công hoặc đặt chỗ khác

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
Cả lượt mới và quay lại SHALL cần xác nhận Đã đo trước phân giường. Chỉ nhân viên y tế có quyền đo tự ghi bằng tài khoản cá nhân. Hai số tùy chọn. Giữ mốc chờ gốc, không suy diễn chuyên môn. Người đo cần liên kết nhân viên y tế đang hoạt động và quyền Đo riêng ở vị trí hiện tại. Tiếp nhận đo cho các lượt đang chờ tại quầy trong ca hiện hành, kể cả lượt do đồng nghiệp tiếp nhận. Bác sĩ và Hướng dẫn chỉ đo cho lượt được giao.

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
- **AND** lưu việc đã đo tách khỏi kết luận của bác sĩ. Bác sĩ được giao khám hoặc đã ký chỉ định của chính lượt xác nhận đã xử lý trước khi được xét phân giường.

#### Scenario: POS-09-S4 Kiểm quyền đo lại khi gửi và khi phát lại
- **GIVEN** nhân viên y tế tại Tiếp nhận được cấp quyền Đo và một lượt đang chờ trong ca do đồng nghiệp tiếp nhận
- **WHEN** xác nhận rồi gửi lại cùng nội dung và khóa
- **THEN** chỉ ghi một lần, giữ mốc chờ và chỉ trả kết quả khi còn quyền đúng lượt
- **AND** từ chối lượt khác ca tại quầy, bác sĩ hoặc Hướng dẫn bị chuyển việc và tài khoản không có quyền Đo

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
- **AND** Sau khi giải quyết yêu cầu kiểm tra sau đo, chỉ bác sĩ ký có quyền được xác nhận ngày, tổng gồm suất đầu và lý do. Việc duyệt không giữ giường và không tiêu suất

#### Scenario: POS-13-S3 Dừng hẳn
- **GIVEN** bệnh nhân đã dùng giường và bắt đầu bước đầu rồi dừng giữa chừng
- **WHEN** Điều phối có quyền riêng chọn bảo lưu kèm lý do
- **THEN** hủy phần chưa làm, vệ sinh, không cộng tiến độ, vẫn mất một suất ngày, giữ các thủ thuật đã hoàn thành

#### Scenario: POS-13-S4 Tính đúng một lần
- **GIVEN** cùng buổi đã bắt đầu, bàn giao và tạm dừng, người có quyền chọn tính khi ngừng hẳn với lý do
- **WHEN** chốt vệ sinh cuối và gửi lại cùng lệnh
- **THEN** chỉ cộng một buổi vào đợt, một suất ngày, dùng giường chưa bắt đầu vẫn phải vệ sinh nhưng chưa tiêu suất
- **AND** KTV chính có quyền có thể ghi dùng giường khi mới giữ. Bắt đầu bình thường không thêm bước. Dừng trước bước đầu không cộng buổi

#### Scenario: POS-13-S5 Vượt tổng
- **GIVEN** liệu trình đang mở đã đạt 10/10
- **WHEN** Tiếp nhận chuyển cho Điều phối được cấp quyền vượt hoặc quản lý có quyền
- **THEN** thấy dự kiến 11/10 và vượt 1, chỉ tiếp tục sau xác nhận có căn cứ và lý do riêng lượt, không tăng tổng duyệt
- **AND** Trước xác nhận hợp lệ của chính lượt này không hiện thao tác dùng lại theo sổ. Sau xác nhận vẫn kiểm hiệu lực chỉ định và dữ liệu cần rà trước khi cho dùng lại.

### Requirement: POS-14 Tự ghi, ghi thay và tiếp tục sau sự cố
Kỹ thuật viên MUST làm đúng việc cá nhân trên trình duyệt được duyệt. Điều phối hoặc Hướng dẫn có quyền riêng được ghi thay việc có thật với căn cứ, lý do, người làm và giờ thực. Duyệt chạy tiếp cần bác sĩ khác với người thực hiện, có quyền riêng, đang làm và đủ năng lực.

#### Scenario: POS-14-S1 Rời máy
- **GIVEN** T đăng nhập bằng mật khẩu và đã hoàn thành một số phần việc
- **WHEN** mở Đăng xuất từ thanh đầu trang, đối chiếu đúng phần việc đã làm xong và chọn xác nhận kèm đăng xuất. Hoàn tất sớm vẫn cần lý do.
- **THEN** ghi một lần rồi kết thúc phiên tại máy, người kế tiếp không thấy nháp, đăng xuất riêng không hoàn tất việc. Không lặp nút rời máy ở thanh công việc. Cả sáu vị trí dùng chung menu khi nhấn tên tài khoản, tách đổi mật khẩu khỏi chuyển vị trí và chỉ hiển thị lựa chọn theo quyền.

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
Hệ thống SHALL tách kết thúc điều trị khỏi rà soát hành chính. Yêu cầu bổ sung thuộc đợt, truy được lượt và mục liên quan. D07 cập nhật 17C/19A. Chỉ người được giao xem yêu cầu trong hàng Hồ sơ. Khi bàn giao phải lưu người chuyển, người nhận, thời điểm và phiên bản. Không yêu cầu xác nhận lặp mọi buổi đủ dữ kiện.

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
- **AND** chỉ khi có sai lệch, Điều phối có quyền giao kiểm tra chọn đúng lượt đã kết thúc và đích danh người có quyền Hồ sơ theo cấu hình, kể cả bác sĩ kiêm nhiệm. Buổi bình thường không cần giao.
- **WHEN** Hồ sơ A gửi một yêu cầu có mục và lý do, người có quyền nguồn sửa và gửi lại
- **THEN** cảnh báo tự hết nếu đã đúng nhưng yêu cầu vẫn chờ Hồ sơ, B chưa thấy yêu cầu trước bàn giao, sau bàn giao có lưu vết chỉ B được kiểm, giải quyết hoặc trả tiếp kèm lý do, A mất quyền với yêu cầu này
- **AND** xử lý xong chỉ đóng việc kiểm của lượt. Không tự hoàn thiện hồ sơ, ghi ra viện, đổi giờ, chỉ định, giường hoặc số buổi. Khi vẫn còn yêu cầu mở thì chưa chốt đợt.

#### Scenario: POS-15-S4 Rà soát cuối đợt
- **GIVEN** đợt đã được đóng đúng thẩm quyền, đủ dữ liệu các buổi thực, không còn yêu cầu và đã đối chiếu giấy thủ công
- **WHEN** người được giao xác nhận hoàn thiện, có quyết định bác sĩ trực tiếp hoặc giấy đã ký
- **THEN** chỉ người có quyền ra viện riêng mới ghi được ra viện đúng một lần với căn cứ, người nhập và thời điểm. Nếu có cả hai quyền có thể xác nhận cùng giao dịch. Nếu chỉ có quyền hoàn thiện thì chưa ghi ra viện

#### Scenario: POS-15-S5 Đính chính trước và sau
- **GIVEN** giấy kết thúc đợt bị nhập sai
- **WHEN** Điều phối được cấp quyền đối chiếu bản gốc, sửa có lý do và gửi lại
- **THEN** Hồ sơ kiểm phần sửa, chặn ra viện nếu chưa ghi, nếu đã ghi thì giữ mốc và người gốc, đánh dấu cần kiểm lại, không buộc duyệt quản trị

### Requirement: POS-16 Theo dõi liên tục điều trị
Danh sách SHALL lọc đợt mở theo ngày thực tế Việt Nam và chỉ cho tài khoản có mẫu Tiếp nhận được chọn quyền bằng tay. Mẫu mới và bản sao bỏ chọn quyền này. Thu hồi quyền làm hết hiệu lực phiên và luồng sự kiện của tài khoản dùng mẫu. Danh sách chỉ đọc, không tự liên hệ, đánh dấu bỏ điều trị, giữ chỗ, đóng đợt hay mở lượt.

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
Tiếp nhận SHALL được tìm và điền trước qua QR hoặc nhập tay, đối chiếu rồi mới ghi. Mã nội bộ là định danh chính, số căn cước tùy có, tách mã ngoài, không lưu chuỗi QR gốc. Theo 5.14A, đợt đầu tắt toàn bộ quyền ảnh thật, không cho web ghi, đọc ảnh hay xem lịch sử ảnh. S3 và S4 chỉ thử với ảnh giả và quyền tách riêng trên máy chủ cô lập.

#### Scenario: POS-17-S1 Quét và nhập tay
- **GIVEN** đã có hồ sơ chưa có số hoặc hai thông tin không khớp
- **WHEN** đọc QR, máy đọc lỗi hoặc người bệnh không mang thẻ
- **THEN** tiếp tục tìm thủ công, không tự gộp, tạo, thay số hay mở lượt, hồ sơ có số không mất số

- **AND** khi số nhập tay trùng mà họ tên hoặc thông tin sinh khác, chỉ rõ các trường khác. Yêu cầu xác minh giấy tờ trước khi chọn hồ sơ cũ, cho phép hủy để sửa nháp. Không tự liên kết, mở lượt hay ghi đè.

#### Scenario: POS-17-S2 Bổ sung và sửa
- **GIVEN** Tiếp nhận đã đối chiếu đúng người và bổ sung lần đầu
- **WHEN** sau đó định thay số đã có
- **THEN** chỉ người có quyền đính chính và lý do được thay, quyền xem đầy đủ riêng và không cấp quyền xuất
- **AND** kiểm phiên bản hồ sơ và số không thuộc người khác tại thời điểm lưu. Giữ mã nội bộ, lịch sử và người bệnh. Nhật ký ghi lý do và phiên bản, không ghi số trước hoặc sau khi sửa.

#### Scenario: POS-17-S3 Ảnh và tệp nhỏ
- **GIVEN** người tiếp nhận có quyền thêm đã chủ động gắn ảnh lần đầu
- **WHEN** tài khoản chỉ có quyền ảnh hoặc chỉ xem đủ số mở ảnh hay hình thu nhỏ
- **THEN** bị từ chối, cần đồng thời hai quyền đúng hồ sơ, thêm không ghi đè hoặc tự cấp quyền đọc

#### Scenario: POS-17-S4 Thay và xóa
- **GIVEN** đã có ảnh và số
- **WHEN** người có quyền riêng thay hoặc xóa ảnh có lý do khi xóa
- **THEN** giữ số, hồ sơ và dấu vết thay đổi, kiểm lịch sử cần quyền riêng, không tự được mở ảnh gốc

### Requirement: POS-18 Trao đổi hồ sơ và lịch sử
ClinicFlow SHALL thay bảng Excel nhập liệu thủ công, cho sao chép từng trường được phép theo bệnh nhân và ngày vào phần mềm cũ. Tách xác nhận đã nhập khỏi thao tác chép. Không yêu cầu bên nhận hỗ trợ import. Giữ INT-10/13 về nhập lịch sử vào ClinicFlow với quyền riêng. W9 chỉ dành cho Hồ sơ được giao, mặc định tắt. Mẫu giới hạn quyền xem và xác nhận cấp riêng trên tài khoản theo từng trường.

#### Scenario: POS-18-S1 Hai thứ tự tạo
- **GIVEN** đã có tệp đối chiếu được hoặc tạo hồ sơ tại quầy trước khi nhận mã ngoài
- **WHEN** đối chiếu mã sau đó
- **THEN** một bệnh nhân nội bộ, không tự mở lượt, không tự xác nhận chỉ định, giữ đợt cũ làm lịch sử và nối đúng tiến độ đợt dở

#### Scenario: POS-18-S2 Tách quyền nhập
- **GIVEN** người có quyền tải mẫu và xem trước phát hiện nhóm sai
- **WHEN** yêu cầu ghi với quyền xem trước
- **THEN** bị từ chối, không đổi bộ đếm, chỉ người có quyền nguồn sửa lỗi và bác sĩ có thẩm quyền xác minh phần chuyên môn
- **AND** Q74 web chỉ cho Tiếp nhận, Hồ sơ và Bác sĩ được cấp riêng tải mẫu, tải tệp lên, xem trước, ghi nhóm và tải lỗi. Chỉ Bác sĩ đang có liên kết nhân viên hợp lệ đủ năng lực khám mới được cấp và tự xác minh. Mẫu chỉ giới hạn quyền đã cấp cho tài khoản. Mọi quyền mặc định tắt, tách theo tài khoản và vị trí đang dùng, kể cả tài khoản quản trị, demo và tài khoản cũ. Không tự cộng quyền giữa vị trí.
- **AND** Máy chủ kiểm lại phiên, quyền, dữ liệu và bằng chứng từng nhóm trước ghi. Nhật ký nhận diện tệp bằng dấu vân tay nội dung, ghi người, vị trí, thời điểm, kết quả, người xác minh. Không có bước phê duyệt mới.

#### Scenario: POS-18-S3 Ghi nhóm đúng
- **GIVEN** cùng tài khoản được cấp đủ quyền xử lý 95 nhóm hợp lệ và còn 5 nhóm thiếu căn cứ
- **WHEN** xác nhận nhập rồi thử lại cùng lệnh
- **THEN** 95 nhóm ghi một lần, 5 nhóm chờ, không buộc người thứ hai, không tạo việc ra viện hồi tố hay giữ nguồn lực
- **AND** đổi tên tệp không tạo buổi mới. Gửi lại cả tệp sau khi sửa năm nhóm chỉ ghi các buổi mới đủ căn cứ. Phân biệt số dự kiến với kết quả đã ghi và chỉ rõ dòng, cột, nguyên nhân cùng cách sửa.

#### Scenario: POS-18-S4 Bên nhận chưa sẵn sàng
- **GIVEN** phần mềm cũ không có chức năng nhập tệp
- **WHEN** quầy lập hồ sơ trong ngày hoặc chuẩn bị nhập cuối ngày
- **THEN** hiện các trường đúng quyền theo ngày và người, có thể sao chép khi cần, không tự truyền hoặc báo đã nhập
- **AND** bác sĩ kiêm nhiệm phải chuyển sang Hồ sơ. Kiểm riêng từng trường thủ thuật, mã nhân viên và thời gian.
- **AND** chỉ có quyền xem thì được chép và không được xác nhận. Thiếu quyền xem thì ẩn trường kể cả khi đã cấp xác nhận. Sau bàn giao, chặn người giao đọc và xác nhận lại.
- **AND** Khi đã nhận thay đổi quyền hoặc phân công, trong lúc kiểm lại không cho chép hoặc xác nhận dựa trên trường cũ. Phản hồi cũ đến muộn không được làm hiện lại nội dung.

#### Scenario: POS-18-S5 Chặn clipboard và sửa sau xác nhận
- **GIVEN** người có quyền đang đối chiếu đúng phiên bản
- **WHEN** trình duyệt từ chối ghi clipboard, người trực sao chép thủ công rồi xác nhận sau khi đối chiếu
- **THEN** chỉ lưu người, giờ, đối tượng và phiên bản đã nhập, không lưu nội dung clipboard, sửa nguồn sau đó chỉ nhắc lại mục bị ảnh hưởng




### Requirement: POS-19 Ưu tiên nhân sự theo lịch khả thi
Bộ giải SHALL lọc năng lực, đi làm, nhận việc, đệm, giám sát và lịch trống từng pha. Bảo vệ thứ tự, giờ bắt đầu, số lượt kịp và thời gian chờ. Khi ngang nhau ưu tiên làm trọn, ít đổi người giữa thủ thuật, rồi lịch sử hoặc tải theo cấu hình. Giữ việc thật và bàn giao hợp lệ. Bước yêu cầu bác sĩ trực tiếp phải do bác sĩ đủ năng lực, quyền và giờ trống thực hiện, dùng chung lịch với khám.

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

#### Scenario: POS-19-S5 Bác sĩ trực tiếp thực hiện
- **GIVEN** cơ sở cấu hình bước Kéo cần bác sĩ trực tiếp, bác sĩ A đang khám và KTV B trống
- **WHEN** kiểm gợi ý, gán tay và Auto
- **THEN** không chọn B thay A dù có bác sĩ ký hoặc giám sát, tìm bác sĩ khác đủ năng lực hoặc báo chờ
- **AND** khi bác sĩ đủ điều kiện nhận bước, giữ lịch trực tiếp không trùng khám, ghi đúng người và thời gian thực hiện, không phát sinh thêm cuộc khám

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
- **THEN** Bình được 100%, nếu chỉ một người làm pha chính thì người đó được toàn bộ. Khi An và Bình mỗi người 10 phút, Chi hoàn tất nhưng chỉ có 2 phút thì chưa phân bổ, chờ đối chiếu.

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
- **THEN** lần trước vẫn A, lần sau C dù lên lịch trước đó, không tính lại khi xuất. Theo ADR-0005, mỗi căn cứ giữ mã nguồn, phiên bản và lịch sử đính chính để đối soát sau khi sửa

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

#### Scenario: POS-22-S6 Đính chính giờ qua mốc giá
- **GIVEN** lần hoàn thành chốt 80.000 đồng và giờ bắt đầu được đính chính sang khoảng áp dụng giá 90.000 đồng
- **WHEN** đối chiếu lại báo cáo khi chưa xác nhận thay đổi giá
- **THEN** giữ 80.000 đồng, đánh dấu lần và các kỳ bị ảnh hưởng, bảo toàn dữ kiện gốc, không gộp lần này vào điều chỉnh hàng loạt
- **AND** chỉ sau khi người có quyền xem lại chênh 10.000 đồng, nhập lý do và xác nhận đúng lần, đúng phiên bản mới ghi 90.000 đồng

#### Scenario: POS-22-S3 Bảy trang tính
- **GIVEN** bật cả hai công tắc tiền, X giá 80.000 do hai người làm, Y giá 70.000 do một người làm
- **WHEN** OWNER xuất cùng kỳ với Dashboard
- **THEN** Tổng quan, Theo ngày, Theo thủ thuật, Theo nhân viên, Chi tiết thực hiện, Thiếu đơn giá, Lịch sử điều chỉnh khớp nguồn, 2 dòng chi tiết liệt kê người không lặp và tổng 150.000, Excel ngày cũng có 2 dòng theo POS-32, giữ đủ 3 lượt tham gia

#### Scenario: POS-22-S4 Kỳ bị ảnh hưởng
- **GIVEN** đã lưu ngày 19, ngày 20 và cả tháng, sửa hoặc bổ sung giá chỉ đổi số liệu ngày 20
- **WHEN** lưu lại đầy đủ ngày 20 theo phiên bản mới nhất
- **THEN** chỉ gỡ nhắc ngày 20, tháng còn chênh lệch và số lần cần xuất lại, ngày 19 và Excel ngày không đổi, bản cũ, thiếu, lỗi, hủy không gỡ

#### Scenario: POS-22-S5 Ngoài quyền
- **GIVEN** người chỉ có quyền xuất báo cáo ngày biết đường tải
- **WHEN** yêu cầu số tiền cả của chính mình
- **THEN** không nhận số tiền, tệp hoặc nhắc có chênh lệch, vẫn xem số lượng trong phạm vi

### Requirement: POS-23 Tổng quan vận hành
Dashboard SHALL ưu tiên lượt tiếp nhận, tách người và buổi hoàn tất BKPI-01, phân biệt dữ liệu trong kỳ với hiện tại tại cùng mốc cập nhật. Giữ BKPI-04/06. Loại mô phỏng, tách nhập bù và gián đoạn. ĐP01A quy định Bảng điều phối mở ở Chờ phân giường, vẫn thấy tổng năm nhóm, số vướng và nhắc quá hạn. Tách lượt có phương án ngay khỏi số đang chờ phân.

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

#### Scenario: POS-23-S5 Hàng mặc định và lượt chưa xếp được
- **GIVEN** mười lượt đang chờ có mặt, bốn lượt chờ phân giường, trong đó hai lượt xếp được ngay, một thiếu máy và một chưa xong hướng dẫn
- **WHEN** mở Bảng điều phối
- **THEN** thấy bốn lượt trong danh sách, tổng mười, hai xếp ngay và lý do hai lượt còn vướng, mở được từng nhóm và nhắc quá hạn
- **AND** lượt đang hướng dẫn không được cộng lần thứ hai, người tạm vắng ở danh sách riêng

#### Scenario: POS-23-S6 Xem phương án trên bảng và lịch
- **GIVEN** Điều phối đã chọn một lượt và phòng trong ca
- **WHEN** đổi qua lại giữa sơ đồ giường và lịch theo giường, nhân viên, máy hoặc thay tỷ lệ thời gian
- **THEN** giữ lựa chọn hợp lệ, phân biệt lịch đã phân và đề xuất, xếp pha song song trên hàng riêng, xem chi tiết và khoảng đủ nguồn lực mà chưa giữ tài nguyên
- **AND** xác nhận theo toàn nhóm đề xuất hiện hành, từ chối phương án cũ

#### Scenario: POS-23-S7 Lịch và thực tế trên cùng lượt
- **GIVEN** công đoạn chạy khác giờ đã phân hoặc qua giờ dự kiến mà chưa xác nhận hoàn tất
- **WHEN** mở Bảng, Lịch và công việc KTV
- **THEN** trạng thái giường độc lập với đề xuất, xem riêng kế hoạch và thực tế từng bước, hạn tính từ lúc bắt đầu thực và thời lượng của bước, vẫn báo đang làm nếu quá hạn
- **AND** tổng quan gộp các công đoạn liên tục cùng lượt trên từng tài nguyên, chế độ công đoạn tách pha song song và cho mở chi tiết cả đoạn ngắn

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

#### Scenario: POS-24-S5 Tắt khi đang tạo tệp theo 1.16A
- **GIVEN** người dùng có quyền và đã yêu cầu tệp thuộc chức năng đang bật
- **WHEN** trạm khác tắt chức năng hoặc thu hồi quyền trước bước giao tệp
- **THEN** máy chủ kiểm lại và từ chối giao, không trả nội dung, không đánh dấu đã lưu hay xóa nhắc hiện có
- **AND** tệp đã giao trước mốc tắt không bị coi là đã thu hồi, chức năng độc lập giữ nguyên

#### Scenario: POS-24-S6 Phiếu giấy theo vị trí web khi mất mạng
- **GIVEN** Tiếp nhận, Hồ sơ hoặc Bác sĩ có quyền cá nhân theo vị trí hiện tại và mẫu đang hiệu lực nếu dùng mẫu
- **WHEN** in phiếu trống, xem trước, xác minh hoặc ghi một phiếu đã đối chiếu sau khi có mạng
- **THEN** bốn quyền PAPER_PRINT, PAPER_PREVIEW, PAPER_VERIFY, PAPER_CONFIRM mặc định tắt, độc lập với nhập Excel. Chỉ Bác sĩ có liên kết nhân viên đủ điều kiện mới được xác minh. Xác minh và ghi từ bản xem trước, quyền ghi không thay thế quyền xác minh
- **AND** chỉ ghi khi có bằng chứng khớp đúng người, đợt và nội dung. Kiểm lại phiên, quyền và phiên bản khi ghi, lưu vết, không ghi trùng, không thay tài nguyên hiện tại. Không tự cấp quyền cho tài khoản cũ hay mở API quản trị trên trạm

### Requirement: POS-25 Danh mục loại và mẫu chi tiết
Mỗi bệnh chi tiết SHALL thuộc một nhóm. Mỗi nhóm có một mẫu hiện hành có phiên bản. Bác sĩ chọn bệnh chính và kèm trên lượt, chỉnh mã, thủ thuật, số buổi và ghi chú trước ký. Gói chỉ chọn nhanh. Kết hợp cần phiên bản được duyệt, có hiệu lực cho loại chính và cặp pha đúng chiều. Thiếu, tắt, sai bản hoặc chưa rõ thì không kết hợp. Tách quyền kết hợp, kiêm nhiệm, người làm theo pha và rà giới hạn POS-11.

#### Scenario: POS-25-S1 Mẫu đã đổi
- **GIVEN** lượt cũ dùng mẫu Vai bản 1
- **WHEN** người có quyền sửa mẫu, phát hành bản 2 rồi ngừng dùng
- **THEN** bản 1 còn truy được, bản 2 không còn gợi ý cho lượt mới sau ngừng, không thay dữ liệu đã ký
- **AND** lịch sử hiển thị hiệu lực và nội dung thay đổi đối chiếu với bản lưu trước

#### Scenario: POS-25-S2 Chỉ định thật
- **GIVEN** mẫu có ba kỹ thuật, một mã gợi ý
- **WHEN** bác sĩ thay một mục, thêm mã kèm và xác nhận chỉ lượt này
- **THEN** kiểm số mục theo chính sách, lưu bản đã ký riêng, loại, mã chính, mã kèm và mẫu phân biệt, không tự sửa lượt sau
- **AND** bác sĩ kiểm được đúng người bệnh, từng mục thủ thuật và phạm vi áp dụng trong hộp thoại ký
- **AND** khóa thêm mục khi đã đủ giới hạn, cho thay tại chỗ và giữ đủ các mục khi mẫu cũ vượt giới hạn để bác sĩ tự điều chỉnh
- **AND** ở lần khám đầu với phần liệu trình trống, bác sĩ có thể chọn nhóm cùng mẫu hiện hành. Chỉ đưa mã gợi ý vào chỉ định sau khi bác sĩ chọn. Không tự ghi nhận định, căn cứ, quyền kết hợp hoặc chữ ký. Giữ cách chọn từng trường và xác nhận trước khi thay danh sách đang có.

#### Scenario: POS-25-S3 Hai loại dùng cùng gói
- **GIVEN** dữ liệu giả có hai loại A và B cùng dùng gói X, chỉ A có cấu hình hiệu lực cho cặp pha máy của P với pha trực tiếp của Q
- **WHEN** bác sĩ lập chỉ định lần lượt cho A, B và một lượt chưa xác định được loại áp dụng
- **THEN** chỉ A được gợi ý đúng chiều P → Q, B và lượt thiếu căn cứ dùng tuần tự nếu được phép, không bật theo gói hay cho Q → P
- **AND** không suy quyền từ tên, mã bệnh kèm hoặc gói, kiểm riêng điều kiện kiêm nhiệm và lưu người duyệt, lịch sử phiên bản

#### Scenario: POS-25-S4 Thay đổi danh mục
- **GIVEN** người quản lý có quyền đã phát hành một phiên bản cho phép và một chỉ định đã ký tham chiếu bản đó
- **WHEN** người có thẩm quyền tắt cặp từ lần phát hành sau
- **THEN** giữ nguyên căn cứ đã ký và việc thật, lưu trước sau, người và giờ, không dùng bản cũ để mở kết hợp mới, từ chối sửa khi thiếu quyền

#### Scenario: POS-25-S5 Chỉ xét loại chính của lượt
- **GIVEN** loại A cho phép cặp P → Q, loại B không cho phép, hai loại cùng có trên lượt
- **WHEN** bác sĩ xác nhận B là chính và A là kèm
- **THEN** không gợi ý hoặc chấp nhận chồng pha, dù A cho phép và cả hai kỹ thuật đều có trong gói
- **AND** nếu bác sĩ cập nhật loại chính có căn cứ thì đánh giá lại bản chỉ định mới, không đổi loại tự động hoặc sửa lịch sử cũ

#### Scenario: POS-25-S6 Nhóm bệnh và bệnh chi tiết
- **GIVEN** quản trị có nhóm Cổ và Vai gáy
- **WHEN** thêm Đau cổ và Mỏi cổ trong Cổ rồi đổi tên một bệnh
- **THEN** tìm theo tên hoặc mã trả đúng nhóm, giữ định danh, không sinh mã chẩn đoán hay đặt bệnh chính trên lượt
- **AND** từ chối nhóm không tồn tại, mã trùng và sửa với phiên bản cũ

#### Scenario: POS-25-S7 Xóa và thêm lại trên dữ liệu thử
- **GIVEN** Cổ còn bệnh chi tiết hoặc mẫu, ở website thử cô lập
- **WHEN** quản trị thử xóa nhóm rồi gỡ từng liên kết thử trước khi xóa và tạo lại
- **THEN** lần đầu bị chặn kèm nguyên nhân, lần hợp lệ xóa đúng mục, cho tạo lại cùng mã với ID mới và giữ nhật ký
- **AND** cấm xóa thật bằng đường này ngoài bộ dữ liệu thử, không xóa dây chuyền hồ sơ hoặc tự cấp quyền ghi cho người chỉ xem

#### Scenario: POS-25-S8 Phòng và thiết bị
- **GIVEN** phòng có một giường và một máy cố định đang gắn
- **WHEN** sửa tên phòng, thử xóa phòng hoặc đổi loại máy đang gắn
- **THEN** giường vẫn thuộc đúng phòng, chặn xóa phòng đang dùng và chặn đổi loại máy cho tới khi tháo hợp lệ
- **AND** có thể sửa máy trống và ngừng dùng với xác nhận, bảo toàn lịch sử

#### Scenario: POS-25-S9 Đối chiếu CRUD và giao dịch dùng chung
- **GIVEN** cùng bộ dữ liệu thử, cùng quyền và phiên bản cho nhóm bệnh, bệnh chi tiết và phòng
- **WHEN** chạy cùng thao tác bằng SQL tham số hóa và bằng Drizzle trong các lượt thử độc lập
- **THEN** dữ liệu, thứ tự, đếm trạm, phiên bản, lỗi trùng mã, liên kết, quyền xóa và xung đột phải giữ nguyên
- **AND** lệnh SQL và Drizzle trong một giao dịch đọc được thay đổi của nhau, cùng rollback khi lỗi và không ghi trùng khi hai người sửa cùng phiên bản

### Requirement: POS-26 Xuất hồ sơ theo kỳ
Hệ thống SHALL lập danh sách xuất theo chính sách có phiên bản, khởi tạo 7 ngày lịch cho cơ sở mới, giữ chính sách hiện hành khi nâng cấp. Cấu hình ngày lịch hoặc ngày thực điều trị, hỗ trợ lịch tuần và ngày nghỉ lễ. Chỉ tổng hợp dịch vụ thực, tách kỳ xuất khỏi sao chép và ra viện. Người có quyền xác nhận xuất đúng phiên bản. Chỉ Hồ sơ được giao có thể được cấp riêng ba quyền xem kỳ, xuất Excel nội bộ và tải tệp, mặc định tắt.

#### Scenario: POS-26-S1 Đến kỳ theo ngày lịch
- **GIVEN** đợt theo ngày lịch bắt đầu ngày 01, vắng ngày 03 và còn điều trị
- **WHEN** đến ngày 07, chạy kiểm tra hai lần
- **THEN** một kỳ 01–07, ngày 03 không phát sinh dịch vụ, hiện phần thiếu, không khóa loại hoặc tự ra viện

#### Scenario: POS-26-S2 Sửa sau khi xuất
- **GIVEN** kỳ đã xuất, chưa có bằng chứng bên ngoài tiếp nhận
- **WHEN** đính chính chuyển lần thực hiện sang kỳ khác
- **THEN** cả hai kỳ cần đối chiếu lại, giữ bản cũ, tải lại bản cũ không xóa nhắc, không tự báo đã gửi thành công
- **AND** Khi đã xuất bản thay thế, Hồ sơ được giao vẫn tải được bản liền trước khác nội dung của cùng kỳ trong chính phiên đã phát cả hai bản, kể cả khi chỉ còn quyền xem và tải. Phân biệt tên tệp cũ và mới.

#### Scenario: POS-26-S3 Kỳ cuối và lỗi tải
- **GIVEN** kết thúc sớm còn ba ngày chưa xuất
- **WHEN** người đủ quyền xuất phần còn lại nhưng đường truyền ngắt
- **THEN** chưa ghi thành công khi chưa xác nhận, cho tải lại đúng bản sau kiểm quyền, không nhân dòng hoặc phát sinh buổi cho đủ bảy ngày
- **AND** kiểm trạm, phiên, người được giao và quyền xem kỳ. Xuất trả tệp nên cần cả quyền tải. Tải lại không đòi quyền tạo mới.
- **AND** chỉ tải lại đúng bản đã cấp cho phiên này. Từ chối dữ liệu sai dấu kiểm. Nút tải và biên nhận W9 không phải bằng chứng lưu. Giữ chờ đến khi đầu nhận tin cậy xác nhận đúng bản.
- **AND** Nếu cùng người được giao xuất cùng kỳ ở hai phiên khác nhau, mỗi phiên đủ quyền vẫn tải lại đúng bản hợp lệ của mình. Không lấy tệp mới nhất của phiên khác thay thế, không làm mất dấu bản đã xác nhận lưu.
- **AND** Hai tab cùng phiên cùng xuất một nội dung chỉ tạo một bản. Gửi lặp cùng khóa trả lại bản đó. Tab gửi khóa khác khi đã có bản hiện hành phải đối chiếu lại. Không dùng dữ liệu kỳ cũ để cấp tệp trong lúc kiểm lại quyền.

#### Scenario: POS-26-S4 Ngày điều trị thực
- **GIVEN** lịch nghỉ ngày 03, các ngày thực làm là 01, 02, 04, 05, 06, 07 và 08, ngày 02 có hai buổi
- **WHEN** chọn kỳ 7 ngày điều trị thực và đối chiếu với chế độ ngày lịch
- **THEN** kỳ thực đến hạn ngày 08, kỳ lịch ngày 07, cả hai giữ nguyên hai buổi ngày 02 và cảnh báo loại vào ngày 21

#### Scenario: POS-26-S5 Trang lịch nghỉ và mở bù
- **GIVEN** quản lý đang xem lịch tuần, một ngày nghỉ lễ và một ngày mở bù
- **WHEN** đổi lịch và đổi cách tính kỳ khi đã có kỳ đang dùng
- **THEN** hiện ca bị tác động trước xác nhận, không xếp mới ngày đóng, giữ việc thực và phiên bản kỳ đã mở, chỉ áp dụng cách tính mới từ kỳ sau

### Requirement: POS-27 Tìm nhanh và lịch sử ngày
Quầy SHALL tìm toàn kho được phép theo mã nội bộ, mã ngoài, căn cước theo quyền, tên, ngày hoặc năm sinh và điện thoại. Mã hiển thị mới tăng liên tục qua các năm, độc lập ID và dữ liệu cá nhân. Cho phép ghi rõ “Chưa rõ năm sinh”. Trùng thông tin gợi ý cần đối chiếu, xung đột định danh duy nhất phải chặn. Danh sách bệnh nhân SHALL cho xem ba ngày có hoạt động gần nhất tại dòng và xem thêm theo khoảng. Lượt hôm nay mặc định lọc chưa xong và giữ đúng lượt khi chuyển việc.

#### Scenario: POS-27-S1 Người trùng tên
- **GIVEN** hai người cùng tên và ngày sinh
- **WHEN** quét hoặc gõ để tìm, sau đó xác minh và chọn một người
- **THEN** chỉ điền đúng bản đã chọn, mã sinh chống trùng, không tự gộp hoặc lộ số đầy đủ
- **AND** tìm theo tên trùng rồi nhấn Enter không chọn hộ. Hai quầy cùng tiếp nhận theo sổ đã đối chiếu của cùng một mã chỉ mở một lượt và áp dụng chỉ định một lần. Quầy còn lại thấy đã mở lượt có sẵn.

#### Scenario: POS-27-S2 Hàng nghìn người
- **GIVEN** danh sách phân trang có người P01 với hoạt động ngày 10, 12, 15 và 22, trong đó ngày 22 có nhiều thủ thuật
- **WHEN** mở Lịch sử ngay trong dòng rồi quay lại
- **THEN** tại dòng P01 thấy ba ngày 22, 15, 12, mở rộng theo khoảng để xem cả ngày 10 với người và phần thực làm theo quyền
- **AND** quay lại giữ bộ lọc và vị trí, không nhân dòng bệnh nhân, tạo lượt mới hoặc cắt lịch sử theo kỳ xuất

#### Scenario: POS-27-S3 Hai quầy tạo hai người khác nhau
- **GIVEN** đã có mã cũ và hai người mới đã được phân biệt
- **WHEN** hai quầy cùng tạo hồ sơ và sau đó tạo thêm một hồ sơ vào năm kế tiếp
- **THEN** mỗi người có mã riêng dạng BN-000123, số tiếp tục tăng qua năm, không bắt nhập mã, không đổi mã cũ hoặc dùng tên, ngày sinh làm khóa

#### Scenario: POS-27-S4 Không biết ngày sinh
- **GIVEN** khách không mang căn cước, quầy đã xác định đúng người và chưa biết năm sinh
- **WHEN** quầy chọn “Chưa rõ năm sinh” và lưu
- **THEN** hồ sơ có dấu cần bổ sung, không sinh ngày giả, sau khi bổ sung chỉ năm thì vẫn giữ mã và không tự gán ngày 01/01

#### Scenario: POS-27-S5 Hai người chung số liên hệ
- **GIVEN** hai người có tên hoặc năm sinh giống nhau hoặc dùng chung số, có đủ dữ kiện phân biệt và không xung đột định danh duy nhất
- **WHEN** quầy so sánh và chủ động xác nhận đây là hai người khác nhau
- **THEN** cho tạo hồ sơ riêng theo quyền, giữ nguyên lịch sử người cũ, không buộc quản trị duyệt chỉ vì tương đồng
- **AND** khi số hồ sơ nghi trùng vượt một trang, cho đối chiếu đến trang cuối rồi xác nhận, máy chủ kiểm lại cả tập ứng viên và phiên bản khi ghi

#### Scenario: POS-27-S6 Chưa thể phân biệt hoặc xung đột định danh
- **GIVEN** số căn cước đã thuộc hồ sơ khác hoặc quầy chưa có đủ dữ kiện phân biệt hai người
- **WHEN** quầy thử ghi hồ sơ mới từ kết quả nghi trùng
- **THEN** giữ bước đối chiếu, không tự gộp, tạo lượt hay ghi đè, không lộ số đầy đủ ngoài quyền
- **AND** xác nhận là hai người khác nhau không vượt qua xung đột định danh duy nhất

#### Scenario: POS-27-S7 Lượt hôm nay và người đến hai lần
- **GIVEN** trong ngày Việt Nam có một lượt chưa xong, một lượt đã xong và một lượt đã rời, hai lượt hợp lệ thuộc cùng người
- **WHEN** quầy mở Lượt hôm nay rồi chuyển bộ lọc
- **THEN** mặc định thấy lượt chưa xong, có số đếm và chuyển nhanh sang đã xong, đã rời hoặc xem cả ngày
- **AND** mỗi lượt chỉ một dòng, phân biệt tạm vắng với đang có mặt, mở đúng lượt và giữ bộ lọc, danh sách bệnh nhân vẫn một dòng mỗi người
- **AND** lượt đã hẹn chuyển ca có mục riêng đến khi khách trở lại, không cộng vào số có mặt
- **AND** người Tiếp nhận được cấp quyền rõ chỉ đánh dấu nhận nhầm trên lượt của mình trong ca hiện hành khi chưa đo, chưa có phân công, khám, chỉ định hoặc phiên sử dụng giường. Lưu lý do và giữ ID trong nhật ký.

#### Scenario: POS-27-S8 Tạo hồ sơ riêng để tra cứu
- **GIVEN** quầy có quyền tạo và đã đối chiếu người mới
- **WHEN** chọn lưu hồ sơ trong Danh sách bệnh nhân
- **THEN** nhận mã để tra cứu, không sinh lượt đến, chỉ định, phân công hay số liệu có mặt

#### Scenario: POS-27-S9 Tóm tắt đúng lượt tại sáu vị trí
- **GIVEN** người dùng có quyền đọc chi tiết công việc tại vị trí hiện hành và người bệnh có thể có nhiều lượt trong cùng ngày
- **WHEN** mở hồ sơ có lượt tại Tiếp nhận hoặc xem việc tại Bàn khám, Hướng dẫn, Điều phối, Thực hiện hay Hồ sơ
- **THEN** dùng chung phần nhận diện, trạng thái và tiến trình của đúng lượt với giờ địa phương đã ghi. Tiếp nhận xem trực tiếp, màn nhỏ có thể thu gọn. Chỉ hiển thị trường trong phạm vi vị trí
- **AND** tách đo khỏi khám, phân giường khỏi bắt đầu làm, kết thúc điều trị khỏi hoàn thiện hồ sơ và ghi ra viện. Bỏ qua bước không áp dụng, phân biệt chưa có giờ với đã làm. Không tạo giờ từ lịch hoặc tự suy hoàn tất
- **AND** khi đổi người, vị trí, thu hồi quyền hoặc bàn giao, bỏ dữ liệu cũ và chặn đọc lại ngoài phạm vi. Không sinh thao tác ghi, quyền hay dữ liệu khám mới

### Requirement: POS-28 Phòng và hướng dẫn
Điều phối SHALL chọn phòng phù hợp hoặc chờ có ghi nhận. Giao hướng dẫn đích danh khi có chỉ định phù hợp, kể cả đang chờ đo. Chỉ người nhận hiện hành được nhận và hoàn tất. Đếm tải riêng, không cấp quyền thực hiện. Nếu đã giao, phải xong hướng dẫn trước phân giường ở mọi chế độ. Không tạo bước giả. Gợi ý hiển thị và duyệt nguyên nhóm có thể xếp ngay.

#### Scenario: POS-28-S1 Tải hướng dẫn
- **GIVEN** Điều phối giao đích danh hai bệnh nhân cho A và A đã nhận cả hai
- **AND** khi giao lần đầu từ hàng chờ đã chọn, Điều phối xem tải, chọn người và xác nhận đúng lượt trong một ngăn, bàn giao đổi người vẫn xác nhận riêng
- **WHEN** đánh dấu một người đã hướng dẫn rồi gửi lại lệnh
- **THEN** tải của A còn một, người khác không thể nhận hoặc hoàn tất thay, không ghi hoàn thành thủ thuật

#### Scenario: POS-28-S2 Phòng đã đầy
- **GIVEN** quầy chọn Thực hiện và phòng mong muốn vừa hết giường
- **WHEN** xét lại trước ghi
- **THEN** thấy phòng khác hoặc tiếp tục chờ, không tự bắt đầu, không tạo thêm giường, không giữ máy trái phép

#### Scenario: POS-28-S3 Hướng dẫn khi chưa đo
- **GIVEN** lượt đã có chỉ định ký, cần hướng dẫn và chưa xác nhận đo
- **WHEN** Điều phối giao cho người đủ quyền đo và người này nhận, xác nhận đã đo nhưng chưa hoàn tất hướng dẫn
- **THEN** giữ mốc hàng, chỉ cho xem dự kiến, chưa đưa vào nhóm phân ngay, Auto và gán tay cũng không giữ người, giường hay máy điều trị
- **AND** hoàn tất hướng dẫn mới xét lại toàn bộ điều kiện, không tự bắt đầu hoặc tự xác nhận đo

#### Scenario: POS-28-S4 Bàn giao trước khi phân
- **GIVEN** nhiệm vụ hướng dẫn chuyển từ A sang B khi A còn mở màn hình
- **WHEN** A gửi hoàn tất bản cũ
- **THEN** từ chối A, chỉ xác nhận hợp lệ của B cho nhiệm vụ hiện hành mới gỡ chặn hướng dẫn, không đổi trạng thái đo

#### Scenario: POS-28-S5 Xem một lượt và duyệt nhóm
- **GIVEN** có ba lượt đủ điều kiện ngay, một lượt không cần hướng dẫn, hai lượt khác dự kiến về sau
- **WHEN** mở một lượt rồi xem và duyệt “Phân 3 lượt” sau khi kiểm đủ bệnh nhân, phòng, giường và người theo pha
- **THEN** chỉ ghi ba lượt đúng phương án một lần, không giữ hai lượt tương lai, không tạo nhiệm vụ hướng dẫn giả, không tự bắt đầu
- **AND** chỉ xem chi tiết không ghi, nhóm thay đổi phải xem lại theo LAN-04-S6

#### Scenario: POS-28-S6 Hai phiên duyệt cùng một phương án
- **GIVEN** hai người Điều phối cùng thấy phương án phân ba lượt ngay và hai lượt xếp sau
- **WHEN** cả hai xác nhận cùng phiên bản với hai khóa lệnh khác nhau
- **THEN** chỉ một giao dịch giữ đủ ba giường, phiên còn lại nhận STALE_REVISION và phải rà lại danh sách
- **AND** gửi lại đúng khóa của lệnh đã thành công trả cùng kết quả, không ghi thêm, không khởi động điều trị hoặc giữ hai lượt tương lai
- **AND** khi nhiều lượt cùng cần giường duy nhất, chỉ một lượt được giữ tại thời điểm xác nhận, các lượt còn lại vẫn chờ. Kế hoạch và giữ giường thực tế cùng tham chiếu một phiên.

#### Scenario: POS-28-S7 Dự báo khi kín giường
- **GIVEN** toàn bộ giường điều trị đang bận và có người chờ đủ điều kiện
- **WHEN** Điều phối đọc bảng
- **THEN** có thể hiển thị riêng giờ ước tính của từng lượt nếu trả giường sau vệ sinh đúng dự báo, còn đủ máy, người và thời gian trong ca
- **AND** không suy đoán giờ trả từ lượt chưa rõ, tạm dừng, có sự cố hoặc quá giờ. Không giữ giường, thêm khe trống, thay thứ tự, tự kết thúc hoặc chuyển ước tính thành đề xuất được ghi

#### Scenario: POS-28-S8 Duyệt riêng một lượt trong nhóm ngay
- **GIVEN** Điều phối có quyền phân, đang duyệt đề xuất và thấy nhiều lượt đủ điều kiện ngay
- **WHEN** chọn lượt đầu có thể phân đúng thứ tự, đối chiếu và xác nhận riêng
- **THEN** máy chủ kiểm lại toàn bộ phương án, chỉ giữ giường theo đúng đề xuất của lượt đó và tính lại hàng chờ. Không nhập lại người, máy hay lý do phân tay
- **AND** từ chối vượt lượt, chọn dự kiến hoặc phương án cũ. Gửi lại cùng khóa không ghi thêm. Duyệt cả nhóm vẫn nguyên tử theo LAN-04-S6

### Requirement: POS-29 Khoảng trống và kết hợp các pha
Bộ giải SHALL giữ ưu tiên hàng chờ, dồn phần chưa chạy theo ca, chỉ ra cả khe ngắn đủ việc. Nhân viên đặt giờ, Điều phối chỉnh tăng ca có lưu vết. Việc mới dùng thời gian tăng thêm cần giờ cá nhân bao phủ cả đệm. Mặc định tuần tự. Chỉ chồng theo POS-25 với duyệt của bác sĩ trên lượt, đúng chính sách, gói áp dụng và đủ nguồn lực. Ưu tiên kiêm nhiệm hợp lệ trên cùng người bệnh và giường, sau đó xét người thứ hai hoặc tuần tự theo POS-19.

#### Scenario: POS-29-S1 Thiếu đệm
- **GIVEN** cuối sáng còn 45 phút và cần 45 phút cộng đệm 2 phút
- **WHEN** dồn lịch sau khi một khách vắng
- **THEN** báo thiếu 2 phút, không đẩy qua nghỉ trưa, không sửa giờ thực, khách ngắn hơn chỉ được xét theo ưu tiên

#### Scenario: POS-29-S2 Chồng pha có điều kiện
- **GIVEN** hai kỹ thuật trên cùng bệnh nhân có pha máy cho phép kết hợp theo chỉ định và cấu hình loại chính tương ứng
- **WHEN** thử với người trùng việc trực tiếp rồi với nguồn lực đủ
- **THEN** loại lịch xung đột, với lịch hợp lệ giữ giường một lần theo hợp khoảng, hai lần thực hiện riêng và đủ người giám sát

#### Scenario: POS-29-S3 Bổ sung và chuyển giường
- **GIVEN** bước đầu đang chạy và bước mới cần giường chuyên dụng
- **WHEN** bác sĩ bổ sung chỉ định vào phần còn lại khi máy đang bận
- **THEN** tính lại phần chưa chạy, báo chờ hoặc đề xuất hợp lệ, giữ việc thật và dấu vết chuyển, không trả giường theo đồng hồ
- **AND** Chỉ bác sĩ ký được bổ sung có căn cứ. Điều phối xác nhận phương án mới trên giường hiện tại hoặc xác nhận đã chuyển thật kèm lý do. Chỉ người được giao xác nhận sạch giường cũ khi đủ thời gian. Giữ nguyên buổi và từ chối phương án cũ
- **AND** Thời hạn bắt đầu chuyển do phòng khám đặt trong Hệ thống → Cấu hình nghiệp vụ → Chính sách vận hành theo phút nguyên dương. Không gán sẵn. Khi chưa cấu hình, vẫn được phân tiếp cùng giường, không được giữ để chuyển.
- **AND** Trước khi chuyển thật, Điều phối kiểm và giữ độc quyền giường đích, máy, nhân viên được chọn và người vệ sinh. Không đổi giường thực tế, tính lại các đề xuất bị ảnh hưởng. Dùng giờ máy chủ và thời hạn đã lưu lúc giữ. Hết hạn khi chưa bắt đầu thì tự hết hiệu lực, hoặc có thể hủy sớm.
- **AND** Chỉ bắt đầu chuyển khi còn hạn và đúng nguồn lực. Sau khi bắt đầu, giữ đến khi đối chiếu đã đến hoặc vẫn ở giường cũ kể cả khi quá hạn. Chỉ khi đã đến mới ghi chuyển và bắt đầu vệ sinh giường cũ. Kiểm lại quyền, phiên bản, xung đột, ghi lý do và chống gửi lặp ở từng bước.

#### Scenario: POS-29-S4 Tăng ca và dồn phần chưa bắt đầu
- **GIVEN** nhân viên đã đặt ca, Điều phối chỉnh giờ kết thúc thành 11:40 với mốc ngừng nhận trước 20 phút
- **WHEN** tính lại lịch và cân nhắc thêm người đến thật
- **THEN** ngừng nhận bình thường từ 11:20, chỉ xếp khi đủ thời gian trọn lượt kể cả đệm, đủ người, giường và máy
- **AND** tính lại giờ ngừng nhận theo giờ kết thúc trừ số phút cấu hình, mặc định 20 phút, lưu người chỉnh và mốc trước sau
- **AND** chỉ dồn phần chưa chạy, khoảng 30 phút liên tục là mục tiêu mềm, không cộng khoảng rời hoặc sinh hồ sơ, không sửa thời gian thực

#### Scenario: POS-29-S5 Khám sáng và chuyển trọn điều trị sang chiều
- **GIVEN** đã khám sáng, chưa bắt đầu điều trị và không đủ thời gian hoàn tất cả lượt điều trị
- **WHEN** điều phối chuyển sang chiều và xác nhận lại người bệnh có mặt trong ca đủ điều kiện
- **THEN** giữ kết quả khám và liên kết nguồn, kiểm lại chỉ định, điều kiện đo và nguồn lực, không tạo thêm lần khám, không tính thêm công khám, không tách một lần điều trị qua hai buổi

#### Scenario: POS-29-S6 Khe ngắn vẫn có ích
- **GIVEN** mục tiêu 30 phút, còn một khoảng chung liên tục 22 phút, phương án A cần 17 phút đã gồm đệm và B cần 24 phút
- **WHEN** xem khoảng sử dụng được
- **THEN** chỉ ra A đủ thời gian kèm nguồn lực và giờ, chưa đạt mục tiêu, không đề xuất B, không cộng các khoảng rời hoặc tự nhận thêm bệnh nhân

#### Scenario: POS-29-S7 Giờ cá nhân trong ca kéo dài
- **GIVEN** ca 11:30 kéo đến 11:40, A chưa khai giờ riêng, B đã khai đến 11:30, C khai rõ đủ đến 11:40, cả ba đang đi làm
- **WHEN** xếp việc mới từ 11:15 tới 11:35 kể cả đệm
- **THEN** trong ba người chỉ xét C nếu đủ điều kiện khác, không sửa giờ cá nhân của A hoặc B, không dừng việc thật đang chạy
- **AND** giờ ngừng nhận mới là 11:20 khi cấu hình trừ 20 phút, không tự mở lại quầy đang tạm ngừng
- **AND** khi tăng lần hai vẫn dùng cuối ca gốc để phân biệt phần kéo dài, kể cả khi chỉ đệm vượt qua mốc đó

#### Scenario: POS-29-S8 Cặp được duyệt trên lượt
- **GIVEN** loại và đúng cặp pha được cho phép, gói và chính sách tương thích, bác sĩ duyệt hai mục của lượt, đủ nguồn lực, pha chuẩn bị mẫu 5 phút rồi chạy máy 20 phút
- **WHEN** pha chèn cùng đệm liên quan nằm trọn trong thời gian chạy máy thực tế
- **THEN** chỉ xếp trong pha chạy máy, giữ một giường cho hợp khoảng, giữ người và máy theo nhiệm vụ, ghi riêng hai lần thực hiện theo xác nhận thực, không cộng hai buổi
- **AND** các thời lượng đọc từ phiên bản thủ thuật, không cố định theo tên bệnh hay tên thủ thuật

#### Scenario: POS-29-S9 Không đủ thời gian hoặc thiếu duyệt
- **GIVEN** chỉ còn 12 phút chạy máy mà phần chèn kèm đệm cần 13 phút, hoặc bác sĩ chưa cho phép cặp ở lượt này
- **WHEN** thử gợi ý, tự động, gán tay hay bắt đầu phần chèn
- **THEN** chặn kết hợp, nêu điều kiện thiếu, tính lại tuần tự nếu chỉ định và thời gian cho phép, nếu không thì chờ xử lý
- **AND** không rút ngắn thủ thuật, không lấn vào pha chuẩn bị hoặc kết thúc và không tự sửa chỉ định

#### Scenario: POS-29-S10 Căn cứ thay đổi trong lúc chờ
- **GIVEN** một phương án đã xem trước nhưng chưa bắt đầu phần chèn
- **WHEN** loại áp dụng, phiên bản cặp, chỉ định, nguồn lực hoặc trạng thái chạy máy thay đổi
- **THEN** kiểm lại trước khi ghi và trước khi bắt đầu, không dùng đề xuất cũ để khởi động phần chèn, giữ việc đang chạy và yêu cầu xử lý nếu chưa có phương án hợp lệ
- **AND** lượt tiếp theo không kế thừa sự cho phép chồng pha chỉ từ lần kết hợp trước

#### Scenario: POS-29-S11 Cùng người vừa giám sát vừa thực hiện
- **GIVEN** loại chính cho phép đúng cặp, quy trình cho kiêm nhiệm, bác sĩ duyệt trên lượt, A đủ cả hai năng lực, còn tải và không bận việc trực tiếp
- **WHEN** so hai lịch cùng kết quả phục vụ, một lịch A làm cả hai pha trên cùng bệnh nhân và giường, lịch kia cần thêm B
- **THEN** ưu tiên A, giữ tải giám sát xuyên suốt và khóa khoảng trực tiếp của A kể cả đệm, không cấp A thêm việc trực tiếp trùng giờ

#### Scenario: POS-29-S12 Cấm kiêm nhiệm nhưng cho kết hợp
- **GIVEN** đúng cặp được duyệt nhưng quy trình không cho một người kiêm nhiệm hoặc người giám sát không đủ năng lực làm pha chèn
- **WHEN** xếp lịch có B đủ điều kiện rồi thử lại khi B bận
- **THEN** xét B làm phần chèn trong khi A tiếp tục giám sát, khi thiếu B thì xét tuần tự nếu hợp lệ, nếu không thì nêu lý do và chờ xử lý
- **AND** không áp dụng ngoại lệ kiêm nhiệm này sang người bệnh hay giường khác

#### Scenario: POS-29-S13 Mất điều kiện giữa lượt
- **GIVEN** A đang giám sát và đã được dự kiến làm pha chèn trên cùng giường
- **WHEN** máy tạm dừng hoặc A vừa bàn giao giám sát trước lúc bắt đầu pha chèn
- **THEN** không khởi động theo lịch cũ, kiểm lại người thực, tải và thời gian còn lại, không xóa lịch sử hoặc tự duyệt tiếp tục máy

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

### Requirement: POS-32 Báo cáo ngày và bệnh nhân ra viện
Web SHALL giữ Dashboard vận hành, thay Thực hiện trong ngày bằng Báo cáo ngày và thêm tab Bệnh nhân ra viện. Cả hai dùng quyền xem và xuất Excel hiện có của báo cáo ngày. Bộ lọc ngày theo Asia/Ho_Chi_Minh. Không thay tệp đã tải, không tự gỡ nhắc xuất lại.

#### Scenario: POS-32-S1 Một dòng mỗi lần thực hiện
- **GIVEN** một người thực hiện hai thủ thuật, có bàn giao và tạm dừng
- **WHEN** xem hoặc xuất ngày thực hiện theo mốc kết thúc thực tế
- **THEN** có hai dòng gồm ngày, bệnh nhân, thủ thuật, thời gian và từng nhân viên với các đoạn giờ tham gia thực tế. Lọc theo một nhân viên vẫn thấy đủ người cùng làm. Không cộng khoảng tạm dừng hay tách pha thành dòng thủ thuật mới.

#### Scenario: POS-32-S2 Mốc ra viện theo trạng thái
- **GIVEN** một đợt đã hoàn thiện đang chờ và một đợt đã ghi ra viện
- **WHEN** người có quyền mở danh sách, chi tiết hoặc xuất theo khoảng ngày
- **THEN** lọc đợt chờ bằng ngày hoàn thiện, đợt đã ra viện bằng ngày ra viện. Ghi rõ trạng thái và mốc dùng cho từng dòng. Hiển thị mã, họ tên, năm sinh, ngày vào và ra, bệnh chính và kèm có căn cứ, số buổi thực hiện và được duyệt, bác sĩ và người xác nhận ra viện. Chi tiết theo đợt có ngày, thủ thuật, giờ và nhân viên. Excel có hai trang Tổng hợp ra viện và Chi tiết thủ thuật liên kết bằng mã đợt nội bộ. Không suy mã liên kết BHYT hay cấp giấy ra viện.

#### Scenario: POS-32-S3 Quyền báo cáo
- **GIVEN** một tài khoản thiếu hoặc bị thu hồi quyền báo cáo ngày
- **WHEN** gọi trực tiếp danh sách, chi tiết hay đường tải Excel
- **THEN** không trả dữ liệu trái quyền và không ghi nhận đã xuất thành công

### Requirement: POS-33 Nhập nhanh và đối chiếu ngay tại việc đang làm
Web SHALL cho người dùng chọn và tìm dữ liệu tham chiếu đã có trong phạm vi được phép. Hệ thống MUST giữ nguyên dữ liệu nguồn, quyền, khóa phiên bản và các bước xác nhận có hậu quả.

#### Scenario: POS-33-S1 Chọn dữ liệu nhanh
- **GIVEN** trường có danh sách bác sĩ, nhân viên, phòng, thủ thuật hoặc đối tượng tương ứng
- **WHEN** người dùng gõ tên, mã hiển thị có hoặc không dấu, dùng bàn phím hoặc chạm
- **THEN** chọn đúng giá trị hợp lệ, không gửi form khi tìm hoặc hủy, không chọn mục bị khóa hay mục đã đổi. Trường không có nguồn và căn cứ gốc được nhập theo thực tế.

#### Scenario: POS-33-S2 Thời gian và xử lý ngoại lệ
- **GIVEN** người dùng chọn ngày ký hoặc xem bước điều trị và vệ sinh
- **WHEN** đổi thiết bị, kích thước hoặc ngôn ngữ trình duyệt
- **THEN** ngày hiển thị dd/MM/yyyy, giờ HH:mm hoặc HH:mm:ss để đối chiếu. Mỗi đồng hồ đang chạy hiện riêng. Chờ vệ sinh thấy thời gian cạnh nút khóa. Hết thời gian không tự ghi. Dừng lượt không chọn sẵn cách tính buổi và vẫn cần xác nhận.

#### Scenario: POS-33-S3 Đọc lại đúng kết quả
- **GIVEN** trạm khác đã cập nhật hoặc phản hồi ghi bị mất
- **WHEN** người có quyền đối chiếu bước trước khi đăng xuất hoặc giấy kết thúc đợt
- **THEN** phân biệt đã ghi, chưa ghi và chưa rõ. Khóa xác nhận cũ, cho mở dữ liệu mới, bỏ cảnh báo tạm khi đã đối chiếu đúng lần gửi. Giữ bản gốc, người và mốc ra viện. Trên điện thoại đối chiếu từng cặp trước và sau.
