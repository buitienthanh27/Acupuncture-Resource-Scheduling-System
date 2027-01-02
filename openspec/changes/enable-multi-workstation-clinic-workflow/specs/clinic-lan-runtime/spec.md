## ADDED Requirements

### Requirement: LAN-01 Một nguồn dữ liệu trong phòng khám
Hệ thống SHALL phục vụ trình duyệt trên máy tính và điện thoại được phép qua HTTPS từ máy chủ ngoài phòng khám. Chỉ dịch vụ trên máy chủ được chạy vòng điều phối, nhắc việc, truy cập PostgreSQL riêng và quản lý sao lưu. Giữ mã LAN để truy vết. Mất Internet phải dừng ghi ở máy bị ngắt.

#### Scenario: LAN-01-S1 Hai mạng cùng thấy một lượt
- **GIVEN** quầy A và bác sĩ B dùng hai mạng khác nhau, đã xác minh thiết bị và đăng nhập đúng cơ sở
- **WHEN** quầy chuyển lượt L01 vào danh sách chờ khám
- **THEN** bàn khám được phân quyền thấy đúng L01 sau đồng bộ và quầy vẫn tra được cùng lượt

#### Scenario: LAN-01-S2 Đóng máy trạm
- **GIVEN** máy A và B đang mở cùng một ca có việc sắp đến hạn
- **WHEN** người trực đóng trình duyệt ở A
- **THEN** B tiếp tục làm việc, cảnh báo đến hạn vẫn xuất hiện và một lượt chỉ có một kết quả phân công

#### Scenario: LAN-01-S3 Trình duyệt trên điện thoại
- **GIVEN** điện thoại được duyệt có Internet ở ngoài phòng khám, không cài Electron hoặc ứng dụng riêng
- **WHEN** nhân viên mở website, đăng nhập và xác nhận phần được giao rồi đóng tab
- **THEN** máy chủ giữ một kết quả, quầy thấy đúng việc và thiết bị không cần kết nối trực tiếp PostgreSQL

### Requirement: LAN-02 Nhận diện máy chủ và máy trạm
Máy trạm MUST xác minh đúng máy chủ, cơ sở và phiên bản tương thích trước khi đăng nhập. Máy chủ SHALL chỉ chấp nhận máy đã đăng ký còn hiệu lực qua HTTPS. Việc ghép, thay hoặc thu hồi máy phải có thẩm quyền và lưu vết, độc lập với quyền tài khoản cá nhân.

#### Scenario: LAN-02-S1 Cấp máy mới
- **GIVEN** chủ phòng khám đã kiểm tra máy B và mã nhận diện của đúng cơ sở
- **WHEN** chủ phòng khám duyệt đăng ký B qua kênh quản trị riêng đã xác thực
- **THEN** B tới màn hình đăng nhập cá nhân và nhật ký có người duyệt, thời điểm và định danh máy

#### Scenario: LAN-02-S2 Máy sai đích hoặc chưa được phép
- **GIVEN** máy trạm chưa đăng ký, sai định danh cơ sở, sai chứng thư hoặc sai phiên bản
- **WHEN** người dùng mở ClinicFlow
- **THEN** ứng dụng báo nguyên nhân và cách liên hệ hỗ trợ, không gửi mật khẩu tới đích chưa xác minh và không trả hồ sơ

#### Scenario: LAN-02-S3 Thu hồi máy đang dùng
- **GIVEN** máy B đang có người đăng nhập và đang xem lượt L01
- **WHEN** chủ phòng khám thu hồi B
- **THEN** máy chủ đóng luồng cập nhật của B, từ chối lệnh tiếp theo và B ẩn dữ liệu khi nhận thu hồi hoặc phát hiện mất kết nối
- **AND** máy A vẫn tiếp tục đúng lượt, đăng nhập lại ở B cần được cấp máy lại

### Requirement: LAN-03 Từng phiên gắn với một người và một máy
Máy chủ SHALL dùng một trang đăng nhập, JWT Access Token và Refresh Token luân phiên trong hai cookie HttpOnly. Kiểm phiên, máy, quyền và phạm vi dữ liệu trên mọi đường đọc, ghi, xuất và SSE. Tác vụ nền không gia hạn phiên. Đổi người phải loại dữ liệu cũ. Giữ khởi tạo, khôi phục Owner và công cụ phục hồi trên kênh quản trị tách biệt theo SEC-06 và OPS-05.

#### Scenario: LAN-03-S1 Thiết bị dùng chung
- **GIVEN** bác sĩ đã mở một hồ sơ trên B rồi đăng xuất
- **WHEN** kỹ thuật viên đăng nhập trên B
- **THEN** chỉ việc được giao cho kỹ thuật viên xuất hiện, quay lại trang cũ không mở được hồ sơ của bác sĩ

#### Scenario: LAN-03-S2 Đổi quyền khi đang xem
- **GIVEN** một tài khoản có phiên trên hai máy, phiên không làm việc có hạn 30 phút và hạn tuyệt đối là 10 giờ
- **WHEN** quản trị viên gỡ quyền công việc của tài khoản
- **THEN** các phiên cũ bị thu hồi trên cả hai máy, luồng cũ ngừng và lệnh đang soạn không thể ghi bằng quyền cũ

#### Scenario: LAN-03-S3 Phân biệt quản trị máy và quản trị ứng dụng
- **GIVEN** Chủ phòng khám hoặc Quản trị đăng nhập trên trạm hợp lệ với phiên quản lý gắn thiết bị, kỳ phục hồi và phiên bản quyền
- **WHEN** người dùng mở Hệ thống, Danh mục, Nguồn lực hoặc Báo cáo
- **THEN** máy chủ chỉ phục vụ thao tác trong phạm vi quyền quản lý hiện có
- **AND** máy chủ từ chối quyền chuyên môn, khởi tạo lại Owner, duyệt thiết bị và mở khóa phục hồi trong phiên này. Giữ bí mật vận hành trên kênh riêng

#### Scenario: LAN-03-S4 Máy dùng chung mất phản hồi khi xác nhận và đăng xuất
- **GIVEN** T1 vừa xác nhận bước kèm đăng xuất và máy chưa nhận kết quả
- **WHEN** T2 đến dùng máy và T1 cần đối chiếu sau đó
- **THEN** dữ liệu T1 được che ngay, T2 không được phát lại hoặc xem lệnh, T1 phải xác thực và đối chiếu kết quả cũ trước khi gửi lại đúng khóa

- **AND** người thao tác đối chiếu mã ngắn trước khi xác nhận và sau khi xác thực lại. Không hiện mã hoặc hồ sơ cho người kế tiếp, không dùng mã ngắn để gửi lại

#### Scenario: LAN-03-S5 Dữ liệu trên trình duyệt
- **GIVEN** phiên cũ ở một tab khác đã bị thu hồi
- **WHEN** người sau dùng nút quay lại, mở liên kết xuất cũ hoặc kết nối lại luồng cập nhật
- **THEN** che thông tin, từ chối đọc, tải và ghi bằng phiên cũ, không lưu hồ sơ trong bộ nhớ bền của ứng dụng web

#### Scenario: LAN-03-S6 Lệnh ngoài nguồn
- **GIVEN** trình duyệt có phiên đang hoạt động
- **WHEN** một nguồn khác gửi lệnh thay đổi dữ liệu hoặc một lệnh thiếu bằng chứng chống giả mạo
- **THEN** máy chủ từ chối trước ghi, không tiết lộ hồ sơ hoặc phát sự kiện thành công

#### Scenario: LAN-03-S7 Một địa chỉ dùng chung
- **GIVEN** hai trình duyệt độc lập truy cập localhost:5173
- **WHEN** hai người có vị trí khác nhau đăng nhập từ cùng biểu mẫu
- **THEN** từng người thấy đúng phạm vi, không chuyển cổng, không điều hướng vào JSON và không thay phiên của trình duyệt kia

#### Scenario: LAN-03-S8 Đổi token và phát hiện dùng lại
- **GIVEN** JWT đã hết hạn nhưng phiên còn hạn và Refresh Token hợp lệ
- **WHEN** trình duyệt gửi lệnh làm mới đúng nguồn và CSRF
- **THEN** máy chủ cấp cặp mới một lần, giữ mốc hoạt động và hạn tuyệt đối
- **AND** dùng lại Refresh Token đã đổi làm mất hiệu lực cả phiên liên quan, kể cả cặp mới, không ảnh hưởng phiên khác

#### Scenario: LAN-03-S9 Thu hồi và từ chối token sai
- **GIVEN** người dùng đã đăng xuất, bị khóa hoặc đổi quyền
- **WHEN** trình duyệt dùng lại JWT còn hạn hoặc yêu cầu làm mới
- **THEN** không đọc, ghi, mở lại luồng hay cấp cặp mới
- **AND** JWT sai chữ ký, thuật toán, bên phát hành hoặc đối tượng nhận đều bị từ chối

### Requirement: LAN-04 Nhất quán giữa các máy
Mỗi lệnh ghi MUST kiểm lại quyền, phiên bản, điều kiện và danh tính lệnh trong giao dịch. Chỉ thông báo sau commit trong phạm vi được phép. Không ghi ngoại tuyến. Khi mất phản hồi, trạm SHALL đối chiếu từng bước đã ghi, chưa ghi hoặc chưa rõ trước khi thử lại, không tự gửi lại toàn bộ. Máy chủ MUST kiểm và ghi cả nhóm phân công tức thời trong một giao dịch, không tự thay thành viên, giường hoặc người thực hiện khi dữ liệu cũ.

#### Scenario: LAN-04-S1 Hai máy cùng nhận một người
- **GIVEN** A và B đang thấy cùng một bệnh nhân chưa có lượt mở
- **WHEN** hai người trực đồng thời tiếp nhận bệnh nhân vào cùng ca
- **THEN** chỉ một lượt mở, máy còn lại báo đã có lượt và dẫn người có quyền về đúng lượt đó

#### Scenario: LAN-04-S2 Mất phản hồi sau khi ghi
- **GIVEN** máy chủ đã ghi hoàn thành bước K1 nhưng máy trạm mất phản hồi
- **WHEN** chính người thao tác kết nối lại và thử lại cùng lệnh với cùng nội dung
- **THEN** nhận được kết quả đã ghi đúng một lần, không tăng thêm số buổi, khoản sử dụng hay bản ghi hoàn thành
- **AND** dùng lại cùng mã lệnh cho nội dung khác bị từ chối

#### Scenario: LAN-04-S3 Mất Internet và phục hồi hiển thị
- **GIVEN** B mất liên lạc khi đang nhập và A đã sửa cùng lượt
- **WHEN** B kết nối lại
- **THEN** B bị chặn ghi khi mất kết nối, sau đó xác thực lại và lấy trạng thái mới đúng phạm vi, hiển thị khác biệt với bản nháp còn hợp lệ, không tự gửi lệnh cũ
- **AND** trong thời gian mất liên lạc B không cho ghi hoặc tiếp tục xem dữ liệu cũ

#### Scenario: LAN-04-S4 Hai bác sĩ cùng xử lý yêu cầu chung
- **GIVEN** hai máy cùng mở một yêu cầu đủ quyền tại phiên bản 3
- **WHEN** hai quyết định khác nhau được gửi gần như đồng thời
- **THEN** chỉ một kết quả có hiệu lực, máy còn lại phải đọc lại, chỉ người còn quyền mới thấy thông báo và lần gửi trùng không đổi kết quả

#### Scenario: LAN-04-S5 Thay cấu hình trong khi trạm khác đang mở màn hình
- **GIVEN** máy A vừa tắt một chức năng theo POS-24 hoặc thu hồi quyền người ở B
- **WHEN** B chưa nhận cập nhật và gọi trực tiếp hành động mới
- **THEN** máy chủ từ chối theo trạng thái mới, chỉ cho hoàn tất việc cũ theo POS-24 nếu còn quyền, tải lại đúng phạm vi sau khi nối lại

#### Scenario: LAN-04-S6 Hai quầy cùng phân giường
- **GIVEN** quầy A xem ba lượt được xếp ngay và hai lượt dự kiến, quầy B vừa chiếm một giường thuộc ba lượt đầu
- **WHEN** A duyệt nhóm theo phiên bản cũ
- **THEN** không ghi bất kỳ phân công nào của nhóm A, giữ kết quả của B và yêu cầu xem phương án mới
- **AND** không giữ hai lượt dự kiến và không tự duyệt lại nhóm đã thay đổi

#### Scenario: LAN-04-S7 Thay quyền điều phối khi hai trạm đang mở
- **GIVEN** A đã mất quyền đổi chế độ, B còn quyền riêng và đang bật Gợi ý
- **WHEN** A gửi lệnh chuyển Auto từ phiên cũ rồi B chuyển chế độ hợp lệ
- **THEN** từ chối A, chỉ ghi nhận thay đổi của B một lần và cập nhật các trạm được phép sau khi ghi thành công

#### Scenario: LAN-04-S8 Mất phản hồi sau khi lưu hồ sơ hoặc mở lượt
- **GIVEN** quầy dùng “Tạo và tiếp nhận” và mất kết nối sau khi máy chủ đã lưu người P01
- **WHEN** chính người trực kết nối lại và đối chiếu lệnh theo quyền, phiên và kỳ phục hồi hiện hành
- **THEN** quầy thấy đúng P01 và kết quả mở lượt, nếu đã có L01 thì mở đúng L01, nếu chưa có thì chỉ cho tiếp tục bước nhận khi đủ điều kiện
- **AND** khi chưa rõ kết quả không tự gửi lại, sau khi mất quyền không trả thông tin của P01 hoặc L01

### Requirement: LAN-05 Cài đặt, nâng cấp và khôi phục đồng bộ
Hệ thống SHALL phát hành giao diện web cùng dịch vụ trên máy chủ, bảo toàn dữ liệu cũ khi nâng cấp, chặn phiên không tương thích và duy trì một nguồn ghi. Cron lúc 00:00 Asia/Ho_Chi_Minh mỗi ngày phải giữ hai bản định kỳ đã xác minh mới nhất trên VPS khi đã đủ, ngăn chạy trùng và chạy bù sau gián đoạn. Sau sự cố máy chủ phải áp dụng kiểm soát Auto và đối chiếu phục hồi trên mọi máy.

#### Scenario: LAN-05-S1 Nâng cấp từ máy đơn
- **GIVEN** cơ sở có bản một máy với tài khoản, lịch sử và công việc đã ghi
- **WHEN** chuyển bản sao đã đối chiếu sang máy chủ ngoài được phép và mở website từ trình duyệt B theo bản được duyệt
- **THEN** cơ sở giữ nguyên định danh và lịch sử, B không tạo cụm dữ liệu thứ hai, tài khoản cũ không tự nhận quyền theo vị trí mới

#### Scenario: LAN-05-S2 Máy chủ dừng bất thường
- **GIVEN** Auto đang bật và một giường đang có người điều trị
- **WHEN** dịch vụ máy chủ khởi động lại sau sự cố
- **THEN** các máy nhìn thấy cùng công việc còn mở, Auto chờ người có quyền xác nhận và kiểm lại, đăng nhập đơn thuần không cho gán mới

#### Scenario: LAN-05-S3 Phục hồi và thay máy chủ
- **GIVEN** nguồn cũ đã bị cô lập và dữ liệu được khôi phục trên máy thay thế
- **WHEN** máy trạm có phiên từ trước phục hồi kết nối lại
- **THEN** phiên và lệnh thuộc kỳ cũ bị từ chối, chỉ máy đã được xác minh lại mới đăng nhập được
- **AND** tiếp nhận, gán và bắt đầu bị chặn tới khi đối chiếu tài khoản, tài nguyên và lịch sử hoàn tất
- **AND** chỉ Chủ xem và đối chiếu hàng tài khoản kèm liên kết nhân viên, vị trí, quyền riêng và mẫu. Đổi bất kỳ căn cứ nào làm mất hiệu lực đối chiếu hàng đó

#### Scenario: LAN-05-S4 Cập nhật dở dang
- **GIVEN** một tab còn giao diện cũ và phiên bản máy chủ đã thay đổi không tương thích
- **WHEN** trạm đó yêu cầu ghi
- **THEN** người dùng thấy yêu cầu tải lại sau khi đã đối chiếu nháp, công việc đang làm tại các trạm tương thích được giữ và không có lệnh tự phát lại

#### Scenario: LAN-05-S5 Khôi phục phạm vi mở rộng
- **GIVEN** có một công tắc tắt, một mốc rà loại, một yêu cầu chưa giải quyết và một kỳ cần xuất lại
- **WHEN** phục hồi bộ dữ liệu thử và đối chiếu trước mở ghi
- **THEN** giữ đúng cấu hình, lịch sử, căn cứ giá và trạng thái ở mốc phục hồi, không khởi tạo lại mặc định. Theo 5.14A, khôi phục không mở quyền ảnh thật. Chỉ bài thử cô lập kiểm riêng các xóa sau mốc và quyền đọc ảnh giả

#### Scenario: LAN-05-S6 Cron và hai bản tốt
- **GIVEN** hai thế hệ ngày 01 và 02 đã kiểm, không ai đăng nhập
- **WHEN** cron 00:00 giờ Việt Nam ngày 03 lỗi hoặc hết đĩa
- **THEN** cảnh báo và giữ nguyên 01, 02, sau khi chạy bù thành công mới luân phiên còn 02, 03, không xóa lịch sử, bản lưu độc lập hoặc WAL cần phục hồi

#### Scenario: LAN-05-S7 Chạy bù và kiểm phục hồi
- **GIVEN** VPS mất điện qua nửa đêm ngày nghỉ và có hai tác vụ cùng thử bù
- **WHEN** máy hoạt động lại và tác vụ lấy khóa
- **THEN** chỉ công bố một bản đúng kỳ sau xác minh, giữ được hai bản gần nhất khi đã đủ, thử phục hồi từng bản trên máy tách biệt và ghi rõ kết quả đối chiếu

### Requirement: LAN-06 Bằng chứng sẵn sàng triển khai
Bản phát hành SHALL có định danh cố định, kiểm chứng trên máy tách biệt với dữ liệu giả, UAT đúng người, hồ sơ bảo vệ dữ liệu và quyết định phát hành. Thử nghiệm trên một máy không thay cho kiểm chứng truy cập từ xa.

#### Scenario: LAN-06-S1 Thiếu bằng chứng tại cơ sở
- **GIVEN** đã chạy thử trên một máy nhưng còn thiếu ca truy cập từ xa hoặc phục hồi thuộc tiêu chí phát hành
- **WHEN** chủ dự án xem xét G6
- **THEN** hồ sơ ghi rõ kết quả còn thiếu, rủi ro, người xử lý và quyết định, không tự đánh dấu đạt hoặc triển khai

#### Scenario: LAN-06-S2 Hoàn tác có kiểm soát
- **GIVEN** không thể đồng bộ đúng lượt sau nâng cấp và đã có lệnh ghi mới
- **WHEN** người phụ trách kỹ thuật kích hoạt phương án hoàn tác đã diễn tập
- **THEN** dừng ghi trên mọi trạm, bảo toàn dữ liệu phát sinh và đối chiếu chênh lệch trước khi mở một nguồn ghi tương thích duy nhất

#### Scenario: LAN-06-S3 Đo thăm dò trước nghiệm thu theo 1.6A
- **GIVEN** đã xác định từng luồng thử, tải dự kiến và các điều kiện an toàn
- **WHEN** đo lần đầu, lặp, ca đông và khi sao lưu trên thiết bị và mạng đích
- **THEN** tách độ trễ API, cập nhật SSE, che dữ liệu và thao tác trên trạm, ghi số mẫu và lỗi
- **AND** chỉ đánh giá đạt sau một lượt riêng dùng hồ sơ tải và ngưỡng đã duyệt, không dùng 20 phiên giả lập trên máy phát triển để kết luận
