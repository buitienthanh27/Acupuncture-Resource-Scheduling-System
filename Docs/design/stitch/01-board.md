# 01 · Sơ đồ giường và hàng chờ

**Mẫu tham khảo hướng B. Chưa đến lượt thiết kế.** Mẫu này chỉ bao phủ màn hình chính /board ở chế độ Gợi ý. [Quy trình thiết kế](README.md) · [Yêu cầu màn hình](../../architecture/04-frontend-lld.md#3-dashboard-trung-tâm)

## Dùng trong Google Stitch

Đính kèm [ảnh mẫu](01-board-reference.png), sau đó dán toàn bộ [prompt dạng văn bản](01-board-prompt.txt). Tạo bản 1440 × 900 trước. Dùng các yêu cầu chỉnh tiếp bên dưới trên cùng bản thiết kế để kiểm tra kích thước nhỏ và trạng thái khác.

![Sơ đồ chín giường nhìn từ trên xuống. Thanh Bình và G05 đang được chọn, hàng chờ ở bên phải.](01-board-reference.png)

Ảnh minh họa phong cách. Prompt bổ sung các chi tiết cần cho vận hành, đặc biệt là mốc ngừng nhận, phân biệt G04 với giường đang làm, lý do Minh An phải chờ và số liệu dự báo. Mã G01–G09 minh họa cấu hình ban đầu. Sơ đồ không áp đặt giới hạn chín giường hay giả định vị trí vật lý của phòng khám.

## Các yêu cầu chỉnh tiếp

### Màn hình nhỏ

> Tạo biến thể 1024 × 768 từ thiết kế vừa rồi. Giữ sơ đồ 3 × 3 và thứ tự giường. Thu nhỏ phần minh họa và tiêu đề trước khi giảm thông tin. Thu thanh điều hướng, giữ cảnh báo G01, ngừng nhận 11:10 và đề xuất Thanh Bình → G05 trong tầm nhìn. Cho hàng chờ cuộn độc lập, giữ hành động Xem gợi ý dễ thấy. Có thể thay vùng hàng chờ bằng chi tiết khi chọn một giường, có nút quay lại đúng dòng đã chọn. Giữ vùng bấm 48 px và trạng thái focus. Không cuộn ngang toàn màn hình.

### Cập nhật làm gợi ý thay đổi

> Giữ nguyên vị trí các giường, đang chọn Thanh Bình. G05 vừa chuyển sang Đã giữ cho lượt khác. Vùng gợi ý vẫn giữ tên Thanh Bình, hiện “G05 vừa được giữ. Vui lòng xem gợi ý mới.”, không cho xác nhận gợi ý cũ. Dự báo ghi “Đang cập nhật”. Thiết kế thêm trạng thái “Chưa đủ dữ liệu” thay cho số chưa tính được. Giữ focus ở vị trí xử lý và không tự chọn bệnh nhân kế tiếp.

### Đến giờ ngừng nhận

> Cùng màn hình lúc 11:10, chưa có gia hạn. Đổi trạng thái thành “Đã ngừng nhận”, chỉ rõ mốc kết thúc 11:30. Vẫn hiển thị người đang chờ, các bước đang chạy và việc vệ sinh. Giữ lối xử lý khách chưa kịp ca. Người có quyền thấy lối “Gia hạn nhận” riêng. Không tự gán, hủy, dừng điều trị hay trả giường do đổi trạng thái nhận.

## Rà soát khi nhận thiết kế

- Chỉ nhìn lướt có thấy ngay G01 quá hạn, G04 chưa bắt đầu, G05 mới được đề xuất và G09 còn chờ xác nhận không?
- Người trực có thể giải thích vì sao Minh An đứng đầu, Thanh Bình được gợi ý và Mai được chọn không? Cảnh báo có phân biệt với phút chờ bình thường không?
- Xem gợi ý có tách biệt với xác nhận phân giường và bắt đầu thủ thuật không? Có biết đang tác động tới lượt nào khi danh sách thay đổi không?
- Có đủ bốn số dự báo cùng giả định, phân biệt số 0 với chưa đủ dữ liệu, giữ đúng giờ ngừng nhận và kế hoạch kịp vệ sinh trong ca không?

Đối chiếu [DSP-05/07/10/12/13/14](../../../openspec/changes/introduce-configurable-automatic-dispatch/specs/configurable-automatic-dispatch/spec.md), [EXE-01/02/03](../../../openspec/changes/build-station-dashboard-and-execution-workflow/specs/station-dashboard-and-execution/spec.md) và [kiểm tra giao diện tại quầy](../../architecture/07-desktop-ui-review.md). Phần duyệt gợi ý, đổi chế độ, chuyển giường, ngoại lệ và xác nhận vệ sinh sẽ có prompt và mẫu riêng trước khi triển khai.
