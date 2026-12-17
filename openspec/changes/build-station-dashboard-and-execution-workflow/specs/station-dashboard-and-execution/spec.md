# Dashboard và thực thi trên máy Windows

## ADDED Requirements

### Requirement: EXE-01 Dashboard đủ chức năng theo quyền

Quầy SHALL có hàng chờ, 3 nhóm giường động, Đi làm/Nghỉ, Auto/Gợi ý, FIXED và FLEXIBLE khi được phép, đủ thao tác theo quyền kiêm nhiệm. MUST kiểm đích và phiên bản trước khi ghi. Hiện tạm vắng, thời gian chờ, số lượt vượt, nhắc Leader, mốc xét lại, kết quả hết thời gian và số chưa tính. Hiện tiến độ, tổng và cảnh báo INT-14 cả trong Auto. Thao tác chuyên môn cần vai trò tương ứng.

#### Scenario: EXE-01-S1 Vận hành không điện thoại
- **GIVEN** Leader có execution:any và người khám có exam permission trên cùng workspace
- **WHEN** tiếp nhận/khám, gán bed, xác nhận các bước và cleanup
- **THEN** ca hoàn tất đúng tiến độ/count, không yêu cầu KTV đăng nhập

#### Scenario: EXE-01-S2 Dashboard cuối ca phân biệt queue và nhận thêm
- **GIVEN** dự báo có1 khách chờ kịp ca và2 khách mới thêm theo profile Cứu không khám đầu
- **WHEN** Leader xem Dashboard
- **THEN** thấy các số riêng cùng profile/asOf/giả định, không gộp thành nhận mới3 khách

#### Scenario: EXE-01-S3 Dự báo cũ hoặc thiếu dữ liệu
- **GIVEN** nguồn lực đã đổi hoặc chỉ định chưa đủ sau kết quả dự báo trước
- **WHEN** xem thẻ cuối ca
- **THEN** thấy stale/chưa đủ dữ liệu và yêu cầu tính lại, không dùng số cũ làm quyền commit

#### Scenario: EXE-01-S4 Bàn phím và đích thao tác khi bảng cập nhật
- **GIVEN** đang dùng bàn phím xác nhận cho P1 trên giường G01 và có cập nhật làm đổi thứ tự thẻ
- **WHEN** người trực nhấn Enter
- **THEN** focus vẫn nhận biết được, không ghi cho người hoặc giường khác, yêu cầu xem lại nếu dữ liệu đích đã thay đổi

#### Scenario: EXE-01-S5 Dự báo trên phần đã rõ
- **GIVEN** 10 người chờ và 3 người còn thiếu chỉ định, đủ hồ sơ giả định
- **WHEN** điều phối xem kết quả mới tính
- **THEN** hiện 10 chờ, tách rõ 7 đã xét và 3 chưa tính cùng số nhận thêm có điều kiện, không dùng số đó để mở nhận

#### Scenario: EXE-01-S6 Hẹn xét lại trong ca
- **GIVEN** Leader đặt mốc xét lại có lý do
- **WHEN** đồng hồ tới mốc và bảng vừa cập nhật
- **THEN** giữ giờ gốc và lượt vượt, hiển thị kết quả theo chế độ hiện tại, không áp lên khách khác

#### Scenario: EXE-01-S7 Kết quả hết thời gian
- **GIVEN** worker trả phương án đã kiểm khi tới hạn
- **WHEN** quầy nhận kết quả Auto đã ghi hoặc Gợi ý chưa duyệt
- **THEN** phân biệt rõ đã gán với chờ duyệt, không cho duyệt lần hai và không ghi tối ưu tuyệt đối

#### Scenario: EXE-01-S8 Tách quyền trên cùng máy
- **GIVEN** Leader xử lý cảnh báo vượt và vừa đổi ưu tiên
- **WHEN** người khám đăng nhập riêng sau khi Leader đăng xuất
- **THEN** chỉ hiện thao tác theo quyền mới, không thừa hưởng xác nhận vượt hoặc quyền đổi ưu tiên, chỉ cho đóng đúng đợt sau khi hết việc

### Requirement: EXE-02 Xác nhận bước và actual holds

Start/complete SHALL kiểm permission/assignment/state/version, actual resource và method eligibility, ghi actual performer riêng actor xác nhận. Hết countdown MUST chỉ cảnh báo, không auto-complete/release; CLOSEOUT là direct phase được xác nhận. Ghi tiếp xúc theo đoạn giường khi nằm sớm hoặc cùng lệnh bắt đầu nếu trùng lúc. Không trả thẳng khi chưa xác minh chưa dùng. Khi đổi giường cho máy lưu động, ghi người chuyển, kiểm và giữ cả người lẫn máy.

#### Scenario: EXE-02-S1 Đến giờ rút kim vẫn giữ tài nguyên
- **GIVEN** G04 máy dự kiến hết 09:20 nhưng 09:22 chưa closeout
- **WHEN** xem board và start ca mới đè tài nguyên đó
- **THEN** có OVERDUE_CLOSEOUT +2 phút, bed/machine giữ actual busy và start mới bị từ chối

#### Scenario: EXE-02-S2 Gửi trùng một bước
- **GIVEN** Leader xác nhận cùng bước hai lần do chưa thấy phản hồi
- **WHEN** hai command tới đồng thời
- **THEN** một state transition/audit execution được chốt, command còn lại nhận current snapshot sau auth và không nhân đôi usage

#### Scenario: EXE-02-S3 Ghi sớm và bắt đầu sau
- **GIVEN** bệnh nhân nằm lúc 09:00 nhưng 09:03 mới bắt đầu
- **WHEN** người trực ghi tiếp xúc rồi xác nhận bắt đầu
- **THEN** giữ 09:00 trên đoạn giường, thời gian điều trị bắt đầu 09:03, không ghi đè khi gửi lại

#### Scenario: EXE-02-S4 Tiếp xúc cùng lúc bắt đầu
- **GIVEN** bệnh nhân nằm và bắt đầu đồng thời
- **WHEN** người trực xác nhận bắt đầu một lần
- **THEN** ghi cả hai mốc trong cùng giao dịch, không bắt buộc xác nhận riêng

#### Scenario: EXE-02-S5 Tranh chấp trả chỗ
- **GIVEN** hai lệnh tiếp xúc và nhả chỗ tham chiếu cùng phiên bản
- **WHEN** xác nhận tiếp xúc đã ghi trước khi lệnh nhả chỗ tới
- **THEN** từ chối lệnh cũ, đọc lại dữ liệu, không trả READY

#### Scenario: EXE-02-S6 Người chuyển vẫn đang bận
- **GIVEN** một người đang di chuyển máy giữa hai giường
- **WHEN** đồng hồ đã qua một phút nhưng chưa có xác nhận thực tế
- **THEN** không tự giải phóng hoặc ghi trị liệu, giữ phần thực tế còn bận và báo người trực

### Requirement: EXE-03 Vệ sinh và đếm buổi đúng kết quả

Giường đã dùng SHALL chuyển CLEANING khi kết thúc, gián đoạn hoặc chuyển do sự cố. Giữ giường và người dọn theo EXE-10. Cả hai lệnh cần cleanup:confirm và đúng đoạn giường. MUST chỉ cộng buổi khi chốt vệ sinh cuối phiên nếu counted_in_course=true và chưa course_counted_at. Giữ kết quả gián đoạn. Rời sau tiếp xúc trước điều trị vẫn phải dọn, không cộng buổi.

#### Scenario: EXE-03-S1 Chưa đủ cleanup
- **GIVEN** G07 CLEANING mới 45 giây với policy2 phút
- **WHEN** gọi confirm cleanup hoặc start ca mới
- **THEN** từ chối BED_AWAITING_CLEANUP, giữ actual hold

#### Scenario: EXE-03-S2 Interrupted bảo lưu xuyên cleanup
- **GIVEN** P1 2/10, phiên thứ3 interrupted với lựa chọn bảo lưu
- **WHEN** đủ2 phút và Leader cleanup, rồi gửi lại cleanup
- **THEN** bed READY, session terminal INTERRUPTED, course vẫn2/10, không cộng thêm

#### Scenario: EXE-03-S3 Interrupted tính buổi đúng một lần
- **GIVEN** P1 2/10 và phiên interrupted chọn tính buổi
- **WHEN** cleanup được chốt hai lần do lệnh được gửi lại
- **THEN** course thành3/10 một lần, session giữ outcome INTERRUPTED_COUNTED

#### Scenario: EXE-03-S4 Dọn lâu hơn dự kiến
- **GIVEN** B vừa phục vụ và dọn từ 08:40, tới 08:43 mới được Leader xác nhận đã xong
- **WHEN** xem lịch B và giường lúc 08:42
- **THEN** cả hai còn bận, khi xác nhận lúc 08:43 không tạo thêm lần thực hiện cho B hoặc Leader

#### Scenario: EXE-03-S5 Chưa làm thủ thuật
- **GIVEN** khách đã nằm rồi rời trước thủ thuật đầu
- **WHEN** xác nhận rời và nhân viên thực sự dọn xong sau đủ đệm
- **THEN** chỉ trả giường khi đủ điều kiện, không tính buổi hoặc tạo lần thực hiện

### Requirement: EXE-04 Ngoại lệ giữa buổi giữ lịch sử

Owner/Admin/Leader có execution:any SHALL xử lý thay máy, bàn giao, sửa chỉ định hợp lệ và gián đoạn tính hoặc bảo lưu. MUST khóa đủ nguồn lực, kiểm kỹ năng, lịch, tải, giới hạn và quyền chuyên môn. Giữ lịch sử, chỉ lập lại phần chưa chạy. Kiểm INT-11 trước khi bắt đầu. Sự cố theo EXE-07, bàn giao và tiếp tục theo EXE-09. Không tự chạy khi thay máy. Auto chỉ thay người trước tiếp xúc theo DSP-15.

#### Scenario: EXE-04-S1 Swap máy hợp lệ
- **GIVEN** M01 hỏng trong khi G01 đang điều trị, M02 rảnh phù hợp
- **WHEN** Leader xác nhận swap
- **THEN** giữ segment/history M01, mở segment M02, cập nhật maintenance và không mất bed occupancy

#### Scenario: EXE-04-S2 Handoff không vượt cap
- **GIVEN** A cần nghỉ, B đủ kỹ năng nhưng monitor cap đã đầy
- **WHEN** yêu cầu bàn giao cho B
- **THEN** từ chối phương án B có lý do, A vẫn pending, không giả trách nhiệm đã bàn giao

#### Scenario: EXE-04-S3 Thêm thủ thuật phải qua eligibility
- **GIVEN** phiên đang chạy, method E đã đạt21 và chưa đủ7 ngày sau alternative
- **WHEN** nối E vào order
- **THEN** từ chối với lý do usage guard, không đổi actual hoặc xóa history

#### Scenario: EXE-04-S4 Dừng ngang bảo lưu
- **GIVEN** P1 đang buổi3/10 mới nằm4 phút xin dừng
- **WHEN** Leader ghi lý do và bảo lưu
- **THEN** phần planned còn lại bị hủy, actual chốt theo thực tế, bed CLEANING, course vẫn2/10 xuyên cleanup

#### Scenario: EXE-04-S5 Ngừng một thủ thuật khi đã phân giường
- **GIVEN** E chưa bắt đầu và đã ngừng dùng, M đang thực hiện
- **WHEN** yêu cầu bắt đầu E theo chỉ định cũ
- **THEN** từ chối E và nêu lý do rà soát, M tiếp tục, giữ giường và lịch sử, không tự thay phương pháp

#### Scenario: EXE-04-S6 Thêm mục vượt giới hạn
- **GIVEN** khách có 20 lần E đã hoàn tất và một lần E đang làm
- **WHEN** đề nghị thêm lần E độc lập
- **THEN** từ chối thêm, giữ phần đang làm, không tăng số đã hoàn tất trước xác nhận

#### Scenario: EXE-04-S7 Auto thay trước tiếp xúc
- **GIVEN** còn ở Auto, Lan nghỉ, chưa dùng giường đã xác minh và kế hoạch thay hợp lệ
- **WHEN** hệ thống ghi phân công mới
- **THEN** quầy thấy Minh thay Lan với lý do, không đổi giờ, giường, chỉ định hoặc tự bắt đầu

#### Scenario: EXE-04-S8 Xác nhận nằm đến trước khi thay
- **GIVEN** đã bắt đầu tìm người thay
- **WHEN** quầy ghi tiếp xúc trước khi phân công mới kịp ghi
- **THEN** hủy đề xuất thay tự động cũ, giữ giường và báo điều phối xử lý

### Requirement: EXE-05 Ghi nhận tại quầy đúng người thực hiện

Bản Windows SHALL chỉ dùng màn hình trung tâm trên một máy. Người có quyền xác nhận công việc cho đúng nhân viên đã thực hiện. MUST lưu actor riêng performer, kiểm lại quyền khi đổi người vận hành và không có /my-tasks, API việc cá nhân, preview KTV, công tắc Mobile hoặc đăng nhập riêng của KTV. Người chỉ chuyển máy không tự thành người thực hiện.

#### Scenario: EXE-05-S1 Xác nhận thay nhân viên
- **GIVEN** KTV A thực hiện CLOSEOUT tại G02, Leader đăng nhập ở quầy
- **WHEN** Leader xác nhận A đã hoàn thành
- **THEN** ghi A là người thực hiện và Leader là người xác nhận, không tạo thêm dòng thực hiện cho Leader

#### Scenario: EXE-05-S2 Không có đường truy cập cá nhân
- **GIVEN** đang chạy bản Windows
- **WHEN** kiểm tra menu, điều hướng /my-tasks và gọi đường dẫn cá nhân hoặc preview cũ
- **THEN** không có nút bật, trang hoặc API trả công việc cá nhân, không mở dữ liệu qua LAN

#### Scenario: EXE-05-S3 Đổi người trực quầy
- **GIVEN** Leader đăng xuất và lễ tân đăng nhập trên cùng máy
- **WHEN** lễ tân mở lại trạng thái cũ hoặc thử xác nhận vệ sinh
- **THEN** xóa dữ liệu phiên trước, từ chối hành động ngoài quyền và giữ giường đang chờ vệ sinh

#### Scenario: EXE-05-S4 Chỉ di chuyển máy
- **GIVEN** Minh chuyển máy nhưng không làm thủ thuật và không giám sát
- **WHEN** quầy xác nhận xong việc chuyển
- **THEN** Minh có lịch công việc và dấu vết chuyển, không có lượt phục vụ hoặc dòng thực hiện chỉ vì chuyển máy

### Requirement: EXE-06 SSE khôi phục từ revision durable

UI SHALL subscribe-buffer-snapshot với recoveryEpoch+revision string; chỉ bỏ event cũ trong cùng epoch. Reconnect/restart MUST lấy snapshot; epoch đổi làm clear cache/pending intent và reauth/refetch, không replay lệnh trước restore. DB heartbeat phát hiện commit chưa emit; stale UI không báo resource rảnh hoặc cho thao tác theo snapshot cũ.

#### Scenario: EXE-06-S1 Restart giữa commit và emit
- **GIVEN** command đã commit revision R nhưng server restart trước publish
- **WHEN** browser reconnect
- **THEN** fetch snapshot chứa R, không đòi EventEmitter replay hoặc mất trạng thái đã commit

#### Scenario: EXE-06-S2 Snapshot tới sau event mới
- **GIVEN** snapshot R đang tải và nhận invalidation R+1
- **WHEN** snapshot R về
- **THEN** áp R rồi refetch/coalesce tới revision mới, không ghi đè state mới bằng snapshot cũ

#### Scenario: EXE-06-S3 Mất heartbeat
- **GIVEN** không nhận hai heartbeat5 giây liên tiếp
- **WHEN** client đánh giá connection state
- **THEN** hiển thị stale và yêu cầu resync trước lệnh phụ thuộc state mới

#### Scenario: EXE-06-S4 Snapshot epoch mới có revision nhỏ hơn
- **GIVEN** UI có E1/revision900 và phục hồi tạo E2/revision700
- **WHEN** kết nối lại với snapshot đã xác thực thuộc E2
- **THEN** bỏ state/intent E1 rồi áp E2, không từ chối snapshot700 vì so với900 của epoch cũ

### Requirement: EXE-07 Sự cố thiếu nguồn lực và chuyển giường có kiểm soát

Khi không có máy thay, giường mất khả năng sử dụng hoặc mất giám sát thực tế, hệ thống SHALL cảnh báo ngay Leader và MEDICAL_LEAD, ghi sự cố và giữ phần thực tế còn chiếm. MUST không tự chuyển, tự kết thúc hoặc giả bàn giao. Chỉ chuyển giường vì sự cố sau xác nhận chuyên môn, kiểm lại nguồn lực và bàn giao thực tế. Giữ cùng lượt, phiên và lần thực hiện.

#### Scenario: EXE-07-S1 Máy hỏng và không có máy thay
- **GIVEN** M01 hỏng khi đang dùng và không có máy phù hợp
- **WHEN** ghi nhận sự cố
- **THEN** báo hai vai trò, đánh dấu máy hỏng, giữ lịch sử và giường đang dùng, không tự tiếp tục bằng máy khác

#### Scenario: EXE-07-S2 Chuyển giường sau xác nhận
- **GIVEN** G01 đang dùng gặp sự cố, G02 sẵn sàng, đủ người và thiết bị, có xác nhận của MEDICAL_LEAD
- **WHEN** Leader xác nhận bàn giao thực tế sang G02
- **THEN** ghi nguyên tử các đoạn cũ và mới cùng lý do, G01 cần vệ sinh và vẫn bị chặn nếu còn hỏng, dọn G01 không cộng buổi

#### Scenario: EXE-07-S3 Người giám sát đột ngột vắng mặt
- **GIVEN** A không còn hiện diện, B không còn tải giám sát
- **WHEN** ghi sự cố và thử bàn giao cho B
- **THEN** báo Leader và phụ trách chuyên môn, ghi mất giám sát kể từ thời điểm thực tế, không hiển thị A vẫn đang có mặt hoặc B đã nhận

#### Scenario: EXE-07-S4 Trạm đích đổi trạng thái
- **GIVEN** G02 được đề xuất nhận nhưng đã bị chiếm hoặc chưa có phê duyệt chuyên môn
- **WHEN** xác nhận chuyển từ G01
- **THEN** từ chối, giữ nguyên phân bổ hiện tại và cảnh báo, không tạo đoạn mới hay trả G01

### Requirement: EXE-08 Thu nhỏ và thoát ứng dụng tại quầy

Khi còn điều trị, nút X SHALL thu nhỏ vào khay và tiếp tục nhắc việc chung. Thu nhỏ không khóa phiên và không gia hạn. Mở lại MUST kiểm phiên, quyền và tải lại trạng thái trước khi hiển thị dữ liệu. Thoát hẳn cần xác nhận riêng.
Sau lần dừng bất thường, quầy SHALL phân biệt Auto đã chọn với Auto đang chờ người có dispatch:mode xác nhận theo DSP-05. Mở lại MUST đồng bộ dữ liệu trước thao tác, không tự xác nhận, không phát lại lệnh chưa rõ kết quả.

#### Scenario: EXE-08-S1 Mở lại khi phiên còn hiệu lực
- **GIVEN** có buổi đang thực hiện, phiên còn hiệu lực khi mở lại
- **WHEN** người trực bấm X rồi mở từ khay
- **THEN** vẫn được nhắc việc, trở lại bảng đã đồng bộ mà không cần đăng nhập lại, không đổi trạng thái buổi hoặc giường

#### Scenario: EXE-08-S2 Hết hạn khi ẩn cửa sổ
- **GIVEN** đã thu nhỏ, chỉ còn nhắc việc và tín hiệu nền
- **WHEN** đủ 30 phút không thao tác hoặc chạm 10 giờ tuyệt đối rồi mở lại
- **THEN** yêu cầu đăng nhập, không lộ màn hình cũ hoặc tiếp tục luồng có quyền, nhắc việc ngoài cửa sổ không có tên hay mã bệnh nhân

#### Scenario: EXE-08-S3 Thoát có xác nhận
- **GIVEN** đang còn việc tại quầy
- **WHEN** chọn Thoát, hủy rồi chọn lại và xác nhận
- **THEN** lần hủy vẫn nhắc việc, lần xác nhận dừng ứng dụng và nhắc việc sau khi xử lý giao dịch đang ghi, không chốt buổi hay nhả giường, dịch vụ dữ liệu và lịch sao lưu độc lập

#### Scenario: EXE-08-S4 Mở lại sau khi mất điện
- **GIVEN** Auto đang bật, một lệnh vừa được ghi nhưng chưa nhận phản hồi thì mất điện
- **WHEN** người trực đăng nhập lại và nhận bản đồng bộ mới
- **THEN** thấy đúng một kết quả đã ghi và Auto đang chờ xác nhận, không tự bắt đầu hoặc trả giường

### Requirement: EXE-09 Ghi giờ thực tế, gián đoạn và bàn giao giữa bước

Người có execution:any SHALL ghi giờ thực tế, tách giờ ghi máy chủ và lý do nếu ghi muộn. Kiểm lại thứ tự, tiếp xúc, người, lịch và phiên bản. Mỗi lần ngừng máy MUST đóng đoạn chạy thật và ghi khoảng trống. Chỉ tiếp tục cùng lần thực hiện sau xác nhận chuyên môn còn hiệu lực và kiểm đủ nguồn lực tại lúc tiếp tục. Đổi người giữa bước trực tiếp phải có người nhận hợp lệ, giữ từng đoạn và một mã lần thực hiện. Không tự nhả giường hoặc tự thêm phút điều trị.

#### Scenario: EXE-09-S1 Ghi muộn có căn cứ
- **GIVEN** bắt đầu lúc 09:00, quầy ghi lúc 09:05 trong phiên đang mở
- **WHEN** người có quyền ghi lý do, lịch hợp lệ tại hai mốc
- **THEN** giữ giờ thực hiện 09:00 và giờ ghi 09:05, đúng người, không trả tài nguyên hồi tố

#### Scenario: EXE-09-S2 Lịch mâu thuẫn
- **GIVEN** nhân viên đang làm việc khác tại thời điểm khai báo
- **WHEN** ghi giờ muộn hoặc tương lai gây mâu thuẫn
- **THEN** từ chối thay đổi, báo mốc cần đối chiếu, giữ việc thật và lịch sử

#### Scenario: EXE-09-S3 Máy có mặt chưa được chạy lại
- **GIVEN** máy dừng 09:10 và có máy thay 09:14
- **WHEN** ghi thay máy nhưng chưa xác nhận chuyên môn
- **THEN** bước vẫn tạm ngừng, giữ giường và phần còn chiếm, không ghi thời gian chạy từ 09:10

#### Scenario: EXE-09-S4 Tiếp tục có kiểm tra
- **GIVEN** cùng bước được chuyên môn xác nhận và máy cùng người giám sát còn hợp lệ
- **WHEN** xác nhận tiếp tục lúc 09:16 rồi gửi lại cùng lệnh
- **THEN** có đúng một đoạn tiếp theo, sáu phút ngừng không tính máy chạy, giữ mã lần cũ

#### Scenario: EXE-09-S5 Bàn giao hợp lệ
- **GIVEN** A thực hiện bước trực tiếp và B đủ kỹ năng, trống lịch cả phần còn lại
- **WHEN** B nhận bàn giao tại 09:12
- **THEN** đoạn A kết thúc và B bắt đầu lúc 09:12, lưu cả hai người. Hoàn tất chỉ tăng một lần thủ thuật

#### Scenario: EXE-09-S6 Người thay vừa bận
- **GIVEN** B được đề nghị nhận việc của A nhưng đã nhận việc khác
- **WHEN** thực hiện bàn giao từ dữ liệu cũ
- **THEN** từ chối, không ghi B đã nhận. Khi A thực tế đã rời thì ghi sự cố và khoảng thiếu người theo EXE-07

### Requirement: EXE-10 Vệ sinh theo thời điểm bắt đầu và người dọn thực tế

Quầy SHALL ghi rời giường và bắt đầu dọn cùng lúc nếu thực sự đồng thời, tách mốc khi dọn muộn. Cả hai đường xác nhận sạch MUST kiểm khoảng dọn thật theo cấu hình từ lúc bắt đầu, không trước lúc rời hoặc kết thúc sử dụng đoạn đó. Mặc định người vừa làm dọn trong đệm. Khi có sự cố hoặc khách rời trước bước đầu, chỉ TEAM_LEAD được chỉ định người thay đủ điều kiện đang trống kèm lý do. Không cộng thêm thời gian dọn vào chính đệm này.

#### Scenario: EXE-10-S1 Dọn ngay
- **GIVEN** rời và bắt đầu dọn 09:03, định mức hai phút
- **WHEN** xác nhận chung rồi báo sạch lúc 09:05
- **THEN** đủ điều kiện thời gian và chỉ tính hai phút một lần

#### Scenario: EXE-10-S2 Dọn chậm
- **GIVEN** rời lúc 09:03, bắt đầu dọn 09:05, định mức hai phút
- **WHEN** xác nhận trước 09:07 hoặc chưa ghi bắt đầu dọn
- **THEN** từ chối, giữ giường. Từ 09:07 vẫn phải có xác nhận hợp lệ

#### Scenario: EXE-10-S3 Ngoại lệ không có người vừa làm
- **GIVEN** khách đã nằm rồi rời trước bước đầu
- **WHEN** Leader ghi lý do và chỉ định B đang trống
- **THEN** giữ B trong thời gian dọn, không tính buổi hay thêm B vào Excel thực hiện

#### Scenario: EXE-10-S4 Tranh lịch người dọn
- **GIVEN** người vừa làm gặp sự cố, B đang chuyển máy
- **WHEN** Leader chọn B hoặc người chỉ có quyền xác nhận vệ sinh tự đổi người
- **THEN** từ chối, giữ giường, báo đúng lý do và chưa ghi người thay

#### Scenario: EXE-10-S5 Đổi định mức
- **GIVEN** đoạn cũ sau chuyển có định mức ba phút, đã dọn hai phút
- **WHEN** quầy xác nhận sạch đoạn cũ
- **THEN** từ chối. Đủ ba phút và xác nhận thì chỉ chốt đoạn cũ, không cộng buổi hay gỡ hỏng

### Requirement: EXE-11 Đính chính sau chốt

OWNER, ADMIN hoặc TEAM_LEAD SHALL được đính chính trực tiếp giờ và người thực hiện sau chốt với lý do, bằng chứng, kiểm phiên bản và lịch thực. MUST giữ bản gốc, audit, áp dụng bản đã xác nhận cho dữ liệu dẫn xuất và giữ riêng quyền chuyên môn.

#### Scenario: EXE-11-S1 Leader sửa người có căn cứ
- **GIVEN** lần thực hiện đã chốt nhầm A thay vì B, bằng chứng và lịch của B hợp lệ
- **WHEN** Leader xác nhận đính chính có lý do
- **THEN** bản hiệu lực ghi B, còn bản gốc và lịch sử A sang B, không cần Owner duyệt lần hai, không cộng lại

#### Scenario: EXE-11-S2 Giới hạn quyền
- **GIVEN** Admin không kiêm chuyên môn
- **WHEN** dùng đính chính để thay chỉ định, kết quả hoặc mã bệnh
- **THEN** từ chối, không thay lịch sử hoặc điều kiện xếp

#### Scenario: EXE-11-S3 Đính chính đổi ngày thực hiện
- **GIVEN** một lần đã xuất ngày D thực tế kết thúc vào D+1 theo giờ Việt Nam
- **WHEN** người có quyền đính chính và giao dịch thành công
- **THEN** đánh dấu cả D và D+1 cần xuất lại theo RPT-04 kể cả khi D không còn dòng, không sửa tệp cũ

### Requirement: EXE-12 Nhắc việc quá hạn theo nhóm

Việc quá hạn SHALL nhắc ngay rồi nhắc gộp theo khoảng cấu hình mặc định hai phút tới khi đã xác nhận thấy hoặc xử lý xong. Thông báo ngoài ứng dụng MUST không có dữ liệu bệnh nhân.

#### Scenario: EXE-12-S1 Nhắc gộp
- **GIVEN** hai bước quá hạn lúc 09:00 trong khi ứng dụng ẩn và cấu hình hai phút
- **WHEN** đến 09:02 vẫn chưa ai nhận
- **THEN** đã nhắc ngay và nhắc lại theo nhóm, không lộ bệnh nhân hoặc gia hạn đăng nhập

#### Scenario: EXE-12-S2 Đã thấy khác hoàn tất
- **GIVEN** A và B quá hạn, quầy đã xác nhận thấy A
- **WHEN** đến kỳ nhắc kế tiếp
- **THEN** chỉ nhắc lại B, A vẫn quá hạn trên bảng và giữ việc thật. Lần quá hạn mới được nhắc độc lập
