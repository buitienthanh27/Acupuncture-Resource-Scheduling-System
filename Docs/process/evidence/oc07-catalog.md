# OC-07 · Kiểm danh mục trên website thử

Ngày 23/12/2026, trên main tại `e9f2b2c` kèm các thay đổi cục bộ. Windows, Node 24.21.0, PostgreSQL 18, Chromium 159. Chỉ dùng dữ liệu giả, schema thử tách riêng mỗi lần chạy. Xem [phạm vi và giới hạn](../../requirements/oc07-catalog.md), [POS-25](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) và [bài thử](../../../scripts/catalog-smoke.mjs).

| Việc | Bằng chứng và kết quả |
|---|---|
| 0.6 | Áp dụng 065 và 066, đọc được trạm cũ. Tạo, sửa, xóa và tạo lại mục thử. Đổi tên phòng giữ giường. Chặn xóa phòng có trạm, nhóm còn bệnh hoặc lịch sử mẫu. Quyền DELETE chỉ cấp cho vai trò của schema thử khớp tên, kiểm lại tại lệnh xóa |
| 0.7 | Owner tạo và đổi mẫu từ 10 sang 12 buổi, xem hai phiên bản rồi ngừng. Kiểm mã trùng, tên trùng trong nhóm, nhóm thiếu, thủ thuật không hợp lệ, ghi từ bản cũ, gửi lại cùng khóa và từ chối Leader ghi. Mẫu không tự ký y lệnh |
| 0.8 | Tìm “moi co” trả nhóm Cổ cùng Đau cổ và Mỏi cổ. Thêm, đổi, hủy và xác nhận xóa trên giao diện. Kiểm toast không che nút, Escape, trả focus và giảm chuyển động. Thử khung 1440×900, 1024×768, 390×844 và 320×700. Kiểm thanh tiêu đề, tràn ngang, ngăn sửa mẫu và danh sách phòng |
| 0.9 | CAT-02 kiểm máy gắn, máy bận, lệnh cập nhật, lý do và xác nhận ngừng. Trình duyệt thử thêm máy, sửa tên, ngừng dùng và ẩn thao tác sửa sau ngừng |

## Giao diện dùng chung

Danh mục và Nguồn lực dùng vùng toast của Hệ thống sau khi ghi và tải lại thành công. Giữ thông báo cần đối chiếu trong vùng làm việc. Dùng lại Panel, Confirmation và các token màu, thời gian, giảm chuyển động. Giữ nền đặc cho vùng đọc và nhập. Ở chiều rộng 390 px đã thấy toast che nút thêm bệnh, đã dành chỗ ở mép dưới và kiểm tra lại vùng thao tác cùng mục đang chọn ở 320 và 390 px. Toast, nút và ngăn chi tiết đã có trong dự án nên không cần thêm bản React Bits hay phụ thuộc mới.

## Kiểm thử cục bộ

- `npm run typecheck`, `npm run lint` và `npm test` đạt. 378 bài unit, HTTP và frontend.
- `node --env-file=.env scripts/test-pg.mjs` đạt 144/144. Bộ này kiểm hồi quy. Kiểm 065 và 066 riêng bằng web thử.
- `npm run web:build`, sau đó `node --env-file=.env scripts/catalog-smoke.mjs` và `node --env-file=.env scripts/web-smoke.mjs` đạt. Bộ web chung kiểm 21 trang. Vite còn cảnh báo về chỉ thị `use client` của React Router. Có thể chạy riêng danh mục bằng `npm run test:catalog`.
- `node --env-file=.env scripts/system-layout-smoke.mjs` đạt 18 màn hình Hệ thống × 21 kích thước, gồm điều hướng cảm ứng mô phỏng, xoay và bỏ nháp. `node --env-file=.env scripts/system-smoke.mjs` đạt kiểm phân quyền, thu hồi phiên, SSE và lịch. Các số này thuộc bộ Hệ thống, danh mục có bài kiểm riêng.
- Lần chạy đồng thời có timeout trình duyệt và 4 ca PostgreSQL lỗi. Chạy lại tuần tự giữ nguyên các giới hạn thời gian, cả ba bộ đều đạt. Đã sửa bộ chọn của kiểm thử đổi tên phòng để đối chiếu chữ đang hiển thị và giường sau lọc, tránh bắt nhầm option ẩn.

## Ranh giới tại thời điểm kiểm 0.6–0.9

Phần dưới mô tả mốc trước 2.30. Xem [kết quả kiểm lại chồng pha](oc07-overlap.md) cho trạng thái mới.

[POS-29-S11](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md#scenario-pos-29-s11-cùng-người-vừa-giám-sát-vừa-thực-hiện) yêu cầu ưu tiên một người đủ điều kiện kiêm giám sát và làm pha trực tiếp trên cùng bệnh nhân, cùng giường khi kết quả tương đương. [Bộ sinh lịch](../../../src/backend/domain/scheduling/generate.ts) đang loại phương án này. [Kiểm lịch](../../../src/backend/domain/scheduling/validate.ts) trả `INVALID_OVERLAP`. [Bài thử POS-29-S2](../../../tests/unit/oc07-overlap.test.ts) hiện còn khẳng định cần hai người khi chồng pha. Kết quả hồi quy đạt chỉ xác nhận hành vi cũ. Giữ mở việc 2.30, 5.27 và 7.51. CRUD nhóm bệnh chưa bật kết hợp theo loại chính hay tự cấp quyền kiêm nhiệm.

Chưa kiểm zoom 200% và tương phản trên từng điều khiển, chưa thử trên VPS, thiết bị cảm ứng thật, dữ liệu cơ sở hoặc UAT. Chưa nối chẩn đoán chính/kèm trên lượt khám với danh mục mới. Tính công và vật tư tiếp tục để sau.
