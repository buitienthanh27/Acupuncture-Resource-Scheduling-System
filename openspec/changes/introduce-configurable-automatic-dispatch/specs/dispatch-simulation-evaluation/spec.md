# Mô phỏng và đánh giá điều phối

## ADDED Requirements

### Requirement: SIM-01 Manifest và cửa sổ tái lập

Run SHALL ghi input hash/dataset/seed/solverVersion, horizon/cohort/mix, resources/qualification/duty và policy versions, guard history, candidate/time budgets. Dữ liệu giả MUST có nhãn, không ghi lịch thật hoặc trộn báo cáo actual. Ghi đủ phiên bản của gói, mã bệnh, khoảng kỹ năng và phạm vi duyệt cho dữ liệu giả được xét. Ghi mốc xét lại, chứng cứ người chính, người chuyển máy và lý do dừng.

#### Scenario: SIM-01-S1 So mở rộng resource
- **GIVEN** cùng arrivals/mix/seed/horizon, profile 9/12 beds và 6/8 staff giả
- **WHEN** xuất paired run manifests
- **THEN** biết đúng resource thay đổi, assumptions và validator status của từng run

### Requirement: SIM-02 Validator độc lập

Mọi candidate SHALL qua validator completeness/hard constraints gồm exam readiness, closeout, buffers, duty/qualification, actual occupancy, monitor cap và method guards trước score. Phương án điểm tốt nhưng sai MUST bị loại có lý do. Kiểm ca của lượt, chỉ định đầy đủ và quyết định từng lượt. Kiểm cả máy và người chuyển.

#### Scenario: SIM-02-S1 Lịch thiếu closeout hoặc vượt cap
- **GIVEN** candidate có throughput cao nhưng bỏ CLOSEOUT hoặc gán 4 giường cho người chỉ được duyệt 3
- **WHEN** validator độc lập chạy
- **THEN** trả INFEASIBLE cùng resource/window/rule, không đưa candidate vào lựa chọn commit

#### Scenario: SIM-02-S2 Lịch mô phỏng có quyền không phù hợp
- **GIVEN** nhân viên có quyền thiết lập nhưng chưa được duyệt giám sát hoặc chỉ định đang chờ rà
- **WHEN** kiểm lịch gán giám sát cho người này hoặc dùng phần đang giữ
- **THEN** loại phương án sai, không công bố là hợp lệ và không ghi đổi trạng thái thật

#### Scenario: SIM-02-S3 Không chọn lịch tăng giả số phục vụ
- **GIVEN** lịch giả định có một lượt cũ, một lượt thiếu chỉ định và một lượt dùng lại xác nhận trước đó sau mốc 42
- **WHEN** validator xét lịch trước khi chấm điểm
- **THEN** loại lịch và chỉ rõ lý do, không tăng số hoàn tất

#### Scenario: SIM-02-S4 Chuyển máy trùng giờ làm
- **GIVEN** ứng viên khóa máy một phút nhưng người chuyển đang dọn
- **WHEN** kiểm lịch trước so điểm
- **THEN** loại ứng viên do trùng STAFF_DIRECT, không cộng năng suất giả

### Requirement: SIM-03 Công suất và marginal productivity

Simulation SHALL báo completedWithinH, drain-end riêng, mix/package/method counts, utilization, served/pending wait, cleanup và năng suất biên theo BKPI contracts. Denominator0 MUST N/A; không gọi bound/heuristic là công suất được bảo đảm.

#### Scenario: SIM-03-S1 Thêm đúng một staff
- **GIVEN** hai run cùng manifest trừ staff 6 thành7
- **WHEN** so sánh
- **THEN** báo delta completedWithinH/waitingCost và validator status, không cộng simulation vào actual

#### Scenario: SIM-03-S2 Không ghép phút dư giữa các ca
- **GIVEN** 9 giường sẵn sàng trọn hai ca 240 và 210 phút, mọi lượt dùng giường đúng 30 phút chưa gồm dọn 2 phút
- **WHEN** tính cận theo giường cho từng ca
- **THEN** cận là 9 × (7 + 6) = 117, nếu 30 phút đã gồm dọn thì cận là 135, chưa chứng minh số thực phục vụ

### Requirement: SIM-04 Deterministic budget và watchdog

Domain SHALL duyệt ổn định với max_candidate_evaluations, seed/solverVersion và không clock ngầm. Wall watchdog MUST ở worker adapter, có cancel; timeout ghi exploredCount/best-found và không giả deterministic completion/optimality. Không có nghiệm hợp lệ thì không commit. Kết quả mô phỏng không gọi lệnh ghi điều phối kể cả khi Auto đang bật.

#### Scenario: SIM-04-S1 Replay candidate budget
- **GIVEN** cùng manifest và candidate budget, không bị wall watchdog
- **WHEN** chạy hai lần
- **THEN** lịch, score, exploredCount và canonical tie-break giống nhau

#### Scenario: SIM-04-S2 Wall timeout
- **GIVEN** worker chạm wall budget sau khi có một nghiệm validated
- **WHEN** trả run
- **THEN** ghi BEST_FOUND_TIME_LIMIT/exploredCount, không tuyên bố global optimal và API/SSE vẫn phục vụ

### Requirement: SIM-05 Hàm mục tiêu có cohort và unserved cost

Validator SHALL loại lịch vượt sai DSP-13 trước khi so completedWithinH, waitingCost gồm người chưa phục vụ, nhóm lịch sử và tải theo phiên bản DSP-18 rồi canonical IDs. Continuity tính theo patient trong tập người có lịch trống. MUST giữ cùng cohort, horizon và các quyền ngoại lệ thực có, không tự giả lập duyệt vượt để tăng điểm. Bảo vệ mốc bắt đầu người trước, xét đồng thời nhiều giường trước ưu tiên người cũ.

> Bản một máy. OC-07 đồng bộ thứ tự so với POS-19 khi mô phỏng.

#### Scenario: SIM-05-S1 Continuity chỉ trong nhóm cùng availability
- **GIVEN** đang ưu tiên người từng phục vụ (CONTINUITY), hai phương án có cùng mốc sớm nhất, throughput và wait; A khớp previous primary còn B không
- **WHEN** ranking
- **THEN** ưu tiên A, nhưng không thêm phương án chờ previous staff đang bận thay người đang rảnh

#### Scenario: SIM-05-S2 Không bỏ khách chưa phục vụ khỏi wait
- **GIVEN** C có P1/P2, P2 chưa được start trước H.end
- **WHEN** tính waitingCost
- **THEN** P2 vẫn đóng góp wait tới H.end và được báo pending, không gán wait0 hoặc xóa khỏi cohort

#### Scenario: SIM-05-S3 Không tối ưu bằng cách vượt lượt
- **GIVEN** cùng một giường còn 45 phút, người đầu cần 45 phút, hai người sau mỗi người 22 phút và tất cả đều sẵn sàng
- **WHEN** so lịch một lượt đầu với lịch hai lượt sau không có ngoại lệ
- **THEN** validator loại lịch vượt người đầu, mô phỏng không ghi lượt vượt vào dữ liệu thực

#### Scenario: SIM-05-S4 Ghép hai người và hai giường
- **GIVEN** người cũ của P1 là người duy nhất đủ kỹ năng cho P2, P1 có người khác rảnh cùng giờ
- **WHEN** so lịch chỉ phục vụ một khách với lịch phục vụ cả hai ngay
- **THEN** chọn lịch hai khách cùng bắt đầu, không ghi vượt và không trì hoãn P1

#### Scenario: SIM-05-S5 Đối chiếu trước sau cấu hình
- **GIVEN** cùng dữ liệu hàng chờ, mốc thời gian và ngân sách tìm kiếm, một bản thay số giường hoặc đổi từ CONTINUITY sang BALANCE_LOAD có phiên bản
- **WHEN** chạy so sánh từng thay đổi riêng
- **THEN** báo số lượt kịp, thời gian chờ, tải từng người và nguyên nhân chưa xếp kèm phiên bản, áp đúng thứ tự từng bản theo DSP-18, không ghi vào lịch thật hay đổi cấu hình tại quầy
