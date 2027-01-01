# 03. Backend LLD — Express, giao dịch và điều phối

**G3 · 1.17A, 5.14A.** [ADR-0005](../../openspec/changes/enable-multi-workstation-clinic-workflow/adr/0005-service-valuation.md) đã duyệt cho giá trị nội bộ. Giữ riêng phiên bản khi bắt đầu thực tế và ngày hoàn thành để đối chiếu. [Bản đầu](../process/evidence/oc07-g3-values-identity.md) không gắn chính sách ảnh ở web thông thường. Chỉ bài thử loopback cô lập dùng ảnh giả. UAT kiểm cả quyền cột và bảng trước khi mở dịch vụ.

**[OC-07 · 28/12/2026](../process/oc07-gates-local.md)** · 1.16A kiểm quyền hiện tại, trạng thái phục hồi và công tắc trước khi giao tệp. Khi từ chối, kết thúc yêu cầu tại bước kiểm, tránh ghi lặp lỗi xử lý. Việc chưa nhận được tệp không xác nhận đã lưu. [POS-24-S5](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) giữ nguyên hợp đồng HTTP.

> **OC-07 · [Chồng thủ thuật 2.30](../requirements/oc07-catalog.md#chồng-thủ-thuật).** Web trả các lựa chọn theo nhóm chính trong `options.packages[].phaseOptions[primaryGroupId]`. Chỉ định tuần tự vẫn dùng hợp đồng cũ. Khi duyệt chèn, Bác sĩ gửi thêm `primaryGroupId`, `overlapRuleId` và `runWithDirect` theo thứ tự ID thủ thuật máy → trực tiếp. Máy chủ kiểm bản quy tắc, chính sách, gói và phiên bản thủ thuật rồi ánh xạ sang ID từng mục chỉ định. Quyền kiêm nhiệm do máy chủ tính lại. Không chuyển quyền chèn sang lượt sau. Duyệt và thu hồi qua `POST /api/v1/catalog/conditions`. Chỉnh và thu hồi năng lực qua `PATCH /api/v1/resources/employees/:id/qualifications`.

> **[OC-07 · Bệnh nhân BN01A–BN08A](../requirements/oc07-patient-review.md)** · Phạm vi web đã chốt ngày 23/12/2026. Kiểm lại quyền, ca, người, lượt mở và phiên bản chỉ định khi ghi. Phân biệt lưu người với mở lượt. Tra kết quả từng bước theo LAN-04-S8 trước khi thử lại. Giữ nhật ký và chống ghi lặp trong giao dịch tương ứng.

> **OC-07 · Hệ thống**. Xác thực bằng `jsonwebtoken` và refresh luân phiên. Kiểm phiên, quyền hành động, ngữ cảnh đang chọn và đối tượng kể cả khi JWT còn hạn. Không nhận quyền do trình duyệt tự khai. Xem [quyết định B/A/B](../process/current.md#oc07-system).

> **OC-07 · đề xuất 22/12/2026**. [Ma trận đích, cổng và hợp đồng đề xuất](../../openspec/changes/enable-multi-workstation-clinic-workflow/design.md) bổ sung kiểm máy, người, vị trí, quyền thao tác và đối tượng trên từng đường đọc, ghi, SSE và tệp. Ma trận kiểm hồi quy có 55 quyền gốc và quyền đọc giá trị dịch vụ riêng ở 3.9. Tách quyền rộng của roles trước mở rộng. Ghép bàn và phân giường kiểm cùng nguồn lực. Lệnh duyệt, sửa giá và hoàn thiện hồ sơ kiểm phiên bản trong Unit of Work, chỉ phát sau commit. W6B bổ sung ghi thay cho Hướng dẫn theo quyền, W9 tách sao chép khỏi xác nhận. Xem POS-07–31 và LAN-03/04.

> **[Điều phối web](../requirements/oc07-dispatch-review.md).** Kiểm đúng vị trí và quyền riêng đổi chế độ. Khi ghi nhóm ngay, khóa và kiểm lại toàn bộ lượt, đo, hướng dẫn nếu có, trạng thái nguồn lực và phiên bản trong một giao dịch. Xung đột một lượt thì trả nhóm để duyệt lại. Kiểm [cặp theo loại chính](../requirements/configurable-dispatch.md#kết-hợp-theo-loại-bệnh-chính) và tải lúc phân lẫn lúc bắt đầu pha chèn. Bác sĩ trực tiếp dùng cùng lịch với khám. Mọi chế độ dùng cùng điều kiện.

| Thuộc tính | Chi tiết |
| --- | --- |
| Mã / phiên bản | ARCH-LLD-BE-001 / v1.12, 18/12/2026 · Năm tầng tập trung |
| Stack đã chốt | Node.js 24 LTS, Express 5, strict TypeScript, Zod, pg, PostgreSQL 18 |
| Căn cứ | [Baseline](../requirements/mvp-scope-baseline-v1.md), [verification](../requirements/verification-contracts.md), DEC-PRODUCT-007/022..050, DEC-TECH-001..003 |

Express chạy trong tiến trình Node.js 24 cục bộ do Electron quản lý. Chỉ lắng nghe loopback, cùng nguồn với React và kiểm danh tính phiên mở ứng dụng. Không cấp quyền ngầm từ tài khoản Windows. Xem [vòng đời ứng dụng và công cụ sao lưu độc lập](05-windows-standalone.md).


## 1. Cấu trúc và dependency

[ADR-0007](../../openspec/changes/establish-clinicflow-local-foundation/adr/0007-layer-first-backend.md) · [Quyết định của chủ dự án](../process/records.md#backend-layer-first-20261217)

```text
src/backend/
  domain/
    clinical/  resources/  identity/  shared/
  application/
    use-cases/{patients,examinations,treatments,resources,identity,system}/
    ports/{clinical/,resources.ts,identity.ts,repository-scope.ts}
    contracts/resources.ts
  infrastructure/
    database/{pg-pool.ts,pg-unit-of-work.ts,pg-readiness.ts,initialize-catalog.ts,migrations/}
    repositories/{clinical,resources,identity}/
    excel/  security/
  presentation/
    routers/  schemas/
  bootstrap/
    container.ts  app.ts  startup.ts  clinical.ts  resources.ts  identity.ts
  main.ts  config/settings.ts  common/logging.ts
```

#### Chủ sở hữu trong từng tầng

| Chủ sở hữu | Domain và nhóm Use Case | Cổng và adapter | HTTP |
|---|---|---|---|
| clinical-operations | clinical, patients, examinations, treatments, scheduling | ports/clinical, repositories/clinical, excel/history-workbook, workers/scheduling | patients, history-import, dispatch, schemas/simulation |
| resources-catalog | resources | ports/resources, contracts/resources, repositories/resources, khởi tạo 010 | catalog |
| identity-audit-reporting | identity, reporting khi triển khai | ports/identity, repositories/identity, security | identity |
| Nền dùng chung | domain/shared, system | ports/repository-scope, database và các kết nối dùng chung | health |

Chỉ tạo DTO, mapper, handler, middleware hay worker khi có mã sử dụng. Mỗi tệp nghiệp vụ có một chủ sở hữu. Tệp và nhóm chưa được phân loại làm [kiểm tra kiến trúc](../../scripts/architecture.mjs) thất bại. Kiểm cả alias, type, import động và re-export. Domain thuần, chỉ dùng quy tắc cùng chủ và domain/shared. Application chỉ dùng lõi cùng chủ, các kiểu dùng chung và hợp đồng TS thuần công khai. Presentation và Infrastructure phụ thuộc vào lõi, không nhập lẫn nhau. Chỉ Infrastructure được nhập pg. Express chỉ có ở Presentation và Bootstrap. Chỉ bootstrap lắp các triển khai giữa các chủ sở hữu. Config và common hỗ trợ khởi động.

#### Sơ đồ thành phần trong tiến trình Express

```mermaid
flowchart LR
  B[Bootstrap] -->|Lắp router| P[Presentation]
  B -->|Tạo Use Case| A[Application]
  B -->|Cấp adapter| I[Infrastructure]
  P --> A
  A --> D[Domain]
  I -->|Thực hiện cổng| A
  I --> D
  I -->|pg| PG[(PostgreSQL 18)]
```

- Các mũi tên giữa các tầng biểu diễn phụ thuộc mã. Cơ sở dữ liệu là hệ thống lưu trữ ngoài tiến trình.
- Ví dụ xác nhận chỉ định đi từ [router](../../src/backend/presentation/routers/patients.ts) qua [Use Case](../../src/backend/application/use-cases/treatments/orders.ts), [quy tắc](../../src/backend/domain/clinical/history.ts) và [cổng](../../src/backend/application/ports/clinical/orders.ts). [Bootstrap](../../src/backend/bootstrap/clinical.ts) cấp [kho PostgreSQL](../../src/backend/infrastructure/repositories/clinical/orders.ts).
- Ba nhóm dùng cùng TransactionContext và giữ quyền ghi bảng theo [manifest](02-database-lld.md#4-manifest-migration-va-thu-tu-phu-thuoc). Hợp đồng giao tiếp chéo là kiểu dữ liệu thuần, không công bố kho, PoolClient hoặc kiểu nội bộ.

### 1.1. Nen tham chieu travel-agent cho buoc 3–4

Theo chỉ dẫn ngày 02/12/2026, bước triển khai và kiểm chứng sau checkpoint phải dựa trên kiến trúc trong E:/travel-agent rồi thích nghi với stack ClinicFlow. Bảng dưới ghi nguồn đối chiếu. Bố cục hiện hành theo ADR-0007.

Nguồn chính: docs/project-structure.md (dependency/layers/DTO/DI), docs/clean-architecture-fastapi-ai-prompt-v2.md (các mục Architecture, Repository Pattern, Application, Presentation, Testing), openspec/config.yaml và code mẫu tương ứng. Định danh HEAD và SHA-256 các nguồn đọc nằm trong [reference inventory](../process/evidence/planning-checkpoint-2026-12-02-reference.json); nội dung working tree được hash riêng vì HEAD của kho tham chiếu không chứng minh file chưa thay đổi.

| Nền tham chiếu trong travel-agent | ClinicFlow theo stack đã chốt | Bằng chứng cần có ở bước 3–4 khi được cho phép |
| --- | --- | --- |
| app/domain, Protocol ports, pure entities | Domain TypeScript thuần, interfaces/VO/domain errors trong 3 module và shared kernel | Unit tests, kiểm cấm framework/DB imports |
| application/use_cases + dto + mappers | Một class cho mỗi Use Case, DTO/mapper TS thuần; public cross-module contracts | Unit tests qua fake ports và các Use Case thật |
| FastAPI/Pydantic HTTP schemas, thin routers | Express Routers/Handlers + Zod HTTP schemas; application DTO riêng, không Zod trong core | Supertest contracts/auth/RBAC/error mapping |
| SQLAlchemy UnitOfWork + repository implementations | pg/PgUnitOfWork, module-scoped ports và opaque TransactionContext, SQL migrations PostgreSQL18 | Integration PG18 thật cho rollback/isolation/locks/claims; không lấy AsyncMock làm proof DB |
| bootstrap/providers.py, container.py, APP/REQUEST scopes | bootstrap/container.ts/app.ts/startup.ts với constructor DI tường minh; pool/service stateless dùng lâu, client/context riêng từng transaction | Lifecycle/concurrency/graceful-shutdown tests, không singleton mutable current client |
| config/settings.py và common/logging.py | Zod env settings và Pino redaction ở config/common | Startup/error paths, không lộ secrets |
| tests/unit và integration strategy | Vitest unit/fakes, Supertest + PG18 integration; React RTL/Playwright cho SPA | Evidence theo cùng revision và verification contracts; reference backend không tự xác định frontend |

ClinicFlow giữ React19/Vite8, Node24/Express5/strict TS/Zod, PostgreSQL18 và 3 bounded contexts đã chốt. Không port Python/FastAPI/Dishka/SQLAlchemy hoặc AI/Redis vào dependency runtime chỉ vì kho mẫu có chúng. docs/development.md còn mô tả MySQL/mock auth/đường dẫn cũ; docs/diagrams.md là ví dụ lorem/demo. Hai file đó là context lịch sử/minh họa, không làm baseline triển khai. Tài liệu RAG là miền riêng của travel-agent, không mở scope AI cho ClinicFlow. Không chạy các lệnh setup/seed/nuke trong kho mẫu ở bước chốt tài liệu này.

Trước apply, chủ dự án review mapping cùng HLD/LLD, lifecycle transaction, public ports/ownership, HTTP/SSE/RBAC, migration order và test plan. Các task ứng dụng vẫn chưa thực hiện; một commit tài liệu không tự mở G3/G4.

## 2. Transaction và ownership

**OC-07 · POS-25-S9.** Cổng `Conditions` và kiểu miền giữ nguyên. Chỉ `PgConditions` và ánh xạ bảng trong Infrastructure được nhập Drizzle. CRUD ba danh mục dùng `drizzle` với client lấy từ `resolve(tx)` mỗi lần gọi. SQL trực tiếp vẫn xử lý mẫu, quy tắc, kiểm môi trường thử và các lệnh nghiệp vụ khác. Không giữ client qua giao dịch. Giữ nguyên điều kiện ID và version, tăng phiên bản trong UPDATE và ánh xạ lỗi ràng buộc PostgreSQL về mã lỗi cũ. Chỉ ứng dụng được quyết định quyền xóa trên schema demo. Nếu dừng thử nghiệm, khôi phục truy vấn cũ sau cổng này, bỏ ánh xạ và gói phụ thuộc, không chuyển dữ liệu.

### 2.1. Module-scoped UnitOfWork

```typescript
// domain/shared: không biết repository cụ thể hoặc PoolClient.
declare const transactionBrand: unique symbol;
export interface TransactionContext { readonly [transactionBrand]: true; }
export interface UnitOfWork {
  run<T>(work: (tx: TransactionContext) => Promise<T>): Promise<T>;
}
// application/ports/repository-scope.ts. T là một cổng lưu trữ của đúng chủ sở hữu.
export interface RepositoryScope<T> {
  forTransaction(tx: TransactionContext): T;
}
// Public contract do resources-catalog sở hữu.
export interface ResourceCommitPort {
  lockAndRead(tx: TransactionContext, keys: ResourceKeys): Promise<ResourceSnapshot>;
  applyBedState(tx: TransactionContext, change: BedStateChange): Promise<void>;
}
```

Không có global TransactionalRepositories. Từng cổng lâm sàng nhận đúng kho đã khai báo. Catalog và IAM có scope riêng. PgUnitOfWork cấp một PoolClient mỗi run, BEGIN/COMMIT, ROLLBACK và release trong finally; opaque context được Infrastructure ánh xạ tới client, không lưu mutable current client trên singleton. Mọi read-for-commit, AuditWriterPort, IdempotencyStorePort và ResourceCommitPort nhận cùng tx. Reader(pool) chỉ phục vụ evaluate/read-only; không thay locked snapshot.

**64A.** OC-01 triển khai PgUnitOfWork bằng pg trong infrastructure/database. Câu lệnh sử dụng tham số và ánh xạ hàng dữ liệu tường minh trong Infrastructure. Mỗi lần run có context riêng, từ chối context đã đóng. Kiểm commit, rollback khi cổng thứ hai lỗi, hai lần chạy song song và giải phóng kết nối, kể cả khi có lỗi. Không trả kết nối hỏng về nhóm kết nối khả dụng. Chỉ công bố kết quả sau commit. Dùng dữ liệu thử tách biệt, không tạo bảng nghiệp vụ ở 001. OC-04 hiện thực ReadSnapshotRunner bằng [PgReadSnapshotRunner](../../src/backend/infrastructure/database/pg-read-snapshot.ts). Giao dịch REPEATABLE READ, READ ONLY kết thúc trước khi chuyển dữ liệu sang worker.

RecordRetroactiveSessionUseCase thuộc clinical-operations. IAM báo cáo qua OperationalMetricsReader/TreatmentExecutionReader; không ghi bảng clinical hoặc đọc internal repository. Resource module sở hữu EmployeeDutyPort, DiagnosisCatalogPort, BedOperationalStatusPort và policy; clinical coordinator gọi các port, không lồng hai Use Case có tx khác nhau.

### 2.2. Protocol khóa và freshness

READ COMMITTED với protocol chung cho mọi writer. Thứ tự khóa: patient IDs -> course IDs -> visit IDs -> session IDs -> employee IDs -> bed/exam-desk IDs -> machine IDs -> singleton clinic_operational_state, mỗi nhóm tăng dần UUID. Steps/monitor thuộc session lock. Qualification/duty writer khóa employee; machine swap khóa đủ bed/machine cũ và mới. Nếu tập affected IDs mở rộng, rollback rồi thu thập/khóa lại; không đi ngược thứ tự.

1. Kiểm auth/command identity, đọc IDs và expected versions.
2. Khóa aggregates/resources qua port; đọc lại employment, duty/pending, qualification, order/policy/version, diagnosis/method guard và actual occupancy trong tx.
3. Khóa employee cả khi chỉ gán monitor hoặc đổi trần. Đọc trần riêng đã duyệt, quét đỉnh tải, xử lý end trước start cùng mốc. Đếm từng MACHINE_RUN một lần, ACTUAL đang chạy dùng khoảng mở, phần chưa chạy dùng PLANNED. Kiểm lúc commit/start/handoff. Từ chối giao mới nếu chưa có trần hoặc sẽ vượt. Giảm trần dưới tải thực thì giữ ACTUAL, báo vượt tải và đánh giá lại PLANNED. Hai lệnh cùng nhân viên phải tuần tự hóa đọc, kiểm và ghi.
4. Validator độc lập kiểm phương án; ghi phiên/steps/reservations, catalog state qua port, audit và idempotency cùng tx.
5. Khóa singleton cuối qua port bằng SELECT FOR UPDATE, rồi đọc DB wall-clock hiện tại và kiểm epoch/configVersion/recovery gate theo loại command; complete/closeout/cleanup/handoff an toàn hoặc reconcile có quyền không bị chặn chỉ vì đang recovery; check-in còn kiểm dated window, manual gate và effective cutoff sau thời gian chờ khóa. Tăng board_revision trong cùng tx; thay chính sách xếp lịch tăng config_version, board-only writer không tăng nó. Sai điều kiện -> rollback toàn tx, không lấy now() đầu transaction làm giờ kiểm cutoff. Không giữ FOR SHARE rồi nâng cấp khóa.
6. COMMIT trước publish invalidation. Publish lỗi không rollback DB đã commit; heartbeat revision/snapshot phục hồi.

23P01 -> RESOURCE_CONFLICT 409; version mismatch -> STALE_REVISION 409. 40P01/40001 retry toàn tx tối đa 2 lần với cùng command identity, hết retry -> RETRY_REQUIRED 409; không retry từng INSERT. Idempotency key cùng recoveryEpoch/actor/endpoint/hash trả kết quả gốc sau kiểm tra quyền hiện hành; payload khác -> IDEMPOTENCY_KEY_REUSED 409. Unique-key race phải rollback rồi đọc kết quả commit, không 500/ghi lần hai. Auto dùng visit/version + unique session chưa CANCELLED theo visit, actor SYSTEM không cần cookie/HTTP key.

### 2.3. Planned reservation và actual occupancy

GiST trên resource_reservations có reservation_phase PLANNED/ACTUAL. PLANNED là khoảng hữu hạn để lập kế hoạch; ACTUAL bảo vệ tài nguyên vật lý, thường `[acquiredAt,infinity)` cho đến xác nhận. Exclusion áp trong từng phase; chỉ actual hold mới cấp quyền thực thi. Một kế hoạch không thể vượt qua actual hold của người khác khi start.

- Commit online chỉ nhận bed ACTIVE/READY không có actual hold; tạo ACTUAL BED ngay lúc RESERVED và giữ xuyên IN_PROGRESS/INTERRUPTED/CLEANING. Có thể gợi ý ETA giường CLEANING nhưng chưa commit trước xác nhận READY. Ghi nhận thời điểm tiếp xúc độc lập với start thủ thuật. Khi chưa xác minh được giường đã dùng hay chưa thì không tự nhả.
- Start lấy actual holds cho direct staff/desk/machine tương ứng. Máy giữ từ lúc chuyển nếu cần hoặc từ SETUP đến CLOSEOUT; giữ người làm trực tiếp và đệm tương ứng, không giữ tay trong MACHINE_RUN. Clock hết không nhả hold.
- Khi xong thao tác, ghi work_ended_at. Tính hợp các khoảng chuyển việc và dọn trùng nhau cho người vừa làm. Giữ giường và người này trong đệm theo phiên bản, mẫu 1 phút giữa thủ thuật hoặc 2 phút cuối tới xác nhận. Người rút kim thay là người dọn nếu đây là bước cuối. Nếu dọn lâu hơn thì giữ đến lúc xong. Thời gian chuyển máy sang giường khác tính riêng từ moveStart, không áp dụng khi máy ở nguyên vị trí. Giữ STAFF_DIRECT của người chuyển đồng thời với MACHINE theo thời lượng cấu hình, khởi tạo một phút theo 86A. Không gộp thao tác chuyển máy vào thời gian dọn hoặc ghi hai lần khi tới đích. Ghi nhận di chuyển thực tế riêng và chỉ trả người sau khi đã xác nhận. Không suy ra có thực hiện điều trị từ việc di chuyển.
- Overrun không kéo actual range đè future reservation vì actual đã mở. Invalidate/replan các planned steps chưa bắt đầu dưới khóa tập affected sessions/resources; giữ nguyên mọi actual và IN_PROGRESS. Trả snapshot/reason mới thay gợi ý cũ.
- [Luồng điều phối cục bộ](../../src/backend/application/use-cases/scheduling/auto.ts) hẹn xét lại theo giờ dự kiến của bước đang làm. Khi quá giờ, khóa phiên, bước, giữ chỗ và tài nguyên, đánh dấu bước chưa chạy, tăng revision và ghi DISPATCH_REPLAN một lần. Khi chưa biết giờ trả thực tế, giữ các tài nguyên và đọc lại lịch. Nguồn đọc lâm sàng của 040 trả tải hiện tại cho danh mục và khám đầu. Chỉ bỏ giữ dự kiến của chính lần khám đang bắt đầu.
- Swap/handoff chốt segment thực tế cũ, mở segment mới và audit; không ghi đè để mất participant/machine history. Chỉ trả READY sau khi xác minh chưa dùng và giường đủ điều kiện. Gián đoạn sau tiếp xúc phải qua CLEANING.

**Tạm vắng.** MarkTemporarilyAbsent kiểm quyền Leader và xác nhận chưa tiếp xúc, khóa visit cùng phiên và các giữ chỗ liên quan. Đặt visit TEMPORARILY_ABSENT, hủy RESERVED chưa dùng và giải phóng tài nguyên còn giữ, chỉ trả READY nếu đủ điều kiện. Trong cùng ca, ConfirmReturn đưa cùng visit về QUEUED_FOR_BED với mốc và số vượt cũ, kiểm lại phòng khám, y lệnh, trần, lịch và giờ kết thúc ca. Không chạy lại check-in hoặc lấy lại giường đã giao. Lượt LEFT_WAITING đã đóng không dùng lệnh này.

**[90A–96A](../process/records.md#arch-review-q90-q96-20261217).** Check effectiveAt theo diễn biến thật và recordedAt theo đồng hồ máy chủ. Ghi muộn cần lý do và kiểm lại cả lịch tại thời điểm đó, không cho giờ tương lai hoặc nhả chỗ hồi tố. Khi dừng máy, đóng đoạn chạy, ghi PAUSED trên bước và sự cố, giữ phần còn sử dụng. Tiếp tục cần xác nhận chuyên môn cho đúng lần dừng, kiểm lại máy và người, lưu đoạn mới cùng lần thực hiện. Khi bàn giao, đóng đoạn cũ tại mốc nhận, mở đoạn mới cùng giao dịch. Ghi khoảng thiếu nếu có.

ConfirmCleanup kiểm mốc bắt đầu dọn tại hoặc sau rời giường, thời lượng tối thiểu đã chụp và số phút thực dọn. Chờ dọn vẫn chiếm giường. Nếu chưa có người vừa làm hoặc người đó gặp sự cố, Leader chỉ định người thay và lý do, kiểm cả duty và lịch. Không tự ghi nhận người dọn thành người phục vụ.

CorrectExecution chỉ nhận thay đổi người hoặc giờ có bằng chứng trên phiên đã chốt. Khóa bệnh nhân, phiên, người cũ và mới theo thứ tự chung. Kiểm giờ, lịch thực, năng lực tại thời điểm đó và đúng phạm vi. Giữ bản gốc, ghi bản hiệu lực và audit qua port, tăng version và revision một lần. Tính lại ngày báo cáo, KPI, lịch sử người chính và điều kiện chưa thực hiện, yêu cầu đối chiếu nếu dữ liệu bị mâu thuẫn. Không thay kết quả, y lệnh, mã bệnh, số buổi, khoảng chiếm tài nguyên đã cấp hoặc xóa tệp đã giao.

**[97A–102A](../process/records.md#arch-review-q97-q102-20261217).** Xem [hợp đồng cấu hình](../requirements/configurable-dispatch.md). Dùng bản chỉ định đã duyệt và điều kiện hiện hành. Nếu completed + 1 > total trên liệu trình mở, trả COURSE_OVERRUN_ACK_REQUIRED kèm courseId, visitId, version, completed, total, projected, excess. Giữ hàng chờ nhưng loại khỏi gán tự động, gán tay và bắt đầu mới tới khi xác nhận hợp lệ. Khi tổng chưa có, dùng trạng thái chờ bổ sung. Xác nhận riêng theo lượt không thay kiểm tra khác. Tính buổi cuối dưới khóa, không giới hạn số thực bởi tổng đã duyệt.

**[103A–107A, 108B](../process/records.md#arch-review-q103-q108-20261217).** Cả ba vai trò xác nhận có lý do trước mỗi lượt vượt. Chỉ Owner/Admin đổi ưu tiên phụ có audit trong ca. Kiểm lại xác nhận gắn đúng lượt, liệu trình và số thực/tổng đã duyệt khi gán và bắt đầu. CloseCourse chỉ cho người trực quầy có course:close. Khóa như tiếp nhận và chốt buổi, đọc lại ACTIVE, phiên bản, lượt, công việc, dọn và phần cần tính. Từ chối khi còn việc mở. Lưu số thực, người đóng, thời điểm và audit, phát thay đổi sau commit. Gửi lại cùng khóa trả cùng kết quả, không đóng sang đợt khác.

**75A–79A.** Khóa bệnh nhân, liệu trình, lượt và nguồn lực liên quan theo thứ tự chung. Xác minh chức năng truy cập ngay khi ghi. Chỉ một liệu trình PENDING_INITIAL_EXAM hoặc ACTIVE, một lượt đang hoạt động. Xung đột tạo mới phải đọc lại, không tự đóng bản cũ. Hoãn lượt đang chờ có xác minh và lý do. Hủy bản khám WAITING cùng kế hoạch chưa chạy, giữ nguyên kết quả khám đã có. Với RESERVED, yêu cầu cả visits:cancel và execution:any. Xác minh chưa dùng, hủy giữ chỗ và đóng lượt trong cùng giao dịch để Auto không gán lại giữa hai thao tác. Không nhả giường nếu chưa xác minh chưa sử dụng. Không áp dụng cho việc đang thực hiện. Lần trở lại khác ca là check-in mới có liên kết, kiểm giờ sau khóa, không dùng ConfirmReturn.

Ghi tiếp xúc cho đúng đoạn BED/ACTUAL với reservationId, expectedSessionVersion và effectiveAt. Nếu trùng giờ bắt đầu, cùng lệnh ghi cả hai trong một giao dịch. Không sửa giờ nằm trước đó. Không dùng NULL làm bằng chứng. Khi nhả chỗ, yêu cầu người trực đủ quyền xác minh chưa dùng kèm thời điểm, kiểm lại tiếp xúc và version. Nếu hai lệnh mâu thuẫn, từ chối lệnh cũ và yêu cầu xác minh ngay, không tự ghi đè. Sau tiếp xúc mà chưa điều trị phải ghi nhận rời, bảo lưu và dọn, không tạo lần thực hiện.

**Sự cố.** RecordResourceIncident lưu thực tế kể cả khi chưa tìm được người hoặc máy thay. Mất giám sát phải đóng đoạn hiện diện thực và hiện khoảng thiếu người, giữ giường, máy còn chiếm và khóa phân công bị ảnh hưởng. Báo Leader và OWNER/ADMIN ngay. TransferBed kiểm xác nhận chuyên môn gắn với sự cố và phiên bản, khóa cả trạm cũ và mới, kiểm lại đích ACTIVE/READY, máy, năng lực, lịch, người dọn, tải, y lệnh và bàn giao thực tế. Ghi nguyên tử các đoạn cùng session/execution, không chép lại bước đã làm. Nếu xung đột thì bác chuyển và giữ sự cố. Dọn giường cũ theo reservation ID, không tăng buổi và không mở giường hỏng. Khi chưa chuyển được, vẫn cho người có quyền ghi nhận gián đoạn và kết quả thực tế.

## 3. Đi làm / Nghỉ và ưu tiên nhân viên

**68A–69A.** Khi duyệt kỳ kỹ năng, kiểm qualifications:approve, khóa nhân viên, kiểm phiên bản, người duyệt, khoảng [từ, đến) và tập kỹ năng sau sửa. Kết thúc kỳ trước, thêm kỳ mới và audit trong cùng giao dịch. Không ghi đè lịch sử. Khi gợi ý, ghi phân công, bắt đầu hay bàn giao, yêu cầu phủ đủ thời gian bước bằng DIRECT, SETUP_DIRECT, MACHINE_RUN (giám sát) hoặc CLOSEOUT tương ứng. Kiểm riêng trần, lịch kể cả khoảng đệm và trạng thái trực. Từ chối nếu có khoảng trống. Thay đổi khi đang làm phải xử lý bàn giao có xác nhận.

### 3.1. Trạng thái nhân viên

Đi làm=ON_DUTY, Tạm nghỉ=ON_BREAK, Nghỉ=OFF_DUTY. Nhận việc mới khi employment ACTIVE, duty ON_DUTY, pending_duty_status NULL, đủ kỹ năng, trống lịch và còn tải monitor. Seed OFF_DUTY; trạng thái do Admin/Owner/Leader xác nhận, độc lập đăng nhập, không tự đổi theo ca hoặc restart.

PATCH /resources/employees/:id/duty nhận targetStatus, expectedVersion, reason và handoffs tùy chọn. Yêu cầu nghỉ chặn nhận mới ngay. Nếu còn direct/monitor, lưu pending target và trả 202 HANDOFF_REQUIRED; UI hiện Đang bàn giao, chưa báo đã nghỉ. Hoàn tất hoặc bàn giao hết trách nhiệm hợp lệ trong cùng tx mới ghi OFF_DUTY/ON_BREAK, xóa pending. Không tự complete/nhả bed/machine. Kế hoạch chưa bắt đầu của nhân viên được re-evaluate. Bật ON_DUTY hủy pending và kích hoạt queue; thay đổi một người không PAUSED intake hoặc dừng người khác.

**84A · Xét lại phần đã gán.** Sau khi ghi thay đổi trực, đọc snapshot mới cho từng lượt do AUTO_ASSIGN gán và đang RESERVED. Không giữ khóa trong khi tìm người. Dùng cùng điều kiện khi ghi Auto, kể cả chặn do sự cố và phục hồi. Có xác minh chưa tiếp xúc đúng phiên bản, người thay đủ kỹ năng, lịch, tải và điều kiện điều trị, vẫn giữ khách, giường, chỉ định và giờ bắt đầu thì được đổi phần dự kiến. Kiểm lại mọi dữ kiện dưới khóa và giữ nguyên công việc thật. Ghi lý do, người cũ và mới, SYSTEM, người xác minh, audit và revision. Báo quầy sau commit. Không đủ căn cứ, phân công đã duyệt thủ công, đã tiếp xúc hoặc phải dời giờ thì báo điều phối, không tự thay hoặc nhả. Việc đang chạy xử lý theo EXE-04/07.

RequestEmployeeDutyChange thuộc resources-catalog, đọc OpenStaffResponsibilitiesReader qua public port dưới employee lock; mọi writer trách nhiệm cũng khóa employee. Handoff/finalize coordinator thuộc clinical-operations dùng EmployeeDutyPort, khóa session/employee đúng thứ tự, không gọi vòng hai Use Case. Audit DUTY_CHANGE_REQUESTED/DUTY_STATUS_CHANGED có effectiveAt từ DB, duty/pending trước/sau, actor/reason. Attendance history phục vụ KPI lấy từ audit timeline, không suy ngược từ duty hiện tại.

### 3.2. Trống lịch trước, người cũ sau — DEC-PRODUCT-037

1. Tìm mốc bắt đầu sớm nhất khả thi của placement; lọc active/on-duty/không pending, qualification và availability cho toàn bộ direct windows dự kiến giao, gồm CLOSEOUT, exam, đệm; kiểm tải monitor.
2. Loại người bận trước khi continuity. Có thể handoff từng bước cho người trống; không cho continuity kéo mốc bắt đầu muộn hơn khi có người đủ điều kiện nhận ngay.
3. Xét các giường cùng cơ hội trước khi chốt người cho từng giường. Giữ thứ tự DSP-13 và mốc sớm nhất của người trước. Nếu P1 được phục vụ ngay ở cả hai lịch, ưu tiên lịch phục vụ được cả P1 và P2. So số lượt kịp và chi phí chờ rồi mới xét hasServedPatientBefore theo lần thực hiện thật đã hoàn tất, primary gần nhất theo buổi COMPLETED, độ liên tục, tải và ID. Không xóa phương án người mới chỉ vì có người cũ rảnh.
4. Không có ai trống thì giữ hàng với lý do và dự kiến xét lại. Nếu Leader chủ động chọn chờ, dùng lệnh riêng theo 85A. Giữ mốc và cảnh báo, không giữ tài nguyên hoặc tự cấp quyền vượt.

A là người cũ nhưng bận tới 09:20, B đủ kỹ năng rảnh 09:00 -> gợi ý B. A/B cùng rảnh và các lịch tương đương -> mặc định ưu tiên A, BALANCE_LOAD xét tải trước. A rảnh đặt kim nhưng bận CLOSEOUT và không có người rút thay -> loại phương án A trước continuity. Người rảnh chỉ biết Xoa bóp không được gán Điện châm.

## 4. Điều phối, hàm mục tiêu và ngân sách

**Chế độ khi vắng người trực**. Theo quyết định 52, giữ mặc định RECOMMEND_ONLY. Chỉ người có dispatch:mode chọn AUTO_ASSIGN. Khi tiến trình còn chạy, tác vụ nội bộ gọi Use Case cùng bộ kiểm tra với thao tác tại quầy. Đăng xuất, khóa, thu nhỏ hoặc hết phiên không đổi chế độ. Trước ghi, đọc lại chế độ, phiên bản chính sách, ca đã mở, khả năng kịp ca và trạng thái phục hồi dưới khóa. PAUSED tiếp nhận vẫn xét người đã chờ theo DSP-05. Khi đổi về Gợi ý, không chốt phương án Auto chưa ghi.

**66B.** Sau dừng bất thường, kiểm chặn trước khi Auto xét hàng chờ và kiểm lại khi ghi. Giữ chặn qua đổi chế độ, đăng nhập và lần mở lại tiếp theo. 67A giới hạn xác nhận ở OWNER, ADMIN và TEAM_LEAD có dispatch:mode. Truy vết người xác nhận, đọc lại ca, trạng thái, nguồn lực và phiên bản. Tách xác nhận khỏi gán thực tế. Không phát lại phương án cũ, không áp dụng như một lệnh mở ca hay giải phóng phục hồi. Sau khi xác minh dataset, cổng OC-02 lưu auto_resume_required trước khi khởi động bộ xếp. Thoát bình thường không xóa cờ đang chờ.

Chỉ tác vụ nội bộ được tạo actor SYSTEM. Không tin vai trò từ HTTP, không duy trì phiên giả, không phát chi tiết cho luồng đã thu hồi. Lưu nguồn, lý do, thời điểm và chính sách để người có quyền xem khi trở lại. Gán giữ giường khác với bắt đầu thực tế. Lệnh Thoát dừng lấy việc mới và chờ giao dịch đang ghi.

Domain nhận snapshot bất biến, evaluatedAt/inputHash/policy versions truyền vào, actual/planned reservations, monitor/duty/pending/qualifications, queue/order và previous primary theo patient; không I/O/clock ngầm.

**Thứ tự xét bệnh nhân trước khi chọn nhân viên (DSP-13/14).**

1. Giữ việc đang chạy và đã chốt. Tại mỗi thời điểm có thể bắt đầu, xét người hiện diện theo (queued_for_bed_at, visitId). Kiểm phương án đủ lịch cho người trước trên mọi nguồn lực phù hợp, kể cả khả năng phục vụ song song. Không cố chọn một trạm bất lợi để hợp thức hóa việc vượt. Không bỏ người có phương án chỉ vì gói dài. Hết ngân sách tìm kiếm hoặc hết cửa sổ trực tuyến chưa chứng minh người trước không thể phục vụ trong ca.
2. Cho người sau đi trước khi người trước không khả thi ở thời điểm đó, ghi nguyên nhân cụ thể, hoặc Leader duyệt ngoại lệ kèm lý do. Không tự sinh phê duyệt. Tại commit khóa cả visit bị ảnh hưởng, kiểm phiên bản hàng chờ và đọc lại revision gốc dưới singleton lock trước khi tăng revision. Nếu trạng thái thay đổi thì rollback và xét lại. Không tăng bộ đếm khi chỉ evaluate, mô phỏng hoặc dự báo.
3. Mỗi cặp visit chờ và visit sau được gán trước chỉ ghi một lần trong cùng giao dịch với assignment. Không tính gán song song cùng giờ hoặc khi người trước tạm vắng. Dùng thời điểm bắt đầu theo phương án đã chốt khi so sánh. Trả bypassCount, reasons, queuedForBedAt, serverTime và reviewDueAt. Cần Leader rà soát khi còn chờ và (bypassCount ≥ waitAlertBypasses hoặc serverTime ≥ queuedForBedAt + waitAlertMinutes). Xét lại ngay khi khách trở lại. Cảnh báo không cấp quyền vượt.

**83A, 85A.** Với nhóm bắt đầu song song, dùng cùng mốc lịch, khóa đầy đủ theo thứ tự chung, kiểm lại nhóm và chốt nguyên tử, không ghi vượt giữa các thành viên. Nếu xung đột, rollback và đánh giá lại. Khi Leader hẹn xét lại, khách vẫn hiện diện. Chưa tới mốc thì không gán cho họ, song vẫn kiểm tính khả thi gốc khi có người sau muốn đi trước. Lý do chờ không thay duyệt vượt. Đến hạn, xét lại ngay theo chế độ hiện hành, kể cả không có sự kiện SSE. Sau khởi động đọc mốc lưu trong DB, không phát lại lệnh chờ cũ. Sau cuối ca dùng INT-12.

Horizon online cho kế hoạch mới H=[evaluatedAt,min(evaluatedAt+online_horizon_minutes,shiftEnd)), seed120 phút. Forecast cuối ca dùng toàn bộ [evaluatedAt,shiftEnd], không cắt120 phút; mọi kế hoạch mới phải kịp cả buffers/cleanup trước shiftEnd. FIXED mặc định giữ y lệnh. FLEXIBLE cần quyền rõ ràng từ chỉ định trong giới hạn gói và chính sách, duyệt thứ tự ổn định theo order-item ID. Ba thủ thuật có tối đa 6 hoán vị, k lớn hơn dùng bounded enumeration, không hardcode k<=3. Scenario B cần policy và y lệnh được Owner/Admin phê duyệt. Thiếu quy tắc đệm cho pha chồng nhau thì loại phương án chồng, không suy ra đệm bằng 0. Availability-before-continuity là bước lọc trước score.

Chỉ so điểm các lịch qua DSP-13 trên cùng cohort C. Với CONTINUITY mặc định, ưu tiên giá trị nhỏ hơn của `(-completedWithinH,waitingCost,-priorServiceMatches,-previousPrimaryMatches,-cohesion,loadVector,canonicalAssignmentKey)`. completedWithinH đếm treatmentEnd<=H.end, tách cleanup. waitingCost cộng max(0,start-or-H.end-queuedForBedAt) cho mọi khách C; người chưa bắt đầu vẫn tính tới H.end, không bỏ khỏi mẫu. priorServiceMatches/previousPrimaryMatches đều đếm patient với actual history đã hoàn tất, không đếm step/participant rows; loadVector xếp giảm dần số phút công việc từng người trong cùng tập nhân viên và khoảng H. Hợp nhất các khoảng trực tiếp đã có và dự kiến, gồm khám, chuyển máy, dọn và đệm làm bận. Không cộng trùng ACTUAL/PLANNED, không giả giám sát là thời gian trực tiếp. Trần giám sát kiểm riêng. BALANCE_LOAD chuyển nguyên loadVector lên sau waitingCost trước các tiêu chí lịch sử. So từ người bận nhất, lần lượt tới hết, rồi mới xét tiêu chí tiếp theo. Simulation báo riêng within-H và drain-end, không đổi horizon để tăng throughput.

max_candidate_evaluations seed 10000 cho deterministic budget; cùng manifest/seed/solverVersion/candidate budget phải replay cùng lịch. search_budget_ms seed 250 là watchdog ngoài domain. Worker-thread adapter chạy bounded batches và simulation CPU, có cancellation; không chạy một vòng CPU dài trên HTTP/SSE event loop. Wall timeout -> BEST_FOUND_TIME_LIMIT + exploredCount, đánh dấu không phải deterministic completion; replay lịch với exploredCount. Không có nghiệm qua validator -> NO_FEASIBLE_PLAN_WITHIN_BUDGET; không commit. Heuristic chỉ best-found, không tuyên bố tối ưu toàn cục.

**88A+B.** Chỉ xét ứng viên đã hoàn thành kiểm tra độc lập và có bằng chứng tuân thủ DSP-13 trước lúc hết thời gian. Auto kiểm lại chế độ, phiên bản, ca, quyền, chặn, thứ tự và dữ kiện dưới khóa rồi ghi đúng một lần. Gợi ý trả phương án chờ duyệt, không giữ chỗ. Không chuyển kết quả giữa hai chế độ. Khi chế độ thay đổi, hủy lần ghi cũ và tính lại. Hủy worker, chưa kiểm đủ người trước hoặc không có ứng viên hợp lệ đều không chốt. Không biến hết thời gian thành lý do vượt. Dự báo và mô phỏng không gọi CommitDispatch.

Validator độc lập kiểm DSP-13, đủ order-item/phases/buffers, Scenario A/B, cùng giường ngoài luồng EXE-07, duty/qualification, actual holds, monitor capacity và method eligibility. Revalidate locked snapshot ở commit/start.

### 4.1. ForecastRemainingShiftCapacity và giới hạn ca

Theo [contract giờ nhận/dự báo](../requirements/shift-intake-and-capacity-forecast.md), Use Case lấy một snapshot read-only nhất quán qua module public ports, đóng read tx rồi gọi WorkerExecutor port; Infrastructure mới import worker_threads. Không giữ PoolClient/khóa trong CPU search. Bounded queue/cancel/watchdog có lỗi quá tải rõ; không triển khai scheduler service riêng. Existing queue và committed/running jobs được bảo vệ trước thêm anonymous demand; không đổi order hoặc actual holds. Áp dụng cùng thứ tự xét, trần cá nhân và hợp các đệm. Không đưa lượt tạm vắng vào waiting. Không dùng dự báo làm bằng chứng vượt.

DTO gồm waiting/feasible/unserved/additionalNew/unknown, windowKey/end/effectiveCutoff, profile/mix/initialExamRatio/rounding, assumptions, asOf/serverTime, epoch/revision/configVersion/inputHash và termination/bounds. Không có profile -> NEEDS_PROFILE, thiếu dữ liệu -> UNCERTAIN; sau cutoff hoặc gate PAUSED/chưa mở/recovery -> INTAKE_CLOSED/additionalNew0 kèm đúng reason; hypothetical capacity nếu bỏ gate phải hiển thị riêng có điều kiện. Best-found không là guaranteed maximum;0 trước cutoff không đổi gate. Giá trị refresh/budget/pool-size còn cần đo, vẫn Proposed về tham số.

**89A.** Nếu có profile hợp lệ và cửa nhận còn mở, phần thiếu căn cứ của khách thật vẫn nằm trong waiting và unknown. Tính dự báo trên waiting − unknown, trả additionalNew kèm số chưa tính và nhãn ước tính có điều kiện. Ví dụ 10 chờ gồm 6 kịp, 1 chưa tìm được lịch và 3 chưa rõ. Nếu tìm thêm được 2 thì trả 2 với giả định chưa tính 3. Không biến unknown thành 0, chưa kịp hoặc quyền vượt. Phân biệt thiếu profile, dữ liệu cũ, thiếu chỉ định và cửa nhận đóng.

Check-in chỉ xét gate/time và eligibility tiếp nhận; dự báo0 không tự từ chối. Evaluate/commit và start phiên chưa bắt đầu kiểm full completion+cleanup<=shiftEnd, mã NO_SHIFT_TIME_CAPACITY khi không còn phương án. Session đã chạy tiếp tục complete/closeout/cleanup/handoff an toàn sau giờ; không áp cutoff cho mọi HTTP write. Queue không kịp do điều phối xử lý LEFT_WAITING/reason SHIFT_CAPACITY_DEFERRED, bảo toàn history/course count.

### 4.2. Read-only snapshot xuyên public ports

Câu16A: ReadSnapshotRunner port cấp opaque context cho readers của các module trên cùng REPEATABLE READ READ ONLY snapshot; DTO immutable, không SQL join/repository xuyên owner. Reporting/export/forecast đọc dữ liệu cùng epoch/revision; adapters dùng một connection đúng lifetime. Đóng read transaction trước CPU search/export serialization dài, không giữ tx vì trình duyệt download chậm. Ghi vẫn theo PgUnitOfWork READ COMMITTED và locked revalidation; không dùng read-only snapshot làm quyền commit.

## 5. Ma tran quyen hanh dong

Nguồn chuẩn cho HTTP, Use Case và React. Chỉ Chủ phòng khám (OWNER), Quản trị viên (ADMIN) và Điều phối viên (TEAM_LEAD) đăng nhập. Cả ba xử lý trọn lượt tại quầy, gồm ghi nhận theo chỉ định thực tế, theo dõi liệu trình và xử lý ngoại lệ. Chỉ OWNER và ADMIN quản lý cấu hình, danh mục, năng lực và tài khoản. Quyền khôi phục Owner và giữ khóa phục hồi dành riêng cho OWNER. Ghi riêng người thao tác, người thực hiện và căn cứ chuyên môn.

| Permission | Roles | Scope/guard |
| --- | --- | --- |
| board:read, events:board | OWNER, ADMIN, TEAM_LEAD | DTO vận hành tối thiểu |
| patients:read, resources:read, catalog:read | OWNER, ADMIN, TEAM_LEAD | Patient/roster/active catalog DTO tối thiểu cho nghiệp vụ; không mở draft hoặc toàn bộ HR/clinical notes |
| intake:write, intake:gate, visits:cancel | OWNER, ADMIN, TEAM_LEAD | Mở thủ công ca hiện tại, cutoff/recovery vẫn kiểm; hoãn và hủy khi chờ. Đã gán chưa dùng cần thêm execution:any để nhả và đóng nguyên tử |
| intake:extend | OWNER, ADMIN, TEAM_LEAD | Lý do, thời hạn cụ thể<=shiftEnd; không bỏ PAUSED hoặc clinical guards |
| operating-calendar:manage | OWNER, ADMIN | Cấu hình có phiên bản áp dụng ca chưa mở; không sửa clinical policy qua quyền này |
| capacity:forecast | OWNER, ADMIN, TEAM_LEAD | Read-only profile/mix/tỷ lệ khám, không tạo reservation |
| ops:recovery:review | OWNER, ADMIN, TEAM_LEAD | Đối chiếu vận hành có audit; đối chiếu lịch sử vẫn cần căn cứ |
| exam:start, exam:complete, diagnosis:confirm | OWNER, ADMIN, TEAM_LEAD | Người thực hiện can_examine, lịch trống; quầy ghi đúng nhân viên và căn cứ |
| order:verify, diagnosis:review | OWNER, ADMIN, TEAM_LEAD | Luồng quầy cũ. Web tuân theo quyền vị trí. |
| dispatch:evaluate, dispatch:commit, dispatch:mode | OWNER, ADMIN, TEAM_LEAD | 67A dùng dispatch:mode để tiếp tục Auto sau sự cố. Manual reason, không bỏ hard constraints |
| queue:presence, queue:wait, dispatch:approve-bypass, incident:transfer | OWNER, ADMIN, TEAM_LEAD | Xác nhận vắng/trở lại, hẹn xét lại, ngoại lệ vượt có lý do, chuyển sau xác nhận chuyên môn |
| employees:approve-monitor-limit | OWNER, ADMIN | Giới hạn theo từng người, có căn cứ |
| incident:approve-transfer | OWNER, ADMIN, TEAM_LEAD | Ghi nhận xác nhận chuyên môn gắn với đúng sự cố |
| execution:any, cleanup:confirm | OWNER, ADMIN, TEAM_LEAD | Mọi trạm, đúng state/version |
| course:ack-overrun, execution:correct, execution:ack-overdue | OWNER, ADMIN, TEAM_LEAD | Xác nhận vượt từng lượt, đính chính giờ/người, đã thấy việc quá hạn. Không cấp quyền sửa chuyên môn |
| dispatch:preferences | OWNER, ADMIN | Tiêu chí phụ, ngưỡng nhắc hàng chờ và chu kỳ nhắc việc. Không đổi giới hạn chuyên môn |
| cleanup:reassign | OWNER, ADMIN, TEAM_LEAD | Chỉ định người dọn ngoại lệ, lý do và kiểm lịch |
| execution:approve-resume | OWNER, ADMIN, TEAM_LEAD | Xác nhận chuyên môn đúng lần ngừng máy |
| course:confirm-total | OWNER, ADMIN, TEAM_LEAD | Xác nhận tổng khi duyệt, chỉnh riêng theo thẩm quyền, có lý do và phiên bản |
| course:close | OWNER, ADMIN, TEAM_LEAD | 104A. Xác nhận đợt đã kết thúc, độc lập xác nhận vượt |
| resources:manage, users:manage | OWNER, ADMIN | Admin không được reset, sửa quyền hoặc thông tin xác thực Owner, kể cả tự cấp OWNER |
| employees:duty | OWNER, ADMIN, TEAM_LEAD | Đi làm/Nghỉ và pending handoff |
| clinical:draft | OWNER, ADMIN | Draft chưa dùng scheduling |
| clinical:approve, qualifications:approve, scenario-b:approve | OWNER, ADMIN | Duyệt từng bản thủ thuật/gói/mã bệnh/policy, kỳ kỹ năng theo bước và Scenario B theo từng ca |
| reports:read, simulations:run, reports:daily-execution:export | OWNER, ADMIN, TEAM_LEAD | reports:read cho báo cáo vượt. Ngày cần xuất lại và lưu Excel yêu cầu quyền xuất riêng |
| reports:service-values:read | OWNER, ADMIN | OC-07 3.9 kiểm riêng trước khi đọc căn cứ giá máy. Tắt xem giá trị dịch vụ thì từ chối. Chưa mở API tiền |
| backfill:write, print:operational | OWNER, ADMIN, TEAM_LEAD | Reason, history; không tạo current hold |
| HISTORY_TEMPLATE, HISTORY_UPLOAD, HISTORY_PREVIEW, HISTORY_CONFIRM, HISTORY_ERRORS | RECEPTION, RECORDS, DOCTOR | Web Q74 cấp riêng theo tài khoản và vị trí. Có mẫu thì mẫu là giới hạn trên. Không cấp từ vai trò quầy. |
| HISTORY_VERIFY | DOCTOR | Kiểm liên kết nhân viên có năng lực khám, không xác minh thay. Không tự trao quyền ghi. |
| audit:read | OWNER, ADMIN | Xem lịch sử theo phạm vi được cấp |
| auth:password:change | OWNER, ADMIN, TEAM_LEAD | Chỉ mật khẩu chính chủ, credential/session còn hiệu lực; không tự mở quyền nghiệp vụ |
| ops:status:read | OWNER, ADMIN, TEAM_LEAD | Metadata health/backup/alert allowlist, không credential hoặc dữ liệu bệnh nhân |
| ops:backup-configure | OWNER, ADMIN | Đề xuất phân quyền chỉnh ngưỡng GB, chỉ nhận số dương và phiên bản, không cấp khóa giải mã |

## 6. Hop dong HTTP

### OC-07 · Tiếp nhận trên web

**Định danh và tra cứu · Cập nhật 24/12/2026.** Các lệnh đọc sau dùng POST dưới `/api/v1`, chỉ nhận JSON trong phiên Tiếp nhận đúng nguồn, có CSRF. Không truyền dữ liệu nhận diện qua URL. Máy chủ kiểm lại quyền khi đối chiếu kết quả. Phân trang mặc định 25 dòng, tối đa 50, `offset` tính từ 0.

| Đường dẫn | Dữ liệu và ràng buộc |
|---|---|
| `/patients/lookup` | `LOOKUP`, `term` bắt buộc. Giữ kết quả dạng mảng. Hỗ trợ mã nội bộ, mã ngoài, tên, số điện thoại, năm, ngày dạng DD/MM/YYYY hoặc YYYY-MM-DD và căn cước khớp trọn số. Chỉ hiện đuôi điện thoại. |
| `/patients/directory` | `LOOKUP`, nhận `term` tùy chọn, `limit` và `offset` hoặc `afterCode`. Lấy trang tiếp bằng `nextCode` trả về, bỏ mã khi đổi từ khóa. Không kết hợp với offset khác 0. Ưu tiên khớp trọn mã rồi sắp theo mã nội bộ. Khi có quyền chi tiết trả ngày sinh nếu đã biết, tối đa ba ngày đến khác nhau theo giờ Việt Nam và ID, trạng thái của lượt đang mở nếu có. |
| `/patients/duplicate-review` | `LOOKUP` và `CREATE_PATIENT`. Dùng cùng dữ liệu nhận diện của nháp, gửi lại cùng nháp với `cursor`. 50 dòng mỗi trang, cuối danh sách trả `proof` để gửi qua `reviewProof` khi tạo. Có thay đổi tập ứng viên, phiên bản, người trực, trạm hoặc lần chạy máy chủ thì cần đối chiếu lại. |
| `/patients/today` | Tiếp nhận có `READ_DETAIL`. Lọc `OPEN`, `COMPLETED`, `LEFT`, `RETURNING`, `ALL`. Phân trang theo lượt, mỗi trang tối đa 50. Trả tổng lượt từng trạng thái, số bệnh nhân khác nhau và số lượt đang có mặt theo ngày Việt Nam. Lượt hẹn và lượt tạm vắng không cộng vào số có mặt. |
| `/patients/activity` | Cần cả `LOOKUP` và `READ_DETAIL`. Nhận `patientId`, `from`, `to` là ngày ISO tính cả hai đầu và tham số phân trang. Có thể chọn `visitId`, máy chủ vẫn đối chiếu với `patientId` và khoảng ngày. Trả từng lượt với người khám và phần thực hiện theo thủ thuật, người tham gia và thời gian. Giữ các lượt cùng ngày. |
| `/patients/book-preview` | Kiểm `LOOKUP`, `READ_DETAIL`, `CHECK_IN`, `REUSE_ORDER` ở mẫu có giới hạn. Đối chiếu `patientId`, `patientVersion`, `courseId`, `courseVersion`. `ACTIVE_VISIT` trỏ tới lượt đang mở. `RECHECK_REQUIRED` cần kiểm lại. `COMPARE_BOOK` kèm dịch vụ, tiến độ và phiên bản nguồn để người trực đối chiếu. Chưa nhận người hay giữ chỗ. Khi ghi vẫn phải kiểm lại toàn bộ điều kiện. |

Lệnh `CREATE_PATIENT` tự cấp mã cho phép chọn ngày đầy đủ `birthDate`, chỉ năm `birthYear` hoặc `unknownYear: true`. `nationalId` tùy chọn, định dạng 12 chữ số, cần quyền tra cứu. `SUPPLEMENT_IDENTITY` qua `/flow` cần mẫu quyền cấp rõ hành động này và `LOOKUP`, ID và phiên bản người bệnh, `identityChecked: true` cùng trường còn thiếu. Cho điền năm, bổ sung ngày đúng năm hoặc ghi số lần đầu. `CORRECT_PATIENT_NUMBER` là lệnh riêng cần cả quyền đính chính, `LOOKUP` và `READ_DETAIL`, người trực xác nhận đã đối chiếu giấy tờ và chọn lý do. Thay số đã lưu theo phiên bản hồ sơ, giữ nguyên khóa người bệnh. Khi trùng mã định danh thì trả `IDENTITY_CONFLICT`. Khi chưa phân biệt được hai người thì trả `REVIEW_DUPLICATE`. Nhật ký chỉ giữ loại lý do và phiên bản. Giao diện chỉ nhận trạng thái có hay chưa có số. QR và quyền ảnh đang ở phạm vi kiểm riêng.

Lệnh `CORRECT_OWN_RECEPTION` cần quyền chọn riêng trong mẫu Tiếp nhận, phiên bản lượt, lý do và lượt do chính tài khoản mở trong ca. Kiểm không có dữ liệu đo, khám, phân công, chỉ định hoặc điều trị. Giữ nguyên lượt với dấu nhận nhầm và nhật ký. `reviewRequired: true` khi xác nhận đo đưa lượt vào trạng thái chờ bác sĩ. `RESOLVE_SCREENING` cần quyền ký và đúng bác sĩ đã được giao lượt hoặc ký chỉ định. Máy chủ kiểm điều kiện khi gợi ý, phân tay và tự động.

Trên web, `SIGN_ORDER` tại `POST /api/v1/visits/:id/confirm-order` nhận hai căn cứ riêng hoặc tham chiếu ID và phiên bản của bản đã duyệt. `OPEN_CLINICAL_REVIEW` cần bác sĩ được giao có quyền ký. `GET /clinical-reviews` chỉ trả phần còn thiếu thuộc quyền người xem. `DECIDE_CLINICAL_REVIEW` ghi từng phần theo quyền riêng, khóa trong cùng giao dịch và kiểm lại lịch sử cùng phiên bản yêu cầu. Mốc nhóm theo người và đợt, rà chuỗi mã giữ INT-06 trên từng lượt. Khi ký, chép căn cứ đã duyệt vào `treatment_orders.clinical_review.categoryAssessment` và `visits.diagnosis_review` cùng chỉ định, nhật ký và chống lặp. `REVIEW_DEPARTURE` dùng lý do từ chối đã lưu và yêu cầu xác nhận người bệnh thực sự ra về. SSE phát sau commit. Lượt chờ hoặc bị từ chối chưa đủ điều kiện giữ giường điều trị.

POS-10 dùng `REQUEST_ORDER_VERIFICATION` tại Tiếp nhận và `RESOLVE_ORDER_VERIFICATION` tại Bàn khám. Quyền gửi và quyền xác minh cấp riêng trong mẫu vị trí. Bác sĩ ký phiếu ngoài phải có thêm quyền ký và xác nhận đã xem phiếu gốc. Đọc từng phiếu qua `GET /api/v1/clinical-reviews/orders/:id`. Ghi nguồn, người gửi, phiên bản, người xử lý và lý do bằng 078. Cùng một giao dịch thu hồi giữ bàn dự kiến khi gửi, kiểm hiệu lực khi dùng lại chỉ định, và trả lượt về chờ khám nếu cần. Bản ghi tái khám có `initial_examinations.is_initial=false` khi đã có khám đầu trong đợt.

**POS-14-S1 và LAN-03-S4.** Migration 079 lưu yêu cầu đang chờ trong `completion_exits` và đánh dấu phiên chuẩn bị trong `user_sessions`. Tra mã bằng khóa chính sau khi kiểm tài khoản, nhân viên, quyền và kỳ. Chỉ mục thời hạn phục vụ dọn bản hết hạn khi chuẩn bị yêu cầu mới. Với phiên đã chuẩn bị, chặn đọc và làm mới token, đóng SSE. Khi xác nhận, gọi lệnh `COMPLETE_STEP` hiện có bằng cùng `TransactionContext`, khóa yêu cầu, kiểm lại quyền và phân công, lưu biên nhận, xóa nội dung bản chuẩn bị và thu hồi đúng phiên máy. Lỗi thu hồi làm hoàn tác lệnh. Sau commit mới phát cập nhật. Phiên mới của người ban đầu đọc trạng thái `RECORDED`, `PENDING` hoặc `CHANGED` qua mã yêu cầu. Phiên khác chủ không nhận được trạng thái.

POS-13-S5 dùng `ACK_OVERRUN` trên `POST /api/v1/flow`. Bảng điều phối chỉ trả tiến độ cần xác nhận và cờ hiệu lực. Máy chủ yêu cầu quyền riêng, phiên bản lượt, đợt, số buổi đã hoàn tất, tổng duyệt và lý do. Lưu cùng nhật ký, trạng thái và khóa chống gửi lặp hiện có. Phân giường và bắt đầu đọc lại theo cùng khóa dữ liệu của lượt.

POS-16 đọc `GET /api/v1/patients/treatment-follow-up` với `from`, `to`, `filter`, `limit` và cặp con trỏ tùy chọn `afterDay`, `afterCourse`. Kiểm vị trí Tiếp nhận và quyền `TRACK_OPEN_COURSES` được gán qua mẫu. API trả mã, tên, ID đợt, loại mốc, ngày và số ngày theo giờ Việt Nam. Phản hồi dùng `Cache-Control: no-store`. Khi quản trị đổi quyền trong mẫu, các phiên và luồng sự kiện đang dùng mẫu bị thu hồi qua cơ chế Hệ thống hiện có.

Ba đường dẫn dưới đây dùng tiền tố `/api/v1`, phiên web tại Tiếp nhận, kiểm nguồn và CSRF. Gửi `Idempotency-Key` cho bước đầu, thân JSON gồm `expectedRecoveryEpoch`, `expectedConfigVersion`, `command` và khi cần có `next`. Không lưu thông tin nhận diện trong URL, cache hay nhật ký yêu cầu.

| POST | Cách dùng |
|---|---|
| `/flow` | Lưu riêng với `CREATE_PATIENT`. Nhánh cấp mã tự động nhận tên, xác nhận `identityChecked`, năm sinh hoặc `unknownYear` và điện thoại tùy chọn. Khi đã so sánh hồ sơ trùng tên hoặc điện thoại, gửi đúng tập `distinctFrom` gồm ID và phiên bản đã đọc. Mã nhập tay trước đây vẫn được hỗ trợ trên đường cũ. |
| `/flow/intake` | Gửi `CREATE_PATIENT` tự cấp mã rồi `next` là `CHECK_IN` có `windowKey` và `present: true`. Hoặc gửi `CHECK_IN` cho đúng người và đợt đang mở rồi `next` là `REUSE_ORDER` có `sourceOrderId`, `sourceVersion` và `matchedBook: true`. Mỗi `next.key` là UUID riêng. Máy chủ lấy ID và phiên bản đối tượng đích từ kết quả bước đầu. |
| `/flow/intake-result` | Đối chiếu bằng khóa, nội dung và phiên bản gốc kể cả `next` nếu có. Chỉ đọc kết quả trong phạm vi tài khoản, vị trí, liên kết nhân sự, quyền và kỳ phục hồi còn hợp lệ. Không gửi lại lệnh ghi khi chưa rõ. |

Lệnh ghép trả `first` và `second` riêng. `RECORDED` kèm kết quả đã ghi. `NOT_APPLIED` kèm mã lý do của bước chưa áp dụng. `UNCONFIRMED` nghĩa là chưa tìm được kết quả đã ghi. Sau mất phản hồi, nếu chỉ thấy kết quả đầu thì kiểm tra trạng thái hiện tại và yêu cầu người trực xác nhận trước khi tiếp tục. Không suy ra thao tác đã thất bại. Xem [kịch bản kiểm thử](../process/evidence/oc07-intake-receipts.md).

### Quy ước và các đường dẫn khác

Prefix /api/v1 trừ /health/live, /health/ready và /openapi/v1.json. Chỉ OpenAPI giới hạn ở Development. Các dòng API dưới đây ghi đường dẫn sau prefix, riêng health dùng đường dẫn gốc. Ghi nghiệp vụ cần Idempotency-Key và expectedRecoveryEpoch/expectedVersion/configVersion. Read-only POST evaluate/forecast không tạo idempotency result nghiệp vụ. Auth login/logout/heartbeat/activity và credential issue/reset/change/owner-recovery có lifecycle riêng; không cache secret-bearing response hoặc lưu hash của password request vào idempotency store. JSON lỗi `{ error: { code, message, details }, requestId }`; 401 auth, 403 quyền/scope, 404 missing, 422 invalid, 409 conflict/stale/cleanup/handoff/method blocked, 503 readiness/capacity. Không SQL/cookie/stack.

| Method/path | Permission và nội dung |
| --- | --- |
| GET /health/live; GET /health/ready | Public; live không DB, ready kiểm DB timeout3s và recovery gate/normal readiness,200/503; recovery UI/auth vẫn truy cập theo quyền khi normal chưa ready |
| GET /system/startup | 60A, 61A. Chỉ phiên khởi chạy hợp lệ, chưa cần đăng nhập. Trả trạng thái tối thiểu theo [Windows](05-windows-standalone.md#khởi-động-và-nhận-diện-dữ-liệu). Không lộ ID, đường dẫn, lỗi SQL hay bí mật. |
| POST /auth/owner/initialize | Đường dẫn đề xuất cho InitializeOwner, 62A. Theo vòng đời lệnh cấp thông tin xác thực, không dùng kho phát lại lệnh nghiệp vụ. Kiểm quyền bàn giao riêng gắn phiên và dữ liệu mới, không đòi có sẵn tài khoản. Từ chối lần hai, không tự phát lại. |
| POST /dispatch/resume-auto | 66B. Xác nhận có chủ đích, kiểm dispatch:mode, phiên bản, mốc phục hồi và chống lặp. Chỉ bỏ chặn Auto do sự cố, không ghi phân giường trực tiếp. |
| POST /auth/login, /logout, /heartbeat; GET /auth/me | Cookie auth; me trả requiresPasswordChange và deadlines; heartbeat chỉ kiểm/trả auth state, không tự gia hạn idle/absolute |
| POST /auth/activity | Cookie/CSRF, activity từ thao tác người dùng; server tự lấy thời điểm, rate-limit/coalesce; không hồi sinh phiên hết hạn |
| POST /auth/change-password | auth:password:change, verify credential hiện tại, đổi chính chủ; thu hồi phiên cũ và yêu cầu xác thực lại, no-store |
| POST /auth/owner/recover | Chỉ tại máy, có mã khôi phục tài khoản. Rate limit, chống gửi lại, không lưu bí mật hoặc tự thử lại |
| POST /auth/owner/recovery-code | Chỉ OWNER tự xác thực lại bằng mật khẩu, thu hồi mã trước và hiển thị mã mới một lần |
| GET/POST/PATCH /users[/:id]; POST /users/:id/reset-password | users:manage; chặn reset Owner và thay vai trò để lách quyền. Tài khoản khác trả mật khẩu tạm một lần, bắt đổi, thu hồi phiên target và đóng stream; no-store/no auto-retry credential commands |
| GET /patients[/:id] | patients:read; search/profile DTO tối thiểu |
| POST/PATCH /patients[/:id]; POST /patients/import-csv | intake:write; patient edits/CSV dryRun |
| GET /intake/history/template | HISTORY_TEMPLATE tải mẫu v1 riêng |
| POST /intake/history/preview | HISTORY_UPLOAD và HISTORY_PREVIEW. Mọi POST bên dưới cũng kiểm hai quyền này. |
| POST /intake/history/verify | Thêm HISTORY_VERIFY. Kiểm chính bác sĩ đang dùng, nguồn và người thực hiện. Chưa ghi buổi. |
| POST /intake/history/confirm | Thêm HISTORY_CONFIRM. Mỗi nhóm kiểm lại quyền, phiên bản và chứng cứ rồi ghi trong một giao dịch. |
| POST /intake/history/errors | Thêm HISTORY_ERRORS. Đọc lại lỗi theo nội dung tệp để xuất CSV. Không trả dữ liệu lâm sàng. |
| GET /intake | patients:read. Tra cứu hồ sơ và đọc trạng thái ca, hàng chờ, bàn và người khám tại quầy. |
| POST /intake/check-in; PATCH /intake/gate; POST /visits/:id/cancel-waiting | Intake/visits; gate mở dated window hiện tại, check-in kiểm effective cutoff sau khóa; hoãn dùng LEFT_WAITING với SHIFT_CAPACITY_DEFERRED. Lần sau kiểm deferredFromVisitId thuộc bệnh nhân, ca cũ và chưa liên kết |
| POST /intake/extensions; POST /intake/extensions/revoke | intake:extend; windowKey/reason/until/expectedConfigVersion, audit approve/revoke, không đổi shiftEnd |
| GET/PATCH /resources/operating-calendar | GET cần `resources:read`, trả lịch, phiên bản, bản chụp ca, `gate`, `accepting`, tùy chọn và mốc `now` của máy chủ. `OPEN` vẫn có thể hết hạn nhận. PATCH cần `operating-calendar:manage`, chỉ sửa cấu hình cho ca tương lai. |
| POST /dispatch/shift-capacity/evaluate | capacity:forecast; read-only profile/mix/initialExamRatio, asOf/epoch/revision/status/counters, cancel/overload |
| POST /initial-exams/:id/start, /complete | exam:start/complete; desk/direct actual hold, xác nhận kết quả thực tế kể cả khi thiếu gói hoặc tổng buổi |
| POST /visits/:id/verify-external-order | order:verify. Kiểm nguồn, người, lý do và phiên bản. Nếu không đủ căn cứ thì chuyển chờ khám, không tạo lần khám giả. |
| GET /visits/:id/order-options | diagnosis:confirm. Đọc theo patientId, phiên bản, lịch sử, gói, thủ thuật và điều kiện áp dụng. |
| POST /visits/:id/complete-order, /confirm-order | order:verify và diagnosis:confirm. Bổ sung khi đã khám, xác minh ngoài hoặc kết thúc khám kèm chỉ định. Nếu gửi exam thì kiểm thêm exam:complete. Xác nhận tổng lần đầu và rà soát ngưỡng trong cùng giao dịch. |
| GET /visits/:id/order-review, POST /visits/:id/review-order | order:verify. Gửi phiên bản lượt, đợt, chỉ định, lịch sử, mục đổi, phạm vi duyệt và bằng chứng. Chỉ scenario-b:approve được duyệt cặp nằm trong cả gói và chính sách. Giữ phần đã bắt đầu. |
| POST /visits/:id/diagnosis-review | diagnosis:review với dữ liệu chỉ định đầy đủ như complete-order. Ràng buộc quyết định với lượt, mã chính, căn cứ lịch sử, phiên bản, lý do và thời điểm. Cho phép giữ mã đúng thực tế. |
| GET /station-board; GET /events/station-board | board/events; snapshot và invalidation |
| GET /dispatch/board | board:read. Đọc nhất quán theo phiên và ca, trả nhãn hiển thị, trạng thái trạm, nguồn lực, phiên đang giữ và phiên bản cho các lần kiểm tiếp theo. |
| PATCH /dispatch/mode, POST /dispatch/evaluate, /dispatch/commit | dispatch:mode, dispatch:evaluate, dispatch:commit. Chỉ gán ngay cho giường READY. Chỉ ký gợi ý trong RECOMMEND_ONLY. Xem trước xếp tay dùng manual và trả danh sách lượt trước cần ngoại lệ. Phương án đã ký gắn với epoch, cấu hình, revision, chế độ và nhóm lượt. Kiểm lại dưới khóa cho cả gán tay và Auto. |
| POST /dispatch/recheck-staff | dispatch:commit. Xác nhận đã kiểm tra giường chưa dùng, phiên bản, người nghỉ và lý do. Giữ giờ, giường, chỉ định và phiên Auto. Khi không còn đủ căn cứ, giữ chỗ và báo điều phối. |
| PATCH /resources/employees/:id/monitor-limit | employees:approve-monitor-limit, limit/version/reason, audit trước và sau |
| POST /visits/:id/temporary-absence, /return | queue:presence, reason, xác minh chưa dùng hoặc có mặt trở lại trong ca |
| POST /visits/:id/release-unused | queue:presence. Đối chiếu lượt, phiên, giường và xác nhận chưa sử dụng. Hoãn hoặc hủy cần thêm visits:cancel. |
| POST /visits/:id/wait | queue:wait, TEAM_LEAD. Yêu cầu lý do, reviewAt, expectedVersion, đúng trạng thái chờ và now < reviewAt < shiftEnd. Không giữ tài nguyên. |
| PATCH /dispatch/preferences | dispatch:preferences, expectedConfigVersion, tieBreakMode, waitAlertBypasses, waitAlertMinutes, overdueReminderMinutes. 105A. Ghi audit, trả bản đã lưu và tính lại các đề xuất cũ |
| POST /courses/:id/confirm-total | course:confirm-total trong cùng giao dịch xác nhận chỉ định đầu. Dùng dữ liệu complete-order, visitId và courseVersion, không tạo tổng rời khỏi chỉ định. |
| GET /patients/:id/courses | patients:read. Mỗi đợt một dòng với trạng thái và số đã tính, giữ cả phần vượt. |
| POST /visits/:id/ack-course-overrun | course:ack-overrun. Lượt, tiến độ, tổng và phiên bản đã đọc, lý do bắt buộc. Không tự gán |
| POST /courses/:id/close | course:close, expectedCourseVersion. Trả COMPLETED, số thực, tổng, người và thời điểm. Sai quyền 403, còn việc hoặc sai phiên bản 409 |
| POST /courses/:id/complete-record hoặc POST /courses/:id/issues/:queryId/verify | POS-15-S4. Lệnh `COMPLETE_RECORD` của người nhận hiện hành. Chỉ nhận `discharge: true` khi có cả quyền hoàn thiện và quyền ghi ra viện trong vị trí đang dùng. Khóa đợt và phân công, kiểm phiên bản, quyết định đã có, trao đổi mới nhất và các việc còn mở. Lệnh gộp cập nhật hai mốc cùng người và thời điểm, đóng phân công, ghi nhật ký và biên nhận trong một giao dịch. |
| GET /courses/closure-work?code=… và POST /courses/:id/closure-paper | POS-15-S1/S5. Điều phối tra đúng mã bệnh nhân và hành động được cấp riêng. Lệnh ghi hoặc đính chính đòi hỏi đã đối chiếu giấy gốc. Lệnh trả giấy hoặc kiểm giấy đòi hỏi đúng người được giao có quyền hoàn thiện. Khóa đợt và phân công, kiểm phiên bản, ghi bản giấy, quyền và nhật ký trong cùng giao dịch. Đính chính sau ra viện mở việc kiểm riêng, giữ nguyên mốc gốc. |
| POST /courses/:id/discharge | Lệnh ghi ra viện riêng của người được giao có quyền tương ứng khi hồ sơ đã hoàn thiện. Chỉ phát SSE sau commit. |
| POST /sessions/:id/bed-segments/:reservationId/verify-unused | execution:any. Xác minh chưa tiếp xúc cho xét thay người, gắn đúng phiên bản, không tự nhả giường. |
| POST /sessions/:id/moves/:moveId/start, /complete | execution:any. Đối chiếu máy, người chuyển, vị trí, trạng thái và phiên bản. Ghi cặp giữ tài nguyên cùng giao dịch. |
| POST /dispatch/commit với bypass | Yêu cầu thêm dispatch:approve-bypass khi ngoại lệ, lý do theo cặp visit, kiểm revision |
| POST /sessions/:id/steps/:stepId/start, /complete | execution:any; session version, actual hold/eligibility, effectiveAt và lý do ghi muộn |
| POST /sessions/:id/steps/:stepId/pause, /resume-approval, /resume | execution:any để ghi dừng hoặc tiếp tục, execution:approve-resume để xác nhận riêng theo pauseId. Kiểm phiên bản và tài nguyên |
| POST /sessions/:id/steps/:stepId/handoff | execution:any, người giao, người nhận, mốc và lý do. Khóa cả hai, kiểm khả năng tiếp nhận |
| POST /sessions/:id/steps/:stepId/ack-overdue | execution:ack-overdue, đúng định danh cảnh báo đang mở, không chốt bước |
| POST /sessions/:id/bed-segments/:reservationId/vacate, /start-cleanup | execution:any cho rời, cleanup:confirm cho dọn. Cho ghi cả hai nguyên tử khi cùng mốc và đủ quyền |
| POST /sessions/:id/bed-segments/:reservationId/reassign-cleanup | cleanup:reassign. Nhân viên nhận, lý do, mốc hiệu lực, expectedSessionVersion |
| POST /sessions/:id/corrections | execution:correct. Đích, giờ hoặc người cần sửa, expectedSessionVersion, lý do và tham chiếu bằng chứng. Trả phiên bản mới và các ngày cần xuất lại |
| POST /sessions/:id/bed-segments/:reservationId/contact | execution:any. Ghi tiếp xúc trước khi bắt đầu hoặc ghi cùng lệnh start khi đồng thời. |
| POST /sessions/:id/finish-treatment | execution:any. Kiểm các bước bắt buộc và kết quả, chưa cộng buổi hoặc trả giường đã dùng. |
| POST /sessions/:id/confirm-cleanup | cleanup:confirm. Kiểm đúng đoạn giường cuối, phiên bản và thời gian dọn. Chỉ cộng buổi đủ điều kiện một lần. |
| POST /sessions/:id/swap-machine, /interrupt, /amend-order | execution:any; clinical amendment cần exam/clinical authority |
| POST /sessions/:id/incidents | execution:any, mốc thực tế và lý do, báo cả hai vai trò |
| POST /sessions/:id/transfer-approval, /transfer-bed | incident:approve-transfer rồi incident:transfer, kiểm nguồn và đích, version, bàn giao |
| POST /sessions/:id/bed-segments/:reservationId/confirm-cleanup | cleanup:confirm. Kiểm đoạn giường cũ thuộc phiên, phiên bản và thời gian dọn. Không chốt liệu trình, không gỡ trạng thái hỏng. |
| GET /resources/{beds,machines,employees}[/:id] | resources:read, dữ liệu danh mục |
| GET /resources/stations | resources:read, trạm và máy cùng revision, vị trí gắn, nơi cất, tình trạng bận, phiên bản và đợt phục hồi |
| GET /resources/staffing | resources:read, nhân viên, trạng thái trực, yêu cầu chờ, trần giám sát, số việc thật, số giường giám sát và số việc đã xếp. Không trả mã lượt hoặc lịch chi tiết |
| GET /resources/beds/:id/assignments | resources:manage, lịch sử gắn và tháo máy theo trạm |
| PATCH /resources/beds/:id/machine | resources:manage, kiểm trạm READY và máy dưới khóa. Gắn lần đầu, thay hoặc tháo riêng. Khi tháo, vị trí cất `storageZone` và mốc kết thúc được ghi cùng giao dịch |
| POST/PATCH /resources/{beds,machines,employees}[/:id] | resources:manage; drain/history |
| PATCH /resources/employees/:id/duty | employees:duty; 200 applied/202 pending |
| GET /catalog | `catalog:read` đọc bốn nhóm đang áp dụng. `?drafts=true` cần `clinical:draft` để xem cả nháp và lịch sử. Trả `actorId`, `revision`, `configVersion`, `recoveryEpoch`, `now`. Nếu phiên bản thay đổi trong lúc đọc thì trả 409, khi cần phục hồi trả 503. |
| GET /catalog/{procedures,packages,policies,diagnosis-codes}[/:id] | catalog:read chỉ ACTIVE; đọc draft cần clinical:draft |
| POST/PATCH /catalog/{procedures,packages,policies,diagnosis-codes}[/:id] | clinical:draft; soft-retire không xóa history |
| POST /catalog/:kind/:id/approve | clinical:approve, approver, affected, rowVersion, replaces, lý do và nhật ký |
| POST /catalog/:kind/apply | clinical:approve, definition, draft, approver, affected, replaces và lý do. Cùng giao dịch tạo hoặc cập nhật nháp và công bố |
| GET /patients/:id/diagnoses; GET /patients/:id/method-eligibility | patients:read; diagnosis history DTO và per-method count/blockedUntil/reason |
| POST /patients/:id/diagnoses; POST /patient-diagnoses/:id/supersede | diagnosis:confirm; source/reason/clinical confirmation/history |
| GET /reports/kpis | reports:read. Chọn date theo ngày Việt Nam hoặc from và to có múi giờ, gồm đầu và loại cuối. Dùng chung một ảnh chụp chỉ đọc, trả revision, generatedAt và các nguồn còn thiếu. Tách thực tế, nhập bù và mô phỏng |
| GET /reports/kpis.xlsx | reports:read. Cùng bộ lọc với KPI. Chỉ xuất tổng hợp, đánh số thay thế cho nhóm gói và thủ thuật trong từng tệp. Kiểm lại phiên, epoch, quyền và revision trước khi cấp tệp. Ghi KPI_EXPORT_ISSUED cùng dấu SHA-256. Không xác nhận thay Excel ngày |
| POST /simulations/run, /simulations/compare | simulations:run. Chỉ kịch bản SYNTHETIC theo [schema](../../src/backend/presentation/schemas/simulation.ts). Tính lại cả cặp, giữ cùng tập khách và kỳ. Chỉ thêm một nguồn lực hoặc chỉ đổi ưu tiên phụ với phiên bản cấu hình kế tiếp theo SIM-05-S5. |
| GET /reports/daily-executions?date=YYYY-MM-DD | Xem trước theo reports:daily-execution:export. Chung cách tính với Excel, lọc employeeId và procedureId, page từ 1, 50 dòng mỗi trang. Thống kê trên toàn bộ phạm vi lọc. Khi vượt trần, limited=true và chỉ giữ lựa chọn lọc cùng số đang làm. Không phát tệp hay ghi xác nhận lưu |
| GET /reports/daily-executions.xlsx?date=YYYY-MM-DD | reports:daily-execution:export, mục 8. Lọc tùy chọn theo employeeId và procedureId. Bản lọc không gỡ nhắc |
| GET /reports/course-overruns | reports:read. Lọc patientId, courseId, patient (tên hoặc mã), courseNo và status. Phân trang theo khóa ổn định after và limit. Một dòng mỗi courseId |
| GET /reports/daily-executions/pending | reports:daily-execution:export. Trả ngày, mốc sửa và thời điểm, không trả hồ sơ |
| POST /reports/daily-executions/:exportId/saved | Xác nhận nội bộ từ Electron Main, cùng quyền xuất, phiên, epoch và bằng chứng của bản đã lưu. Không nhận lời khai từ renderer |
| GET /ops/print-sheet | Trả mẫu A4 trống, không chấp nhận định danh bệnh nhân |
| GET /ops/retroactive-sessions/options?patientId=… | Tra các liệu trình đã duyệt đang hoạt động hoặc đã hoàn thành của đúng bệnh nhân và dữ liệu gốc để nhập phiếu |
| POST /ops/retroactive-sessions | Xem trước, xác minh, rồi xác nhận có lý do. Dùng bộ ghi lịch sử với căn cứ gốc, kiểm phiên bản, chống trùng cả khoảng giờ với phiếu đã nhập, ghi RETROACTIVE và nhật ký. Cập nhật ngày cần xuất lại khi đã xuất trước đó. Không chiếm nguồn lực |
| GET /audit-logs | audit:read. from và to có múi giờ, tùy chọn actorId, action, entityType, after và limit 1–100. Sắp xếp giảm dần theo thời điểm rồi UUID. Trả trường được phép, không trả lý do tự do, nội dung căn cứ, địa chỉ máy và bản ghi JSON gốc |
| GET /ops/recovery; POST /ops/recovery/reconcile, /release | ops:recovery:review; restricted recovery mode, expectedEpoch/version/reason/evidence, không sửa giả actual/history |
| GET /ops/status | ops:status:read, OperationalStatusReader DTO; trạng thái giám sát độc lập, thiếu dữ liệu phải hiển thị unknown/stale |
| POST /ops/acknowledge | ops:backup-configure, kiểm epoch, mã kênh và thời điểm bắt đầu sự cố, audit, chỉ dừng nhắc |
| PATCH /ops/backup-space-threshold | ops:backup-configure, minimumFreeGB và expectedBackupConfigVersion. Kiểm quyền và ghi qua cổng catalog trong giao dịch có audit |

Check-in ngoài dated window trả409 OPERATING_WINDOW_NOT_OPEN; PAUSED trả409 INTAKE_PAUSED; tại/sau hạn hiệu lực trả409 INTAKE_CUTOFF_REACHED kèm windowKey/cutoff/shiftEnd/serverTime. Gia hạn thiếu reason/until hoặc vượt shiftEnd trả422; không có quyền trả403. Gate đọc window snapshot/current date và start<=serverTime<effectiveCutoff, không cho chọn ca tương lai để né cutoff ca hiện tại.

Same-origin production; cookie-auth mutations có Origin/CSRF protection. Dev CORS allowlist, bật credentials khi auth slice hiện diện; trust proxy đúng số proxy. Frontend không là nguồn quyền.

Eligibility GET trả 200 với eligible/count/limit/reasonCode/returnEligibleAt và serverTime. Lệnh chọn/chốt/start vi phạm trả 409 METHOD_USE_LIMIT_REACHED (chưa có alternate), METHOD_RETURN_COOLDOWN (chưa đủ D ngày theo cấu hình) hoặc DIAGNOSIS_REVIEW_REQUIRED; không thay order/history. Manual dispatch override không bypass các guard này. Từ chối/quota conflict audit trong tx IAM riêng sau business rollback, dedup command/request identity, không coi đó là partial clinical write.

### 6.1. Ghi danh mục và duyệt lại chỉ định

- **68A–70A.** Lệnh duyệt kỹ năng nhận employeeId, procedureId, validFrom, validTo, skills và phiên bản kỳ vọng. Lệnh duyệt bản gói hoặc mã bệnh nhận id bản nháp, rowVersion và định danh bản đang thay (nếu có). Kiểm quyền chuyên môn ngay khi ghi, trả xung đột nếu dữ liệu đã thay đổi. Giữ mã logic và snapshot của các lượt cũ.
- **71A–72A.** Khi sửa chỉ định, đối chiếu visitId, orderId, expectedVersion, orderItemId và các điều kiện phối hợp. Xác định phần thay đổi và các mục phụ thuộc, gồm cả quyết định làm đồng thời. Giữ bằng chứng còn giá trị, yêu cầu lại nguồn, lý do, người và thời điểm cho phần cần duyệt. Chưa rõ phạm vi thì duyệt lại toàn bộ. Không nâng quyền từ người nhập hoặc người xác nhận nhập tệp. Xem [quyết định R04](09-review-oc03.md) và các lệnh mục 6.
- Khi gán và bắt đầu, đọc lại cùng giao dịch, từ chối thủ thuật đã ngừng hoặc phần chưa được duyệt hợp lệ, kể cả khi đã giữ giường. Giữ phần thực tế cùng lịch sử. Không tự đổi mục, hủy việc hoặc nhả chỗ.

- **78A–79A.** PENDING_EXTERNAL chưa chiếm tài nguyên. Nếu y lệnh ngoài đã xác minh, không giữ bàn khám. Với khám thật, complete đóng công việc đã làm, trả tài nguyên sau đệm. Nếu thiếu gói hoặc tổng số buổi thì lưu kết quả và chuyển PENDING_ORDER_DETAILS, không tạo bản ghi chỉ định giả. Khi có kết quả đầy đủ, kiểm lại mã, giới hạn, quyền, phiên bản và ca trước khi chuyển hàng giường. Nếu lượt đã hoãn, kiểm kết quả thuộc cùng liệu trình và chỉ tạo chỉ định cho lượt mới. Chưa đủ điều kiện thì không gán. Không dùng role của người nhập để xác nhận thay.
- **73A–74A.** Cổng catalog đối chiếu từng cặp procedureId và procedureVersionId ở Application, kể cả khi nhận từ JSON, nhập bù và Excel. Repository dùng pg với tham số và cùng client của PgUnitOfWork. FK ghép kiểm lần cuối đối với bước vật lý. Khi sai cặp, rollback phạm vi ghi nguyên tử, không thay bằng bản hiện hành. Không tiết lộ lỗi SQL thô.

## 7. SSE, session và thu hồi quyền

**OC-04 · 18/12/2026.** [BoardEvents](../../src/backend/presentation/routers/board-events.ts) phục vụ `GET /api/v1/events/station-board` trong Express trên máy đã xác minh. Đăng ký bằng quyền events:board, kiểm lại khi phát và đóng khi mất quyền. [Hồi quy](../process/evidence/oc04-final-2026-12-18.md) kiểm cập nhật trong khi worker chạy, không kéo dài phiên và không phát thông tin bệnh nhân. OC-05 nối các lệnh thực hiện vào luồng này và kiểm đầy đủ đổi người, tải chậm, mất tín hiệu và khôi phục.

256-bit random session token, DB SHA-256; cf_session HttpOnly/Secure/SameSite=Lax/Path=/api. Câu 6A đã chốt một user có nhiều phiên độc lập trên cùng máy, từng phiên được quản lý/thu hồi riêng; đăng nhập mới không tự kết thúc phiên cũ, logout chỉ phiên hiện tại. Disable user/đổi quyền áp dụng mọi phiên bị ảnh hưởng theo contract hiện hành. Xem [ADR-0004](../../openspec/changes/harden-security-rbac-reporting-and-ops/adr/0004-concurrent-login-sessions.md).

Câu 7A đã chốt absolute10h/idle30m do server kiểm. Deadline là min(created_at+10h, last_seen_at+30m); expires_at là absolute deadline, không được kéo dài. Last_seen_at biểu diễn hoạt động người dùng được server chấp nhận. SSE, polling, countdown và auth heartbeat nền không tự cập nhật nó; POST heartbeat mỗi5m nếu còn dùng chỉ kiểm/trả auth state.

Thiết kế activity để review/kiểm chứng: các lệnh người dùng hợp lệ và POST /auth/activity từ thao tác thật có thể cập nhật last_seen_at bằng server time khi phiên còn hiệu lực; client không gửi thời gian đáng tin để quyết định hạn. UI coalesce/throttle activity; mọi lệnh vẫn kiểm idle/absolute trước khi gia hạn, không hồi sinh phiên đã hết. Hết phiên chỉ yêu cầu xác thực lại và đóng stream ngoài quyền, không kết thúc treatment_session/xóa dữ liệu/nhả tài nguyên.

Câu 11A: Owner/Admin cấp/reset mật khẩu tạm cho tài khoản không có vai trò OWNER qua IAM Use Cases; bảng users giữ hash/must_change_password/temporary_password_expires_at, câu12A chốt TTL24 giờ từ issue/reset bằng server time; tại expiry từ chối cả login và change-password bằng phiên hạn chế, deadline phiên là min(absolute,idle,temp expiry). Reset/đổi password cập nhật user, thu hồi các phiên target và audit trong cùng IAM transaction, không gọi repository clinical. Phiên bắt đổi chỉ được auth/me tối thiểu, activity/heartbeat, change-password chính chủ và logout; mọi patient/board/report/SSE nghiệp vụ bị chặn PASSWORD_CHANGE_REQUIRED. Đổi xong thu hồi phiên cũ, xóa cờ/temp expiry và yêu cầu login bằng mật khẩu mới. Đổi mật khẩu chính chủ và thay mã khôi phục lấy khóa ghi trên tài khoản trước khi khóa phiên. Activity lấy khóa đọc trên tài khoản trước khi khóa phiên. Sau khi đổi mật khẩu thành công, request từ phiên cũ đang chờ kiểm lại và trả 401. [Kiểm đồng thời SEC-05](../process/evidence/oc06-acceptance-2026-12-18.md#hồi-quy-ứng-dụng).

Secret chỉ trả một lần cho Owner/Admin tại issue/reset qua response no-store, không vào log/audit/request hash/idempotency cache hoặc browser persistence. Mất response credential không auto-retry như lệnh lâm sàng: Owner/Admin cấp lại credential mới hoặc người dùng xác thực lại bằng mật khẩu mới để đối chiếu trạng thái. Disable/current roles/revoked_at vẫn kiểm mỗi request; reset không thay đổi nhân viên/clinical roles hoặc trạng thái điều trị.

**Owner trên máy dùng chung (46A, 53A)**. Bootstrap chỉ cho phép InitializeOwner khi bàn giao bộ dữ liệu mới đã xác minh. Khóa khởi tạo, kiểm lại danh tính dữ liệu và chưa từng bàn giao, tạo user, vai trò và audit trong một giao dịch. Không mở đường tạo Owner từ kiểm tra đơn thuần bảng users rỗng. Không reset khi mất đường dẫn, nâng cấp, cài lại hoặc phục hồi. Quyền quản lý người dùng không thay thế bằng chứng chính chủ.

Bộ cài cấp quyền khởi tạo một lần, ràng buộc với phiên và bộ dữ liệu mới đã kiểm đúng cụm, dataset_id và schema. Kiểm lại qua cổng chủ dữ liệu và IAM trong cùng giao dịch. Không coi việc xóa cờ ngoài DB là bằng chứng duy nhất. Nếu phản hồi bị mất sau commit, đăng nhập bằng mật khẩu đã đặt rồi xác thực lại để đổi mã. Không lưu hoặc trả lại mã cũ.

Owner nhập mật khẩu lần đầu tại máy và nhận mã khôi phục tài khoản riêng có độ ngẫu nhiên cao, chỉ hiện một lần. RecoverOwnerAccount kiểm giới hạn thử, khóa user, kiểm giá trị băm và epoch của mã rồi thay mật khẩu, đổi mã, tăng token_version, thu hồi phiên và ghi audit trong cùng giao dịch. Đóng stream sau commit. Không đưa mã, mật khẩu hoặc khóa sao lưu vào audit, log, URL hay cache. Không mở phiên đăng nhập nghiệp vụ từ mã. Việc đổi mã khi còn nhớ mật khẩu cần xác thực lại. Sau restore, mã trong bản cũ vô hiệu. Owner xác thực bằng mật khẩu để nhận mã mới. Khóa giải mã không dùng để lấy lại tài khoản.

ConnectionRegistry giữ session/user/employee/channel/auth revision. Trước mỗi send kiểm auth hiện hành/expiry/scope; thay đổi auth qua ứng dụng đóng stream bị ảnh hưởng ngay sau COMMIT trước khi trả success. Sweep <=1s phát hiện revoke/expiry ngoài process. Handoff invalidate nhân viên cũ/mới. Payload invalidation tối thiểu `{ type, recoveryEpoch: string, boardRevision: string, serverTime }`, không chứa patient name/full board. BIGINT là decimal string, không JS Number.

Subscribe trước -> ready/currentEpoch+revision -> buffer invalidations -> fetch snapshot epoch E/revision R -> áp snapshot, bỏ events<=R chỉ trong cùng epoch, refetch khi revision mới. Epoch đổi sau restore làm clear query cache/pending intent và yêu cầu reauth/refetch; không so revision giữa hai epoch hoặc replay command cũ vào epoch mới. Server heartbeat mỗi 5s đọc revision durable từ DB sau auth; phục hồi commit chưa emit. Restart/reconnect luôn snapshot mới, không giả replay EventEmitter; Last-Event-ID là hint, không có replay thì resync_required. Coalesce refetch, không áp snapshot cũ hơn state. Mất 2 heartbeat -> stale, chặn lệnh cần snapshot mới. bounded queue/slow consumer disconnect. Không cần Redis/broker để phục hồi bằng durable revision.

## 8. Excel ngày, mã bệnh và giới hạn thủ thuật

[Bằng chứng OC-06 ngày 18/12](../process/evidence/oc06-reporting-2026-12-18.md) · Bộ xuất dùng CLINICFLOW_EXPORT_MAX_ROWS, mặc định 50.000 dòng. Dữ liệu vượt ngưỡng trả EXPORT_LIMIT_EXCEEDED. Lần cấp bản có X-Export-Id và dấu SHA-256 trong audit. Electron Main dùng phiên riêng ghim chứng thư, kiểm lại tài khoản tại quầy và đọc lại tệp đã ghi trước khi xác nhận nội bộ. Máy chủ kiểm chứng bằng mã xác thực gắn với lần chạy ứng dụng, mã bản xuất và dấu tệp. Không trao khóa, đường dẫn hay quyền xác nhận cho React. Đã kiểm bằng demo tự động. Chờ giao diện chọn nơi lưu.

### Chuyển lịch sử Excel tùy chọn (54B và 55A–59A)

Theo [INT-10](../requirements/business-review-guide.md#nhập-lịch-sử-khi-chuyển-sang-clinicflow), bắt đầu mới không cần tệp. Khi có dữ liệu, nhận trực tiếp .xlsx cho toàn bộ bệnh nhân có lịch sử, gồm cả liệu trình đã kết thúc. Adapter tại infrastructure triển khai cổng đọc tệp của application. PreviewTreatmentHistory chỉ đọc, chuẩn hóa mã theo nguồn, báo dòng lỗi, đối chiếu danh mục, liệu trình và số lần theo bệnh nhân. Không ghi tệp vào nhật ký. Chỉ xác nhận trên tệp và ánh xạ không đổi, kiểm lại dữ liệu nguồn và đích ở server. Khi thay đổi, trả lỗi cần xem trước lại.

**Hợp đồng [mẫu v1](../requirements/templates/ClinicFlow-History-v1.xlsx)**. Trang `Lịch sử`, cột A–P có tên ở dòng 6. Đọc từ dòng 7 đến dòng cuối có giá trị, bỏ dòng trống và trang `Hướng dẫn`. Mẫu định dạng trước 500 dòng, không áp trần 500 cho lịch sử. Giữ mã dạng chuỗi kể cả số 0 đầu. Chỉ nhận giá trị thuần, kiểm định dạng và giới hạn tài nguyên khi đọc, không thực thi công thức hoặc liên kết ngoài. Báo lỗi theo trường và dòng gốc.

| Cột | Nội dung v1 | Cách đối chiếu |
|---|---|---|
| A–C | Nguồn dữ liệu, Mã bệnh nhân, Họ và tên | Ghép theo nguồn và mã, kiểm xung đột, không tự ghép theo tên |
| D–G | Mã liệu trình, Tổng buổi, Mã buổi, Kết quả buổi | Tổng buổi là số chỉ định. Hoàn tất và Gián đoạn tính buổi cộng một lần. Gián đoạn bảo lưu không cộng. |
| H–J | Mã lần thực hiện, Mã thủ thuật, Kết quả thủ thuật | Hoàn tất mới tăng lượt phương pháp. Gián đoạn giữ lịch sử. Các dòng cùng lần phải khớp nội dung. |
| K–N | Mã nhân viên, Vai trò, Bắt đầu, Kết thúc | Trực tiếp, Giám sát hoặc Cả hai. Một cặp mốc thực hiện theo giờ Việt Nam cho một lần, nhiều người dùng chung mã lần. |
| O–P | Mã bệnh, Căn cứ xác nhận | Đối chiếu mã tại thời điểm thực tế và căn cứ chuyên môn, không tự phê duyệt theo quyền nhập |

ConfirmTreatmentHistory dùng khóa bệnh nhân và một giao dịch cho mỗi nhóm hợp lệ. Kiểm định danh người, buổi, lần thực hiện, nhân viên, phiên bản danh mục và nguồn xác nhận. Tái sử dụng nghiệp vụ ghi lịch sử của OPS-01 sau migration 040. Không tạo ACTIVE holds, sửa duty, phát tín hiệu nhận mới hay giả giờ thao tác hiện tại thành giờ điều trị. Ghi nguồn, người nhập, người đối chiếu, chênh lệch và kết quả. So với lịch sử có sẵn kể cả phiếu giấy để tránh đếm trùng. Các quyết định chuyên môn cần đúng quyền. Đọc lại chuỗi lịch sử thật theo thời gian cho bộ đếm và báo cáo.

**87B.** Giữ mẫu v1 A–P. Đối chiếu người chính ở bước history:verify theo nguồn, bệnh nhân, liệu trình và mã buổi, không thêm cột bắt buộc. Với một người thực tế duy nhất đủ căn cứ, nhiều dòng vẫn nhận diện một người. Với nhiều người cần chọn đúng một người trong tập thực hiện và tham chiếu bằng chứng. Không tự chọn theo người đầu, giám sát, tài khoản hay người ghi. Khi confirm kiểm lại ánh xạ, nội dung, mã buổi, người chính và quyền. Nếu thiếu thì báo đúng mã buổi và dòng, giữ cả nhóm để sửa. Lưu người chính cùng phiên, bảo toàn mọi người thực hiện. Không dùng người chỉ chuyển máy hoặc dọn làm căn cứ ưu tiên.

**82A.** Xem trước không ghi. Nếu mã hoặc người xác nhận đã ngừng, dùng đối chiếu ngay trong luồng nhập. Chuyên môn xác minh dữ kiện nguồn chứ không giả danh người cũ. Lưu kết quả xác minh qua audit có cấu trúc theo người, nguồn, fingerprint, ánh xạ và phiên bản hồ sơ hoặc trạng thái chưa tồn tại. Không lưu tệp hoặc ghi chẩn đoán thô vào log. Khi đổi tài khoản, mở lại tệp và đối chiếu đúng bản trước khi ghi. Lệnh confirm kiểm lại chứng cứ, quyền và dữ liệu hiện hành. Tách thông tin nguồn, người xác minh hiện tại và tài khoản duyệt ghi. Nhiều liệu trình mở sau ghép, nguồn mơ hồ, mã hoặc nhân viên không đối chiếu được thì giữ lỗi cả nhóm. Lịch sử vượt tổng có chứng cứ được báo riêng và ghi số thật, không tăng tổng. Không kích hoạt lại danh mục. Tính lại điều kiện các lượt chưa bắt đầu. Không tự dừng việc thật.

Khi 95/100 bệnh nhân khớp, cho xác nhận riêng 95 người và lưu danh sách lỗi 5 người theo mã nguồn, dòng, trường, lý do. Dùng lại cùng mã khi sửa. Nếu người trực thay đổi, người duyệt đăng nhập riêng và xem lại cùng tệp. Thiếu tệp, mẫu trắng, xem trước hay hủy đều không tạo patient, không bật history_review_required và không chặn khởi động. Quyết định cần đối chiếu đã có và khóa sau phục hồi không bị bỏ qua.

### Báo cáo theo liệu trình và theo ngày

RPT-03 dùng cổng CourseProgressReader của clinical-operations ở một snapshot. Trả mã và tên tối thiểu bệnh nhân, mã và trạng thái liệu trình, completedSessions, totalSessions và excess = completedSessions − totalSessions > 0. Không đưa dự kiến, tổng chưa rõ hoặc mỗi dòng phục vụ vào phép tính. Giữ đợt đã đóng, kể cả lịch sử đã đối chiếu. Tách khỏi 11 KPI.

XLSX thực, MIME application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, filename ClinicFlow-Daily-YYYY-MM-DD.xlsx, timezone Asia/Ho_Chi_Minh. IAM ExportDailyTreatmentExcelUseCase đọc public TreatmentExecutionReader và XlsxWriterPort; không SQL xuyên module. Chốt read snapshot/revision và thời điểm đầu export, giới hạn/cancel theo verification contracts.

Một dòng = procedure_execution_id + một nhân viên thực sự tham gia. Gộp SETUP/RUN/CLOSEOUT của cùng lần phương pháp/cùng nhân viên, khác người thì tách. Cột: reportDate, patientCode, patientName, employeeCode, employeeName, methodCode, methodName, diagnosisCode, diagnosisName, actualStartedAt, actualEndedAt, rolesPerformed, actualDirectMinutes, sessionId, procedureExecutionId, executionStatus, isBackfill. Không phone/năm sinh/ghi chú bệnh án. Đây là operational identifiable export được yêu cầu riêng; KPI export vẫn pseudonymized.

Với buổi tại quầy, đọc bản hiệu lực theo 95A từ các đoạn tham gia có đối chiếu ACTUAL và MONITOR_HANDOFF audit có effectiveAt, không lấy actor bấm hộ hoặc planned assignment. Chọn ngày theo method actualEndedAt hiệu lực địa phương; interrupted actual xuất với nhãn riêng, không giả completed. Nhiều participant không tăng usage/KPI: COUNT DISTINCT procedure_execution_id. Text cells luôn string, không formula/hyperlink tự sinh; header/filter/freeze và metadata timezone/revision/filter/generatedAt. Rỗng vẫn header. Chuyển giường giữ nguyên executionId. Loại đoạn chỉ dọn và khoảng mất giám sát khỏi tập người thực hiện.

Với Excel INT-10, đọc danh sách người và vai trò đã đối chiếu của bước HISTORICAL. Xuất mốc thực tế cấp thủ thuật, ghi rõ phạm vi thời gian trong metadata và nhãn isBackfill. Khi thiếu thời gian làm riêng của từng người, để trống actualDirectMinutes, không suy thành toàn bộ thời lượng, không tính vào năng suất trực tiếp tại quầy. Chỉ một lần hoàn tất đã xác nhận tăng số lần dùng.

**RPT-04.** Tạo exportId phía máy chủ gắn người, phiên, epoch, ngày, phạm vi, revision và mốc sửa của snapshot. Ghi nhận bản đã cấp, không giữ nội dung. SEC-07 lấy tập ngày theo giờ kết thúc cũ và mới của thủ thuật. Nếu có bản đã cấp bị ảnh hưởng, ghi nhắc cả hai ngày trong cùng giao dịch. Khi chuẩn bị cấp bản, so ngày với lịch sử đính chính SEC-07 kể từ revision đầu, kể cả khi đây là lần xuất đầu tiên. Nếu đã đổi thì bỏ bản lỗi thời và báo tạo lại. Kiểm và ghi dấu cấp dưới cùng khóa singleton như đính chính. Không giữ khóa trong lúc xuất hay chờ chọn nơi lưu.

Electron Main chỉ xác nhận qua kênh nội bộ đã kiểm nguồn sau khi ghi trọn tệp từ backend. Kiểm quyền hiện tại, đúng phiên và bằng chứng cấp bản. Dưới khóa singleton so mốc sửa gần nhất **của ngày** rồi nối thêm sự kiện lưu đúng mốc. Bản cũ, tệp lọc, hủy, lỗi, phiên hết hạn hoặc xác nhận lặp không gỡ nhắc mới. Ngày rỗng đủ tiêu đề và Metadata được tính. Vượt giới hạn xuất trả lỗi, giữ nhắc và yêu cầu xử lý giới hạn trước khi xuất đủ. Không coi thay đổi bảng điều phối khác ngày là sửa báo cáo. [ADR-0014](../../openspec/changes/harden-security-rbac-reporting-and-ops/adr/0014-daily-export-reconciliation.md).

### Điều kiện trước khi bắt đầu và phục hồi

MethodGuard dùng L = max_procedure_uses và D = procedure_return_days từ bản chính sách đang hiệu lực. Khóa người bệnh, đếm DISTINCT COMPLETED theo bệnh nhân và thủ thuật trong chu kỳ hiện tại, kiểm thêm lần đang thực hiện để tránh cấp trùng. Đạt hoặc vượt L thì chặn mục tiếp theo tới khi có lần hoàn tất thủ thuật khác sau lần chạm ngưỡng và đủ D × 24 giờ từ mốc đó. Nếu vượt vì nhập bù hoặc giảm L, mốc thay thế phải sau lần thực tế cuối của thủ thuật đang bị giới hạn. Hết thời gian chỉ cho xét lại. Chỉ ghi chu kỳ mới khi thực sự quay lại hợp lệ, không reset vì tên, nhân viên, phiên bản, liệu trình hay đồng hồ. Lưu mốc và phiên bản quyết định để không tính lại các chu kỳ đã đóng bằng ngưỡng mới. Trả methodCount, limit, policyVersion, reason và returnEligibleAt khi xác định được. Khi dữ liệu cũ làm thay đổi căn cứ thì đối chiếu, bảo toàn sự việc và kiểm lại trước lần tiếp.

**80A.** Khi duyệt hoặc sửa, kiểm tổng số lần độc lập của cùng bệnh nhân và thủ thuật trong chu kỳ. Cộng số đã hoàn tất, số đang thực hiện và số dự kiến còn lại, loại trùng theo execution và orderItemId. Không cộng nhiều lần theo công đoạn hoặc nhân viên. Nếu L = 21 và có 20 + 2, trả lỗi kèm số thực tế, số đề nghị, mốc và lý do trước khi xếp. Không tự cắt chỉ định hoặc ghi một phần. Khi sửa giữa buổi, giữ nguyên phần thực tế. Dữ liệu dự kiến không tạo quyền đặt lại chu kỳ.

Diagnosis catalog CRUD và patient diagnosis có clinical confirmer, effective time/reason, supersede giữ history; visit lưu snapshot mã bệnh được xác nhận khi phục vụ. 81A yêu cầu quyết định riêng trước mỗi lượt khi đã có đạt diagnosis_review_after_sessions lượt hoàn tất liên tiếp cùng mã chính. Kiểm lại ở lúc duyệt, gán và bắt đầu. Đổi lượt, thay đổi căn cứ lịch sử hoặc mã liên quan thì xác nhận lại. Với giá trị khởi tạo 42, quyết định ở lượt 43 không thay cho lượt 44. Không tự xoay/đổi mã theo counter, không gợi ý mã thay thế để né bảo hiểm. Thay đổi chỉ khi phù hợp tình trạng thực tế, có chuyên môn xác nhận; nếu vẫn cùng bệnh thì clinical reviewer ghi quyết định tiếp tục/điều chỉnh thật cùng reason/source, tách eligibility bảo hiểm chưa xác minh khỏi quyết định chăm sóc. Mã mới chưa được xác nhận/đổi tên catalog không ngắt chuỗi. Không sinh claim bảo hiểm từ rule này.

### 8.1. Recovery review và epoch

Câu20A/27A: external restore ledger ghi startedAt/restore point trước restore; marker ngoài DB buộc bootstrap bật recovery review dù backup có OPEN/cờfalse. Bootstrap restore xoay recovery_epoch, PAUSED, revoke restored sessions, vô hiệu mã khôi phục tài khoản cũ và chặn check-in/allocate/start mới; auth và restricted reconcile/complete-safe/cleanup/history backfill vẫn theo quyền. Khởi động lại dịch vụ thông thường giữ epoch và không thu hồi hàng loạt phiên. Mở ứng dụng từ Windows vẫn cần đăng nhập. Dừng bất thường áp dụng 66B. Không route normal traffic vào vận hành trước readiness, nhưng recovery endpoints phải dùng được khi health ready503.

Reconcile lấy nguồn thực tế bed/machine/staff và giấy/history có thể thiếu, giữ actual holds đến xác nhận. Người chưa đối chiếu đủ có history_review_required; không được điều trị mới chỉ nhờ clear global gate. Clinical confirmation đúng role, audit evidence/source, không giả completed/READY hoặc reset usage. Release gate là quyết định có quyền khi vận hành an toàn; cần mở thủ công ca sau đó. Đối chiếu với Owner tài khoản, quyền và các thay đổi sau mốc phục hồi. Chỉ cho tài khoản đã xác minh thực hiện đúng thao tác đối chiếu hoặc xử lý an toàn. Không mở quyền cũ chỉ vì bản sao còn ghi nhận.

Business commands kiểm expectedRecoveryEpoch dưới singleton lock, sai ->409 RECOVERY_EPOCH_MISMATCH; lệnh nhận, gán và bắt đầu mới khi chưa đối chiếu ->503 RECOVERY_REVIEW_REQUIRED. Vẫn cho phép đăng nhập hạn chế và các thao tác an toàn đã kiểm quyền ở mục 2; history chưa rõ ->409 PATIENT_HISTORY_REVIEW_REQUIRED. Scope idempotency có epoch và client không tự gán epoch mới để retry ý định cũ. Full board snapshot/SSE trả epoch+revision, giải quyết PITR làm revision lùi. RTO<=30m tính từ external startedAt tới restore+reconcile+safe readiness, gồm đối chiếu con người; không reset đồng hồ khi retry/start App. NFR-07/17 vẫn cần drill.

## 9. Composition root và kiểm chứng

Công cụ vận hành Windows ghi nhật ký ngoài CSDL nghiệp vụ và độc lập với giao diện. Cảnh báo tại máy là chính, email chỉ khi đã bật và có mạng. OperationalStatusReader chỉ trả metadata qua API có quyền. Tách thời gian bản tại máy, số thế hệ đã kiểm, trạng thái Cloudinary, WAL đã bảo vệ, mốc thử lại và lỗi dung lượng. Không đưa dữ liệu bệnh nhân, khóa, thông tin xác thực hoặc đường dẫn nhạy cảm lên giao diện, SSE hoặc email. Tắt máy không thể báo tức thời.

Theo OPS-03/06, khi ứng dụng dự kiến hoạt động, kiểm tra mỗi 30 giây, báo Admin vận hành sau 3 phút lỗi liên tục. Nếu sự cố còn tiếp diễn và chưa ai nhận, nhắc sau 15 phút và báo người dự phòng sau 30 phút, tính từ cảnh báo đầu tiên trong thiết kế. Vẫn ghi nhận trong bảo trì, chỉ tạm ngưng thông báo gián đoạn dự kiến trong thời hạn đã thông báo. Hết hạn mà lỗi còn đủ ngưỡng thì báo ngay. Lỗi sao lưu hoặc mất dữ liệu vẫn được báo riêng. Nhân sự trực trong giờ vận hành. Xem [tiêu chí kiểm chứng](../requirements/verification-contracts.md#52-cảnh-báo-và-diễn-tập-phục-hồi).

container.ts tạo Pool/UoW, module-scoped ports, dispatcher/validator/worker, scoped SSE registry, hasher, XLSX writer và Use Cases. app.ts chỉ HTTP wiring. Không EventEmitter/Worker/Pool trong Application. Unit fakes qua ports; integration PostgreSQL 18 thật gồm 50x contention, stale duty/policy, actual overrun, patient/method guard, idempotency, auth/stream revoke và commit-publish restart. Excel đọc lại file và kiểm grain/PII/text cells. Xem [DB manifest](02-database-lld.md#4-manifest-migration-va-thu-tu-phu-thuoc) và [verification](../requirements/verification-contracts.md); kết quả runtime vẫn Not Run.

## Cập nhật quầy ngày 18/12/2026

Cả ba dùng GET /api/v1/intake?q=… để tìm theo mã, tên hoặc điện thoại. GET /api/v1/patients/:id/recent kiểm patients:read, trạng thái đối chiếu và trả tối đa năm buổi gần nhất theo giờ kết thúc kèm thủ thuật và nhân viên. POST /api/v1/catalog/:kind/apply cho Owner/Admin kiểm phiên bản, danh sách chỉ định bị ảnh hưởng, người duyệt chuyên môn và lý do. Ghi bản mới, thay thế bản trước, nhật ký và chống lặp trong cùng giao dịch. Tách tài khoản thao tác và người duyệt. Sửa qua phiên bản và ngừng dùng giữ tham chiếu cũ.

### OPS-05 · Phiên đối chiếu

Dấu phục hồi ngoài PostgreSQL kích hoạt BeginRecovery trước khi phục vụ truy cập. Kiểm dataset, thời gian và epoch. Không tạo lượt phục hồi mới do khởi động lại. Vô hiệu mã khôi phục cũ, khóa tài khoản trước phiên, thu hồi phiên và tạm dừng vận hành trong cùng giao dịch. Chủ xác minh quyền theo từng người. Các vai trò đã được Chủ đối chiếu có thể hỗ trợ nghiệp vụ với ops:recovery:review. Chỉ Chủ xem và xác nhận nhóm tài khoản. Mỗi lần ghi kiểm phiên bản và căn cứ rồi lưu nhật ký. Từ chối hoàn tất khi còn mục chưa khớp. Sau hoàn tất giữ PAUSED và chờ xác nhận Auto. [Bằng chứng và phần còn mở](../process/evidence/oc06-v2-2026-12-18.md).
