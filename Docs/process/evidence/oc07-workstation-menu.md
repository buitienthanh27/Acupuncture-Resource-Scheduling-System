# OC-07 · Menu tài khoản và rời máy

27/12/2026 · Phạm vi 4.22, 7.24, 7.33 · POS-14-S1, LAN-03-S4. Điều chỉnh giao diện đã có trên `/worklist`. Giữ nguyên API, kiểm quyền, giao dịch và cách chống ghi lặp. Tài liệu này thay hướng dẫn vị trí nút trong các bộ ảnh cũ.

## Xem trên máy

Mở ClinicFlow-OC07-menu-6-vi-tri.html, chọn ảnh và kích thước. Bấm ảnh để xem đúng điểm ảnh. Ảnh Chrome 159 trên dữ liệu giả, 1440×900, 1024×768, 390×844 và 320×680. Các lượt thử độc lập có thể khác giường. Không đưa ảnh vào Git.

| Ảnh | Cách thử và điều kiện | Kết quả thực tế |
| --- | --- | --- |
| 01–02 | KTV được giao hai pha cùng giường, đang làm Cứu trong pha máy. Mở Đăng xuất rồi Ở lại. | Chỉ Cứu có thể được xác nhận. Hai đồng hồ giữ mốc ban đầu. Nút … vẫn mở báo sự cố. |
| 03–05 | Đăng xuất khi đang thiết lập. Chọn Chỉ đăng xuất hoặc chọn hoàn tất sớm. | Thoát riêng giữ nguyên bước. Lý do chỉ hiện khi chọn hoàn tất sớm. Cấm gửi lý do trắng. Nếu có nhiều bước hợp lệ phải chọn đúng một bước. |
| 06–09 | Sửa ở trạm khác, mất phản hồi trước và sau khi ghi, lỗi thu hồi phiên. | Khóa xác nhận cũ, cho thoát riêng. Che dữ liệu, chỉ người gốc đối chiếu được. Lỗi thu hồi hoàn tác. Khi đã ghi, không cho gửi lại. |
| 10 | Bàn khám có nháp. Chọn Đăng xuất rồi Tiếp tục nhập. Thử cả Đổi mật khẩu rồi hủy chuyển. | Một hộp thoại cho quyết định bỏ nháp khi đăng xuất. Hủy giữ căn cứ và đúng lượt. |
| 11–16 | Tiếp nhận, Bàn khám, Điều phối, Hướng dẫn, KTV và Hồ sơ. Chạm tên, nhấn Enter, mũi tên, Escape, chạm ngoài và thử hủy đăng xuất. | Mở cùng menu, giữ trang, trả focus khi dùng Escape. Chỉ có vị trí khác được cấp. Nhập lịch sử phụ thuộc quyền Q74. Có đúng một nút Đăng xuất ở đầu trang. |

## Đếm thao tác

Tính từ lượt đã mở, không tính nhập liệu và chọn khi có nhiều bước. Đây là số lần kích hoạt điều khiển, chưa đo thời gian tại quầy.

| Thao tác | Trước | Sau |
| --- | ---: | ---: |
| Hoàn tất đúng giờ và tiếp tục làm việc | 1 | 1 |
| Chỉ đăng xuất khi không có nháp | 2 | 2 |
| Hoàn tất đúng giờ và đăng xuất | 2 | 2 |
| Bỏ nháp Bàn khám và đăng xuất | 3 | 2 |
| Hoàn tất trước giờ rồi đăng xuất | 2 | 3 |
| Đổi vị trí trên desktop | 1 | 2 |

Hai thao tác thêm một bước nhằm tránh hiển thị ô lý do cho người chỉ rời máy và tránh chuyển nhầm vị trí. Không tự xác nhận theo đồng hồ. Đề nghị quan sát tần suất đổi vị trí và hoàn tất sớm tại G2 trước khi thêm phím tắt.

## Kiểm thử và giới hạn

- [Kiểm giao diện](../../../tests/frontend/clinical-work.test.tsx) cùng bộ kiểm chung đạt 506/506, PostgreSQL 18 đạt 174/174. Lint, kiểm chiều import, TypeScript, web:build đạt. Vite còn cảnh báo chỉ thị use client và gói chính 695,75 kB trước gzip.
- [Sáu vị trí](../../../scripts/oc07-account-menu-smoke.mjs), [máy chung](../../../scripts/demo/shared-exit.mjs), [nháp bác sĩ](../../../scripts/demo/template-scopes.mjs), [hai pha và bàn giao](../../../scripts/oc07-clinical-smoke.mjs), system-smoke, web-access-smoke và oc07-history-smoke đều đạt. Bài thử máy chung từng thao tác trước khi đọc xong phiên bản mới, đã đổi sang chờ bước thực sự khả dụng. Lượt đầu xuyên suốt bị gián đoạn khi mở Hồ sơ trong khi có bản dựng khác. Chạy lại trên một bản dựng đã đạt tới ghi ra viện.
- Chỉ kiểm trình duyệt trên cùng máy, có mô phỏng cảm ứng và giảm chuyển động. Chưa kiểm hai thiết bị độc lập, đường truyền thật hoặc hành vi người dùng tại phòng khám. Chưa đánh dấu 6.11 hay 8.16.

## Đối chiếu

[Bản trích 5, 25:00–26:40 và 36:35–37:30](../../requirements/oc07-2026-12-22/5.md) nêu nhu cầu thao tác nhanh trên điện thoại. [Q27A](../../requirements/oc07-decisions.md#hồ-sơ-và-máy-dùng-chung) và quyết định duyệt lần này xác định cách rời máy. Đối chiếu [Điều 52 Thông tư 32/2023/TT-BYT](https://trungtamytekhanhson.khanhhoa.gov.vn/wp-content/uploads/2024/01/Th%C3%B4ng-t%C6%B0-32-2023-TT-BYT.pdf#page=45) và [Luật Bảo vệ dữ liệu cá nhân](https://vanban.chinhphu.vn/?classid=1&docid=214590&pageid=27160) về ghi nhận và bảo vệ dữ liệu. Vị trí nút là lựa chọn UX của phòng khám. Giữ người thực hiện và giờ ghi nhận thực tế. Bước tiếp theo theo kế hoạch là 4.41.
