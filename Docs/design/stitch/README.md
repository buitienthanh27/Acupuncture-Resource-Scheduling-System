# ClinicFlow · Thiết kế từng chức năng qua Google Stitch

**OC-07 · Chờ đến đầu việc UI.** [Nhóm 7](../../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) bao gồm máy trạm, tài khoản, Tiếp nhận, Điều phối, Khám, Thực hiện và Hồ sơ. Các mục 7.22–7.27 bổ sung trạng thái đo, nháp theo sổ, duyệt, định danh, lịch sử, bảng giá, tệp và sáu tùy chọn. Ghi phiên bản cho từng chức năng và hai cỡ màn hình. Chưa nhận mẫu xác minh cho phạm vi mới. Không dùng thiết kế bản một máy để suy ra sự chấp thuận. Bản web bổ sung 7.41–7.49, luồng hướng dẫn và thao tác điện thoại, mẫu loại, khoảng trống và kỳ hồ sơ. Chờ đúng đầu việc trước thiết kế. Trang lịch nghỉ và danh sách sao chép theo W2, W9 chờ mẫu riêng. [Điều phối](../../requirements/oc07-dispatch-review.md) đã chốt nghiệp vụ ĐP01–ĐP08, cặp theo loại chính, kiêm nhiệm và bước yêu cầu bác sĩ. 7.50 nhận và rà thiết kế trước 7.51. [Bệnh nhân](../../requirements/oc07-patient-review.md) còn lấy ý kiến, chưa chuyển sang thiết kế.

**Cập nhật ngày 18/12/2026.** Áp dụng [ba vai trò tại quầy](../../process/records.md#desk-roles-20261218) cho mọi ảnh và prompt đã nhận. Tên vai trò cũ trong ảnh chỉ phản ánh thời điểm thiết kế. Điều phối viên tiếp nhận và điều phối trong một phiên. Owner/Admin có thêm quyền quản lý. Áp dụng hộp thoại xác nhận chung và đóng lớp trên cùng theo [UI-09/10](../../architecture/07-desktop-ui-review.md).

**OC-04 · Đã nhận và [review 34 khung 44–49](10-oc04-review.md).** [14 ảnh kiểm thử](../../process/evidence/oc04-ui/index.html) · [Prompt dùng chung](09-oc04-prompts.txt) · [Mẫu 08](03-resources-review.md) · [Mẫu bảng trên Chrome](../../process/evidence/oc02-resources/table.png) · [Đối chiếu quầy OC-03](08-oc03-review.md).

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
| /board · Sơ đồ và đề xuất theo hàng chờ | OC-04 6.1 | [44](09-oc04-prompts.txt) · [Đã nhận và triển khai cục bộ](10-oc04-review.md) |
| /board · Phân công tay, xung đột, duyệt vượt | OC-04 6.2 | [45](09-oc04-prompts.txt) · [Đã nhận và triển khai cục bộ](10-oc04-review.md) |
| /board · Đặt chờ và thay nhân viên | OC-04 6.5 | [46](09-oc04-prompts.txt) · [Đã nhận và triển khai cục bộ](10-oc04-review.md) |
| /board · Chế độ, giới hạn tìm và tiếp tục Auto | OC-04 6.2, 6.5 | [47](09-oc04-prompts.txt) · [Đã nhận và triển khai cục bộ](10-oc04-review.md) |
| /board · Dự báo và giả định | OC-04 6.4 | [48](09-oc04-prompts.txt) · [Đã nhận và triển khai cục bộ](10-oc04-review.md) |
| /reports · So sánh mô phỏng | OC-04 6.3 | [49](09-oc04-prompts.txt) · [Đã nhận và triển khai cục bộ](10-oc04-review.md) |
| /board · Mở ca, ngừng nhận, gia hạn, giả định dự báo | OC-03, OC-04, OC-05 | [35 · Đã nhận và kiểm cửa nhận tại quầy](08-oc03-review.md). [Đã kiểm dải dự báo của OC-04](10-oc04-review.md) |
| /board · Duyệt gợi ý, chế độ tự động, thứ tự, vắng mặt và ngoại lệ | OC-03, OC-04, OC-05 | [41 · Đã nhận và kiểm một phần](08-oc03-review.md). [Đã kiểm duyệt, chế độ, đặt chờ và ngoại lệ](10-oc04-review.md). Còn kiểm tích hợp khi đã sử dụng giường |
| /board · Thực hiện, bàn giao, gián đoạn, chuyển giường và vệ sinh | OC-05 | [Đã nhận và review 43 khung 50–57](12-oc05-review.md) |
| Kết nối tại máy, lỗi và Thử lại | OC-01 FND-03 | [Bản xuất Stitch 17/12/2026, 11:12 và review](02-connection-review.md) · Bốn trạng thái lớn, khung lỗi nhỏ. Áp dụng bố cục nhỏ cho ba trạng thái còn lại. [Kết quả và ảnh](../../process/evidence/oc01-ui-2026-12-17.md) · Chủ dự án đã chốt OC-01. |
| Thiết lập, phục hồi và phiên cửa sổ Windows | OC-05, OC-06 | [Đã nhận phần cửa sổ 57](12-oc05-review.md). [72–75 · Đã kiểm khay và công cụ kiểm tra điều kiện](18-sidebar-v2-review.md) |
| Thiết lập Owner, /login, quên mật khẩu, /change-password và /users | OC-06 | [58–61 · Prompt tài khoản](13-oc06-account-prompts.txt) · [Đã review và triển khai tại máy](15-oc06-review.md) |
| /resources · Giường và bàn khám, máy, thay máy, lịch sử, ngừng dùng | OC-02 5.1 | 17/12/2026 · [Prompt](03-resources-prompt.txt), [review 14 trạng thái, giới hạn và khung bổ sung](03-resources-review.md), [kết quả](../../process/evidence/oc02-resources-2026-12-17.md) · [bổ sung 30A–D](06-oc02-review.md) |
| /resources · Đi làm, nghỉ, tải giám sát, duyệt kỹ năng | OC-02 5.2, OC-05 | [Đã gửi prompt Nhân viên](04-staffing-prompt.txt), [review bản xuất 19:15](06-oc02-review.md) · [kết quả](../../process/evidence/oc02-office-2026-12-17.md). Bàn giao thực tế thuộc OC-05 |
| /resources · Lịch làm việc, hạn nhận và phiên bản | OC-02 5.6 | [Prompt 5.6](05-catalog-calendar-prompts.txt), [review bản xuất 19:15](06-oc02-review.md) · [kết quả](../../process/evidence/oc02-office-2026-12-17.md) |
| /catalog · Thủ thuật, gói, mã bệnh, chính sách và duyệt phiên bản | OC-02 5.3, 5.4 | [Prompt riêng cho 5.3 và 5.4](05-catalog-calendar-prompts.txt), [review bản xuất 19:15](06-oc02-review.md) · [kết quả](../../process/evidence/oc02-office-2026-12-17.md) |
| /intake · Tìm và tạo hồ sơ, tiếp nhận, khám, y lệnh, giới hạn 21/7 và rà soát 42 | OC-02, OC-03 | [Prompt 32–42](07-intake-prompts.txt) · [Đã nhận bản (3) và review](08-oc03-review.md). [Quầy, trả giường chưa dùng và duyệt lại](../../process/evidence/oc03-final/index.html) |
| /intake/history-import · Mẫu, xem trước, lỗi từng bệnh nhân và ghi nhóm hợp lệ | OC-03, OC-06 | [43 · Đã review 5 khung](08-oc03-review.md). Đã kiểm [luồng Excel OC-03](../../process/evidence/oc03-final/index.html#history-start) qua bộ ghi lịch sử của clinical-operations. Đã kiểm phát hiện trùng với lượt nhập bù 68. |
| /reports/daily, /reports/pending, /reports/overruns | OC-06 | [62–64 · Prompt báo cáo](14-oc06-daily-prompts.txt) · [Đã review và triển khai tại máy](15-oc06-review.md) |
| /reports/kpis · KPI vận hành và xuất tổng hợp | OC-06 | [65 · KPI vận hành](17-oc06-review.md) · [Đã kiểm tại máy](../../process/evidence/oc06-desk-65-68-2026-12-18.md) |
| /audit · Nhật ký chỉ đọc | OC-06 | [66 · Đã kiểm nhật ký tại máy](17-oc06-review.md) |
| /intake · Phiếu dự phòng và nhập bù từng lượt | OC-06 | [67–68 · Đã kiểm giao diện A4 và nhập bù](17-oc06-review.md). Chưa in trên máy thật. Giữ riêng nhập lịch sử 43 |
| Cảnh báo vận hành, sao lưu và /ops/recovery | OC-06 | [69–71 · Theo dõi và đối chiếu hạn chế](18-sidebar-v2-review.md) |

Khi nhận từng thiết kế, cập nhật dòng tương ứng với nguồn, ngày, phiên bản, trạng thái đã có, điểm còn thiếu và kết quả review. Không thêm màn hình KTV di động vào bản Windows một máy.

**Bản hiện hành 18/12/2026** · [Sidebar A V2, NAV-01–14 và các nhóm 01–75](18-sidebar-v2-review.md) thay điều hướng ngang trong các ảnh cũ. [Ảnh kiểm tra tại quầy và công cụ riêng](../../process/evidence/oc06-v2/index.html).
