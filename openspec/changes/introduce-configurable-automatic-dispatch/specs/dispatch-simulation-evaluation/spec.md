# Mô phỏng và đánh giá điều phối

## ADDED Requirements

### Requirement: SIM-01 Manifest và cửa sổ tái lập

Run SHALL ghi input hash/dataset/seed/solverVersion, horizon/cohort/mix, resources/qualification/duty và policy versions, guard history, candidate/time budgets. Dữ liệu giả MUST có nhãn, không ghi lịch thật hoặc trộn báo cáo actual.

#### Scenario: SIM-01-S1 So mở rộng resource
- **GIVEN** cùng arrivals/mix/seed/horizon, profile 9/12 beds và 6/8 staff giả
- **WHEN** xuất paired run manifests
- **THEN** biết đúng resource thay đổi, assumptions và validator status của từng run

### Requirement: SIM-02 Validator độc lập

Mọi candidate SHALL qua validator completeness/hard constraints gồm exam readiness, closeout, buffers, duty/qualification, actual occupancy, monitor cap và method guards trước score. Phương án điểm tốt nhưng sai MUST bị loại có lý do.

#### Scenario: SIM-02-S1 Lịch thiếu closeout hoặc vượt cap
- **GIVEN** candidate có throughput cao nhưng bỏ CLOSEOUT hoặc monitor4/cap3
- **WHEN** validator độc lập chạy
- **THEN** trả INFEASIBLE cùng resource/window/rule, không đưa candidate vào lựa chọn commit

### Requirement: SIM-03 Công suất và marginal productivity

Simulation SHALL báo completedWithinH, drain-end riêng, mix/package/method counts, utilization, served/pending wait, cleanup và năng suất biên theo BKPI contracts. Denominator0 MUST N/A; không gọi bound/heuristic là công suất được bảo đảm.

#### Scenario: SIM-03-S1 Thêm đúng một staff
- **GIVEN** hai run cùng manifest trừ staff 6 thành7
- **WHEN** so sánh
- **THEN** báo delta completedWithinH/waitingCost và validator status, không cộng simulation vào actual

### Requirement: SIM-04 Deterministic budget và watchdog

Domain SHALL duyệt ổn định với max_candidate_evaluations, seed/solverVersion và không clock ngầm. Wall watchdog MUST ở worker adapter, có cancel; timeout ghi exploredCount/best-found và không giả deterministic completion/optimality. Không có nghiệm hợp lệ thì không commit.

#### Scenario: SIM-04-S1 Replay candidate budget
- **GIVEN** cùng manifest và candidate budget, không bị wall watchdog
- **WHEN** chạy hai lần
- **THEN** lịch, score, exploredCount và canonical tie-break giống nhau

#### Scenario: SIM-04-S2 Wall timeout
- **GIVEN** worker chạm wall budget sau khi có một nghiệm validated
- **WHEN** trả run
- **THEN** ghi BEST_FOUND_TIME_LIMIT/exploredCount, không tuyên bố global optimal và API/SSE vẫn phục vụ

### Requirement: SIM-05 Hàm mục tiêu có cohort và unserved cost

Ranking SHALL theo Backend horizon/cohort tuple: completedWithinH trước, waitingCost mọi khách kể cả chưa phục vụ, rồi priorServiceMatches/previousPrimaryMatches/cohesion/load và canonical IDs, mỗi continuity metric đếm patient chứ không đếm staff rows. Availability-before-continuity MUST được áp trước ranking; không đổi cohort/horizon giữa candidates để làm đẹp score.

#### Scenario: SIM-05-S1 Continuity chỉ trong nhóm cùng availability
- **GIVEN** hai phương án có cùng mốc sớm nhất, throughput và wait; A khớp previous primary còn B không
- **WHEN** ranking
- **THEN** ưu tiên A, nhưng không thêm phương án chờ previous staff đang bận thay người đang rảnh

#### Scenario: SIM-05-S2 Không bỏ khách chưa phục vụ khỏi wait
- **GIVEN** C có P1/P2, P2 chưa được start trước H.end
- **WHEN** tính waitingCost
- **THEN** P2 vẫn đóng góp wait tới H.end và được báo pending, không gán wait0 hoặc xóa khỏi cohort
