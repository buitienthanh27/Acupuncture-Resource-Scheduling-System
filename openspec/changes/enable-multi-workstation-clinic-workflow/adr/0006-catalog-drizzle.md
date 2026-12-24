# ADR-0006 · Thử Drizzle trong ba danh mục trên giao dịch pg hiện có

## Status

Accepted

OC-07 · 24/12/2026 · Chủ dự án chốt phương án B cho thử nghiệm POS-25-S9. Thay thế một phần [73A của OC-01](../../establish-clinicflow-local-foundation/adr/0006-pg-explicit-sql.md) trong phạm vi dưới đây.

## Context and Problem Statement

Kiểu trả về của truy vấn SQL hiện do tác giả khai báo. Cần thử kiểm tra cột và kết quả ngay khi biên dịch, đồng thời duy trì các ràng buộc PostgreSQL, quyền và tính nguyên tử của lệnh, chống lặp và nhật ký.

## Considered Options

- A. Giữ SQL tham số hóa toàn bộ. Ít phụ thuộc, tiếp tục kiểm ánh xạ bằng tay và kiểm thử tích hợp.
- B. Thử Drizzle ORM với client pg hiện tại cho ba danh mục. Đánh giá được lợi ích của kiểu suy luận trong phạm vi hẹp.
- C. Chuyển sang Prisma. Cần thêm một lớp mô hình và đánh giá lại cách dùng chung giao dịch với kho SQL hiện có.

## Decision Outcome

24/12/2026 · Sau khi xem kết quả POS-25-S9, chủ dự án chốt giữ Drizzle ở ba danh mục đã đo. Các kho khác tiếp tục dùng pg và SQL tham số hóa.

Chọn B. Chỉ dùng Drizzle trong Infrastructure của PgConditions cho CRUD Nhóm bệnh, Bệnh chi tiết, Phòng và phép đếm trạm khi đọc phòng. Giữ cổng Conditions và PgUnitOfWork. Giữ SQL tham số hóa cho các truy vấn khác, bao gồm xử lý mẫu và quy tắc. Mọi DDL, FK, mặc định và quyền vẫn do migration SQL quản lý.

### Consequences

- Kiểm kiểu cho tên cột, giá trị ghi và kết quả đọc. Tái dùng đúng một client theo giao dịch. Phải kiểm lại ánh xạ sau khi thay migration.
- Có thêm phụ thuộc, thời gian dựng truy vấn và chuyển đổi lỗi. [So sánh thực nghiệm](../../../../Docs/process/evidence/oc07-drizzle-pilot.md) là căn cứ xem xét tiếp. Chưa phê duyệt mở rộng sang kho khác.
- Nếu dừng thử nghiệm, thay phần CRUD sau cổng bằng SQL, gỡ ánh xạ và phụ thuộc, chạy lại kiểm thử. Không cần chuyển đổi dữ liệu.
