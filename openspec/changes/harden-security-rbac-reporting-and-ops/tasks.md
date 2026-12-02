# Tasks — harden-security-rbac-reporting-and-ops

Revision 01/12/2026: **0/35 tasks implementation hoàn thành**. Owner: chủ dự án/Codex local theo scope; bản sửa chờ review, không tự apply/commit/push/archive.

Mỗi task là lát cắt mục tiêu dưới khoảng2 giờ gồm verification nêu trong dòng; nếu lớn hơn tách trước khi thực hiện, không cộng thành cam kết tiến độ. Dependency/migration/authority xem design và DB manifest. Mỗi Use Case có unit tests qua fake port, DB-specific dùng PG18 thật. Chỉ đánh Done khi có actual evidence; fixture/AC còn ở kế hoạch là Not Run.

## 1. Phase1 domain và auth ports

- [ ] 1.1 User/Session expiry/roles union/clinical role rules + unit tests. SEC-01 SEC-02
- [ ] 1.2 AuditEntry và permission contracts/allowlist + unit tests immutable intent. SEC-03
- [ ] 1.3 Khai báo IdentityScope/PasswordHasher/SessionAuthenticator/AuditWriter/Idempotency ports. SEC-01 SEC-02 SEC-03

## 2. Phase1 application

- [ ] 2.1 Login/Logout/ValidateSession use cases + unit tests fake clock/hash/session revoke. SEC-01
- [ ] 2.2 ManageUser/roles/employee-link use cases + tests revoke và chuyên môn không suy Admin. SEC-01 SEC-02
- [ ] 2.3 Unauthorized-attempt audit after rollback/dedup requestId + unit tests no partial write. SEC-02 SEC-03

## 3. Phase1 infrastructure và HTTP

- [ ] 3.1 Viết020 identity5 tables sau010, approval FKs và runtime role grants audit INSERT/SELECT only. SEC-01 SEC-03
- [ ] 3.2 Implement Argon2/PgIdentityScope/session/idempotency + PG18 expiry/revoke/rollback tests. SEC-01 SEC-03
- [ ] 3.3 Auth/Origin/CSRF/permission middleware + API matrix positive/negative tests. SEC-01 SEC-02
- [ ] 3.4 Login rate limiter/settings và tests bounded failure responses không secrets. SEC-01
- [ ] 3.5 Wire auth/users routes và container explicit, no clinical repository imports. SEC-01 SEC-02
- [ ] 3.6 ConnectionRegistry revoke hooks/<=1s DB sweep phối hợp OC-05 + open-stream tests. SEC-04
- [ ] 3.7 Login/Users/roles UI + RTL expiry/kiêm nhiệm/revoke feedback. SEC-01 SEC-02

## 4. Reporting domain và application

- [ ] 4.1 KpiCalculator BKPI-01..05 + unit fixtures timing/denominators/N/A. RPT-01
- [ ] 4.2 KpiCalculator BKPI-06..11 + unit fixtures pending wait/conflicts/mix/marginal assumptions. RPT-01
- [ ] 4.3 Khai báo public execution/resource/timeline readers và XlsxWriterPort, row grain DTOs. RPT-01 RPT-02
- [ ] 4.4 GetOperationalKpis use case + tests actual/backfill/simulation/snapshot source isolation. RPT-01
- [ ] 4.5 ExportDailyTreatmentExcel use case + tests role/filter/actual participant/dedup/read snapshot. RPT-02

## 5. Reporting infrastructure và presentation

- [ ] 5.1 Public metrics/execution/resource adapters dùng cùng read-only snapshot, no SQL cross-owner. RPT-01 RPT-02
- [ ] 5.2 XLSX writer adapter actual workbook/text cells/filter/freeze/metadata, verify by read-back. RPT-02 SEC-03
- [ ] 5.3 Excel integration XLSX-D01/empty/Unicode/local-midnight/multi-staff/backfill/count distinct. RPT-02
- [ ] 5.4 Excel limits/cancel/revoke-before-send/no-store/audit/hash và API permission/PII tests. RPT-02 SEC-03 SEC-04
- [ ] 5.5 Reports/audit routers và DTO allowlist, pseudonymized KPI export riêng. RPT-01 SEC-03
- [ ] 5.6 Reports/KPI/Excel preview+download UI và RTL filter/error/cancel/empty. RPT-01 RPT-02
- [ ] 5.7 Audit UI/review source, không patient-code rotation control. SEC-03

## 6. Ops và backfill

- [ ] 6.1 Clinical RecordRetroactiveSession use case/ports + unit tests truthful history/no current hold/guard recompute. OPS-01
- [ ] 6.2 Clinical backfill/print endpoints + integration tests reason/permission/history labels. OPS-01 SEC-03
- [ ] 6.3 Backfill form/print A4 UI + RTL inputs/labels và no current-duty mutation. OPS-01
- [ ] 6.4 Compose profiles dev/prod/restore-drill và Caddy HTTPS/SSE no buffering; local config validation. OPS-01
- [ ] 6.5 Logical dump+encryption+isolated restore scripts, key placeholders ngoài Git. OPS-01
- [ ] 6.6 Physical base backup + continuous off-host encrypted WAL/archive_timeout/lag monitoring design implementation. OPS-02
- [ ] 6.7 PITR restore-to-T isolated drill, manifest26/data/audit/constraint/app-smoke verification và actual RPO/RTO. OPS-02
- [ ] 6.8 Failure drills missing WAL/key/failed archive, truthful Failed/Not Run output. OPS-02

## 7. Verification

- [ ] 7.1 Run NFR-03/05/06/07/10 profiles theo verification contract, ghi counts/memory/time/revision. SEC-04 RPT-01 RPT-02 OPS-02
- [ ] 7.2 Self-review security/PII/Excel/history/recovery, update records; auth slice done không đóng whole OC-06. SEC-01 SEC-02 SEC-03 SEC-04 RPT-01 RPT-02 OPS-01 OPS-02
