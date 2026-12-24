# ADR-0006 · Dùng pg, SQL tham số hóa và mapper tường minh

## Status

Accepted

24/12/2026 · [OC-07 ADR-0006](../../enable-multi-workstation-clinic-workflow/adr/0006-catalog-drizzle.md) thay thế riêng giới hạn ORM cho thử nghiệm POS-25-S9. Các quyết định còn lại tiếp tục áp dụng.

Chủ dự án xác nhận tại [lượt 67–74](../../../../Docs/process/records.md#arch-review-q67-q74-20261216) ngày 16/12/2026. Quyết định 73A áp dụng cho thiết kế. Kiểm chứng thực thi vẫn Not Run.

## Context and Problem Statement

Các cổng phải chia sẻ một kết nối khi khóa, kiểm tra lịch, ghi và audit. Có ràng buộc GiST, khoảng thời gian và migration nhiều giai đoạn.

## Considered Options

- 73A. pg, SQL và Repository Pattern với PgUnitOfWork.
- 73B–D. Thêm Drizzle, Prisma hoặc TypeORM vào tầng lưu trữ.

## Decision Outcome

Giữ 73A. SQL, ánh xạ hàng và migration thuộc Infrastructure. Dùng tham số cho giá trị, chỉ cho phép tên cột và cách sắp xếp thuộc danh sách hợp lệ. Domain, Application và hợp đồng công khai không phụ thuộc pg hay ORM.

### Consequences

Kiểm soát giao dịch và cấu trúc PostgreSQL trực tiếp, đổi lại phải viết mapper, kiểm kiểu kết quả, kiểm truy vấn và migration trên PostgreSQL 18. FND-06/11 và task 3.6–3.7.
