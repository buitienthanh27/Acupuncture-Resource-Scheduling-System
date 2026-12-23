# Tasks — introduce-configurable-automatic-dispatch

[Quyết định ba vai trò tại quầy](../../../Docs/process/records.md#desk-roles-20261218) · Chỉ Chủ phòng khám (OWNER), Quản trị viên (ADMIN) và Điều phối viên (TEAM_LEAD) đăng nhập. Cả ba xử lý trọn lượt tại quầy, gồm ghi nhận theo chỉ định thực tế, theo dõi liệu trình và xử lý ngoại lệ. Chỉ OWNER và ADMIN quản lý cấu hình, danh mục, năng lực và tài khoản. Quyền khôi phục Owner và giữ khóa phục hồi dành riêng cho OWNER. Ghi riêng người thao tác, người thực hiện và căn cứ chuyên môn.

18/12/2026 · **66/66 tasks** đã kiểm tại máy, gồm R3.1 sau mốc 65/65. [Review và kiểm thử cuối](../../../Docs/process/evidence/oc04-final-2026-12-18.md) · [Chuẩn bị OC-05](../../../Docs/architecture/14-oc05-readiness.md). [Bằng chứng điều phối và giới hạn](../../../Docs/process/evidence/oc04-dispatch-2026-12-18.md) · [Phạm vi đã giao](../../../Docs/process/records.md#oc04-start-20261218) · [Migration 040 phục vụ OC-03](../../../Docs/process/evidence/oc03-desk-2026-12-17.md) · [Kế hoạch](../../../Docs/architecture/13-oc04-readiness.md). Đã có backend cục bộ trên nền `1697c44`. Hoàn thành tại máy phát triển. Chưa nghiệm thu trên máy khách, chưa đóng gói hoặc archive. [Đã rà 34 khung Stitch 44–49](../../../Docs/design/stitch/10-oc04-review.md) và [kiểm giao diện, API, giới hạn điều phối](../../../Docs/process/evidence/oc04-ui-2026-12-18.md). Không tự commit, push hoặc archive.

Mỗi task là lát cắt mục tiêu dưới khoảng2 giờ gồm verification nêu trong dòng; nếu lớn hơn tách trước khi thực hiện, không cộng thành cam kết tiến độ. Dependency/migration/authority xem design và DB manifest. Mỗi Use Case có unit tests qua fake port, DB-specific dùng PG18 thật. Chỉ đánh Done khi có actual evidence; fixture/AC còn ở kế hoạch là Not Run.

[Thiết kế UI qua Google Stitch](../../../Docs/design/stitch/README.md) · Trước từng phần giao diện, gửi prompt, phong cách và mẫu. Chờ chủ dự án gửi thiết kế tương ứng rồi rà UX trước khi code UI. Các việc độc lập giữ thứ tự theo phụ thuộc.

## 1. Preflight và contracts

- [x] 1.1 Dùng quyết định036..040 và review artifacts đúng revision/main, không hỏi lại D-* đã chốt. DSP-01 DSP-08 DSP-10
- [x] 1.2 Định nghĩa snapshot/cohort/horizon/expected versions/actual-planned DTOs và unit roundtrip. DSP-02 DSP-06 SIM-01
- [x] 1.3 Định nghĩa manifest/score/termination/candidate budget contract và tests. SIM-01 SIM-04 SIM-05

- [x] 1.4 ForecastProfile/mix/exam-ratio/rounding/counters/unknown/epoch DTO contracts và unit roundtrip. DSP-11

## 2. Domain

- [x] 2.1 Resource/qualification/availability filter và unit tests dynamic/drain/hybrid. DSP-01 DSP-08
- [x] 2.2 Availability-before-continuity selector và unit tests busy-old/free-new/equal-free/cross-course. DSP-10
- [x] 2.3 FIXED mặc định, FLEXIBLE theo phạm vi y lệnh, gói, chính sách và bounded enumeration và unit tests catalog k>3/Scenario A/B. DSP-03
- [x] 2.4 Kiểm CLOSEOUT thay người, giữ cả giường lẫn người dọn trong đệm, hợp thời gian trùng và ví dụ 45 phút. DSP-04
- [x] 2.5 Monitor sweep-line/trần cá nhân, thiếu trần hoặc giảm trần và unit tests open actual/end-before-start/no double count. DSP-09
- [x] 2.6 Actual/planned occupancy và replan-only-unstarted invariants + unit tests. DSP-07
- [x] 2.7 Independent validator completeness/qualification/guard/no-overlap + invalid fixtures. SIM-02 DSP-02
- [x] 2.8 Validator thứ tự chờ trước score, test 45/22/22, người chưa phục vụ và tie-break ổn định. DSP-13 SIM-05
- [x] 2.9 Deterministic batch generator/candidate budget + replay unit tests. SIM-04

- [x] 2.10 ShiftEnd plan validator gồm exam/CLOSEOUT/buffers/cleanup và unit tests unstarted-vs-running overrun. DSP-12
- [x] 2.11 Kiểm khoảng kỹ năng theo bước, năng lực tách trần giám sát, phiên bản, mục đang giữ và ưu tiên sau lọc trong lịch thật, dự báo và mô phỏng. DSP-01 DSP-02 DSP-10 DSP-11 SIM-01 SIM-02
- [x] 2.12 Kiểm đúng ca và đủ chỉ định trong validator, tách lượt thiếu căn cứ khỏi dự báo và không cộng lượt vượt. DSP-02 DSP-11 DSP-12 DSP-14 SIM-02
- [x] 2.13 Sinh phương án đồng thời không loại sớm nhân viên mới, giữ mốc khách trước và so 1 với 2 lượt song song. DSP-10 DSP-13 SIM-05
- [x] 2.14 Kiểm chuyển máy chiếm đồng thời người và máy, không tính hai lần và không cộng người thực hiện giả. DSP-04 SIM-02
- [x] 2.15 Kiểm bộ tạo khoảng và so lịch cả hai ưu tiên, 40/10 phút, thiếu thiết bị, số giường bằng 0 và thay đổi người trực. DSP-18 SIM-05

## 3. Application

- [x] 3.1 EvaluateDispatch orchestration/read-only snapshot/cancellation/reasons + unit tests. DSP-01 DSP-02 DSP-03 DSP-10 Trả lý do vượt, số lượt và hạn nhắc Leader 2 lượt hoặc 30 phút. DSP-13 DSP-14
- [x] 3.2 CommitDispatch locked resource/patient/employee/config revalidation + unit tests. DSP-06 DSP-08 DSP-09 Kiểm thay đổi hàng chờ, song song, retry, xác nhận ngoại lệ và ghi một lần theo cặp visit. DSP-13 DSP-14
- [x] 3.3 Idempotent replay/conflict/hash-diff handling + unit tests whole tx, no partial write. DSP-06
- [x] 3.4 ReplanUnstartedSteps/auto trigger handler + unit tests paused intake/current work preserved. DSP-05 DSP-07
- [x] 3.5 RunCapacitySimulation manifest/isolation + unit tests no real allocations. SIM-01 SIM-03 So cận 117/135, không ghi lần vượt từ dự báo/mô phỏng. DSP-13 DSP-14
- [x] 3.6 ReadSimulationComparison metrics/bounds/marginals + unit tests N/A and horizon. SIM-03 SIM-05

- [x] 3.7 ForecastRemainingShiftCapacity Use Case/public snapshot/worker port và fake-port tests queue-before-new/read-only/full-shift. DSP-11 DSP-12
- [x] 3.8 Kiểm DSP-05-S1..S7, Auto với SYSTEM khi thu nhỏ, khóa, đổi hoặc hết phiên, Thoát có xác nhận, không mượn cookie, đổi về Gợi ý lúc đang tính, hết ca và chặn khi phục hồi. DSP-05 DSP-06 DSP-12
- [x] 3.9 Chặn Auto sau sự cố trước lúc xét và trước commit, giữ qua đổi phiên và chế độ. Kiểm người xác nhận, trạng thái cũ và xét lại khi đủ điều kiện. DSP-05 DSP-06
- [x] 3.10 Đọc lại ca, lịch sử, quyết định đúng lượt và tổng số lần trong chỉ định khi ghi. Thử đổi ca và nhập thêm sau gợi ý. DSP-02 DSP-06 DSP-12
- [x] 3.11 Kiểm xét lại khi nghỉ đột xuất, chờ hẹn giờ, không có sự kiện, khởi động lại và đổi chế độ. DSP-15 DSP-16
- [x] 3.12 Phân biệt hết thời gian, hủy và thiếu chứng cứ. Thử Auto, Gợi ý, số có điều kiện và không ghi từ dự báo. DSP-11 DSP-17 SIM-04
- [x] 3.13 Kiểm cấu hình đổi sau gợi ý, xác nhận vượt đã cũ, không giữ chỗ sớm, phần đã chạy được bảo toàn. DSP-02 DSP-18
- [x] 3.14 Kiểm dừng bất thường rồi thoát sạch khi còn chặn và đổi ưu tiên giữa tính và ghi. Không commit theo cờ hay configVersion cũ. DSP-05 DSP-18

## 4. Infrastructure và migrations

- [x] 4.1 Viết040 session/steps (gồm HISTORICAL của INT-10, chống tạo từ luồng trạm) và ALTER031 owner/FKs/phase constraints, schema26 final. DSP-06
- [x] 4.2 PG scoped repositories/actual holds + integration create/release/transition. DSP-06 DSP-07
- [x] 4.3 Public ResourceCommit/Audit/Revision adapters cùng PoolClient + integration rollback/stale config. DSP-06
- [x] 4.4 Employee lock protocol và50x PG contention different-bed/setup-separated/last-monitor-slot. DSP-09 Kiểm hạ trần đồng thời và xếp lại visit sau hủy RESERVED trước tiếp xúc. DSP-06
- [x] 4.5 Patient lock/method guard contention và direct/exam overlap PG18 tests. DSP-02 DSP-04 DSP-06
- [x] 4.6 PG idempotency same-key/same-payload/different-payload concurrent và rollback tests. DSP-06
- [x] 4.7 PG stale duty/qualification/policy + actual overrun/cleanup/replan tests. DSP-07 DSP-08
- [x] 4.8 Worker-thread adapter watchdog/cancel/batch bridge và HTTP/SSE responsiveness tests. SIM-04

- [x] 4.9 ReadSnapshotRunner/public-reader adapters và PG consistency/no-write tests; đóng connection trước CPU worker search. DSP-11
- [x] 4.10 Kiểm tích hợp với tín hiệu dừng bất thường, đóng mở lại, đồng thời xác nhận, không replay sau khi đã ghi và không vượt OPS-05. DSP-05 DSP-06
- [x] 4.11 Migration 040 kiểm cặp FK ghép với 010. Thử ứng dụng và PostgreSQL từ chối sai cặp cho bước trực tiếp, máy và lịch sử, rollback trọn giao dịch. DSP-06
- [x] 4.12 040 bảo vệ đoạn giường, xác minh chưa dùng khi trả chỗ, kiểm cập nhật đồng thời với OC-05. DSP-07
- [x] 4.13 040 thử khóa nhóm đồng thời, nguồn lực chuyển máy và xác minh tiếp xúc đến muộn, rollback nguyên tử. DSP-04 DSP-06 DSP-15
- [x] 4.14 040 lưu mốc dọn, khoảng tạm ngừng, nhận bàn giao và phiên bản đã xét. Kiểm không ghi trùng, sai đoạn hoặc mất giữ chỗ thực tế. DSP-06 DSP-07 DSP-18

## 5. Bootstrap và HTTP

- [x] 5.1 Wire scopes/ports/dispatcher/validator/worker/use cases ở container.ts. DSP-06 SIM-02 SIM-04
- [x] 5.2 Dispatch evaluate/commit/mode schemas/routers + API permission/stale/manual reason tests. DSP-05 DSP-06
- [x] 5.3 Simulation routes/manifest/result APIs + tests synthetic/limits/cancel. SIM-01 SIM-03 SIM-04

- [x] 5.4 Read-only shift-capacity evaluate route, profile/cancel/overload và API tests permission/stale/unknown/no reservation. DSP-11
- [x] 5.5 Kiểm dispatch:mode cho tiếp tục Auto của cả ba vai trò, từ chối phiên đã thu hồi, chặn đề xuất vừa mất hiệu lực vì thủ thuật bị ngừng. DSP-02 DSP-05 DSP-06
- [x] 5.6 Kiểm quyền đặt chờ, mốc sai ca, xác nhận chưa tiếp xúc và ngăn chốt hai đường khi timeout. DSP-15 DSP-16 DSP-17

## 6. Frontend

- [x] 6.1 Recommendation UI reasons/available-before-old và RTL busy-old cases. DSP-10
- [x] 6.2 Manual dispatch/version/conflict UI và RTL no-hard-constraint bypass. DSP-05 DSP-06
- [x] 6.3 Simulation compare UI horizon/within-H/drain-end/bounds/timeout và RTL. SIM-03 SIM-04 SIM-05

- [x] 6.4 RemainingCapacityPanel feature UI và RTL four counts/profile/exam assumptions/best-found/unknown/0advisory, OC-05 tích hợp Dashboard. DSP-11
- [x] 6.5 Kiểm lý do thay người, mốc xét lại, nhãn giới hạn và số chưa tính, không tự duyệt khi đổi chế độ. DSP-11 DSP-15 DSP-16 DSP-17

## 7. Fixtures và verification

- [x] 7.1 Tạo synthetic fixtures resources/arrivals/mix/qualification/duty/usage history có seed/hash. DSP-01 DSP-02 SIM-01
- [x] 7.2 Chạy validator fixtures thiếu closeout/vượt cap/overlap và replay candidate budget. DSP-04 DSP-09 SIM-02 SIM-04
- [x] 7.3 Chạy paired marginal scenarios cùng cohort/horizon và lưu schedules/assumptions/results. SIM-03 SIM-05
- [x] 7.4 Run PG18 contention/worker/perf relevant, self-review trace và records; no fake PostgreSQL/optimality claim. DSP-06 DSP-09 DSP-10 SIM-04 SIM-05
- [x] 7.5 FIX-SHIFT-01..04 fixtures và tests3total−1waiting=2additional, full horizon>120m, exam/monitor/guard/cleanup constraints. DSP-11 DSP-12
- [x] 7.6 Kiểm 2 giường 2 người, 10 chờ 3 thiếu, xác minh người chính qua INT-13, máy trống nhưng người chuyển bận và replay khi dừng sớm. DSP-04 DSP-10 DSP-11 DSP-17 SIM-01 SIM-02 SIM-05
- [x] 7.7 So kết quả trực tuyến, dự báo và mô phỏng trên cùng đầu vào khi thêm thủ thuật, giảm giường, thay nhân sự và đảo tiêu chí phụ. DSP-18 SIM-05

## Bổ sung sau review tại quầy

- [x] R3.1 DSP-05 DSP-16 · Quyền điều phối ba vai trò, quản lý cấu hình riêng, xác nhận dùng chung và nhấp ngoài để đóng.

[Bằng chứng R3.1 ngày 18/12/2026](../../../Docs/process/evidence/desk-three-roles-2026-12-18.md) · Kiểm thử cục bộ bằng dữ liệu giả. Chưa nghiệm thu tại phòng khám.
