# OC-07 · 7.42 · Khoảng trống, hồ sơ và báo cáo

28/12/2026 · Sau mốc 7.46 `9c26b26` trên main. Chrome 159, web local, PostgreSQL 18, dữ liệu giả trong schema dùng riêng cho từng kịch bản. Không chạy trên dữ liệu phòng khám.

## Xem và đối chiếu

Mở `tmp/ClinicFlow-OC07-742-review.html` trên máy thử. Chọn tình huống, kích thước và **Tỉ lệ 1:1** hoặc tải PNG. 72 ảnh ứng dụng thực ở 1440 × 900, 1024 × 768, 390 × 844 và 320 × 680. Ảnh 01–07 dùng bộ Điều phối, 08–14 dùng bộ đính chính và 15–18 dùng bộ tồn cuối ngày. Ảnh và log trong `tmp` chỉ có trên máy thử.

| Ảnh | Vị trí và thao tác | Kết quả đã kiểm so với yêu cầu |
|---|---|---|
| 01–02 | Điều phối → Lịch tài nguyên → P02 → Khoảng trống | Phạm vi phòng, khoảng liên tục dài nhất và mục tiêu 30 phút hiện riêng. Số phút trọn có thể dùng, mốc giờ có giây khi cần. Chỉ xem, không đặt chỗ. |
| 03–04 | Lọc theo gói, gõ “cuu”, Enter, mở phương án cùng giờ | 22 phút đủ Cứu cần 17 phút, dư 5 phút. Các giường thay thế của cùng nhân viên vẫn thuộc một khung giờ. Không ghép máy của phương án khác. Escape trả focus về nút mở. |
| 05 | Trạm Điều phối khác → Nhận việc → tắt rồi bật nhận điều trị của CF7-T4 | SSE gỡ phương án cũ và giữ lựa chọn Cứu. Chỉ mở rộng khi chọn xem tất cả gói. Khi nguồn lực trở lại, tự thấy lại kết quả đúng gói. |
| 06 | Điều phối → Bảng điều phối → Chi tiết CF7-07 | Có lượt tạm vắng. Cuối ca còn 45 phút trọn. Lượt tuần tự cần 45 phút điều trị cộng 2 phút đệm, hiện thiếu ít nhất 2 phút. Không xếp vượt giờ. KTV không nhận kế hoạch từ API. |
| 07 | Điều phối → Lịch tài nguyên sau giờ nhận | Thông báo ngừng nhận và kết quả không còn khoảng đủ nguồn lực hiện riêng. Kết quả chưa tính xong có thông báo riêng. |
| 08–09, 14 | Hồ sơ → đợt được giao → Đối chiếu kỳ | Tách ngày có mặt và số thủ thuật hoàn tất. Đính chính qua nửa đêm giữ hai nhắc xuất lại. Thu hồi quyền xem kỳ rồi tải lại thì ẩn dữ liệu kỳ. |
| 10–13 | Báo cáo → Báo cáo ngày → tra ngày trước và sau đính chính | Một lần hoàn tất chuyển từ 21/12 sang 20/12. Ngày cũ không có dòng dịch vụ. Tách số bệnh nhân, số lần thực hiện và người tham gia. Giữ tệp gốc cùng hai nhắc xuất lại. |
| 15–18 | KTV, Bàn khám, Hồ sơ → Tồn cuối ngày | Quá giờ còn chờ kiểm tra. Bác sĩ kiêm nhiệm chỉ thấy việc được giao. Hoàn thiện và ghi ra viện xét riêng. Không ép ra viện đợt đang mở. |

## Căn cứ và ràng buộc

- [Tệp 5](../../requirements/oc07-2026-12-22/5.md) 00:00–02:30, 02:30–05:00, 59:00–60:40 và D01, POS-29-S1. Dồn phần chưa bắt đầu, đối chiếu thời gian, máy và người. Mục tiêu 30 phút và ví dụ 45 + 2 là tham số vận hành và dữ liệu thử của khách hàng. Không quy định thời lượng chuyên môn mới. Đối chiếu [hướng dẫn kỹ thuật YHCT của Bộ Y tế](https://ydct.moh.gov.vn/static/files/uploads/d01f9a27a150dd744baf023670052fe32fd2a04e7d657198c6fd790605154dfb.pdf#page=1).
- [Tệp 2](../../requirements/oc07-2026-12-22/2.md) 00:00–05:05, tệp 5 15:00–17:20, 36:35–37:30 và [đối chiếu 7.46](oc07-period-ux.md). W2, W5, D07, POS-26-S1 và POS-30-S2 giữ riêng trách nhiệm hồ sơ và người được giao. Dùng [Điều 69 Luật Khám bệnh, chữa bệnh](https://xaydungchinhsach.chinhphu.vn/toan-van-luat-15-2023-qh15-kham-benh-chua-benh-119231127164453959.htm) để rà giới hạn truy cập hồ sơ.
- Máy chủ bổ sung thời gian còn, điều trị, đệm và tổng cần vào từng dòng `plan.shortfalls`. Giữ phép tính thiếu tối thiểu, chỉ với lượt tuần tự thiếu chỗ, không cần khám hoặc chồng pha. Giữa thủ thuật áp dụng khoảng cách cấu hình. Cuối lượt lấy phần dài hơn giữa chuyển lượt và vệ sinh một lần. Giữ nguyên thuật toán ưu tiên, giao dịch ghi, phân quyền, lược đồ và chỉ mục.
- Giao diện nhóm theo phòng, thời điểm đầu và cuối, ID và phiên bản gói, tổng phút cần. Giữ nguyên từng bộ giường, người, máy. Không cộng các lựa chọn thành số khách. Ngăn chỉ đọc dùng Sheet và SearchSelect chung.

## Bằng chứng local

| Bộ kiểm | Kết quả | Tệp log trong tmp |
|---|---|---|
| npm test, npm run test:pg | 540/540 và 179/179. Có cận 47 phút, thiếu một phần phút, ưu tiên lượt trước khi vừa đủ, lọc theo phòng, thay đổi kế hoạch và bộ lọc hết kết quả. | ws-742-unit4.log, ws-742-pg.log |
| npm run typecheck, lint, web:build | Kiểm kiểu và biên kiến trúc, dựng web. Cảnh báo đóng gói chỉ thị use client từ phụ thuộc Radix. | ws-742-type4.log, ws-742-lint4.log, ws-742-build4.log |
| node --env-file=.env scripts/oc07-team-smoke.mjs --gap-review --headed | Hai phiên Điều phối, vị trí KTV, 28 ảnh. Bản đầu bị cắt tên bộ lọc ở 320 px, đã sửa và kiểm lại chiều rộng chữ, chiều cao lịch, giảm chuyển động, bàn phím. Đối chiếu nguyên trạng bảng lượt, phiên, bước và giữ chỗ trước và sau. | ws-742-gap.log |
| Cùng script với --dispatch, --room, --overview và scripts/web-access-smoke.mjs | 10 lượt, tăng ca, đổi phòng khi mất chỗ, Kéo cần bác sĩ. Quyền theo vị trí, thu hồi quyền, hai báo cáo, 2 lần làm và 3 dòng tham gia, 4 biên nhận XLSX. | ws-742-recheck.log, ws-742-room2.log, ws-742-reports.log, ws-742-access.log |
| scripts/oc07-shared-calendar.mjs --three-periods | Ngày 07 kiểm hai lần, ngày 03 vắng không sinh dịch vụ. 4 lượt, 7 bước, 5 lần thực hiện, 3 kỳ. Gửi lại đính chính chỉ có hai kỳ cần xuất lại, 3 tệp cũ còn nguyên. | ws-742-calendar.log |
| scripts/oc07-clinical-smoke.mjs --record-recheck --midnight --period-review --headed và scripts/oc07-record-desk-smoke.mjs | Đúng quyền, đúng người, qua nửa đêm, ngoại tuyến, thu hồi quyền, lọc tồn sau bàn giao. | ws-742-period.log, ws-742-backlog.log |
| Báo cáo ảnh | Chrome giải mã 72 PNG và kiểm kích thước, không tràn ngang trang xem, tên tệp tải. | ws-742-gallery.log |

**Giữ mở 7.42 và 7.46.** POS-31-S1 theo W8 đã có kiểm thử phần tính giá và quyền tại `tests/unit/versioned-ports.test.ts`. Chưa kiểm được màn hình báo cáo giá trị và đóng góp bằng tiền vì phần tài chính đang hoãn. Chưa đo với nhân viên hay thiết bị thật, chưa thử VPS. Cần duyệt mức dễ đọc của các lựa chọn cùng giờ và giải thích thiếu đệm. Đề xuất tiếp theo là 7.41, rà web, lịch sử, mẫu và hướng dẫn.
