# Tiếp nhận, liệu trình, mã bệnh và eligibility phương pháp

## ADDED Requirements

### Requirement: INT-01 Tiếp nhận tối thiểu và CSV khởi tạo

Hệ thống SHALL tìm/tạo/cập nhật patient theo mã/tên/SĐT, chỉ lưu thông tin vận hành cần thiết; CSV mẫu có preview lỗi/trùng trước khi ghi. Patient identity MUST không đổi khi mở course mới để bypass usage history.

#### Scenario: INT-01-S1 Tái khám tìm đúng người bệnh
- **GIVEN** P1 có liệu trình ACTIVE 3/10 buổi
- **WHEN** Điều phối viên tìm theo tên hoặc bốn số cuối điện thoại
- **THEN** thấy đúng patient identity, buổi tiếp theo 4/10 và eligibility thủ thuật từ lịch sử

#### Scenario: INT-01-S2 Trùng thông tin trong CSV hồ sơ
- **GIVEN** hai người cùng tên và số điện thoại nhưng có mã khác nhau
- **WHEN** Điều phối viên xem trước CSV có dòng trùng và dòng thiếu mã nhận diện rõ
- **THEN** chỉ báo dòng cần đối chiếu, không tự gộp, không ghi lịch sử hay hồ sơ khi xem trước

#### Scenario: INT-01-S3 Chọn lại người cũ trong ngăn tiếp nhận
- **GIVEN** có hồ sơ cũ và có thể trùng tên
- **WHEN** tìm theo mã, họ tên hoặc số điện thoại và chọn sau khi đối chiếu
- **THEN** hiển thị đúng người, tiến độ, lượt và lịch sử đã ghi. Không tự tạo người hoặc lượt. Nếu chọn tạo mới thì giữ thông tin đã nhập.

### Requirement: INT-02 Đếm buổi exactly-once và bảo lưu

Course SHALL tăng đúng một buổi khi xác nhận vệ sinh cuối phiên chốt kết quả NORMAL hoặc INTERRUPTED_COUNTED có counted_in_course=true và chưa course_counted_at. Dọn giường cũ do chuyển, bảo lưu hoặc rời queue MUST không tăng buổi; kết quả gián đoạn phải giữ sau cleanup. Mỗi bệnh nhân có tối đa một liệu trình mở gồm PENDING_INITIAL_EXAM hoặc ACTIVE. Không tự đóng liệu trình cũ.

#### Scenario: INT-02-S1 Rời queue không trừ buổi
- **GIVEN** P1 chờ buổi 2/10
- **WHEN** Điều phối viên hủy chờ thành LEFT_WAITING
- **THEN** course vẫn 1/10

#### Scenario: INT-02-S2 Cleanup không cộng lại
- **GIVEN** phiên đã được cleanup và cộng đúng một buổi
- **WHEN** hai lệnh xác nhận dọn cùng phiên đến đồng thời
- **THEN** số buổi không tăng thêm và trả snapshot hiện hành sau kiểm tra quyền

#### Scenario: INT-02-S3 Hai yêu cầu mở liệu trình
- **GIVEN** một hồ sơ chưa có liệu trình mở
- **WHEN** hai lệnh đồng thời tạo liệu trình
- **THEN** tối đa một liệu trình mở được ghi, lệnh kia nhận kết quả đã ghi nếu là retry hoặc báo xung đột

#### Scenario: INT-02-S4 Đã có liệu trình dở
- **GIVEN** P đã hoàn tất 3 trên 10 buổi
- **WHEN** quầy tiếp nhận lại hoặc cố mở liệu trình mới
- **THEN** tiếp tục liệu trình phù hợp ở buổi 4, từ chối mở thêm khi liệu trình cũ chưa được xử lý có căn cứ

### Requirement: INT-03 Khám đầu với course chưa xác định số buổi

Liệu trình PENDING_INITIAL_EXAM SHALL cho phép total_sessions NULL. Buổi đầu cần khám riêng hoặc y lệnh ngoài đã xác minh. Y lệnh chờ xác minh không giữ bàn hay giường. Khám giữ ACTUAL bàn và người đến xác nhận xong cộng đệm, kể cả khi chờ bổ sung. ACTIVE và QUEUED_FOR_BED MUST có gói, tổng buổi và chỉ định hợp lệ. Kiểm đúng lượt, liệu trình, bản gói và từng cặp thủ thuật với phiên bản qua catalog.

#### Scenario: INT-03-S1 Tiếp nhận trước khi biết số buổi
- **GIVEN** P1 tới lần đầu chưa có gói/số buổi hoặc y lệnh đã xác nhận
- **WHEN** Điều phối viên check-in
- **THEN** course PENDING với total_sessions chưa xác định và visit WAITING_INITIAL_EXAM, không xếp giường

#### Scenario: INT-03-S2 Bàn khám bận
- **GIVEN** EXAM-01 đang khám P1 từ 07:35 tới dự kiến 07:40
- **WHEN** P2 tới lúc 07:36
- **THEN** P2 chờ khám, không chiếm desk hoặc xếp giường; 07:40 chỉ là ETA cho tới xác nhận xong

#### Scenario: INT-03-S3 Y lệnh ngoài đã được xác nhận
- **GIVEN** P3 có order source được clinical role xác nhận cùng gói/số buổi
- **WHEN** hoàn tất check-in
- **THEN** P3 QUEUED_FOR_BED không chiếm desk, vẫn qua diagnosis/method guards

#### Scenario: INT-03-S4 Không suy ra quyền đảo từ gói
- **GIVEN** gói cho linh hoạt nhưng y lệnh không ghi cho phép đảo thứ tự
- **WHEN** xác nhận chỉ định và đưa vào hàng chờ
- **THEN** lưu FIXED và thứ tự chỉ định, kể cả khi điều phối đang chọn linh hoạt

#### Scenario: INT-03-S5 Phiên bản ở sai thủ thuật
- **GIVEN** gói có mục E nhưng ID phiên bản trong chỉ định thuộc M
- **WHEN** người có quyền xác nhận kể cả bằng luồng y lệnh ngoài
- **THEN** từ chối cặp lệch, không cho vào hàng chờ giường và không ghi dở chỉ định

#### Scenario: INT-03-S6 Xác minh tại quầy
- **GIVEN** khách đến có y lệnh ngoài chưa xác minh
- **WHEN** quầy ghi nhận rồi người có quyền chuyên môn xác minh đủ căn cứ, tổng buổi và gói
- **THEN** chờ xác minh không giữ bàn hay giường, qua đủ kiểm tra mới xếp hàng giường mà không tạo lần khám giả

#### Scenario: INT-03-S7 Y lệnh ngoài không đủ căn cứ
- **GIVEN** lượt PENDING_EXTERNAL chưa có bằng chứng đủ
- **WHEN** người có quyền yêu cầu khám đầu
- **THEN** đưa cùng lượt vào WAITING_INITIAL_EXAM đúng một lần, chưa giữ giường

#### Scenario: INT-03-S8 Khám xong còn thiếu gói hoặc số buổi
- **GIVEN** kết thúc khám thực tế nhưng thiếu một trong hai dữ kiện
- **WHEN** người khám xác nhận kết thúc
- **THEN** giữ kết quả, giải phóng bàn và người sau đệm, chuyển PENDING_ORDER_DETAILS, không cấp số giả hoặc xếp giường

#### Scenario: INT-03-S9 Bổ sung dữ kiện
- **GIVEN** kết quả đã ghi, người có quyền bổ sung đủ dữ kiện còn thiếu
- **WHEN** gửi lại lệnh bổ sung và thử cập nhật theo phiên bản cũ
- **THEN** chỉ một lần chuyển hợp lệ vào hàng giường, từ chối thay đổi cũ, không khám lại hoặc giữ lại bàn

#### Scenario: INT-03-S10 Ghép sai liệu trình
- **GIVEN** lượt V thuộc C1 và C2 cũng tồn tại
- **WHEN** ghi lần khám của V với C2
- **THEN** Application và FK ghép đều từ chối, không phát sinh giữ chỗ

### Requirement: INT-04 Intake gate thủ công từng ca và độc lập duty

Người có quyền SHALL mở thủ công từng ca theo ngày; OPEN vẫn chịu cutoff/gia hạn hiệu lực. PAUSED chặn mới nhưng queue được xét kế hoạch kịp ca và running tiếp tục an toàn. Duty một người MUST không tự pause cả phòng khám; đồng hồ không tự mở ca sau hoặc kết thúc việc thật.

#### Scenario: INT-04-S1 Pause vẫn xử lý queue kịp ca và việc đang chạy
- **GIVEN** 3 khách chờ có phương án kịp cả vệ sinh trong ca và 5 khách đang điều trị
- **WHEN** Điều phối viên PAUSED
- **THEN** không nhận mới nhưng tiếp tục 8 lượt hiện có với nhân viên đủ điều kiện

#### Scenario: INT-04-S2 Không kế thừa OPEN qua ca
- **GIVEN** ca sáng đã mở nhưng ca chiều ngày03/12/2026 chưa được mở thủ công
- **WHEN** tới13:30 và có bệnh nhân mới
- **THEN** yêu cầu người có quyền mở ca chiều, không dùng OPEN hoặc gia hạn ca sáng để nhận

### Requirement: INT-05 Giới hạn thủ thuật và thời gian quay lại theo cấu hình

Hệ thống SHALL đếm DISTINCT lần hoàn tất theo bệnh nhân và thủ thuật. Từ L lần, chặn lần tiếp cho tới khi hoàn tất một thủ thuật khác sau đó và đủ D × 24 giờ từ lần đổi. L và D theo bản duyệt, khởi tạo 21 và 7. MUST không reset bởi đổi tên, phiên bản, người, liệu trình, kế hoạch hoặc chờ đơn thuần. Khóa bệnh nhân, kiểm lại cả chỉ định khi duyệt và sửa, yêu cầu sửa nếu vượt.

> Bản một máy. OC-07 chỉ áp dụng chặn này ở chế độ thủ thuật hoặc kết hợp (POS-11).

#### Scenario: INT-05-S1 Đạt 21 bị chặn với lý do
- **GIVEN** P1 đã hoàn tất 21 lần E, chưa thực hiện method khác sau lần 21
- **WHEN** chọn hoặc yêu cầu bắt đầu E lần tiếp theo
- **THEN** E bị chặn với count=21, limit=21 và lý do cần đổi method, không có mốc mở lại giả

#### Scenario: INT-05-S2 Đủ bảy ngày sau đổi thực tế được quay lại
- **GIVEN** P1 đạt E21 ngày 01/12/2026 09:00, hoàn tất M cùng ngày 10:00 Asia/Ho_Chi_Minh
- **WHEN** chọn lại E lúc 08/12/2026 10:00
- **THEN** E được phép và lần thực hiện mới bắt đầu bộ đếm mới, lịch sử E21 còn nguyên

#### Scenario: INT-05-S3 Chưa đủ bảy ngày vẫn chặn
- **GIVEN** cùng lịch sử ở INT-05-S2
- **WHEN** chọn E lúc 08/12/2026 09:59:59 hoặc chỉ đổi chỉ định chưa thực hiện M
- **THEN** E vẫn bị chặn và UI nêu mốc/điều kiện còn thiếu

#### Scenario: INT-05-S4 Không đếm participant như số lần phương pháp
- **GIVEN** E có SETUP/RUN/CLOSEOUT cùng execution X1 do A và B tham gia
- **WHEN** tổng hợp lịch sử phương pháp và đổi course/employee/version
- **THEN** X1 vẫn chỉ là một lần E và bộ đếm không bị reset

#### Scenario: INT-05-S5 Hai mục độc lập ở mốc 20
- **GIVEN** đã hoàn tất 20 lần E, chỉ định đề nghị E hai lần riêng
- **WHEN** người có quyền duyệt hoặc thêm mục thứ hai
- **THEN** báo vượt 21, không tự cắt hay xếp một phần, vẫn giữ số đã hoàn tất là 20 và yêu cầu sửa chỉ định

### Requirement: INT-06 Mã bệnh theo bệnh nhân và rà soát chuyên môn

Mỗi chỉ định mới SHALL có mã đang hiệu lực, xác nhận chuyên môn, lý do, nguồn, thời điểm và bản chụp theo lượt. Khi đã có R lượt hoàn tất liên tiếp cùng mã chính, từng lượt tiếp theo còn đủ ngưỡng MUST được rà soát riêng. R theo bản duyệt, khởi tạo 42. So mã logic xuyên phiên bản. Không tự đổi mã, gợi ý né bảo hiểm hoặc dùng lại xác nhận cũ. Chỉ ghi thay đổi có căn cứ thật và audit.

#### Scenario: INT-06-S1 Mã bệnh cũ vẫn truy vết sau cập nhật
- **GIVEN** visit V1 đã hoàn tất dưới diagnosis D1 được xác nhận
- **WHEN** người chuyên môn xác nhận D2 có lý do/source phù hợp về sau
- **THEN** V1 vẫn giữ D1, hồ sơ patient thêm history D2 và actor/effective time

#### Scenario: INT-06-S2 Ngưỡng 42 không tự xoay mã
- **GIVEN** P1 có 42 completed visits liên tiếp cùng primary diagnosis D1
- **WHEN** chuẩn bị lượt tiếp theo chưa có clinical review
- **THEN** hệ thống yêu cầu review với lý do và giữ nguyên mã, không tự chọn diagnosis khác

#### Scenario: INT-06-S3 Tiếp tục đúng chẩn đoán sau review
- **GIVEN** reviewer có thẩm quyền xác nhận tình trạng thực tế vẫn là D1 và ghi quyết định chăm sóc/reason/source
- **WHEN** hoàn tất review cho lượt mới
- **THEN** hệ thống lưu quyết định và D1 đúng thực tế, không tuyên bố bảo hiểm chấp nhận từ việc review

#### Scenario: INT-06-S4 Đổi phiên bản danh mục giữa liệu trình
- **GIVEN** 41 lượt cùng mã D v1 đã hoàn tất và lượt 42 dùng D v2 đã duyệt
- **WHEN** chuẩn bị lượt tiếp theo
- **THEN** vẫn yêu cầu rà soát, giữ chứng cứ đúng bản của từng lượt

#### Scenario: INT-06-S5 Rà soát lại ở lượt 44
- **GIVEN** lượt 43 đã được xác nhận và hoàn tất cùng mã chính D
- **WHEN** chọn lượt 44 với quyết định của lượt 43
- **THEN** chặn xếp cho tới khi có xác nhận mới đúng lượt, nguồn và lý do, cho giữ D nếu đúng thực tế

### Requirement: INT-07 Ngừng nhận trước cuối ca hai mươi phút

Check-in mới SHALL kiểm ca đã mở, manual gate, recovery và thời gian server sau khóa; cutoff mặc định shiftEnd−20 phút, cấu hình có phiên bản. Tại cutoff MUST chặn lượt mới nếu không có gia hạn hợp lệ. Lệnh đã commit được replay kết quả cũ; không chặn ghi sự thật lịch sử có nhãn nhập bù.

#### Scenario: INT-07-S1 Đúng mốc11:10 ngừng nhận
- **GIVEN** ca sáng OPEN kết thúc11:30, không gia hạn
- **WHEN** tiếp nhận lượt mới lúc11:10:00
- **THEN** từ chối với lý do đã hết giờ nhận, không tạo lượt và không dừng khách đang điều trị

#### Scenario: INT-07-S2 Đợi khóa qua cutoff
- **GIVEN** yêu cầu nhận mới tới11:09:59 nhưng chỉ có khóa lúc11:10:01, không gia hạn
- **WHEN** kiểm điều kiện tiếp nhận
- **THEN** từ chối theo giờ server hiện tại, không dùng thời điểm đến request để vượt hạn

#### Scenario: INT-07-S3 Replay kết quả đã nhận trước cutoff
- **GIVEN** lệnh nhận V1 đã commit11:09 trong cùng recovery epoch
- **WHEN** lặp lại cùng command lúc11:11 với quyền còn hiệu lực
- **THEN** trả V1, không tạo lượt mới hoặc coi đây là ngoại lệ nhận sau hạn

### Requirement: INT-08 Gia hạn nhận có quyền lý do và thời hạn

Owner/Admin/Leader SHALL được duyệt hoặc thu hồi gia hạn nhận cho ca hiện tại, có reason/actor/until và audit/version. Until MUST sau thời điểm duyệt và không quá shiftEnd; không đổi shiftEnd, mở PAUSED, vượt recovery hoặc clinical/resource guards. Hết hạn tự mất hiệu lực dù không có job chạy đúng giây.

#### Scenario: INT-08-S1 Gia hạn không kéo dài ca
- **GIVEN** Leader duyệt nhận tới11:20 có lý do, ca kết thúc11:30
- **WHEN** xét bệnh nhân lúc11:12 cần29 phút gồm vệ sinh
- **THEN** không có phương án kịp ca; gia hạn nhận không làm ca kết thúc11:40

#### Scenario: INT-08-S2 Gia hạn cần phiên hợp lệ
- **GIVEN** phiên điều phối đã bị thu hồi
- **WHEN** gọi API gia hạn tới 11:20
- **THEN** bị từ chối, hạn nhận không đổi

#### Scenario: INT-08-S3 Gia hạn không mở PAUSED
- **GIVEN** gia hạn tới11:20 còn hiệu lực nhưng quầy đã PAUSED
- **WHEN** nhận khách mới11:12
- **THEN** từ chối vì quầy ngưng nhận, không tự chuyển OPEN

#### Scenario: INT-08-S4 Hết hạn gia hạn
- **GIVEN** ca sáng được gia hạn nhận đến11:20
- **WHEN** tiếp nhận lúc11:20:00
- **THEN** từ chối do đã hết hạn mà không cần chờ tác vụ tự động đổi trạng thái

### Requirement: INT-09 Tạm vắng trước khi dùng giường

OWNER, ADMIN hoặc TEAM_LEAD SHALL xác nhận tạm vắng trước tiếp xúc giường, ghi lý do và thời điểm, hủy giữ chỗ chưa dùng, giữ visit, mốc chờ và số lần bị vượt. Khi vắng MUST không xếp mới. Khi xác nhận có mặt lại trong cùng ca, kiểm lại mọi điều kiện, không tạo lượt tiếp nhận mới, giành lại giường hoặc tăng buổi. Chưa xác minh tiếp xúc không trả thẳng về READY.

#### Scenario: INT-09-S1 Giữ vị trí sau khi gọi vắng
- **GIVEN** P chờ từ 08:00 đã bị vượt một lần, đã gán G01 nhưng chưa dùng
- **WHEN** Leader xác nhận vắng lúc 08:10 rồi xác nhận có mặt lúc 08:18 sau khi G01 đã giao cho Q
- **THEN** giải phóng giữ chỗ lúc vắng, giữ cùng visit và mốc 08:00 với một lần bị vượt, xét P lại mà không thu hồi G01

#### Scenario: INT-09-S2 Đã nằm nhưng chưa bấm bắt đầu
- **GIVEN** P đã dùng giường, chưa có giờ bắt đầu thủ thuật
- **WHEN** Leader yêu cầu trả giường theo diện tạm vắng
- **THEN** từ chối trả thẳng về READY, xử lý kết thúc hoặc gián đoạn và vệ sinh giường

#### Scenario: INT-09-S3 Không tự hủy khi hết giờ chờ
- **GIVEN** lượt đã gán chưa xác minh tiếp xúc
- **WHEN** đồng hồ chạm 30 phút
- **THEN** không tự nhả giữ chỗ hoặc tự đổi thành LEFT_WAITING

#### Scenario: INT-09-S4 Không có giờ tiếp xúc chưa chứng minh giường chưa dùng
- **GIVEN** đã gán nhưng không có giờ bắt đầu hoặc tiếp xúc
- **WHEN** yêu cầu nhả khi người trực chưa xác minh
- **THEN** giữ chỗ chờ xác minh, không tự coi là chưa dùng

### Requirement: INT-10 Nhập hàng loạt lịch sử điều trị khi chuyển hệ thống

Nhập lịch sử SHALL là tùy chọn, có thể bỏ qua và dùng mới ngay hoặc nhập sau. Khi có dữ liệu, hỗ trợ toàn bộ lịch sử đối chiếu được của mọi bệnh nhân bằng mẫu Excel .xlsx chi tiết. Cả ba vai trò được xem trước. OWNER, ADMIN hoặc TEAM_LEAD được xác nhận ghi. Xem trước MUST chỉ đọc, cho nhập riêng nhóm hợp lệ, giữ danh sách lỗi, không nhân đôi hoặc giữ giường hiện tại. Không thay thế xác nhận chuyên môn. Cho đối chiếu tại chỗ mã và người xác nhận cũ đã ngừng, giữ riêng bằng chứng gốc.

#### Scenario: INT-10-S1 Xem trước tệp có người trùng và thiếu dữ kiện
- **GIVEN** hai người trùng tên, một dòng thiếu mã lần thực hiện và một dòng không khớp danh mục
- **WHEN** người được phép tải mẫu đã điền lên để xem trước
- **THEN** báo dòng, trường, lý do và người cần đối chiếu, không tự ghép theo tên, không ghi hồ sơ hoặc sửa bộ đếm

#### Scenario: INT-10-S2 Đối chiếu liệu trình đang dở
- **GIVEN** P1 đã có 3 trong 10 buổi, một thủ thuật trong buổi thứ ba có hai người phục vụ và đã đối chiếu người chính theo INT-13
- **WHEN** xác nhận nhóm P1 đã đối chiếu rồi nhập lại cùng dữ liệu bằng tệp đổi tên
- **THEN** giữ 3 buổi, dự kiến buổi tiếp là 4, chỉ tính một lần cho thủ thuật đó, giữ cả hai người và nhãn nguồn lịch sử, không chiếm giường hoặc đổi duty

#### Scenario: INT-10-S3 Tính lại giới hạn trên toàn bộ lịch sử
- **GIVEN** lịch sử kể cả liệu trình trước có 21 lần hoàn tất M chưa đủ điều kiện quay lại và 42 buổi liên tiếp cùng mã bệnh
- **WHEN** xác nhận lịch sử và kiểm trước khi xếp lượt mới
- **THEN** chặn M theo INT-05, yêu cầu rà soát theo INT-06, không tự đổi mã, không xóa sự kiện cũ

#### Scenario: INT-10-S4 Dữ liệu thay đổi sau xem trước
- **GIVEN** P2 đã có kết quả xem trước nhưng tệp, lịch sử đích hoặc ánh xạ đã thay đổi
- **WHEN** xác nhận nhóm P2 với kết quả cũ
- **THEN** yêu cầu đối chiếu lại, không ghi dở nhóm, không làm mất nhóm khác đã chốt

#### Scenario: INT-10-S5 Thiếu bằng chứng của một hồ sơ cũ đã biết
- **GIVEN** P3 có lịch sử thực tế được ghi nhận cần đối chiếu và còn thiếu bằng chứng, P4 bắt đầu mới không có lịch sử
- **WHEN** kiểm điều kiện xếp cho P3 và P4
- **THEN** yêu cầu làm rõ đúng phần thiếu của P3, không suy dữ liệu bị thiếu thành số 0, P4 dùng quy trình mới bình thường và không cần tệp

#### Scenario: INT-10-S6 Dùng ngay khi không có dữ liệu cũ
- **GIVEN** phòng khám cài mới, không có dữ liệu cũ hoặc chưa muốn chuyển lịch sử
- **WHEN** bỏ qua nhập tệp, đăng nhập và mở ca theo quyền
- **THEN** cho phép tạo hồ sơ, khám và xếp theo các điều kiện thường lệ, không yêu cầu tệp rỗng, xác nhận số 0 hoặc đối chiếu phục hồi

#### Scenario: INT-10-S7 Nhập 95 người và sửa riêng 5 người
- **GIVEN** tệp Excel có 100 bệnh nhân, 95 người đủ dữ kiện, 5 người có ít nhất một dòng lỗi
- **WHEN** Điều phối viên xem trước, đối chiếu rồi xác nhận 95 người trong cùng phiên hợp lệ
- **THEN** chỉ ghi trọn 95 nhóm, trả danh sách 5 nhóm lỗi theo dòng và trường để lưu và sửa, không ghi dở hoặc chặn vận hành chung

#### Scenario: INT-10-S8 Nhập thêm sau khi đã vận hành
- **GIVEN** đã có buổi mới tại quầy và nhận thêm tệp có lịch sử cũ của người đã kết thúc liệu trình lẫn người đang điều trị
- **WHEN** xem trước, đối chiếu cả bản ghi trùng và xác nhận nhóm hợp lệ
- **THEN** giữ nguyên dữ liệu tại quầy, gộp lịch sử theo thời gian thực, không giới hạn theo ngày hay liệu trình hoạt động, kiểm lại 21 lần, 7 ngày và 42 buổi trước lượt mới

#### Scenario: INT-10-S9 Không có dòng dữ liệu
- **GIVEN** đã có lịch sử hoặc hồ sơ mới
- **WHEN** chọn mẫu trắng hoặc hủy tại bước xem trước
- **THEN** không ghi, không xóa dữ liệu, không đổi cờ đối chiếu, có thể quay lại dùng bình thường

#### Scenario: INT-10-S10 Đọc đúng mẫu Excel
- **GIVEN** tệp .xlsx v1 có trang Lịch sử và Hướng dẫn chứa ví dụ
- **WHEN** kiểm tệp và xem trước
- **THEN** đọc giá trị từ dòng 7 trên trang Lịch sử, giữ mã có số 0 đầu, ngày giờ Việt Nam, bỏ dòng trống và ví dụ, báo sai mẫu hoặc công thức thay vì thực thi

#### Scenario: INT-10-S11 Sai cặp phiên bản trong lịch sử
- **GIVEN** một nhóm đã xem trước có ánh xạ E nhưng phiên bản thuộc M, các nhóm khác hợp lệ
- **WHEN** xác nhận ghi lịch sử
- **THEN** báo lỗi nhóm sai trước khi ghi nhóm đó, không sửa sang phiên bản khác hoặc chặn nhóm hợp lệ

#### Scenario: INT-10-S12 Căn cứ cũ được xác minh ngay trong luồng nhập
- **GIVEN** nguồn cũ đủ căn cứ nhưng mã đã ngừng và người xác nhận cũ không có tài khoản hiện tại
- **WHEN** chuyên môn đối chiếu rồi Leader duyệt đúng nhóm dữ liệu
- **THEN** ghi riêng thông tin gốc, người xác minh hiện tại và người duyệt nhập, không kích hoạt lại mã hoặc tạo tài khoản giả

#### Scenario: INT-10-S13 Hai liệu trình mở sau khi ghép
- **GIVEN** một nhóm dữ liệu khiến cùng người có hai liệu trình mở
- **WHEN** xác nhận nhóm này cùng nhóm khác hợp lệ
- **THEN** giữ nguyên nhóm lỗi để xử lý, không tự đóng liệu trình, ghi nhóm hợp lệ độc lập

#### Scenario: INT-10-S14 Lịch sử thay đổi sau khi đã gán
- **GIVEN** một bệnh nhân đang có chỉ định đã gán chưa bắt đầu
- **WHEN** lịch sử mới đối chiếu làm thay đổi giới hạn hoặc chuỗi cùng mã
- **THEN** kiểm lại trước khi bắt đầu, yêu cầu xác nhận lại nếu căn cứ thay đổi, không tự nhả giường hoặc tự dừng việc thật

#### Scenario: INT-10-S15 Tải mẫu tại máy và đọc dòng đã định dạng
- **GIVEN** bản cài độc lập có mẫu Excel v1 và một tệp hợp lệ có các ô rỗng mang định dạng ngoài 16 cột mẫu
- **WHEN** người trực tải mẫu hoặc xem trước tệp
- **THEN** tải được mẫu ngoại tuyến và đọc đúng 16 cột nghiệp vụ. Từ chối địa chỉ ô bị lặp hoặc giá trị ngoài mẫu theo quy tắc kiểm tệp.

### Requirement: INT-11 Giữ và duyệt lại phần chỉ định bị ảnh hưởng

Khi thủ thuật ngừng dùng, hệ thống SHALL giữ phần chưa bắt đầu có liên quan để rà soát chuyên môn. Khi sửa, chỉ duyệt lại mục bị ảnh hưởng cùng các phụ thuộc. Nếu chưa xác định được phạm vi, MUST duyệt lại toàn chỉ định. Lưu bằng chứng theo phiên bản, người có quyền, thời gian, lý do và nguồn. Không tự đổi chỉ định, dừng việc thật hoặc dùng phê duyệt cũ cho nội dung thay đổi.

#### Scenario: INT-11-S1 Thủ thuật ngừng khi đang chờ
- **GIVEN** lượt đã có chỉ định E và M, E chưa bắt đầu
- **WHEN** E bị ngừng trước lúc phân bổ
- **THEN** giữ E và phần phụ thuộc, báo lý do cần chuyên môn xử lý, không tự thay E, không gán kế hoạch dùng E

#### Scenario: INT-11-S2 Thay đổi cục bộ
- **GIVEN** A và B đã được duyệt riêng, không phụ thuộc nhau
- **WHEN** người có quyền sửa riêng A
- **THEN** yêu cầu duyệt lại A, giữ bằng chứng B, lưu phiên bản trước và sau, không duyệt lại B

#### Scenario: INT-11-S3 Phạm vi chưa rõ
- **GIVEN** chỉ định được sửa và không xác định được ảnh hưởng của việc đổi thứ tự
- **WHEN** xét cho tiếp tục phần chưa bắt đầu
- **THEN** yêu cầu duyệt lại toàn chỉ định, vẫn giữ việc đã và đang thực hiện

#### Scenario: INT-11-S4 Xác nhận đến muộn
- **GIVEN** đang rà bản v2 nhưng chỉ định vừa thành v3
- **WHEN** gửi xác nhận dựa vào v2
- **THEN** từ chối do phiên bản cũ, giữ chặn và yêu cầu xem lại bản hiện hành

#### Scenario: INT-11-S5 Thay đổi liên quan thực hiện đồng thời
- **GIVEN** hai mục đã được duyệt làm đồng thời theo Scenario B
- **WHEN** sửa một mục ảnh hưởng điều kiện chồng bước
- **THEN** mất hiệu lực phê duyệt đồng thời của cặp, chỉ OWNER/ADMIN được duyệt lại Scenario B, vẫn kiểm chính sách và gói

### Requirement: INT-12 Hẹn lại khác ca

Quầy SHALL xác minh và đóng lượt chờ không kịp ca bằng LEFT_WAITING với lý do SHIFT_CAPACITY_DEFERRED, giữ lịch sử và không cộng buổi. Lượt khác ca MUST không tự gán, chuyển hoặc hủy. Khi khách có mặt lại phải qua cửa nhận của ca mới, tạo lượt mới liên kết lượt cũ với mốc chờ và số lần vượt riêng. Khi đã gán chưa dùng, yêu cầu đúng quyền và xác minh để trả chỗ và đóng lượt nguyên tử. Không tự giải phóng nguồn lực thực tế.

#### Scenario: INT-12-S1 Hoãn sang buổi chiều
- **GIVEN** P chờ từ 10:50 bị vượt hai lần, chưa dùng giường và không kịp ca
- **WHEN** quầy đóng lượt và P trở lại khi ca chiều mở nhận hợp lệ
- **THEN** tạo lượt mới, đặt lại số lần vượt về 0 và tính chờ từ lúc đủ điều kiện mới, giữ lượt sáng và cùng liệu trình chưa tăng buổi

#### Scenario: INT-12-S2 Lượt cũ còn mở
- **GIVEN** buổi sáng còn người chờ, tạm vắng, giữ chỗ hoặc đang điều trị
- **WHEN** mở ca chiều hoặc gọi lại lệnh trở lại của ca sáng
- **THEN** không đưa lượt cũ vào hàng mới, chặn tạo lượt trùng chờ xác minh, giữ việc thật

#### Scenario: INT-12-S3 Rời khi chờ khám
- **GIVEN** khám WAITING chưa thực hiện
- **WHEN** đóng lượt hoãn rồi tiếp nhận khách trở lại ca sau
- **THEN** hủy bản khám chờ và kế hoạch chưa sử dụng cùng giao dịch với đóng lượt, cho khám trong cùng liệu trình, không hủy IN_PROGRESS

#### Scenario: INT-12-S4 Tái tiếp nhận ngoài giờ
- **GIVEN** lượt cũ đã đóng vì hết ca
- **WHEN** khách trở lại khi ca mới chưa mở hoặc đã tới hạn không gia hạn
- **THEN** từ chối lượt mới theo cửa nhận, giữ nguyên lịch sử cũ

### Requirement: INT-13 Đối chiếu người phụ trách chính của buổi lịch sử

Khi nhập lịch sử có nhiều nhân viên trong một buổi, hệ thống SHALL yêu cầu đối chiếu đúng một người phụ trách chính trong số người thực tế tham gia trước khi ghi nhóm bệnh nhân. MUST giữ lỗi cả nhóm nếu thiếu, mâu thuẫn hoặc thay đổi căn cứ. Không tự chọn theo thứ tự dòng, vai trò, người nhập hay người duyệt. Giữ đủ người thực hiện, không chặn nhóm độc lập hợp lệ.

#### Scenario: INT-13-S1 Thiếu người chính ở một buổi
- **GIVEN** P có ba buổi, buổi cuối gồm A và B chưa rõ người chính, Q hợp lệ
- **WHEN** Leader xác nhận nhập
- **THEN** không ghi dở P, báo mã buổi và dòng cần đối chiếu, cho ghi Q

#### Scenario: INT-13-S2 Đã xác minh đúng người
- **GIVEN** A và B cùng tham gia buổi cũ, chuyên môn đối chiếu B là người chính theo nguồn
- **WHEN** người có quyền xác nhận ghi đúng dữ liệu
- **THEN** ghi B là người chính của buổi, giữ A và B theo lần thực hiện, không nhân số buổi hoặc số lần

#### Scenario: INT-13-S3 Thay đổi sau xác minh
- **GIVEN** căn cứ cũ xác định B nhưng tệp hoặc ánh xạ mới đã đổi
- **WHEN** gửi xác nhận cũ hoặc chọn người ngoài buổi
- **THEN** từ chối ghi nhóm, yêu cầu đối chiếu lại đúng phiên bản

#### Scenario: INT-13-S4 Nhiều dòng cùng người
- **GIVEN** hai thủ thuật cùng buổi đều do A là nhân viên duy nhất đã đối chiếu
- **WHEN** xem trước
- **THEN** xác định một nhân viên, không yêu cầu phân biệt nhiều người chỉ vì số dòng

### Requirement: INT-14 Cảnh báo vượt số buổi từng liệu trình

Liệu trình SHALL lấy gợi ý từ gói, chuyên môn duyệt tổng riêng có lịch sử. Khi đã đủ hoặc vượt tổng, trước lượt tiếp theo phải hiển thị đã tính, tổng, số dự kiến, số vượt và chờ OWNER, ADMIN hoặc TEAM_LEAD xác nhận kèm lý do. Auto MUST không tự xác nhận, giữ giường hoặc xếp trước khi có xác nhận hợp lệ. Xác nhận chỉ cho lượt hiện tại, không đổi tổng, không mở lại liệu trình đã đóng và không thay INT-05/06. Ghi nhận vượt thực tế, kể cả lịch sử đối chiếu được, không cắt số vượt.

#### Scenario: INT-14-S1 Đúng ngưỡng
- **GIVEN** đang 9/10 và chỉ định đủ điều kiện
- **WHEN** xếp rồi chốt buổi tính lần thứ 10
- **THEN** thành 10/10, không cảnh báo vượt cho buổi 10 và không tự đóng

#### Scenario: INT-14-S2 Chuẩn bị lượt thứ 11
- **GIVEN** đang 10/10 trong liệu trình còn mở, chế độ Auto
- **WHEN** khách tới và thuật toán xét lần tiếp
- **THEN** cảnh báo dự kiến 11/10 vượt 1, chưa gán hoặc giữ giường, giờ chờ gốc được bảo toàn

#### Scenario: INT-14-S3 Chấp nhận một lượt
- **GIVEN** người có quyền xác nhận đã thấy cảnh báo và ghi lý do cho lượt 11, các điều kiện khác đều đạt
- **WHEN** chốt vệ sinh cuối lượt đủ điều kiện rồi gửi lại
- **THEN** lưu 11/10 đúng một lần, không nâng tổng. Lượt tiếp theo cảnh báo 12/10 và cần xác nhận mới

#### Scenario: INT-14-S4 Bảo lưu
- **GIVEN** đã xác nhận vượt khi 10/10
- **WHEN** phiên gián đoạn bảo lưu rồi xác nhận sạch
- **THEN** vẫn 10/10, không tái sử dụng xác nhận cho lượt mới

#### Scenario: INT-14-S5 Xác nhận không đủ
- **GIVEN** đã xác nhận vượt nhưng lịch sử thay đổi, thiếu lý do hoặc một thủ thuật bị chặn
- **WHEN** xếp tay, Auto hoặc bắt đầu
- **THEN** kiểm lại và nêu đúng lý do. Không dùng xác nhận cũ hoặc bỏ qua điều kiện khác

#### Scenario: INT-14-S6 Nhập cũ có vượt
- **GIVEN** 11 buổi đã tính trên tổng 10 có bằng chứng hợp lệ
- **WHEN** quầy xem trước, xác nhận nhóm rồi nạp lại
- **THEN** cảnh báo và đối chiếu riêng phần vượt, giữ đúng 11/10, không tạo xác nhận điều trị hồi tố, không nhân đôi

#### Scenario: INT-14-S7 Đổi mặc định
- **GIVEN** gói mặc định 10 nhưng chuyên môn xác nhận 8 cho P1
- **WHEN** thay gói mặc định 12 rồi xét P1 đã 8 buổi
- **THEN** giữ tổng 8 cho P1 và báo dự kiến 9/8, chỉ định mới của liệu trình mới gợi ý 12

#### Scenario: INT-14-S8 Quyền xác nhận vượt theo lượt
- **GIVEN** quầy đang cảnh báo dự kiến 11/10
- **WHEN** thử từng tài khoản chỉ có một vai trò và cùng lý do hợp lệ
- **THEN** chỉ OWNER, ADMIN và TEAM_LEAD có course:ack-overrun được xác nhận, không tự gán hoặc thay tổng

### Requirement: INT-15 Kiểm chính sách hiện hành trước việc chưa bắt đầu

Chỉ định đã duyệt SHALL giữ bản gói, thời lượng và tổng đã xác nhận. Kiểm lại ngưỡng hiện hành, hiệu lực, quyền và nguồn lực trước gán và bắt đầu phần mới, giữ dấu vết phiên bản đã kiểm. Thay đổi cấu hình MUST không tự sửa lịch sử, tạo chu kỳ mới, vô hiệu hóa bàn giao an toàn hay dừng việc đang chạy.

#### Scenario: INT-15-S1 Giảm ngưỡng giữa hai lần xét
- **GIVEN** đã có 19 lần trong chu kỳ và gợi ý được lập ở giới hạn 21
- **WHEN** duyệt giới hạn 18 trước lúc ghi, chưa có lần đổi hợp lệ
- **THEN** bỏ gợi ý cũ, báo 19/18 và chặn thủ thuật, không hạ số đếm

#### Scenario: INT-15-S2 Đổi mốc rà soát
- **GIVEN** cùng mã đã đủ 36 lượt, ngưỡng đổi từ 42 xuống 35
- **WHEN** xét lượt mới
- **THEN** yêu cầu rà soát riêng lượt này, giữ mã và lịch sử thực

#### Scenario: INT-15-S3 Đổi thời lượng trong khi đang làm
- **GIVEN** đang thực hiện với bản 15 phút, bản mới 20 phút được duyệt
- **WHEN** lấy lịch và tạo chỉ định mới
- **THEN** giữ việc thật và thời lượng bản cũ, chỉ định mới dùng 20 phút, xếp lại phần còn lại theo điều kiện hiện hành

### Requirement: INT-16 Kết thúc liệu trình theo xác nhận chuyên môn

Chỉ người trực quầy có course:close SHALL được kết thúc liệu trình ACTIVE sau khi kết thúc đợt. MUST kiểm lại phiên bản và việc còn mở dưới khóa, lưu người, thời điểm, trạng thái và số thực. Không tự đóng vì chạm tổng, không cộng buổi, tự tạo đợt mới, chuyển số dư hoặc xóa lịch sử. Xác nhận vượt không cấp quyền đóng.

#### Scenario: INT-16-S1 Chuyên môn kết thúc khi vượt
- **GIVEN** một liệu trình ACTIVE đã 11/10, không còn lượt hoặc công việc mở
- **WHEN** người trực quầy xác nhận kết thúc đúng phiên bản
- **THEN** chuyển COMPLETED, giữ 11/10 trong lịch sử và báo cáo, không tự mở đợt khác

#### Scenario: INT-16-S2 Xác nhận vượt không tự kết thúc
- **GIVEN** điều phối viên ghi nhận lượt vượt khi liệu trình vẫn còn việc mở
- **WHEN** yêu cầu kết thúc đợt
- **THEN** từ chối và giữ nguyên số buổi và xác nhận đúng lượt

#### Scenario: INT-16-S3 Đang chờ dọn hoặc tính buổi
- **GIVEN** còn lượt hoạt động, phiên đang làm, dừng máy, chờ vệ sinh hoặc kết quả cần tính chưa chốt
- **WHEN** chuyên môn yêu cầu kết thúc
- **THEN** từ chối, nêu việc cần xử lý, giữ tài nguyên và tiến độ

#### Scenario: INT-16-S4 Đóng và tiếp nhận đồng thời
- **GIVEN** đợt đang mở, hai lệnh đóng và tiếp nhận cùng dựa trên bản hiện tại
- **WHEN** lệnh thứ nhất đã ghi và lệnh còn lại được kiểm dưới khóa
- **THEN** không gắn lượt mới vào đợt đã đóng, không đóng đợt vừa có lượt mới, yêu cầu đọc lại khi xung đột

#### Scenario: INT-16-S5 Gửi lại và điều trị đợt khác
- **GIVEN** đợt vừa được đóng
- **WHEN** gửi lại cùng lệnh rồi tiếp nhận hợp lệ cho đợt khác
- **THEN** chỉ một kết quả đóng, đợt mới có số riêng và vẫn xét lịch sử thủ thuật, mã bệnh, người từng phục vụ xuyên các đợt
