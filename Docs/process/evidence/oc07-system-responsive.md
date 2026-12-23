# OC-07 · Hệ thống trên điện thoại, máy tính bảng và máy tính

23/12/2026 · Windows, main `9750a49` và cây làm việc chưa commit. Node.js 24.21.0, PostgreSQL 18 thử trong Docker và Chromium 159.0.8154.113. Dữ liệu giả, schema riêng từng đợt. [Kế hoạch](../../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) · [Kết quả trước đó](oc07-system-ui.md) · [Bản tham khảo Stitch](../../design/stitch/oc07-system-review.md).

## Điều chỉnh và cách kiểm lại

- Trước sửa, ở chiều ngang 390 px bảng tài khoản và phiên rộng thừa 448 px, tab thừa 305 px. Ở 320 px hai bảng thừa 518 px. Trên màn hình hẹp dùng nhãn theo dòng, menu phủ, bộ chọn trang và nút mở bộ lọc nhật ký. Không ẩn thao tác xem chi tiết. Trên máy tính giữ bảng và các tab.
- `npm run test:layout` kiểm 18 trạng thái × 21 kích thước. Gồm đăng nhập, tài khoản, ngăn thêm, xác nhận bỏ nháp, mật khẩu tạm, tạo mẫu, danh sách mẫu, cấu hình, lịch, ca riêng, kỳ, phiên, nhật ký và chi tiết, đổi mật khẩu, chọn vị trí, công việc và đăng xuất. Không chụp mật khẩu tạm.
- Các cỡ là 320×568, 360×740, 390×844, 430×932, 460×800, 461×800, 568×320, 640×360, 760×680, 761×680, 768×1024, 820×1180, 844×390, 920×600, 921×600, 1024×768, 1239×800, 1240×800, 1280×720, 1440×900 và 1920×1080. Đo chiều ngang tài liệu, vùng chứa, bảng, điều hướng, nút và vị trí điều khiển ngăn. Đạt 378/378 trong bộ đo này. Xem ảnh mẫu riêng để kiểm nhãn. Bộ đo không đánh giá mọi ký tự trong select gốc của hệ điều hành.
- Dùng cảm ứng mô phỏng mở menu, chạm ngoài, mở tài khoản, đổi trang, chọn ca riêng, xoay dọc sang ngang, giữ rồi bỏ nháp, thu gọn bộ lọc. Đã kiểm bàn phím, Escape, focus, giảm chuyển động và xác nhận bằng `npm run test:system`.

## Kết quả kiểm chứng

| Phần | Lệnh và kết quả |
|---|---|
| 0.5 | [Bản Windows](oc07-system-preflight-2026-12-23.md) có ba bản sao lưu theo kiểm tra trước. Đã sao lại giá trị khởi động để có thể khôi phục, bỏ đúng giá trị ClinicFlow trong Run của người dùng sau khi đối chiếu đường dẫn chương trình. Kiểm lại 0 lệnh khởi động ClinicFlow, dịch vụ ClinicFlowPG18 vẫn Running. Web chạy độc lập. Chưa khởi động lại Windows hoặc gỡ triệt để. |
| 2.24 | `npm test` đạt 376/376. Kiểm sáu mặc định của 061, tính độc lập, tiếp tục việc đã giao và bốn tổ hợp hiển thị báo cáo và phân bổ ở mức quy tắc. Không tính tiền, không tự cấp quyền. |
| 5.10, 5.11, 6.9 | `tests/integration/oc07-web-access.test.ts` dùng HTTPS cục bộ, CA thử, TLS hai chiều, PostgreSQL và luồng SSE thật. Chứng thư máy chủ sai tên hoặc quá hạn bị từ chối ngay khi kết nối. Trạm chưa duyệt bị chặn. Khi thu hồi A, luồng của A đóng và chứng thư cũ bị từ chối. Chứng thư thay thế chỉ vào sau khi duyệt và đăng nhập lại. Phiên B không đổi. Kiểm rollback sau khi giữ tài nguyên không phát sự kiện, gửi lại thành công chỉ phát một lần. |
| 7.2, 7.3 | `npm run test:reconnect` kiểm sai cơ sở và phiên bản trên API thật của bộ thử. Mô phỏng lỗi thiết bị ở trình duyệt, kiểm không hiện ô đăng nhập, cho kiểm lại và gỡ biểu mẫu khi thu hồi. Kiểm kênh HTTPS có chứng thư riêng bằng PostgreSQL. |
| 7.5, 7.6 | Mất mạng trong lúc sửa mẫu gỡ hộp thoại và bảng khỏi DOM. Kết nối lại cùng phiên trả nháp trong RAM, không tự gửi. Khi quản trị viên khác sửa mẫu, hiển thị bản hiện tại, giữ nội dung đang soạn và khóa lưu. Xóa cookie rồi đăng nhập người khác không thấy nháp. Trường mật khẩu không tham gia. Tải lại tab sẽ bỏ nháp. |
| Hai phiên | `npm run test:system` kiểm phiên kia ẩn Mô phỏng theo SSE, API từ chối việc mới, bên lưu chỉ có một thông báo. Thu hồi phiên khác làm ẩn nội dung mà không cần chuyển focus. Kiểm xung đột khi sửa lịch và trường hợp mất phản hồi. |
| Hồi quy | `npm run test:web` đạt 21 trang, tải lại, nhận bệnh, Excel và đăng xuất. `npm run test:roles` đạt sáu vị trí, đổi vai trò, quyền theo đích danh, luân chuyển token và thu hồi. Các kịch bản trình duyệt chạy bằng `node --env-file=.env scripts/<tên>-smoke.mjs` sau một lần build web. |
| Kiểm mã | `npm run typecheck`, `npm run lint` đạt. Năm tầng, ba miền, 192 tệp. `npm run web:build` thành công, Vite cảnh báo chỉ thị use client trong React Router. |

Lần chạy đồng thời các bộ trình duyệt và PostgreSQL có một timeout POS-07 hai lượt cùng bàn, 5.293 ms so với ngưỡng 5.000 ms. Ca đơn và lần chạy lại 142/142 đều đạt. Sau khi bổ sung hai kiểm thử chứng thư, chạy lại tuần tự `npm run test:pg` đạt **144/144**, `npm test` đạt **376/376**. Giữ nguyên ngưỡng. Không kết luận nguyên nhân chỉ từ thời điểm chạy.

Kiểm lại tài liệu với `openspec validate --all --strict --json --no-interactive`, `openspec schema validate intent-driven --json`, `openspec doctor --json`, `node scripts/check-process.mjs` và `git diff --check`.

### Giới hạn

Chỉ kiểm diện tích hiển thị giả lập trên Chromium. Safari, Firefox, bàn phím ảo trên thiết bị thật và UAT tại cơ sở chưa chạy. Phần quản trị máy, bàn giao và khôi phục Chủ không mở trên trình duyệt trạm. Cổng local không dùng xác thực thiết bị thật. Chưa triển khai VPS, thử Cloudinary, phục hồi hệ thống hay thay đổi dữ liệu thật.

7.40 còn phụ thuộc việc nhập nháp qua Hồ sơ và phần báo cáo đang hoãn. QR và nháp hiện lưu lựa chọn, chưa nối trọn quy trình nghiệp vụ. Các quy tắc về hiển thị tiền chưa đồng nghĩa đã triển khai báo cáo, xuất tệp hoặc phân bổ. Tính công và vật tư tiếp tục tạm hoãn.
