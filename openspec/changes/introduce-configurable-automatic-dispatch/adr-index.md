# ADR Review Index

| Field | Value |
| --- | --- |
| Change | introduce-configurable-automatic-dispatch |
| Review result | Decisions Recorded |
| Reason | 83A–86A và 88A+B bổ sung đánh giá đồng thời, thay người, giữ chỗ và mốc xét lại. 67A dùng dispatch:mode để tiếp tục. 66B giữ Auto nhưng chặn gán sau dừng bất thường. ADR-0003/0004 chấp thuận theo14A/15A; worker theo17A và dự báo theo041/042, không ghi runtime đã đạt |
| Recorded on | 16/12/2026, Asia/Bangkok |

| ADR | Status | Decision |
| --- | --- | --- |
| [ADR-0001](adr/0001-separate-dispatch-evaluation-from-commit.md) | Accepted | Pure evaluator tách authoritative commit |
| [ADR-0002](adr/0002-postgresql-gist-reservation-uow.md) | Accepted | GiST và UnitOfWork nền, lịch sử phạm vi đã chốt |
| [ADR-0003](adr/0003-serialize-capacity-and-freshness-checks.md) | Accepted | Khóa patient/employee và freshness protocol |
| [ADR-0004](adr/0004-separate-planned-and-actual-reservations.md) | Accepted | GiST mỗi phase và actual-start gate |
| [ADR-0005](adr/0005-isolate-scheduling-cpu-in-workers.md) | Accepted | Câu17A: bounded cancelable workers qua port, không CPU search dài trên event loop |
| [ADR-0006](adr/0006-read-only-shift-capacity-forecast.md) | Accepted | DEC-PRODUCT-042: profile/mix/exam ratio,4 số riêng,0 advisory và full remaining shift |
| [ADR-0007](adr/0007-resume-auto-after-interruption.md) | Accepted | 66B, 67A · Xác nhận bằng dispatch:mode trước khi Auto tiếp tục sau sự cố |
| [ADR-0008](adr/0008-parallel-dispatch-and-timeout.md) | Accepted | 83A, 88A+B và 89A · So lịch đồng thời, xử lý giới hạn và dự báo |
| [ADR-0009](adr/0009-staff-replacement-wait-and-move.md) | Accepted | 84A–86A · Điều kiện xét lại, giữ người và máy |
| [ADR-0010](adr/0010-versioned-dispatch-inputs.md) | Accepted | 97A–102A. Đầu vào theo phiên bản, điều kiện và thứ tự tiêu chí điều phối. |

Các ADR chi tiết được chấp thuận riêng theo câu14/15/17/21–24, 66B/67A 83–89 và 97–102; không ghi test50x, worker hoặc forecast là đã chạy.
