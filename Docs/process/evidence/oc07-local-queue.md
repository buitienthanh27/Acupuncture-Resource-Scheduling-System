# OC-07 · Phần còn mở sau kiểm ca đông

Đối chiếu [tasks.md](../../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) trên main từ 41cc260. Có 172 mục đã đánh dấu và 82 mục còn mở. Mỗi mã trong bảng xuất hiện một lần, theo điều kiện chính còn thiếu để khép mục. Mục ghép có thể vướng thêm quyết định khác. [Quyết định phạm vi local](../current.md#oc07-local-first) giữ tính công, vật tư, QR, ảnh căn cước và Cloudinary ngoài đợt đầu. Phần giá trị dịch vụ và phân bổ đang hoãn theo cùng quyết định.

| Nhóm | Mã | Việc cần làm để nghiệm thu |
| --- | --- | --- |
| Đã kiểm local | 2.9, 4.24, 7.17 | Chốt G2 với Hồ sơ và bác sĩ theo 1.5. Phân biệt trả bổ sung cho đợt đã kết thúc với mở yêu cầu khi đợt còn hoạt động. Chưa cấp thêm quyền đọc giữa đợt. |
| Đã kiểm local | 5.3 | Duyệt G3 cho manifest, phiên cũ bị loại và bộ nâng cấp đích. Đã kiểm cài mới và nâng cấp tách schema. |
| Đã kiểm local | 9.1 | Sau khi chủ dự án duyệt thay đổi, chốt revision G5 và đối chiếu lại bản dựng, scan, hồi quy, lỗi và người chịu trách nhiệm. |
| Cần duyệt | 1.2, 1.6 | Cơ sở chốt tải, số máy, số ca, mốc phản hồi và tiêu chí khi mất mạng. Chỉ số mô phỏng chưa là ngưỡng nghiệm thu. |
| Cần duyệt | 1.3, 1.4, 1.5, 1.13, 1.19 | Diễn lại quy trình kiêm nhiệm, dùng sổ, sai lệch từng buổi, dữ liệu thiếu, mốc khám và lịch nghỉ với đúng người làm. |
| Cần duyệt | 1.7, 1.8, 1.9, 1.10, 1.11, 1.12 | Duyệt phạm vi chuyển từ một máy, phân quyền, quyết định kiến trúc, migration, bản chuẩn và phương án quay lui theo G2–G4. |
| Cần duyệt | 1.16 | Chốt mẫu dữ liệu và cách xử lý tệp đang xuất lúc tắt tính năng. |
| Đã hoãn | 1.14, 4.27, 5.14, 6.15, 7.36, 8.15 | Hoãn QR và ảnh căn cước đến khi có mẫu giả, máy quét, quyền và thời hạn giữ. Phần nhập tay và quyền xem đợt không phụ thuộc ảnh. |
| Đã hoãn | 1.15, 1.17, 2.19, 2.20, 2.21, 3.7, 3.8, 4.30, 4.31, 4.32, 4.33, 4.42, 5.19, 5.20, 5.21, 6.17, 7.27, 7.37, 7.38 | Đợt sau mới chốt giá, công, phân bổ, sửa giá, đối soát tiền và tệp giá trị. Không cộng tiền vào báo cáo vận hành. |
| Ghép phần hoãn | 1.20, 4.35, 5.24, 6.18, 6.21, 7.40, 7.42, 7.46, 8.18, 8.20 | Giữ bằng chứng riêng cho chồng pha, công tắc, kỳ, thu hồi quyền, khôi phục và báo cáo hoạt động. Còn phần giá, phân bổ hoặc ảnh. 1.20 và 8.20 cần mẫu đối chiếu từ cơ sở. |
| Đã hoãn | 8.8 | Chưa thử Cloudinary. Chỉ dùng đích thử khi chủ dự án mở lại phạm vi. |
| VPS và phục hồi | 1.18, 8.1, 8.2, 8.3, 8.4, 8.6, 8.7, 8.21 | Chờ máy và tên miền thử. Kiểm cài đặt, nâng cấp, quay lui, khởi động lại, HTTPS, gia hạn, API và SSE qua hai mạng. |
| VPS và phục hồi | 8.9, 8.10, 8.22, 8.23, 8.24 | Diễn tập với chủ giữ khóa và máy phục hồi riêng. Đo cron qua nửa đêm, chạy bù, WAL, hai bản tốt, dung lượng, RPO và RTO đến lúc đối chiếu xong. |
| Thiết bị và UAT | 6.11, 7.41, 8.13, 8.16, 8.17, 8.19, 8.25 | Chạy hai thiết bị đích và trạm dùng chung với dữ liệu giả. Kiểm thu hồi, mất Internet trước và sau ghi, tranh chấp, hai báo cáo và trạng thái sau tải lại. |
| Thiết bị và UAT | 8.11, 8.12 | Đo lại tải hỗn hợp, độ trễ và tài nguyên theo hồ sơ tải đã duyệt ở 1.2 và 1.6. |
| Thiết bị và UAT | 8.14, 9.3 | Đại diện sáu vị trí diễn lại ca khám và ngoại lệ trên bản được chọn. Người phụ trách ký kết quả của chính họ. |
| Phát hành | 9.4, 9.5, 9.6 | G6 quyết định phát hành theo bằng chứng. Khi có quyền triển khai riêng mới chuyển dữ liệu và thử từng vai trò sau phát hành theo G7. |

## Thứ tự tiếp theo

1. Rà sai lệch khi đợt còn hoạt động, trước hết xác định ai được giao kiểm ở buổi 6, ai là người sửa nguồn, và khi nào một yêu cầu được đóng. Xem [phiếu G2](oc07-record-recheck.md) và [kiểm cục bộ](oc07-local-readiness.md).
2. Đối chiếu manifest và phiên bản bàn giao với [kiểm nâng cấp](oc07-local-operations.md). Không áp migration lên dữ liệu vận hành.
3. Từ [phép đo tại máy phát triển](oc07-dispatch-peak-proof.md), chọn tải cùng phòng khám để diễn tập trên thiết bị đích. Xác định riêng chỉ tiêu phản hồi API và thời gian thao tác của người dùng.
