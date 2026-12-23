# Tasks — implement-course-intake-and-initial-exam

[Quyết định ba vai trò tại quầy](../../../Docs/process/records.md#desk-roles-20261218) · Chỉ Chủ phòng khám (OWNER), Quản trị viên (ADMIN) và Điều phối viên (TEAM_LEAD) đăng nhập. Cả ba xử lý trọn lượt tại quầy, gồm ghi nhận theo chỉ định thực tế, theo dõi liệu trình và xử lý ngoại lệ. Chỉ OWNER và ADMIN quản lý cấu hình, danh mục, năng lực và tài khoản. Quyền khôi phục Owner và giữ khóa phục hồi dành riêng cho OWNER. Ghi riêng người thao tác, người thực hiện và căn cứ chuyên môn.

18/12/2026 · **66/66 tasks** đã kiểm tại máy, gồm R3.1 sau mốc 65/65. [Quyền thực hiện](../../../Docs/process/records.md#oc03-final-20261217) · [Mốc 18/65](../../../Docs/process/evidence/oc03-intake-2026-12-17.md) · [Mốc 29/65](../../../Docs/process/evidence/oc03-desk-2026-12-17.md) · [Kết quả, truy vết và giới hạn](../../../Docs/process/evidence/oc03-final-2026-12-17.md) · [Kế hoạch OC-04](../../../Docs/architecture/13-oc04-readiness.md). Đang chờ kiểm liên thông điều phối và thực thi tại các gói tương ứng. Chưa xác nhận G5, UAT hoặc archive.

Mỗi task là lát cắt mục tiêu dưới khoảng2 giờ gồm verification nêu trong dòng; nếu lớn hơn tách trước khi thực hiện, không cộng thành cam kết tiến độ. Dependency/migration/authority xem design và DB manifest. Mỗi Use Case có unit tests qua fake port, DB-specific dùng PG18 thật. Chỉ đánh Done khi có actual evidence; fixture/AC còn ở kế hoạch là Not Run.

[Thiết kế UI qua Google Stitch](../../../Docs/design/stitch/README.md) · Trước từng phần giao diện, gửi prompt, phong cách và mẫu. Chờ chủ dự án gửi thiết kế tương ứng rồi rà UX trước khi code UI. Các việc độc lập giữ thứ tự theo phụ thuộc.

## 1. Domain và ports

- [x] 1.1 Patient identity/duplicate checks và unit tests dữ liệu tối thiểu. INT-01
- [x] 1.2 Course pending total NULL/active total/count invariants và unit tests. INT-02 INT-03
- [x] 1.3 Kiểm state machine Walk-in/exam, quyền đảo trên y lệnh, tạm vắng trước tiếp xúc và quay lại giữ lượt, giờ chờ, số lần vượt. INT-03 INT-04 INT-09
- [x] 1.4 PatientDiagnosis/effective history/review42 invariants và unit tests truthful confirmation. INT-06
- [x] 1.5 MethodGuard usage DISTINCT execution/reset rules và unit tests count21/22. INT-05
- [x] 1.6 MethodGuard alternate+7*24h boundary/no-reset course-version-employee và unit tests FIX-METHOD-01. INT-05
- [x] 1.7 Khai báo ClinicalScope/UsageHistory/Diagnosis/Resource/Audit/Revision ports, no cross-owner SQL. INT-01 INT-03 INT-05 INT-06

- [x] 1.8 Intake eligibility theo dated window/manual gate/cutoff/extension và unit boundary tests server clock. INT-04 INT-07 INT-08
- [x] 1.9 Kiểm thay đổi cục bộ, phụ thuộc chung và trường hợp không rõ phạm vi. Bảo toàn bước đã hoặc đang làm. INT-11
- [x] 1.10 Phân biệt tạm vắng, hoãn khác ca, chờ xác minh, chờ bổ sung và một liệu trình mở. Thử cùng ca, qua ca và lượt đang dùng giường. INT-02 INT-03 INT-09 INT-12

## 2. Application

- [x] 2.1 Create/Update/SearchPatient use cases + fake-port unit tests. INT-01
- [x] 2.2 CSV dryRun/confirm use case + unit tests trùng/lỗi/rollback. INT-01
- [x] 2.3 CheckInPatientVisit use case + unit tests courseNULL/external-verified/active-visit duplicate. INT-02 INT-03 Bao gồm lượt TEMPORARILY_ABSENT. INT-09
- [x] 2.4 ToggleIntakeGate/CancelWaitingVisit use cases + unit tests paused queue/không trừ buổi. INT-02 INT-04
- [x] 2.5 StartInitialExam use case + unit tests desk/staff actual/calendar/duty. INT-03
- [x] 2.6 CompleteInitialExam use case + unit tests clinical permission/package/total/eligibility/FIXED khi thiếu quyền đảo. INT-03 INT-05 INT-06
- [x] 2.7 Confirm/SupersedePatientDiagnosis use cases + unit tests source/reason/snapshot/review42. INT-06
- [x] 2.8 GetMethodEligibility use case + unit tests reason/count/blockedUntil/patient scope. INT-05
- [x] 2.9 Clinical usage guard hooks cho commit/start/historical correction + unit tests patient-lock contracts. INT-05

- [x] 2.10 Extend/RevokeIntake và CheckIn gate hooks qua catalog port; unit tests role/reason/expiry/PAUSED/shiftEnd không đổi. INT-07 INT-08
- [x] 2.11 Xem trước và xác nhận lịch sử theo nhóm bệnh nhân, so sánh trước/sau, kiểm sai quyền, tệp đã đổi, lịch sử thiếu và mốc 21/7/42. INT-10 INT-05 INT-06
- [x] 2.12 Kiểm version của gói và mã bệnh, cặp thủ thuật trong từng order item, không ngắt chuỗi 42 khi đổi nhãn. INT-03 INT-06 INT-10
- [x] 2.13 Duyệt lại có nguồn, lý do và đúng quyền. Thử rút thủ thuật trước và sau gán, stale version và duyệt đồng thời. INT-11
- [x] 2.14 Đóng lượt hoãn và hủy khám chờ, giữ lịch sử, liên kết nhận lại, chặn trùng và sai cửa nhận. INT-04 INT-07 INT-09 INT-12
- [x] 2.15 Xác minh y lệnh ngoài, kết thúc khám thiếu dữ liệu, bổ sung không khám lại. Kiểm vai trò, phiên bản và replay. INT-03 INT-11
- [x] 2.16 Kiểm tổng lần độc lập khi duyệt và sửa, 20+2, lượt 43/44 và thay đổi lịch sử. INT-05 INT-06 INT-11
- [x] 2.17 Đối chiếu chứng cứ cũ ngay trong nhóm nhập, từ chối nhiều liệu trình mở, cảnh báo khi vượt tổng có bằng chứng, đăng nhập lại trước khi duyệt. INT-02 INT-10
- [x] 2.18 Nhóm người theo buổi, kiểm chứng cứ, quyền, dấu vân tay, nhiều dòng cùng người và sai người chính. INT-10 INT-13
- [x] 2.19 Kiểm tổng gợi ý và tổng riêng, 9/10, 10/10, 11/10, bảo lưu, hủy lượt, quyền, lý do, retry, thay đổi lịch sử và ngưỡng. INT-14 INT-15
- [x] 2.20 Tách xác nhận vượt đúng lượt và CloseCourse theo quyền. Khóa lại cả bệnh nhân, đợt và công việc liên quan, kiểm dọn và kết quả trước khi đóng. INT-14 INT-16

## 3. Infrastructure và migrations

- [x] 3.1 Viết030_intake_diagnoses sáu bảng sau010/020, nullable pending total và FK/snapshots. INT-01 INT-02 INT-03 INT-06 Kiểm unique visit gồm tạm vắng. INT-09
- [x] 3.2 Viết031_exam_reservations exam-only GiST phase, không placeholder session tables. INT-03
- [x] 3.3 Pg patient/course/visit/order repositories + PG count/duplicate/history tests. INT-01 INT-02
- [x] 3.4 Pg exam/actual desk+staff adapters + PG18 contention người khám kiêm điều trị. INT-03
- [x] 3.5 Pg usage/diagnosis history readers và indexes, distinct execution/query/review tests. INT-05 INT-06
- [x] 3.6 Kiểm upgrade path031-data ->040 không mất exam history; phối hợp OC-04 integration. INT-03

- [x] 3.7 Visit intake_window_snapshot và locked clock adapter; PG tests request đợi qua cutoff/pre-cutoff replay/rollback. INT-07 INT-08
- [x] 3.8 Sau 040 tích hợp bộ ghi lịch sử dùng chung OPS-01. Kiểm giao dịch từng người, gửi lại tệp, khóa nguồn, bước HISTORICAL có nhiều người và không tạo giữ chỗ hay phút làm giả. INT-10
- [x] 3.9 Đọc mẫu .xlsx v1 đúng trang, mã có số 0 đầu và ngày giờ. Thử trang hướng dẫn, tệp trống, tệp sai định dạng, công thức, dữ liệu nhiều nhóm và các ô AA/AB rỗng đã định dạng. INT-10
- [x] 3.10 Lưu phiên bản và phạm vi duyệt trong 030, lịch sử thay đổi qua audit. Thử rollback, xác nhận đến muộn, ánh xạ sai trong nhập dữ liệu sau 040. INT-03 INT-10 INT-11
- [x] 3.11 030 thêm mốc xét lại, lý do và Leader yêu cầu chờ trên visits theo 85A, kiểm một liệu trình mở, FK cặp khám, lượt theo ca và dữ kiện nguồn, tranh chấp ghi. 031 thử kết thúc và trả tài nguyên sau đệm. INT-02 INT-03 INT-12
- [x] 3.12 Sau 040 kiểm nhập mã đã ngừng, tách ba người và rollback nhóm, phát hiện thay đổi sau khi đã gán. INT-10 INT-05 INT-06
- [x] 3.13 Sau 040 kiểm giao dịch cả nhóm, ghi đúng primary_employee_id, giữ mọi người tham gia và tránh nhân đôi khi nạp lại. INT-13
- [x] 3.14 030 cho phép số buổi thực vượt tổng, xác nhận theo lượt và phiên bản, kiểm đồng thời và nhập cũ có bằng chứng. INT-10 INT-14 INT-15
- [x] 3.15 030 lưu thời điểm và người đóng, kiểm tranh chấp tiếp nhận, gửi lặp và dữ liệu nhập cũ. Cổng đọc trả một tiến độ từng đợt. INT-10 INT-16

## 4. Bootstrap và presentation

- [x] 4.1 Wire Use Cases/public ports ở container.ts, intake/exam schemas/routers. INT-01 INT-03 INT-04
- [x] 4.2 Diagnosis/eligibility routers và tests role/PII/reason/source/version. INT-05 INT-06
- [x] 4.3 API tests pending course -> exam complete -> queue, gate và retry/count once. INT-02 INT-03 INT-04 MarkTemporarilyAbsent/ConfirmReturn và kiểm nguyên tử nhả giữ chỗ sau khi có OC-04. INT-09

- [x] 4.4 Gate/extension/defer endpoints và raw HTTP permission/boundary/version tests; không dùng forecast0 để từ chối. INT-04 INT-07 INT-08
- [x] 4.5 Mẫu Excel .xlsx v1, xem trước và xác nhận lịch sử qua API, kiểm quyền và chống nhập lặp. INT-10
- [x] 4.6 Kiểm hợp đồng gửi xác nhận theo phạm vi, từ chối phiên bị thu hồi và phiên bản cũ, không tự cho thực hiện thủ thuật ngừng. INT-11
- [x] 4.7 Kiểm API xác minh, bổ sung, hoãn và rà soát đúng lượt. Thử phiên đã thu hồi, mã lượt cũ và retry. INT-03 INT-06 INT-12
- [x] 4.8 POST /courses/:id/close kiểm course:close, epoch, version và idempotency, trả số thực, lỗi 403/409 đúng nguyên nhân. INT-16

## 5. Frontend và kiểm chứng

- [x] 5.1 Quick intake/search/CSV preview UI và RTL branches lầnđầu/táikhám. INT-01 INT-03 Kiểm xác nhận vắng/trở lại và chặn khi giường đã dùng. INT-09
- [x] 5.2 PatientDiagnosisHistory/clinical review form và RTL immutable snapshot/no auto code choice. INT-06
- [x] 5.3 MethodEligibilityPanel count21/7day reason và RTL không client-side unlock. INT-05
- [x] 5.4 Self-review/checks/evidence INT, runtime còn thiếu giữ Not Run. INT-01 INT-02 INT-03 INT-04 INT-05 INT-06 INT-07 INT-08 INT-09 INT-10 INT-11 INT-12 INT-13
- [x] 5.5 IntakeWindowPanel/extension/defer UI và RTL manual next-ca open, cutoff, role/expiry, LEFT_WAITING không tăng buổi. INT-04 INT-07 INT-08

- [x] 5.6 Màn hình đối chiếu và kiểm luồng tệp lỗi, sửa nhóm riêng, 3/10 buổi, báo cáo và lịch sử chờ rà soát. INT-10

- [x] 5.7 Kiểm bỏ qua, bắt đầu mới, bổ sung sau, 95/100 nhóm, xuất danh sách lỗi và sửa 5 người, bảo toàn lịch sử quầy và phân quyền Điều phối viên. INT-10
- [x] 5.8 Kiểm lý do chờ chuyên môn, phần cần duyệt lại hoặc toàn bộ, không gửi tự động khi danh mục đổi. INT-11
- [x] 5.9 Thử khách trở lại khác ca, trạng thái chờ và lỗi đối chiếu có thể sửa riêng. INT-03 INT-10 INT-12
- [x] 5.10 Kiểm luồng đối chiếu người chính theo mã buổi, lỗi thiếu căn cứ, sửa riêng nhóm và không bắt nhập tệp khi dùng mới. INT-13
- [x] 5.11 Kiểm quầy thấy số dự kiến và số vượt, không bỏ qua giới hạn khác, cảnh báo lại ở lượt kế tiếp. INT-14 INT-15
- [x] 5.12 Kiểm ca 11/10, đợt kết thúc sớm, lượt hoạt động, dọn còn mở và đợt mới độc lập nhưng giữ lịch sử. INT-14 INT-16

## Bổ sung sau review tại quầy

- [x] R3.1 INT-01 INT-16 · Tìm và mở hồ sơ cũ ngay trong ngăn, giữ dữ liệu và ghi nhận tại quầy với một phiên.

[Bằng chứng R3.1 ngày 18/12/2026](../../../Docs/process/evidence/desk-three-roles-2026-12-18.md) · Kiểm thử cục bộ bằng dữ liệu giả. Chưa nghiệm thu tại phòng khám.

[Kiểm hồi quy INT-10-S15](../../../Docs/process/evidence/oc06-release-remediation-2026-12-20.md) ghi tải mẫu độc lập và đọc workbook có ô AA/AB định dạng rỗng.
