# ADR-0001: SSE invalidation với revision durable và scoped revocation

## Status

Proposed

Ngày ghi 01/12/2026, Asia/Ho_Chi_Minh. Chủ dự án yêu cầu sửa findings và review lại; đây là đề xuất kỹ thuật trong scope đó, chưa là chấp thuận ADR hoặc gate. Các quyết định stack Accepted vẫn giữ nguyên.

## Context and Problem Statement

EventEmitter không replay sau restart, có commit-publish gap. Full snapshots trên stream tăng PII/scope risk, và xác thực một lần lúc mở stream không xử lý revoke/mobile-off/handoff.

## Considered Options

- Full board snapshots trên in-memory stream: tiện render nhưng dễ giữ dữ liệu ngoài scope và vẫn mất events.
- Minimal invalidation + durable DB revision + authenticated snapshot/resync: không thêm storage service, có thêm refetch.
- Durable event log/outbox replay: delivery/replay mạnh hơn, thêm table/retention/dispatcher ngoài nhu cầu hiện tại.

## Decision Outcome

Đề xuất revision string tăng cùng tx, publish sau commit, subscribe-buffer-snapshot và DB heartbeat5s, reconnect luôn resync. Server registry/auth checks trước send, close sau quyền thay đổi và sweep<=1s. Preview riêng read-only, self refetch chỉ own DTO.

### Consequences

Good: phục hồi từ DB truth, không broadcast full patient board, thu hồi stream đang mở. Bad: refetch thêm tải và sweep phải được đo; đã gửi dữ liệu không thể thu hồi khỏi client. Follow-up: restart-before-emit/reorder/stale/slow client/revoke/handoff tests và NFR-03/04.

Nguồn và phạm vi: [Backend7](../../../../Docs/architecture/03-backend-lld.md#7-sse-session-và-thu-hồi-quyền), [EXE-06](../specs/station-dashboard-and-execution/spec.md).
