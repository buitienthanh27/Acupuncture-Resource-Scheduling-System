# ADR-0002 · Đối chiếu định danh bộ dữ liệu tại máy và trong PostgreSQL

## Status

Accepted

Chủ dự án xác nhận tại [lượt 60–66](../../../../Docs/process/records.md#arch-review-q60-q66-20261216) ngày 16/12/2026. Quyết định 63A áp dụng cho thiết kế. Kiểm chứng thực thi vẫn Not Run.

## Context and Problem Statement

Kết nối được cụm PostgreSQL chưa bảo đảm đang dùng đúng dữ liệu của lần cài đặt.

## Considered Options

- 63A. Đối chiếu cấu hình Windows với định danh trong dữ liệu, đồng thời kiểm cụm và phiên bản.
- 63B. Chỉ dựa trên định danh cụm.

## Decision Outcome

Chọn 63A. Migration 010 lưu dataset_id trong clinic_operational_state do resources-catalog sở hữu. Dùng cùng định danh trong cấu hình ngoài CSDL. Chỉ cấp khi tạo mới đã xác minh. Khi nâng cấp, cài lại hay phục hồi phải đối chiếu, không tự thay giá trị để khớp.

### Consequences

Giữ 26 bảng. Cần bảo vệ cấu hình, đối chiếu trước khi ghi và dùng quy trình phục hồi trên máy thay thế. Định danh không thay quyền xác thực, mốc phục hồi hoặc kiểm tra phiên bản. Xem CAT-08 và OPS-05/07/09.
