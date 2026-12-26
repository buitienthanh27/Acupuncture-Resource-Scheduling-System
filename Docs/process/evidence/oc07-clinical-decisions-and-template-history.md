# OC-07 · 3.5 và 5.23 · Quyết định chuyên môn và lịch sử mẫu

## Căn cứ

- Tách quyết định rà nhóm ở ngày lịch Việt Nam với rà chuỗi mã sau các lượt hoàn tất. Dùng cùng quy tắc xác định mốc theo người bệnh, đợt và nhóm chính ở Bàn khám, hàng chờ duyệt và Điều phối. Hồ sơ thiếu căn cứ hiển thị cần đối chiếu. Thời điểm được giữ theo nguồn xác nhận đã ghi. [Bản trích 5, 17:20–20:00 và 49:25–50:00](../../requirements/oc07-2026-12-22/5.md) · [Các quyết định Q30, Q48–49 và Q98](../../requirements/oc07-decisions.md) · [POS-11 và POS-12](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md)
- Mẫu gợi ý thủ thuật và số buổi. Bác sĩ đối chiếu, điều chỉnh và ký theo lượt hoặc phạm vi còn lại của đợt. Gói là lựa chọn nhập nhanh. [Bản trích 6, 08:50–10:55](../../requirements/oc07-2026-12-22/6.md) · [Bản trích 9, 10:00–11:35](../../requirements/oc07-2026-12-22/9.md)
- Khi đối chiếu bệnh án và Điện châm, giữ đúng căn cứ, người bệnh, người thực hiện và dữ liệu đã ghi. Mốc ngày 21, chuỗi mã và lựa chọn dùng gói là quy tắc vận hành của phòng khám. [Luật Khám bệnh, chữa bệnh 15/2023/QH15, Điều 69](https://vanban.chinhphu.vn/?docid=207396&pageid=27160) · [Quyết định 486/QĐ-BYT, Điện châm mục 5–7](https://bvyhctpy.yte.daklak.gov.vn/wp-content/uploads/2026/07/Quyet-dinh-486.2026-cua-BYT-dien-cham.pdf)

## Duyệt trong Chrome

| Ảnh | Vị trí và cách mở | Kết quả kiểm |
| --- | --- | --- |
| 01–03 | Bác sĩ được giao mở Bàn khám, chọn nhóm Cổ và mã đã đối chiếu. Bấm Áp dụng mẫu, xem thủ thuật, ghi căn cứ và ký. | Mẫu v1 đưa đúng hai thủ thuật vào chỉ định. API lưu danh sách và nguồn mẫu, để trống gói. Lượt chuyển sang chờ phân giường. |
| 04–05 | Bác sĩ đủ hai quyền mở lượt ở mốc mẫu. Ghi từng căn cứ trong phần rà nhóm và rà chuỗi mã, rồi ký. | Lưu hai quyết định trong một giao dịch. Kiểm đúng mã, bản lịch sử, người, lượt và đợt. Giữ ngày gốc nếu tiếp tục nhóm. |
| 06 | Bác sĩ mở lượt có xác nhận nhóm thiếu căn cứ. | Bàn khám hiện cần đối chiếu. Mốc gốc và số ngày đều trống. |
| 07–08 | Tài khoản có quyền danh mục mở Bệnh và mẫu, chọn tab Mẫu liệu trình. Ngừng mẫu, rồi mở Lịch sử mẫu. | Mẫu v2 hết gợi ý. Lịch sử vẫn đọc được v1 và v2, gồm 10 và 12 buổi dự kiến trong dữ liệu thử. |

Danh sách giữ các trường chọn hiện có và dùng nút Áp dụng mẫu ngay bên cạnh. Ngăn Danh mục tôn trọng tùy chọn giảm chuyển động. Ảnh chụp từ ứng dụng chạy thật với dữ liệu giả ở 1440 × 900, 1024 × 768, 390 × 844 và 320 × 680.

### Rà lại căn hàng ở Bàn khám

Nhóm bệnh chính và Mã bệnh dùng chung một hàng trên màn hình rộng. Gói điều trị và Tổng số buổi dùng chung hàng trong phần Liệu trình. Trên điện thoại, các trường xếp thành một cột theo thứ tự đọc. Trạng thái mẫu và nút Áp dụng mẫu nằm cùng tiêu đề Liệu trình khi có chỗ. Lỗi số buổi hiện sát trường tương ứng.

Kịch bản ký danh sách riêng đo vị trí và chiều cao ô nhập ở bốn cỡ màn. Kiểm tìm mã bằng bàn phím và chọn nhóm bằng chạm mô phỏng. [Kịch bản Chrome](../../../scripts/oc07-clinical-smoke.mjs)

## Ràng buộc dữ liệu và nâng cấp

- Phiên bản ký ghi nguồn mẫu qua ID, nhóm và số phiên bản. Máy chủ kiểm mẫu hiện hành đúng nhóm trước khi ký. Bản đã ký và các công đoạn có thể tiếp tục tham chiếu lịch sử khi mẫu đã ngừng dùng. Danh sách riêng tiếp tục chịu các điều kiện duyệt, số buổi, thủ thuật và kiểm tra khi phân giường hoặc bắt đầu.
- Migration 085 giữ số buổi bắt buộc cho đợt đang điều trị hoặc đã hoàn tất và cho phép gói trống. Khi thêm công đoạn, PostgreSQL kiểm mục, thủ thuật và phiên bản thủ thuật thuộc chỉ định của đúng phiên điều trị, rồi ghi số phiên bản chỉ định. Kiểm cả đường ghi trực tiếp bằng quyền runtime. Số phiên bản của công đoạn cũ được giữ trống nếu chưa có liên kết đã kiểm, giữ dữ liệu gốc khi nâng cấp.
- Kiểm mốc nhóm theo ID người bệnh và đợt với hai người cùng tên, cùng năm sinh. Đổi bác sĩ ở bản chỉ định sau vẫn giữ đúng nguồn gốc. Thử người bệnh trùng tên, nhóm thiếu nguồn, phiên bản mẫu sai nhóm và công đoạn sai mục hoặc sai phiên bản.

## Bằng chứng

- Lint, ranh giới năm tầng, typecheck, build và 466/466 bài unit, HTTP và frontend. Build còn cảnh báo chỉ thị `use client` đến từ phụ thuộc Radix UI.
- 166/166 bài tích hợp PostgreSQL 18.7 trên dữ liệu thử cô lập. [Kiểm thử nâng cấp và luồng sáu vị trí](../../../tests/integration/oc07-web-access.test.ts)
- Kiểm trên Chrome 159 với các ca ký một danh sách riêng, ký chung hai quyết định, thiếu mốc gốc và hồi quy Danh mục. Bộ Danh mục thử qua bàn phím, quyền chỉ đọc, quyền sửa, các phiên bản mẫu và giảm chuyển động. 8 tình huống, 32 ảnh, kiểm được cả 4 cỡ màn trong báo cáo.
- So sánh truy vấn qua khóa chính ở dữ liệu gốc và sau thêm 50.000 phiên cùng 50.000 chỉ định giả. Kết quả trả về giống nhau. Truy vấn từ 5 lên 7 khối trong bộ nhớ đệm, cả hai lần 0 khối đọc từ đĩa. Đo mẫu cục bộ, dữ liệu giả. Từng bản ghi mới được kiểm trong giao dịch, không thêm chỉ mục mới. [Kịch bản đo](../../../scripts/bench-signed-steps.mjs)
- Khi phát hành, triển khai migration 085 trước khi bật luồng ký không theo gói trên web. Lượt này kiểm cục bộ. Bước tiếp theo theo danh sách là 2.25 và 4.36 để rà quy tắc mẫu, số kỹ thuật và phạm vi khi ký lại.
