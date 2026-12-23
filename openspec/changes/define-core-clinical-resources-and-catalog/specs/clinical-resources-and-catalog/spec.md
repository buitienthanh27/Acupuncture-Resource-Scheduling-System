# Nguồn lực, thủ thuật, mã bệnh và cấu hình động

## ADDED Requirements

### Requirement: CAT-08 Cấu hình ca và snapshot vận hành theo ngày

Catalog SHALL lưu lịch, múi giờ, phiên bản và cutoffBeforeEndMinutes mặc định 20. Ca mở giữ khóa theo ngày và snapshot giờ ca, cutoff, gia hạn. Chỉ sửa lịch ca chưa mở theo quyền và audit. Không tự mở ca hay đổi duty. Theo 63A, resources-catalog MUST giữ dataset_id ổn định trong clinic_operational_state kể cả nâng cấp, cài lại hoặc phục hồi, cho đối chiếu qua cổng chỉ đọc. Giữ 26 bảng.

#### Scenario: CAT-08-S1 Lịch hiện tại có hai cutoff
- **GIVEN** lịch sáng07:30–11:30, chiều13:30–17:00 và cutoff trước20 phút
- **WHEN** xem giờ nhận theo từng ca
- **THEN** thấy11:10 và16:40, chưa tự mở ca

#### Scenario: CAT-08-S2 Sửa lịch không thay ngầm ca đang chạy
- **GIVEN** ca sáng đã mở với snapshot kết thúc11:30
- **WHEN** Admin đổi cấu hình lịch cho ca chưa mở
- **THEN** ca sáng giữ snapshot cũ, thay đổi có phiên bản/audit và không bỏ quy trình gia hạn

#### Scenario: CAT-08-S3 Sang ngày không tự đi làm
- **GIVEN** nhân viên A OFF_DUTY và ca ngày mới chưa mở
- **WHEN** đồng hồ tới giờ bắt đầu theo calendar
- **THEN** A vẫn OFF_DUTY và ca chưa nhận khách tới khi có thao tác được phép

#### Scenario: CAT-08-S4 Định danh ổn định
- **GIVEN** bộ dữ liệu D1 đã khởi tạo từ 010
- **WHEN** Admin đổi lịch rồi khởi động lại
- **THEN** cổng đọc vẫn trả D1, không có quyền thay định danh bằng lệnh sửa lịch

#### Scenario: CAT-08-S5 Gắn nhầm dữ liệu
- **GIVEN** máy được gắn với D1 và cụm đang đọc chứa D2
- **WHEN** ứng dụng kiểm trước khi vận hành
- **THEN** không sửa D2 để khớp, không nhận ghi nghiệp vụ và không tạo Owner

### Requirement: CAT-01 Giường và bàn khám động bảo toàn lịch sử

Hệ thống SHALL quản lý số lượng giường/bàn khám bất kỳ, tách admin và operational status. Retire MUST giữ lịch sử; giường đang có người chuyển DRAINING, không nhận mới và không hủy actual work.

#### Scenario: CAT-01-S1 Thêm giường thứ mười
- **GIVEN** 9 giường và EXAM-01 đang vận hành
- **WHEN** Admin tạo G10 ACTIVE/READY
- **THEN** G10 xuất hiện sẵn sàng cho lượt phù hợp mà không sửa code

#### Scenario: CAT-01-S2 Retire giường đang phục vụ
- **GIVEN** G05 đang điều trị và đã có 40 phiên lịch sử
- **WHEN** Admin yêu cầu ngừng dùng G05
- **THEN** G05 DRAINING, giữ ca và lịch sử, không nhận khách mới

### Requirement: CAT-02 Máy gắn trạm và portable không gán trùng

Hệ thống SHALL hỗ trợ FIXED_TO_STATION/PORTABLE_POOL, ghi lịch sử assignment/swap. Cùng thời điểm MUST không có một máy gắn hai giường hoặc hai máy gắn mặc định cùng một giường; update cạnh tranh phải được DB kiểm soát. Cung cấp trạng thái máy và vị trí để kiểm cả lịch người chuyển theo DSP-04.

#### Scenario: CAT-02-S1 Thay máy giữ lịch sử
- **GIVEN** M03 tại G03 hỏng và M10 rảnh
- **WHEN** thay M03 bằng M10 hợp lệ
- **THEN** lịch sử M03 đóng đúng thời điểm, M10 mở assignment mới và actual segment cũ vẫn truy vết được

#### Scenario: CAT-02-S2 Hai máy cạnh tranh cùng một trạm
- **GIVEN** hai yêu cầu đồng thời gắn M10 và M11 lên G10 trong khoảng chồng nhau
- **WHEN** cả hai chốt assignment
- **THEN** chỉ một assignment được chấp nhận, yêu cầu còn lại nhận conflict và không mất lịch sử

#### Scenario: CAT-02-S3 Máy sẵn sàng nhưng người chuyển bận
- **GIVEN** máy lưu động cần chuyển giường và người dự kiến chuyển đang dọn
- **WHEN** đọc lịch rảnh để thử xếp
- **THEN** giữ cả khoảng người đang bận và thông tin vị trí máy, không kết luận đã chuyển chỉ vì máy trống

### Requirement: CAT-03 Nhân sự và chứng chỉ theo thủ thuật

Nhân viên độc lập tài khoản, có năng lực khám và điều trị riêng. OWNER/ADMIN SHALL duyệt từng khoảng kỹ năng không chồng theo người và thủ thuật, tách trực tiếp, thiết lập, giám sát, kết thúc. Giao mới MUST đủ kỹ năng trong thời gian thực hiện, ACTIVE, ON_DUTY, không chờ nghỉ và trống lịch. Chỉ OWNER/ADMIN duyệt trần giám sát từng người, có phiên bản, người và giờ duyệt. Chưa có trần không giao giám sát.

Khi tạo, lý do tùy chọn. Hệ thống MUST tự ghi người tạo và giờ tạo cùng giao dịch.

#### Scenario: CAT-03-S1 Người rảnh nhưng thiếu kỹ năng
- **GIVEN** K1 đi làm, trống lịch, chỉ có chứng chỉ Cứu và Xoa bóp
- **WHEN** tìm người nhận bước đặt kim Điện châm
- **THEN** K1 bị loại trước khi xếp ưu tiên nhân viên cũ

#### Scenario: CAT-03-S2 Duyệt giới hạn riêng cho từng người
- **GIVEN** A được duyệt 1 giường, B chưa có trần
- **WHEN** OWNER/ADMIN duyệt 3 cho B
- **THEN** lưu người duyệt, thời điểm và phiên bản cho B, trần của A vẫn là 1

#### Scenario: CAT-03-S3 Hạ trần khi đang chạy
- **GIVEN** B đang giám sát 2 giường theo trần 3
- **WHEN** phụ trách chuyên môn giảm trần còn 1
- **THEN** giữ việc thực tế, báo vượt tải cần xử lý, chặn giao thêm và đánh giá lại kế hoạch chưa chạy

#### Scenario: CAT-03-S4 Gia hạn có khoảng trống
- **GIVEN** A có quyền thực hiện từ tháng 1 đến hết tháng 6, được gia hạn từ 01/08
- **WHEN** xét lần lượt việc tháng 6, tháng 7 và tháng 8
- **THEN** tra được cả hai kỳ, tháng 7 không hợp lệ, không ghi đè lịch sử

#### Scenario: CAT-03-S5 Hai người duyệt đồng thời
- **GIVEN** hai đề nghị cho cùng người và thủ thuật có khoảng giao nhau
- **WHEN** cùng ghi nhận hiệu lực
- **THEN** chỉ một đề nghị chồng được ghi, khoảng mới bắt đầu đúng lúc kết thúc kỳ cũ được phép

#### Scenario: CAT-03-S6 Chỉ có quyền giám sát
- **GIVEN** K1 được duyệt giám sát Điện châm, còn tải và trống lịch
- **WHEN** xét bốn loại công việc cho K1
- **THEN** chỉ có thể giao giám sát, không suy ra quyền trực tiếp, thiết lập hoặc kết thúc

#### Scenario: CAT-03-S7 Giữa bước bị hết hiệu lực
- **GIVEN** quyền kết thúc của K hết lúc 10:01, chưa có gia hạn
- **WHEN** xét giao bước từ 10:00 tới 10:02
- **THEN** không giao bước đó cho K, giữ trách nhiệm đang chạy đến bàn giao hoặc hoàn tất an toàn

#### Scenario: CAT-03-S8 Tạo nhân viên khi bỏ trống lý do
- **GIVEN** Chủ phòng khám hoặc Quản trị viên có hồ sơ mới hợp lệ
- **WHEN** lưu với lý do thiếu, trống hoặc toàn khoảng trắng rồi gửi lại cùng lệnh
- **THEN** chỉ một hồ sơ Nghỉ và một nhật ký có người tạo, thời điểm máy chủ cùng nội dung tự ghi “Tạo hồ sơ nhân viên”

#### Scenario: CAT-03-S9 Giữ lý do được nhập khi tạo
- **GIVEN** Quản trị viên tạo nhân viên và nhập lý do hợp lệ
- **WHEN** lưu hồ sơ
- **THEN** nhật ký lưu lý do đã nhập cùng người và thời điểm tạo

### Requirement: CAT-04 CRUD thủ thuật và gói với phiên bản

Hệ thống SHALL cho tạo/xem/sửa draft, approve phiên bản và retire thủ thuật/gói; bản đã dùng bất biến. Máy chạy MUST có SETUP_DIRECT/MACHINE_RUN/CLOSEOUT với closeout dương. CRUD/rename/version không được reset usage21 hoặc mất lịch sử; 3 thủ thuật/7 gói seed không là giới hạn code. Mặc định FIXED, thời lượng khởi tạo được hiệu chỉnh bằng phiên bản mới sau đối chiếu thực tế. Gói giữ từng bản. Ngừng thủ thuật phải chặn phần chưa bắt đầu theo INT-11.

#### Scenario: CAT-04-S1 Thay thời lượng không đổi ca cũ
- **GIVEN** Xoa bóp v1 20 phút đã dùng buổi sáng
- **WHEN** Owner/Admin approve v2 25 phút
- **THEN** ca mới dùng v2, ca sáng giữ v1 và cùng procedure identity để đếm usage

#### Scenario: CAT-04-S2 Retire không xóa báo cáo
- **GIVEN** thủ thuật E đã có executions trong lịch sử
- **WHEN** Admin retire E
- **THEN** E không nhận order mới nhưng Excel/KPI/usage history vẫn tra được

#### Scenario: CAT-04-S3 Định mức ban đầu
- **GIVEN** danh mục được khởi tạo lần đầu
- **WHEN** đọc ba phiên bản thủ thuật
- **THEN** Điện châm 5 + 20 + 2 phút gồm CLOSEOUT, Cứu 15, Xoa bóp 20, chưa cộng đệm chuyển hay vệ sinh

#### Scenario: CAT-04-S4 Nháp song song
- **GIVEN** gói G v1 đã dùng, v2 đang soạn có thêm một thủ thuật
- **WHEN** xem danh mục hiện hành rồi công bố v2
- **THEN** trước duyệt chỉ v1 dùng được, sau duyệt chỉ v2 là hiện hành, các lượt cũ vẫn có đúng thành phần v1

#### Scenario: CAT-04-S5 Hai yêu cầu công bố
- **GIVEN** v1 hiện hành và có hai yêu cầu thay thế dựa trên cùng phiên bản cũ
- **WHEN** cả hai cùng công bố
- **THEN** chỉ một yêu cầu thành công, nếu bước công bố lỗi thì rollback giữ bản tốt trước đó

#### Scenario: CAT-04-S6 Ngừng dùng khi còn người chờ
- **GIVEN** thủ thuật E trong chỉ định đã duyệt nhưng chưa bắt đầu
- **WHEN** người có quyền ngừng E
- **THEN** E bị giữ để kiểm tra chuyên môn, không tự đổi hoặc xóa, dữ liệu các lượt đã làm không đổi

### Requirement: CAT-05 Policy có phiên bản và approval

SchedulingPolicy SHALL có buffers, mặc định FIXED, Scenario B, horizon/budget và ngưỡng theo bản được duyệt, khởi tạo 21/7/42. Chỉ một policy active. Đệm chuyển và dọn MUST tuân thủ định mức đã duyệt, khởi tạo 1 và 2 phút, không cho bỏ vệ sinh. Chuyên môn approve bởi OWNER/ADMIN; operational mode/intake thuộc clinic_operational_state và config version riêng.

#### Scenario: CAT-05-S1 Từ chối bật Scenario B vượt quyền
- **GIVEN** người dùng chỉ TEAM_LEAD
- **WHEN** yêu cầu bật Scenario B hoặc approve định mức
- **THEN** bị từ chối 403, cấu hình không đổi và có audit vi phạm

#### Scenario: CAT-05-S2 Từ chối vệ sinh dưới tối thiểu
- **GIVEN** cleanup policy hiện tại 2 phút
- **WHEN** gửi bản cấu hình cleanup 0 phút
- **THEN** validation từ chối và active policy vẫn giữ nguyên

### Requirement: CAT-06 Công tắc Đi làm Nghỉ phục vụ xếp lịch

Admin/Owner/Team Lead SHALL đổi từng nhân viên Đi làm ON_DUTY, Nghỉ OFF_DUTY hoặc Tạm nghỉ ON_BREAK. Yêu cầu nghỉ MUST chặn nhận mới ngay, giữ trách nhiệm đang mở tới hoàn tất/handoff hợp lệ rồi mới xác nhận nghỉ; ghi effectiveAt/actor/reason/version và đồng bộ Dashboard. Khi nghỉ đột xuất, báo OC-04 xét lại việc chưa bắt đầu theo DSP-15. Không tự nhả việc đang thực hiện.

> Bản một máy. OC-07 tách nhận khám, nhận điều trị khỏi trạng thái đi làm theo POS-07.

#### Scenario: CAT-06-S1 Nhân viên nghỉ không được gợi ý
- **GIVEN** A là người cũ của P1 nhưng OFF_DUTY, B đủ kỹ năng đang đi làm và rảnh
- **WHEN** tìm người nhận P1
- **THEN** A bị loại và B được xét mà không giữ P1 chờ A

#### Scenario: CAT-06-S2 Bật đi làm kích hoạt xét queue
- **GIVEN** A OFF_DUTY, đủ kỹ năng, lịch trống và có khách đang chờ
- **WHEN** Leader bật Đi làm cho A
- **THEN** A ON_DUTY được đưa vào tập xét lịch mới và màn hình khác cập nhật revision

#### Scenario: CAT-06-S3 Nghỉ lúc còn giám sát
- **GIVEN** A đang monitor G01 và chưa có người nhận bàn giao
- **WHEN** Leader yêu cầu A Nghỉ
- **THEN** A hiện Đang bàn giao, không nhận mới, G01 giữ trách nhiệm hiện tại và không tự nhả máy

#### Scenario: CAT-06-S4 Bàn giao xong mới xác nhận nghỉ
- **GIVEN** A chờ nghỉ và B đang đi làm, đủ kỹ năng, còn monitor capacity
- **WHEN** Leader bàn giao đầy đủ việc/monitor từ A cho B
- **THEN** A OFF_DUTY, B có trách nhiệm mới hợp lệ và audit giữ lịch sử trước/sau

#### Scenario: CAT-06-S5 Restart không tự đổi attendance
- **GIVEN** A ON_BREAK đã được ghi nhận và intake OPEN
- **WHEN** API khởi động lại bình thường trong ca đang còn hiệu lực
- **THEN** A vẫn ON_BREAK, ca giữ trạng thái và người đủ điều kiện vẫn được xét. Hết ca phải kiểm cửa sổ mới, sau sự cố áp dụng 66B

#### Scenario: CAT-06-S6 Nghỉ khi đã gán và còn việc thật
- **GIVEN** Lan có một lượt Auto chưa dùng giường và một nhiệm vụ giám sát đang chạy
- **WHEN** Leader ghi nhận Lan nghỉ đột xuất
- **THEN** chặn giao mới, yêu cầu xử lý trách nhiệm thật, báo xét lại phần chưa làm mà không chuyển ngầm việc giám sát

#### Scenario: CAT-06-S7 Nghỉ cần lý do kể cả khi không còn việc
- **GIVEN** nhân viên đang Đi làm và người trực có quyền đổi trạng thái
- **WHEN** yêu cầu Nghỉ với lý do thiếu, trống hoặc toàn khoảng trắng
- **THEN** quầy chặn gửi, API từ chối với 422, nhân viên vẫn Đi làm và không phát sinh yêu cầu bàn giao

### Requirement: CAT-07 CRUD danh mục mã bệnh có kiểm soát

Hệ thống SHALL tạo/xem/sửa draft, clinical approve và retire diagnosis codes, giữ identity/version/history đã dùng. Chỉ mã ACTIVE được dùng khi xác nhận chẩn đoán mới. Hệ thống MUST không tự sinh/đảo mã theo counter để né bảo hiểm. Lưu từng phiên bản theo mã logic ổn định. Một bản nháp mới không thay bản đã duyệt trước lúc công bố. INT-10 được đối chiếu bản cũ có chứng cứ, không tái kích hoạt.

#### Scenario: CAT-07-S1 Approve mã bệnh và bảo toàn dữ liệu cũ
- **GIVEN** mã DX-TEST là dữ liệu giả DRAFT
- **WHEN** Owner/Admin approve rồi retire sau khi đã có visit snapshot
- **THEN** snapshot lịch sử giữ nguyên, mã retired không được chọn mới và không có physical delete

#### Scenario: CAT-07-S2 Điều phối viên không công bố mã bệnh
- **GIVEN** tài khoản chỉ có TEAM_LEAD
- **WHEN** gửi yêu cầu duyệt mã bệnh
- **THEN** bị từ chối 403, phiên bản đang dùng giữ nguyên

#### Scenario: CAT-07-S3 Sửa tên mã bệnh
- **GIVEN** DX1 v1 đã xác nhận trên 42 lượt và có v2 đổi tên
- **WHEN** OWNER/ADMIN duyệt v2 rồi kiểm lượt kế tiếp
- **THEN** lượt cũ giữ đúng tên và bản v1, chọn mới dùng v2, vẫn cần rà soát trước lượt 43

#### Scenario: CAT-07-S4 Đối chiếu mã đã ngừng
- **GIVEN** mã D ngừng sau ngày ghi nhận và có căn cứ gốc
- **WHEN** chuyên môn đối chiếu lịch sử rồi mở danh mục để chọn mới
- **THEN** trả đúng bản lịch sử theo quyền, D vẫn không thể chọn cho chỉ định mới

### Requirement: CAT-09 Điều chỉnh quy mô, quy trình và thông số tại quầy

Người có quyền SHALL tạo và chỉnh thủ thuật, các bước có thời lượng, kỹ năng, thiết bị, thứ tự, gói, số buổi mặc định, tài nguyên và chính sách có phiên bản ngay tại quầy. Có thể thêm, tạm ngừng hoặc ngừng dùng mà không sửa mã, SQL hay cài lại. MUST kiểm dữ liệu, phân quyền, xem ảnh hưởng, ghi người, thời điểm và thay đổi. Thay đổi chuyên môn cần OWNER/ADMIN duyệt. Owner/Admin được đổi ưu tiên trong ca, có audit và kiểm riêng quyền duyệt chuyên môn. Mẫu chỉ là khởi tạo.

#### Scenario: CAT-09-S1 Thêm thủ thuật ngoài bộ mẫu
- **GIVEN** người có quyền khai báo thủ thuật mới, thời lượng, loại máy, các bước và kỹ năng cần thiết
- **WHEN** chuyên môn duyệt quy trình hợp lệ và gói chứa nó
- **THEN** dùng ngay cho chỉ định mới với đúng phiên bản, không cần bản phát hành mới

#### Scenario: CAT-09-S2 Thiếu bước bắt buộc
- **GIVEN** quy trình có máy chạy nhưng thiếu bước kết thúc hoặc thời lượng không dương
- **WHEN** công bố
- **THEN** chỉ ra lỗi, giữ nguyên bản đang dùng, không tự gán thời lượng mẫu

#### Scenario: CAT-09-S3 Thay giới hạn cả hai chiều
- **GIVEN** bản đầu là 21 lần, 7 ngày và 42 lượt
- **WHEN** OWNER/ADMIN duyệt các bộ kiểm thử 25/5/50 rồi 18/9/35
- **THEN** lưu ba phiên bản riêng và thời điểm áp dụng, chỉ một bản đang hoạt động, không sửa lịch sử

#### Scenario: CAT-09-S4 Cấu hình gói mới
- **GIVEN** liệu trình cũ được duyệt 12 buổi từ gói mặc định 10
- **WHEN** đổi mặc định thành 14 và thời lượng cho chỉ định mới
- **THEN** liệu trình cũ vẫn 12 và chỉ định cũ giữ phiên bản, mặc định mới là 14

#### Scenario: CAT-09-S5 Giảm nguồn lực
- **GIVEN** giường đang dùng và một nhân viên có việc đang chạy
- **WHEN** quản lý ngừng giường và nhân viên yêu cầu nghỉ
- **THEN** loại khỏi việc mới ngay, giữ trách nhiệm thật, báo phần cần bàn giao, tính lại phần chưa bắt đầu

#### Scenario: CAT-09-S6 Quản lý tùy chọn
- **GIVEN** Owner hoặc Admin chọn cân bằng tải thay ưu tiên người cũ
- **WHEN** lưu cấu hình điều phối hợp lệ
- **THEN** tăng phiên bản vận hành và tính lại, không đổi ngưỡng chuyên môn hoặc tự mở ca

#### Scenario: CAT-09-S7 Quyền đổi tiêu chí phụ
- **GIVEN** người có dispatch:preferences đang vận hành trong ca
- **WHEN** đổi từ CONTINUITY sang BALANCE_LOAD rồi gửi lại cùng lệnh
- **THEN** chỉ một cập nhật và một audit có người, giờ và hai giá trị. Không đổi Auto/Gợi ý, ca hoặc chỉ định

#### Scenario: CAT-09-S8 Áp dụng tại quầy
- **GIVEN** Owner hoặc Admin đã xem ảnh hưởng và ghi căn cứ của thay đổi
- **WHEN** lưu và áp dụng thủ thuật, gói, mã bệnh hoặc chính sách
- **THEN** tạo hoặc cập nhật bản nháp rồi công bố trong một giao dịch, giữ định danh và lịch sử. Nếu bản gốc đã đổi thì không ghi một phần. Điều phối viên chỉ xem bản đang áp dụng.
