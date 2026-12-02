# Tasks — build-station-dashboard-and-execution-workflow

Revision 01/12/2026: **0/31 tasks implementation hoàn thành**. Owner: chủ dự án/Codex local theo scope; bản sửa chờ review, không tự apply/commit/push/archive.

Mỗi task là lát cắt mục tiêu dưới khoảng2 giờ gồm verification nêu trong dòng; nếu lớn hơn tách trước khi thực hiện, không cộng thành cam kết tiến độ. Dependency/migration/authority xem design và DB manifest. Mỗi Use Case có unit tests qua fake port, DB-specific dùng PG18 thật. Chỉ đánh Done khi có actual evidence; fixture/AC còn ở kế hoạch là Not Run.

## 1. Domain và ports

- [ ] 1.1 Session/Step/outcome state machine + unit tests actual/closeout/awaiting cleanup. EXE-02 EXE-03
- [ ] 1.2 Interrupted counted/preserved và course-counted-once invariants + unit tests. EXE-03 EXE-04
- [ ] 1.3 Own-step/monitor scope policies + unit tests self không cleanup/whole finish. EXE-05
- [ ] 1.4 Actual participant/machine segments và method execution grouping invariants + unit tests. EXE-02 EXE-04
- [ ] 1.5 Khai báo snapshot/self tasks/invalidation/registry ports, revision string và minimal payload tests. EXE-01 EXE-05 EXE-06

## 2. Application

- [ ] 2.1 GetStationBoard/GetPractitionerTasks use cases + unit tests scope/PII/freshness. EXE-01 EXE-05
- [ ] 2.2 StartSessionStep use case + tests actual holds/duty/method21/7 guard/version. EXE-02
- [ ] 2.3 CompleteSessionStep/ConfirmCloseout use cases + tests performer khác actor và count distinct. EXE-02
- [ ] 2.4 FinishTreatment use case + tests đủ required steps, outcome/count flags. EXE-02 EXE-03
- [ ] 2.5 ConfirmCleanup use case + tests min buffer/preserved/count-once/reconfirm. EXE-03
- [ ] 2.6 SwapFaultyMachine use case + tests unavailable replacement/segment history. EXE-04
- [ ] 2.7 ReassignStaff/HandoffMonitor coordinator + tests qualification/availability/cap/pending-duty finalization. EXE-04
- [ ] 2.8 AmendSessionOrder use case + tests clinical authority/method guard/no touching actual. EXE-04
- [ ] 2.9 InterruptSession use case + tests count/preserve/actual-vs-planned release. EXE-04

## 3. Infrastructure và presentation

- [ ] 3.1 Implement actual segment/history repositories/audit schemas + PG tests preserving machine/staff. EXE-02 EXE-04
- [ ] 3.2 Implement after-commit invalidation/ConnectionRegistry + stream lifecycle unit/integration tests. EXE-06
- [ ] 3.3 Implement subscribe-ready/heartbeat-durable-revision/no-replay-resync SSE handlers. EXE-06
- [ ] 3.4 Wire execution/tasks/preview routers và current auth/permission/scope checks. EXE-02 EXE-05
- [ ] 3.5 PG integration cleanup count/bảo lưu/concurrent Leader-Mobile và min buffer. EXE-02 EXE-03
- [ ] 3.6 Stream integration drop/reorder/reconnect/subscribe-snapshot race/restart-before-emit/slow client. EXE-06
- [ ] 3.7 Stream integration auth revoke/mobile-off/handoff scope phối hợp SEC-04. EXE-05 EXE-06

## 4. Frontend

- [ ] 4.1 StationDashboard3 groups/queue/controls theo permission + RTL desktop/no-Mobile flow. EXE-01
- [ ] 4.2 StationCard countdown/overdue/start/closeout/finish/cleanup + RTL no timer release. EXE-02 EXE-03
- [ ] 4.3 EmployeeDutyStrip pending handoff và available-first explanations + RTL phối hợp CAT-06/DSP-10. EXE-01 EXE-04
- [ ] 4.4 Exception drawer swap/handoff/amend/interrupt + RTL preserve/count outcome. EXE-04
- [ ] 4.5 Practitioner page own tasks/monitor và read-only preview + RTL mobile/scope/feature-off. EXE-05
- [ ] 4.6 SSE hooks subscribe-buffer-snapshot/coalesce/stale/revoke-clear + RTL fake time/reordering. EXE-06

## 5. End-to-end và verification

- [ ] 5.1 Playwright centralized-only operation với clinical role và duty switch, không cần điện thoại. EXE-01 EXE-03
- [ ] 5.2 Playwright Leader+Practitioner concurrent step, handoff và revoke while stream open. EXE-02 EXE-05 EXE-06
- [ ] 5.3 Browser keyboard/viewport/contrast/audio fallback và stale UX theo NFR-08. EXE-01 EXE-05 EXE-06
- [ ] 5.4 Self-review/run checks/evidence, giữ Not Run cho UI/PG chưa thực thi. EXE-01 EXE-02 EXE-03 EXE-04 EXE-05 EXE-06
