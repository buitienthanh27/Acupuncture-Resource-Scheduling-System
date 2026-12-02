# Thiết kế Dashboard, duty UX, actual execution và SSE (OC-05)

Revision 01/12/2026, Proposed để review. Phạm vi nghiệp vụ đã có nguồn ở records; các chi tiết kỹ thuật mới/ADR Proposed không tự Accepted hoặc G3/G4 Approved.

## Context

Owner clinical-operations, yêu cầu EXE-01..06. Xem [proposal](proposal.md), [baseline](../../../Docs/requirements/mvp-scope-baseline-v1.md) và [verification](../../../Docs/requirements/verification-contracts.md). Tham chiếu E:/travel-agent ở inward dependencies/Use Case/mapper/ports; không copy mock auth làm production security.

## Goals / Non-Goals

- Dashboard trung tâm 3 nhóm đầy đủ chức năng theo permission; EmployeeDutyStrip và recommendation availability-first.
- Step actual holds/performer khác actor, interrupted outcomes qua cleanup, course exactly-once.
- Swap/handoff/amend giữ actual segments; method21/7 và clinical authority không bị bypass.
- Invalidation SSE có durable revision, subscribe-buffer-snapshot, heartbeat/restart recovery và auth rescope.
- Practitioner own steps; cleanup/whole-session finish ở Leader/Admin, preview Admin read-only.

Không triển khai code/database hoặc giả runtime evidence trong lần sửa planning; giữ một backend, React SPA và PostgreSQL18, không microservices/broker.

## Decisions

### Ownership và layer

| Thành phần | Layer | Trách nhiệm |
| --- | --- | --- |
| Session/Step/Outcome và scope policies | domain | State transitions, execution identity, course counted-once |
| Start/CompleteStep, FinishTreatment, Cleanup, Swap/Handoff/Amend/Interrupt | application | Từng Use Case + tests, public resource/audit ports |
| EventInvalidationPort, scoped tasks/snapshot ports | contracts/application | Revision DTO string, không full board trong events |
| Actual segment repositories, ConnectionRegistry/invalidation adapter | infrastructure | Giữ history, publish sau commit, auth sweep |
| execution/practitionerTasks/stationSse routers | presentation | Scoped permissions, SSE heartbeat/no buffering, preview riêng |
| Scope adapters/Use Cases/event registry | bootstrap/container.ts | Cùng tx, server lifecycle/cleanup connections |
| Dashboard/MyTasks/EmployeeDutyStrip/Exception drawer | frontend | State/version/reason và resync theo Backend7 |

### Giao dịch, API và UI

Session treatment_outcome + visits.counted_in_course/course_counted_at; ACTUAL phase và participant segments, monitor handoff audit. Backend permissions/rest/SSE là nguồn chuẩn; tests actual PG/browser chưa chạy.

C4 nhẹ và dynamic flows dùng chung [HLD](../../../Docs/architecture/01-system-hld.md#2-c4-nhẹ-và-các-luồng); [Backend](../../../Docs/architecture/03-backend-lld.md) định nghĩa tx/lock order/permissions/HTTP/SSE; [Frontend](../../../Docs/architecture/04-frontend-lld.md) mô tả UI theo cùng permission. Không vẽ module thành deployable service hoặc lộ PG/HTTP vào core.

ADR-0001 SSE invalidation/snapshot/revocation Proposed; không coi event bus là replay log.

## Risks / Trade-offs

EventEmitter không durable: heartbeat/snapshot phục hồi commit-publish gap. Audio/vibration/background Mobile không bảo đảm delivery; banner luôn đủ. Interrupted bảo lưu không được cleanup cộng buổi.

## Migration Plan

OC-01..04 + SEC slice OC-06. Không có migration bảng mới; thêm flag/index phù hợp schema final theo manifest, không tạo duplicate ownership.

DB manifest là thứ tự thực thi, không chạy các SQL snippet nhóm theo owner từ đầu đến cuối. Kiểm PG18 thật theo AC, giữ baseline data/history khi upgrade. Chưa có Production để thực hiện migration/rollback; release recovery phải kiểm tra riêng theo rủi ro.

## Open Questions

Các chi tiết sửa ngày 01/12/2026 đang chờ chủ dự án review; không hỏi lại stack, duty switch, availability-first hoặc quy tắc21/7 đã được người dùng chỉ dẫn. Clinical-review42 là phương án có kiểm soát, không tự diễn giải thành quy định bảo hiểm hoặc tự đảo code. Exact dependencies/tool patches và measurements ghi Not Run tới apply. [Tasks](tasks.md) thể hiện công việc còn lại, không tự đánh dấu hoàn thành từ việc sửa docs.
