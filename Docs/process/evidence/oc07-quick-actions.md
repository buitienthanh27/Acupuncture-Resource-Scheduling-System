# OC-07 · Thao tác nhanh ở bảy module

27/12/2026 · Sau mốc Git `e5e1b45`. Chỉnh các danh sách, bộ lọc và đường mở chi tiết trên giao diện đang dùng. Không đổi đường dẫn, hợp đồng API, quyền, lịch thực hiện, thao tác xác nhận hoặc cách tính báo cáo.

## Đối chiếu và phạm vi

- [Tệp 5, ngày 22/12](../../requirements/oc07-2026-12-22/5.md), 25:00–26:40, 36:35–37:30 và 53:50–56:10. Khách cần thao tác nhanh trên điện thoại và vẫn biết ai đã thực hiện. Không gộp thao tác xem với xác nhận đã làm. [Tiếp nhận BN01, BN09](../../requirements/oc07-patient-review.md) tách tra cứu khỏi xác nhận có mặt.
- [Thông tư 32/2023/TT-BYT, Điều 52](https://trungtamytekhanhson.khanhhoa.gov.vn/wp-content/uploads/2024/01/Th%C3%B4ng-t%C6%B0-32-2023-TT-BYT.pdf#page=45) và [Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15](https://vanban.chinhphu.vn/?pageid=27160&docid=214590) là căn cứ đối chiếu về ghi nhận và dữ liệu. Không thay người ghi, giờ ghi hay mở rộng danh sách được xem. Phím tắt và vị trí nút là lựa chọn giao diện của dự án.
- Các số bước dưới đây đếm từ lúc đã thấy đối tượng cần xử lý. Chưa đo thời gian tại phòng khám. Chỉ dùng người và lượt giả trên schema PostgreSQL 18 riêng.

## Màn hình để duyệt

Trong `ClinicFlow-OC07-7-module.html`, chọn tình huống, chọn độ phân giải rồi bấm ảnh để xem 100%. Có 36 ảnh PNG từ bản web chạy trong Chrome 159. Mỗi tình huống có 1440×900, 1024×768, 390×844 và 320×680. Tệp nằm ngoài Git.

| Ảnh | Cách mở và đối tượng | Trước | Kết quả quan sát |
| --- | --- | --- | --- |
| 01 | Điều phối → Hàng chờ, lượt chưa chọn | Chọn dòng rồi mở chi tiết | Một chạm mũi tên mở đúng lượt. Chạm vào tên vẫn xem phương án. Chưa phân giường. |
| 02 | Tiếp nhận → Tìm bệnh nhân, có quyền xem và đã có lượt | Mở hồ sơ rồi mở lượt | Một chạm **Mở lượt** đến lượt đang có. **Mở hồ sơ** vẫn độc lập. Không hiện phân trang khi chỉ có một trang. |
| 03 | Bác sĩ → Bàn khám, hai việc được giao | Dò danh sách bằng mắt | Gõ tên không dấu hoặc mã để lọc, chỉ còn một kết quả thì Enter mở lượt. KTV dùng chung thành phần, có một việc thì không hiện ô tìm. Ảnh là Bàn khám, bộ kiểm thử thành phần chạy cả hai vị trí. |
| 04–05 | Hồ sơ → Hồ sơ được giao | Phải bỏ từng điều kiện nếu còn kết quả | **Xóa lọc** một lần trả lại danh sách của mình, giữ hồ sơ đang mở. Người chỉ có quyền hoàn thiện chưa thể ghi ra viện. |
| 06 | Báo cáo → Báo cáo ngày | Nhập ngày rồi xem trước, trên điện thoại còn phải mở bộ lọc | Một lần chọn ngày trước, sau hoặc hôm nay theo giờ Việt Nam. Giữ bộ lọc đã áp dụng, về trang một. Khi thay bộ lọc chưa áp dụng, khóa chuyển nhanh và lưu Excel. |
| 07 | Danh mục → Thủ thuật, Gói, Mã bệnh, Chính sách | Xóa từ khóa, đổi trạng thái riêng | Một lần xóa cả hai khi đang lọc trạng thái. Enter chỉ xem chi tiết phiên bản. Bệnh và mẫu cũng hỗ trợ phím chọn nhóm. |
| 08 | Nguồn lực → Nhân viên | Tối đa ba lần bỏ từng điều kiện | Một lần xóa mã hoặc tên, chức danh và trạng thái trực. Enter chỉ xem nhân viên, không bật đi làm. Bốn tab nguồn lực vừa màn hình hẹp. |
| 09 | Hệ thống → Tài khoản, Mẫu phân quyền | Xóa từng điều kiện rồi tìm lại | Xóa lọc tài khoản về trang đầu. Đặt lại mẫu về **Đang dùng**. Phím tắt không cấp quyền, khóa tài khoản hay thu hồi phiên. |

## Kiểm thử và giới hạn

- `npm test` đạt 510/510 trên 76 tệp. [Bốn kiểm thử mới](../../../tests/frontend/quick-actions.test.tsx) gồm tên trùng, tìm không dấu, mũi tên, phím bổ trợ, gõ tiếng Việt, giữ phím, danh sách chưa đủ trang, mất lượt và đang ghi. `npm run test:pg` đạt 174/174 trên 57 tệp.
- [Kịch bản Chrome](../../../scripts/oc07-quick-actions-smoke.mjs) chạy với `--headed` và biến `CLINICFLOW_SHOTS` trỏ tới thư mục thử. Xác nhận mã người bệnh sau khi mở, không chọn khi có nhiều kết quả, không lộ hồ sơ của người khác, quay về ngày ban đầu, không tự xuất, khôi phục tiêu điểm với bàn phím và không gọi ô nhập sau khi chạm đặt lại. Giả lập chạm và giảm chuyển động ở 320 px. Chưa thử điện thoại vật lý hay bàn phím ảo của từng hệ điều hành.
- Chạy lại `web-smoke` 21 trang, `system-smoke`, `catalog-smoke`, menu sáu vị trí, POS-07/08/09/19, POS-15-S4, Điều phối 10 lượt và bố cục 9 giường. Bốn màn ngang từ 1024×768 đến 1920×1080 đủ 3×3, điện thoại cuộn dọc. Không suy rộng kết quả điều hướng thành kiểm thử mọi lệnh trên mọi trang.
- Giữ bước xác nhận có mặt, đo, ký, phân, hoàn tất, bàn giao, đính chính và thay quyền. Đợt này chỉ tinh giản thao tác tìm, xem, đặt lại và chuyển ngày. Mục 4.41 vẫn mở. Bước tiếp là POS-30-S1 và POS-30-S2, kiểm người nhận khi tắt phòng riêng và nhắc việc tồn đúng người, không tự chốt.
