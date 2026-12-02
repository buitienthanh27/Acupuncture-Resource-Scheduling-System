# Nguồn lực, thủ thuật, mã bệnh và cấu hình động

## ADDED Requirements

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

Hệ thống SHALL hỗ trợ FIXED_TO_STATION/PORTABLE_POOL, ghi lịch sử assignment/swap. Cùng thời điểm MUST không có một máy gắn hai giường hoặc hai máy gắn mặc định cùng một giường; update cạnh tranh phải được DB kiểm soát.

#### Scenario: CAT-02-S1 Thay máy giữ lịch sử
- **GIVEN** M03 tại G03 hỏng và M10 rảnh
- **WHEN** thay M03 bằng M10 hợp lệ
- **THEN** lịch sử M03 đóng đúng thời điểm, M10 mở assignment mới và actual segment cũ vẫn truy vết được

#### Scenario: CAT-02-S2 Hai máy cạnh tranh cùng một trạm
- **GIVEN** hai yêu cầu đồng thời gắn M10 và M11 lên G10 trong khoảng chồng nhau
- **WHEN** cả hai chốt assignment
- **THEN** chỉ một assignment được chấp nhận, yêu cầu còn lại nhận conflict và không mất lịch sử

### Requirement: CAT-03 Nhân sự và chứng chỉ theo thủ thuật

Hệ thống SHALL quản lý employee độc lập user account, can_examine/can_treat và qualifications có hiệu lực. Nhận việc mới MUST có employment ACTIVE, ON_DUTY, không pending nghỉ, đúng chứng chỉ và availability hợp lệ; công tắc duty không tự cấp năng lực chuyên môn.

#### Scenario: CAT-03-S1 Người rảnh nhưng thiếu kỹ năng
- **GIVEN** K1 đi làm, trống lịch, chỉ có chứng chỉ Cứu và Xoa bóp
- **WHEN** tìm người nhận bước đặt kim Điện châm
- **THEN** K1 bị loại trước khi xếp ưu tiên nhân viên cũ

### Requirement: CAT-04 CRUD thủ thuật và gói với phiên bản

Hệ thống SHALL cho tạo/xem/sửa draft, approve phiên bản và retire thủ thuật/gói; bản đã dùng bất biến. Máy chạy MUST có SETUP_DIRECT/MACHINE_RUN/CLOSEOUT với closeout dương. CRUD/rename/version không được reset usage21 hoặc mất lịch sử; 3 thủ thuật/7 gói seed không là giới hạn code.

#### Scenario: CAT-04-S1 Thay thời lượng không đổi ca cũ
- **GIVEN** Xoa bóp v1 20 phút đã dùng buổi sáng
- **WHEN** Medical Lead approve v2 25 phút
- **THEN** ca mới dùng v2, ca sáng giữ v1 và cùng procedure identity để đếm usage

#### Scenario: CAT-04-S2 Retire không xóa báo cáo
- **GIVEN** thủ thuật E đã có executions trong lịch sử
- **WHEN** Admin retire E
- **THEN** E không nhận order mới nhưng Excel/KPI/usage history vẫn tra được

### Requirement: CAT-05 Policy có phiên bản và approval

SchedulingPolicy SHALL có buffers, monitor cap, Scenario B, horizon/budget và các ngưỡng guard21/7/42 theo thiết kế. Chỉ một policy active; cleanup MUST >=2 phút. Chuyên môn approve bởi MEDICAL_LEAD; operational mode/intake/mobile thuộc clinic_operational_state và config version riêng.

#### Scenario: CAT-05-S1 Từ chối bật Scenario B vượt quyền
- **GIVEN** người dùng chỉ TEAM_LEAD hoặc FRONT_DESK
- **WHEN** yêu cầu bật Scenario B hoặc approve định mức
- **THEN** bị từ chối 403, cấu hình không đổi và có audit vi phạm

#### Scenario: CAT-05-S2 Từ chối vệ sinh dưới tối thiểu
- **GIVEN** cleanup policy hiện tại 2 phút
- **WHEN** gửi bản cấu hình cleanup 0 phút
- **THEN** validation từ chối và active policy vẫn giữ nguyên

### Requirement: CAT-06 Công tắc Đi làm Nghỉ phục vụ xếp lịch

Admin/Owner/Team Lead SHALL đổi từng nhân viên Đi làm ON_DUTY, Nghỉ OFF_DUTY hoặc Tạm nghỉ ON_BREAK. Yêu cầu nghỉ MUST chặn nhận mới ngay, giữ trách nhiệm đang mở tới hoàn tất/handoff hợp lệ rồi mới xác nhận nghỉ; ghi effectiveAt/actor/reason/version và đồng bộ Dashboard.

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
- **WHEN** API restart hoặc qua giờ kết thúc ca tham chiếu
- **THEN** A vẫn ON_BREAK, intake giữ trạng thái và người khác vẫn được xếp lịch

### Requirement: CAT-07 CRUD danh mục mã bệnh có kiểm soát

Hệ thống SHALL tạo/xem/sửa draft, clinical approve và retire diagnosis codes, giữ identity/version/history đã dùng. Chỉ mã ACTIVE được dùng khi xác nhận patient diagnosis. Hệ thống MUST không tự sinh/đảo mã theo counter để né bảo hiểm.

#### Scenario: CAT-07-S1 Approve mã bệnh và bảo toàn dữ liệu cũ
- **GIVEN** mã DX-TEST là dữ liệu giả DRAFT
- **WHEN** Medical Lead approve rồi retire sau khi đã có visit snapshot
- **THEN** snapshot lịch sử giữ nguyên, mã retired không được chọn mới và không có physical delete

#### Scenario: CAT-07-S2 Admin không tự phê duyệt chuyên môn
- **GIVEN** tài khoản chỉ ADMIN
- **WHEN** gửi yêu cầu approve diagnosis code
- **THEN** bị từ chối 403 cho tới khi có role chuyên môn hợp lệ
