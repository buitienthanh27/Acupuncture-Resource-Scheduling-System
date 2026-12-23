# ClinicFlow Web · Rà thiết kế Hệ thống OC-07

Ngày 23/12/2026. Nguồn do chủ dự án chuyển từ [Stitch](https://stitch.google.com/projects/15001417537746392202), tệp `stitch_clinicflow_web_v3_workspace.zip`. Đối chiếu ảnh và nội dung tĩnh của 81 cặp PNG/HTML cùng hướng dẫn Premium Emerald Clinical Workspace. Không thực thi mã trong ZIP. Mỗi cặp là một khung tham khảo, gồm cả biến thể kích thước và trạng thái.

## Kết luận

Giữ nền ấm, thanh dọc màu xanh ngọc, một vùng làm việc xuyên suốt và thao tác chính theo ngữ cảnh. Dùng một mục **Hệ thống** với các tab theo quyền. Ưu tiên ngăn bên để xem, sửa và đối chiếu với danh sách. Chỉ mở hộp thoại chung khi phải quyết định. Một số khung Stitch ghép nhiều tình huống loại trừ nhau, đặc biệt khi xác thực thất bại và khi khóa tài khoản. Tách từng tình huống theo kết quả từ máy chủ.

## 52 khung Hệ thống

| Khung | Đánh giá và cách xử lý |
|---|---|
| SYS-01–03 | Một biểu mẫu đăng nhập, hiện hoặc ẩn mật khẩu, trợ giúp, thông báo từ chối chung và đổi mật khẩu tạm. Có mẫu ghi 8 ký tự, dùng hợp đồng 12–256 cho mật khẩu mới. Bỏ tùy chọn ghi nhớ chưa có chính sách. |
| SYS-04–06 | Một vị trí thì vào việc luôn. Nếu có nhiều vị trí, chọn trước khi tải danh sách. Đổi vị trí dùng phiên mới. Tên tài khoản dẫn đến đổi mật khẩu. Tách nhân viên thực hiện khỏi người đăng nhập. |
| SYS-07–08 | Khi phát hiện phiên không hợp lệ, gỡ nội dung. Đăng xuất có một xác nhận. Đã kiểm mất mạng lúc đang gõ, từ chối ghi đè bản đổi ở máy khác và hủy nháp khi đổi phiên. |
| SYS-09–13 | Danh sách giữ chiều cao với ít dữ liệu. Tìm kiếm, lọc, phân trang, chi tiết, thêm, sửa và liên kết nhân viên. Phân biệt vai trò quầy với sáu vị trí. Chặn liên kết không đủ năng lực. Không tự cấp quyền đo hoặc ghi thay. |
| SYS-14–17 | Mật khẩu tạm hiện một lần, xác nhận đã nhận. Khóa độc lập với chỉnh hồ sơ, kể cả khi mẫu cũ đã ngừng. Từ chối tự sửa quyền và thay quyền Chủ. Tách tải, rỗng, lỗi và dữ liệu thay đổi. |
| SYS-18–21 | Mẫu cho đúng một vị trí. Hỗ trợ sao chép bộ quyền, tìm trong danh sách và xem quyền cần cấp riêng. Nguồn quyền lấy từ máy chủ. |
| SYS-22–26 | Gán đích danh cho người đủ điều kiện. Xem người chịu ảnh hưởng, quyền thêm hoặc bỏ và hệ quả thu hồi trước xác nhận. Không tự chuyển người sang mẫu khác khi ngừng. Chặn ghi đè phiên bản cũ. |
| SYS-27–29 | Tùy chọn nhập Excel và mô phỏng có kiểm tra trên máy chủ. QR và nháp qua Hồ sơ mới lưu lựa chọn. Liên kết đến cấu hình hiện hành để tránh hai nơi ghi khác nhau. Tạm hoãn nghiệp vụ tiền công và vật tư. |
| SYS-30–32 | Lịch tuần, ngoại lệ ngày nghỉ và mở bù. So sánh ca trước khi lưu. Minh họa 7 ngày lịch và 7 ngày điều trị với ngày 02 có hai buổi, ngày 03 nghỉ. Cấu hình không tự xuất, thay đổi chẩn đoán hay xác nhận ra viện. |
| SYS-33–35 | Nhật ký chỉ đọc, lọc và so sánh các trường được phép. Không bổ sung xuất toàn bộ nhật ký từ mẫu minh họa. |
| SYS-36–38 | Thu hồi phiên cá nhân và thu hồi máy là hai nghiệp vụ khác nhau. Tab phiên chỉ dành cho Chủ. Đã kiểm trạng thái sai đích, phiên bản và quyền thiết bị. Duyệt hoặc thu hồi thiết bị thuộc kênh riêng, chỉ thử qua HTTPS cục bộ với chứng thư thử. |
| SYS-39–40 | Bàn giao lần đầu và khôi phục Chủ thuộc kênh riêng theo LAN-03-S3. Không mở các đường dẫn này cho tài khoản trạm web. |
| 8 bản gọn | 01, 09, 11, 13, 18, 21, 30, 33. Đích thực tế 1024×768 thấp hơn khung xuất 1024×1024. Thu gọn thanh dọc, giữ tiêu đề bảng và cuộn nội dung bên trong. |
| 4 bản di động | 01, 04, 05, 06. Kiểm ở 390×844, dùng một cột và vùng bấm dễ chạm. Phạm vi di động ưu tiên tài khoản cá nhân và chọn vị trí. |

## 29 khung nghiệp vụ tham khảo

Có 10 khung Web V3, 9 khung V3.1 và 10 khung V4. Đợt này chỉ triển khai phần Hệ thống và điểm vào danh sách công việc. Các nhận xét sau dành cho đợt nghiệp vụ tương ứng.

| Nhóm | Số khung | Nhận xét |
|---|---:|---|
| W07, W49 | 10 | Chọn V3.1 làm chuẩn cho bảng đủ, ba dòng và rỗng. Chừa chiều rộng tên. Tránh chia tên thành từng chữ theo kiểu cột hẹp ở W07 V4. Không tạo hàng giả để lấp chỗ. |
| W15, W18, W27 | 9 | Giữ hàng chờ, tài nguyên, ngữ cảnh người bệnh và hành động chính đồng thời. Lịch phải rõ thời gian và khoảng có đủ nhân lực, máy và giường. Phân biệt dự kiến và thực tế. |
| W35, W40, W43 | 6 | Một việc chính theo pha trên điện thoại. Làm rõ ai thực hiện, ai ghi thay, trạng thái chưa có xác nhận. Đếm ngược không tự hoàn thành. |
| W56, W58 | 4 | Phân biệt sao chép, đã đối chiếu, đã xuất và dữ liệu thiếu. Phần mềm đích không có import. Dashboard ưu tiên lượt tiếp nhận, đang chờ, thời gian chờ và công suất giường. |

## Thành phần và chuyển động

Dùng lại Sidebar, Drawer, Confirmation và khung phiên. Chia sẻ điều hướng cấp hai, danh sách, tìm kiếm, cảnh báo và toast. Bảng và biểu mẫu nền đặc. Lớp kính giới hạn ở menu tài khoản khi thiết bị hỗ trợ. Ưu tiên phản hồi sớm, trả focus về nguồn mở và tôn trọng giảm chuyển động. Khi chưa biết kết quả ghi, khóa gửi lại và yêu cầu đối chiếu.

Đã đối chiếu các mẫu Glass Surface, Squish Switch, Rubber Segment và Swipe Toast trong [chuẩn frontend](../frontend.md). Chỉ tham khảo cách phản hồi. Dùng CSS và điều khiển hiện có cho các thao tác này để giữ bàn phím, quản lý focus và vòng đời phiên, không thêm thư viện hiệu ứng.

[Xem bằng chứng trình duyệt và các mục chưa kiểm](../../process/evidence/oc07-system-ui.md).

[Đối chiếu responsive, trạng thái kết nối và thu hồi](../../process/evidence/oc07-system-responsive.md).
