# Security, báo cáo Excel và vận hành

## ADDED Requirements

### Requirement: SEC-01 Session và thu hồi hiện hành

Hệ thống SHALL dùng Argon2id và PostgreSQL session cookie HttpOnly/Secure/SameSite=Lax, absolute10h/idle30m, rate-limit login cấu hình. Logout/disable/role change MUST có hiệu lực với request kế tiếp, không tin roles từ client hoặc chờ cookie hết hạn.

#### Scenario: SEC-01-S1 Khóa tài khoản đang mở
- **GIVEN** U1 có session hợp lệ
- **WHEN** Admin disable U1 rồi U1 gọi API
- **THEN** API401 và không thực hiện business action

#### Scenario: SEC-01-S2 Absolute TTL không bị heartbeat kéo dài
- **GIVEN** foreground heartbeat liên tục nhưng session tới absolute expiry
- **WHEN** dùng cookie cũ
- **THEN** yêu cầu đăng nhập lại, không gia hạn absolute TTL do heartbeat

### Requirement: SEC-02 Permission matrix và scope

Mọi API/Use Case SHALL dùng Backend permission matrix, hỗ trợ kiêm nhiệm. OWNER/ADMIN MUST không tự approve clinical; Practitioner own scope không gồm whole-session/cleanup. Denial ghi audit sau business rollback, không để partial clinical write.

#### Scenario: SEC-02-S1 Từ chối chỉnh chuyên môn vượt quyền
- **GIVEN** user chỉ FRONT_DESK hoặc TEAM_LEAD
- **WHEN** gọi approve policy/procedure/diagnosis code
- **THEN**403, không thay cấu hình và có UNAUTHORIZED_ATTEMPT audit

#### Scenario: SEC-02-S2 Admin kiêm chuyên môn
- **GIVEN** user ADMIN và MEDICAL_LEAD
- **WHEN** approve phiên bản hợp lệ
- **THEN** cho phép với clinical role recorded, giữ actor roles tại thời điểm thao tác

### Requirement: SEC-03 Audit bất biến và PII đúng mục đích

Runtime DB role SHALL chỉ INSERT/SELECT audit_logs, cấm UPDATE/DELETE/TRUNCATE/ALTER; trigger bổ sung bảo vệ. Export KPI SHALL pseudonymized. Excel thực hiện ngày chỉ được chứa patient/employee names và clinical reference allowlist theo permission riêng, không phone/birth-year/notes/secrets; mọi export có audit.

#### Scenario: SEC-03-S1 Audit từ chối sửa xóa
- **GIVEN** kết nối runtime role không sở hữu table/schema
- **WHEN** thử UPDATE/DELETE/TRUNCATE audit_logs
- **THEN** PostgreSQL từ chối và history giữ nguyên

#### Scenario: SEC-03-S2 Lễ tân không tải workbook có tên
- **GIVEN** user chỉ FRONT_DESK
- **WHEN** gọi daily Excel trực tiếp
- **THEN**403 không trả file hoặc dữ liệu định danh

### Requirement: SEC-04 Thu hồi stream đang mở

Server SHALL kiểm auth/scope trước send, registry đóng stream khi revoke/mobile-off/handoff sau commit, DB sweep<=1s kiểm expiry/revoke ngoài process. MUST không chỉ kiểm auth lúc connect rồi tiếp tục phát dữ liệu ngoài quyền.

#### Scenario: SEC-04-S1 Disable sau khi mở SSE
- **GIVEN** U1 đã mở stream hợp lệ
- **WHEN** Admin disable U1
- **THEN** stream bị đóng, không nhận invalidations/data tiếp theo và reconnect401

#### Scenario: SEC-04-S2 Tắt Mobile hoặc bàn giao
- **GIVEN** A đang mở self stream
- **WHEN** Mobile tắt hoặc step được handoff khỏi A
- **THEN** stream đóng/rescope đúng quyền, self snapshot không chứa việc đã rời scope

### Requirement: RPT-01 KPI có định nghĩa và nguồn lịch sử

Reports SHALL cung cấp BKPI-01..11 đúng verification contracts, W/timezone/sample/denominator/history/assumptions; denominator0 hoặc thiếu history hiển thị N/A. MUST tách actual/backfill/simulation, treatment end/cleanup và cận trên/best-found/validated schedule.

#### Scenario: RPT-01-S1 Không cộng simulation vào actual
- **GIVEN**60 phiên actual,3 backfill và2 simulation runs
- **WHEN** xem KPI ngày
- **THEN** simulation tách riêng, backfill được gắn nhãn và formulas có sample/source

#### Scenario: RPT-01-S2 Không suy availability lịch sử từ current duty
- **GIVEN** A đi làm sáng, nghỉ chiều, hiện OFF_DUTY
- **WHEN** xem staff utilization buổi sáng
- **THEN** denominator lấy duty timeline buổi sáng, không thành0 do trạng thái hiện tại

### Requirement: RPT-02 Excel thực hiện ngày theo actual participant

Hệ thống SHALL xuất XLSX thực theo ngày Việt Nam, grain procedureExecutionId+employeeId; gộp phases cùng người, tách người khác. Workbook có patient/employee/method/diagnosis snapshot và actual times/status/backfill, metadata/revision. MUST không lấy actor bấm hộ làm performer, không đếm participant rows thành method uses, không xuất formulas từ text đầu vào.

#### Scenario: RPT-02-S1 Một phương pháp có hai nhân viên
- **GIVEN** P1 E execution X1 do A setup/monitor và B closeout, M execution X2 do A, Leader L bấm hộ
- **WHEN** xuất Excel ngày
- **THEN**3 dòng X1-A/X1-B/X2-A, actual times/method/patient đúng; L không có dòng performer và usage method=2

#### Scenario: RPT-02-S2 Workbook rỗng và text đặc biệt
- **GIVEN** ngày không có executions hoặc tên chứa chuỗi bắt đầu dấu bằng
- **WHEN** xuất/đọc lại XLSX
- **THEN** ngày rỗng có header/metadata; tên là text cell, không formula hay link chạy tự động

### Requirement: OPS-01 Đóng gói và backfill đúng owner

Hệ thống SHALL có Compose dev/prod/restore-drill, Caddy HTTPS, logical pg_dump mã hóa, in A4 dự phòng. Backfill MUST thuộc clinical-operations, ghi historical actual/audit/reason và không tạo current ACTUAL holds hoặc tự đổi duty/resource hiện tại.

#### Scenario: OPS-01-S1 Nhập bù không chiếm giường hiện tại
- **GIVEN** đang vận hành bình thường và cần nhập ca hôm qua từ giấy
- **WHEN** user có quyền backfill ghi dữ liệu thật kèm reason
- **THEN** history/report có nhãn nhập bù, bed/duty hiện tại không đổi, guards tương lai được tính lại minh bạch

### Requirement: OPS-02 RPO bằng base backup và WAL thực

RPO mục tiêu<=15 phút SHALL dùng physical base backup và continuous encrypted off-host WAL với archive lag monitoring; pg_dump không là base để replay WAL. Restore drill MUST đo RTO mục tiêu<=30 phút trên profile, đối chiếu manifest26 bảng/data/audit/constraints và app smoke; chưa chạy giữ Not Run.

#### Scenario: OPS-02-S1 PITR tới transaction đã biết
- **GIVEN** base backup và chuỗi WAL đầy đủ có known transaction trước/sau mốc T
- **WHEN** restore isolated instance tới T
- **THEN** đối chiếu đúng trạng thái tại T,26 bảng/audit/constraints và ghi thời gian thực đo

#### Scenario: OPS-02-S2 Thiếu WAL hoặc khóa giải mã
- **GIVEN** archive chain có gap hoặc thiếu private key
- **WHEN** chạy restore drill
- **THEN** ghi Failed kèm phần thiếu, không tuyên bố RPO/RTO đạt từ logical dump thành công
