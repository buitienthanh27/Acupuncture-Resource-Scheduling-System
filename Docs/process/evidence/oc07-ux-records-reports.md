# OC-07 · Hồ sơ, Báo cáo và xử lý ngoại lệ

**28/12/2026 · Bản web local sau commit 0637b02.** Mở `tmp/ClinicFlow-OC07-UX-Ho-so-Bao-cao.html` trên máy thử để xem 60 ảnh Chrome. Chọn tình huống, kích thước và 1:1 để kiểm chữ. Các ảnh dùng dữ liệu giả từ nhiều kịch bản độc lập, không phải bản vẽ Figma. Phần này nối tiếp [đợt tinh giản ca sáng](oc07-figma-clinical.md), tập trung vào thao tác trong các màn hình sẵn có.

## Những điểm cần duyệt

| Ảnh | Vị trí và thao tác | Kết quả kiểm |
|---|---|---|
| 01 | Hồ sơ → chọn lượt được giao, đối chiếu trước khi ghi | Đúng hai quyền mới có thể chọn Hoàn thiện và ghi ra viện. Chỉ hoàn thiện vẫn chờ ghi ra viện. Một lần xác nhận gộp lưu đủ hai mốc, đối chiếu người ghi và số buổi với PostgreSQL. |
| 02–04 | Mở hồ sơ → Bàn giao → chọn người → xác nhận | Sau khi mở hồ sơ cần ba lần bấm nếu có tối đa bốn người nhận. Bỏ menu một mục. Chọn người chỉ mở xác nhận. Escape trả con trỏ, không đổi phiên bản. Sau chuyển, người cũ không còn đọc được. Từ năm người dùng lại bộ chọn tìm kiếm. |
| 05 | Mở giấy đã đính chính sau ra viện | Giữ so sánh phần sửa và căn cứ. Chưa kiểm xong thì chưa ghi ra viện. Sau ra viện, kiểm lại không đổi người và mốc đã ghi. Gửi lặp hoặc mất phản hồi không tạo thêm phiên bản. |
| 06–07 | Báo cáo → Báo cáo ngày → mở tên KTV có dấu +1 | Chạm hoặc Enter để xem giờ từng người ngay trong dòng. Dòng thủ thuật không nhân đôi. Chạm tên người bệnh vẫn mở chi tiết. Lịch sử thiếu giờ riêng không tự sinh mốc. |
| 08–10 | Báo cáo → Bệnh nhân ra viện → chọn trạng thái | Một lần chọn khi giữ nguyên kỳ. Đang sửa ngày thì giữ nháp và cần Áp dụng, khóa xuất cho đến khi dữ liệu khớp. Hôm nay đặt lại hai mốc, giữ trạng thái. Hồ sơ chờ dùng ngày hoàn thiện, đã ra viện dùng ngày ra viện. Tải tệp báo ngắn, giữ các nhắc xuất lại. |
| 11–13 | Thực hiện → Thêm thao tác → chọn tình huống, ghi nội dung và gửi | Năm tình huống hiện cùng lúc. Hiện tên, mã, giường và công đoạn. Một bước hợp lệ thì chỉ đọc, nhiều bước vẫn chọn đúng bước. Chặn gửi lặp cùng loại và bước đang chờ. Không tự nhả giường hay dừng máy. |
| 14–15 | Điều phối → Nhận xử lý yêu cầu bàn giao → nhập lý do, chọn người và xác nhận | Mở sẵn phần xử lý yêu cầu bàn giao. Nhận báo cáo chưa chuyển người. Đối chiếu người bệnh, pha và người nhận trước khi chuyển. Giữ giờ thực, giường và quyền hoàn tất của người được giao mới. |

## Phạm vi và căn cứ

- [OC-07](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) · POS-04-S2/S5, POS-05-S4, POS-08, POS-15-S4/S5, POS-30-S1/S2, POS-32-S1/S2/S3. Giữ hợp đồng API, quyền theo vị trí, dữ liệu, cách tính chỉ số và các xác nhận có hậu quả.
- [2.m4a, 00:00–00:55](../../requirements/oc07-2026-12-22/2.md) tách hoàn thiện giấy tờ và ra viện. [5.m4a, 46:45–49:25, 52:35–53:50, 56:10–57:30](../../requirements/oc07-2026-12-22/5.md) ưu tiên đối chiếu, giảm nhập lại và nhận diện hồ sơ còn chờ. [7.m4a, 03:30–05:00, 07:55–09:15, 10:30–11:40](../../requirements/oc07-2026-12-22/7.md) phân biệt thời gian thực, người làm và người hỗ trợ.
- Đã đối chiếu giới hạn khai thác hồ sơ ở [Điều 69 Luật Khám bệnh, chữa bệnh](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/12/214-vbhn-vpqh.signed.pdf#page=42). Giao diện chỉ dùng dữ liệu sẵn có theo quyền. Báo cáo nội bộ không cấp giấy ra viện. Ngưỡng bốn người là quyết định trình bày, không hạn chế số người được phép nhận.

## Bằng chứng trên máy thử

- `npm run typecheck`, `npm run lint`, `npm run web:build`, 563 kiểm thử ứng dụng và 179 kiểm thử PostgreSQL đạt. Vite còn cảnh báo chỉ thị `use client` từ thư viện. [Test bàn giao](../../../tests/frontend/course-record.test.tsx) kiểm thu quyền giữa xác nhận và đúng ID khi danh sách dài. Mô phỏng hàm dialog còn thiếu trong jsdom ở test, kiểm bàn phím lại bằng Chrome thật.
- [Chrome lâm sàng](../../../scripts/oc07-clinical-smoke.mjs) với `--headed` và từng bộ `--summary`, `--combined-discharge`, `--paper-closure`, `--record-recheck`, `--workspace-ux`, `--book-draft`. Bao gồm hai lượt bổ sung, bản cũ, đối chiếu trước và sau ra viện, nháp sổ chưa có hồ sơ cuối đợt, cập nhật sáu vị trí, mất phản hồi, Enter lặp, Escape, nhấp ngoài, thu quyền và đổi phiên.
- [Chrome liên vị trí](../../../scripts/oc07-team-smoke.mjs) với `--headed --handoff` và `--headed --overview`. Báo cáo kiểm hai phiên, tải Excel và mở kiểm nội dung hai trang liên kết, đổi cấu hình và chặn sau thu quyền. Đo tràn ngang ở năm khổ gồm cả 768×1024. Nhật ký local dùng tiền tố `tmp/ws-ps-ux3-`, bản báo cáo cuối ở `revision.log` theo tiền tố này.
- Bộ ảnh 1440×900, 1024×768, 390×844 và 320×680 đã kiểm giải mã, kích thước, chọn ảnh, thu phóng và tải tệp. Điện thoại dùng mô phỏng cảm ứng. Chưa đo thời gian thao tác với nhân viên thật hay nghiệm thu bên ngoài cơ sở.

**Đề nghị kiểm tiếp tại quầy** · Thử bàn giao với tên người nhận tương tự nhau, đọc giờ KTV ngay trên báo cáo ngày và đổi trạng thái ra viện khi đang sửa khoảng ngày. Chưa đóng UAT thay người sử dụng.
