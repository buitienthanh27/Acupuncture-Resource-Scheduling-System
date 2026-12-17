# ADR-0010 · Lập lịch bằng bước và chính sách có phiên bản

## Status

Accepted

Theo [97A–102A](../../../../Docs/process/records.md#arch-review-q97-q102-20261217) ngày 17/12/2026. Chưa kiểm hiệu năng hay kết quả vận hành.

## Context and Problem Statement

Giường, lịch làm việc, thủ thuật và ngưỡng có thể đổi khi quầy đang hoạt động. Lịch đã duyệt và công việc thật cần giữ dấu vết. Cấu hình phải thay đổi được tại quầy.

## Considered Options

- Viết nhánh riêng cho từng tên hoặc mã thủ thuật. Mỗi lần bổ sung lại phải phát hành.
- Cho người dùng viết mã hoặc công thức tùy ý. Khó kiểm soát quyền, tính lặp lại và xung đột.
- Cấu hình các bước và chính sách đã có kiểu dữ liệu, dùng chung một bộ kiểm tra điều kiện và so lịch.

## Decision Outcome

Chọn cách thứ ba. Catalog cấp dữ liệu phiên bản qua cổng theo module. Giữ chỉ định cũ, đọc điều kiện hiện hành và đối chiếu lại công việc chưa bắt đầu. Công việc đang chạy không bị thay đổi bởi bản cấu hình. Tiêu chí ở ADR-0008 vẫn giữ thứ tự chờ, giờ sớm nhất, số lượt và chi phí chờ. 100A cho đổi vị trí hai nhóm tiếp theo. Mặc định lịch sử trước tải. Dự báo và mô phỏng lưu cấu hình đầu vào để tái lập.

## Consequences

Thêm giường, thay nhân sự, đổi ngưỡng hoặc thêm quy trình ghép từ kiểu bước có sẵn không cần sửa mã. Kiểu tài nguyên hoặc hành vi hoàn toàn mới cần đánh giá lại. Chưa thể bảo đảm tối ưu toàn cục. Thử CAT-09, INT-14/15, DSP-18, SIM-05, EXE-09/10 với dữ liệu ngoài bộ mẫu và xung đột phiên bản.

### Đối chiếu [ngày 17/12/2026](../../../../Docs/process/records.md#arch-review-q103-q108-20261217)

105A. Owner/Admin/Leader có dispatch:preferences được đổi tiêu chí phụ trong ca với phiên bản và audit. Chỉ phân định các lịch ngang nhau sau khi kiểm các ràng buộc, ưu tiên hàng chờ, công suất và chờ. Buộc tính lại nếu bản đã đổi trong lúc tính. Kiểm DSP-18-S7.
