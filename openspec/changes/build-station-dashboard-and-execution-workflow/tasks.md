# Tasks — build-station-dashboard-and-execution-workflow

[Quyết định ba vai trò tại quầy](../../../Docs/process/records.md#desk-roles-20261218) · Chỉ Chủ phòng khám (OWNER), Quản trị viên (ADMIN) và Điều phối viên (TEAM_LEAD) đăng nhập. Cả ba xử lý trọn lượt tại quầy, gồm ghi nhận theo chỉ định thực tế, theo dõi liệu trình và xử lý ngoại lệ. Chỉ OWNER và ADMIN quản lý cấu hình, danh mục, năng lực và tài khoản. Quyền khôi phục Owner và giữ khóa phục hồi dành riêng cho OWNER. Ghi riêng người thao tác, người thực hiện và căn cứ chuyên môn.

18/12/2026 · **53/53 tasks** đã kiểm tại máy. [Phạm vi bắt đầu OC-05](../../../Docs/process/records.md#oc04-accept-oc05-start-20261218) · [Bằng chứng và giới hạn](../../../Docs/process/evidence/oc05-execution-2026-12-18.md). Đã nhận Stitch 50–57. [Review và kiểm thử tại quầy](../../../Docs/process/evidence/oc05-ui-2026-12-18.md). [Đối chiếu 20 mục còn lại và hồi quy OC-01 đến OC-05](../../../Docs/process/evidence/oc05-final-2026-12-18.md). Bản đóng gói QA dùng dữ liệu thử. Cài trên máy khách và UAT còn Not Run.

Mỗi task là lát cắt mục tiêu dưới khoảng2 giờ gồm verification nêu trong dòng; nếu lớn hơn tách trước khi thực hiện, không cộng thành cam kết tiến độ. Dependency/migration/authority xem design và DB manifest. Mỗi Use Case có unit tests qua fake port, DB-specific dùng PG18 thật. Chỉ đánh Done khi có actual evidence; fixture/AC còn ở kế hoạch là Not Run.

[Thiết kế UI qua Google Stitch](../../../Docs/design/stitch/README.md) · Trước từng phần giao diện, gửi prompt, phong cách và mẫu. Chờ chủ dự án gửi thiết kế tương ứng rồi rà UX trước khi code UI. Các việc độc lập giữ thứ tự theo phụ thuộc.

## 1. Domain và ports

- [x] 1.1 Session/Step/outcome state machine + unit tests actual/closeout/awaiting cleanup. EXE-02 EXE-03
- [x] 1.2 Interrupted counted/preserved và course-counted-once invariants + unit tests. EXE-03 EXE-04
- [x] 1.3 Kiểm quyền người xác nhận và nhân viên thực sự hoàn tất công việc. EXE-05
- [x] 1.4 Actual participant/machine segments và method execution grouping invariants + unit tests. EXE-02 EXE-04
- [x] 1.5 Khai báo snapshot/invalidation/registry ports, revision string và minimal payload tests. EXE-01 EXE-05 EXE-06

- [x] 1.6 Board snapshot+event epoch/revision contracts và unit tests không so revision giữa epochs. EXE-06
- [x] 1.7 Mô hình giờ ghi, đoạn thực tế, PAUSED, phiên bản đính chính và xác nhận đã thấy. Kiểm không sinh lần mới. EXE-09 EXE-10 EXE-11 EXE-12

## 2. Application

- [x] 2.1 GetStationBoard use cases + unit tests scope/PII/freshness. EXE-01 EXE-05
- [x] 2.2 StartSessionStep use case + tests actual holds/duty/method21/7 guard/version. EXE-02
- [x] 2.3 CompleteSessionStep/ConfirmCloseout use cases + tests performer khác actor và count distinct. EXE-02
- [x] 2.4 FinishTreatment use case + tests đủ required steps, outcome/count flags. EXE-02 EXE-03
- [x] 2.5 ConfirmCleanup use case + tests min buffer/preserved/count-once/reconfirm. EXE-03 Kiểm quyền cleanup:confirm cho cả hai lệnh, đúng đoạn giường, đệm chung, giữ người dọn thực, dọn giường cũ không tăng buổi. EXE-07
- [x] 2.6 SwapFaultyMachine use case + tests unavailable replacement/segment history. EXE-04 RecordResourceIncident báo hai vai trò khi thiếu máy, giường hỏng, mất giám sát. EXE-07
- [x] 2.7 ReassignStaff/HandoffMonitor coordinator + tests qualification/availability/cap/pending-duty finalization. EXE-04 TransferBed có xác nhận chuyên môn và xử lý đích bận. EXE-07
- [x] 2.8 AmendSessionOrder use case + tests clinical authority/method guard/no touching actual. EXE-04
- [x] 2.9 InterruptSession use case + tests count/preserve/actual-vs-planned release. EXE-04
- [x] 2.10 Kiểm duyệt khi sửa chỉ định, rút thủ thuật sau phân giường, đúng năng lực bàn giao. Giữ việc đã bắt đầu và trách nhiệm hiện tại. EXE-02 EXE-04
- [x] 2.11 Ghi tiếp xúc theo đoạn trước hoặc trong lần bắt đầu, giữ giờ cũ, kiểm chỉ định sửa và không cộng buổi khi chỉ dọn. EXE-02 EXE-03 EXE-04
- [x] 2.12 Kiểm thay người trước tiếp xúc, dữ liệu thay đổi, quyền xác nhận và phân biệt bàn giao thật. EXE-02 EXE-04 EXE-07
- [x] 2.13 Kiểm giờ muộn, tranh lịch, dừng và tiếp tục có xác nhận, bàn giao trực tiếp cùng lần và từ chối phiên bản cũ. EXE-09
- [x] 2.14 Kiểm mốc dọn riêng hoặc chung, hai lệnh xác nhận, ngoại lệ người trực quầy và xung đột người thay. EXE-03 EXE-10
- [x] 2.15 Kiểm đính chính đúng phạm vi, lý do và căn cứ, hai bản cạnh tranh, hoàn tác giao dịch khi lỗi. EXE-11

## 3. Infrastructure và presentation

- [x] 3.1 Implement actual segment/history repositories/audit schemas + PG tests preserving machine/staff. EXE-02 EXE-04 Kiểm nguyên tử lịch sử nhiều giường, rollback và khoảng mất giám sát. EXE-07
- [x] 3.2 Implement after-commit invalidation/ConnectionRegistry + stream lifecycle unit/integration tests. EXE-06
- [x] 3.3 Implement subscribe-ready/heartbeat-durable-revision/no-replay-resync SSE handlers. EXE-06
- [x] 3.4 Wire execution/board routers và current auth/permission/scope checks. EXE-02 EXE-05
- [x] 3.5 PG integration cleanup count/bảo lưu/gửi trùng tại quầy và min buffer. EXE-02 EXE-03
- [x] 3.6 Stream integration drop/reorder/reconnect/subscribe-snapshot race/restart-before-emit/slow client. EXE-06
- [x] 3.7 Stream integration auth revoke/logout/handoff scope phối hợp SEC-04. EXE-05 EXE-06
- [x] 3.8 Thử giao dịch tiếp xúc, nhả chỗ, sai phiên bản và xác nhận vệ sinh theo đúng đoạn sau đổi ca. EXE-02 EXE-03
- [x] 3.9 Ghi người chuyển máy và khoảng bận chung, kiểm xác nhận trùng, không tạo người thực hiện giả. EXE-02 EXE-05
- [x] 3.10 PG18 sau 040. Kiểm khoảng gián đoạn, ai làm từng đoạn, giờ ghi, xác nhận nhắc, không nhả giường sớm và chống gửi lại. EXE-09 EXE-10 EXE-11 EXE-12

## 4. Frontend

- [x] 4.1 StationDashboard3 groups/queue/controls theo permission + RTL Windows flow. EXE-01 RTL nhắc Leader hai lượt/30 phút không cần SSE và tạm vắng/trở lại. EXE-01
- [x] 4.2 StationCard countdown/overdue/start/closeout/finish/cleanup + RTL no timer release. EXE-02 EXE-03
- [x] 4.3 EmployeeDutyStrip pending handoff và available-first explanations + RTL phối hợp CAT-06/DSP-10. EXE-01 EXE-04
- [x] 4.4 Exception drawer swap/handoff/amend/interrupt + RTL preserve/count outcome. EXE-04 Hiển thị sự cố, bàn giao và theo dõi dọn giường cũ. EXE-07
- [x] 4.5 Kiểm xác nhận đúng nhân viên và actor riêng, không có trang cá nhân, API, preview hoặc công tắc cũ. EXE-05
- [x] 4.6 SSE hooks subscribe-buffer-snapshot/coalesce/stale/revoke-clear + RTL fake time/reordering. EXE-06

- [x] 4.7 Tích hợp IntakeWindowPanel/RemainingCapacityPanel lên Dashboard và RTL role/asOf/stale/unknown/queue action. EXE-01
- [x] 4.8 Thử hai cách ghi tiếp xúc, trạng thái chưa xác minh và cảnh báo giới hạn khi thêm mục. EXE-01 EXE-02 EXE-04
- [x] 4.9 Kiểm hiển thị mốc chờ, lý do thay người, nhóm đồng thời, hết thời gian và ước tính tách phần chưa rõ. EXE-01 EXE-04 EXE-06
- [x] 4.10 Sau Stitch, kiểm thao tác ghi muộn, dừng, bàn giao, vệ sinh và đính chính đúng người. Hiện tiến độ vượt tổng và nguồn cấu hình. EXE-01 EXE-09 EXE-10 EXE-11 EXE-12
- [x] 4.11 Hiển thị đúng quyền xác nhận vượt, kết thúc đợt, đổi ưu tiên và lý do còn chặn. Không tự đóng theo số buổi. EXE-01

## 5. End-to-end và verification

- [x] 5.1 Playwright centralized-only operation với clinical role và duty switch, không cần điện thoại. EXE-01 EXE-03
- [x] 5.2 Playwright đổi người trực quầy, gửi trùng, bàn giao và thu hồi quyền khi đang mở SSE. EXE-02 EXE-05 EXE-06
- [x] 5.3 Kiểm bàn phím, focus khi SSE đổi thứ tự, đúng người và giường, tương phản, không âm thanh và dữ liệu cũ theo NFR-08. Tách kết quả browser và bản cài ở hai kích thước. EXE-01 EXE-05 EXE-06
- [x] 5.4 Self-review/run checks/evidence, giữ Not Run cho UI/PG chưa thực thi. EXE-01 EXE-02 EXE-03 EXE-04 EXE-05 EXE-06
- [x] 5.5 Playwright shift cutoff/gia hạn, forecast0advisory và PITR epoch cache/pending-intent reset; phiên đang chạy vẫn closeout/cleanup an toàn. EXE-01 EXE-02 EXE-06

- [x] 5.6 Kiểm X, khay, nhắc việc không lộ thông tin, giữ phiên, hết hạn 30 phút hoặc 10 giờ, đồng bộ kết quả Auto, hủy và xác nhận Thoát. EXE-08
- [x] 5.7 Kiểm sau crash, tải lại, quyền xác nhận, lệnh đã ghi nhưng mất phản hồi và trạng thái Auto đang chờ, phân biệt thu nhỏ và phục hồi dữ liệu. EXE-08 EXE-06
- [x] 5.8 Kiểm tiếp tục Auto với ba vai trò có dispatch:mode, từ chối phiên thu hồi, xác nhận lại không tự bắt đầu. EXE-08
- [x] 5.9 Kiểm bản cài khi thu nhỏ, đổi người, hết phiên, hai cảnh báo đồng thời, xác nhận từng việc và mở lại, không lộ dữ liệu. EXE-08 EXE-12
- [x] 5.10 Kiểm đổi người cùng ngày, qua nửa đêm, rollback đồng bộ dữ liệu và nhắc từng ngày, tệp cũ nguyên vẹn. EXE-11
