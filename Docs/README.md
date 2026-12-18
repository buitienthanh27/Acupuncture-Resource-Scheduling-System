# Tài Liệu Hiện Hành Của ClinicFlow

[Kiểm thử ba vai trò và hướng dẫn dùng thử ngày 18/12/2026](process/evidence/desk-three-roles-2026-12-18.md) · [Báo cáo tương tác](process/evidence/ClinicFlow-Review-OC01-OC04.html)

**Trước khi code** · [Kết quả review và việc cần xử lý](architecture/06-precode-review.md) · [Tiêu chí UI/UX tại quầy](architecture/07-desktop-ui-review.md) · [Quy tắc làm việc](../AGENTS.md)

**Quyết định 60A–66B** · [Khởi động, giao dịch và tiếp tục Auto](process/records.md#arch-review-q60-q66-20261216) · [Review OC-01 và OC-02](architecture/08-review-oc01-oc02.md)

**[Quyết định 67A–74A](process/records.md#arch-review-q67-q74-20261216)** · [Đối chiếu 8 lựa chọn](architecture/08-review-oc01-oc02.md)

**[Chốt OC-03 · 75A–82A](architecture/09-review-oc03.md)** · [Nhật ký](process/records.md#arch-review-q75-q82-20261216)

**[Chốt OC-04 · 83–89](architecture/10-review-oc04.md)** · [Nhật ký quyết định](process/records.md#arch-review-q83-q89-20261216) · **[Chốt OC-05 · Thực hiện tại quầy](architecture/11-review-oc05.md)**

**[Cấu hình và điều phối tại quầy](requirements/configurable-dispatch.md)** · [90A–96A](process/records.md#arch-review-q90-q96-20261217) · [97A–102A](process/records.md#arch-review-q97-q102-20261217) · **[Chốt OC-06](architecture/12-review-oc06.md)** · [103A–107A, 108B](process/records.md#arch-review-q103-q108-20261217) · [Kết luận sáu gói](architecture/06-precode-review.md#1-kết-luận)

**Tham khảo khi đến giai đoạn UI** · [Prompt đầu tiên cho Dashboard](design/stitch/01-board.md) · [Quy trình và danh sách màn hình](design/stitch/README.md)

**Một máy Windows 11 x64 tại quầy** — [Cách cài, lưu dữ liệu, nâng cấp và phục hồi](architecture/05-windows-standalone.md) · [Kiểm tra trước bàn giao](requirements/verification-contracts.md#53-nghiệm-thu-bộ-cài-windows-một-máy) · [Quyết định 34C và 43–54](process/records.md#arch-review-q34c-q43-q54-20261216)

**Bắt đầu mới hoặc chuyển dữ liệu** · [Nhập lịch sử tùy chọn](requirements/business-review-guide.md#nhập-lịch-sử-khi-chuyển-sang-clinicflow) · [Đổi người trực và nhắc việc](architecture/05-windows-standalone.md#khi-bấm-x-tại-quầy) · [Mẫu Excel v1](requirements/templates/ClinicFlow-History-v1.xlsx) · [Quyết định 55–59](process/records.md#arch-review-q55-q59-20261216)

**Cập nhật 16/12** — [Quy tắc nghiệp vụ và ví dụ câu 35–42](requirements/business-rules.md) · [Luồng điều phối](requirements/business-review-guide.md) · [Quyết định 043–050](process/records.md#business-review-q35-q42-20261216).

**Phần cần xem trước khi bắt đầu code** gồm luồng tiếp nhận và điều phối, quyền theo vai trò, dữ liệu cần lưu và cách tránh trùng lịch khi nhiều người cùng thao tác. [Bản đồ kiến trúc](architecture/01-system-hld.md) và [thiết kế giao dịch](architecture/03-backend-lld.md#2-transaction-và-ownership) giải thích phần này.

Theo 34C, [đo hiệu năng trên máy đích](requirements/verification-contracts.md#54-đo-hiệu-năng-trên-máy-đích) trước khi chốt ngưỡng. [Cảnh báo và diễn tập phục hồi](requirements/verification-contracts.md#52-cảnh-báo-và-diễn-tập-phục-hồi) thuộc OC-06.

Xem nghiệp vụ đã chốt tại **[Hướng dẫn review nghiệp vụ ClinicFlow](requirements/business-review-guide.md)**: hành trình bệnh nhân, dữ liệu qua từng bước, vai trò, quy tắc/ngoại lệ, báo cáo và danh sách chức năng cần thiết kế. BIZ-REV-01..13 đã được chủ dự án chốt theo đặc tả ngày 02/12/2026, xem [BUSINESS-CONFIRM-20261202](process/records.md#business-confirm-20261202).

Phạm vi sản phẩm và mốc tài liệu/planning được chốt cho checkpoint local theo chỉ dẫn ngày 02/12/2026, xem [DOC-CHECKPOINT-20261202](process/records.md#doc-checkpoint-20261202). Các lựa chọn12–27 đã được [ghi nhận riêng ngày03/12](process/records.md#arch-review-q12-q27-20261203), gồm chấp thuận5 ADR nền; toàn bộ HLD/LLD và readiness triển khai bước3–4 vẫn tiếp tục review; implementation tiếp theo phải đối chiếu kiến trúc E:/travel-agent rồi chuyển sang stack ClinicFlow. Chưa có source app, migration/runtime/AC/NFR tests; không suy Production readiness từ OpenSpec validation. Lịch sử nằm trong [_archive](_archive/README.md).

- [MVP Scope Baseline v1.11](requirements/mvp-scope-baseline-v1.md): DEC-PRODUCT-022..050, DEC-TECH-001..003; Đi làm/Nghỉ, availability trước continuity, Excel ngày, usage21/7 ngày và clinical diagnosis history.
- [Giờ nhận và dự báo cuối ca](requirements/shift-intake-and-capacity-forecast.md) quy định mở từng ca, ngừng nhận trước giờ kết thúc 20 phút, gia hạn và bốn số dự báo kèm giả định và số khách chưa xét theo DEC-PRODUCT-041/042 và 89A.
- [Verification contracts](requirements/verification-contracts.md): BKPI-01..11 có công thức/nguồn, Excel row grain, fixture và NFR profiles, mapping RV-01..13.
- [System HLD](architecture/01-system-hld.md): Mermaid C4 nhẹ, 3 module, 26 bảng vật lý, ownership và luồng.
- [Database LLD](architecture/02-database-lld.md): DDL blueprint, PLANNED/ACTUAL, constraints và migration manifest 12+9+5.
- [Backend LLD](architecture/03-backend-lld.md): transaction locks/ports, duty/continuity/guards, permission matrix, REST/SSE và Excel contracts.
- [Frontend LLD](architecture/04-frontend-lld.md): Dashboard trung tâm Windows, duty switches, guard reasons, diagnosis CRUD, Excel export và resync UX.
- [Handbook](process/handbook.md), [Templates](process/templates.md), [Records](process/records.md): quy trình, quyết định/bằng chứng và register re-review. ADR mới Proposed không tự Accepted; commit/push/deploy vẫn cần scope riêng.

6 gói OC-01..06 giữ nguyên ranh giới change; tasks được chia lại theo dependency và mọi checkbox implementation vẫn chưa hoàn thành. Audit/checker pass chỉ xác minh tài liệu trong phạm vi đã chạy.

## Các Gói OpenSpec Để Review

| Change | Proposal | Design | Specs | Tasks | ADR |
| --- | --- | --- | --- | --- | --- |
| OC-01 Foundation | [Proposal](../openspec/changes/establish-clinicflow-local-foundation/proposal.md) | [Design](../openspec/changes/establish-clinicflow-local-foundation/design.md) | [FND](../openspec/changes/establish-clinicflow-local-foundation/specs/local-runtime-foundation/spec.md) | [Tasks](../openspec/changes/establish-clinicflow-local-foundation/tasks.md) | [Index](../openspec/changes/establish-clinicflow-local-foundation/adr-index.md) |
| OC-02 Resources/Catalog | [Proposal](../openspec/changes/define-core-clinical-resources-and-catalog/proposal.md) | [Design](../openspec/changes/define-core-clinical-resources-and-catalog/design.md) | [CAT](../openspec/changes/define-core-clinical-resources-and-catalog/specs/clinical-resources-and-catalog/spec.md) | [Tasks](../openspec/changes/define-core-clinical-resources-and-catalog/tasks.md) | [Index](../openspec/changes/define-core-clinical-resources-and-catalog/adr-index.md) |
| OC-03 Intake/Guards | [Proposal](../openspec/changes/implement-course-intake-and-initial-exam/proposal.md) | [Design](../openspec/changes/implement-course-intake-and-initial-exam/design.md) | [INT](../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md) | [Tasks](../openspec/changes/implement-course-intake-and-initial-exam/tasks.md) | [Index](../openspec/changes/implement-course-intake-and-initial-exam/adr-index.md) |
| OC-04 Dispatch/Simulation | [Proposal](../openspec/changes/introduce-configurable-automatic-dispatch/proposal.md) | [Design](../openspec/changes/introduce-configurable-automatic-dispatch/design.md) | [DSP](../openspec/changes/introduce-configurable-automatic-dispatch/specs/configurable-automatic-dispatch/spec.md), [SIM](../openspec/changes/introduce-configurable-automatic-dispatch/specs/dispatch-simulation-evaluation/spec.md) | [Tasks](../openspec/changes/introduce-configurable-automatic-dispatch/tasks.md) | [Index](../openspec/changes/introduce-configurable-automatic-dispatch/adr-index.md) |
| OC-05 Vận hành tại quầy | [Proposal](../openspec/changes/build-station-dashboard-and-execution-workflow/proposal.md) | [Design](../openspec/changes/build-station-dashboard-and-execution-workflow/design.md) | [EXE](../openspec/changes/build-station-dashboard-and-execution-workflow/specs/station-dashboard-and-execution/spec.md) | [Tasks](../openspec/changes/build-station-dashboard-and-execution-workflow/tasks.md) | [Index](../openspec/changes/build-station-dashboard-and-execution-workflow/adr-index.md) |
| OC-06 Security/Reports/Ops | [Proposal](../openspec/changes/harden-security-rbac-reporting-and-ops/proposal.md) | [Design](../openspec/changes/harden-security-rbac-reporting-and-ops/design.md) | [SEC/RPT/OPS](../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md) | [Tasks](../openspec/changes/harden-security-rbac-reporting-and-ops/tasks.md) | [Index](../openspec/changes/harden-security-rbac-reporting-and-ops/adr-index.md) |

Checklist re-review RV-01..13 và DEC-PRODUCT-036..040 ở [Records](process/records.md#review-fix-20261202). [Bằng chứng lượt sửa](process/evidence/review-remediation-2026-12-02.json) ghi lệnh/kết quả/input hashes của lượt đó. [Report checkpoint](process/evidence/planning-checkpoint-2026-12-02-checks.json) ghi kết quả kiểm tra tài liệu và tooling ngày 02/12/2026, không thay bằng chứng runtime. [Mapping tham chiếu travel-agent](architecture/03-backend-lld.md#11-nen-tham-chieu-travel-agent-cho-buoc-34) là đầu vào bắt buộc khi bạn review kiến trúc bước 3–4.
