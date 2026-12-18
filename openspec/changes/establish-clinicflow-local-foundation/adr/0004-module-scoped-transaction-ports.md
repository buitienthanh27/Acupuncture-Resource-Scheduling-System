# ADR-0004: TransactionContext opaque và repository scope theo module

## Status

Accepted

Lịch sử đề xuất: ngày ghi01/12/2026, Asia/Ho_Chi_Minh. Chủ dự án yêu cầu sửa findings và review lại; đây là đề xuất kỹ thuật trong scope đó, chưa là chấp thuận ADR hoặc gate. Các quyết định stack Accepted vẫn giữ nguyên.

Cập nhật03/12/2026: chủ dự án chấp thuận lựa chọn 13A và16A tại [ARCH-REVIEW-Q12-Q27-20261203](../../../../Docs/process/records.md#arch-review-q12-q27-20261203). Trạng thái Proposed/giới hạn chấp thuận trong các đoạn lịch sử trên mô tả thời điểm trước quyết định này. Chấp thuận nguyên tắc kiến trúc không chứng minh runtime hoặc mở G3/G4.

## Context and Problem Statement

Global TransactionalRepositories mở internals của mọi bounded context và làm domain/shared phụ thuộc repository module. Cần cùng ACID transaction cho clinical/resource/audit nhưng vẫn giữ ownership đã chốt.

## Considered Options

- Global repository collection như blueprint cũ: ít plumbing, mọi consumer dễ truy cập repository ngoài owner.
- Opaque context + module-scoped scopes/public ports: ownership rõ, thêm typed wiring.
- Transaction tách từng module và bù trừ: boundary mạnh hơn nhưng không phù hợp ACID trong monolith hiện tại.

## Decision Outcome

Chọn opaque TransactionContext/UnitOfWork ở domain/shared; mỗi module có scope riêng, các public ports nhận cùng context, Infrastructure ánh xạ cùng PoolClient. Clinical sở hữu backfill; reporting chỉ đọc public metrics/execution DTO.

### Consequences

Good: shared core không biết repository cụ thể, không framework/DB type, reuse một tx qua ports. Bad: thêm DTO/port wiring và cần architecture checks; context resolver phải fail nếu dùng ngoài lifecycle. Follow-up: OC-01 FND-11 và use-case/PG tests của từng change.

Nguồn và phạm vi: [Backend2](../../../../Docs/architecture/03-backend-lld.md#2-transaction-và-ownership), [HLD3](../../../../Docs/architecture/01-system-hld.md#3-ownership-và-transaction).

### Bổ sung 64A ngày 16/12/2026

Theo [quyết định 64A](../../../../Docs/process/records.md#arch-review-q60-q66-20261216), OC-01 hiện thực PgUnitOfWork và kiểm trên PostgreSQL 18 trước khi OC-02 cần giao dịch. Phương án hoãn adapter đến OC-02 giảm việc ban đầu nhưng trì hoãn kiểm chứng rollback, cách ly và trả kết nối. Cổng đọc snapshot vẫn do OC-01 định nghĩa và OC-04 triển khai.
