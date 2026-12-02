# Project guidance

- This project is **ClinicFlow** (Acupuncture Resource Scheduling System).
  - Locked MVP scope baseline: `Docs/requirements/mvp-scope-baseline-v1.md` (`DEC-PRODUCT-022..040`, `DEC-TECH-001..003`).
  - Verification contracts: `Docs/requirements/verification-contracts.md` (11 business KPIs, NFR profiles and review acceptance; execution remains Not Run).
  - System HLD & DB/Backend/Frontend LLDs: `Docs/architecture/01-system-hld.md` .. `04-frontend-lld.md`.
  - Historical discovery, v0.1–v0.3 drafts, prototypes, and audit reports are archived under `Docs/_archive/` (do not treat archived drafts as active instructions).
- The technology and architecture baseline is in `openspec/config.yaml`. Follow it when proposing changes or implementing the 6 active MVP OpenSpec changes (`OC-01..OC-06` in `openspec/changes/`).
- Use `Docs/process/handbook.md` as the operating guide, `templates.md` for record fields, and `records.md` for actual decisions and evidence. Do not generate `*-glossary-reference.md` companion files.
  The user asked to continue to subsequent steps after authorized work is completed. Reuse settled decisions; ask only for essential missing input or authorization outside the current scope. Git/push/deployment rights do not expand automatically.
- The solo process setup was completed and archived at `openspec/changes/archive/2026-11-28-establish-solo-development-process/` (synced to `openspec/specs/`).
- Stack (`DEC-TECH-001..003`):
  - Backend: **Node.js 24 LTS + Express + strict TypeScript + Zod + PostgreSQL 18** (`pg`, `PgUnitOfWork`, `btree_gist` `EXCLUDE USING gist` on `resource_reservations` — NestJS was superseded by idiomatic Express per `DEC-TECH-003`).
  - Frontend: **Standard ReactJS 19 + Vite 8 + strict TypeScript** (100% full controls on centralized Admin/Leader screen + toggleable `/my-tasks` Practitioner Mobile View per `DEC-PRODUCT-035`).
  - Deployment target: Docker Compose (`Caddy HTTPS + ClinicFlow Node.js/Static SPA + PostgreSQL 18`) on Vietnam Cloud VPS (portable to clinic LAN).
- Clean Architecture + DDD Modular Monolith (aligned with `E:\travel-agent`):
  - 3 internal bounded-context modules: `resources-catalog`, `clinical-operations`, `identity-audit-reporting` (26 physical tables: 12 + 9 + 5). Do not split into microservices.
  - Employee Đi làm/Nghỉ switch maps to `ON_DUTY`/`OFF_DUTY`, with `ON_BREAK` and pending handoff; only active, on-duty staff without a pending leave request receive new work. Attendance changes are manual and independent of login and reference shifts.
  - Dispatch filters staff by qualifications and availability for every assigned direct/monitor window including buffers BEFORE ranking previous-staff continuity. Never wait for a busy previous employee when a qualified available alternative exists.
  - Module-scoped ports share an opaque `TransactionContext`; never expose a global repository collection. Serialize monitor-capacity checks on employee rows; distinguish finite PLANNED reservations from ACTUAL occupancy held until confirmation.
  - 5 layers inside `src/backend/`: `domain` (pure TS) -> `application` (1 class per Use Case + DTOs + Mappers) -> `infrastructure` (`PgUnitOfWork`, SQL repositories, migrations) -> `presentation` (Express Routers, Handlers, Zod HTTP Schemas, Auth/RBAC Middlewares, Error Middleware, SSE) -> `bootstrap` (explicit constructor wiring in `container.ts` + `app.ts`). Do not put Express/HTTP/Zod or DB imports in `domain/` or `application/`.
- Verify OpenSpec and process edits with `openspec validate --all --strict --json --no-interactive`, `openspec schema validate intent-driven --json`, `openspec doctor --json`, and `node scripts/check-process.mjs`.
- Keep work local. Do not create commits or push unless explicitly requested.

- Planning checkpoint authorization (2026-12-02): the user authorized steps 1–2 only, including one local documentation commit on main containing DOC-CHECKPOINT-20261202. This does not authorize subsequent commits, push, application implementation or runtime testing. Steps 3–4 await the user's architecture review; new architecture ADRs remain Proposed.
- Before steps 3–4, use the architecture documents and corroborating code in E:/travel-agent as the reference, especially docs/project-structure.md and docs/clean-architecture-fastapi-ai-prompt-v2.md. Adapt the five layers, ports, Use Cases, DTO/mappers and transaction lifetimes to ClinicFlow's Express/strict TypeScript + React/Vite + PostgreSQL18 stack; use the reference mapping in Docs/architecture/03-backend-lld.md. Do not import its legacy/demo MySQL, mock auth or AI/Redis stack into the ClinicFlow baseline.

- Additional scope (2026-12-01): daily .xlsx execution export; procedure CRUD and patient/method usage cap 21 with >=7 days after a completed alternative before returning; diagnosis catalog/history with truthful clinical confirmation. Diagnosis 42-session threshold triggers review; never automatically rotate codes to evade insurance checks. Preserve history, separate actor from performer, count distinct procedure executions.
