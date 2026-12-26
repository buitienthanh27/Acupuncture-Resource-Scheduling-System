# ClinicFlow · Đối chiếu nghiệp vụ y học cổ truyền Việt Nam

Áp dụng cho cả bảy module, từ phân tích, trả lời nghiệp vụ, thiết kế đến kiểm thử và bàn giao. Mục tiêu là thực hiện cách làm riêng của khách hàng trong phạm vi hợp lệ. Không thay quy trình phòng khám bằng một mẫu chung tìm thấy trên mạng.

## Trước khi sửa

1. **Tra nguồn chính thống trước.** Xác định loại cơ sở, ngoại trú hay nội trú, dịch vụ, vai trò và việc đang xét. Tra văn bản đã ban hành của cơ quan có thẩm quyền, hướng dẫn Bộ Y tế, Cục Quản lý Y, Dược cổ truyền và nguồn BHXH Việt Nam khi liên quan thanh toán. Kiểm ngày áp dụng, sửa đổi, thay thế, ngoại lệ và đúng phụ lục. Không lấy dự thảo, bài quảng cáo hoặc cài đặt của cơ sở khác làm quy định chung. Chỉ tìm theo nội dung đã loại thông tin nhận diện.
2. **Lấy nhu cầu khách làm chính.** Tra [chỉ mục ghi âm](../requirements/oc07-trao-doi-2026-12-22.md), tìm các đoạn liên quan kể cả ở tệp khác, đọc từng bản trích theo mốc. Khi chưa rõ, đối chiếu đoạn gốc cục bộ nếu có. Phân biệt lời khách, ví dụ, đề xuất của người trình bày và quyết định đã duyệt. Không gán phát ngôn khi không đủ căn cứ. Đối chiếu [quyết định](../requirements/oc07-decisions.md), [làm rõ sau BRD](../requirements/oc07-brd-review.md) và [OpenSpec OC-07](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Dùng quyết định mới nhất đã chốt cho phần tùy chỉnh.
3. **Ghi khác biệt.** Nêu nguồn, ngày rà, điều hoặc mục, tên tệp và mốc ghi âm, quyết định và kịch bản liên quan trong báo cáo. Với câu trả lời nghiệp vụ, tóm tắt phần ảnh hưởng và dẫn nguồn ngay bên cạnh. Nếu có mâu thuẫn, nêu hệ quả, phương án hợp lệ và phần cần chủ dự án hoặc người phụ trách chuyên môn xác nhận. Tiếp tục phần độc lập. Không suy diễn thêm quyền hay tự đổi chính sách.
4. **Kiểm liên kết dữ liệu.** Theo đường đọc và ghi từ người bệnh → đợt → lượt → chỉ định và phiên bản → buổi → từng công đoạn, giường, máy, nhân viên → giấy tờ, người kiểm, mốc kết thúc và báo cáo. Chỉ xét các mắt xích liên quan. Kiểm cả chiều ngược lại, phạm vi được giao, thứ tự thời gian, khóa, bản cũ, ghi lặp và khôi phục sau mất phản hồi. Đối chiếu dữ liệu trước và sau cùng nhật ký. Phân biệt lịch dự kiến với thực tế, người chỉ định với người làm, người nhập và người kiểm.

## Báo cáo để chủ dự án duyệt

Sau mỗi đợt thiết kế và sau khi triển khai một phần của module, gửi trực tiếp đường dẫn báo cáo và ảnh hoặc bản xem được. Dùng dữ liệu giả. Ghi rõ ảnh thiết kế, ảnh chạy thật, kích thước, thiết bị mô phỏng và những phần chưa thử. Không gắn nhãn đã duyệt chỉ vì test đạt.

| Màn hình và cách mở | Từng chức năng và quyền | Bước thao tác | Kết quả mong đợi và thực tế | Ràng buộc và ngoại lệ | Ảnh, test và điểm cần duyệt |
| --- | --- | --- | --- | --- | --- |
| Một dòng cho từng chức năng | Ai được làm trên đối tượng nào | Từ trạng thái ban đầu đến xác nhận | Thay đổi gì, giữ nguyên gì | Sai quyền, sai đợt, dữ liệu cũ, mất mạng khi liên quan | Bằng chứng, giới hạn và bước tiếp |

## Mốc đối chiếu 26/12/2026 cho 7.24

Các nguồn sau dùng cho nội dung đã rà. Khi làm chức năng khác cần kiểm lại văn bản và phạm vi áp dụng tại thời điểm đó.

- **Dừng điều trị.** Điều 13 quy định riêng trường hợp từ chối hoặc rời cơ sở trái chỉ định, gồm cam kết bằng văn bản và ngoại lệ. Lý do dừng nội bộ không thay thế chứng từ cần thiết. Điều 69 quy định lập, cập nhật, lưu giữ và bảo mật bệnh án. Điều 76–77 phân biệt ngoại trú và nội trú. Cần xác minh loại hình của cơ sở trước khi hiểu mốc “ra viện” nội bộ là chứng từ ra viện nội trú. [Luật Khám bệnh, chữa bệnh 15/2023/QH15](https://datafiles.chinhphu.vn/cpp/files/vbpq/2023/01/15-qh.signed.pdf)
- **Đính chính.** Nội dung bệnh án cần đúng thực tế, thể hiện người ghi và thời gian. Giữ bản trước, lý do và mốc gốc là giải pháp truy vết của ClinicFlow. Đây là ứng dụng điều phối hỗ trợ đối chiếu, chưa có căn cứ công nhận thay thế bệnh án chính thức. [Thông tư 32/2023/TT-BYT, Điều 51–52](https://soytequangninh.gov.vn/upload/1002610/20240105/Thong_tu_32_2023_TT-BYT_Quy_dinh_chi_tiet_mot_so_dieu_cua_Luat_Kham_benh_chua_benh_df434dafab.pdf#page=41)
- **Điện châm.** Hướng dẫn phân biệt bác sĩ, y sĩ có phạm vi phù hợp trực tiếp thực hiện với điều dưỡng hỗ trợ. Cần đối chiếu người bệnh, chẩn đoán, chỉ định và vị trí, đánh giá khi kết thúc và lưu hồ sơ. Điều 4 thay thế một số quy trình cũ, trong đó có Điện châm và Cứu. [Quyết định 486/QĐ-BYT ngày 13/02/2026, Điều 1–4 và quy trình Điện châm mục 5.1, 5.9, 6–7](https://bvyhctpy.yte.daklak.gov.vn/wp-content/uploads/2026/07/Quyet-dinh-486.2026-cua-BYT-dien-cham.pdf)
- **Cần xác minh tại cơ sở.** Hệ thống kiểm năng lực theo thủ thuật, pha, khoảng hiệu lực và một số pha có cờ yêu cầu bác sĩ. Tài khoản KTV hay quyền bấm nút không tự chứng minh đủ điều kiện hành nghề. Cần đối chiếu danh sách người thực hiện và người hỗ trợ với người phụ trách chuyên môn. Không mặc định bật chồng Điện châm và Cứu từ thời gian máy chạy. Các mốc nội bộ về buổi, ngày, đệm và xuất hồ sơ không tự tạo dịch vụ, đổi chẩn đoán hoặc xác nhận điều kiện thanh toán.
