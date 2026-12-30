# OC-07 · Báo cáo ngày và tải Hướng dẫn

30/12/2026 · Sau [0145509](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/014550933262db3f0dfa70bbba9358674321f005) · Dữ liệu giả, một máy Windows. [Danh sách nghiệm thu còn mở](oc07-onsite-remaining.md).

## Căn cứ

- Khách hàng cần ghi nhận việc thực hiện ở [tệp 5, 36:35–37:30](../../requirements/oc07-2026-12-22/5.md), theo dõi theo ngày ở [tệp 7, 03:30–05:00](../../requirements/oc07-2026-12-22/7.md) và tách đã giao, đang hướng dẫn, đã xong ở [tệp 9, 04:20–05:55](../../requirements/oc07-2026-12-22/9.md).
- Theo [quy trình web](../../requirements/oc07-web-review.md) và [POS-31, POS-32](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), một lần làm nhiều người vẫn tính một lần trong tổng. Đây là chỉ số vận hành của phòng khám. Không suy ra tiền công, giá dịch vụ, công khám hoặc phạm vi hành nghề.
- Đối chiếu bảo mật thông tin hồ sơ theo [Điều 69 Luật Khám bệnh, chữa bệnh](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/12/214-vbhn-vpqh.signed.pdf#page=42). Giữ quyền hiện hành. KPI chỉ trả số lượng hướng dẫn. Không thêm mã người bệnh, nhân viên hay tài khoản vào phần tổng hợp KPI.

## Cách xem và đối chiếu

1. **Báo cáo → Báo cáo ngày** với quyền `reports:daily-execution:export`. Chọn ngày có lần thực hiện đã hoàn tất, mở **Theo nhân viên**. Độ dài thanh là số lần tham gia chia cho số thủ thuật hoàn tất trong phạm vi đang xem. Một thủ thuật có thể xuất hiện ở nhiều thanh. Tổng ngày đếm theo cặp phiên điều trị và lần thực hiện. Một người nhận lại trong cùng lần chỉ được tính một lần. Lịch sử nhập được ghi riêng trong số đã hoàn tất. Gián đoạn và chưa kết thúc không được tính vào số hoàn tất.
2. Chọn nhân viên để lọc theo ID trên cả ngày, giữ thủ thuật đang chọn, về trang đầu. Mở dòng nhiều người để xem từng khung giờ. Bấm tên có dấu × để bỏ lọc nhân viên. Không tải thêm dữ liệu khi mở ngăn. Bộ lọc đã đổi nhưng chưa áp dụng, vượt giới hạn hoặc mất quyền đều không hiện bảng tổng hợp cũ.
3. **Báo cáo → KPI vận hành → Tổng quan** với quyền `reports:read`. Ở **Lúc cập nhật**, chỉ tính lượt Hướng dẫn đang thực hiện và số người đang phụ trách. Danh sách chi tiết theo người vẫn thuộc Điều phối. Chọn ngày quá khứ chỉ đổi phần trong kỳ. Khi xuất KPI, hai số nằm ở nhóm lúc cập nhật. Nguồn trước migration 062 không có bảng giao việc nên ẩn hai chỉ số trong giao diện và Excel.

## Đối chiếu trên Chrome

Chạy `scripts/oc07-team-smoke.mjs --overview --headed` với bản web vừa dựng. Chrome 159, hai phiên cô lập, ảnh thật từ dữ liệu giả. Kiểm 1440 × 900, 1024 × 768, 768 × 1024, 390 × 844 và 320 × 680. Điện thoại và máy tính bảng là khung nhìn mô phỏng.

| Ca kiểm | Mong đợi | Đã quan sát |
| --- | --- | --- |
| Một lượt, hai thủ thuật, Xoa bóp có bàn giao | 2 thủ thuật, 3 lần tham gia | B, C, D mỗi người 1. Lọc B còn 1 dòng, mở vẫn thấy B và C với hai khoảng giờ, bỏ lọc về 2 dòng. |
| Tải Hướng dẫn | Không tăng tổng chờ | 10 lượt chờ, 1 lượt tạm vắng tách riêng. 1 lượt đang hướng dẫn và 1 nhân viên. Chọn ngày cũ vẫn phản ánh lúc cập nhật. |
| Truy cập bàn phím và cảm ứng | Không tràn, thoát trả focus, lọc theo mã đúng | Enter, Escape, chạm, giảm chuyển động trên màn hẹp đều đạt. Đã sửa lệch cột số đếm và cắt năm ở ô ngày trên điện thoại. |
| Đối chiếu hai trạm | Bảng và Excel nhất quán, quyền bị thu hồi chặn truy cập | Hai phiên, ba cặp phiên bản 12/1, 13/2, 14/3. Mỗi cặp kiểm 6 biên nhận Excel. Thiết lập cũ bị từ chối, trạm B mất quyền, A vẫn làm việc. |

## Hồi quy


- `npm.cmd test` đạt 603/603 trên 86 tệp. Bao gồm 52 dòng qua hai trang, một ca gián đoạn, nhận lại sau bàn giao, nhập lịch sử, tên trùng mã khác, thiếu quyền và quá giới hạn. Khi vượt giới hạn không trả số liệu một phần.
- `npm.cmd run test:pg` lần đầu có 6 ca lỗi vì bộ dữ liệu trước 062 chưa có bảng phân công. Đã kiểm tra sự tồn tại của bảng bằng `to_regclass` trong cùng giao dịch đọc. Không bắt và bỏ qua lỗi truy vấn hoặc lỗi quyền. Thêm kiểm tra KPI và Excel cho nguồn cũ. Chạy lại trọn bộ đạt 182/182 trên 58 tệp sau 200,73 giây.
- `npm.cmd run lint`, `npm.cmd run typecheck`, `npm.cmd run web:build` đạt. Vite có cảnh báo chỉ thị "use client" trong thư viện khi đóng gói. Không thay migration hoặc chỉ mục. Kết quả ngày lấy từ tập người thực hiện đã được kiểm quyền trước khi phân trang. KPI dùng lại truy vấn phân công đang mở ở cùng giao dịch đọc.
- Báo cáo xem riêng trên máy có 14 tình huống, 39 ảnh PNG. Kiểm mở toàn bộ ảnh trong Chrome ở 1440 × 900, 390 × 844 và 320 × 680. Không lưu ảnh vào Git.
- Chưa chạy lại trọn G5 cho các thay đổi sau 0145509. Không dùng kết quả 28 bước ở mốc trước thay cho phiên bản mới. 4.42, 7.42, 7.46 và 8.17 tiếp tục mở vì còn phần giá máy hoặc báo cáo giá trị. 8.16 và 8.25 chờ kiểm trên thiết bị thật. Không triển khai ra máy chủ.

## Kiểm bổ sung biểu đồ và bộ lọc · 30/12/2026

- Báo cáo → KPI vận hành. Xem cột lượt tiếp nhận trong kỳ và thanh sử dụng nguồn lực. Khối hiện tại phân nhóm chờ và biểu đồ vành khuyên giường. Kỳ cũ không đổi ảnh chụp hiện tại. Thử 17 lượt tiếp nhận, 10 lượt chờ, 1/9 giường đang điều trị. Không tính giữ chỗ như đang điều trị. Khi thiếu mẫu số nhân lực hiển thị dấu gạch.
- Báo cáo ngày. Cột theo giờ hoàn thành, phân bố thủ thuật và tổng hợp nhân viên. Tách nhập bù khỏi giờ thực hiện. Một lần nhiều người làm chỉ góp một lần vào biểu đồ. Kiểm cả hai trang của 52 dòng có 51 lần hoàn tất, ngưỡng xuất, khoảng giờ và mốc nửa đêm. Bộ lọc điện thoại dùng biểu tượng, nhãn điều kiện đang áp dụng và nút xóa lọc.
- Bệnh nhân ra viện. Biểu đồ dùng ngày hoàn thiện khi đang chờ và ngày ghi ra viện khi đã ra viện. Tổng cùng phạm vi lọc, không lấy 50 dòng đầu làm cả kỳ. Chọn cột bằng chuột, chạm hoặc phím mũi tên, Home, End. Chặn xuất khi ngày nháp không hợp lệ.
- Liệu trình vượt số buổi. Nhãn cột khi thu gọn, thanh thể hiện số vượt trong số đã thực hiện. Thử tìm không khớp, xóa lọc ở 320 và 390 px. Chưa chụp trường hợp có đợt vượt mới. Giữ bảng công việc cho Ngày cần xuất lại.
- Chrome có cửa sổ, màn 1440×900, 1024×768, 768×1024, 390×844 và 320×680. Kiểm thao tác bàn phím, chạm, giảm chuyển động và thu hồi quyền. [Hai trạm](oc07-mixed-audit.md) đối chiếu 18 kết quả Excel qua ba phiên bản. Hai tệp xem ảnh cục bộ gồm 47 ảnh báo cáo và 68 ảnh Hồ sơ, cấu hình, đã kiểm giải mã từng ảnh ở 1440, 390 và 320 px.
- Đo thăm dò truy vấn tổng ra viện bằng EXPLAIN (ANALYZE, BUFFERS) trên bảng tạm 100.000 đợt giả, khóa chính UUID, phân bố 5 phút một đợt. Ngày 31/03 có 87 chờ và 175 đã ra viện. Lọc theo trạng thái và tính độc lập theo ngày Việt Nam khớp. Chưa có chỉ mục biểu thức, truy vấn đọc toàn bảng mất 10,706 ms, 901 khối đệm cục bộ trúng, 0 đọc. Thử chỉ mục riêng cho đợt hoàn tất theo mốc coalesce và ID còn 0,386 ms, 109 trúng, 0 đọc, tốn 3.702.784 byte. Hai lô chèn 10.000 dòng trước và sau lần lượt 61,775 ms và 84,153 ms. Lô sau trên bảng lớn hơn, chưa đủ kết luận chi phí ghi thực tế. Đã rollback. Chưa thêm migration hoặc chỉ mục trên bảng thật. Cần đo cùng truy vấn danh sách, tải ghi và khóa khi nâng cấp trên bản sao cùng cấu trúc trước khi áp dụng.
- npm test đạt 607/607, test:pg đạt 182/182. Lint, ranh giới import, typecheck và web:build đạt. Vẫn có cảnh báo đóng gói chỉ thị use client của thư viện. Không dùng các phép đo local làm cam kết tải ở cơ sở.
