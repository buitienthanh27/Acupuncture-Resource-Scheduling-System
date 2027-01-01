# OC-07 · Tiếp nhận qua QR và ảnh căn cước tùy chọn

Cập nhật sau lần kiểm này · [G3 chốt 1.17A và 5.14A](oc07-g3-values-identity.md). ADR-0005 đã được duyệt, đợt đầu tắt ảnh thật. Giữ nguyên kết quả tại thời điểm thử dưới đây.

01/01/2027 · Kiểm tại máy trên mã sau `e978236`. Dữ liệu giả và đầu đọc bàn phím mô phỏng. 7.36 kiểm giao diện. 5.14 kiểm kỹ thuật, còn chờ G3.

## Căn cứ và giới hạn

[Trao đổi 1, 00:40–01:40](../../requirements/oc07-2026-12-22/1.md) tách đọc dữ liệu và giữ ảnh. [Trao đổi 6, 10:55–12:20](../../requirements/oc07-2026-12-22/6.md) yêu cầu tìm lại người cũ, giảm gõ ở quầy. Áp dụng BN10A, POS-17-S1–S4 và công tắc QR hiện có. Qua [Thông tư 16/2024/TT-BCA, trang 4–5](https://congbao.chinhphu.vn/tai-ve-van-ban-so-16-2024-tt-bca-42001-50372?format=pdf#page=4), cần phân biệt mã trên thẻ với giao thức đầu đọc. Chuỗi bảy phần ngăn bởi dấu `|` là quy ước mô phỏng ở đây. Cần kiểm mẫu đã ẩn danh từ thiết bị đích. [Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15](https://vanban.chinhphu.vn/?docid=214590&pageid=27160) là căn cứ rà soát trước G3. Khả năng đọc thẻ không tự cho phép lưu ảnh.

## Kiểm trực tiếp

Trên môi trường thử PostgreSQL 18 riêng, chạy `npm run test:identity-ui` để mở Chrome. Kịch bản tạo dữ liệu và giới hạn giả, chỉ gắn quyền ảnh cho quầy thử trên một hồ sơ. Ảnh ở `tmp/oc07-identity-ui` hoặc thư mục `CLINICFLOW_SHOTS` của lần chạy. Mở web thông thường không nạp chính sách ảnh này.

| Màn hình | Thao tác kiểm | Kết quả |
| --- | --- | --- |
| Hệ thống → Cấu hình nghiệp vụ | Tắt Quét QR căn cước và thử yêu cầu từ cấu hình cũ | Máy chủ từ chối quét khi tắt. Phiên bản sai lúc bật trả 409. Tìm và nhập tay vẫn hoạt động. |
| Bệnh nhân → Tiếp nhận | Bấm Quét QR, quét lỗi hoặc chọn Nhập tay | Con trỏ vào ô đọc. Xóa chuỗi lỗi, cho thử lại hoặc nhập tay. Không cần kết nối máy quét để nhập tay. |
| Hồ sơ mới | Quét mã chưa có, nhấn Enter lần nữa, hủy | Chỉ điền họ tên, ngày sinh và số. Không gửi chuỗi thô, địa chỉ hay ngày cấp. Không tự tạo, mở lượt hoặc gộp. |
| Đối chiếu | Trùng số, thử khớp và lệch cả họ tên lẫn ngày sinh | Chỉ rõ hai khác biệt. Chặn tạo trùng, yêu cầu xác minh trước khi chọn người cũ. Đính chính vẫn theo quyền và lý do riêng. |
| Hồ sơ → Ảnh căn cước | Chọn tệp, thêm, xem nhỏ rồi lớn, thay và xóa | Loại tệp không hợp lệ bị chặn. Hai kích thước 160 và 480 px cần cả quyền xem ảnh và xem đủ số. Thêm, thay, xóa và xem lịch sử là bốn quyền độc lập. |
| Thu hồi | Bỏ quyền xem khi đang xem và ngay trước khi mở | Kiểm lại khi đang mở theo nhịp 5 giây. Bỏ ảnh đang hiển thị, yêu cầu đọc mới bị từ chối 403. Chỉ quyền lịch sử không xem được ảnh. |
| Xóa | Để trống lý do rồi nhập lý do, xác nhận | Khi thiếu lý do nút bị khóa. Xóa cả hai kích thước, giữ phiên bản và lịch sử. Kiểm lại đúng người, số, số hồ sơ và số lượt như lúc đầu. |

## Dữ liệu và hồi quy

Kết quả 01/01/2027 trên PostgreSQL 18 và Chrome. Bộ test thường đạt 673/673 trong 91 tệp. Hai bộ tích hợp `oc07-web-access` và `operational-kpis` đạt 64/64. Chạy thêm `oc07-service-values.mjs` để kiểm hồi quy công tắc giá, quyền và tải tệp. Dựng web, kiểm kiểu, ESLint và ranh giới kiến trúc đạt. Kiểm ảnh trên API chạy lại sau khi bổ sung trường hợp sai trạm.

Bộ ảnh kiểm trực tiếp `tmp/ClinicFlow-OC07-736-514-review.html` chứa 28 ảnh của 16 tình huống. Kiểm toàn luồng ở 1440 × 900. Ở 1024 × 768, 390 × 844 và 320 × 680 kiểm quầy, ô quét, bảng sai lệch và lịch sử. Không có tràn ngang trang hay hộp thoại trong các ảnh. Dùng Chrome giả lập chiều rộng, chưa thử đầu đọc thật, camera hoặc điện thoại vật lý.

- `npm run test:web-schema` tạo mới và nâng cấp, kiểm đủ 62 bảng, đối chiếu 26 bảng cũ. Tại ranh giới 096 → 097 đã đặt một số giả, kiểm cả hai bảng mới rỗng và quyền SQL. Quay lui 097 và áp dụng lại vẫn giữ số trên đúng hồ sơ. Không sửa migration đã ký dấu kiểm.
- `npm run test:patient-images` kiểm hai phiên ghi cùng lúc chỉ một lần thành công, sai người và trạm, thiếu chính sách, thu quyền trong lúc xử lý, ảnh hết hạn, từ chối phiên phục hồi chưa đối chiếu và rollback khi ghi nhật ký lỗi. Nhật ký và SSE không mang ảnh hay số đầy đủ trong các ca thử. Xem thêm [kiểm phục hồi ảnh và giá](oc07-image-restore-values.md).
- Không tự cấp quyền khi đăng nhập, không hạ chính sách bảo mật nội dung để hiện ảnh. Ảnh xử lý trong bộ nhớ, không ghi bộ nhớ bền của trình duyệt. Hết hạn chặn đọc và thay. Xóa ở bản đang dùng vẫn cần quyền xóa và lý do.
- **Trước khi dùng thật** cần xác nhận đầu đọc, phạm vi từng quyền, căn cứ lưu, thời hạn và xử lý xóa trên bản sao lưu. Chưa bật lưu ảnh thật hoặc cấp quyền trên VPS. Không suy ra đã xóa khỏi bản sao từ thao tác xóa ở quầy.
