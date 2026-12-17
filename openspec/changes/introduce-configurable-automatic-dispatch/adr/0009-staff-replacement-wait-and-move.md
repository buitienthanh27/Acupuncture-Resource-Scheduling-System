# ADR-0009 · Giới hạn thay người, chờ và chuyển máy trong ca

## Status

Accepted

Theo [quyết định 83–89](../../../../Docs/process/records.md#arch-review-q83-q89-20261216). Phạm vi chấp thuận là quy tắc nghiệp vụ. Kiểm chứng thực thi vẫn Not Run.

## Context and Problem Statement

Đổi trạng thái trực, yêu cầu chờ và chuyển máy có tác động khác nhau lên việc thật và kế hoạch. Chỉ giữ thời gian của máy sẽ bỏ sót người di chuyển máy.

## Considered Options

- Chờ người trực quyết định mọi lần thay người và mở lại từng lượt chờ.
- Tự xét lại trong phạm vi xác minh được, có lịch sử và giới hạn rõ.
- Chỉ tính thời gian máy nếu có người hỗ trợ riêng, hoặc giữ đồng thời máy và người thực sự chuyển.

## Decision Outcome

84A cho Auto thay trước tiếp xúc khi đã xác minh và giữ nguyên khách, giường, chỉ định, giờ. 85A cho Leader đặt mốc xét lại trong ca, giữ vị trí và không giữ tài nguyên. 86A giữ người chuyển và máy trong cùng khoảng một phút. Dùng dữ kiện của lượt và các đoạn giữ nguồn lực hiện có.

### Consequences

Cần kiểm việc thật trước khi thay, kiểm lại thời gian khi khởi động lại, bảo vệ cả hai tài nguyên và không biến người chuyển thành người điều trị. Kiểm DSP-04/15/16, EXE-02/04/05 và RPT-02.
