# ADR-0002: Cloud primary và giấy dự phòng khi mất Internet

## Status

Superseded

Ngày 16/12/2026, [ADR-0012](0012-windows-standalone.md) thay quyết định về VPS và mất Internet. Phần dưới lưu bối cảnh đã chốt ngày 02/12. Giấy và nhập bù vẫn dùng khi không thể vận hành tại máy.

Ngày ghi 02/12/2026, Asia/Bangkok. Chủ dự án chọn “A nhé” cho câu hỏi kiến trúc 1: Cloud VPS là hệ thống chính; khi mất Internet tại phòng khám dùng giấy dự phòng và nhập bù sau khi kết nối phục hồi. Phạm vi xác nhận ở [ARCH-REVIEW-Q01-20261202](../../../../Docs/process/records.md#arch-review-q01-20261202).

## Context and Problem Statement

ClinicFlow đã chọn Caddy + Express/static React SPA + PostgreSQL 18 trên Cloud VPS, có quy trình giấy và nhập bù OPS-01. Cần chốt có bắt buộc ứng dụng tiếp tục xử lý ghi trong LAN khi Internet bên ngoài bị mất hay không, trước khi quyết định các cơ chế dự phòng phức tạp hơn.

## Considered Options

- A: Cloud VPS giữ vai trò chính; giao diện báo mất kết nối, dừng thao tác cần xác nhận máy chủ; dùng mẫu giấy dự phòng và nhập bù có kiểm soát khi phục hồi.
- B: Ứng dụng tiếp tục đầy đủ trong LAN khi mất Internet, cần thiết kế nơi chạy ứng dụng/CSDL tại phòng khám và cơ chế phục hồi tương ứng.

## Decision Outcome

Chọn A theo xác nhận của chủ dự án. MVP không cần hệ thống ghi offline hoặc tự chuyển sang một bản CSDL LAN để tiếp tục vận hành phần mềm khi mất WAN. Khả năng chuyển bộ triển khai Compose sang LAN theo một quyết định triển khai riêng vẫn được giữ.

UI đánh dấu dữ liệu mất kết nối/stale và khóa các lệnh thay đổi nguồn lực/phục vụ cần máy chủ; không xếp lệnh thực hiện mới vào hàng đợi offline. Sau khi kết nối lại phải lấy snapshot và đối chiếu lệnh chưa rõ kết quả trước khi tiếp tục hoặc nhập bù. Lệnh đã gửi nhưng mất phản hồi có thể đã commit; áp dụng command identity/idempotency đã có, không mặc định coi là thất bại rồi ghi một lần nữa.

Giấy dự phòng cần sẵn trước sự cố. Nhập bù giữ actual history, actor/performer, reason và nhãn backfill; không tạo current holds hoặc tự đổi duty/nguồn lực đang vận hành. Không coi thời gian mất Internet là bằng chứng dữ liệu trên Cloud bị mất.

### Consequences

- Good: Giữ một nguồn dữ liệu chính và mô hình Cloud đã chọn; dùng quy trình nhập bù hiện có, không mở bài toán đồng bộ ghi hai nơi.
- Bad: Thao tác trên phần mềm tại phòng khám phụ thuộc kết nối Cloud; cần chuẩn bị giấy và đối chiếu dữ liệu sau sự cố.
- Follow-up: Kiểm chứng mất mạng/reconnect/lệnh mất phản hồi/nhập bù theo EXE-06, OPS-01 và các contract idempotency hiện hành; runtime vẫn Not Run.

Nguồn: [HLD deployment](../../../../Docs/architecture/01-system-hld.md#22-container-và-deployment), [Frontend kết nối](../../../../Docs/architecture/04-frontend-lld.md#7-phiên-người-dùng-sse-và-trạng-thái-kết-nối), [OPS-01](../specs/security-rbac-reporting-and-ops/spec.md). Quyết định này không chốt các mục RPO/RTO, thời gian bảo trì hoặc toàn bộ G3/G4.
