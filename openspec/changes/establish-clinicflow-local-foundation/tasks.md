# Tasks — establish-clinicflow-local-foundation

[Quyết định ba vai trò tại quầy](../../../Docs/process/records.md#desk-roles-20261218) · Chỉ Chủ phòng khám (OWNER), Quản trị viên (ADMIN) và Điều phối viên (TEAM_LEAD) đăng nhập. Cả ba xử lý trọn lượt tại quầy, gồm ghi nhận theo chỉ định thực tế, theo dõi liệu trình và xử lý ngoại lệ. Chỉ OWNER và ADMIN quản lý cấu hình, danh mục, năng lực và tài khoản. Quyền khôi phục Owner và giữ khóa phục hồi dành riêng cho OWNER. Ghi riêng người thao tác, người thực hiện và căn cứ chuyên môn.

Revision 18/12/2026 · **33/33 tasks implementation hoàn thành**. Giữ 29 đầu việc gốc. Nhóm 7 theo [quyết định B](../../../Docs/process/records.md#backend-layer-first-20261217) bổ sung kiểm bố cục backend trên nền 62152a0. [Bằng chứng nhóm 7](../../../Docs/process/evidence/backend-layer-first-2026-12-18.md).

Mỗi task là lát cắt mục tiêu dưới khoảng2 giờ gồm verification nêu trong dòng; nếu lớn hơn tách trước khi thực hiện, không cộng thành cam kết tiến độ. Dependency/migration/authority xem design và DB manifest. Mỗi Use Case có unit tests qua fake port, DB-specific dùng PG18 thật. Chỉ đánh Done khi có actual evidence; fixture/AC còn ở kế hoạch là Not Run.

[Thiết kế UI qua Google Stitch](../../../Docs/design/stitch/README.md) · Trước từng phần giao diện, gửi prompt, phong cách và mẫu. Chờ chủ dự án gửi thiết kế tương ứng rồi rà UX trước khi code UI. Các việc độc lập giữ thứ tự theo phụ thuộc.

## 1. Preflight và config/common

- [x] 1.1 Kiểm revision planning/main, user scope review, toolchain/Docker prerequisites; không tự commit/apply. FND-01 FND-07
- [x] 1.2 Pin Node24/Express5/TS/Zod/pg/React19/Vite8/Electron exact compatible và lockfile; npm ci scripts root. FND-01
- [x] 1.3 Tạo settings Zod/env placeholders và Pino redaction, kiểm error paths không in secrets. FND-05

## 2. Domain dùng chung và hợp đồng công khai

- [x] 2.1 Tạo DomainError/TimeRange pure TS cùng unit tests interval/buffers. FND-11
- [x] 2.2 Định nghĩa TransactionContext mờ, UnitOfWork, ReadSnapshotRunner và cổng theo chủ sở hữu. Kiểm kiểu để tránh kho toàn cục. FND-06 FND-11
- [x] 2.3 Dùng chung domain, application, infrastructure, presentation và bootstrap cho ba module logic theo ADR-0007. Đặt hợp đồng công khai trong application/contracts. FND-06

## 3. Infrastructure và architecture checks

- [x] 3.1 Tạo pg pool config lifecycle và production readiness adapter/guard composition riêng, finite timeout, tích hợp recovery guard khi OPS-05 hiện diện. FND-09
- [x] 3.2 Tạo Compose dev PG18 healthcheck/loopback volume riêng, kiểm cách ly dữ liệu khách, và001_extensions, không bảng nghiệp vụ. FND-10
- [x] 3.3 Tạo test-only provider probe pg với timeout/cleanup và missing-config tests. FND-04
- [x] 3.4 Chạy provider/readiness integration trên PG18 thật, ghi actual/Not Run nếu chưa có engine. FND-04 FND-09
- [x] 3.5 Cài ESLint/architecture boundaries cả năm tầng, ba chủ sở hữu, alias, type và re-export và negative import fixtures. FND-11
- [x] 3.6 Triển khai PgUnitOfWork và resolver theo context, vô hiệu khi kết thúc, kiểm cả lỗi lấy và trả kết nối. FND-06 FND-11
- [x] 3.7 Chạy PG18 thật với dữ liệu thử cô lập, kiểm cùng client, commit, rollback, đồng thời, context hết hạn và trả kết nối. FND-11
- [x] 3.8 Kiểm tham số, ánh xạ NULL, BIGINT, mốc thời gian và ranh giới driver pg bằng dữ liệu thử, không phụ thuộc ORM. FND-06 FND-11

## 4. Bootstrap và HTTP

- [x] 4.1 Wire container/app/main/startup và graceful shutdown pool/HTTP. FND-02 FND-06
- [x] 4.2 Tạo liveness/readiness và OpenAPI chỉ trong development và error middleware contracts. FND-02 FND-09
- [x] 4.3 Viết/chạy Supertest liveness không DB, ready200/503/timeout, OpenAPI ngoài dev404 và CORS allowlist. FND-02 FND-08 FND-09
- [x] 4.4 GET /api/v1/system/startup qua cổng trạng thái, kiểm năm kết quả, phiên mở, health công khai và recovery 503. FND-09 FND-12
- [x] 4.5 Kiểm giới hạn chờ pool và truy vấn 3 giây, tự thử chung 30 giây, hủy, phục hồi sớm và thử lại thủ công bằng đồng hồ giả. FND-09 FND-12
- [x] 4.6 Kiểm dấu lần chạy, dataset và trạng thái phục hồi trước khi bật worker bằng cổng thử, bổ sung thử với 010/040 sau. FND-13

## 5. Frontend

- [x] 5.1 Tạo React/Vite strict shell/router và public API config không secrets. FND-01 FND-03 FND-05
- [x] 5.2 Tạo health client timeout/cancel/retry, trạng thái chưa có dữ liệu nghiệp vụ. FND-03
- [x] 5.3 RTL tests disconnect->retry và cancellation, không gọi Passed khi chưa chạy browser/API thật. FND-03
- [x] 5.4 Dựng kiểm chứng kỹ thuật Electron Main khởi chạy một Express, tải React cùng nguồn trên loopback và kiểm chứng thư, không cài dịch vụ. FND-08 FND-13
- [x] 5.5 Kiểm cửa sổ hợp lệ, sai chứng thư, cách ly renderer và startup khi tiến trình con lỗi trên Windows. FND-05 FND-12 FND-13
- [x] 5.6 Kiểm mở hai lần, dừng tiến trình con và giải phóng cổng, đối chiếu cấu hình Vite dev với đường dẫn tương đối trong Electron. FND-03 FND-13

## 6. Verification và hướng dẫn

- [x] 6.1 Ghi root install/build/start/check/Compose hướng dẫn và credential setup ngoài Git. FND-01 FND-05 FND-10
- [x] 6.2 Chạy npm ci/typecheck/lint/unit/integration/build, browser smoke và review bundle/redaction. FND-07
- [x] 6.3 Self-review FND-01..13, ghi commands/revision/results/limitations; implementation checkboxes chỉ đóng khi có evidence. FND-07

## 7. Bố cục tập trung trước OC-04

- [x] 7.1 Phân loại tệp theo tầng và chủ sở hữu, phát hiện đường dẫn ngoài cây hợp lệ và import sai kể cả alias, kiểu và re-export. FND-11
- [x] 7.2 Chuyển mã, gom kiểu RepositoryScope, tách bootstrap và kiểm toàn bộ TypeScript cùng fixture HTTP, quyền và nghiệp vụ. FND-11
- [x] 7.3 Gom SQL theo manifest, so nội dung với 62152a0, kiểm Compose, PostgreSQL và nâng cấp 031 lên 040. FND-10 FND-11
- [x] 7.4 Review lại phụ thuộc, tài liệu và kiểm lại toàn bộ các luồng đã triển khai trên trình duyệt và Electron. Ghi kết quả và giới hạn. FND-07 FND-11 FND-13
