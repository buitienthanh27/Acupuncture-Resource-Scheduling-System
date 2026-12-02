# Tasks — establish-clinicflow-local-foundation

Revision 01/12/2026: **0/20 tasks implementation hoàn thành**. Owner: chủ dự án/Codex local theo scope; bản sửa chờ review, không tự apply/commit/push/archive.

Mỗi task là lát cắt mục tiêu dưới khoảng2 giờ gồm verification nêu trong dòng; nếu lớn hơn tách trước khi thực hiện, không cộng thành cam kết tiến độ. Dependency/migration/authority xem design và DB manifest. Mỗi Use Case có unit tests qua fake port, DB-specific dùng PG18 thật. Chỉ đánh Done khi có actual evidence; fixture/AC còn ở kế hoạch là Not Run.

## 1. Preflight và config/common

- [ ] 1.1 Kiểm revision planning/main, user scope review, toolchain/Docker prerequisites; không tự commit/apply. FND-01 FND-07
- [ ] 1.2 Pin Node24/Express5/TS/Zod/pg/React19/Vite8 exact compatible và lockfile; npm ci scripts root. FND-01
- [ ] 1.3 Tạo settings Zod/env placeholders và Pino redaction, kiểm error paths không in secrets. FND-05

## 2. Shared domain và public contracts

- [ ] 2.1 Tạo DomainError/TimeRange pure TS cùng unit tests interval/buffers. FND-11
- [ ] 2.2 Tạo opaque TransactionContext/UnitOfWork và module-scoped contract skeleton; type checks không global repositories. FND-06 FND-11
- [ ] 2.3 Scaffold ba module domain/application/contracts/infrastructure/presentation, không entities nghiệp vụ giả. FND-06

## 3. Infrastructure và architecture checks

- [ ] 3.1 Tạo pg pool config lifecycle và production readiness adapter riêng, finite timeout. FND-09
- [ ] 3.2 Tạo Compose dev PG18 healthcheck/loopback volume và001_extensions, không bảng nghiệp vụ. FND-10
- [ ] 3.3 Tạo test-only provider probe pg với timeout/cleanup và missing-config tests. FND-04
- [ ] 3.4 Chạy provider/readiness integration trên PG18 thật, ghi actual/Not Run nếu chưa có engine. FND-04 FND-09
- [ ] 3.5 Cài ESLint/architecture boundaries cả shared/modules/alias/type/reexport và negative import fixtures. FND-11

## 4. Bootstrap và HTTP

- [ ] 4.1 Wire container/app/main/startup và graceful shutdown pool/HTTP. FND-02 FND-06
- [ ] 4.2 Tạo liveness/readiness/OpenAPI dev-only và error middleware contracts. FND-02 FND-09
- [ ] 4.3 Viết/chạy Supertest liveness không DB, ready200/503/timeout, OpenAPI ngoài dev404 và CORS allowlist. FND-02 FND-08 FND-09

## 5. Frontend

- [ ] 5.1 Tạo React/Vite strict shell/router và public API config không secrets. FND-01 FND-03 FND-05
- [ ] 5.2 Tạo health client timeout/cancel/retry, trạng thái chưa có dữ liệu nghiệp vụ. FND-03
- [ ] 5.3 RTL tests disconnect->retry và cancellation, không gọi Passed khi chưa chạy browser/API thật. FND-03

## 6. Verification và hướng dẫn

- [ ] 6.1 Ghi root install/build/start/check/Compose hướng dẫn và credential setup ngoài Git. FND-01 FND-05 FND-10
- [ ] 6.2 Chạy npm ci/typecheck/lint/unit/integration/build, browser smoke và review bundle/redaction. FND-07
- [ ] 6.3 Self-review FND-01..11, ghi commands/revision/results/limitations; implementation checkboxes chỉ đóng khi có evidence. FND-07
