# OC-07 · 6.22 · API lịch, đối chiếu từng trường và ghi thay

26/12/2026 · Tiếp nối [5.26](oc07-period-reconciliation.md) trên mốc Git `f8ed8bf`. Dữ liệu giả, PostgreSQL 18 cục bộ và Chrome 159 có cửa sổ. Chưa phát hành.

## Phạm vi nghiệp vụ

[Bản trích tệp 5](../../requirements/oc07-2026-12-22/5.md) tại 26:40–28:15 và 56:10–57:30 mô tả việc nhập lại ở phần mềm cũ. Tại 55:00–56:10 và 57:30–59:00, khách nêu tình huống quên bấm, ghi muộn và cần giờ thực tế. Áp dụng [W2, W6B và W9](../../requirements/oc07-web-review.md), [D08 và D11](../../requirements/oc07-brd-review.md) cùng Q41A. Đối chiếu [Điều 52 Thông tư 32/2023/TT-BYT](https://trungtamytekhanhson.khanhhoa.gov.vn/wp-content/uploads/2024/01/Th%C3%B4ng-t%C6%B0-32-2023-TT-BYT.pdf#page=45) về thời gian và người ghi. Giữ riêng người nhập, người thực hiện và giờ thực tế. Xác nhận nội bộ là lựa chọn của phòng khám, không ký thay chuyên môn hay chứng minh hệ thống đích đã nhận dữ liệu.

## Cách xem và thao tác

Mở `ClinicFlow-OC07-526-622-review.html` trong Chrome. Bộ ảnh chụp trực tiếp các màn đang có, 23 tình huống ở 1440×900, 1024×768, 390×844 và 320×680. Đã kiểm 92 ảnh, chuyển tình huống, đổi kích thước và ảnh 390×844 hiển thị nguyên cỡ trên màn hình rộng. Các trạng thái của API W9 được kiểm qua yêu cầu từ phiên thử, chưa có giao diện chép trường mới.

| Ảnh | Thao tác và điều kiện | Kết quả thực tế so với mong đợi |
| --- | --- | --- |
| 1–5 | Hồ sơ → chọn lượt được giao, kiểm từng thay đổi về KTV, thời gian | Đổi người chỉ nhắc trường người, đổi giờ chỉ nhắc trường giờ. Tài khoản cùng vị trí ngoài phạm vi bị từ chối. Phải kiểm đủ trước khi ghi ra viện. |
| 6–7 | Hồ sơ → lịch sử sau ra viện → đối chiếu lại phiếu sửa | Giữ mốc ra viện và người ghi. Chuyển 00:01 ngày 19 sang 23:59 ngày 18 trong ca thử tạo ba mục cần rà ở ngày cũ và ba mục chờ ở ngày mới. Không nhân đôi dịch vụ. |
| 8–10 | Hệ thống → Cấu hình nghiệp vụ → Kỳ xuất hồ sơ | Quản lý xem hai cách tính, xác nhận đổi. Kỳ đã mở giữ chính sách và ranh giới. Xem bài PostgreSQL 5.26. |
| 11–15 | Lịch làm việc → nghỉ, xem ảnh hưởng, sửa đồng thời, mở bù, xem nhật ký | Trạm có bản cũ nhận lỗi xung đột. Ngày nghỉ có danh sách ca trống, mở bù chỉ áp dụng khung được chọn. Không tự thêm ngày điều trị. |
| 16–18 | Điều phối → G01 → bước trực tiếp | Thiếu quyền thì ẩn thao tác, API từ chối. Đủ quyền thì được mở biểu mẫu. Giờ trước khi bắt đầu bị chặn. |
| 19–23 | Chọn KTV báo hoặc quan sát trực tiếp, ghi giờ, lý do, xác nhận | Lưu riêng KTV và người ghi. Gửi lại không tạo nhật ký thứ hai. Giường chờ trả, chưa có biên nhận W9. |

## Hợp đồng và giới hạn

- [Router](../../../src/backend/presentation/routers/legacy-entry.ts) dùng POST, nội dung JSON tối đa 4 KiB, cùng kiểm tra nguồn yêu cầu, trạm, JWT, CSRF và `Cache-Control: no-store` của web. Không đưa mã bệnh nhân lên URL.
- `/api/v1/legacy-entry/fields` nhận `patientId, courseId, visitId, day`. Trả phiên phục hồi, phiên bản cấu hình và các mục được phép đọc theo ID lần thực hiện, trường, phiên bản, giá trị và trạng thái. Không ghi biên nhận khi đọc.
- `/api/v1/legacy-entry/confirm` yêu cầu thêm `Idempotency-Key` dạng UUID cùng `sourceId, field, revision, expectedRecoveryEpoch, expectedConfigVersion, compared=true`. Cấm gửi giá trị chép, người ghi hoặc vị trí trong thân yêu cầu. Dùng phiên hiện hành để xác định danh tính và kiểm lại quyền trong giao dịch. Chỉ phát SSE sau khi ghi mới thành công.
- [Điểm cấp quyền](../../../src/backend/bootstrap/web-legacy-entry.ts) yêu cầu quyền đọc chi tiết và chính sách riêng từ máy chủ cho đúng đối tượng. Khi chưa cấu hình chính sách, từ chối cả đọc và ghi. Ba trường thử là thủ thuật, giờ và mã nhân viên. Chỉ các bài kiểm thử cấp quyền theo phạm vi giả định. Không gán quyền cho tài khoản thật hoặc toàn bộ vị trí Hồ sơ. Cần mẫu ẩn danh và danh sách quyền đã duyệt trước khi triển khai sử dụng thực tế.

## Bằng chứng kiểm thử

- [Kiểm HTTPS và PostgreSQL](../../../tests/integration/oc07-web-access.test.ts) chạy trên trạm thử có chứng chỉ. Thiếu phiên trả 401, thiếu CSRF hoặc ngoài phạm vi trả 403, sai dữ liệu trả 422, bản cũ trả 409. Kiểm cả trạm khác, đổi vị trí, thu hồi quyền, ẩn trường, chỉ đọc, gửi lại cùng khóa và một thông báo duy nhất. Kiểm Hướng dẫn bị từ chối trước khi cấp quyền, xác thực lại, chuyển người và gửi lại sau khi mất giao việc.
- [Kiểm lịch](../../../tests/http/catalog.test.ts) qua HTTP kiểm quyền, ngày đóng, mở bù, xung đột phiên bản và bảo toàn lịch. [Kịch bản Hệ thống](../../../scripts/system-smoke.mjs) kiểm tương tác hai trạm, hiển thị ảnh hưởng và nhật ký.
- [Đính chính thật qua API](../../../scripts/demo/record-recheck.mjs) chạy bằng Playwright với phiên trình duyệt, thử cả trước và sau ra viện. Gửi lại khóa cũ sau sửa bị chặn. Lần thông thường có ba biên nhận ban đầu và ba biên nhận sau các thay đổi. Kịch bản qua nửa đêm kiểm cả hai ngày. [Ghi thay](../../../scripts/demo/proxy-completion.mjs) kiểm hai nguồn và xác nhận không sinh biên nhận W9.
- `npm test` đạt 496/496, `npm run test:pg` đạt 172/172, kiểm kiểu, ESLint và ranh giới 5 tầng, 3 miền, 238 tệp đạt. Chrome có cửa sổ chạy `scripts/system-smoke.mjs` và `scripts/oc07-clinical-smoke.mjs` với `--record-recheck`, thêm `--midnight`, `--proxy-completion` và thêm `--observed`. Dùng Node với `--env-file=.env`, `--headed` và các thư mục ảnh riêng.

Điểm cần duyệt là cách truy vết sau đính chính và cách tách ghi thay khỏi xác nhận đã nhập. Tiếp theo 7.49 kiểm giao diện chép, đường dự phòng khi trình duyệt từ chối và đối chiếu sau sửa. Giữ 1.20 và 8.15 cho kiểm chứng với cơ sở. Chưa kiểm phần mềm đích hay thiết bị thật của phòng khám.
