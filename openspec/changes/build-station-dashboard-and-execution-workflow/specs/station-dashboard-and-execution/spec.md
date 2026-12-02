# Dashboard trung tâm, Mobile và thực thi

## ADDED Requirements

### Requirement: EXE-01 Dashboard đủ chức năng theo quyền

Workspace trung tâm SHALL có queue, 3 nhóm bed, Đi làm/Nghỉ, Auto/Recommend, FIXED/FLEXIBLE và thao tác mọi trạm theo permission matrix. MUST vận hành được khi Mobile tắt; chức năng chuyên môn cần role tương ứng, hỗ trợ kiêm nhiệm.

#### Scenario: EXE-01-S1 Vận hành không điện thoại
- **GIVEN** Mobile tắt, Leader có execution:any và người khám có exam permission trên cùng workspace
- **WHEN** tiếp nhận/khám, gán bed, xác nhận các bước và cleanup
- **THEN** ca hoàn tất đúng tiến độ/count, không cần Practitioner login

### Requirement: EXE-02 Xác nhận bước và actual holds

Start/complete SHALL kiểm permission/assignment/state/version, actual resource và method eligibility, ghi actual performer riêng actor xác nhận. Hết countdown MUST chỉ cảnh báo, không auto-complete/release; CLOSEOUT là direct phase được xác nhận.

#### Scenario: EXE-02-S1 Đến giờ rút kim vẫn giữ tài nguyên
- **GIVEN** G04 máy dự kiến hết 09:20 nhưng 09:22 chưa closeout
- **WHEN** xem board và start ca mới đè tài nguyên đó
- **THEN** có OVERDUE_CLOSEOUT +2 phút, bed/machine giữ actual busy và start mới bị từ chối

#### Scenario: EXE-02-S2 Hai người bấm cùng một bước
- **GIVEN** Leader và Practitioner chính chủ cùng complete một step
- **WHEN** hai command tới đồng thời
- **THEN** một state transition/audit execution được chốt, command còn lại nhận current snapshot sau auth và không nhân đôi usage

### Requirement: EXE-03 Vệ sinh và đếm buổi đúng kết quả

Bed SHALL CLEANING sau treatment hoặc interrupt-on-bed, ACTUAL hold giữ tới confirm đủ tối thiểu policy>=2 phút. Cleanup MUST giữ treatment_outcome và cộng course đúng một lần chỉ khi counted_in_course=true, chưa course_counted_at; không đổi bảo lưu thành hoàn tất bình thường.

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
- **WHEN** cleanup được chốt hai lần từ hai thiết bị
- **THEN** course thành3/10 một lần, session giữ outcome INTERRUPTED_COUNTED

### Requirement: EXE-04 Ngoại lệ giữa buổi giữ lịch sử

Leader/Admin SHALL xử lý swap máy, staff absent/handoff, thêm order hợp lệ và interrupt tính/bảo lưu. MUST khóa đủ resource/aggregate, revalidate qualification/availability/monitor/method/clinical authority, giữ actual history; chỉ replan chưa bắt đầu.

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

### Requirement: EXE-05 Mobile đúng người và preview riêng

Mobile SHALL chỉ cho Practitioner xem/complete assigned step hoặc monitored-bed actions được định nghĩa khi feature bật. MUST không cấp cleanup/whole-session finish, configuration hoặc report; Owner/Admin preview dùng read-only endpoint riêng và có audit.

#### Scenario: EXE-05-S1 Own step cập nhật Leader
- **GIVEN** Mobile bật, A có assigned CLOSEOUT G02
- **WHEN** A xác nhận own step
- **THEN** actor/performer được ghi đúng và Leader nhận invalidation để refetch trạng thái mới

#### Scenario: EXE-05-S2 Không mở việc người khác hoặc cleanup
- **GIVEN** A chỉ Practitioner và không phụ trách G05
- **WHEN** đọc self tasks hoặc gọi complete G05/confirm-cleanup
- **THEN** không nhận patient G05 và các lệnh ngoài scope bị403

#### Scenario: EXE-05-S3 Preview không giả nhân viên
- **GIVEN** Admin chọn preview A
- **WHEN** mở preview qua endpoint được cấp quyền
- **THEN** DTO có preview=true, chỉ đọc, không cấp cookie/actor A hoặc gửi lệnh nhân danh A

### Requirement: EXE-06 SSE khôi phục từ revision durable

UI SHALL subscribe-buffer-snapshot, dùng revision string, bỏ event cũ và refetch khi invalidation mới. Reconnect/restart MUST lấy snapshot; server DB revision heartbeat phát hiện commit chưa emit, stale UI không được báo resource rảnh hoặc cho thao tác với snapshot cũ.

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
