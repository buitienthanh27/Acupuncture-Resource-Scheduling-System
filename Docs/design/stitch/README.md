# ClinicFlow · Thiết kế từng chức năng qua Google Stitch

**Đang ở OC-02.** [Giường và máy đã triển khai theo mẫu 08](03-resources-review.md) · [Mẫu bảng trên Chrome](../../process/evidence/oc02-resources/table.png) · [Tiếp theo là Nhân viên](04-staffing-prompt.txt). [Sơ đồ điều phối](01-board.md) thuộc phần sau.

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
| /board · Mở ca, ngừng nhận, gia hạn, giả định dự báo | OC-03, OC-04, OC-05 | [35 · Đã nhận và kiểm cửa nhận tại quầy](08-oc03-review.md). Dự báo trên bảng điều phối chưa triển khai |
| /board · Duyệt gợi ý, chế độ tự động, thứ tự, vắng mặt và ngoại lệ | OC-03, OC-04, OC-05 | [41 · Đã nhận và kiểm một phần](08-oc03-review.md). Còn nhả giữ chỗ đã gán và điều phối |
| /board · Thực hiện, bàn giao, gián đoạn, chuyển giường và vệ sinh | OC-05 | Chưa gửi |
| Kết nối tại máy, lỗi và Thử lại | OC-01 FND-03 | [Bản xuất Stitch 17/12/2026, 11:12 và review](02-connection-review.md) · Bốn trạng thái lớn, khung lỗi nhỏ. Áp dụng bố cục nhỏ cho ba trạng thái còn lại. [Kết quả và ảnh](../../process/evidence/oc01-ui-2026-12-17.md) · Chủ dự án đã chốt OC-01. |
| Thiết lập, phục hồi và phiên cửa sổ Windows | OC-05, OC-06 | Chưa gửi |
| Thiết lập Owner, /login, quên mật khẩu, /change-password và /users | OC-06 | Chưa gửi |
| /resources · Giường và bàn khám, máy, thay máy, lịch sử, ngừng dùng | OC-02 5.1 | 17/12/2026 · [Prompt](03-resources-prompt.txt), [review 14 trạng thái, giới hạn và khung bổ sung](03-resources-review.md), [kết quả](../../process/evidence/oc02-resources-2026-12-17.md) · [bổ sung 30A–D](06-oc02-review.md) |
| /resources · Đi làm, nghỉ, tải giám sát, duyệt kỹ năng | OC-02 5.2, OC-05 | [Đã gửi prompt Nhân viên](04-staffing-prompt.txt), [review bản xuất 19:15](06-oc02-review.md) · [kết quả](../../process/evidence/oc02-office-2026-12-17.md). Bàn giao thực tế thuộc OC-05 |
| /resources · Lịch làm việc, hạn nhận và phiên bản | OC-02 5.6 | [Prompt 5.6](05-catalog-calendar-prompts.txt), [review bản xuất 19:15](06-oc02-review.md) · [kết quả](../../process/evidence/oc02-office-2026-12-17.md) |
| /catalog · Thủ thuật, gói, mã bệnh, chính sách và duyệt phiên bản | OC-02 5.3, 5.4 | [Prompt riêng cho 5.3 và 5.4](05-catalog-calendar-prompts.txt), [review bản xuất 19:15](06-oc02-review.md) · [kết quả](../../process/evidence/oc02-office-2026-12-17.md) |
| /intake · Tìm và tạo hồ sơ, tiếp nhận, khám, y lệnh, giới hạn 21/7 và rà soát 42 | OC-02, OC-03 | [Prompt 32–42](07-intake-prompts.txt) · [Đã nhận bản (3) và review](08-oc03-review.md). [Quầy, trả giường chưa dùng và duyệt lại](../../process/evidence/oc03-final/index.html) |
| /intake/history-import · Mẫu, xem trước, lỗi từng bệnh nhân và ghi nhóm hợp lệ | OC-03, OC-06 | [43 · Đã review 5 khung](08-oc03-review.md). Đã kiểm [luồng Excel OC-03](../../process/evidence/oc03-final/index.html#history-start) qua bộ ghi lịch sử của clinical-operations. OPS-01 đầy đủ chưa mở. |
| /reports · Báo cáo ngày, Excel thực hiện, KPI, mô phỏng và bổ sung dữ liệu | OC-04, OC-06 | Chưa gửi |
| /audit, cảnh báo vận hành, sao lưu và /ops/recovery | OC-06 | Chưa gửi |

Khi nhận từng thiết kế, cập nhật dòng tương ứng với nguồn, ngày, phiên bản, trạng thái đã có, điểm còn thiếu và kết quả review. Không thêm màn hình KTV di động vào bản Windows một máy.
