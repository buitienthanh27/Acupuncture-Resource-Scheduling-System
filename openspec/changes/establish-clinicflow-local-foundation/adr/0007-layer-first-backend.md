# ADR-0007 · Tổ chức backend theo năm tầng tập trung

## Status

Accepted · 17/12/2026 · [Chủ dự án chốt phương án B](../../../../Docs/process/records.md#backend-layer-first-20261217).

## Context and Problem Statement

Trên nền 62152a0, ba cây nghiệp vụ lặp lại các tầng, 20 thư mục chỉ có tệp giữ chỗ và bootstrap xác thực còn phải lắp luồng lâm sàng. Cần tìm mã theo trách nhiệm nhanh hơn trong khi vẫn giữ giao dịch nguyên tử và quyền sở hữu dữ liệu của [ADR-0002](0002-clean-architecture-modular-layout.md) và [ADR-0004](0004-module-scoped-transaction-ports.md).

## Considered Options

- A. Giữ cây riêng từng module, chỉ bỏ chỗ trống. Tìm theo nghiệp vụ thuận tiện nhưng tiếp tục lặp cấu trúc.
- B. Dùng năm tầng chung, chia theo nhóm chức năng trong từng tầng. Một nơi cho mỗi loại mã và một bộ kiểm phụ thuộc.
- C. Mỗi nghiệp vụ một thư mục phẳng. Ít thư mục hơn nhưng khó phân biệt bộ tính thuần với HTTP, lưu trữ và worker khi triển khai điều phối.

## Decision Outcome

Chọn B. [Backend LLD](../../../../Docs/architecture/03-backend-lld.md#1-cấu-trúc-và-dependency) quy định ánh xạ. Quyết định này thay cách đặt tệp theo module trong bản LLD cũ. Giữ ba chủ sở hữu, cùng TransactionContext, hợp đồng TypeScript thuần và một PostgreSQL. Giữ thứ tự SQL và giao diện HTTP. Không thêm quyền vận hành, bước nghiệp vụ hoặc phụ thuộc runtime.

### Consequences

- Mỗi tầng xuất hiện một lần. Các nhóm chức năng được tạo khi có mã. Mỗi nhóm mới cần khai báo chủ sở hữu trong kiểm tra kiến trúc.
- Mã một luồng trải trên nhiều tầng. Lần theo router, Use Case, cổng, adapter và bootstrap theo bản đồ LLD. Đổi vị trí phải kiểm đường dẫn của Docker, test, build và tài liệu.
- Kiểm FND-11-S6..S8 và hồi quy trước khi nối OC-04. Có thể quay lại cây nguồn ở 62152a0 và build lại, không đảo dữ liệu hoặc chạy SQL bù.
