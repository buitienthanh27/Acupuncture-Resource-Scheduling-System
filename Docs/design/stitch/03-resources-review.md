# Giường và máy · Review thiết kế và bản chạy 17/12/2026

**Nguồn** — [ClinicFlow trên Stitch](https://stitch.google.com/projects/5813312897090601705), bản xuất do chủ dự án cung cấp, đối chiếu ngày 17/12/2026 lúc 16:58 tại Bangkok. SHA-256 của ZIP `83be6d3e33806f62ba60627ccf5aa6035c9138d358c8239815ca451af2aa9fa8`. Chủ dự án chọn mẫu 08, thiết kế lại rồi yêu cầu triển khai theo kế hoạch. [Prompt ban đầu](03-resources-prompt.txt) · [Bằng chứng chạy thử](../../process/evidence/oc02-resources-2026-12-17.md).

## Đã đối chiếu

Tám khung nguồn lực gồm 14 trạng thái. Khung 10 có bảy biến thể. Năm khung kết nối cũ thuộc OC-01. Giữ bố cục, phông Be Vietnam Pro, nền trắng ấm, xanh ngọc, bảng và ngăn thao tác. Hình trạm và máy dùng SVG nội bộ theo mẫu 08. Không nhập mã thực thi, liên kết ngoài hoặc thanh chuyển kịch bản của bản mẫu.

| Khung | Cách xử lý tại quầy |
|---|---|
| 06, 06B | Thêm trạm ở cuối khu vực sau khi lưu. Sửa tên và khu vực, giữ mã, loại và máy. Hiển thị nội dung ghi nhật ký trước khi lưu. |
| 07 | Cho nhập loại thiết bị, vị trí cất máy và hình thức cố định hoặc lưu động. Vị trí cất không tạo quan hệ gắn máy. |
| 08, 08B | Tách quản lý, sử dụng và máy gắn. Dùng nhãn chữ, hình và dấu chọn. Giữ mã trạm, bộ lọc và lý do khi đổi bảng/sơ đồ. Chỉ chọn máy cố định hoạt động, chưa gắn, không bận. Ghi lịch sử trước và sau trong cùng giao dịch. |
| 09 | Ngừng dùng khi có việc chuyển sang Chờ ngừng dùng. Giữ nguyên trạng thái thực tế và máy, cảnh báo cần tháo máy trước khi ngừng hẳn. |
| 10A | Chỉ Owner/Admin có lệnh ghi và lịch sử gắn/tháo. Các vai trò chỉ xem vẫn thấy máy hiện tại. |
| 10B–10E | Báo mã trùng tại ô nhập. Giữ bản nháp khi máy đã gắn nơi khác hoặc bị lỗi phiên bản. Mất phản hồi phải tải lại đối chiếu, không tự gửi lại. Xóa bản nháp khi mất phiên, đổi người hoặc đổi đợt phục hồi. |
| 10F, 10G | Chỉ báo đang tải khi chưa có danh sách. Danh sách trống và bộ lọc không có kết quả có nội dung khác nhau. Không hiển thị lệnh tạo với quyền chỉ xem. |
| 11 | 1024×768 dùng ngăn phủ, khóa Tab và Shift+Tab bên trong, Esc trả focus về trạm. 1440×900 dùng ngăn cạnh danh sách. Hai vùng cuộn độc lập, giữ tiêu đề và nút xác nhận. |

Phần đầu trang chỉ hiển thị tính năng có sẵn, vai trò và lệnh tải lại. Không giả tên người trực, trạng thái SSE hoặc điều hướng sang chức năng chưa triển khai. Bản chạy thử dùng lịch sử gắn/tháo thực tế do API trả về. Sự kiện bảo trì không được suy từ lịch sử gắn máy.

## Cần thiết kế bổ sung

Phạm vi 5.1 bao gồm thêm, sửa, thay máy, lịch sử và yêu cầu ngừng dùng. Các ngăn gắn lần đầu, tháo riêng, bảo trì, chi tiết sau lệnh và đối chiếu nâng cao chưa có khung riêng. Khi cần thiết kế tiếp, dùng prompt dưới đây với khung 08, 09 và 11 của cùng dự án.

> Tạo các khung bổ sung trong Nguồn lực → Giường và máy. Giữ phong cách 08, bảng 08B và ngăn phủ 11 tại 1440×900 và 1024×768. Dùng dữ liệu giả. Vẽ chi tiết trạm mới chưa có máy, gắn M10 lần đầu, tháo M05 sau khi đã hoàn tất công việc, xác nhận ngừng dùng cuối cùng và chuyển máy sang bảo trì. Tách rõ mã trạm, trạng thái thực tế, máy trước/sau, lý do, ảnh hưởng và lịch sử. Khi máy đang bận phải giải thích vì sao chưa thể thay. Thêm biến thể đã lưu, đã gửi nhưng mất phản hồi cần tải lại đối chiếu, và chỉ xem. Giữ focus trong ngăn phủ. Không thêm nút xóa lịch sử hoặc giải phóng công việc đang chạy.
