# Verification Contracts — Business KPI, Excel và NFR

**[OC-07 · 28/12/2026](../process/oc07-gates-local.md)** · Web thay cấu hình máy Windows cho đợt đầu. 34C và LAN-06-S3 yêu cầu xác định trước luồng, dữ liệu, tiêu chí an toàn. Dùng lần thăm dò để đề xuất p95 theo từng API, SSE, che dữ liệu và thời gian người dùng. Chỉ kết luận từ lần chạy độc lập sau khi duyệt ngưỡng và tải. Ghi số mẫu, lỗi, bộ nhớ, lần đầu, lặp, ca đông và đang sao lưu. Giữ riêng RPO 15 phút, RTO 30 phút đến khi đối chiếu an toàn.

> **OC-07 · đề xuất 22/12/2026**. [Bộ ca bổ sung](oc07-decisions.md) dùng BKPI-01, 04, 06 cũ và thêm kiểm tra theo POS-19–31. Kiểm cùng mốc cập nhật, 55 lượt / 50 người / 45 buổi, 10 chờ / 4 sẵn sàng, 15 phút trung bình / 38 phút còn chờ và 82% trong ngày / 7 trên 9 tức thời. Đối soát tổng đã xác định bằng đã phân bổ cộng chưa phân bổ, thống kê thiếu giá riêng. Bản xuất vận hành và bản giá trị khác đơn vị dòng. LAN-01–06 yêu cầu máy tách biệt, đo commit tới hiển thị, thu hồi, mất mạng, gửi lặp và phục hồi trên tải được duyệt. Đặt ngưỡng trước chạy. NFR, UAT và release của web từ xa đều Not Run. Riêng OC-07, [LAN-05-S6/S7](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md) thay phạm vi lưu định kỳ tại VPS bằng hai bản gần nhất đã kiểm. Thử mất cả VPS tách biệt, chưa xác minh RPO/RTO từ cron hằng ngày.

> **[Kiểm bổ sung Điều phối](oc07-dispatch-review.md) · Not Run.** Với dữ liệu giả, so năm nhóm cùng thời điểm và nhóm phân ngay. Hai trạm duyệt ba lượt, một người mất điều kiện hoặc người hướng dẫn vừa bàn giao thì không ghi một phần. Thử đổi chế độ sau thu hồi quyền. So 22 phút đủ gói 17 phút với hai khe rời và mục tiêu 30 phút. Tăng ca hai lần, từ chối người thiếu giờ cá nhân bao phủ cả đệm. Kiểm giữ lượt khi đổi trục và phòng.
>
> **[Kiểm pha và nhân sự](configurable-dispatch.md#kết-hợp-theo-loại-bệnh-chính) · Đã kiểm một phần.** [Kết quả 2.30](../process/evidence/oc07-overlap.md) gồm nhóm chính, phiên bản, chèn vừa đủ và thiếu một phút, mất giám sát, trùng trực tiếp, máy tạm dừng và bàn giao. Đã so một người đủ điều kiện, người dự phòng và tuần tự. Còn kiểm bác sĩ đang khám không nhận bước Kéo trùng giờ, tranh chấp hai trạm, đối chiếu đầy đủ một buổi sau dọn và màn hình nghiệp vụ. Xem [việc 2.30–8.25 theo từng nhóm](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md).

| Thuộc tính | Giá trị |
| --- | --- |
| ID / phiên bản | VERIFY-CONTRACT-001 / v1.9, 17/12/2026 |
| Scope | Bổ sung thiết kế/AC cho MVP hiện hành và các yêu cầu mới DEC-PRODUCT-036..050 |
| Trạng thái | Review từng phần; targets tải/recovery, bảo trì, nhiều phiên, timeout, mật khẩu tạm, lưu hồ sơ/backup và monitoring đã chốt theo từng lượt; không tự phê duyệt toàn bộ profile/G2/G3/G4 |
| Execution | [OC-05 tại máy](../process/evidence/oc05-final-2026-12-18.md) · [Kiểm thử Excel, phiên và phép tính KPI OC-06](../process/evidence/oc06-reporting-2026-12-18.md). Phạm vi ngoài bằng chứng, bao gồm toàn bộ profile tải và phục hồi máy khách, vẫn Not Run |

## 1. Cửa sổ và nguồn dữ liệu

W=[from,to) theo Asia/Ho_Chi_Minh, chuyển sang UTC khi query. Ngày D là [D 00:00,D+1 00:00) địa phương; ca Sáng/Chiều vừa lọc báo cáo vừa xác định dated operating window/cutoff theo DEC-PRODUCT-041; actual quá giờ vẫn ghi đúng sự thật. Export/query chốt snapshot REPEATABLE READ READ ONLY và recoveryEpoch/boardRevision string, generatedAt/inputHash/solverVersion nếu simulation. Trả số mẫu, filter, numerator/denominator, missing data và assumptions; denominator=0 hoặc thiếu timeline -> N/A, không thay 0.

Dữ liệu thực từ clinical public metrics/execution DTO; catalog public read ports trả resource/capability labels/availability timeline; IAM audit timeline cung cấp event schema allowlist. Không SQL join xuyên owner. Timeline khởi tạo bằng EMPLOYEE_CREATED/RESOURCE_CREATED, rồi DUTY_STATUS_CHANGED/RESOURCE_STATUS_CHANGED với effectiveAt/versions. Không suy lịch sử từ current status. ON_DUTY còn pending handoff vẫn có thể hoàn tất việc đang làm, nhưng không eligible nhận mới; ON_BREAK/OFF_DUTY không là available direct capacity. DRAINING bed chỉ tính phần còn phục vụ actual đang chạy.

Source facts: treatment end khác cleanup end; NORMAL end khi đủ required steps, kể cả còn AWAITING_CLEANUP. Interrupted/count-course tách riêng; backfill có nhãn và cột số lượng riêng trong tất cả totals. Simulation không vào actual. ACTUAL staff segment có work_ended_at tách buffer để tính direct productive time. Conflict/denied attempt audit ghi bằng tx riêng sau business rollback, dedup requestId; không đếm 409 bị retry cùng một command thành nhiều patient events.

## 2. BKPI-01..11

| ID / chỉ số | Định nghĩa và công thức | Nguồn / mẫu số / ví dụ chấp nhận |
| --- | --- | --- |
| BKPI-01 Lượt hoàn tất thực tế | COUNT DISTINCT session có outcome NORMAL và actual_treatment_end_at trong W, đủ phases; không đợi cleanup để đổi ngày ghi nhận. Báo riêng interrupted-counted/preserved và backfill. | Session/step actual; 2 normal +1 interrupted-counted -> normal=2, interrupted=1, không phải normal=3 |
| BKPI-02 Cận trên công suất theo giường | Với chu kỳ đồng nhất d, cộng floor(phút khả dụng liên tục / d) riêng từng giường và từng khoảng trong ca. Nếu hỗn hợp, chỉ dùng floor(tổng phút giường / thời lượng giường bình quân) làm cận gộp khi cơ cấu cố định và thời lượng tối thiểu có căn cứ. | Timeline giường, phiên bản định mức, cơ cấu và giả định về đệm. Thiếu dữ liệu thì N/A. Không dùng cận gộp để cam kết số lượt. |
| BKPI-03 Cận trên theo nhân viên | Với cơ cấu cố định, chia tổng phút khả dụng đủ năng lực sau khi trừ khám cho nhu cầu phút nhân viên tối thiểu bình quân rồi lấy phần nguyên. Nhu cầu gồm trực tiếp và hợp các khoảng dọn/chuyển việc, mỗi phút trên một người chỉ tính một lần. | Lịch trực, năng lực, cơ cấu và giả định phân việc. Kiểm riêng đỉnh tải theo trần được duyệt của từng người, các máy và giường. |
| BKPI-04 Sử dụng giường | Union actual treatment-bed intervals clip W / available bed-minutes trong W *100%; không cộng reserved-before-start hoặc cleanup vào productive numerator. | Đoạn điều trị thực theo từng BED, loại thời gian dọn và chuyển + availability; không đếm đôi Scenario B; thiếu actual end thì clip đến snapshot và gắn ongoing |
| BKPI-05 Sử dụng direct staff | Union actual hands-on intervals gồm exam clip W / available qualified ON_DUTY staff-minutes *100%. Không tính MACHINE_RUN monitor hoặc chuyển việc, di chuyển máy hoặc dọn vào hands-on. | ACTUAL STAFF_DIRECT work_ended_at + audit segments; phân tách monitor load và transition riêng, không cộng thành direct |
| BKPI-06 Chờ giường trung bình | Mean(actual_started_at - queued_for_bed_at) cho các lượt bắt đầu trong W có đủ timestamps. Báo sample size và riêng pending/censored wait đến snapshot. | Giữ queued_for_bed_at khi tạm vắng, báo riêng đoạn vắng. người chưa phục vụ không giả wait=0, không trộn exam wait vào bed wait |
| BKPI-07 Phút giường trống và vệ sinh | Tính riêng hợp khoảng READY khả dụng và thời gian dọn thực trong W, theo giường. Tách chờ dọn, không cộng vào READY hoặc thời gian dọn thực. | Audit trạng thái và bed_vacated_at, cleanup_started_at, cleanup_confirmed_at từng đoạn. Trừ khoảng ngừng có ghi nhận, giới hạn mốc mở ở thời điểm chụp. |
| BKPI-08 Phiên trễ và xung đột | Late=COUNT DISTINCT session có step actual end quá planned end + tolerance trong policy manifest; conflict=COUNT DISTINCT command/request identity có RESOURCE_CONFLICT. Hai giá trị riêng. | Step snapshot + rejection audit; không suy conflict từ session thành công hoặc đếm mỗi internal retry |
| BKPI-09 Rời hàng đợi | COUNT DISTINCT visits LEFT_WAITING có thời điểm chuyển trong W, tách trước/sau exam và reason. Loại tạm vắng và interrupted-on-bed. | Visit state audit; cancelled/reserved-after-contact phân loại đúng outcome |
| BKPI-10 Công suất theo gói/phương pháp | NORMAL completed sessions nhóm package snapshot; completed method count DISTINCT procedure_execution_id nhóm method snapshot; participant rows không tăng lượt. | Order/session/steps và actual, kể cả package/catalog đổi tên về sau; đủ 7 seed packages và mở rộng |
| BKPI-11 Năng suất biên mô phỏng | Delta completedWithinH và waitingCost khi thêm đúng 1 bed/machine/staff, cùng thứ tự ưu tiên DSP-13, arrivals/seed/horizon/solver/policy/mix; phân biệt best-found/timeout/INFEASIBLE. | Paired simulation manifests, không suy quan hệ nhân quả từ lịch sử vận hành hoặc nhập kết quả simulation vào actual |

Cận trên BKPI-02/03 hiển thị label bound, assumptions và validator status, không bán như công suất bảo đảm. Với live actual numerator có ongoing, trình bày provisional/asOf; snapshot lịch sử không tự thay timestamp thật để khớp planned.

### 2.1. Đối chiếu điều phối câu 35–42

Các ca sau là tiêu chí nghiệm thu, trạng thái **Not Run**. Không thay kết quả đo thực tế.

| Tình huống | Kết quả cần kiểm | Spec |
|---|---|---|
| Một người làm hai thủ thuật tuần tự từ 08:00, Điện châm rồi Cứu, không chờ | 27 + 1 + 15 + 2 = 45 phút. Giữ người dọn và giường tới xác nhận từ 08:45. Không cộng thêm đệm cuối. | CAT-04-S3, DSP-04-S2/Cloudinary, EXE-03-S4 |
| 9 giường, hai ca 240 và 210 phút, không nghỉ hay thiếu nguồn lực | 30 phút chưa dọn và 2 phút dọn cho cận 9 × (7 + 6) = 117. Nếu 30 phút gồm dọn thì 9 × (8 + 7) = 135. Không ghép phút dư qua ca hoặc giường. | SIM-03-S2 |
| A đang 1/1, B đang 1/3, C chưa duyệt. Hạ trần trong khi có việc | Chỉ B còn tải trước khi thay đổi. Không tự nhả việc thực tế, cảnh báo nếu quá tải và kiểm lại lịch chưa chạy. | CAT-03-S2/Cloudinary, DSP-09-S3 |
| Còn 45 phút và một giường, ba nhu cầu 45/22/22 phút, đủ điều kiện | Chọn người đầu trong Auto, Recommend, gán tay không ngoại lệ, dự báo và mô phỏng. | DSP-13-S1, SIM-05-S3 |
| Hai lượt sau đi trước có lý do, thử lại lệnh hoặc xem dự báo | Cảnh báo đúng lúc lần thứ hai hoặc phút 30, tùy điều kiện đến trước. Không đếm lặp, không phụ thuộc SSE. | DSP-13-S2..S4, DSP-14-S1/S2 |
| Chờ 08:00, tạm vắng 08:10–08:20, bắt đầu 08:35 | Cùng visit, 35 phút chờ theo mốc gốc, nêu riêng 10 phút vắng, không cộng rời hàng hoặc khôi phục giữ chỗ cũ. | INT-09, RPT-01-S3 |
| Máy đang bận, y lệnh không cho đổi thứ tự | FIXED dù gói cho phép đảo. Cần duyệt riêng nếu có làm đồng thời. | INT-03-S4, DSP-03-S2/Cloudinary |
| Máy hỏng hết máy thay, giường hỏng hoặc nhân viên giám sát vắng đột xuất | Báo hai vai trò. Không tự giả có người thay. Chuyển đã duyệt giữ lịch sử giường, cùng session/execution, không nhân đôi Excel, usage hoặc buổi. Đích đổi trạng thái thì không chuyển. | EXE-07, SEC-02-S3, RPT-02-S3 |

## 3. Excel thực hiện hằng ngày

Contract RPT-02, khác KPI aggregate export. Workbook `.xlsx`, sheet Executions và Metadata. File/HTTP MIME đúng; date/time local có timezone metadata, execution IDs dạng text. Không sử dụng CSV đổi đuôi thành xlsx.

Grain duy nhất: `(procedureExecutionId, employeeId)`. SETUP/RUN/CLOSEOUT của cùng execution và cùng người gộp một dòng, rolesPerformed tổng hợp, actualStartedAt=min segment start, actualEndedAt=max work end. Nếu một người phục vụ nhiều segments không liền nhau, metadata nêu start/end là khoảng bao và có tổng direct minutes riêng, không giả làm liên tục. Thay người giữa chừng giữ cả hai dòng. Monitor-only participant có role MONITOR, không thành direct time. Người bấm hộ không trở thành người phục vụ.
Các đoạn cùng execution và nhân viên ở các giường khác nhau vẫn gộp. Vệ sinh, xác nhận bàn giao và khoảng mất giám sát không sinh dòng chuyên môn hoặc tăng usage. Dùng bản thực hiện hiệu lực sau đính chính, không tính thời gian máy ngừng là thời gian chạy. Kiểm lại cả ngày cũ và mới khi sửa giờ qua nửa đêm.

Với INT-10, mẫu v1 cung cấp mốc giờ của thủ thuật. Xuất hai mốc này và ghi rõ phạm vi trong metadata, đặt isBackfill. Nếu không có thời gian riêng của từng người, để trống actualDirectMinutes. Kiểm một lần có hai người sinh hai dòng, một lần dùng và không nhân đôi thời gian lao động.

Cột: reportDate, patientCode, patientName, employeeCode, employeeName, methodCode, methodName, diagnosisCode, diagnosisName, actualStartedAt, actualEndedAt, rolesPerformed, actualDirectMinutes, sessionId, procedureExecutionId, executionStatus, isBackfill. Không phone, birth year, clinical notes hoặc secrets. Tên được xuất theo quyền reports:daily-execution:export; aggregate export vẫn pseudonymized. Labels employee/patient là as-of export snapshot; method/diagnosis theo snapshot lúc thực hiện, history IDs không đổi.

Chọn ngày theo method actualEndedAt địa phương; interrupted method có actual end được xuất nhãn INTERRUPTED, không tính completed usage. Chưa có end là ongoing, preview hiện riêng nhưng chưa đưa vào completed-day sheet. Dữ liệu rỗng có header, metadata rowCount=0. Limits config: max export rows seed 50000, vượt trả EXPORT_LIMIT_EXCEEDED và cho filter employee/method, không cắt im lặng. File 10000 rows là profile hiệu năng, không phải dữ liệu thật.

Text untrusted luôn string cell, không formula/hyperlink; thử các chuỗi bắt đầu =,+,-,@ và Unicode. Download audit ghi actor/filter/revision/rowCount/hash, không chép full bệnh nhân. Revoke permission trong lúc build phải chặn gửi file; no-store/cache private và filename an toàn. UI có loading/cancel/retry, không tải HTML lỗi mang đuôi xlsx.

Fixture XLSX-D01: patient P1, method E execution X1, A làm SETUP+MONITOR, B làm CLOSEOUT -> 2 dòng cùng X1. Patient P1 method M execution X2 do A -> 1 dòng. Tổng workbook 3 dòng; completed method count=2, không phải 3; người Leader L bấm hộ không có dòng performer. Thêm ngày giáp ranh UTC/local, interruption, backfill, rỗng, đổi tên catalog, Unicode và 50000-limit.

## 4. Giới hạn sử dụng thủ thuật và clinical diagnosis

L, D, R lấy theo chính sách đã duyệt. Các ví dụ sau dùng bộ khởi tạo 21/7/42. Patient/method history không reset theo course, employee, package, procedure_version hoặc rename. Count DISTINCT completed procedure_execution_id kể từ lần reset hợp lệ, thêm active executions khi kiểm start để chống race. 21 được làm, lần 22 bị chặn. Sau lần thứ 21, lần hoàn tất thủ thuật khác đầu tiên bắt đầu mốc chờ; đủ 7*24h mới được chọn lại thủ thuật cũ với bộ đếm mới. Không alternate hoàn tất thì chưa có returnEligibleAt; chờ 7 ngày một mình hoặc đổi chỉ định chưa thực hiện không mở lại.

FIX-METHOD-01: P1 hoàn tất E lần thứ 21 lúc 01/12 09:00; hoàn tất M lúc 01/12 10:00 -> E bị khóa tới 08/12 10:00 Asia/Ho_Chi_Minh. 08/12 09:59:59 vẫn chặn; đúng 10:00 cho chọn/bắt đầu E và bộ đếm mới. Lịch sử E21 vẫn giữ. Cùng tên đổi version/employee/course không mở sớm. Khác bệnh nhân có count riêng. Một method nhiều participants/phases chỉ tăng 1. Backfill không xóa sự thật vi phạm; gắn review và tính lại eligibility tương lai có audit.

Diagnosis-code CRUD là danh mục clinical tối thiểu, không EMR/HIS. Chỉ mã ACTIVE được Owner/Admin approve mới được chọn cho chỉ định mới. Patient diagnosis có source/reason/effective time; visit snapshot bất biến sau thực hiện. 42 completed consecutive visits cùng primary code -> clinical review riêng trước lượt 43, 44 và từng lượt tiếp theo còn đủ ngưỡng, đổi course không reset; interrupted/skipped/cancelled không giả completed, report ghi count basis. Reviewer xác nhận chẩn đoán thật và quyết định chăm sóc; nếu vẫn cùng bệnh ghi decision/reason/source, không buộc đổi mã sai thực tế. Không có thuật toán đảo mã để né kiểm tra bảo hiểm. Ngưỡng 21/7/42 là rule dự án, chưa có nguồn quy định bảo hiểm được xác minh; không tự kết luận claim được chấp nhận.

### Kiểm tra quyết định [67A–74A](../process/records.md#arch-review-q67-q74-20261216) · Not Run

| Truy vết | Đầu vào và hành động | Kết quả phải quan sát |
|---|---|---|
| 67A · DSP-05, SEC-02 | Sau dừng bất thường, gọi tiếp tục khi phiên đã bị thu hồi, sau đó bằng Điều phối viên có phiên hợp lệ | Lần đầu bị từ chối. Lần sau ghi người xác nhận và chỉ gỡ chặn do sự cố. Không vượt phục hồi hoặc gán theo kết quả cũ. |
| 68A–69A · CAT-03, DSP-01 | Hai lệnh cấp kỳ chồng nhau. Bước giám sát đi qua lúc hết hạn, có hoặc thiếu kỳ nối tiếp | Chống chồng trong DB. Kỳ nối tiếp phải có cùng kỹ năng cần thiết, không được hở. Bận hoặc vượt trần vẫn bị loại. |
| 70A · CAT-04/07, INT-06 | V1 đang dùng, V2 nháp, hai người cùng công bố. Đọc lại lượt V1 sau đổi tên mã | Tối đa một ACTIVE mỗi mã, không mất V1 khi rollback, lịch sử đúng bản, chuỗi 42 không bị tách. |
| 71A–72A · INT-11, DSP-02, EXE-04 | Rút thủ thuật sau gợi ý hoặc sau giữ chỗ. Sửa mục độc lập, cặp phối hợp và mục không rõ phụ thuộc | Chặn ghi hoặc bắt đầu phần mất hiệu lực. Duyệt lại đúng phạm vi hoặc toàn bộ khi chưa rõ. Không mất việc đã làm, tự dừng hay tự nhả giường. |
| 73A–74A · FND-06/11, INT-03/10, DSP-06 | Kiểm ranh giới pg, ghép A với bản của B qua JSON và ghi bước sai cặp trực tiếp trên PG18 thử | Cổng catalog từ chối cặp sai. FK ghép chặn ghi trực tiếp. Không ghi dở, kiểm cả đường nhập lịch sử. |

### Kiểm tra quyết định [75A–82A](../process/records.md#arch-review-q75-q82-20261216) · Not Run

| Truy vết | Tình huống | Kết quả cần quan sát |
|---|---|---|
| 75A · INT-12, DSP-11/12, RPT-01 | Chờ hoặc vắng buổi sáng, đổi ca, còn giữ chỗ hoặc chờ khám, hẹn lại buổi chiều | Không chuyển tự động. Hủy khám chờ khi đóng lượt, không nhả việc thật. Với chỗ đã xác minh chưa dùng, nhả và đóng trong cùng giao dịch, không cho Auto gán xen giữa. BKPI-09 ghi lý do, BKPI-06 dùng mốc mới, không tính giờ nghỉ. |
| 76A · INT-09, DSP-07, EXE-02/03 | Nằm trước, nằm cùng lúc bắt đầu, lệnh trả chạy đồng thời, rời trước khi làm | Giữ giờ tiếp xúc thật. Chưa rõ không nhả. Đã nằm phải dọn. Không xuất dòng thực hiện hoặc cộng buổi chỉ vì dọn. |
| 77A · INT-02/10 | Hai lệnh tạo, thêm Excel vào bệnh nhân đã có 3/10 | Một liệu trình mở duy nhất, không tự đóng, không ghi dở khi có hai liệu trình chưa kết thúc. |
| 78A–79A · INT-03, SEC-02 | Y lệnh chưa xác minh, khám xong thiếu tổng, bổ sung hai lần, ghép lượt sai liệu trình | Không giữ bàn để chờ dữ liệu, trả sau đệm, từ chối sai cặp và sai quyền, chỉ một lần vào hàng hợp lệ. |
| 80A · INT-05, EXE-04 | 20 lần đã xong, thêm hai lần E hoặc một lần ba công đoạn | Từ chối trường hợp đầu trước xếp, không tự cắt, trường hợp sau tính một, không ghi tăng số hoàn tất theo kế hoạch. |
| 81A · INT-06 | Lượt 43 đã duyệt, lượt 44 cùng mã, đổi phiên bản, nhập thêm lịch sử | Xác nhận riêng từng lượt dựa trên đúng căn cứ. Đổi tên không xóa chuỗi, không tự đổi mã. |
| 82A · INT-10, CAT-07, OPS-01 | Nguồn có người đã nghỉ hoặc mã đã ngừng, tệp đổi giữa hai lần xác nhận | Truy vết nguồn, người xác minh và người duyệt ghi, không kích hoạt lại. Từ chối bản cũ, đối chiếu lại đúng nhóm và kiểm lại kế hoạch chưa bắt đầu. |

### Kiểm tra [83–89](../process/records.md#arch-review-q83-q89-20261216) · Not Run

| Truy vết | Tình huống | Kết quả cần quan sát |
|---|---|---|
| 83A · DSP-06/10/13, SIM-05 | Hai giường, người cũ của P1 là người duy nhất làm được cho P2. Sau đó một tài nguyên đổi lúc ghi. | Cả hai cùng bắt đầu, không ghi vượt giả. Khi xung đột hủy toàn nhóm và tính lại. Chỉ một khách, các lịch tương đương thì ưu tiên người cũ. |
| 84A · CAT-06, DSP-15, EXE-04 | Nghỉ đột xuất giữa lúc gán và lúc bắt đầu. Thử tiếp xúc tới trước, chưa xác minh, dời giờ, chuyển Gợi ý và đang thực hiện. | Chỉ đổi trên phân công Auto hợp lệ chưa tiếp xúc đã xác minh, đủ mọi điều kiện và giữ giờ. Thử các nhánh còn lại phải báo người trực. |
| 85A · DSP-16, SEC-02 | Khách chờ từ 08:00, hẹn 08:35, không có sự kiện hoặc có khởi động lại. | Nhắc lúc 08:30 nếu chưa bị vượt hai lần trước đó. Xét lại theo chế độ, giữ mốc và kiểm chặn. Không tự duyệt vượt hoặc giữ tài nguyên. |
| 86A · DSP-04, SIM-02, EXE-02/05, RPT-02 | Máy rảnh, người chuyển còn dọn. Sau đó cả hai rảnh. Thử chuyển kéo dài. | Không xếp trùng. Cùng một phút dự kiến cho cả hai, không tự nhả việc thật. Không tạo dòng điều trị, lượt ưu tiên hoặc phút trực tiếp giả. |
| 87B · INT-13, OPS-01 | Cùng buổi có hai người, thiếu người chính. Thử chọn người ngoài buổi, đổi tệp, nạp lại và nhiều dòng một người. | Không ghi dở, giữ nhóm lỗi, kiểm được người chính mới ghi, giữ mọi người thực hiện thật. |
| 88A+B · DSP-17, SIM-04 | Hết thời gian có lịch đã kiểm, đổi chế độ khi đang tính, thiếu chứng cứ người trước, hủy worker. | Auto kiểm lại và ghi một lần, Gợi ý chờ duyệt. Thay đổi, hủy hoặc thiếu căn cứ thì không ghi. Dự báo và mô phỏng luôn chỉ đọc. |
| 89A · DSP-11, EXE-01 | Hồ sơ giả định hợp lệ, 10 chờ, 3 thiếu chỉ định, 6 kịp, 1 chưa kịp, thêm 2. Thử cả sau hạn nhận. | Hiện rõ 10 = 6 + 1 + 3 và 2 có điều kiện. Sau hạn không gia hạn, nhận thêm bằng 0 do cửa nhận, không phải kết luận hết tài nguyên. |

### Nghiệm thu [90A–102A](configurable-dispatch.md) · Not Run

| Nguồn | Dữ liệu thử và thao tác | Kết quả quan sát được |
|---|---|---|
| 90–92 · EXE-09 | Ghi muộn 09:00 vào 09:05. Dừng máy 09:10, đổi máy 09:14, tiếp tục có duyệt 09:16. A giao B giữa bước | Phân biệt hai giờ, trừ sáu phút ngừng khỏi giờ chạy, kiểm cả lịch B. Một lần đủ điều kiện, hai người thật, hai dòng Excel |
| 93–94 · EXE-10 | Rời 09:03, dọn 09:05, hai phút tối thiểu. Thử cùng mốc, dọn thay, người nhận bận và giường cũ | Sớm nhất 09:07 nếu dọn muộn. Người trực quầy chỉ định thay có lý do. Giữ đến xác nhận, không tự cộng buổi ở giường cũ |
| 95 · EXE-11, SEC-07, RPT-02 | Thử Owner, Admin, Leader riêng. Đổi A thành B và giờ qua ngày, sửa hai lần từ cùng bản, thiếu chứng cứ, sai quyền | Không cần người duyệt thứ hai. Chỉ bản hợp lệ đầu được ghi, giữ bản gốc, xuất lại đúng hai ngày, ưu tiên đúng B. Không xóa lịch sử hay sửa chỉ định |
| 96 · EXE-12 | Hai việc quá hạn 09:00, chu kỳ 2 phút rồi đổi cấu hình và thử lại với 3 phút, thu nhỏ, đổi người, đã thấy một việc | Nhắc ngay, đúng chu kỳ mới cho dữ liệu thử mới, chỉ nhắc phần chưa thấy. Không lộ thông tin, nhả việc hay kéo dài phiên |
| 97–98 · INT-14 | Gói gợi ý 12, P1 duyệt 10. Xét 9/10, 10/10, 11/10. Thử gán tay, Auto, bảo lưu, hai xác nhận dọn, nạp lịch sử 11/10 | Chỉ lượt vượt cần lý do mới. Không giữ giường trước xác nhận. Không tự sửa tổng hoặc đóng liệu trình. Đếm buổi độc lập với thủ thuật |
| 99–101 · CAT-09, INT-15 | Hai bộ giả lập 25/5/50 và 18/9/35 thay cho 21/7/42, 19 lần đã hoàn tất, 36 lượt cùng mã, đổi cả thời lượng | Kiểm hai chiều, mốc D × 24 giờ và trước một giây. Bản sau chặn thủ thuật và yêu cầu rà soát mã, không đặt lại lịch sử. Chỉ định đang thực hiện giữ thời lượng cũ |
| 100 · DSP-18, SIM-05 | A/B bận 40/10 phút, A là người quen, cả hai đủ điều kiện cho 15 phút. Lặp lại khi B thiếu năng lực | Chọn A ở mặc định, B khi cân bằng, loại B khi thiếu năng lực. Thay ưu tiên không thể làm người trước chậm hơn |
| 102 · CAT-01/06, DSP-18 | Tạo quy trình 3+12+4 và đệm 2 trên máy mới. Thử 0, 1, 2, 10 giường, thêm bớt nhân viên trước lúc ghi | Đúng 21 phút khi không chờ, không giả công suất bằng số giường. Không phát hành lại phần mềm. Từ chối lịch cũ, giữ việc thật và tính lại. Thử thiếu thiết bị và cấu hình lỗi |

Các bộ ngưỡng và thời lượng khác cấu hình khởi tạo chỉ là dữ liệu kiểm thử. Khi kiểm tính cấu hình phải thao tác bằng tài khoản phù hợp trong bản cài, không sửa SQL hoặc thay mã. So cả đầu vào và kết quả của Gợi ý, Auto, dự báo và mô phỏng.

### Nghiệm thu [103A–107A, 108B](../process/records.md#arch-review-q103-q108-20261217) · Not Run

| Điều kiện giả lập | Kết quả quan sát được | Yêu cầu |
|---|---|---|
| Từ 10/10 gửi xác nhận không lý do, phiên bị thu hồi, đúng quyền rồi dùng lại ở lần sau | Chỉ Owner/Admin/Leader có lý do cho đúng lượt được đi tiếp. Không tự bỏ giới hạn thủ thuật hoặc duyệt mã bệnh | INT-14, SEC-02 |
| Đóng đợt đồng thời tiếp nhận hoặc khi chờ dọn. Sau đó quầy ghi nhận kết thúc theo xác nhận chuyên môn cho đợt đã xong ở 9/10 hoặc 11/10 | Không đóng khi còn việc, không gắn lượt vào đợt đã đóng. Lệnh lặp chỉ ghi một lần, giữ số thực và lịch sử | INT-16, EXE-01 |
| Đổi ưu tiên trong khi Auto đang tính, thử dừng bất thường rồi thoát sạch khi vẫn chờ xác nhận | Có audit và phiên bản mới, bỏ phương án cũ. Không nhận việc trước xác nhận, người bận vẫn bị loại | CAT-09, DSP-05, DSP-18, FND-13 |
| Một thủ thuật hai người, 10/10 rồi 11/10, đóng đợt và nhập lại cùng nguồn | Từ 0 sang 1 dòng vượt, lọc được đợt đã đóng. Excel vẫn hai dòng với cột như mục 3, không sinh KPI mới | RPT-02, RPT-03 |
| Sửa D sang D+1, D rỗng. Thử lỗi ghi, tệp lọc, lưu bản cũ sau sửa mới, khởi động lại, đổi phiên và epoch | Nhắc cả hai ngày. Chỉ lưu đủ bản hiện hành từng ngày mới gỡ đúng ngày. Rollback không tạo nhắc giả | EXE-11, SEC-07, RPT-04, OPS-05 |
| Đặt 20 GB để thử, đo 20 tỷ byte, ít hơn một byte, rồi 25 GB cho lần cần 30 GB khi Electron đóng | Đủ ngưỡng không báo thấp, dưới ngưỡng báo, thiếu chỗ vẫn báo dù trên ngưỡng. Giữ WAL và bản tốt, mở lại thấy trạng thái, mất ổ không báo đủ chỗ | OPS-09, OPS-10 |

## 5. NFR profiles và kế hoạch kiểm tra

Các tiêu chí thực thi vẫn **Not Run**. Mốc thử 20 thiết bị của kiến trúc cũ chỉ còn là kiểm thử tải tổng hợp, không yêu cầu truy cập từ thiết bị thứ hai. Mục tiêu RPO 15 phút và RTO 30 phút qua đối chiếu an toàn giữ nguyên. Theo [quyết định Windows](../process/records.md#local-windows-20261216), báo tại máy là chính, email tùy chọn khi có mạng. Giữ các mốc bảo trì, thời hạn phiên, lưu lịch sử, kiểm tra sau phục hồi và diễn tập.

Runtime exact patches/lockfile pin ở apply. Profile INT-01 vẫn là đề xuất: Node24/PG18 trên Windows đóng gói, Docker Linux chỉ dùng kiểm thử bổ sung, giới hạn 2vCPU/4GB cho app+DB, dataset synthetic 10000 patients/20000 visits, 7 seed packages, 9/12/30 beds và 6/8/20 staff giả; UTC storage, Asia/Ho_Chi_Minh display. Không là khuyến nghị staffing/dữ liệu phòng khám hoặc giới hạn lịch sử. Cần bổ sung profile tăng trưởng dài hạn trước khi kết luận khả năng đáp ứng.

| ID | Tiêu chí và profile | Test/evidence cần có |
| --- | --- | --- |
| NFR-01 Architecture/toolchain | strict TS, no forbidden imports trong năm tầng tập trung, ba chủ sở hữu, alias, type và re-export; npm ci từ lockfile, health ready PG18 thật | OC-01 commands và negative import fixture; không chỉ cấu hình rule rồi ghi pass |
| NFR-02 Transaction correctness | 50 synchronized contenders trên PG18 thật; no partial business write, giao mới không vượt trần cá nhân đã duyệt, state mới được revalidate | Same resource; same employee khác bed và setup không overlap; đổi duty/qualifications/policy đua commit; rollback/idempotency/stale |
| NFR-03 Auth/RBAC/stream revoke | Nhiều phiên/user và absolute10h/idle30m đã chốt; server quyết expiry, nền không tự gia hạn; live stream không vượt auth/scope | Hai phiên/logout riêng; disable/đổi quyền/reset trên các phiên; fake-clock boundaries, user activity khác heartbeat/SSE; đổi người vận hành, ngăn truy cập tuyến cá nhân cũ; sweep<=1s và revoke latency còn cần runtime proof |
| NFR-04 SSE recovery | Heartbeat durable revision 5s; stale sau 10s không heartbeat; refetch thành công <=2s sau kết nối phục hồi trên INT-01 | Drop/reorder/duplicate events, subscribe-snapshot race, restart giữa commit/publish, slow consumer, không lộ trạng thái người dùng trước |
| NFR-05 HTTP/search | Đo ứng dụng trên máy Windows mục tiêu, dữ liệu giả và một người điều khiển màn hình. Có thể tạo thêm tải thử cục bộ với 20 phiên giả lập, tách kết quả. | Đo p95 mở, tìm, gợi ý và dự báo, độ trễ khi chạy worker và khi sao lưu. Theo 34C, chốt ngưỡng sau khi đo theo mục 5.4. |
| NFR-06 Data protection | No secrets trong source/bundle/log, field allowlist, CSRF/origin trên cookie mutations, export names đúng role | Canary giả, raw HTTP bypass UI, formula-like XLSX text cells, report cache/no-store, role revoked giữa export |
| NFR-07 Recovery | RPO<=15m/RTO<=30m; RTO từ external recovery startedAt tới restore, đối chiếu physical/history xong và có thể vận hành an toàn theo27A. Physical base/off-host WAL chốt19A; retention NFR-13 | PITR known transaction/gap/key/restore isolated, đối chiếu26 tables/data/audit/constraints và trạng thái thực tế; gồm reconcile trong30m, app smoke không đủ. Báo detection/response riêng; không hứa mọi backup cũ restore30m |
| NFR-08 UI | Electron 1024×768 và 1440×900, bàn phím, focus, tương phản, nút thao tác ≥48 px | Thử trên bản đóng gói, không cần điện thoại hoặc âm thanh. Kiểm thay đổi vai trò, cảnh báo, đích thao tác và xung đột theo [bảng kiểm UI](../architecture/07-desktop-ui-review.md). |
| NFR-09 Clinical guards | Method21/7days boundaries và patient lock, diagnosis42 review/history; không auto-rotate codes | FIX-METHOD-01, multi-phase/multi-staff/multi-course, backfill, same patient concurrent start, clinical-confirmation permission |
| NFR-10 Excel | 10000 rows <=10s INT-01; memory peak được đo, cancel/limit đúng; no silent truncation | Đọc lại XLSX, 3-row grain fixture, empty/Unicode/local-midnight, wrong permission/revoke, type/PII kiểm tự động |
| NFR-11 Planned maintenance | Đã chốt chấp nhận khoảng 5–10m ngoài giờ, có kế hoạch/thông báo; khác RTO sự cố | Review/diễn tập runbook chuẩn bị vận hành, migration/rollback, health/data check và reconnect; đo thời gian thực tế, không lấy khởi động lại tiến trình thành proof |
| NFR-12 Patient history retention | Dữ liệu khách hàng trong MVP không tự xóa theo ngày/tháng; độc lập tuổi phiên đăng nhập và backup | Lịch sử cũ còn đọc/đếm qua liệu trình/phiên bản; không age-delete theo dataset cap; phân trang/lọc, theo dõi dung lượng/profile tăng trưởng |
| NFR-13 Backup retention | Giữ mọi backup đã tạo không tự hết hạn, thay đề xuất30 ngày/12 tháng; giữ thành phần/metadata/khóa/công cụ cần cho recovery | Inventory vật lý/object lifecycle không age-delete, checksum/base-WAL/timeline/key references, restore mẫu cũ và mới, theo dõi storage; không chỉ kiểm file tồn tại |
| NFR-14 Monitoring/response | Khi dự kiến hoạt động, kiểm 30 giây, lỗi liên tiếp 3 phút báo tại máy, nhắc sau 15 phút và chuyển cấp sau 30 phút nếu chưa nhận việc. Email tùy chọn khi có mạng. | Thử giao diện ngừng, đóng chủ đích, mất Internet, không đăng nhập và khởi động bù sau mất điện. Cảnh báo không chứa thông tin bệnh nhân, mật khẩu hoặc khóa. |
| NFR-15 Temporary credentials | Owner/Admin chỉ cấp hoặc đặt lại cho tài khoản không có vai trò OWNER, bắt đổi trước dữ liệu nghiệp vụ; mật khẩu tạm chỉ trả một lần và hash lưu trữ; TTL24 giờ từ issue/reset, phiên hạn chế không vượt temp expiry | Exact24h boundary, expired limited session/change-password, response-loss/reissue; unauthorized reset, restricted session bypass/raw HTTP, đổi chính chủ/verify credential, revoke phiên cũ, no password in audit/log/idempotency/browser persistence, no-store và credential-response-loss flow |

### 5.1. Giờ nhận và forecast vận hành

[SHIFT-CAPACITY-001](shift-intake-and-capacity-forecast.md) định nghĩa bốn số/unknown, giả định mix/tỷ lệ khám, cutoff/gia hạn và full remaining shift. Không thêm BKPI12. FIX-SHIFT-01:10:30→11:30,1 READY bed/1 qualified ON_DUTY worker, eligible follow-up Cứu15m+cleanup2m,1waiting ->3total feasible/2additional. FIX-SHIFT-02:11:09:59 allowed theo gate nhưng11:10:00 closed; request đợi khóa qua cutoff cũng closed; pre-cutoff committed replay không tạo visit mới. FIX-SHIFT-03: gia hạn11:20 không đổi end11:30 hoặc bỏ cleanup/clinical guards. FIX-SHIFT-04: forecast0 trước cutoff advisory, unknown không giả0, ca sáng OPEN không mở chiều/ngày sau. Chưa thực thi các fixture.

| NFR | Contract | Verification dự kiến, hiện Not Run |
| --- | --- | --- |
| NFR-16 Shift/forecast | Clock server sau khóa; full remaining shift, read-only, không làm chậm HTTP/SSE; best-found khác proven maximum | Biên cutoff/extension/timezone/next window, queue protection, exam mix/monitor/cleanup/21-7-42 guards, unknown/stale/cancel/timeout, compare1waiting→2additional, horizon dài hơn120m, no allocation side effect; latency theo profile NFR-05 chưa đo |
| NFR-17 Recovery safety | Restored OPEN/READY không mở nhận; đối chiếu trước normal readiness, unresolved history chặn patient, epoch chống revision rollback/stale replay | Restore backup có review flagfalse/session cũ/revision thấp hơn client, external marker bắt review, epoch change/cache reset/revoke/no old idempotency replay; regular restart giữ epoch. Đo tới safe readiness, không chỉ DB/app smoke |

### 5.2. Cảnh báo và diễn tập phục hồi

Theo [các lựa chọn 28–33](../process/records.md#arch-review-q28-q33-20261216), các ví dụ bên dưới là tiêu chí kiểm thử OC-06. Trạng thái thực thi vẫn là **Not Run**.

| Tiêu chí | Tình huống kiểm tra | Kết quả mong đợi |
| --- | --- | --- |
| NFR-14, OPS-03 | Mẫu lỗi đầu lúc 09:00, kiểm tra mỗi 30 giây | Nếu liên tục lỗi đến 09:03 thì cảnh báo Admin vận hành. Nếu thành công lúc 09:02:30, lần lỗi tiếp theo bắt đầu chuỗi mới |
| NFR-14, OPS-06 | Cảnh báo đầu tiên lúc 09:03, sự cố vẫn tồn tại | Nếu chưa ai nhận xử lý thì nhắc Admin lúc 09:18 và báo người dự phòng lúc 09:33. Nếu có người nhận lúc 09:20 thì bỏ lần chuyển cấp, vẫn theo dõi đến khi phục hồi |
| NFR-11/14, OPS-06 | Bảo trì đã thông báo từ 18:00 đến 18:10. Dịch vụ ngừng từ 18:01, sao lưu lỗi lúc 18:05 | Vẫn ghi nhận mọi lần kiểm tra. Báo lỗi sao lưu riêng tại máy. Nếu dịch vụ vẫn ngừng đến 18:10 thì cảnh báo ngay vì đã đủ 3 phút lỗi, không đếm lại từ đầu |
| NFR-07/13/17, OPS-02/05 | Diễn tập hằng quý và sau thay đổi lớn về cấu trúc CSDL hoặc sao lưu trong môi trường tách biệt | Chỉ Owner giữ khóa tách khỏi máy. Ghi thời gian bắt đầu, chờ khóa, trạng thái giải mã, điểm phục hồi và lúc đối chiếu xong. Nếu thiếu khóa, ghi thất bại. Bằng chứng không chứa khóa |

Mốc nhắc và chuyển cấp trong ví dụ được tính từ cảnh báo đầu tiên. Thời gian chờ trước khi bắt đầu khôi phục được báo riêng. Khi khôi phục đã bắt đầu, thời gian chờ khóa và đối chiếu đều nằm trong RTO 30 phút. Tần suất diễn tập không thay đổi lịch sao lưu hoặc chính sách giữ mọi bản đã tạo.


### 5.3. Nghiệm thu bộ cài Windows một máy

Chạy trên bản cài đã phát hành cho kiểm thử, dữ liệu tổng hợp và máy Windows tách biệt. Ghi phiên bản Windows, cấu hình, mã SHA-256 của bộ cài, schema trước/sau, mốc thời gian và kết quả từng bước. Không suy ra đã chạy từ việc đọc mã mẫu.

| Tình huống | Tiêu chí | Liên kết |
|---|---|---|
| Máy Windows 11 x64 sạch, ngắt Internet trước cài và sau khởi động lại | Thiết lập lần đầu, đăng nhập, mở ca, nhận bệnh, xếp giường, thực hiện, dọn và xuất Excel đều hoạt động. Không tải thêm runtime, font hay giao diện từ mạng. | OPS-01, OPS-07 |
| Mở hai lần, thử truy cập từ điện thoại cùng mạng | Một ứng dụng sở hữu dữ liệu. Máy khác không dùng được giao diện, API hoặc CSDL. | OPS-07 |
| Đường dẫn có dấu và khoảng trắng, đích thiếu quyền, thư mục lồng nhau, ổ đổi tên hoặc không còn | Chỉ cho ghi khi đích hợp lệ và đúng bộ dữ liệu. Không tự tạo phòng khám mới khi mở lại. | OPS-07, OPS-08 |
| Ngắt điện khi nâng cấp, hết chỗ hoặc bản sao trước cập nhật hỏng | Phát hiện bước dang dở. Không mở ghi nhầm phiên bản hoặc khởi tạo lại. Khi phục hồi áp dụng kiểm soát OPS-05. | OPS-02, OPS-05, OPS-08 |
| Gỡ rồi cài lại | Kiểm cùng định danh, người dùng, lịch sử điều trị, lịch giường, số lần 21/7 ngày và rà soát 42, audit, số dòng Excel và khả năng đọc bản sao cũ. | OPS-04, OPS-08 |
| Khởi động lại máy có cụm PostgreSQL khác, mở rồi thoát Electron | Windows Service PostgreSQL 18 của ClinicFlow hoạt động độc lập. Không thay đổi cụm có sẵn. | OPS-07-S4 |
| Windows Task Scheduler chạy bù trước khi dịch vụ dữ liệu sẵn sàng | Ghi chờ và thử lại đúng cụm, chỉ một bản hợp lệ. Không cần đăng nhập Windows hoặc mở Electron. | OPS-09-S6 |
| 00:00 hai ngày liên tiếp, đã thoát Electron và không có người đăng nhập | Có hai bản nền mã hóa trên ổ đĩa và hai thế hệ đã xác minh qua API cùng đích Cloudinary. Bản thứ ba lỗi không làm mất hai bản trước. | OPS-04, OPS-09 |
| Tắt máy lúc 00:00, mất mạng, mất phản hồi Cloudinary, hết chỗ hoặc sai checksum | Một bản chạy bù có giờ thật, cảnh báo ngay tại máy khi thích hợp, thử lại không nhân đôi. Không nhận là Cloudinary thành công khi chưa xác minh. | OPS-03, OPS-09 |
| Đối chiếu đĩa và Cloudinary | Phục hồi thử độc lập cả hai nguồn, ghi mốc cuối tin cậy và cảnh báo Cloudinary chậm quá 15 phút. Kiểm khóa do Owner giữ, đối chiếu trước mở lại. | OPS-02, OPS-05, OPS-09 |
| Mất phản hồi sau ghi và khởi động lại | Đối chiếu mã lệnh và trạng thái đã commit. Không tăng buổi, số lần làm thủ thuật hay số lượt bị vượt hai lần. | DSP-06, EXE-06 |
| Máy ngoài Windows 11 x64, hoặc đăng nhập Windows sau bàn giao | Sai nền tảng dừng trước ghi. Máy đã bàn giao tự mở đúng một cửa sổ đăng nhập. Không tự đăng nhập, mở ca hoặc bật Đi làm. | OPS-07-S5/S6 |
| Bấm X khi đang điều trị, mở lại, đổi người, hủy và xác nhận Thoát | Nhắc việc chung, không lộ thông tin. Phiên còn hạn dùng tiếp. 30 phút không hoạt động hoặc 10 giờ tuyệt đối phải đăng nhập lại. Đổi người xóa dữ liệu và stream cũ. Thoát không nhả giường. | SEC-01-S5, EXE-08 |
| Đăng xuất khi Auto đang bật, đổi sang Gợi ý khi đang tính | Theo quyết định 52, Auto gán đúng một lần dưới SYSTEM nếu còn chạy và đủ điều kiện. Gợi ý chờ duyệt. Không tự bắt đầu, không vượt kiểm tra cuối ca hay phục hồi. | DSP-05-S3..S5 |
| Dịch vụ lên ở giây 20, thử lần nữa khi vẫn chưa lên sau 30 giây | Mỗi kiểm tra tối đa 3 giây kể cả chờ kết nối, không chồng lần thử. Hết 30 giây dừng tự thử, cho thử thủ công. Lỗi sai định danh dừng ngay. | FND-09, FND-12, OPS-07-S7/S8 |
| Express chưa chạy, khởi tạo, bình thường, phục hồi và sai dữ liệu | Lỗi tiến trình xử lý tại Electron. Đủ năm trạng thái startup khi Express phản hồi. Không lộ trạng thái nội bộ qua health. Khi đối chiếu, ready 503 vẫn vào đúng luồng giới hạn. | FND-12, OPS-05 |
| Hai yêu cầu khởi tạo, mất phản hồi, gắn D2 lên máy D1 | Một Owner cho phiên bàn giao hợp lệ. Không phát lại mã, không tạo lại. Không ghi hay gửi bản sao sai nguồn. | SEC-06, CAT-08-S4/S5, OPS-09-S8 |
| Mất điện lúc 09:35, mở 09:40, đăng nhập và mở lại lần nữa | Ca còn hiệu lực và việc đã ghi được giữ. Auto chờ đúng quyền xác nhận rồi xét lại, không lặp gán, không đổi epoch, không vượt đối chiếu. | DSP-05-S8..S11, EXE-08-S4, OPS-07-S9 |
| OC-01, năm tầng tập trung và bản nâng 031 → 040 | Chặn cây cũ, nhóm không rõ chủ, đường nhập sai và truy cập nội bộ chéo nhóm. Đối chiếu SQL với 62152a0, mount 001, lịch sử giữ chỗ khám và 26 bảng sau nâng cấp. | FND-11-S6..S8 |
| OC-01, hai cổng trong cùng giao dịch thử trên PG18 | Thử thành công, lỗi cổng thứ hai, hai giao dịch song song, giải phóng kết nối và từ chối context hết hạn. Không tạo bảng nghiệp vụ. | FND-11-S3..S5 |
| Kiểm Electron tối thiểu, sau đó lặp trên bản cài | Chỉ một backend, React cùng nguồn HTTPS, từ chối chứng thư và cửa sổ không hợp lệ, thoát sạch không dừng PostgreSQL. Ghi bằng chứng riêng từng giai đoạn. | FND-13, OPS-07 |
| Hai yêu cầu tạo Owner hoặc dùng cùng mã, Admin thử reset Owner, phục hồi bản cũ | Chỉ một yêu cầu hợp lệ thành công. Không reset qua Admin, cài lại hoặc dùng lại mã cũ. Đổi mã và thu hồi phiên. Không dùng khóa sao lưu để đăng nhập. | SEC-06 |
| Kỹ thuật cập nhật thủ công ngoài giờ và chuyển máy | Chặn khi còn chạy ẩn, gói sai hoặc thiếu bản sao đã kiểm. Công cụ phục hồi riêng, Owner trực tiếp mở khóa. RTO gồm chờ khóa và đối chiếu. Chỉ một máy phục vụ. | OPS-08-S4, OPS-05-S5 |
| Đích Cloudinary của phòng khám | Xác minh đúng đích trong môi trường thử, không có quyền xóa, cấu hình ngoài gói, sai đích phải báo. | OPS-09-S7 |
| Nhập lịch sử tổng hợp, gồm 3/10 buổi, hai nhân viên cùng lần, nhóm lỗi, mốc 21/7 và 42 | Xem trước không ghi. Chặn sai quyền và dữ liệu thay đổi. Nhập lại giữ 3/10, một lần thủ thuật và hai dòng Excel. Không tự gán, sửa mã bệnh hoặc suy số lần từ tổng buổi. | INT-10, OPS-01, RPT-02 |
| Cài mới không có dữ liệu cũ. Bỏ qua, hủy hoặc dùng mẫu Excel trắng | Không yêu cầu tệp hoặc cờ hoàn thành nhập. Dùng được quy trình thông thường. Bổ sung sau không ghi đè lượt có sẵn. | INT-10-S6/S8/S9 |
| [Mẫu Excel v1](templates/ClinicFlow-History-v1.xlsx) gồm cả liệu trình đã kết thúc, mã có số 0 đầu, nhiều dòng cùng người | Chỉ đọc trang Lịch sử từ dòng 7, ngày giờ Việt Nam, bỏ trang ví dụ và dòng trống. Công thức hoặc mẫu sai được báo lỗi. | INT-10-S10 |
| Điều phối viên chuẩn bị 100 người, 95 khớp, 5 lỗi. Xác minh và duyệt 95, sửa và nạp lại 5 | Cùng phiên Điều phối viên xem trước và ghi nhóm đã đối chiếu. Gọi thẳng API ghi khi thiếu xác minh không tạo hồ sơ. Không ghi dở 5 nhóm lỗi. Có danh sách sửa và nạp lại đủ 100 người, không trùng. Không tự cấp quyền chuyên môn. | INT-10-S7, SEC-02-S4, RPT-02-S4 |

Kết quả hiện tại **Not Run**. Xem [thiết kế triển khai Windows](../architecture/05-windows-standalone.md).

### 5.4. Đo hiệu năng trên máy đích

**34C đã chốt cách xác định ngưỡng.** NFR-05 và NFR-16 hiện **Not Run**. Đo trên chính máy Windows 11 x64 của khách với bản đóng gói và dữ liệu thử đại diện. Chỉ đề nghị ngưỡng p95 sau khi chủ dự án xem kết quả. Không lấy thời gian cho thuật toán làm cam kết thời gian phản hồi giao diện.

| Luồng | Bắt đầu | Kết thúc |
|---|---|---|
| Tìm bệnh nhân (INT-01) | Xác nhận truy vấn | Danh sách hoặc kết quả rỗng đã hiển thị và chọn được khi có dữ liệu |
| Gợi ý xếp lịch (DSP-05) | Yêu cầu gợi ý trên cùng một trạng thái hàng chờ | Hiện đủ phương án và lý do, hoặc lý do chưa thể xếp |
| Dự báo cuối ca (DSP-11) | Xác nhận gói, tỷ lệ khám và ca | Hiện bốn số, giả định và số khách chưa xét theo 89A. Thiếu giả định thì yêu cầu bổ sung. Khi đã đóng nhận, hiển thị 0 kèm lý do |

Ghi CPU, RAM, ổ đĩa, phiên bản hệ điều hành, ứng dụng và CSDL, quy mô hồ sơ và hàng chờ, cấu hình tác vụ nền, số mẫu, lỗi và hết thời gian từng luồng. Tách lần đầu và lần lặp, chạy thường và khi sao lưu. Báo p95 theo từng nhóm thành công, kèm tổng số lỗi, kết quả thiếu và log đã loại dữ liệu nhận diện. Ghi lại ngưỡng được duyệt và đo lại cùng điều kiện trước khi đánh giá đạt.

## 6. Review traceability

| Finding | Nơi sửa chính | Điều kiện xác minh khi apply |
| --- | --- | --- |
| RV-01 Monitor race | Backend 2.2, DSP-09, OC-04 tasks | NFR-02 different-bed/same-employee contention |
| RV-02 Overrun | DB3, Backend2.3, DSP-07 | Actual hold không nhả theo planned end, replan chưa bắt đầu |
| RV-03 Pending course | DB treatment_courses, INT-03 | Check-in không dummy total_sessions; ACTIVE bắt buộc total |
| RV-04 Permissions | Backend5/6, SEC-02, FE1 | Matrix exam/clinical/quầy, xác nhận thay và không có API cá nhân |
| RV-05 SSE revoke | Backend7, SEC-04 | Khóa user, đăng xuất và đổi quyền sau open stream |
| RV-06 UoW ownership | HLD3, Backend2.1, ADR foundation-0004 | Module-scoped contracts và backfill clinical |
| RV-07 DB consistency | DB2/4, CAT-02/05 | 26-table manifest, bed+machine exclusion, đệm vệ sinh theo phiên bản (khởi tạo 2 phút) |
| RV-08 Stale checklists | OC-01 và OC-04 specs/design/tasks | AC readiness/Docker/boundaries; bỏ fake PG/EF/open-decision leftovers |
| RV-09 Migration order | DB4, OC-03 tasks | 031 exam-only -> 040 upgrade giữ exam history |
| RV-10 Objective/replay | Backend4, SIM-04/05 | Horizon/cohort/unserved cost/tie-break, deterministic candidate budget và worker watchdog |
| RV-11 KPI/exception AC | Mục2, EXE-04, RPT-01 | KPI fixtures + swap/handoff/amend/interrupt-count-preserve through cleanup |
| RV-12 SSE resync | Backend7, EXE-06 | Subscribe-buffer-snapshot và heartbeat revision recovery |
| RV-13 PITR | HLD5, OPS-02 | Physical base+continuous WAL, PITR drill measured |

Bản sửa tài liệu Addressed for Review khác Verified runtime. Chủ dự án review nội dung trước checkpoint/apply; không tự Accepted ADR mới, không commit/push/deploy. Nguồn kỹ thuật: [PostgreSQL range constraints](https://www.postgresql.org/docs/18/rangetypes.html#RANGETYPES-CONSTRAINT), [locking](https://www.postgresql.org/docs/18/explicit-locking.html), [PITR](https://www.postgresql.org/docs/18/continuous-archiving.html), [Node event loop](https://nodejs.org/en/learn/asynchronous-work/dont-block-the-event-loop).
