# ClinicFlow · Thiết kế từng chức năng qua Google Stitch

**Đang ở OC-01, chỉ trạng thái kết nối tại máy.** [Prompt Stitch](02-connection-prompt.txt) · [Mẫu tham khảo](02-connection-reference.svg). [Sơ đồ giường](01-board.md) vẫn để tham khảo sau.

Hướng B cho bảng điều phối dùng nền trắng ấm, xanh ngọc đậm, khoảng thở rộng và sơ đồ giường trực quan. Đây là hướng phong cách đã chọn. Bản vẽ chi tiết do chủ dự án tạo trên Stitch và gửi lại. [Quyết định](../../process/records.md#ui-stitch-20261216) · [ARC-09](../../../openspec/specs/architecture-and-development-discipline/spec.md#requirement-arc-09-chủ-dự-án-thiết-kế-từng-giao-diện-trên-google-stitch)

## Cách bàn giao

1. **Trước từng màn hình và chức năng**, người hỗ trợ đối chiếu [luồng và quyền](../../architecture/04-frontend-lld.md) với OpenSpec. Gửi chủ dự án prompt dán được vào Stitch, phong cách cụ thể và mẫu trực quan chuyên nghiệp với dữ liệu giả. Kèm điểm bắt đầu, kết quả mong đợi, trạng thái cần thiết kế và điều cần tránh. Không tải hồ sơ, tệp nghiệp vụ hay ảnh quầy thật lên dịch vụ ngoài.
2. **Chủ dự án tạo thiết kế** và gửi lại ảnh, liên kết hoặc tệp xuất từ Stitch. Ghi phiên bản và phạm vi trong bảng bên dưới. Nếu một thiết kế bao phủ nhiều trạng thái, ghi rõ phần đã có để tránh yêu cầu vẽ lại.
3. **Rà soát và tối ưu** theo [bảng kiểm tại quầy](../../architecture/07-desktop-ui-review.md) và [quyền thao tác](../../architecture/03-backend-lld.md#5-ma-tran-quyen-hanh-dong). Ghi các chỉnh sửa về khả năng đọc, bàn phím, lỗi, đổi dữ liệu và hai cỡ màn hình. Giữ ý đồ hình ảnh của chủ dự án. Nêu riêng thay đổi tác động đến luồng hoặc nghiệp vụ trước khi áp dụng.
4. **Chỉ thực hiện UI trong phạm vi đã nhận thiết kế, đã rà soát và được giao triển khai**. Nếu thiếu chức năng, gửi prompt và mẫu cho phần đó. Điều kiện này không làm chậm những việc độc lập đã được giao. Khi được phép chạy, so sánh bản thực với bản Stitch ở 1440 × 900 và 1024 × 768, ghi sai khác và bằng chứng.

## Phạm vi theo dõi

Mỗi dòng dưới đây là nhóm chức năng để tra cứu. Tách dòng theo chức năng cụ thể khi gửi mẫu, gồm cả hộp thoại và ngăn chi tiết. Thứ tự trong bảng không quy định thứ tự viết code.

| Màn hình hoặc chức năng | OpenSpec | Tình trạng |
|---|---|---|
| /board · Sơ đồ, hàng chờ, xem đề xuất và dải dự báo | OC-04, OC-05 | [01](01-board.md) · Hướng B để tham khảo, chưa đến lượt thiết kế |
| /board · Mở ca, ngừng nhận, gia hạn, giả định dự báo | OC-03, OC-04, OC-05 | Chưa gửi mẫu chi tiết |
| /board · Duyệt gợi ý, chế độ tự động, thứ tự, vắng mặt và ngoại lệ | OC-03, OC-04, OC-05 | Chưa gửi |
| /board · Thực hiện, bàn giao, gián đoạn, chuyển giường và vệ sinh | OC-05 | Chưa gửi |
| Kết nối tại máy, lỗi và Thử lại | OC-01 FND-03 | [Bản xuất Stitch 17/12/2026, 11:12 và review](02-connection-review.md) · Bốn trạng thái lớn, khung lỗi nhỏ. Áp dụng bố cục nhỏ cho ba trạng thái còn lại. [Kết quả và ảnh](../../process/evidence/oc01-ui-2026-12-17.md) · Chờ chủ dự án review. |
| Thiết lập, phục hồi và phiên cửa sổ Windows | OC-05, OC-06 | Chưa gửi |
| Thiết lập Owner, /login, quên mật khẩu, /change-password và /users | OC-06 | Chưa gửi |
| /resources · Đi làm, nghỉ, tải giám sát, giường, máy và bảo trì | OC-02, OC-05 | Chưa gửi |
| /catalog · Thủ thuật, gói, mã bệnh, chính sách và duyệt phiên bản | OC-02 | Chưa gửi |
| /intake · Tìm và tạo hồ sơ, tiếp nhận, khám, y lệnh, giới hạn 21/7 và rà soát 42 | OC-02, OC-03 | Chưa gửi |
| /intake/history-import · Mẫu, xem trước, lỗi từng bệnh nhân và ghi nhóm hợp lệ | OC-03, OC-06 | Chưa gửi |
| /reports · Báo cáo ngày, Excel thực hiện, KPI, mô phỏng và bổ sung dữ liệu | OC-04, OC-06 | Chưa gửi |
| /audit, cảnh báo vận hành, sao lưu và /ops/recovery | OC-06 | Chưa gửi |

Khi nhận từng thiết kế, cập nhật dòng tương ứng với nguồn, ngày, phiên bản, trạng thái đã có, điểm còn thiếu và kết quả review. Không thêm màn hình KTV di động vào bản Windows một máy.
