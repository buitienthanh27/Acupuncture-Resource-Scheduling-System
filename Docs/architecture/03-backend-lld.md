# 03. Backend LLD — Express, giao dịch và điều phối

| Thuộc tính | Chi tiết |
| --- | --- |
| Mã / phiên bản | ARCH-LLD-BE-001 / v1.2, 01/12/2026, chờ review |
| Stack đã chốt | Node.js 24 LTS, Express 5, strict TypeScript, Zod, pg, PostgreSQL 18 |
| Căn cứ | [Baseline](../requirements/mvp-scope-baseline-v1.md), [verification](../requirements/verification-contracts.md), DEC-PRODUCT-007/022..040, DEC-TECH-001..003 |
| Trạng thái | Thiết kế trước implementation; application tests và migration vẫn Not Run |

## 1. Cấu trúc và dependency

```text
src/backend/
  main.ts
  config/settings.ts
  common/{logging.ts,uuidv7.ts}
  bootstrap/{container.ts,app.ts,startup.ts}
  shared/domain/{exceptions/,value-objects/time-range.ts,transaction-context.ts,unit-of-work.ts}
  shared/infrastructure/{pg-pool.ts,pg-unit-of-work.ts,migrations/}
  shared/presentation/{validate.ts,middlewares/}
  modules/{resources-catalog,clinical-operations,identity-audit-reporting}/
    domain/{entities/,services/,repositories/}
    application/{dto/,mappers/,ports/,use-cases/}
    contracts/                   # public pure-TS contracts, DTOs only
    infrastructure/{models/,repositories/}
    presentation/{schemas/,routers/,handlers/}
```

Dependency: `presentation -> application -> domain <- infrastructure`; bootstrap lắp ráp. Application dùng domain của chính module, shared/domain và public contracts của module khác. Contracts không import domain nội bộ/framework. ESLint kiểm shared/modules, aliases, relative imports và re-exports, có fixture vi phạm để chứng minh. Entity, DTO, HTTP Zod schema, SQL row là các kiểu riêng. E:/travel-agent là mẫu Use Case/mapper/port/composition root; auth mock và CRUD tests của mẫu không là bằng chứng runtime ClinicFlow.

### 1.1. Nen tham chieu travel-agent cho buoc 3–4

Theo chỉ dẫn ngày 02/12/2026, bước triển khai và kiểm chứng sau checkpoint phải dựa trên kiến trúc trong E:/travel-agent rồi thích nghi với stack ClinicFlow. Bước 3–4 hiện chờ review của chủ dự án; bảng này ghi nguồn và cách đối chiếu, không tự phê duyệt thiết kế hoặc tạo source app.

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

Trước apply, chủ dự án review mapping cùng HLD/LLD, lifecycle transaction, public ports/ownership, HTTP/SSE/RBAC, migration order và test plan. Tất cả 180 task ứng dụng còn chưa thực hiện; một commit tài liệu không tự mở G3/G4.

## 2. Transaction và ownership

### 2.1. Module-scoped UnitOfWork

```typescript
// shared/domain: không biết repository cụ thể hoặc PoolClient.
declare const transactionBrand: unique symbol;
export interface TransactionContext { readonly [transactionBrand]: true; }
export interface UnitOfWork {
  run<T>(work: (tx: TransactionContext) => Promise<T>): Promise<T>;
}
// Port của từng application, scope chỉ chứa repositories của chính module.
export interface ClinicalRepositoryScope {
  forTransaction(tx: TransactionContext): ClinicalRepositories;
}
// Public contract do resources-catalog sở hữu.
export interface ResourceCommitPort {
  lockAndRead(tx: TransactionContext, keys: ResourceKeys): Promise<ResourceSnapshot>;
  applyBedState(tx: TransactionContext, change: BedStateChange): Promise<void>;
}
```

Không có global TransactionalRepositories. ClinicalRepositories chỉ chứa patient/diagnosis/course/visit/exam/order/session/step/reservation. Catalog và IAM có scope riêng. PgUnitOfWork cấp một PoolClient mỗi run, BEGIN/COMMIT, ROLLBACK và release trong finally; opaque context được Infrastructure ánh xạ tới client, không lưu mutable current client trên singleton. Mọi read-for-commit, AuditWriterPort, IdempotencyStorePort và ResourceCommitPort nhận cùng tx. Reader(pool) chỉ phục vụ evaluate/read-only; không thay locked snapshot.

RecordRetroactiveSessionUseCase thuộc clinical-operations. IAM báo cáo qua OperationalMetricsReader/TreatmentExecutionReader; không ghi bảng clinical hoặc đọc internal repository. Resource module sở hữu EmployeeDutyPort, DiagnosisCatalogPort, BedOperationalStatusPort và policy; clinical coordinator gọi các port, không lồng hai Use Case có tx khác nhau.

### 2.2. Protocol khóa và freshness

READ COMMITTED với protocol chung cho mọi writer. Thứ tự khóa: patient IDs -> course IDs -> visit IDs -> session IDs -> employee IDs -> bed/exam-desk IDs -> machine IDs -> singleton clinic_operational_state, mỗi nhóm tăng dần UUID. Steps/monitor thuộc session lock. Qualification/duty writer khóa employee; machine swap khóa đủ bed/machine cũ và mới. Nếu tập affected IDs mở rộng, rollback rồi thu thập/khóa lại; không đi ngược thứ tự.

1. Kiểm auth/command identity, đọc IDs và expected versions.
2. Khóa aggregates/resources qua port; đọc lại employment, duty/pending, qualification, order/policy/version, diagnosis/method guard và actual occupancy trong tx.
3. Khóa employee cả khi chỉ gán monitor. Sweep-line max concurrency, end trước start ở cùng mốc; mỗi MACHINE_RUN đếm một lần, đang chạy dùng actual open range, chưa chạy dùng planned range. Kiểm khi commit/start/handoff. Hai request khác giường cùng nhân viên phải tuần tự hóa read-count-write này.
4. Validator độc lập kiểm phương án; ghi phiên/steps/reservations, catalog state qua port, audit và idempotency cùng tx.
5. Khóa singleton cuối bằng `UPDATE clinic_operational_state SET board_revision=board_revision+1 WHERE config_version=$expected RETURNING board_revision`. Config writer tăng config_version; board-only writer không tăng nó. Không match -> rollback STALE_REVISION. Không giữ FOR SHARE rồi nâng cấp khóa.
6. COMMIT trước publish invalidation. Publish lỗi không rollback DB đã commit; heartbeat revision/snapshot phục hồi.

23P01 -> RESOURCE_CONFLICT 409; version mismatch -> STALE_REVISION 409. 40P01/40001 retry toàn tx tối đa 2 lần với cùng command identity, hết retry -> RETRY_REQUIRED 409; không retry từng INSERT. Idempotency key cùng actor/endpoint/hash trả kết quả gốc sau kiểm tra quyền hiện hành; payload khác -> IDEMPOTENCY_KEY_REUSED 409. Unique-key race phải rollback rồi đọc kết quả commit, không 500/ghi lần hai. Auto dùng visit/version + unique session-per-visit, actor SYSTEM không cần cookie/HTTP key.

### 2.3. Planned reservation và actual occupancy

GiST trên resource_reservations có reservation_phase PLANNED/ACTUAL. PLANNED là khoảng hữu hạn để lập kế hoạch; ACTUAL bảo vệ tài nguyên vật lý, thường `[acquiredAt,infinity)` cho đến xác nhận. Exclusion áp trong từng phase; chỉ actual hold mới cấp quyền thực thi. Một kế hoạch không thể vượt qua actual hold của người khác khi start.

- Commit online chỉ nhận bed ACTIVE/READY không có actual hold; tạo ACTUAL BED ngay lúc RESERVED và giữ xuyên IN_PROGRESS/INTERRUPTED/CLEANING. Có thể gợi ý ETA giường CLEANING nhưng chưa commit trước xác nhận READY.
- Start lấy actual holds cho direct staff/desk/machine tương ứng. Máy giữ từ SETUP đến CLOSEOUT; staff chỉ giữ direct task, không giữ tay trong MACHINE_RUN. Clock hết không nhả hold.
- Complete direct task chốt range gồm staff transition, vẫn ACTIVE đến hết đệm; sweep chỉ RELEASED sau hạn. Portable move giữ máy từ moveStart, setup không sớm hơn moveStart+moveMinutes khi đổi bed; dùng lại tại chỗ không cộng move.
- Overrun không kéo actual range đè future reservation vì actual đã mở. Invalidate/replan các planned steps chưa bắt đầu dưới khóa tập affected sessions/resources; giữ nguyên mọi actual và IN_PROGRESS. Trả snapshot/reason mới thay gợi ý cũ.
- Swap/handoff chốt segment thực tế cũ, mở segment mới và audit; không ghi đè để mất participant/machine history. Cancel trước khi người bệnh lên giường có thể READY; interrupt sau khi đã lên giường luôn CLEANING.

## 3. Đi làm / Nghỉ và ưu tiên nhân viên

### 3.1. Trạng thái nhân viên

Đi làm=ON_DUTY, Tạm nghỉ=ON_BREAK, Nghỉ=OFF_DUTY. Nhận việc mới khi employment ACTIVE, duty ON_DUTY, pending_duty_status NULL, đủ kỹ năng, trống lịch và còn tải monitor. Seed OFF_DUTY; trạng thái do Admin/Owner/Leader xác nhận, độc lập login/Mobile, không tự đổi theo ca hoặc restart.

PATCH /resources/employees/:id/duty nhận targetStatus, expectedVersion, reason và handoffs tùy chọn. Yêu cầu nghỉ chặn nhận mới ngay. Nếu còn direct/monitor, lưu pending target và trả 202 HANDOFF_REQUIRED; UI hiện Đang bàn giao, chưa báo đã nghỉ. Hoàn tất hoặc bàn giao hết trách nhiệm hợp lệ trong cùng tx mới ghi OFF_DUTY/ON_BREAK, xóa pending. Không tự complete/nhả bed/machine. Kế hoạch chưa bắt đầu của nhân viên được re-evaluate. Bật ON_DUTY hủy pending và kích hoạt queue; thay đổi một người không PAUSED intake hoặc dừng người khác.

RequestEmployeeDutyChange thuộc resources-catalog, đọc OpenStaffResponsibilitiesReader qua public port dưới employee lock; mọi writer trách nhiệm cũng khóa employee. Handoff/finalize coordinator thuộc clinical-operations dùng EmployeeDutyPort, khóa session/employee đúng thứ tự, không gọi vòng hai Use Case. Audit DUTY_CHANGE_REQUESTED/DUTY_STATUS_CHANGED có effectiveAt từ DB, duty/pending trước/sau, actor/reason. Attendance history phục vụ KPI lấy từ audit timeline, không suy ngược từ duty hiện tại.

### 3.2. Trống lịch trước, người cũ sau — DEC-PRODUCT-037

1. Tìm mốc bắt đầu sớm nhất khả thi của placement; lọc active/on-duty/không pending, qualification và availability cho toàn bộ direct windows dự kiến giao, gồm CLOSEOUT, exam, đệm; kiểm tải monitor.
2. Loại người bận trước khi continuity. Có thể handoff từng bước cho người trống; không cho continuity kéo mốc bắt đầu muộn hơn khi có người đủ điều kiện nhận ngay.
3. Trong nhóm hợp lệ cùng mốc sớm nhất: ưu tiên hasServedPatientBefore (đã tham gia actual execution hoàn tất của patient qua các course); trong nhóm đó ưu tiên primary của phiên COMPLETED gần nhất theo DEC-PRODUCT-002, rồi cohesion, tải direct và employeeId tăng dần. Người đã phục vụ ở buổi xa hơn vẫn đứng trước người chưa từng phục vụ nếu primary gần nhất đang bận. Không history vẫn hợp lệ.
4. Không ai trống -> giữ queue với reason/ETA; Leader chọn chờ thủ công bằng lệnh riêng có reason, vẫn qua hard constraints.

A là người cũ nhưng bận tới 09:20, B đủ kỹ năng rảnh 09:00 -> gợi ý B. A/B cùng rảnh -> ưu tiên A. A rảnh đặt kim nhưng bận CLOSEOUT và không có người rút thay -> loại phương án A trước continuity. Người rảnh chỉ biết Xoa bóp không được gán Điện châm.

## 4. Điều phối, hàm mục tiêu và ngân sách

Domain nhận snapshot bất biến, evaluatedAt/inputHash/policy versions truyền vào, actual/planned reservations, monitor/duty/pending/qualifications, queue/order và previous primary theo patient; không I/O/clock ngầm.

Horizon online H=[evaluatedAt,evaluatedAt+online_horizon_minutes), seed 120 phút; reference shifts không là cutoff. FIXED giữ order; FLEXIBLE duyệt thứ tự ổn định theo order-item ID. Ba thủ thuật seed có 6 hoán vị, k lớn hơn dùng bounded enumeration, không hardcode k<=3. Scenario B cần policy và y lệnh được Medical Lead phê duyệt. Availability-before-continuity là bước lọc trước score.

Score cùng cohort C, min tốt hơn: `(-completedWithinH,waitingCost,-priorServiceMatches,-previousPrimaryMatches,-cohesion,maxDirectMinutes,canonicalAssignmentKey)`. completedWithinH đếm treatmentEnd<=H.end, tách cleanup. waitingCost cộng max(0,start-or-H.end-queuedForBedAt) cho mọi khách C; người chưa bắt đầu vẫn tính tới H.end, không bỏ khỏi mẫu. priorServiceMatches/previousPrimaryMatches đều đếm patient với actual history đã hoàn tất, không đếm step/participant rows; direct load clip vào H. Simulation báo riêng within-H và drain-end, không đổi horizon để tăng throughput.

max_candidate_evaluations seed 10000 cho deterministic budget; cùng manifest/seed/solverVersion/candidate budget phải replay cùng lịch. search_budget_ms seed 250 là watchdog ngoài domain. Worker-thread adapter chạy bounded batches và simulation CPU, có cancellation; không chạy một vòng CPU dài trên HTTP/SSE event loop. Wall timeout -> BEST_FOUND_TIME_LIMIT + exploredCount, đánh dấu không phải deterministic completion; replay lịch với exploredCount. Không có nghiệm qua validator -> NO_FEASIBLE_PLAN_WITHIN_BUDGET; không commit. Heuristic chỉ best-found, không tuyên bố tối ưu toàn cục.

Validator độc lập kiểm đủ order-item/phases/buffers, Scenario A/B, same-bed, duty/qualification, actual holds, monitor capacity và method eligibility. Revalidate locked snapshot ở commit/start.

## 5. Ma tran quyen hanh dong

Nguồn chuẩn cho HTTP, Use Case và React. Vai trò kiêm nhiệm lấy hợp permissions; quyền chuyên môn không suy từ OWNER/ADMIN. Mọi chức năng có trên giao diện trung tâm theo quyền, không bắt dùng Mobile.

| Permission | Roles | Scope/guard |
| --- | --- | --- |
| board:read, events:board | OWNER, ADMIN, TEAM_LEAD, FRONT_DESK, EXAMINER, MEDICAL_LEAD | DTO vận hành tối thiểu |
| patients:read, resources:read, catalog:read | OWNER, ADMIN, TEAM_LEAD, FRONT_DESK, EXAMINER, MEDICAL_LEAD | Patient/roster/active catalog DTO tối thiểu cho nghiệp vụ; không mở draft hoặc toàn bộ HR/clinical notes |
| intake:write, intake:gate, visits:cancel | OWNER, ADMIN, TEAM_LEAD, FRONT_DESK | Cancel chỉ khi chờ |
| exam:start, exam:complete, diagnosis:confirm | EXAMINER, MEDICAL_LEAD | Người thực hiện can_examine, lịch trống; Leader/Admin kiêm role để xác nhận |
| dispatch:evaluate, dispatch:commit, dispatch:mode | OWNER, ADMIN, TEAM_LEAD | Manual reason, không bỏ hard constraints |
| execution:any, cleanup:confirm | OWNER, ADMIN, TEAM_LEAD | Mọi trạm, đúng state/version |
| tasks:self:read, events:self, execution:self | PRACTITIONER | Mobile bật, chính chủ assigned step/monitor; không cleanup/finish whole session |
| resources:manage, users:manage, mobile:toggle | OWNER, ADMIN | Không tự approve clinical |
| employees:duty | OWNER, ADMIN, TEAM_LEAD | Đi làm/Nghỉ và pending handoff |
| clinical:draft | OWNER, ADMIN, MEDICAL_LEAD | Draft chưa dùng scheduling |
| clinical:approve, qualifications:approve, scenario-b:approve | MEDICAL_LEAD | Approve thủ thuật/mã bệnh/policy; per-case Scenario B |
| reports:read, simulations:run, reports:daily-execution:export | OWNER, ADMIN, TEAM_LEAD | Export ngày định danh tối thiểu, scope riêng |
| backfill:write, print:operational | OWNER, ADMIN, TEAM_LEAD, FRONT_DESK | Reason, history; không tạo current hold |
| audit:read, tasks:preview | OWNER, ADMIN | Preview read-only qua endpoint riêng, không giả actor |

## 6. Hop dong HTTP

Prefix /api/v1. Ghi cần Idempotency-Key và expectedVersion/configVersion trừ login/logout/heartbeat. JSON lỗi `{ error: { code, message, details }, requestId }`; 401 auth, 403 quyền/scope, 404 missing, 422 invalid, 409 conflict/stale/cleanup/handoff/method blocked, 503 readiness/capacity. Không SQL/cookie/stack.

| Method/path | Permission và nội dung |
| --- | --- |
| GET /health/live; GET /health/ready | Public; live không DB, ready SELECT 1 timeout 3s, 200/503 |
| POST /auth/login, /logout, /heartbeat; GET /auth/me | Cookie auth; heartbeat không tăng absolute TTL |
| GET/POST/PATCH /users[/:id] | users:manage; invalidate stream khi đổi quyền/link |
| GET /patients[/:id] | patients:read; search/profile DTO tối thiểu |
| POST/PATCH /patients[/:id]; POST /patients/import-csv | intake:write; patient edits/CSV dryRun |
| POST /intake/check-in; PATCH /intake/gate; POST /visits/:id/cancel-waiting | Intake/visits; course pending chưa cần totalSessions |
| POST /initial-exams/:id/start, /complete | exam:start/complete; desk/direct actual hold, chốt gói/số buổi |
| GET /station-board; GET /events/station-board | board/events; snapshot và invalidation |
| GET /my-tasks; GET /events/my-tasks | self permissions, actor.employeeId |
| GET /employees/:id/tasks-preview | tasks:preview, preview=true, read-only/audit |
| PATCH /dispatch/mode; POST /dispatch/evaluate, /commit | dispatch permissions, commit READY only |
| POST /sessions/:id/steps/:stepId/start, /complete | execution:any/self; session version, actual hold/eligibility |
| POST /sessions/:id/finish-treatment, /confirm-cleanup | execution:any/cleanup; required steps, count/bảo lưu guard |
| POST /sessions/:id/swap-machine, /interrupt, /amend-order | execution:any; clinical amendment cần exam/clinical authority |
| GET /resources/{beds,machines,employees}[/:id] | resources:read; minimal resource/roster DTO, đủ cho duty UI |
| POST/PATCH /resources/{beds,machines,employees}[/:id] | resources:manage; drain/history |
| PATCH /resources/employees/:id/duty | employees:duty; 200 applied/202 pending |
| GET /catalog/{procedures,packages,policies,diagnosis-codes}[/:id] | catalog:read chỉ ACTIVE; đọc draft cần clinical:draft |
| POST/PATCH /catalog/{procedures,packages,policies,diagnosis-codes}[/:id] | clinical:draft; soft-retire không xóa history |
| POST /catalog/:kind/:id/approve | clinical:approve, optimistic version/audit |
| GET /patients/:id/diagnoses; GET /patients/:id/method-eligibility | patients:read; diagnosis history DTO và per-method count/blockedUntil/reason |
| POST /patients/:id/diagnoses; POST /patient-diagnoses/:id/supersede | diagnosis:confirm; source/reason/clinical confirmation/history |
| GET /reports/kpis; POST /simulations/run | reports:read, simulations:run |
| GET /reports/daily-executions.xlsx?date=YYYY-MM-DD | reports:daily-execution:export, mục 8 |
| POST /ops/retroactive-sessions; GET /ops/print-sheet | Clinical backfill/print, reason |
| GET /audit-logs | audit:read, pagination và PII allowlist |

Same-origin production; cookie-auth mutations có Origin/CSRF protection. Dev CORS allowlist, bật credentials khi auth slice hiện diện; trust proxy đúng số proxy. Frontend không là nguồn quyền.

Eligibility GET trả 200 với eligible/count/limit/reasonCode/returnEligibleAt và serverTime. Lệnh chọn/chốt/start vi phạm trả 409 METHOD_USE_LIMIT_REACHED (chưa có alternate), METHOD_RETURN_COOLDOWN (chưa đủ 7 ngày) hoặc DIAGNOSIS_REVIEW_REQUIRED; không thay order/history. Manual dispatch override không bypass các guard này. Từ chối/quota conflict audit trong tx IAM riêng sau business rollback, dedup command/request identity, không coi đó là partial clinical write.

## 7. SSE, session và thu hồi quyền

256-bit random session token, DB SHA-256; cf_session HttpOnly/Secure/SameSite=Lax/Path=/api; absolute 10h, idle 30m. Foreground client POST heartbeat mỗi 5m là request authenticated, khác server SSE heartbeat. Kiểm user active/current roles/revoked_at mỗi request, không tăng expires_at.

ConnectionRegistry giữ session/user/employee/channel/auth revision. Trước mỗi send kiểm auth hiện hành/expiry/mobile/scope; thay đổi auth qua ứng dụng đóng stream bị ảnh hưởng ngay sau COMMIT trước khi trả success. Sweep <=1s phát hiện revoke/expiry ngoài process. Handoff invalidate nhân viên cũ/mới. Self không nhận employeeId tùy ý. Payload invalidation tối thiểu `{ type, boardRevision: string, serverTime }`, không chứa patient name/full board. BIGINT là decimal string, không JS Number.

Subscribe trước -> ready/currentRevision -> buffer invalidations -> fetch snapshot revision R -> áp snapshot, bỏ events<=R, refetch khi revision mới. Server heartbeat mỗi 5s đọc revision durable từ DB sau auth; phục hồi commit chưa emit. Restart/reconnect luôn snapshot mới, không giả replay EventEmitter; Last-Event-ID là hint, không có replay thì resync_required. Coalesce refetch, không áp snapshot cũ hơn state. Self refetch own snapshot, không coi gap global revision là mất own event. Mất 2 heartbeat -> stale, chặn lệnh cần snapshot mới. Proxy không buffering, bounded queue/slow consumer disconnect. Không cần Redis/broker để phục hồi bằng durable revision.

## 8. Excel ngày, mã bệnh và giới hạn thủ thuật

XLSX thực, MIME application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, filename ClinicFlow-Daily-YYYY-MM-DD.xlsx, timezone Asia/Ho_Chi_Minh. IAM ExportDailyTreatmentExcelUseCase đọc public TreatmentExecutionReader và XlsxWriterPort; không SQL xuyên module. Chốt read snapshot/revision và thời điểm đầu export, giới hạn/cancel theo verification contracts.

Một dòng = procedure_execution_id + một nhân viên thực sự tham gia. Gộp SETUP/RUN/CLOSEOUT của cùng lần phương pháp/cùng nhân viên, khác người thì tách. Cột: reportDate, patientCode, patientName, employeeCode, employeeName, methodCode, methodName, diagnosisCode, diagnosisName, actualStartedAt, actualEndedAt, rolesPerformed, sessionId, procedureExecutionId, executionStatus, isBackfill. Không phone/năm sinh/ghi chú bệnh án. Đây là operational identifiable export được yêu cầu riêng; KPI export vẫn pseudonymized.

Nguồn nhân viên là ACTUAL direct segments và MONITOR_HANDOFF audit có effectiveAt, không lấy actor bấm hộ hoặc planned assignment. Chọn ngày theo method actualEndedAt địa phương; interrupted actual xuất với nhãn riêng, không giả completed. Nhiều participant không tăng usage/KPI: COUNT DISTINCT procedure_execution_id. Text cells luôn string, không formula/hyperlink tự sinh; header/filter/freeze và metadata timezone/revision/filter/generatedAt. Rỗng vẫn header.

MethodGuard: tối đa 21 COMPLETED executions mỗi patient/method kể từ lần reset hợp lệ, không reset do đổi employee/course/version/tên. Đạt 21 -> chặn lần 22; tìm lần hoàn tất phương pháp KHÁC đầu tiên sau lần thứ 21, đặt returnEligibleAt = alternateCompletedAt + 7*24h. Trong khoảng này phương pháp cũ không được bắt đầu; không có alternate thực hiện thì chưa có mốc mở lại. Tại hoặc sau mốc đó được chọn lại, lần thực hiện mới bắt đầu bộ đếm mới. Chỉ thời gian trôi, đổi chỉ định chưa thực hiện, SKIPPED/cancelled không reset; interrupted method chưa hoàn tất không tăng count. Khóa patient row và kiểm cả active method executions để không vượt 21 dưới race. Evaluate/order UI báo methodCount/limit/reason/returnEligibleAt; commit/start kiểm lại actual history, không dựa client. Backfill ghi sự thật có audit và đánh dấu violation/review, không giả xóa lịch sử để làm count hợp lệ. Đây là rule dự án cần review chuyên môn, chưa xác minh là quy định bảo hiểm.

Diagnosis catalog CRUD và patient diagnosis có clinical confirmer, effective time/reason, supersede giữ history; visit lưu snapshot mã bệnh được xác nhận khi phục vụ. Sau 42 phiên hoàn tất liên tiếp cùng primary diagnosis, yêu cầu clinical review trước phiên kế tiếp. Không tự xoay/đổi mã theo counter, không gợi ý mã thay thế để né bảo hiểm. Thay đổi chỉ khi phù hợp tình trạng thực tế, có chuyên môn xác nhận; nếu vẫn cùng bệnh thì clinical reviewer ghi quyết định tiếp tục/điều chỉnh thật cùng reason/source, tách eligibility bảo hiểm chưa xác minh khỏi quyết định chăm sóc. Mã mới chưa được xác nhận/đổi tên catalog không ngắt chuỗi. Không sinh claim bảo hiểm từ rule này.

## 9. Composition root và kiểm chứng

container.ts tạo Pool/UoW, module-scoped ports, dispatcher/validator/worker, scoped SSE registry, hasher, XLSX writer và Use Cases. app.ts chỉ HTTP wiring. Không EventEmitter/Worker/Pool trong Application. Unit fakes qua ports; integration PostgreSQL 18 thật gồm 50x contention, stale duty/policy, actual overrun, patient/method guard, idempotency, auth/stream revoke và commit-publish restart. Excel đọc lại file và kiểm grain/PII/text cells. Xem [DB manifest](02-database-lld.md#4-manifest-migration-va-thu-tu-phu-thuoc) và [verification](../requirements/verification-contracts.md); kết quả runtime vẫn Not Run.
