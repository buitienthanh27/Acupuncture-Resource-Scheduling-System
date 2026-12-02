# Tasks — introduce-configurable-automatic-dispatch

Revision 01/12/2026: **0/36 tasks implementation hoàn thành**. Owner: chủ dự án/Codex local theo scope; bản sửa chờ review, không tự apply/commit/push/archive.

Mỗi task là lát cắt mục tiêu dưới khoảng2 giờ gồm verification nêu trong dòng; nếu lớn hơn tách trước khi thực hiện, không cộng thành cam kết tiến độ. Dependency/migration/authority xem design và DB manifest. Mỗi Use Case có unit tests qua fake port, DB-specific dùng PG18 thật. Chỉ đánh Done khi có actual evidence; fixture/AC còn ở kế hoạch là Not Run.

## 1. Preflight và contracts

- [ ] 1.1 Dùng quyết định036..040 và review artifacts đúng revision/main, không hỏi lại D-* đã chốt. DSP-01 DSP-08 DSP-10
- [ ] 1.2 Định nghĩa snapshot/cohort/horizon/expected versions/actual-planned DTOs và unit roundtrip. DSP-02 DSP-06 SIM-01
- [ ] 1.3 Định nghĩa manifest/score/termination/candidate budget contract và tests. SIM-01 SIM-04 SIM-05

## 2. Domain

- [ ] 2.1 Resource/qualification/availability filter và unit tests dynamic/drain/hybrid. DSP-01 DSP-08
- [ ] 2.2 Availability-before-continuity selector và unit tests busy-old/free-new/equal-free/cross-course. DSP-10
- [ ] 2.3 Order FIXED/FLEXIBLE bounded enumeration và unit tests catalog k>3/Scenario A/B. DSP-03
- [ ] 2.4 Step expansion/buffers/closeout fallback và unit tests physical windows. DSP-04
- [ ] 2.5 Monitor sweep-line/max capacity và unit tests open actual/end-before-start/no double count. DSP-09
- [ ] 2.6 Actual/planned occupancy và replan-only-unstarted invariants + unit tests. DSP-07
- [ ] 2.7 Independent validator completeness/qualification/guard/no-overlap + invalid fixtures. SIM-02 DSP-02
- [ ] 2.8 Score cohort/completedWithinH/unserved waiting/load/canonical tie-break + unit tests. SIM-05
- [ ] 2.9 Deterministic batch generator/candidate budget + replay unit tests. SIM-04

## 3. Application

- [ ] 3.1 EvaluateDispatch orchestration/read-only snapshot/cancellation/reasons + unit tests. DSP-01 DSP-02 DSP-03 DSP-10
- [ ] 3.2 CommitDispatch locked resource/patient/employee/config revalidation + unit tests. DSP-06 DSP-08 DSP-09
- [ ] 3.3 Idempotent replay/conflict/hash-diff handling + unit tests whole tx, no partial write. DSP-06
- [ ] 3.4 ReplanUnstartedSteps/auto trigger handler + unit tests paused intake/current work preserved. DSP-05 DSP-07
- [ ] 3.5 RunCapacitySimulation manifest/isolation + unit tests no real allocations. SIM-01 SIM-03
- [ ] 3.6 ReadSimulationComparison metrics/bounds/marginals + unit tests N/A and horizon. SIM-03 SIM-05

## 4. Infrastructure và migrations

- [ ] 4.1 Viết040 session/steps và ALTER031 owner/FKs/phase constraints, schema26 final. DSP-06
- [ ] 4.2 PG scoped repositories/actual holds + integration create/release/transition. DSP-06 DSP-07
- [ ] 4.3 Public ResourceCommit/Audit/Revision adapters cùng PoolClient + integration rollback/stale config. DSP-06
- [ ] 4.4 Employee lock protocol và50x PG contention different-bed/setup-separated/last-monitor-slot. DSP-09
- [ ] 4.5 Patient lock/method guard contention và direct/exam overlap PG18 tests. DSP-02 DSP-04 DSP-06
- [ ] 4.6 PG idempotency same-key/same-payload/different-payload concurrent và rollback tests. DSP-06
- [ ] 4.7 PG stale duty/qualification/policy + actual overrun/cleanup/replan tests. DSP-07 DSP-08
- [ ] 4.8 Worker-thread adapter watchdog/cancel/batch bridge và HTTP/SSE responsiveness tests. SIM-04

## 5. Bootstrap và HTTP

- [ ] 5.1 Wire scopes/ports/dispatcher/validator/worker/use cases ở container.ts. DSP-06 SIM-02 SIM-04
- [ ] 5.2 Dispatch evaluate/commit/mode schemas/routers + API permission/stale/manual reason tests. DSP-05 DSP-06
- [ ] 5.3 Simulation routes/manifest/result APIs + tests synthetic/limits/cancel. SIM-01 SIM-03 SIM-04

## 6. Frontend

- [ ] 6.1 Recommendation UI reasons/available-before-old và RTL busy-old cases. DSP-10
- [ ] 6.2 Manual dispatch/version/conflict UI và RTL no-hard-constraint bypass. DSP-05 DSP-06
- [ ] 6.3 Simulation compare UI horizon/within-H/drain-end/bounds/timeout và RTL. SIM-03 SIM-04 SIM-05

## 7. Fixtures và verification

- [ ] 7.1 Tạo synthetic fixtures resources/arrivals/mix/qualification/duty/usage history có seed/hash. DSP-01 DSP-02 SIM-01
- [ ] 7.2 Chạy validator fixtures thiếu closeout/vượt cap/overlap và replay candidate budget. DSP-04 DSP-09 SIM-02 SIM-04
- [ ] 7.3 Chạy paired marginal scenarios cùng cohort/horizon và lưu schedules/assumptions/results. SIM-03 SIM-05
- [ ] 7.4 Run PG18 contention/worker/perf relevant, self-review trace và records; no fake PostgreSQL/optimality claim. DSP-06 DSP-09 DSP-10 SIM-04 SIM-05
