# ClinicFlow · Tham khảo thiết kế Google Stitch

## Website OC-07

[Đối chiếu 81 khung Web V3, V3.1 và V4 với Hệ thống](oc07-system-review.md) · [Kiểm thử cục bộ](../../process/evidence/oc07-system-ui.md).

[Chuẩn frontend](../frontend.md) và [quyết định hiện hành](../../process/current.md#oc07-frontend) áp dụng cho bảy module. Khi đã được giao triển khai, đội frontend chịu trách nhiệm hoàn thiện UX theo đúng công việc, dữ liệu, quyền và thiết bị. Có thể làm việc khi chưa có ảnh, thiếu khung hoặc mẫu không phù hợp. Giữ yêu cầu chờ nếu chủ dự án chỉ định riêng cho một màn hình. Không tự chuyển từ yêu cầu thiết kế sang code.

1. Đối chiếu [nhóm 7](../../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md), vai trò và trạng thái cần xử lý. Dùng lại thành phần trước khi thêm mẫu mới.
2. Khi cần thiết kế bằng Stitch, gửi prompt, phong cách, dữ liệu giả và các trạng thái. Không gửi ảnh thật của phòng khám, hồ sơ, khóa hay tệp nội bộ lên dịch vụ ngoài.
3. Khi có mẫu, ghi nguồn, phiên bản, phần giữ và phần tối ưu. Khi thiếu mẫu, ghi căn cứ từ luồng nghiệp vụ và thành phần hiện có. Rà cả nháp, lỗi, thu hồi quyền, xác nhận, bàn phím, cảm ứng và kích thước đích.
4. Kiểm trên trình duyệt trong phạm vi triển khai được giao. Hình tĩnh không chứng minh chuyển động, đồng bộ, bảo mật hay nghiệm thu.

### Đoạn bổ sung cho prompt giao diện web

Đoạn này thay các chỉ dẫn cũ cấm mọi hiệu ứng kính hoặc áp một kiểu animation cho mọi phần tử.

> Giữ Sidebar A xanh ngọc, nền trắng ấm và bố cục dành cho nhân viên thao tác cả ngày. Dùng Liquid Glass mỏng ở lớp điều hướng hoặc thanh thao tác nổi, nền đặc ở bảng, biểu mẫu và hộp thoại. Ưu tiên nội dung thật của công việc, bảng đủ chiều cao kể cả khi ít dòng. Cùng một tác vụ dùng cùng nút, màu, biểu tượng và trạng thái trên mọi trang. Minh họa nhấn, chờ, thành công, lỗi và focus. Toast thành công gần mép an toàn, lỗi ở trường, xác nhận quan trọng ở modal giữa màn hình. Ghi chú chuyển động 90/140/180/240ms theo thành phần và phương án giảm chuyển động. Không để hiệu ứng làm đổi vị trí dòng đang thao tác.

## Lịch sử thiết kế OC-01–06

Các quyết định và ảnh bên dưới ghi lại bản Windows tại thời điểm thiết kế. Tra [bảng review](../../architecture/07-desktop-ui-review.md) và [quy tắc cũ](../../process/records.md#ui-stitch-20261216) khi cần đối chiếu. Quy trình chờ Stitch trước đây không áp dụng mặc định cho web.

[OC-04, 34 khung 44–49](10-oc04-review.md) · [Ảnh kiểm thử](../../process/evidence/oc04-ui/index.html) · [Prompt](09-oc04-prompts.txt) · [Mẫu 08](03-resources-review.md) · [Bảng trên Chrome](../../process/evidence/oc02-resources/table.png) · [Review quầy OC-03](08-oc03-review.md)

## Phạm vi theo dõi

Các dòng dưới đây phục vụ tra cứu nguồn và kết quả review của từng chức năng.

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
