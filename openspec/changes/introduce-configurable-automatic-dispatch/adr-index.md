# ADR Review Index

| Field | Value |
| --- | --- |
| Change | introduce-configurable-automatic-dispatch |
| Review result | Decisions Recorded |
| Reason | Giữ evaluator/commit và GiST ACID Accepted; thêm Proposed cho aggregate capacity locks và planned/actual để giải quyết RV-01/02 |
| Recorded on | 01/12/2026, Asia/Ho_Chi_Minh |

| ADR | Status | Decision |
| --- | --- | --- |
| [ADR-0001](adr/0001-separate-dispatch-evaluation-from-commit.md) | Accepted | Pure evaluator tách authoritative commit |
| [ADR-0002](adr/0002-postgresql-gist-reservation-uow.md) | Accepted | GiST và UnitOfWork nền, lịch sử phạm vi đã chốt |
| [ADR-0003](adr/0003-serialize-capacity-and-freshness-checks.md) | Proposed | Khóa patient/employee và freshness protocol |
| [ADR-0004](adr/0004-separate-planned-and-actual-reservations.md) | Proposed | GiST mỗi phase và actual-start gate |

Hai Proposed chi tiết hóa phần chưa được ADR nền chứng minh, không ghi test50x là đã chạy hoặc tự supersede Accepted trước review.
