# 04. Frontend LLD — React 19/Vite 8 và hai giao diện vận hành

| Thuộc tính | Chi tiết |
| --- | --- |
| Mã / phiên bản | ARCH-LLD-FE-001 / v1.2, 01/12/2026, chờ review |
| Stack | React 19, Vite 8, strict TypeScript, React Router, CSS Modules/design tokens |
| Scope | Mọi chức năng trên PC/Tablet trung tâm theo permissions; Mobile /my-tasks tùy chọn, cùng SPA |
| Nguồn | [Baseline](../requirements/mvp-scope-baseline-v1.md), [Backend permissions/contracts](03-backend-lld.md), [verification](../requirements/verification-contracts.md) |

## 1. Routes và quyền

| Route | Quyền / chức năng |
| --- | --- |
| /login | Auth; redirect theo permissions, multi-role được chọn workspace |
| /board | Board read của 6 vai trò điều hành; điều phối/tiến độ mọi trạm theo execution:any; đủ chức năng không phụ thuộc điện thoại |
| /intake | Patient/queue; hoàn tất khám và xác nhận diagnosis chỉ EXAMINER/MEDICAL_LEAD; Leader/Admin kiêm role để thực hiện |
| /resources | Beds/machines theo resources:manage; tất cả employee có Đi làm/Nghỉ theo employees:duty |
| /catalog | Procedures/packages/policies/diagnosis codes: CRUD draft/retire; publish cần Medical Lead |
| /reports | KPI/simulation, Excel thực hiện theo ngày và backfill theo permission riêng |
| /audit | Owner/Admin, allowlist fields |
| /my-tasks | Practitioner khi bật Mobile, own step/monitor; không finish whole session/cleanup |
| Preview drawer | Owner/Admin dùng tasks-preview endpoint read-only; không giả actor/employee cookie |

Backend mục 5 là nguồn chuẩn; frontend nhận permissions từ /auth/me. 100% chức năng nằm trên workspace trung tâm không đồng nghĩa TEAM_LEAD được approve clinical. Không có quyền thì ẩn/giải thích role cần kiêm nhiệm, không gửi lệnh giả được chấp nhận.

Read-only catalog/roster và patient search/history dùng quyền đọc riêng cho các vai trò điều hành; Lễ tân/Người khám/Leader không cần quyền sửa catalog mới xem được gói ACTIVE, trạng thái nhân viên hoặc eligibility. Chỉ drafters xem dữ liệu clinical chưa duyệt.

## 2. Cấu trúc

```text
src/frontend/src/
  app/{App.tsx,router.tsx,layout/}
  shared/{api/,sse/,clock/,audio/,ui/}
  features/
    auth/
    intake/{PatientTypeahead,InitialExamForm,PatientDiagnosisHistory,MethodEligibilityPanel}
    dashboard/{StationDashboardPage,StationCard,EmployeeDutyStrip,RecommendationBanner,ExceptionActionDrawer}
    my-tasks/{PractitionerMobilePage,ActiveTaskCard,MonitoredBedCard}
    resources/{BedEditor,MachineEditor,EmployeeDutyTable}
    catalog/{ProcedureEditor,DiagnosisCodeEditor,PolicyEditor,ClinicalApprovalPanel}
    reports/{KpiPage,DailyExecutionReport,SimulationPage,RetroactiveBackfillForm,PrintFallbackSheet}
    audit/
```

Entity/SQL types không đi vào UI; api-types theo HTTP contracts. HTTP client tạo một Idempotency-Key cho mỗi ý định ghi và giữ cùng key khi timeout/retry; không tạo key mới ở mỗi lần retry. Cancellation/timeout hữu hạn, phản hồi chưa rõ thì refetch trạng thái command/snapshot.

## 3. Dashboard trung tâm

Board có 3 nhóm: Đang điều trị (gồm RESERVED), Sẵn sàng, Đang vệ sinh; thêm hàng đợi khám/giường, intake gate, Recommend/Auto, FIXED/FLEXIBLE và EmployeeDutyStrip. Beds MAINTENANCE/RETIRED/DRAINING có badge riêng, không giả READY. Gợi ý giường đang CLEANING chỉ là ETA; nút commit chưa bật tới khi server xác nhận READY và đánh giá lại.

StationCard hiển thị bệnh nhân tối thiểu, course progress, method/phases, người thực hiện và giám sát riêng với người bấm xác nhận, thời gian actual/planned, countdown. Hết máy báo OVERDUE_CLOSEOUT; không tự complete/nhả tài nguyên. Nút Bắt đầu/Hoàn tất bước; finish-treatment chỉ khi server báo đủ required steps; cleanup có timer tối thiểu và cần Leader/Admin xác nhận. Interrupted card giữ nhãn Tính buổi/Bảo lưu và lý do xuyên bước vệ sinh, không đổi thành ca hoàn tất bình thường.

## 4. Cong tac Di lam / Nghi nhan vien

EmployeeDutyStrip trên /board và bảng /resources cùng dữ liệu, gồm tên, kỹ năng, công tắc Đi làm/Nghỉ, Tạm nghỉ, số direct tasks/monitor đang mở, thời điểm/actor cập nhật. Màu kèm nhãn, không chỉ dựa màu; công tắc aria-label theo tên, keyboard hoạt động, target >=48px.

- ON: Đi làm/ON_DUTY, có thể được xét nhận mới nếu trống lịch và đủ kỹ năng.
- OFF: Nghỉ/OFF_DUTY, không có gợi ý mới. Tạm nghỉ/ON_BREAK cũng không nhận mới.
- Yêu cầu nghỉ lúc còn việc: server trả 202; công tắc hiện Đang bàn giao → Nghỉ, loại ngay khỏi nhận mới; drawer liệt kê direct/monitor cần handoff và người thay hợp lệ. Không hiển thị đã nghỉ hoặc tự giải phóng ca trước kết quả server.
- Không có người thay: hiển thị lý do và việc cần Leader xử lý; không gán người thiếu chứng chỉ/bận. Hủy yêu cầu nghỉ bằng ON được audit. Không tự reset khi sang ngày/restart; hiện nhãn Cập nhật lần cuối và yêu cầu xác nhận thực tế nếu cần.
- Sau response/event refetch duty + recommendations; 409 do phiên bản cũ giữ state server mới, không bật/tắt lạc quan như đã thành công. Mobile không bắt buộc và không tự cấp quyền tự đổi duty.

## 5. Gợi ý nhân viên và giới hạn phương pháp

Gợi ý ghi rõ: Đang đi làm, Trống lịch cho bước dự kiến (gồm đệm/CLOSEOUT/monitor), đủ kỹ năng; sau đó mới hiển thị nhãn Đã từng phục vụ. Người cũ đang bận không đứng trên người phù hợp đang rảnh. Leader chọn chờ là thao tác riêng có reason/ETA, không mặc định giữ bệnh nhân chờ vì continuity. Tái khám truy history theo patient qua các course.

MethodEligibilityPanel hiển thị mỗi thủ thuật: số đã thực hiện/21, trạng thái có thể chọn/tạm khóa, lý do, phương pháp khác đã hoàn tất và mốc được quay lại. Đạt 21 thì chặn lần 22; phương pháp khác đã làm và đủ 7*24h mới mở lại. UI không cho sửa số đếm/timestamp, không reset khi đổi course/employee/tên catalog. Khi unlock đến hạn refetch server trước chọn/commit; không dùng đồng hồ client để cấp quyền.

DiagnosisCodeEditor CRUD danh mục, retire giữ lịch sử; PatientDiagnosisHistory có người chuyên môn xác nhận và reason/effective time khi thay đổi. Đạt 42 phiên cùng primary code hiển thị Cần rà soát chuyên môn. Không có nút đảo mã tự động/đổi mã chỉ để né kiểm tra bảo hiểm; reviewer ghi quyết định dựa tình trạng thực tế. Đây là dữ liệu clinical reference tối thiểu, không mở rộng thành EMR/HIS hoặc tự kê chẩn đoán.

## 6. Bao cao ngay va Excel

/reports có tab Thực hiện trong ngày, chọn ngày mặc định theo Asia/Ho_Chi_Minh, preview các cột tương ứng workbook, nút Xuất Excel theo reports:daily-execution:export. Một dòng = một lần thực hiện phương pháp + một nhân viên thực sự tham gia, không phải nhân viên bấm hộ. Cùng method qua SETUP/RUN/CLOSEOUT và cùng người gộp một dòng; khác người tách dòng, cùng patient có nhiều method/lần đến tách execution ID.

Có patient/name, employee/name, method, diagnosis snapshot, actual start/end, role, execution/session IDs, status và nhãn nhập bù; không phone/birth-year/clinical notes. Nhiều participant không làm tăng usage 21 hoặc KPI. Workbook .xlsx thật, text cells an toàn, metadata timezone/revision/filter/generatedAt; rỗng vẫn header. Loading/cancel/failure rõ, giữ filter khi lỗi, không tải file có HTML error nhưng đặt đuôi xlsx. Report aggregate export vẫn pseudonymized, không dùng permission báo cáo ngày để tải mọi PII.

## 7. Mobile, SSE và trạng thái kết nối

/my-tasks chỉ own steps + monitored beds, cần assigned employee và feature bật. Nút own start/complete; whole-session finish/cleanup ở Leader/Admin. Preview Admin read-only có banner rõ, không giả nguồn thao tác thực.

SSE theo Backend mục 7: subscribe/buffer/snapshot, revision string, ignore cũ/coalesce/refetch, heartbeat và stale. Reconnect/restart luôn snapshot; không coi EventEmitter có replay. Sau revoke/feature off server đóng stream, UI xóa state nhạy cảm và đăng nhập lại/permission message. Handoff làm refetch scope; không giữ thẻ cũ ngoài quyền.

ServerTime dùng hiệu chuẩn countdown, periodic resync sau reconnect/visibility change. Audio chỉ sau user gesture, vibration là enhancement tùy hỗ trợ; banner/nhãn luôn đủ khi không có âm/rung. Background mobile không được hứa chuông chính xác hoặc delivery offline. Không tự ghi actual do timer. Reduced-motion, contrast, focus, keyboard và viewport kiểm theo NFR profile; chưa có render/UX test để tuyên bố đã đạt WCAG.

Leader và Practitioner bấm cùng bước: backend xác thực scope/state/version, first commit thắng; nếu đích đã đạt trả snapshot hiện hành, không nhân đôi. Nếu target khác/conflict thật thì 409 với lý do và refetch; không báo thành công lạc quan.

## 8. Kiểm chứng

RTL/Playwright cho duty ON/OFF/pending handoff, trống lịch-before-continuity, gián đoạn/bảo lưu qua cleanup, method 21/7-day boundary, diagnosis review, Excel nhiều participant, mất mạng/reconnect/restart, revoke stream, bàn giao scope và 2 người bấm cùng bước. Keyboard/mobile/desktop theo verification contracts. Đây là kế hoạch, tất cả runtime/UI tests Not Run.
