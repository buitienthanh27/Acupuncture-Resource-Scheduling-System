# OC-07 · 7.49 · Đối chiếu và ghi thay

27/12/2026 · Nền `4be3c9c` · [POS-18-S5 và POS-14-S5](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) · Web và PostgreSQL 18 cục bộ, dữ liệu giả.

## Căn cứ

- [Tệp 5](../../requirements/oc07-2026-12-22/5.md) tại 12:25–15:00 tách giờ xảy ra và giờ nhập. Tại 26:40–28:15 và 55:00–59:00, khách cần sao chép thủ công, đối chiếu và xử lý khi người thực hiện quên bấm. Dùng [W6B, W9](../../requirements/oc07-web-review.md), [D11](../../requirements/oc07-brd-review.md), [Q41A](../../requirements/oc07-decisions.md).
- [Tệp 7](../../requirements/oc07-2026-12-22/7.md) tại 01:15–05:00 và [kiểm chỉ định](oc07-order-revisions.md) làm căn cứ phân biệt chỉ định trước với lựa chọn cho buổi này. Nhắc rà nhóm theo W3A không tự đổi chẩn đoán.
- [Điều 52 Thông tư 32/2023/TT-BYT](https://trungtamytekhanhson.khanhhoa.gov.vn/wp-content/uploads/2024/01/Th%C3%B4ng-t%C6%B0-32-2023-TT-BYT.pdf#page=45) yêu cầu thể hiện thời gian và người ghi. [Quy trình Điện châm của Bộ Y tế](https://bvyhctpy.yte.daklak.gov.vn/wp-content/uploads/2026/07/Quyet-dinh-486.2026-cua-BYT-dien-cham.pdf#page=5) được đối chiếu về hồ sơ và chỉ định. W9 là biên nhận nội bộ. Ghi thay theo W6B không cho phép ký thay bác sĩ.

## Review trên Chrome

Mở `ClinicFlow-OC07-749-review.html` trong thư mục bàn giao cục bộ. Chọn tình huống và kích thước. Dùng phím trái, phải để chuyển ảnh. 34 tình huống × 4 cỡ màn gồm 1440×900, 1024×768, 390×844 và 320×680. Đã kiểm giải mã 136 PNG và kích thước gốc bản điện thoại. Ảnh lấy từ ứng dụng chạy thật. Trường hợp 403 là kiểm thử từ chối chủ động.

| Ảnh | Mở và thao tác | Mong đợi và đã kiểm |
|---|---|---|
| 01–06 | Hồ sơ → người được giao → Sao chép dữ liệu | Thẻ người bệnh, ngày, trường được đọc. Chặn clipboard bằng chính sách Chrome, chọn sẵn giá trị. Chép và hủy để lại 0 biên nhận. Ngắt phản hồi sau ghi rồi kiểm lại có đúng 3 biên nhận. |
| 07–12 | Đính chính, mở lại và chọn ngày | Đổi KTV hoặc giờ chỉ mở lại trường liên quan. Chuyển ngày buộc kiểm ngày cũ, ngày mới 0/3. Chỉ đọc không có nút ghi. Thu hồi khi đang xác nhận trả 403, ẩn trường, vẫn đúng 4 biên nhận. |
| 13–15 | Hồ sơ → đối chiếu thực hiện | Ưu tiên dữ liệu khác biệt, đếm phiếu, thu gọn thông tin đợt. Giữ yêu cầu kiểm trước và sau ra viện. Đợt dừng sớm ghi rõ kết quả, không dùng thước tiến độ đang chạy. |
| 16–22 | Điều phối → chi tiết giường → ghi thay | Thiếu quyền bị chặn. Hai căn cứ hiển thị riêng người làm, người ghi, giờ và lý do. Gửi lặp chỉ có một nhật ký. Không phát sinh biên nhận W9. Giường giữ đến khi xác nhận vệ sinh, phân biệt chờ trả và đang vệ sinh theo mốc thực. |
| 23–27 | Bàn khám ↔ Hồ sơ → yêu cầu theo sổ | Kiểm thiếu căn cứ, trả bác sĩ, tóm tắt thay đổi. Ký một buổi hoặc đến hết đợt dùng hai hộp xác nhận khác nhau. Kiểm chỉ định có hiệu lực ở buổi sau. |
| 28–31 | Bàn khám → rà nhóm | Thu gọn thanh công cụ. Xác nhận giữ hoặc đổi nhóm theo lựa chọn đã nhập. Khi thiếu mốc, không suy ngày. Đã kiểm hai bác sĩ chia quyền và cạnh tranh duyệt. |
| 32–34 | Hệ thống → cấu hình, lịch và nhật ký | Xem cấu hình mới nhất khi xung đột 409, hủy tải lại vẫn giữ nháp. Mở ca riêng nhận 0730 thành 07:30, chặn 2499. Nhật ký cấu hình mặc định chỉ hiện khác biệt. Đổi bộ lọc không hỏi bỏ nháp. |

## Bằng chứng kỹ thuật

- Node 24.21.0, Chrome 159.0.8154.113. `npm run lint`, `npm run typecheck`, `npm run web:build` đạt. `npm test` đạt 499/499. `npm run test:pg` đạt 172/172 trên cụm thử cổng 55441. [Test giao diện](../../../tests/frontend/legacy-entry.test.tsx) giả lập clipboard thành công, hủy lần đọc cũ, nhận nhầm lượt và giữ lỗi qua cập nhật nền.
- Chạy [clinical smoke](../../../scripts/oc07-clinical-smoke.mjs) với `--record-recheck` riêng, thêm `--legacy-entry` và `--legacy-entry --midnight`. Chạy `--proxy-completion` riêng, thêm `--observed` và `--guide-proxy`. Kịch bản Hướng dẫn đăng nhập Chrome, kiểm API trong phiên, từ chối 403, đổi quyền làm hết phiên, đăng nhập lại rồi gửi cùng khóa hai lần được một nhật ký. Không bổ sung nút ghi thay mới cho Hướng dẫn.
- Kiểm `--book-draft` riêng và với `--course`, `--category-review` riêng và với `--change-category`, `--unknown-category`, `--split-review`. Chạy [system smoke](../../../scripts/system-smoke.mjs) cho lịch và nhật ký. Không ghi dữ liệu người bệnh vào clipboard hệ điều hành trong test.
- Đo riêng truy vấn trạng thái làm sạch bằng `EXPLAIN (ANALYZE, BUFFERS)` trên bảng tạm 200.000 dòng đã giải phóng và 9 dòng hoạt động. So sánh có và không có điều kiện ACTIVE. Hai bản trả cùng 9 dòng, ba dòng mỗi trạng thái. Từ 32.256 khối local đọc xuống 17 trúng và 1 đọc với `idx_reservations_active_lookup` có sẵn. Kích thước chỉ mục tạm 16 KiB. Không thêm chỉ mục hay chi phí ghi. Đây là đo riêng phần đọc trên dữ liệu giả, không dự báo tốc độ toàn trang.

## Phạm vi duyệt

Xem độ rõ của các quyết định, từng trường nhập và thao tác trên di động. [Khung UI](../../design/frontend.md#khung-chọn-component) áp dụng mẫu phản hồi tại nút của beUI và Arc UI. Chưa đo thời gian nhận biết với nhân viên thật. Chrome giả lập kích thước và cảm ứng, chưa thử thiết bị tại phòng khám. Chính sách thử chỉ cấp ba trường cho một đối tượng giả. Chờ mẫu đã ẩn danh và ma trận trường đích tại 1.20, 8.15 trước khi mở W9 thực tế. Không có tự động đồng bộ hay xác minh phần mềm cũ đã nhận. Đầu việc độc lập đề xuất tiếp theo là 5.25, kiểm giao đồng thời và chuyển pha.
