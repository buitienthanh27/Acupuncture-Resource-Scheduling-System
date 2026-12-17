# ADR-0009: Giám sát ngoài VPS và cảnh báo Email Dashboard

## Status

Superseded

Ngày 16/12/2026, [ADR-0013](0013-local-backups-s3-and-alerts.md) thay kênh giám sát của bản Windows. Phần dưới lưu bối cảnh phương án VPS.

Ngày ghi 02/12/2026, Asia/Bangkok. Chủ dự án chọn “10. A”: Email + Dashboard và giám sát độc lập để vẫn báo khi VPS ngừng. Câu “9. A” chốt có người trực xử lý trong thời gian phòng khám vận hành. Nguồn tại [ARCH-REVIEW-Q07-Q11-20261202](../../../../Docs/process/records.md#arch-review-q07-q11-20261202).

## Context and Problem Statement

Chỉ báo trên Dashboard của VPS không đủ khi chính VPS không hoạt động. Cần tách hệ thống phát hiện/gửi cảnh báo khỏi process App và phạm vi trực của con người.

## Considered Options

- A: Giám sát độc lập ngoài VPS, email cảnh báo và hiển thị trạng thái trên Dashboard khi App truy cập được.
- B: Chỉ Dashboard, phát hiện khi người dùng mở hệ thống.

## Decision Outcome

Chọn A. Giám sát tự động kiểm health/readiness và trạng thái backup/WAL/storage bằng metadata tối thiểu. Email vẫn phải phát được khi App/VPS ngừng; Dashboard đọc trạng thái qua adapter/port và hiển thị khi hệ thống khả dụng. Không gửi thông tin bệnh nhân, credential hoặc khóa backup trong cảnh báo.

Phạm vi có người trực xử lý là thời gian phòng khám vận hành thực tế; không hứa con người trực24/7. Giám sát/phát hiện tự động tách khỏi lịch trực, có thể ghi và gửi cảnh báo cả ngoài giờ. RTO30 phút vẫn tính từ bắt đầu khôi phục, chưa bao gồm chờ phản hồi.

Ngày 02/12/2026, các thông số cảnh báo và đầu mối nhận email còn để mở. [Quyết định ngày 16/12/2026](../../../../Docs/process/records.md#arch-review-q28-q33-20261216) bổ sung câu 28–31. Admin vận hành nhận cảnh báo đầu tiên. Kiểm tra dịch vụ mỗi 30 giây và báo khi lỗi liên tục đủ 3 phút. Với sự cố còn tiếp diễn và chưa ai nhận xử lý, nhắc Admin sau 15 phút và báo người dự phòng sau 30 phút. Thiết kế tính cả hai mốc từ cảnh báo đầu tiên. Xác nhận nhận việc dừng nhắc nhận việc, giám sát vẫn theo dõi đến khi khắc phục.

Trong bảo trì có thông báo và thời hạn, tiếp tục ghi nhận và chỉ tạm ngưng email về gián đoạn dự kiến. Hết cửa sổ mà sự cố vẫn đủ ngưỡng thì cảnh báo ngay. Lỗi sao lưu và mất dữ liệu vẫn được báo riêng. Nhà cung cấp, địa chỉ nhận cụ thể, thông tin cấu hình gửi và chi phí còn mở.

### Consequences

- Good: Phát hiện sự cố mà không phụ thuộc VPS chính hoặc người đang mở Dashboard.
- Bad: Cần vận hành/cấu hình thành phần giám sát ngoài VPS và kênh email.
- Kiểm chứng bằng các tình huống OPS-03 và OPS-06, gồm gián đoạn ngắn, mất VPS, quá hạn bảo trì và chuyển cấp. Chưa gửi email thật.
