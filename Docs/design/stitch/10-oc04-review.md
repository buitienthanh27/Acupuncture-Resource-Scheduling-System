# OC-04 · Review 34 khung điều phối và mô phỏng

**Cập nhật ngày 18/12/2026.** Áp dụng [ba vai trò tại quầy](../../process/records.md#desk-roles-20261218) cho mọi ảnh và prompt đã nhận. Tên vai trò cũ trong ảnh chỉ phản ánh thời điểm thiết kế. Điều phối viên tiếp nhận và điều phối trong một phiên. Owner/Admin có thêm quyền quản lý. Áp dụng hộp thoại xác nhận chung và đóng lớp trên cùng theo [UI-09/10](../../architecture/07-desktop-ui-review.md).

18/12/2026 · [Ảnh chụp ứng dụng](../../process/evidence/oc04-ui/index.html) · [Bằng chứng thực thi](../../process/evidence/oc04-ui-2026-12-18.md) · [Prompt 44–49](09-oc04-prompts.txt) · [Quyết định và phạm vi](../../process/records.md#oc04-ui-20261218)

## Nguồn

Chủ dự án cung cấp bản xuất Google Stitch `stitch_clinicflow_desktop_connection_states (4).zip` từ Downloads, 536.809 byte, SHA-256 `5AAAD1E37A9F68B97D51BE81C6A771837CE951A78C98E67191F46073A827DBEC`. So từng tên thư mục, tên tệp và SHA-256 với bản (3). Cả 97 HTML và 1 tệp hệ thống thiết kế trước đó trùng khớp. Bản (4) có 131 HTML và 1 Markdown. Các nhóm 44–49 thêm lần lượt 5, 5, 5, 5, 7 và 7 khung, gồm 3 bản gọn. Đã đọc nội dung, cấu trúc bố cục và kiểu của từng khung. ZIP không kèm ảnh chuẩn để so khớp từng điểm ảnh.

## Kết luận thiết kế

Bố cục giữ được ngữ cảnh hàng chờ khi xem giường, nên giữ. Rủi ro chính là nhầm lịch dự kiến với lượt được giữ ngay, nhầm giới hạn tính với công suất bằng 0 và thay nhầm người đang thực hiện. Dùng một bảng tại `/board`, ngăn chi tiết theo thao tác và khu mô phỏng riêng tại `/reports`. Các khung lỗi và chờ là trạng thái của cùng luồng. Dùng lại Be Vietnam Pro cục bộ, nền ngà, xanh ngọc, minh họa trạm và tiêu điểm bàn phím của ứng dụng. Không tải thư viện, phông hay mã từ HTML mẫu.

## Đối chiếu từng khung

| Khung | Nội dung và xử lý |
|---|---|
| 44A · 1440 | Hàng chờ trái, bản đồ theo khu bên phải. Nhãn mã bệnh nhân và giường đi cùng, giữ thứ tự kể cả khi trạng thái đổi. |
| 44A · 1024 | Thu khoảng đệm và điều hướng. Giữ hai vùng cuộn riêng, dải dự báo và hành động duyệt. |
| 44B | Tách giờ hoàn tất điều trị và giờ dọn xong. Xem người từng phục vụ sau kiểm kỹ năng và từng khoảng trống. |
| 44C | Xem trọn nhóm đang có thể bắt đầu. Duyệt một lần, giữ cả nhóm trong giao dịch. Chưa bắt đầu điều trị. |
| 44D | Nêu lý do theo dữ liệu thực của lượt. Phân biệt thiếu chỉ định, cần xác nhận, chờ hẹn, chưa có lịch và hết thời gian tìm kiếm. |
| 45A · 1440 | Chọn trạm và nhân viên, thêm vai trò máy khi cần. Lý do để trống cho người trực nhập. |
| 45A · 1024 | Giữ ngăn rộng, hai cột và hàng nút cố định. Cuộn riêng phần lịch và lý do. |
| 45B | Kiểm lại bằng bộ xếp lịch. Đổi lựa chọn sẽ bỏ kết quả kiểm cũ. Không có thao tác ép qua xung đột. |
| 45C | Chỉ Trưởng nhóm duyệt từng cặp cần ngoại lệ, kèm số lượt bị vượt. Lý do xếp tay không thay lý do vượt. |
| 45D | Sai phiên bản thì chặn ghi và yêu cầu tính lại. Không gửi lại phương án cũ khi kết quả ghi chưa rõ. |
| 46A | Chỉ Trưởng nhóm đặt hẹn cho lượt đang chờ giường. Lý do bắt buộc và mốc tương lai trong ca. |
| 46B | Đến giờ thì xét lại với thời điểm vào hàng gốc. Không nhảy lên đầu, giữ giường hoặc tự duyệt vượt. |
| 46C | Bỏ cách thay hàng loạt cả phiên đang điều trị trong mẫu. Chỉ xét từng giữ chỗ Auto chưa tiếp xúc, cùng bệnh nhân, giờ, giường và chỉ định. |
| 46D | Khi không có người phù hợp, giữ chỗ cho điều phối xử lý. Bàn giao việc đang chạy thuộc OC-05. |
| 46E | Chỉ thông báo người cũ, người thay và trạm sau khi máy chủ xác nhận. |
| 47A | Chỉnh ưu tiên phụ và ngưỡng nhắc. Không đưa trần giám sát chung trong mẫu vào đây. Mỗi người có phê duyệt riêng. |
| 47B | Giải thích SYSTEM có thể gán sau đăng xuất. Xác nhận bằng lý do, tách đổi chế độ khỏi duyệt đề xuất. |
| 47C | Giữ chế độ sau sự cố, đối chiếu công việc và xác nhận riêng mới tiếp tục Auto. |
| 47D | Phục hồi dữ liệu vẫn khóa điều phối theo OPS-05. Bỏ tiến độ phần trăm giả và mở khóa tự động. |
| 47E | Tách đang tính, hủy, bận, thiếu kết quả và phương án đã kiểm khi chạm giới hạn. Auto không cấp chữ ký duyệt gợi ý. |
| 48A | Dải dự báo tách đang chờ, kịp, chưa kịp, thiếu dữ liệu và ước nhận thêm. |
| 48B | Xem từng lượt và mốc dọn. Số điều kiện đi cùng giờ tính và giả định. |
| 48C | Tỷ lệ gói đủ 100%, tỷ lệ khám đầu riêng. Lấy phút dọn từ chính sách để tránh tính hai lần. |
| 48D | Ước nhận thêm 0 chỉ cảnh báo. Cửa nhận và việc đang chạy giữ nguyên. |
| 48E | Chưa có kết quả hiển thị dấu gạch và lý do. Tách lượt thiếu dữ liệu khỏi lượt chưa kịp. |
| 48F | Dẫn về cửa nhận của OC-03. Bỏ ví dụ gia hạn tới 11:40 khi ca kết thúc 11:30. |
| 48G | Tính lại ngay trong ngăn dự báo. Hiển thị hủy, lỗi và thử lại. Giả định chỉ áp dụng khách mới. |
| 49A | Chỉ dữ liệu giả. Đổi một nguồn lực hoặc riêng ưu tiên phụ cho phương án B. Giữ nguyên tập khách và thời gian. |
| 49B | Cùng trục giờ, phần gạch chéo là dọn. Tách lượt hoàn tất, mốc giải phóng và thời gian chờ của người chưa xếp. |
| 49B · 1024 | Giữ thiết lập bên trái, chỉ số và trục giờ bên phải. Chi tiết nhân viên mở tại chỗ. |
| 49C | Kiểm đầu vào của cặp trước khi so kết quả. Hiển thị chênh lệch lượt và tổng phút chờ. |
| 49D | Chỉ nêu trần theo giường, các lượt chưa xếp và căn cứ hiện có. Bỏ tỷ lệ cải thiện giả định của mẫu. |
| 49E | Xem mã kiểm tra, phiên bản, giới hạn, số phương án đã xét, nguyên nhân dừng và dữ liệu giả lập. |
| 49F | Hủy, thay đổi thiết lập hoặc lỗi đều bỏ kết quả không còn phù hợp. Khi dừng sớm, ghi rõ giới hạn. |

## Kiểm lại

[Ảnh quầy gọn](../../process/evidence/oc04-ui/44-compact.png) · [Duyệt nhóm](../../process/evidence/oc04-ui/44-group.png) · [Dự báo](../../process/evidence/oc04-ui/48-forecast.png) · [So sánh](../../process/evidence/oc04-ui/49-compare.png)

Ảnh chụp do Chrome tạo từ bộ dữ liệu giả và lịch động. Các trạng thái ít gặp được kiểm thêm bằng React, HTTP và PostgreSQL. Chưa có ảnh riêng cho mọi tổ hợp vai trò, lỗi và kích thước. Chưa nghiệm thu tại phòng khám.
