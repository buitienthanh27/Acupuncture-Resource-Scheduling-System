# Điều phối nguồn lực cấu hình và quyền thực thi

## ADDED Requirements

### Requirement: DSP-11 Dự báo khả năng phục vụ cuối ca theo profile

Dự báo SHALL chỉ đọc đến hết ca, giữ việc đã gán, xét khách hiện diện đúng ca theo DSP-13 trước khách giả định theo cơ cấu gói và tỷ lệ khám đầu. Trả waiting/feasible/unserved/additionalNew/unknown, giả định, asOf/epoch/revision và trạng thái tìm kiếm. Nếu có khách thiếu dữ liệu thì vẫn ước tính trên phần đủ, ghi rõ số chưa tính. MUST không tạo giữ chỗ, tăng lượt vượt, tự ngừng nhận khi 0, thay y lệnh hoặc gọi kết quả chưa chứng minh là tối đa.

#### Scenario: DSP-11-S1 Phân biệt tổng khả năng với khách mới thêm
- **GIVEN** lúc10:30 có1 giường READY và1 nhân viên đủ kỹ năng ON_DUTY,1 khách chờ đủ điều kiện, profile chỉ Cứu15 phút cộng vệ sinh2 phút, hết ca11:30
- **WHEN** dự báo toàn thời gian còn lại
- **THEN** có3 lượt khả thi gồm1 khách chờ và2 khách mới thêm, không tạo lượt/giữ chỗ thật

#### Scenario: DSP-11-S2 Thiếu profile không giả số không
- **GIVEN** chưa chọn gói/cơ cấu gói và tỷ lệ cần khám cho khách mới
- **WHEN** xem dự báo nhận thêm
- **THEN** yêu cầu chọn giả định, không hiển thị0 như đã biết hết công suất

#### Scenario: DSP-11-S3 Dự báo nhận thêm bằng 0 không tự đóng nhận
- **GIVEN** trước cutoff, quầy OPEN và profile hiện tại có additional=0
- **WHEN** xem cảnh báo rồi nguồn lực thay đổi
- **THEN** quầy không bị tự PAUSED, kết quả được tính lại và bệnh nhân thật vẫn được kiểm điều kiện thực tế

#### Scenario: DSP-11-S4 Không cắt dự báo ở120 phút
- **GIVEN** ca sáng kết thúc11:30, tính lúc07:30 và online horizon120 phút
- **WHEN** dự báo khả năng phục vụ hết ca
- **THEN** xét đến11:30 với khám/đệm/vệ sinh và nguồn lực, không chỉ đến09:30

#### Scenario: DSP-11-S5 Hết ngân sách không tuyên bố tối ưu
- **GIVEN** phép tìm kiếm còn phương án chưa duyệt khi hết ngân sách, có nghiệm hợp lệ và chưa có cận chứng minh
- **WHEN** trả dự báo
- **THEN** ghi best-found/time-limit và giả định/độ mới, không ghi đã chứng minh số tối đa

#### Scenario: DSP-11-S6 Sau cutoff chỉ còn phục vụ queue
- **GIVEN** lúc11:12 không gia hạn, còn khách đã chờ có phương án kịp ca11:30
- **WHEN** xem dự báo
- **THEN** nhận mới thêm0 do đã ngừng nhận, số khách đã chờ có phương án vẫn hiển thị riêng

#### Scenario: DSP-11-S7 Ca mới không thừa kế người chờ
- **GIVEN** một lượt chờ từ sáng, một lượt chiều chưa xác minh và một giường còn người điều trị thật
- **WHEN** dự báo ca chiều
- **THEN** không cộng lượt sáng vào hàng mới, tách lượt chưa đủ dữ kiện, giữ tải giường thực tế

#### Scenario: DSP-11-S8 Mười người chờ, ba người chưa rõ
- **GIVEN** ca còn nhận, hồ sơ giả định hợp lệ, 10 khách hiện diện gồm 3 người thiếu chỉ định
- **WHEN** tìm được lịch cho 6 trong 7 người có dữ kiện và thêm 2 khách giả định
- **THEN** trả waiting=10, feasible=6, unserved=1, unknown=3, additionalNew=2 kèm điều kiện chưa tính 3, không ghi vào lịch thật

### Requirement: DSP-12 Kế hoạch mới kịp cả vệ sinh trong ca

Evaluate/commit và start phiên chưa chạy SHALL kiểm toàn bộ khám nếu cần, treatment/CLOSEOUT, buffers và cleanup dự kiến kết thúc<=shiftEnd. Người chưa kịp MUST được điều phối xử lý đóng lượt chờ có lý do và hẹn lại theo INT-12, không tự mất queue/cộng buổi. Phiên đã bắt đầu vẫn complete/closeout/handoff/cleanup an toàn sau giờ, không tự stop hoặc nhả ACTUAL holds. So đúng ca theo ngày khi xét và ghi, không tự chuyển lượt cũ.

#### Scenario: DSP-12-S1 Đến trước cutoff vẫn không kịp điều trị
- **GIVEN** bệnh nhân tới11:09, cần Điện châm27 phút và vệ sinh tối thiểu2 phút, ca hết11:30
- **WHEN** tìm kế hoạch mới
- **THEN** báo không đủ thời gian ca và giữ thông tin để điều phối xác minh, đóng lượt chờ và hẹn lại, không hứa phục vụ chỉ vì tới trước11:10

#### Scenario: DSP-12-S2 Vừa kịp cả vệ sinh
- **GIVEN** khách đủ điều kiện và phương án có bước cuối/đệm/vệ sinh kết thúc đúng11:30
- **WHEN** kiểm phương án trước bắt đầu phiên trong ca hiện tại
- **THEN** được xét hợp lệ về thời gian khi mọi ràng buộc khác đều đạt

#### Scenario: DSP-12-S3 Công việc đã chạy thực tế trễ qua cuối ca
- **GIVEN** phiên đã bắt đầu nhưng tới11:31 còn cần rút kim và vệ sinh
- **WHEN** nhân viên có quyền xử lý closeout rồi xác nhận vệ sinh đúng thực tế
- **THEN** cho hoàn tất an toàn và giữ nguồn lực tới xác nhận, không từ chối chỉ vì qua giờ ca

#### Scenario: DSP-12-S4 Đổi ca trong lúc duyệt
- **GIVEN** một gợi ý sáng chưa được chốt
- **WHEN** ca chiều mở và có lệnh ghi từ gợi ý trước đó
- **THEN** từ chối gán lượt sáng, không cấp lại vị trí hay giải phóng việc thật

### Requirement: DSP-01 Nguồn lực động và hybrid machine

Hệ thống SHALL đọc resource/qualification/duty/policy snapshot có version, ưu tiên máy gắn trạm khả dụng rồi portable với move buffer. Seed 9 giường không là giới hạn. Giường DRAINING/MAINTENANCE/RETIRED MUST không nhận mới, giữ actual đang chạy. Chỉ giao bước có đúng kỹ năng đã duyệt suốt khoảng thực hiện, kiểm riêng lịch trống và trần giám sát.

#### Scenario: DSP-01-S1 Giường mới dùng portable
- **GIVEN** G10 ACTIVE/READY chưa có fixed machine và M10 portable rảnh
- **WHEN** đánh giá khách có Điện châm
- **THEN** G10 được xét cùng M10 và move time/history hợp lệ

#### Scenario: DSP-01-S2 DRAINING giữ việc cũ
- **GIVEN** G01 đang chạy và chuyển DRAINING
- **WHEN** đánh giá queue
- **THEN** G01 không nhận mới, ca hiện có giữ actual holds

#### Scenario: DSP-01-S3 Người cũ thiếu quyền kết thúc
- **GIVEN** A từng phục vụ và được thiết lập máy, B đủ kỹ năng kết thúc và lịch trống
- **WHEN** xét người thực hiện CLOSEOUT mà A chưa được duyệt
- **THEN** loại A trước khi xét lịch sử, chọn B nếu đủ các điều kiện khác

### Requirement: DSP-02 Walk-in readiness và clinical eligibility

Chỉ patient đã có mặt, order/exam/diagnosis hợp lệ SHALL vào tập xét giường; tái khám không bắt khám đầu lại nếu course hợp lệ. Ngưỡng thủ thuật, mã bệnh và điều kiện xác nhận theo INT-14/15 MUST được kiểm cùng snapshot, không tin trạng thái đủ điều kiện do client gửi. Loại phương án phụ thuộc mục bị giữ theo INT-11, không dựa vào phê duyệt của bản đã thay đổi. Kiểm cả chỉ định, liệu trình đang mở, đúng ca và quyết định riêng từng lượt sau ngưỡng.

#### Scenario: DSP-02-S1 Buổi đầu chưa khám
- **GIVEN** P1 có course PENDING và chưa có external order được clinical xác nhận
- **WHEN** evaluate/commit giường
- **THEN** từ chối với lý do cần khám đầu, không giữ bed/machine/staff

#### Scenario: DSP-02-S2 Tái khám đủ điều kiện
- **GIVEN** P2 ở buổi 3/10 ACTIVE, có mặt, order và method eligibility hợp lệ
- **WHEN** check-in
- **THEN** vào queue giường không cần chiếm desk lần nữa

#### Scenario: DSP-02-S3 Thu hồi sau gợi ý
- **GIVEN** Gợi ý X dùng thủ thuật vừa bị ngừng khi quầy đang xem
- **WHEN** yêu cầu gán theo X
- **THEN** từ chối, nêu phần cần chuyên môn rà soát, không tăng lượt bị vượt do gợi ý cũ

#### Scenario: DSP-02-S4 Chờ xác minh hoặc bổ sung
- **GIVEN** một khách chưa xác minh y lệnh và một khách đã khám xong thiếu tổng buổi
- **WHEN** Auto, Gợi ý hoặc gán tay tìm giường trống
- **THEN** không xếp hai khách trên, không lấy họ làm căn cứ tính lượt bị vượt

#### Scenario: DSP-02-S5 Lịch sử thay đổi sau đề xuất
- **GIVEN** có gợi ý hợp lệ trước khi nạp thêm dữ liệu
- **WHEN** lịch sử mới khiến chỉ định vượt giới hạn hoặc yêu cầu rà soát lượt hiện tại
- **THEN** từ chối chốt cũ, báo đúng lý do và không gán một phần

### Requirement: DSP-03 FIXED FLEXIBLE và Scenario A B

Hệ thống SHALL giữ cùng giường trong điều phối thông thường. Chỉ xử lý chuyển vì sự cố theo EXE-07. FIXED mặc định theo y lệnh. FLEXIBLE chỉ xét hoán vị được y lệnh cho phép trong giới hạn gói và chính sách. Scenario A mặc định. Scenario B MUST có OWNER/ADMIN duyệt policy và ca, có đủ quy tắc đệm khi chồng pha. Không giới hạn danh mục ở ba thủ thuật.

#### Scenario: DSP-03-S1 Làm phương pháp khác trước khi chờ máy
- **GIVEN** y lệnh E+M cho phép FLEXIBLE, gói và chính sách cho phép, giường và nhân viên rảnh nhưng máy E bận thêm 15 phút
- **WHEN** evaluate lúc 08:30
- **THEN** xét M bắt đầu 08:30 rồi E sau đó với đầy đủ transition/closeout

#### Scenario: DSP-03-S2 Chưa approve Scenario B
- **GIVEN** gói E+C nhưng chưa duyệt làm đồng thời ở chính sách hoặc trên ca, hoặc chưa xác định đệm khi chồng pha
- **WHEN** sinh phương án
- **THEN** chỉ xét chuỗi tuần tự, không chồng C vào MACHINE_RUN

#### Scenario: DSP-03-S3 Không đảo khi chưa được chỉ định
- **GIVEN** chỉ định E rồi M không cho đảo, máy E bận, M có thể làm ngay
- **WHEN** chạy Auto, Recommend hoặc thử gán tay M trước
- **THEN** không xét M trước và không tự chuyển sang Scenario B

### Requirement: DSP-04 Closeout và buffers vật lý

Điện châm SHALL có direct CLOSEOUT dương và ưu tiên người đặt kim nếu rảnh, có người đủ năng lực thay thế. Giường và người dọn theo EXE-10 MUST cùng bận trong đệm đã duyệt, mặc định 1 phút giữa thủ thuật hoặc ít nhất 2 phút cuối phiên tới xác nhận. Hợp nhất đệm chuyển việc trùng thời gian, không cộng thêm thời lượng dọn. Khi đổi giường, giữ đồng thời máy lưu động và người chuyển trong cùng khoảng chuyển theo cấu hình, mặc định một phút, không cộng hai lần.

#### Scenario: DSP-04-S1 Người khác rút kim khi người đặt kim bận
- **GIVEN** A đặt kim 08:00-08:05, máy tới 08:25, A bận 08:15-08:35 và B đủ kỹ năng rảnh
- **WHEN** lập CLOSEOUT 2 phút
- **THEN** chọn B cho 08:25–08:27, giữ B cả trong đệm dọn tiếp theo, không giữ bệnh nhân chờ A

#### Scenario: DSP-04-S2 Người vừa phục vụ dọn trong đệm cuối
- **GIVEN** người B thay A rút kim, xong lúc 08:40, B dọn giường, đệm cuối 2 phút và chuyển việc 1 phút
- **WHEN** có việc trực tiếp cho B lúc 08:41 và xác nhận dọn xong lúc 08:42
- **THEN** loại B lúc 08:41, có thể xét B và giường từ 08:42 nếu đủ điều kiện, không cộng thêm một phút

#### Scenario: DSP-04-S3 Chỉ tính một đệm tại mỗi lần chuyển
- **GIVEN** một người làm Điện châm rồi Cứu tuần tự không có thời gian chờ
- **WHEN** tính lịch từ 08:00 với định mức ban đầu
- **THEN** 27 + 1 + 15 + 2 = 45 phút, giường và người có thể rảnh từ 08:45 sau xác nhận

#### Scenario: DSP-04-S4 Máy rảnh nhưng chưa có người chuyển
- **GIVEN** máy lưu động cần đi từ G1 sang G2 và người dự kiến chuyển còn đang dọn
- **WHEN** lập lịch chuyển
- **THEN** không dùng người đang bận, tìm người hợp lệ hoặc lùi mốc chuyển và kiểm lại giờ kết thúc

#### Scenario: DSP-04-S5 Không cộng hai lần
- **GIVEN** máy và người chuyển cùng rảnh từ 09:00 và cần đổi giường
- **WHEN** xếp bước chuyển
- **THEN** cả hai bận 09:00–09:01 trên cùng một lần chuyển, không cộng thêm phút cho máy tại đích, không nhả thực tế theo giờ dự kiến

### Requirement: DSP-05 Auto Recommend và manual override

TEAM_LEAD/ADMIN/OWNER SHALL chọn AUTO_ASSIGN hoặc RECOMMEND_ONLY. Auto gán dưới SYSTEM khi hợp lệ và READY, không tự bắt đầu. Gợi ý chờ duyệt. Gán tay MUST có lý do, tuân DSP-13 và ràng buộc bắt buộc. PAUSED không dừng hàng chờ. Giữ chế độ khi thu nhỏ, khóa, đăng xuất hay hết phiên. Sau dừng bất thường, giữ dữ liệu, ca và chế độ, chặn Auto gán mới đến khi OWNER, ADMIN hoặc TEAM_LEAD có dispatch:mode xác nhận rồi xét lại, không vượt OPS-05.

#### Scenario: DSP-05-S1 Auto phục vụ queue khi intake paused
- **GIVEN** AUTO_ASSIGN, intake PAUSED, P1 đã chờ và trạm READY đủ resource
- **WHEN** đánh giá queue
- **THEN** tự chốt hợp lệ cho P1 với SYSTEM actor/explanation và revision event

#### Scenario: DSP-05-S2 Manual thiếu chứng chỉ
- **GIVEN** Leader gán nhân viên thiếu qualification
- **WHEN** commit manual
- **THEN** từ chối có lý do, không có business write một phần

#### Scenario: DSP-05-S3 Auto khi phiên người trực kết thúc
- **GIVEN** ứng dụng còn chạy trong ca đã mở, AUTO_ASSIGN và P1 đang chờ đủ điều kiện
- **WHEN** người trực đăng xuất hoặc hết phiên rồi có giường READY
- **THEN** kiểm lại điều kiện, ghi gán đúng một lần với SYSTEM, không mượn quyền người cũ hoặc tự bắt đầu, khi đăng nhập lại thấy kết quả theo quyền

#### Scenario: DSP-05-S4 Đổi về Gợi ý trong lúc đang tính
- **GIVEN** đã tính phương án tự gán nhưng chưa ghi
- **WHEN** người có quyền đổi sang RECOMMEND_ONLY trước khi giao dịch khóa và đọc lại cấu hình
- **THEN** không tự gán dù còn hay mất phiên, chờ người có quyền duyệt

#### Scenario: DSP-05-S5 Không tự vượt điều kiện ca
- **GIVEN** AUTO_ASSIGN vẫn được chọn và không có người trực đăng nhập
- **WHEN** ca chưa mở, đã kết thúc, phải đối chiếu phục hồi hoặc không còn phương án kịp vệ sinh
- **THEN** không gán mới và không tự kết thúc công việc đang chạy

#### Scenario: DSP-05-S6 Giữ Gợi ý qua khóa phiên
- **GIVEN** ca đã mở, RECOMMEND_ONLY đang được chọn và có khách chờ phù hợp
- **WHEN** người trực khóa phiên, một giường sẵn sàng rồi người khác đăng nhập
- **THEN** không tự ghi gán, tải lại phương án và chỉ chốt sau khi người có quyền duyệt trên dữ liệu còn đúng

#### Scenario: DSP-05-S7 Thu nhỏ khác với thoát hẳn
- **GIVEN** Auto đã bật trong ca còn hiệu lực và sẵn sàng phục vụ
- **WHEN** thu nhỏ khi đang điều trị rồi chọn Thoát và xác nhận
- **THEN** trong lúc thu nhỏ vẫn xét hàng chờ, khi thoát ngừng nhận tác vụ mới và chờ giao dịch đang ghi, không tự bắt đầu hoặc kết thúc buổi

#### Scenario: DSP-05-S8 Máy mất điện giữa ca
- **GIVEN** 09:35 máy dừng bất thường khi Auto bật, khách còn chờ và đang có điều trị
- **WHEN** 09:40 mở lại, đăng nhập rồi đổi chế độ về Auto
- **THEN** không gán mới trước khi xác nhận, giữ lượt đang làm, không reset ca hoặc đổi mốc phục hồi

#### Scenario: DSP-05-S9 Xác nhận sau thay đổi nguồn lực
- **GIVEN** Auto đang chờ xác nhận và máy dùng cho gợi ý cũ đã hỏng
- **WHEN** người trực có quyền xác nhận tiếp tục
- **THEN** xét lại ca, người chờ và tài nguyên, không dùng máy hỏng hay lặp gán đã ghi

#### Scenario: DSP-05-S10 Giới hạn xác nhận
- **GIVEN** Auto chờ xác nhận sau sự cố
- **WHEN** người không có quyền xác nhận hoặc ứng dụng mở lại lần nữa
- **THEN** không bỏ trạng thái chờ, không có gán tự động mới

#### Scenario: DSP-05-S11 Phục hồi và sự cố
- **GIVEN** máy vừa phục hồi, đang chờ đối chiếu và Auto chưa được tiếp tục
- **WHEN** người trực yêu cầu tiếp tục Auto
- **THEN** không cho gán trước khi hoàn tất OPS-05, mở ca hợp lệ và đáp ứng điều kiện tiếp tục

#### Scenario: DSP-05-S12 Phân quyền tiếp tục Auto
- **GIVEN** Auto chờ xác nhận sau sự cố
- **WHEN** phiên bị thu hồi rồi phiên hợp lệ lần lượt gửi xác nhận
- **THEN** giữ chặn ở lần đầu, chỉ xét lại sau lần hợp lệ và vẫn kiểm OPS-05

#### Scenario: DSP-05-S13 Đóng bình thường khi còn chờ xác nhận
- **GIVEN** Auto tạm chặn sau sự cố và chưa ai xác nhận tiếp tục
- **WHEN** thoát bình thường rồi mở lại lần nữa
- **THEN** vẫn chờ xác nhận, kể cả khi đăng nhập lại hoặc đổi chế độ, không ghi thêm phân công

### Requirement: DSP-06 Atomic commit và khóa tài nguyên

Commit/update SHALL dùng opaque UnitOfWork, module ports và một tx cho phiên/steps/reservations/state/audit/idempotency. Revalidate locked resource/config/aggregate versions; GiST tách PLANNED/ACTUAL. MUST không có overlap độc quyền trong mỗi phase hoặc start đè actual hold. Theo 74A, Application kiểm đúng cặp thủ thuật và phiên bản. PostgreSQL MUST từ chối bước có cặp lệch bằng FK ghép, kể cả bước nhập lịch sử. Nhóm bắt đầu cùng lúc kiểm và ghi nguyên tử, không tính vượt theo thứ tự ghi.

#### Scenario: DSP-06-S1 Cạnh tranh cùng bed
- **GIVEN** hai command cùng chọn G05 READY và cùng khoảng dự kiến
- **WHEN** commit đồng thời
- **THEN** đúng một command thành công toàn bộ, còn lại conflict không để business rows dở dang

#### Scenario: DSP-06-S2 Retry cùng key
- **GIVEN** command K1 đã commit
- **WHEN** browser gửi lại cùng actor/endpoint/payload/K1
- **THEN** trả kết quả gốc sau auth hiện hành, không tạo phiên/usage count thứ hai

#### Scenario: DSP-06-S3 Duty đổi sau evaluate
- **GIVEN** evaluate chọn A nhưng A đã OFF_DUTY trước commit
- **WHEN** commit dùng snapshot cũ
- **THEN** locked revalidation từ chối stale/không eligible, không đặt lịch cho A

#### Scenario: DSP-06-S4 Hai ID tồn tại riêng nhưng sai cặp
- **GIVEN** phiên bản v thuộc M, E là một thủ thuật khác
- **WHEN** thử ghi bước E với v ở cổng nghiệp vụ và kiểm trực tiếp ràng buộc trên CSDL thử
- **THEN** cả hai từ chối, không có ghi dở, giữ tài nguyên hoặc sự kiện thành công

#### Scenario: DSP-06-S5 Một thành viên đổi trước khi ghi nhóm
- **GIVEN** hai lượt có phương án cùng giờ và cùng phiên bản bảng
- **WHEN** tài nguyên của một lượt không còn hợp lệ lúc chốt nhóm
- **THEN** rollback cả nhóm, không ghi lượt vượt, xét lại từ dữ liệu mới

### Requirement: DSP-07 Actual overrun không nhả tài nguyên theo clock

ACTUAL occupancy SHALL giữ mở đến xác nhận; quá giờ chỉ cảnh báo. Chỉ phần PLANNED chưa bắt đầu được invalidate/replan dưới khóa. Online commit MUST đợi bed READY; future ETA của CLEANING không là quyền đặt giường. Chỉ hủy giữ chỗ chưa dùng sau xác minh chưa tiếp xúc.

#### Scenario: DSP-07-S1 Quá giờ giữ bed và máy
- **GIVEN** MACHINE_RUN dự kiến hết 08:25 nhưng 08:28 chưa xác nhận closeout
- **WHEN** tìm/start trạm cho khách khác
- **THEN** bed/machine vẫn actual busy, từ chối start đè và cập nhật gợi ý phía sau

#### Scenario: DSP-07-S2 Gợi ý bed đang vệ sinh
- **GIVEN** G02 dự kiến cleanup xong 08:32 nhưng chưa confirm
- **WHEN** Leader commit gợi ý ETA cho P2
- **THEN** từ chối BED_AWAITING_CLEANUP, chỉ cho evaluate/commit lại sau READY

#### Scenario: DSP-07-S3 Chưa bắt đầu nhưng đã tiếp xúc
- **GIVEN** giường RESERVED đã có bed_contact_at
- **WHEN** lệnh hủy giữ chỗ tới sau khi người bệnh đã nằm
- **THEN** không trả READY, giữ đoạn giường tới khi rời và xác nhận vệ sinh

### Requirement: DSP-08 Đi làm Nghỉ độc lập giờ ca

Dispatcher SHALL chỉ giao mới cho ACTIVE/ON_DUTY/không pending và trống lịch. ON_BREAK/OFF_DUTY/pending nghỉ bị loại; công việc đang chạy/monitor giữ tới hoàn tất/handoff. Duty MUST không vượt cutoff tiếp nhận hoặc giới hạn kế hoạch theo ca; đồng hồ không tự kết thúc việc thật.

#### Scenario: DSP-08-S1 Đi làm không vượt giờ nhận
- **GIVEN** ca sáng hết11:30, lúc11:35 trạng thái cũ OPEN và B ON_DUTY đủ kỹ năng rảnh
- **WHEN** khách Walk-in đến
- **THEN** không nhận mới theo ca sáng, không tự đổi B sang OFF_DUTY hoặc dừng công việc đã chạy

#### Scenario: DSP-08-S2 Pending nghỉ chặn mới
- **GIVEN** A chờ bàn giao OFF_DUTY, B ON_DUTY rảnh
- **WHEN** xét ca mới
- **THEN** A bị loại trước continuity, B tiếp tục được xét và queue không bị dừng toàn bộ

### Requirement: DSP-09 Monitor capacity được bảo vệ dưới contention

Commit/start/handoff hoặc sửa trần SHALL khóa employee, đọc lại trần cá nhân và kiểm đỉnh tải trên mọi cửa sổ ACTUAL/PLANNED không đếm đôi. Không giao thêm khi chưa duyệt hoặc sẽ vượt trần. MUST giữ công việc ACTUAL khi giảm trần, cảnh báo quá tải và tính lại phần chưa chạy. Không khóa STAFF_DIRECT suốt machine run.

#### Scenario: DSP-09-S1 Đã chạm cap
- **GIVEN** A được duyệt trần riêng 3 và đang giám sát 3 giường đồng thời
- **WHEN** xét máy thứ tư trong cùng cửa sổ
- **THEN** A không nhận thêm, vẫn có thể làm direct task khác khi direct calendar trống

#### Scenario: DSP-09-S2 Hai giường khác nhau tranh slot monitor cuối
- **GIVEN** A được duyệt 3, có 2 monitor windows trong 09:00-09:30, hai request thêm windows chồng nhau nhưng setup lệch giờ
- **WHEN** cả hai commit đồng thời trên PG18
- **THEN** employee lock và revalidation chỉ cho tối đa một request nhận slot cuối, không đạt 4/3

#### Scenario: DSP-09-S3 Không mượn trần của đồng nghiệp
- **GIVEN** A đủ 1/1, B đang 1/3, C chưa được duyệt trần, cả ba đều đủ kỹ năng và lịch trực tiếp
- **WHEN** cần thêm một giường giám sát chồng giờ
- **THEN** chỉ xét B, không tự gán trần 3 cho A hoặc C

### Requirement: DSP-10 Availability trước Previous Staff Continuity

Hệ thống SHALL lọc trạng thái trực, kỹ năng, toàn bộ lịch và đệm, CLOSEOUT và tải giám sát trước khi so lịch nhiều giường. Giữ thứ tự DSP-13 và mốc sớm nhất của người trước. So số lượt kịp và chi phí chờ trước tiêu chí phụ theo DSP-18, mặc định người từng phục vụ thực tế đã hoàn tất, người chính gần nhất, độ liên tục, tải và ID. MUST không đợi người cũ bận hoặc đẩy người trước muộn hơn để tăng số lượt.

> Bản một máy. Thứ tự phụ của bản web đề xuất ở OC-07 POS-19.

#### Scenario: DSP-10-S1 Người cũ bận người mới rảnh
- **GIVEN** A là previous staff nhưng bận tới 09:20, B đủ kỹ năng/trống lịch từ 09:00
- **WHEN** gợi ý lúc 09:00
- **THEN** chọn B và không giữ P1 chờ A

#### Scenario: DSP-10-S2 Hai người cùng rảnh
- **GIVEN** đang ưu tiên người từng phục vụ (CONTINUITY), A/B cùng đủ kỹ năng/trống lịch cho toàn bộ phần việc tại mốc sớm nhất, hai phương án tương đương về ưu tiên hàng chờ, số lượt kịp và chi phí chờ, A là previous staff
- **WHEN** xếp ưu tiên
- **THEN** A đứng trước B nhờ continuity

#### Scenario: DSP-10-S3 Closeout bị bận
- **GIVEN** A là previous staff rảnh setup nhưng bận closeout và không có fallback hợp lệ, B trống đủ bước
- **WHEN** kiểm eligibility rồi continuity
- **THEN** phương án giao A trọn buổi bị loại trước xếp hạng, B được đề xuất

#### Scenario: DSP-10-S4 Người đã phục vụ trước đây vẫn được ưu tiên khi primary gần nhất bận
- **GIVEN** đang ưu tiên người từng phục vụ (CONTINUITY), B là primary gần nhất đang bận, A từng phục vụ ở buổi trước đó, A và C đều đủ kỹ năng/trống lịch, C chưa từng phục vụ P1, các lịch còn lại tương đương về thứ tự, giờ bắt đầu, số lượt kịp và chi phí chờ
- **WHEN** gợi ý nhân viên nhận P1
- **THEN** loại B vì bận, ưu tiên A trước C dựa lịch sử thực tế đã hoàn tất

#### Scenario: DSP-10-S5 Hai giường và một người có kỹ năng hiếm
- **GIVEN** P1 đến trước, Lan từng phục vụ P1, Minh cũng làm được cho P1, chỉ Lan làm được cho P2, còn hai giường với đủ thời gian cho một đợt
- **WHEN** tìm lịch cho cả hai khách
- **THEN** Minh phục vụ P1, Lan phục vụ P2 cùng lúc, không tính vượt và không làm P1 bắt đầu muộn hơn

#### Scenario: DSP-10-S6 Nguồn nhiều nhân viên đã xác minh
- **GIVEN** đang ưu tiên người từng phục vụ (CONTINUITY), buổi hoàn tất gần nhất có A và B, B là người chính theo INT-13
- **WHEN** lịch của A và B đều hợp lệ và tương đương
- **THEN** cả hai khớp lịch sử, ưu tiên B, không đếm nhân đôi người bệnh hoặc dựa thứ tự dòng

### Requirement: DSP-13 Ưu tiên người chờ lâu nhất có thể phục vụ

Auto, Recommend, gán tay, dự báo và mô phỏng SHALL xét người có mặt theo queued_for_bed_at rồi visitId tại mỗi cơ hội phục vụ. Chỉ vượt khi người trước chưa khả thi hoặc Leader xác nhận ngoại lệ có lý do. MUST giữ các ràng buộc cứng, kiểm lại thứ tự lúc chốt, lưu lý do cho từng lượt bị vượt. Chỉ tối ưu số lượt trong tập phù hợp.

#### Scenario: DSP-13-S1 Gói dài đến trước
- **GIVEN** còn 45 phút, một giường và ba người sẵn sàng theo thứ tự cần 45, 22, 22 phút đã gồm dọn
- **WHEN** chọn lịch cho cuối ca
- **THEN** xếp người đầu dù hai gói sau có thể cho nhiều lượt hơn

#### Scenario: DSP-13-S2 Chưa có máy phù hợp
- **GIVEN** A cần máy đang bận, B đến sau có thể dùng giường ngay
- **WHEN** gán thành công cho B trước A
- **THEN** ghi A bị vượt một lần vì thiếu máy, giữ mốc chờ của A và xét lại khi máy rảnh

#### Scenario: DSP-13-S3 Ngoại lệ do người có quyền xác nhận
- **GIVEN** A và B đều khả thi, A chờ trước, B được đề nghị ưu tiên
- **WHEN** Leader xác nhận cho B vượt kèm lý do và đủ phê duyệt liên quan
- **THEN** ghi người duyệt, lý do, thời điểm và lượt bị ảnh hưởng, thiếu lý do thì từ chối vượt

#### Scenario: DSP-13-S4 Trạng thái thay đổi khi chốt
- **GIVEN** gợi ý B khi A đến trước đang tạm vắng
- **WHEN** A đã có mặt và có thể phục vụ trước khi chốt B
- **THEN** bác gợi ý cũ và xét lại, không tăng bộ đếm vượt

### Requirement: DSP-14 Nhắc Leader khi chờ lâu hoặc bị vượt nhiều lần

Hệ thống SHALL cảnh báo Leader khi chạm một trong hai ngưỡng của cấu hình vận hành, mặc định bị vượt từ 2 lượt khác nhau hoặc chờ từ 30 phút tính từ mốc gốc, tùy điều kiện đến trước. Chỉ tính một lần theo cặp lượt khi chốt gán giờ bắt đầu sớm hơn cho người sau và người trước đang chờ có mặt. MUST loại retry, cùng giờ bắt đầu, xem trước, dự báo và mô phỏng khỏi số thực. Cảnh báo không tự gán hoặc phá ràng buộc.

#### Scenario: DSP-14-S1 Hai lượt trước 30 phút
- **GIVEN** A chờ 12 phút và đã bị B vượt, thao tác gán B được gửi lại và bảng gợi ý tải lại
- **WHEN** C cũng được gán trước A
- **THEN** A có đúng hai lượt bị vượt, hiện cảnh báo và hai lý do cho Leader

#### Scenario: DSP-14-S2 Không có sự kiện mới
- **GIVEN** A chờ từ 08:00 và chưa bị vượt
- **WHEN** đồng hồ máy chủ chuyển từ 08:29:59 sang 08:30:00
- **THEN** bật cảnh báo chờ 30 phút dù không có sự kiện phân công mới, không thay đổi thứ tự

### Requirement: DSP-15 Thay nhân viên Auto trước tiếp xúc

Khi nhân viên nghỉ đột xuất, hệ thống SHALL chỉ tự thay trên phân công AUTO_ASSIGN còn ở Auto, chưa thực hiện và xác minh chưa tiếp xúc. MUST giữ nguyên bệnh nhân, giường, chỉ định và giờ bắt đầu, kiểm lại đầy đủ điều kiện, ghi người cũ và mới, lý do và thông báo cho quầy. Không đủ điều kiện thì báo điều phối, không tự nhả hoặc sửa phần thực tế.

#### Scenario: DSP-15-S1 Thay được người
- **GIVEN** Lan nghỉ đột xuất trước lượt Auto, xác minh chưa dùng giường và Minh đủ điều kiện
- **WHEN** kiểm lại trong giao dịch với cùng khách, giường, chỉ định và giờ
- **THEN** thay đúng phần dự kiến, giữ phiên và chỗ, ghi lý do, thông báo quầy, không tự bắt đầu

#### Scenario: DSP-15-S2 Không thể giữ giờ
- **GIVEN** người thay chỉ rảnh muộn hơn
- **WHEN** Auto tìm phương án thay
- **THEN** không tự dời giờ hoặc đổi giường, báo điều phối và không giao tiếp cho người nghỉ

#### Scenario: DSP-15-S3 Có tiếp xúc hoặc chưa rõ
- **GIVEN** có xác nhận đã nằm hoặc thiếu bằng chứng chưa dùng
- **WHEN** đề nghị thay người tự động
- **THEN** không chốt, báo người trực xử lý theo trạng thái thực tế, giữ giường

#### Scenario: DSP-15-S4 Dữ liệu đổi sau tính
- **GIVEN** phương án thay đã tính xong
- **WHEN** người trực đổi sang Gợi ý hoặc đã có tiếp xúc trước khi ghi
- **THEN** từ chối thay tự động, không mất vết người cũ và không tăng lượt vượt

### Requirement: DSP-16 Chờ có lý do và mốc xét lại

Cả ba vai trò SHALL đặt chờ thủ công có lý do và mốc tương lai trong ca cho người hiện diện đang chờ giường. Không giữ tài nguyên. MUST giữ mốc hàng chờ, lượt vượt và nhắc Leader. Khi đến hạn phải xét lại theo chế độ hiện tại, kể cả khi không có sự kiện mới. Không tự phê duyệt vượt, gia hạn, chuyển ca, bỏ chặn sau sự cố hoặc phục hồi.

#### Scenario: DSP-16-S1 Tới hạn không có sự kiện
- **GIVEN** chờ từ 08:00, Leader hẹn xét lại 08:35, đang ở Gợi ý
- **WHEN** giờ máy chủ qua 08:30 rồi 08:35
- **THEN** vẫn nhắc lúc 08:30, xét lại lúc 08:35 từ mốc 08:00, không tự gán hay giữ chỗ

#### Scenario: DSP-16-S2 Không cấp quyền vượt
- **GIVEN** P đang chờ theo yêu cầu riêng và có thể được phục vụ
- **WHEN** chọn người sau bắt đầu trước
- **THEN** vẫn cần ngoại lệ Leader theo DSP-13 nếu không có trở ngại khác, không coi lý do chờ là duyệt vượt

#### Scenario: DSP-16-S3 Sai thẩm quyền hoặc mốc
- **GIVEN** Phiên hết hạn đặt chờ hoặc Leader thiếu lý do, chọn giờ đã qua hoặc chạm cuối ca
- **WHEN** gửi lệnh
- **THEN** từ chối, không thay đổi hàng chờ

#### Scenario: DSP-16-S4 Đổi chế độ và mở lại sau sự cố
- **GIVEN** mốc xét lại đã tới, chế độ hiện hành là Auto nhưng đang chờ tiếp tục sau sự cố
- **WHEN** ứng dụng đọc lại hàng
- **THEN** giữ giờ chờ, không gán trước xác nhận 67A, sau xác nhận xét lại đúng ca và điều kiện hiện hành

### Requirement: DSP-17 Xử lý hết thời gian tìm lịch theo chế độ

Khi chạm giới hạn thời gian, hệ thống SHALL giữ phương án tốt nhất đã kiểm xong cùng bằng chứng thứ tự, nhãn BEST_FOUND_TIME_LIMIT và số ứng viên đã kiểm. Auto chỉ ghi sau kiểm lại dưới khóa. Gợi ý MUST chờ duyệt. Hủy, đổi chế độ, bản cũ, không có lịch hợp lệ hoặc chưa đủ chứng cứ về người trước đều không được tự ghi. Dự báo và mô phỏng chỉ đọc.

#### Scenario: DSP-17-S1 Auto hết thời gian nhưng có lịch hợp lệ
- **GIVEN** Auto tìm được hai lịch hợp lệ, chưa chứng minh tối ưu
- **WHEN** hết thời gian và kiểm lại phương án tốt nhất vẫn đạt
- **THEN** chốt một lần, ghi nhãn giới hạn, không tạo thêm lệnh chờ duyệt hoặc tự bắt đầu

#### Scenario: DSP-17-S2 Gợi ý hết thời gian
- **GIVEN** Gợi ý có lịch hợp lệ khi hết thời gian
- **WHEN** trả kết quả
- **THEN** hiển thị nhãn, chờ người có quyền duyệt và kiểm lại, không giữ chỗ trước duyệt

#### Scenario: DSP-17-S3 Chưa kiểm xong người trước
- **GIVEN** đã tìm được lịch cho người sau nhưng chưa xác định vì sao người trước không thể làm và không có ngoại lệ
- **WHEN** worker hết thời gian
- **THEN** không gán hoặc cho duyệt phương án vượt chưa hợp lệ, trả lý do cần xét lại

#### Scenario: DSP-17-S4 Đổi chế độ khi đang tính
- **GIVEN** lượt tìm kiếm Auto có phương án hợp lệ
- **WHEN** chuyển sang Gợi ý trước khi ghi
- **THEN** hủy lần ghi Auto, xét lại theo chế độ mới, không tự chuyển kết quả cũ thành lệnh duyệt

### Requirement: DSP-18 Tính lại theo cấu hình và cân bằng tải

Bộ xếp lịch SHALL dựng đủ khoảng theo bước và cấu hình đã duyệt cho Auto, Gợi ý, kiểm gán tay, dự báo và mô phỏng. MUST bảo vệ điều kiện bắt buộc, thứ tự và giờ sớm nhất trước số lượt kịp và chi phí chờ. Khi ngang nhau Owner/Admin được đổi trong ca giữa ưu tiên lịch sử (mặc định) hoặc cân bằng phút bận hiện có và dự kiến trong cùng khoảng xét. Đổi cấu hình, nguồn lực, việc thật hoặc tiến độ làm mất hiệu lực kết quả cũ.

#### Scenario: DSP-18-S1 Cùng thời gian, khác tải
- **GIVEN** A từng phục vụ có 40 phút bận trong khoảng xét, B có 10 phút, cả hai đủ điều kiện và trống đúng bước mới 15 phút
- **WHEN** so hai lịch ngang số lượt, giờ và chi phí chờ ở hai chế độ ưu tiên
- **THEN** mặc định chọn A, cân bằng chọn B vì tải lớn nhất giảm từ 55 xuống 40 phút, giữ cùng bệnh nhân và giờ

#### Scenario: DSP-18-S2 Đủ kỹ năng trước cân bằng
- **GIVEN** B ít việc nhưng không có kỹ năng hoặc đang bận
- **WHEN** chạy ở chế độ cân bằng
- **THEN** loại B, không chờ B và không bỏ người trước để cân tải

#### Scenario: DSP-18-S3 Thủ thuật chưa có trong dữ liệu mẫu
- **GIVEN** thủ thuật mới có ba bước 3, 12, 4 phút, một máy phù hợp, người đủ năng lực, đệm cuối 2 phút, không cần di chuyển
- **WHEN** xếp một lượt độc lập, không chờ
- **THEN** chiếm giường dự kiến 21 phút, kiểm riêng người làm, giám sát, kết thúc và máy, không dùng định mức mẫu

#### Scenario: DSP-18-S4 Không còn nguồn lực
- **GIVEN** toàn bộ giường ngừng nhận việc mới hoặc không còn nhân viên hợp lệ
- **WHEN** dự báo rồi bổ sung một nguồn lực
- **THEN** không chia cho 0 hoặc tạo lịch giả, nêu lý do, tính lại sau thay đổi, chỉ xếp nếu đủ cả người và giường

#### Scenario: DSP-18-S5 Thay đổi sau khi tìm lịch
- **GIVEN** giường G10 ngừng hoặc nhân viên chuyển sang chờ nghỉ sau khi có gợi ý
- **WHEN** tới bước ghi gợi ý hoặc Auto
- **THEN** loại lịch cũ, tính lại phần chưa chạy, không nhả việc thật, báo nếu không còn phương án

#### Scenario: DSP-18-S6 Vượt liệu trình chưa xác nhận
- **GIVEN** có lượt chờ 10/10 chưa ghi lý do
- **WHEN** chạy Auto và dự báo
- **THEN** nêu điều kiện thiếu, không tự phê duyệt hay coi là giường đã bận, tách khỏi nhóm đủ dữ kiện và xét lại khi xác nhận

#### Scenario: DSP-18-S7 Đổi ưu tiên giữa lúc tính
- **GIVEN** đã có lịch theo CONTINUITY nhưng chưa ghi
- **WHEN** Owner hoặc Admin đổi BALANCE_LOAD trong ca rồi lệnh cũ đến
- **THEN** bỏ lịch cũ, tính lại theo phiên bản mới, không sửa việc đã thực hiện hoặc cho người bận nhận thêm
