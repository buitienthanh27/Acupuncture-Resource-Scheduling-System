# ADR-0001: Tách động cơ đánh giá điều phối thuần khỏi giao dịch ghi phân công

## Status

Accepted

## Context

Hệ thống cần áp dụng cùng một bộ quy tắc ràng buộc cứng (bước `Closeout`, đệm vật lý `1p/2p`, trần giám sát máy, `Scenario A/B`, hoán vị `FIXED/FLEXIBLE`) cho cả ba luồng: tự động gán (`AUTO_ASSIGN`), gợi ý 1-nhấp / điều phối thủ công (`RECOMMEND_ONLY` / Manual) và mô phỏng công suất (`SIM-01..05`).

## Considered Options

- **Phương án 1 (Chọn):** Đặt `RollingHorizonDispatcher` và `ScheduleValidator` thuần TypeScript trong `domain/services` (nhận snapshot bất biến $\rightarrow$ trả phương án + kết quả kiểm chứng), tách biệt hoàn toàn khỏi `CommitDispatchUseCase` ghi vào PostgreSQL qua `PgUnitOfWork`.
- **Phương án 2:** Trộn truy vấn SQL tìm giường trống và `INSERT` trực tiếp trong cùng một service hạ tầng.
- **Phương án 3:** Tách một microservice lập lịch riêng biệt giao tiếp qua mạng/queue.

## Decision

Chọn **Phương án 1**: giữ động cơ đánh giá 100% thuần khiết trong `clinical-operations/domain` và thực hiện kiểm tra phiên bản + khóa nguyên tử tại tầng `application`/`infrastructure`.

## Consequences

- Positive: Chạy unit test hàng trăm kịch bản và mô phỏng công suất trong vài mili-giây không cần DB; mô phỏng không bao giờ ghi nhầm vào dữ liệu vận hành thật.
- Negative: Phải xây dựng DTO snapshot đầu vào rõ ràng và kiểm tra lại khóa tại thời điểm commit khi có hai thao tác cạnh tranh.
- Follow-up: Kết hợp với [ADR-0002](0002-postgresql-gist-reservation-uow.md) để bảo vệ biên commit cấp cơ sở dữ liệu.
