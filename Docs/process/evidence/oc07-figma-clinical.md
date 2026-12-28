# Ca sáng · Từ Bàn khám đến trả giường

**28/12/2026 · Chrome local · Dữ liệu giả.** Tiếp nối mốc `42050b8` của 7.54 và Tiếp nhận. Dựa trên [đối chiếu prototype Ca sáng](oc07-figma-flow-review.md) đã ghi cho các khung 2-46 đến 2-55. Phạm vi là giao diện web hiện có. Giữ nguyên hợp đồng API, quyền, kiểm tra khi ký, cách xếp lịch và dữ liệu gốc. Hồ sơ được kiểm hồi quy trong luồng liên thông.

## Xem và thao tác

Mở `tmp/ClinicFlow-OC07-UX-Ca-sang.html` trên máy thử. Chọn tình huống và kích thước, dùng chế độ 1:1 để đọc chữ ở cỡ gốc. 56 ảnh chụp ứng dụng đang chạy ở 1440×900, 1024×768, 390×844 và 320×680. Tình huống thuộc các bộ dữ liệu thử độc lập, mã giường và thời gian có thể khác giữa các lượt chạy.

| Ảnh | Vị trí, đường mở và thao tác | Mong đợi và kết quả trên máy thử |
|---|---|---|
| 01–03 | Bàn khám → chọn lượt được giao → bấm nút dưới cùng khi đang lập chỉ định mới | Đạt. Tới nhận định, mã bệnh, căn cứ hoặc phần thủ thuật còn thiếu. Escape giữ nháp. Mẫu chỉ áp dụng khi chọn. Sau khi ký thành công, con trỏ về danh sách và bỏ bộ lọc cũ. Không tự chọn lượt kế. |
| 04, 09 | Điều phối → Chờ phân giường → bấm phần tóm tắt phương án | Đạt. Xem người, giường, máy, nhân viên và giờ. Mở rồi đóng chi tiết chưa giữ chỗ. Xác nhận riêng theo số lượt có thể phân ngay. Ca giường trống nhưng chỉ có phương án tương lai được kiểm riêng bằng test component. |
| 05, 08 | Điều phối → Giao hướng dẫn hoặc bàn giao → chọn người → xác nhận | Đạt. Từ lượt đã chọn cần ba lần bấm để giao. Hiện số người đang hướng dẫn. Khi có trên bốn người nhận, test component kiểm tìm không dấu, đổi từ khóa bỏ chọn cũ và ghi đúng ID. Người cũ không được tiếp tục ghi sau bàn giao. |
| 06–07 | Hướng dẫn → chọn Chờ nhận trên điện thoại → đón đúng người, hoàn tất từng lượt | Đạt. Nút tắt cuộn và chuyển tiêu điểm, chưa nhận hộ. Hai lượt đang làm giảm còn một khi xác nhận một lượt, kể cả khi gửi lại. |
| 10–12 | Thực hiện thủ thuật → chọn lượt được giao → bắt đầu và theo dõi các pha | Đạt. Có tiến độ dù danh sách bước thu gọn. Hai đồng hồ độc lập. Khi Cứu chưa xong không thể kết thúc pha chạy máy. Bàn giao giữ giờ thực và giường, chỉ người nhận tiếp tục. |
| 13–14 | Thực hiện thủ thuật → ghi nhận đã rời giường → vệ sinh → xác nhận sạch | Đạt. Hiện đếm ngược và giờ đủ điều kiện. Hết đếm không tự trả giường. Chỉ người có quyền mới ghi được. Sau xác nhận thành công, tiêu điểm về danh sách việc. |

## Căn cứ và giới hạn

- [6.m4a, 08:50–10:00](../../requirements/oc07-2026-12-22/6.md) và [7.m4a, 07:55–09:15, 10:30–12:20](../../requirements/oc07-2026-12-22/7.md) cho lựa chọn mẫu, phân biệt thực tế với dự kiến và tách người hướng dẫn khỏi KTV. Áp dụng W4, D11, POS-25-S2, POS-28-S1.
- [8.m4a, 00:00–00:32](../../requirements/oc07-2026-12-22/8.md) và [9.m4a, 04:20–05:55, 10:00–11:35](../../requirements/oc07-2026-12-22/9.md) cho danh sách theo chỉ định và nhiều việc cùng lúc. W7, POS-19-S2, POS-27-S9 vẫn giữ duyệt kết hợp, nguồn lực, đúng lượt và giới hạn đọc.
- Đối chiếu [Luật Khám bệnh, chữa bệnh, Điều 62 và 69, trang 39 và 42](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/12/214-vbhn-vpqh.signed.pdf#page=39). Nút đi tới trường thiếu và cách nhóm danh sách là lựa chọn giao diện của phòng khám. Không tự nhập nhận định, quyết định thay bác sĩ hoặc mở thêm quyền xem hồ sơ.

## Kiểm thử đã đạt

- `npm run typecheck`, `npm run lint`, `npm run web:build`, `npm test` (561 ca, 83 tệp) và `npm run test:pg` (179 ca, 57 tệp trên PostgreSQL thử riêng). Bản dựng còn cảnh báo chỉ thị `use client` của thư viện. Nhật ký đợt kiểm cuối trên máy thử ở `tmp/ws-ps-ux2-*.log`.
- [Chrome lâm sàng](../../../scripts/oc07-clinical-smoke.mjs) với `--headed` và từng bộ `--summary`, `--summary --sequential`, `--workspace-ux`, `--category-review --split-review`, `--book-draft`, `--template-scope`, `--unbundled-order --retired-template`. Đã kiểm giữ nháp, mất kết nối, đổi người, ký bản hiện hành, chặn mẫu cũ, hai bác sĩ chia quyền, chặn phương án cũ khi hai phiên cùng ghi, cập nhật Tiếp nhận, trả giấy và bàn giao Hồ sơ. Kiểm thêm Tab, Escape, gửi lặp và thu quyền giữa hiệu ứng. Hàm chụp phục hồi đúng chế độ giảm chuyển động ban đầu.
- [Chrome liên vị trí](../../../scripts/oc07-team-smoke.mjs) với `--headed` và từng bộ `--guidance`, `--dispatch`, `--handoff`. Kiểm 10 lượt, khe ngắn, tăng ca, Kéo cần bác sĩ, bàn giao giữa hai KTV. [Kiểm sơ đồ](../../../scripts/oc07-board-layout.mjs) với chín giường đang dùng thấy đủ lưới 3×3 ở 1024×768, 1366×768, 1440×900, 1920×1080. Tablet dọc 768×1024 có hai cột, điện thoại một cột cuộn dọc. Không cắt nội dung giường.
- [Kiểm component](../../../tests/frontend/clinical-work.test.tsx) xác nhận cập nhật từ dự kiến sang có thể phân không tự gửi lệnh, tìm người hướng dẫn, đếm giờ và quyền xác nhận sạch. Kiểm cả 56 ảnh gốc trong báo cáo, kích thước, tải ảnh và chuyển tình huống.

**Cần duyệt tại quầy** · Thử nút đi tới trường thiếu, vùng bấm phương án và chuyển nhanh sang Chờ nhận. Chưa đo thời gian thao tác với nhân viên thật. Các kích thước điện thoại dùng trình duyệt mô phỏng. Còn kiểm LAN-01-S3 trên thiết bị thật ngoài phòng khám khi có môi trường được duyệt. Giữ 7.41 mở.
