# ADR-0003 · Lưu trạng thái hoàn thiện hồ sơ riêng với điều trị

## Status

Accepted

28/12/2026 · [Chủ dự án chọn 1.11A](../../../../Docs/process/oc07-gates-local.md). Tách điều trị, kiểm giấy và ghi ra viện. Chỉ gộp khi được giao, đủ hai quyền và có căn cứ chuyên môn.

OC-07 · 20/12/2026 · [Yêu cầu thay đổi](../../../../Docs/process/records.md#cr-oc07-20261220) · [Thiết kế](../design.md)

## Context and Problem Statement

Ghi âm thứ hai mô tả việc hoàn thiện hồ sơ trước khi ra viện. POS-05 cần truy vết việc trả lại, đối chiếu sau đính chính và bảo toàn các lượt đã thực hiện. [17C](../../../../Docs/process/records.md#oc07-q17-20261220) và [19A](../../../../Docs/process/records.md#oc07-q19-20261220) đã được chủ dự án chọn tại 1.5A, còn diễn thử với cơ sở ở G2. Kỳ đầu là 7 ngày lịch cho cơ sở mới theo 1.19A. Nâng cấp giữ cấu hình đang dùng. Các câu 18–25 và 54–58 đã làm rõ nguồn và xử lý ngoại lệ.

## Considered Options

- Một cờ cho cả đợt. Ít dữ liệu nhưng khó xác định lỗi từng buổi.
- Tạo hồ sơ cần xác nhận cho mọi lượt như v0.1. Tăng thao tác và dễ lẫn bước xác nhận điều trị với kiểm giấy.
- Theo dõi yêu cầu ngoại lệ gắn đợt và lượt liên quan, rà tổng thể cuối đợt.

## Decision Outcome

Phương án thứ ba đã chọn thay dự thảo ngày 20/12. Clinical-operations khóa cùng liệu trình khi yêu cầu bổ sung, sửa nguồn hay xác nhận ra viện. Cảnh báo tự động và yêu cầu đã gửi có vòng đời riêng. D07 thay quyết định gộp mặc định. Chỉ người nhận đích danh xem yêu cầu và chuyển có lưu vết. Sau khi đóng điều trị hợp lệ, kiểm giấy và hết việc mở, quyền COMPLETE_RECORD cho phép hoàn thiện. Ghi ra viện đòi hỏi riêng RECORD_DISCHARGE, quyết định chuyên môn có trước và lưu căn cứ. Chỉ gộp thao tác khi có cả hai quyền. Giữ mốc ra viện đầu nếu có sửa sau đó.

Với POS-11, 25, 26 và 30, gắn kỳ xuất với đợt giúp tổng hợp khi khách vắng. Gắn mốc rà loại với người, đợt và loại thay cho khóa mã sau mỗi kỳ. Không dùng chung cờ hoàn thiện cho xuất, rà loại và ra viện vì có thể cần xuất nhiều lần trước khi kết thúc. Khởi tạo kỳ 7 ngày lịch cho cơ sở mới. Có thể chọn ngày điều trị thực. Giữ thiết lập có sẵn khi nâng cấp. Áp dụng quyết định tại [W2, W3, W5](../../../../Docs/requirements/oc07-web-review.md#quyết-định-w1w9).

### Consequences

- Giữ người gửi, người sửa, người kiểm và từng phiên bản. Đợt đã kết thúc nhập lịch sử không tự sinh việc. Trả giường, tính buổi và giá trị độc lập.
- Phải thử tranh chấp giữa trả và duyệt, xác nhận sai đợt, sửa sau ra viện và các trường thiếu với phòng khám. Xem POS-05, POS-15, POS-18 và LAN-04.
