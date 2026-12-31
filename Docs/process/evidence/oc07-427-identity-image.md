# OC-07 · 4.27 · Quyền ảnh căn cước

31/12/2026 · Bản local sau fc2c93f. Phạm vi POS-17-S3 và S4 ở tầng ứng dụng. Dùng byte thử, không chụp hoặc lưu ảnh thật.

[Trao đổi 1, 00:40–01:40](../../requirements/oc07-2026-12-22/1.md) nêu nhu cầu lấy thông tin từ thẻ để tránh gõ lại. [Trao đổi 5, 33:15–36:35](../../requirements/oc07-2026-12-22/5.md) nêu khó khăn đối chiếu mã cũ. Ảnh là tùy chọn riêng, độc lập với đọc QR và nhận bệnh nhân. Đối chiếu [Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15](https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/7/91qh.signed.pdf) và [POS-17](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md). Quyền nghiệp vụ không tự tạo căn cứ xử lý dữ liệu. Không ấn định thời hạn lưu thay cơ sở.

| Ca thử | Kết quả ở tầng ứng dụng |
| --- | --- |
| Phiên hết hạn, lệch người bệnh, khác vị trí, hồ sơ cũ, thiếu chính sách | Từ chối trước khi ghi |
| Thêm mới hoặc gửi lại khi đã có ảnh | Không tự có quyền đọc hoặc thay. Không ghi đè |
| Ảnh gốc và hình nhỏ | Đều cần quyền xem ảnh cùng quyền xem đủ số trên đúng hồ sơ. Không đọc byte khi thiếu một quyền. Từ chối nguồn sai và hết hạn |
| Thay và xóa | Quyền độc lập, bắt buộc lý do xóa. Phiên bản cũ không tái tạo ảnh sau xóa. Cổng ghi chỉ thay ảnh, không ghi số hoặc hồ sơ |
| Lịch sử, xung đột và lỗi nhật ký | Quyền xem lịch sử độc lập, chỉ trả metadata đã chọn. Giao dịch giả hoàn tác khi ghi lỗi |

[Kiểm thử](../../../tests/unit/oc07-patient-images.test.ts) đạt 5/5 với `node node_modules/vitest/vitest.mjs run --exclude=tmp/** tests/unit/oc07-patient-images.test.ts`. [Cổng](../../../src/backend/application/ports/clinical/patient-images.ts) và [lệnh](../../../src/backend/application/use-cases/patients/patient-images.ts) chưa đăng ký vào dịch vụ web. Bộ thử thay thế kiểm phiên, chính sách, đồng hồ, giải mã tệp, kho và giao dịch. Chưa có bộ giải mã ảnh thật, thời hạn tại cơ sở, quyền thật, lưu trữ PG hoặc lịch xóa. 5.14, 6.15, 7.36 và 8.18 vẫn mở. Cần kiểm quyền ở máy chủ, giới hạn và loại tệp, lịch sử, cache, SSE, khôi phục và đầu đọc trước khi sử dụng.
