# Điều phối nguồn lực cấu hình và quyền thực thi

## ADDED Requirements

### Requirement: DSP-01 Nguồn lực động và hybrid machine

Hệ thống SHALL đọc resource/qualification/duty/policy snapshot có version, ưu tiên máy gắn trạm khả dụng rồi portable với move buffer. Seed 9 giường không là giới hạn. Giường DRAINING/MAINTENANCE/RETIRED MUST không nhận mới, giữ actual đang chạy.

#### Scenario: DSP-01-S1 Giường mới dùng portable
- **GIVEN** G10 ACTIVE/READY chưa có fixed machine và M10 portable rảnh
- **WHEN** đánh giá khách có Điện châm
- **THEN** G10 được xét cùng M10 và move time/history hợp lệ

#### Scenario: DSP-01-S2 DRAINING giữ việc cũ
- **GIVEN** G01 đang chạy và chuyển DRAINING
- **WHEN** đánh giá queue
- **THEN** G01 không nhận mới, ca hiện có giữ actual holds

### Requirement: DSP-02 Walk-in readiness và clinical eligibility

Chỉ patient đã có mặt, order/exam/diagnosis hợp lệ SHALL vào tập xét giường; tái khám không bắt khám đầu lại nếu course hợp lệ. MethodGuard21/7 và clinical-review42 MUST được kiểm cùng snapshot, không tin trạng thái đủ điều kiện do client gửi.

#### Scenario: DSP-02-S1 Buổi đầu chưa khám
- **GIVEN** P1 có course PENDING và chưa có external order được clinical xác nhận
- **WHEN** evaluate/commit giường
- **THEN** từ chối với lý do cần khám đầu, không giữ bed/machine/staff

#### Scenario: DSP-02-S2 Tái khám đủ điều kiện
- **GIVEN** P2 ở buổi 3/10 ACTIVE, có mặt, order và method eligibility hợp lệ
- **WHEN** check-in
- **THEN** vào queue giường không cần chiếm desk lần nữa

### Requirement: DSP-03 FIXED FLEXIBLE và Scenario A B

Hệ thống SHALL giữ patient trên cùng bed, FIXED theo order hoặc FLEXIBLE bounded enumeration theo catalog. Scenario A mặc định; Scenario B MUST có Medical Lead approval ở policy và ca, giữ đủ phases/buffers. Catalog mở rộng không bị hardcode ba methods.

#### Scenario: DSP-03-S1 Làm phương pháp khác trước khi chờ máy
- **GIVEN** gói E+M FLEXIBLE, bed/staff hợp lệ rảnh nhưng máy E bận thêm 15 phút
- **WHEN** evaluate lúc 08:30
- **THEN** xét M bắt đầu 08:30 rồi E sau đó với đầy đủ transition/closeout

#### Scenario: DSP-03-S2 Chưa approve Scenario B
- **GIVEN** gói E+C nhưng policy hoặc ca chưa approve overlap
- **WHEN** sinh phương án
- **THEN** chỉ xét chuỗi tuần tự, không chồng C vào MACHINE_RUN

### Requirement: DSP-04 Closeout và buffers vật lý

Điện châm SHALL có direct CLOSEOUT dương, ưu tiên người đặt kim chỉ khi còn trống hoặc qualified fallback. Bed inter-procedure/cleanup, staff transition và portable move SHALL áp đúng resource; cleanup MUST >=2 phút và có confirm.

#### Scenario: DSP-04-S1 Người khác rút kim khi người đặt kim bận
- **GIVEN** A đặt kim 08:00-08:05, máy tới 08:25, A bận 08:15-08:35 và B đủ kỹ năng rảnh
- **WHEN** lập CLOSEOUT 2 phút
- **THEN** chọn B cho 08:25-08:27 cùng staff buffer, không giữ bệnh nhân chờ A

#### Scenario: DSP-04-S2 Tách buffer bed và staff
- **GIVEN** treatment end 08:40, cleanup2 phút và staff transition1 phút
- **WHEN** xét việc tiếp theo
- **THEN** staff có thể nhận direct ở bed sạch khác từ 08:41, bed cũ chưa được start ca mới trước 08:42 và cleanup confirm

### Requirement: DSP-05 Auto Recommend và manual override

TEAM_LEAD/ADMIN/OWNER SHALL chọn AUTO_ASSIGN hoặc RECOMMEND_ONLY; auto chốt khi READY resource/eligibility hợp lệ, recommend chỉ gợi ý tới khi duyệt. Manual override MUST có lý do, giữ hard constraints; PAUSED intake không dừng queue hiện hữu.

#### Scenario: DSP-05-S1 Auto phục vụ queue khi intake paused
- **GIVEN** AUTO_ASSIGN, intake PAUSED, P1 đã chờ và trạm READY đủ resource
- **WHEN** đánh giá queue
- **THEN** tự chốt hợp lệ cho P1 với SYSTEM actor/explanation và revision event

#### Scenario: DSP-05-S2 Manual thiếu chứng chỉ
- **GIVEN** Leader gán nhân viên thiếu qualification
- **WHEN** commit manual
- **THEN** từ chối có lý do, không có business write một phần

### Requirement: DSP-06 Atomic commit và khóa tài nguyên

Commit/update SHALL dùng opaque UnitOfWork, module ports và một tx cho phiên/steps/reservations/state/audit/idempotency. Revalidate locked resource/config/aggregate versions; GiST tách PLANNED/ACTUAL. MUST không có overlap độc quyền trong mỗi phase hoặc start đè actual hold.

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

### Requirement: DSP-07 Actual overrun không nhả tài nguyên theo clock

ACTUAL occupancy SHALL giữ mở đến xác nhận; quá giờ chỉ cảnh báo. Chỉ phần PLANNED chưa bắt đầu được invalidate/replan dưới khóa. Online commit MUST đợi bed READY; future ETA của CLEANING không là quyền đặt giường.

#### Scenario: DSP-07-S1 Quá giờ giữ bed và máy
- **GIVEN** MACHINE_RUN dự kiến hết 08:25 nhưng 08:28 chưa xác nhận closeout
- **WHEN** tìm/start trạm cho khách khác
- **THEN** bed/machine vẫn actual busy, từ chối start đè và cập nhật gợi ý phía sau

#### Scenario: DSP-07-S2 Gợi ý bed đang vệ sinh
- **GIVEN** G02 dự kiến cleanup xong 08:32 nhưng chưa confirm
- **WHEN** Leader commit gợi ý ETA cho P2
- **THEN** từ chối BED_AWAITING_CLEANUP, chỉ cho evaluate/commit lại sau READY

### Requirement: DSP-08 Đi làm Nghỉ độc lập giờ ca

Dispatcher SHALL chỉ giao mới cho ACTIVE/ON_DUTY/không pending và trống lịch. ON_BREAK/OFF_DUTY/pending nghỉ bị loại; công việc đang chạy/monitor giữ tới hoàn tất/handoff. Reference shift MUST không tự stop intake hoặc work.

#### Scenario: DSP-08-S1 Ngoài giờ tham chiếu vẫn phục vụ
- **GIVEN** 11:35 intake OPEN và B ON_DUTY đủ kỹ năng rảnh
- **WHEN** khách Walk-in đến
- **THEN** tiếp nhận/xếp lịch bình thường theo resource thực tế

#### Scenario: DSP-08-S2 Pending nghỉ chặn mới
- **GIVEN** A chờ bàn giao OFF_DUTY, B ON_DUTY rảnh
- **WHEN** xét ca mới
- **THEN** A bị loại trước continuity, B tiếp tục được xét và queue không bị dừng toàn bộ

### Requirement: DSP-09 Monitor capacity được bảo vệ dưới contention

Mọi commit/start/handoff monitor SHALL khóa employee và re-read/count/write trong cùng tx, dùng actual open windows và planned chưa chạy, không đếm đôi một step. Max concurrent MUST <= policy cap; không khóa STAFF_DIRECT suốt machine run.

#### Scenario: DSP-09-S1 Đã chạm cap
- **GIVEN** A giám sát 3 giường đồng thời, cap3
- **WHEN** xét máy thứ tư trong cùng cửa sổ
- **THEN** A không nhận thêm, vẫn có thể làm direct task khác khi direct calendar trống

#### Scenario: DSP-09-S2 Hai giường khác nhau tranh slot monitor cuối
- **GIVEN** A có 2 monitor windows trong 09:00-09:30, hai request thêm windows chồng nhau nhưng setup lệch giờ
- **WHEN** cả hai commit đồng thời trên PG18
- **THEN** employee lock và revalidation chỉ cho tối đa một request nhận slot cuối, không đạt 4/3

### Requirement: DSP-10 Availability trước Previous Staff Continuity

Hệ thống SHALL lọc đi làm/kỹ năng/availability các bước gồm buffers/closeout/monitor trước khi xếp continuity. Trong nhóm hợp lệ ở mốc sớm nhất, ưu tiên người từng phục vụ actual hoàn tất của patient qua các course, rồi previous primary gần nhất, cohesion/load/canonical tie-break. MUST không chờ người cũ bận khi có người đủ kỹ năng rảnh nhận ngay.

#### Scenario: DSP-10-S1 Người cũ bận người mới rảnh
- **GIVEN** A là previous staff nhưng bận tới 09:20, B đủ kỹ năng/trống lịch từ 09:00
- **WHEN** gợi ý lúc 09:00
- **THEN** chọn B và không giữ P1 chờ A

#### Scenario: DSP-10-S2 Hai người cùng rảnh
- **GIVEN** A/B cùng đủ kỹ năng/trống lịch cho toàn bộ phần việc tại mốc sớm nhất, A là previous staff
- **WHEN** xếp ưu tiên
- **THEN** A đứng trước B nhờ continuity

#### Scenario: DSP-10-S3 Closeout bị bận
- **GIVEN** A là previous staff rảnh setup nhưng bận closeout và không có fallback hợp lệ, B trống đủ bước
- **WHEN** kiểm eligibility rồi continuity
- **THEN** phương án giao A trọn buổi bị loại trước xếp hạng, B được đề xuất

#### Scenario: DSP-10-S4 Người đã phục vụ trước đây vẫn được ưu tiên khi primary gần nhất bận
- **GIVEN** B là primary gần nhất đang bận; A từng phục vụ ở buổi trước đó, A và C đều đủ kỹ năng/trống lịch, C chưa từng phục vụ P1
- **WHEN** gợi ý nhân viên nhận P1
- **THEN** loại B vì bận, ưu tiên A trước C dựa lịch sử thực tế đã hoàn tất
