# ADR-0001 · Chạy ClinicFlow độc lập với máy trạm

## Status

Accepted

28/12/2026 · [Chủ dự án chọn 1.11A](../../../../Docs/process/oc07-gates-local.md). Một nguồn ghi trên máy chủ, vòng điều phối độc lập với tab. Giữ hai bản tốt, WAL và yêu cầu nguồn phục hồi độc lập trước vận hành.

OC-07 · 20/12/2026 · [Yêu cầu thay đổi](../../../../Docs/process/records.md#cr-oc07-20261220) · [Thiết kế](../design.md)

## Context and Problem Statement

LAN-01, LAN-04 và LAN-05 yêu cầu một nguồn ghi khi nhiều máy cùng làm việc. Máy trạm có thể tắt giữa ca. Bản cũ gắn thời gian sống của Express với Electron. Mạng Internet có thể gián đoạn.

## Considered Options

- Giữ host cùng Electron trên một máy chính luôn mở trong ca, cho các trạm kết nối tới host đó.
- Chạy ứng dụng hiện có dưới dạng dịch vụ Windows trên máy chủ của phòng khám. Giao diện web được phục vụ cùng API cho trình duyệt máy tính và điện thoại đã duyệt.
- Đặt dịch vụ ngoài cơ sở cho truy cập từ xa, phải xác minh quyền truy cập, sao lưu, độ trễ và phương án mất Internet.

## Decision Outcome

Chủ dự án chọn phương án ba theo W1B. Chọn một tiến trình điều phối trên máy chủ ngoài, PostgreSQL riêng, chỉ đưa website HTTPS ra mạng. Giữ ứng dụng và dữ liệu nguồn cũ cô lập khi chuyển đổi. Hệ điều hành, nhà cung cấp, phương án bảo vệ truy cập và diễn tập phục hồi chờ G3. Không mở cổng máy quầy để làm máy chủ.

Dùng [một tên miền, một VPS và cron](../../../../Docs/architecture/08-web-vps.md). So với giữ bản sao trên máy quầy, lịch phía máy chủ không phụ thuộc giờ mở quầy. Hai thế hệ gần nhất trên cùng VPS không chịu được mất cả máy. Đích độc lập và kiểm thử LAN-05-S6/S7 vẫn cần kiểm riêng.

### Consequences

- Lợi ích. Đóng ứng dụng tại quầy không dừng phân công hoặc nhắc việc ở nơi khác. Backup và nâng cấp có một đầu mối.
- Phụ thuộc máy chủ ngoài và kết nối Internet. Nếu mất kết nối, khóa ghi tại máy ảnh hưởng, chuyển sang giấy và đối chiếu khi có kết nối. Xác minh LAN-01-S1–S3, LAN-04-S2/S3, LAN-05 và LAN-06 từ hai mạng tách biệt.
