# Tiếp nhận, liệu trình, mã bệnh và eligibility phương pháp

## ADDED Requirements

### Requirement: INT-01 Tiếp nhận tối thiểu và CSV khởi tạo

Hệ thống SHALL tìm/tạo/cập nhật patient theo mã/tên/SĐT, chỉ lưu thông tin vận hành cần thiết; CSV mẫu có preview lỗi/trùng trước khi ghi. Patient identity MUST không đổi khi mở course mới để bypass usage history.

#### Scenario: INT-01-S1 Tái khám tìm đúng người bệnh
- **GIVEN** P1 có liệu trình ACTIVE 3/10 buổi
- **WHEN** Lễ tân tìm theo tên hoặc bốn số cuối điện thoại
- **THEN** thấy đúng patient identity, buổi tiếp theo 4/10 và eligibility thủ thuật từ lịch sử

### Requirement: INT-02 Đếm buổi exactly-once và bảo lưu

Course SHALL tăng đúng một buổi khi cleanup chốt kết quả NORMAL hoặc INTERRUPTED_COUNTED có counted_in_course=true và chưa course_counted_at. Bảo lưu hoặc rời queue MUST không tăng buổi; kết quả gián đoạn phải giữ sau cleanup.

#### Scenario: INT-02-S1 Rời queue không trừ buổi
- **GIVEN** P1 chờ buổi 2/10
- **WHEN** Lễ tân hủy chờ thành LEFT_WAITING
- **THEN** course vẫn 1/10

#### Scenario: INT-02-S2 Cleanup không cộng lại
- **GIVEN** phiên đã được cleanup và cộng đúng một buổi
- **WHEN** hai thiết bị gửi lại xác nhận cleanup
- **THEN** số buổi không tăng thêm và trả snapshot hiện hành sau kiểm tra quyền

### Requirement: INT-03 Khám đầu với course chưa xác định số buổi

Course PENDING_INITIAL_EXAM SHALL cho total_sessions NULL; không điền số buổi giả. Buổi đầu cần exam riêng hoặc clinical-verified external order; chuyển ACTIVE/QUEUED_FOR_BED MUST có gói/số buổi hợp lệ. Exam giữ ACTUAL desk/direct tới xác nhận, có đệm và không trùng người khám kiêm điều trị.

#### Scenario: INT-03-S1 Tiếp nhận trước khi biết số buổi
- **GIVEN** P1 tới lần đầu chưa có gói/số buổi hoặc y lệnh đã xác nhận
- **WHEN** Lễ tân check-in
- **THEN** course PENDING với total_sessions chưa xác định và visit WAITING_INITIAL_EXAM, không xếp giường

#### Scenario: INT-03-S2 Bàn khám bận
- **GIVEN** EXAM-01 đang khám P1 từ 07:35 tới dự kiến 07:40
- **WHEN** P2 tới lúc 07:36
- **THEN** P2 chờ khám, không chiếm desk hoặc xếp giường; 07:40 chỉ là ETA cho tới xác nhận xong

#### Scenario: INT-03-S3 Y lệnh ngoài đã được xác nhận
- **GIVEN** P3 có order source được clinical role xác nhận cùng gói/số buổi
- **WHEN** hoàn tất check-in
- **THEN** P3 QUEUED_FOR_BED không chiếm desk, vẫn qua diagnosis/method guards

### Requirement: INT-04 Intake gate độc lập giờ ca và duty từng người

OPEN SHALL nhận Walk-in theo thực tế; PAUSED chặn lượt mới nhưng tiếp tục queue/running. Thay đổi duty một nhân viên MUST không tự pause cả phòng khám; reference shift không tự close công việc.

#### Scenario: INT-04-S1 Pause vẫn phục vụ hết queue
- **GIVEN** 3 khách chờ và 5 khách đang điều trị
- **WHEN** Lễ tân PAUSED
- **THEN** không nhận mới nhưng tiếp tục 8 lượt hiện có với nhân viên đủ điều kiện

### Requirement: INT-05 Giới hạn 21 lần và quay lại sau đổi thủ thuật bảy ngày

Hệ thống SHALL đếm DISTINCT completed method executions theo patient/method, tối đa 21 trước khi chặn lần 22. Sau lần 21 cần một method khác hoàn tất và đủ 7*24h mới được quay lại với bộ đếm mới. MUST không reset do course/employee/rename/version, planned/skip hoặc chỉ chờ thời gian; backend kiểm lại và khóa patient chống race.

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

### Requirement: INT-06 Mã bệnh theo bệnh nhân và rà soát chuyên môn

Patient diagnosis SHALL có mã ACTIVE, clinical confirmer, reason/source/effective time và immutable visit snapshot. Sau 42 completed visits liên tiếp cùng primary code, lượt kế tiếp MUST có clinical review có nguồn/quyết định thật. Không tự đổi mã hoặc gợi ý mã để né kiểm tra bảo hiểm; thay đổi phản ánh tình trạng thực tế và giữ audit.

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
