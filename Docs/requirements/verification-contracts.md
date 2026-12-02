# Verification Contracts — Business KPI, Excel và NFR

| Thuộc tính | Giá trị |
| --- | --- |
| ID / phiên bản | VERIFY-CONTRACT-001 / v1.0, 01/12/2026 |
| Scope | Bổ sung thiết kế/AC cho MVP hiện hành và các yêu cầu mới DEC-PRODUCT-036..040 |
| Trạng thái | Proposed để chủ dự án review; không tự phê duyệt G2/G3/G4 hoặc ngưỡng Production |
| Execution | Toàn bộ functional/PG/Excel/performance/security/restore tests: Not Run |

## 1. Cửa sổ và nguồn dữ liệu

W=[from,to) theo Asia/Ho_Chi_Minh, chuyển sang UTC khi query. Ngày D là [D 00:00,D+1 00:00) địa phương; ca Sáng/Chiều là filter báo cáo, không chặn intake. Export/query chốt snapshot REPEATABLE READ READ ONLY và boardRevision string, generatedAt/inputHash/solverVersion nếu simulation. Trả số mẫu, filter, numerator/denominator, missing data và assumptions; denominator=0 hoặc thiếu timeline -> N/A, không thay 0.

Dữ liệu thực từ clinical public metrics/execution DTO; catalog public read ports trả resource/capability labels/availability timeline; IAM audit timeline cung cấp event schema allowlist. Không SQL join xuyên owner. Timeline khởi tạo bằng EMPLOYEE_CREATED/RESOURCE_CREATED, rồi DUTY_STATUS_CHANGED/RESOURCE_STATUS_CHANGED với effectiveAt/versions. Không suy lịch sử từ current status. ON_DUTY còn pending handoff vẫn có thể hoàn tất việc đang làm, nhưng không eligible nhận mới; ON_BREAK/OFF_DUTY không là available direct capacity. DRAINING bed chỉ tính phần còn phục vụ actual đang chạy.

Source facts: treatment end khác cleanup end; NORMAL end khi đủ required steps, kể cả còn AWAITING_CLEANUP. Interrupted/count-course tách riêng; backfill có nhãn và cột số lượng riêng trong tất cả totals. Simulation không vào actual. ACTUAL staff segment có work_ended_at tách buffer để tính direct productive time. Conflict/denied attempt audit ghi bằng tx riêng sau business rollback, dedup requestId; không đếm 409 bị retry cùng một command thành nhiều patient events.

## 2. BKPI-01..11

| ID / chỉ số | Định nghĩa và công thức | Nguồn / mẫu số / ví dụ chấp nhận |
| --- | --- | --- |
| BKPI-01 Lượt hoàn tất thực tế | COUNT DISTINCT session có outcome NORMAL và actual_treatment_end_at trong W, đủ phases; không đợi cleanup để đổi ngày ghi nhận. Báo riêng interrupted-counted/preserved và backfill. | Session/step actual; 2 normal +1 interrupted-counted -> normal=2, interrupted=1, không phải normal=3 |
| BKPI-02 Cận trên công suất theo giường | floor(availableBedMinutes / weightedBedMinutesPerSession), mix gói và policy snapshot explicit, gồm inter-procedure và cleanup min; chỉ là cận trên theo tổng thời lượng, chưa là lịch khả thi. | Availability timeline + catalog durations + mix input/hash. Không có mix/duration -> N/A; không tự dùng gói đủ 3 thủ thuật |
| BKPI-03 Cận trên theo nhân viên | floor(availableQualifiedTreatmentDirectMinutes / weightedDirectDemandPerSession), trừ exam commitments ở bác sĩ kiêm nhiệm; monitor cap/machine vẫn phải validator riêng. | Duty/qualification timeline + direct demand + exam; ghi giả định staffing/mix, không gọi là tối ưu được chứng minh |
| BKPI-04 Sử dụng giường | Union actual treatment-bed intervals clip W / available bed-minutes trong W *100%; không cộng reserved-before-start hoặc cleanup vào productive numerator. | Session actual start/end + availability; không đếm đôi Scenario B; thiếu actual end thì clip đến snapshot và gắn ongoing |
| BKPI-05 Sử dụng direct staff | Union actual hands-on intervals gồm exam clip W / available qualified ON_DUTY staff-minutes *100%. Không tính MACHINE_RUN monitor hoặc transition vào hands-on. | ACTUAL STAFF_DIRECT work_ended_at + audit segments; phân tách monitor load và transition riêng, không cộng thành direct |
| BKPI-06 Chờ giường trung bình | Mean(actual_started_at - queued_for_bed_at) cho các lượt bắt đầu trong W có đủ timestamps. Báo sample size và riêng pending/censored wait đến snapshot. | Visit/session actual; người chưa phục vụ không giả wait=0, không trộn exam wait vào bed wait |
| BKPI-07 Phút giường trống và vệ sinh | Tổng union READY/available intervals và CLEANING actual intervals clip W; trả hai giá trị và theo từng bed. | Bed state audit + actual_treatment_end_at/cleanup_confirmed_at; cleaning chưa xong clip snapshot, không tự tính chỉ 2 phút |
| BKPI-08 Phiên trễ và xung đột | Late=COUNT DISTINCT session có step actual end quá planned end + tolerance trong policy manifest; conflict=COUNT DISTINCT command/request identity có RESOURCE_CONFLICT. Hai giá trị riêng. | Step snapshot + rejection audit; không suy conflict từ session thành công hoặc đếm mỗi internal retry |
| BKPI-09 Rời hàng đợi | COUNT DISTINCT visits LEFT_WAITING có thời điểm chuyển trong W, tách trước/sau exam và reason. Không tính interrupted-on-bed. | Visit state audit; cancelled/reserved-after-contact phân loại đúng outcome |
| BKPI-10 Công suất theo gói/phương pháp | NORMAL completed sessions nhóm package snapshot; completed method count DISTINCT procedure_execution_id nhóm method snapshot; participant rows không tăng lượt. | Order/session/steps và actual, kể cả package/catalog đổi tên về sau; đủ 7 seed packages và mở rộng |
| BKPI-11 Năng suất biên mô phỏng | Delta completedWithinH và waitingCost khi thêm đúng 1 bed/machine/staff, cùng arrivals/seed/horizon/solver/policy/mix; phân biệt best-found/timeout/INFEASIBLE. | Paired simulation manifests, không suy quan hệ nhân quả từ lịch sử vận hành hoặc nhập kết quả simulation vào actual |

Cận trên BKPI-02/03 hiển thị label bound, assumptions và validator status, không bán như công suất bảo đảm. Với live actual numerator có ongoing, trình bày provisional/asOf; snapshot lịch sử không tự thay timestamp thật để khớp planned.

## 3. Excel thực hiện hằng ngày

Contract RPT-02, khác KPI aggregate export. Workbook `.xlsx`, sheet Executions và Metadata. File/HTTP MIME đúng; date/time local có timezone metadata, execution IDs dạng text. Không sử dụng CSV đổi đuôi thành xlsx.

Grain duy nhất: `(procedureExecutionId, employeeId)`. SETUP/RUN/CLOSEOUT của cùng execution và cùng người gộp một dòng, rolesPerformed tổng hợp, actualStartedAt=min segment start, actualEndedAt=max work end. Nếu một người phục vụ nhiều segments không liền nhau, metadata nêu start/end là khoảng bao và có tổng direct minutes riêng, không giả làm liên tục. Thay người giữa chừng giữ cả hai dòng. Monitor-only participant có role MONITOR, không thành direct time. Người bấm hộ không trở thành người phục vụ.

Cột: reportDate, patientCode, patientName, employeeCode, employeeName, methodCode, methodName, diagnosisCode, diagnosisName, actualStartedAt, actualEndedAt, rolesPerformed, actualDirectMinutes, sessionId, procedureExecutionId, executionStatus, isBackfill. Không phone, birth year, clinical notes hoặc secrets. Tên được xuất theo quyền reports:daily-execution:export; aggregate export vẫn pseudonymized. Labels employee/patient là as-of export snapshot; method/diagnosis theo snapshot lúc thực hiện, history IDs không đổi.

Chọn ngày theo method actualEndedAt địa phương; interrupted method có actual end được xuất nhãn INTERRUPTED, không tính completed usage. Chưa có end là ongoing, preview hiện riêng nhưng chưa đưa vào completed-day sheet. Dữ liệu rỗng có header, metadata rowCount=0. Limits config: max export rows seed 50000, vượt trả EXPORT_LIMIT_EXCEEDED và cho filter employee/method, không cắt im lặng. File 10000 rows là profile hiệu năng, không phải dữ liệu thật.

Text untrusted luôn string cell, không formula/hyperlink; thử các chuỗi bắt đầu =,+,-,@ và Unicode. Download audit ghi actor/filter/revision/rowCount/hash, không chép full bệnh nhân. Revoke permission trong lúc build phải chặn gửi file; no-store/cache private và filename an toàn. UI có loading/cancel/retry, không tải HTML lỗi mang đuôi xlsx.

Fixture XLSX-D01: patient P1, method E execution X1, A làm SETUP+MONITOR, B làm CLOSEOUT -> 2 dòng cùng X1. Patient P1 method M execution X2 do A -> 1 dòng. Tổng workbook 3 dòng; completed method count=2, không phải 3; người Leader L bấm hộ không có dòng performer. Thêm ngày giáp ranh UTC/local, interruption, backfill, rỗng, đổi tên catalog, Unicode và 50000-limit.

## 4. Giới hạn sử dụng thủ thuật và clinical diagnosis

Patient/method history không reset theo course, employee, package, procedure_version hoặc rename. Count DISTINCT completed procedure_execution_id kể từ lần reset hợp lệ, thêm active executions khi kiểm start để chống race. 21 được làm, lần 22 bị chặn. Sau lần thứ 21, lần hoàn tất thủ thuật khác đầu tiên bắt đầu mốc chờ; đủ 7*24h mới được chọn lại thủ thuật cũ với bộ đếm mới. Không alternate hoàn tất thì chưa có returnEligibleAt; chờ 7 ngày một mình hoặc đổi chỉ định chưa thực hiện không mở lại.

FIX-METHOD-01: P1 hoàn tất E lần thứ 21 lúc 01/12 09:00; hoàn tất M lúc 01/12 10:00 -> E bị khóa tới 08/12 10:00 Asia/Ho_Chi_Minh. 08/12 09:59:59 vẫn chặn; đúng 10:00 cho chọn/bắt đầu E và bộ đếm mới. Lịch sử E21 vẫn giữ. Cùng tên đổi version/employee/course không mở sớm. Khác bệnh nhân có count riêng. Một method nhiều participants/phases chỉ tăng 1. Backfill không xóa sự thật vi phạm; gắn review và tính lại eligibility tương lai có audit.

Diagnosis-code CRUD là danh mục clinical tối thiểu, không EMR/HIS. Chỉ mã ACTIVE được Medical Lead approve mới được clinical confirmer dùng. Patient diagnosis có source/reason/effective time; visit snapshot bất biến sau thực hiện. 42 completed consecutive visits cùng primary code -> clinical review trước lượt 43, đổi course không reset; interrupted/skipped/cancelled không giả completed, report ghi count basis. Reviewer xác nhận chẩn đoán thật và quyết định chăm sóc; nếu vẫn cùng bệnh ghi decision/reason/source, không buộc đổi mã sai thực tế. Không có thuật toán đảo mã để né kiểm tra bảo hiểm. Ngưỡng 21/7/42 là rule dự án, chưa có nguồn quy định bảo hiểm được xác minh; không tự kết luận claim được chấp nhận.

## 5. NFR profiles và kế hoạch kiểm tra

Tất cả ngưỡng dưới đây là Proposed, execution Not Run. Runtime exact patches/lockfile pin ở apply. Profile INT-01: Node24/PG18/Linux Docker, giới hạn 2vCPU/4GB cho app+DB, dataset synthetic 10000 patients/20000 visits, 7 seed packages, 9/12/30 beds và 6/8/20 staff giả; UTC storage, Asia/Ho_Chi_Minh display. Không là khuyến nghị staffing hoặc dữ liệu phòng khám.

| ID | Tiêu chí và profile | Test/evidence cần có |
| --- | --- | --- |
| NFR-01 Architecture/toolchain | strict TS, no forbidden imports cả shared/modules/aliases/reexports; npm ci từ lockfile, health ready PG18 thật | OC-01 commands và negative import fixture; không chỉ cấu hình rule rồi ghi pass |
| NFR-02 Transaction correctness | 50 synchronized contenders trên PG18 thật; no partial business write, max monitor không vượt cap, state mới được revalidate | Same resource; same employee khác bed và setup không overlap; đổi duty/qualifications/policy đua commit; rollback/idempotency/stale |
| NFR-03 Auth/RBAC/stream revoke | API hiện hành từ chối quyền sai; local process đóng stream ngay sau auth commit, DB sweep <=1s; session 10h/idle30m | Matrix positive/negative mọi endpoint, own scope, preview read-only, revoke/mobile-off/handoff trên stream đã mở, fake-clock expiry |
| NFR-04 SSE recovery | Heartbeat durable revision 5s; stale sau 10s không heartbeat; refetch thành công <=2s sau kết nối phục hồi trên INT-01 | Drop/reorder/duplicate events, subscribe-snapshot race, restart giữa commit/publish, slow consumer, self scope không leak |
| NFR-05 HTTP/search | INT-01, 20 actors/20 SSE, warmup2m + đo10m, snapshot/search p95<=1s, dispatch p95<=500ms khi không contention; báo count/error/conflict riêng | Worker busy/cancel test, event-loop lag p95<=50ms trong profile; watchdog không được ghi là proof không block |
| NFR-06 Data protection | No secrets trong source/bundle/log, field allowlist, CSRF/origin trên cookie mutations, export names đúng role | Canary giả, raw HTTP bypass UI, formula-like XLSX text cells, report cache/no-store, role revoked giữa export |
| NFR-07 Recovery | RPO<=15m với physical base+off-host WAL; RTO<=30m từ bắt đầu recovery tới app smoke trên dataset INT-01 | PITR trước/sau known transaction, archive lag/gap/missing key, restore isolated, đối chiếu 26 tables+data/audit/constraints; logical dump drill riêng |
| NFR-08 UI | Desktop1024x768/1440x900, mobile360x640/390x844; keyboard/focus/contrast/text state, >=48px action targets | Playwright/RTL + browser inspect, no audio/vibration/background assumptions, stale/duty/blocked method reasons |
| NFR-09 Clinical guards | Method21/7days boundaries và patient lock, diagnosis42 review/history; không auto-rotate codes | FIX-METHOD-01, multi-phase/multi-staff/multi-course, backfill, same patient concurrent start, clinical-confirmation permission |
| NFR-10 Excel | 10000 rows <=10s INT-01; memory peak được đo, cancel/limit đúng; no silent truncation | Đọc lại XLSX, 3-row grain fixture, empty/Unicode/local-midnight, wrong permission/revoke, type/PII kiểm tự động |

## 6. Review traceability

| Finding | Nơi sửa chính | Điều kiện xác minh khi apply |
| --- | --- | --- |
| RV-01 Monitor race | Backend 2.2, DSP-09, OC-04 tasks | NFR-02 different-bed/same-employee contention |
| RV-02 Overrun | DB3, Backend2.3, DSP-07 | Actual hold không nhả theo planned end, replan chưa bắt đầu |
| RV-03 Pending course | DB treatment_courses, INT-03 | Check-in không dummy total_sessions; ACTIVE bắt buộc total |
| RV-04 Permissions | Backend5/6, SEC-02, FE1 | Matrix exam/clinical/self cleanup/preview |
| RV-05 SSE revoke | Backend7, SEC-04 | Khóa user/mobile/handoff sau open stream |
| RV-06 UoW ownership | HLD3, Backend2.1, ADR foundation-0004 | Module-scoped contracts và backfill clinical |
| RV-07 DB consistency | DB2/4, CAT-02/05 | 26-table manifest, bed+machine exclusion, cleanup>=2 |
| RV-08 Stale checklists | OC-01 và OC-04 specs/design/tasks | AC readiness/Docker/boundaries; bỏ fake PG/EF/open-decision leftovers |
| RV-09 Migration order | DB4, OC-03 tasks | 031 exam-only -> 040 upgrade giữ exam history |
| RV-10 Objective/replay | Backend4, SIM-04/05 | Horizon/cohort/unserved cost/tie-break, deterministic candidate budget và worker watchdog |
| RV-11 KPI/exception AC | Mục2, EXE-04, RPT-01 | KPI fixtures + swap/handoff/amend/interrupt-count-preserve through cleanup |
| RV-12 SSE resync | Backend7, EXE-06 | Subscribe-buffer-snapshot và heartbeat revision recovery |
| RV-13 PITR | HLD5, OPS-02 | Physical base+continuous WAL, PITR drill measured |

Bản sửa tài liệu Addressed for Review khác Verified runtime. Chủ dự án review nội dung trước checkpoint/apply; không tự Accepted ADR mới, không commit/push/deploy. Nguồn kỹ thuật: [PostgreSQL range constraints](https://www.postgresql.org/docs/18/rangetypes.html#RANGETYPES-CONSTRAINT), [locking](https://www.postgresql.org/docs/18/explicit-locking.html), [PITR](https://www.postgresql.org/docs/18/continuous-archiving.html), [Node event loop](https://nodejs.org/en/learn/asynchronous-work/dont-block-the-event-loop).
