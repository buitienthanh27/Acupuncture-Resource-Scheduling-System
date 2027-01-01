# OC-07 · Rà 42 mục sau mốc 06e02e3

01/01/2027 · [Mốc đã đẩy lên main](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/06e02e3d601bb29c7d291aba6696a699ef35171d). Các thay đổi kiểm thử bên dưới được thực hiện sau mốc này trên máy phát triển. Chỉ dùng dữ liệu giả, PostgreSQL 18 tạm và trình duyệt trên một PC. Không triển khai lên VPS, thay đổi Transport, mở quyền thật hay kết nối kho Microsoft 365.

## Còn gì để nghiệm thu

Đối chiếu từng mã với [OpenSpec](../../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md), [danh sách hiện trường](oc07-onsite-remaining.md) và [phần hỗn hợp](oc07-mixed-audit.md). 218/260 đã đánh dấu. 42 mục dưới đây không trùng nhau.

| Số mục | Mã | Việc còn thiếu |
| ---: | --- | --- |
| 10 | 1.2, 1.3, 1.4, 1.5, 1.6, 1.11, 1.13, 1.16, 1.19, 5.3 | Chốt tải, chi phí, mẫu và ca thật với người phụ trách. Duyệt manifest và nâng cấp bản đích. |
| 10 | 6.11, 7.41, 8.11, 8.12, 8.13, 8.14, 8.16, 8.19, 8.25, 9.3 | Đo hai thiết bị, hai mạng, sáu vị trí và UAT tại cơ sở. |
| 14 | 1.18, 8.1, 8.2, 8.3, 8.4, 8.6, 8.7, 8.8, 8.9, 8.10, 8.21, 8.22, 8.23, 8.24 | VPS khách hàng, HTTPS, khởi động và quay lui, OneDrive tổ chức, khóa tách riêng, lưu và phục hồi trên thiết bị đích. |
| 4 | 1.14, 8.15, 1.20, 8.20 | Thử đầu đọc bằng thẻ giả, mẫu đã ẩn danh, người nhận và phần mềm cũ. Đối chiếu ngoại lệ W6–W9. |
| 1 | 1.17 | ADR-0005 đã duyệt. Cần đối soát giá trị và đo tải 34C tại đích. |
| 3 | 9.4, 9.5, 9.6 | G6 đối chiếu ứng viên và quyết định phát hành, quyền triển khai riêng và G7 sau triển khai. |

Ba nhóm đầu tạo thành 34 mục. Hai nhóm kế tiếp là 5 mục hỗn hợp. Khi rà 34C, đã sửa `outstandingEvidence` từ 38 thành 39 để tính cả 1.17 còn chờ đối soát và đo tải tại đích. Cộng 3 mốc phát hành là 42 mục mở. Không dùng kết quả local để đóng các mục này.

## Tiếp nhận và đối chiếu dữ liệu

- **1.14, 8.15, POS-17-S1 và 5.14A.** [Tệp 1, 00:40–01:40](../../requirements/oc07-2026-12-22/1.md), [tệp 6, 10:55–12:20](../../requirements/oc07-2026-12-22/6.md). Trên web mặc định, mô phỏng đầu đọc dạng bàn phím bị ngắt. Nhấn Enter báo lỗi, ô trống còn focus và không gọi API đối chiếu. Đóng bằng Escape, tìm mã BN-QR-02 không có thẻ, mở đúng hồ sơ. Tải lại, quét mã trùng BN-QR-01, hiện đúng cảnh báo sau một lần gọi. Số lượt, số hồ sơ, phiên bản, ngày sinh và số đã lưu không đổi. Không có quyền hay yêu cầu ảnh ở chế độ này. Bài thử ảnh riêng chạy trong môi trường giả. Kiểm cả bốn cỡ 1440×900, 1024×768, 390×844, 320×680.
- **1.17, W8A.** [Tệp 2, 03:55–05:05](../../requirements/oc07-2026-12-22/2.md), [tệp 5, 17:20–20:00 và 46:45–49:25](../../requirements/oc07-2026-12-22/5.md). Kiểm lại đổi giờ qua mốc giá vẫn giữ 80.000 đến khi xác nhận riêng 90.000, lịch sử còn nguyên. Chế độ C hòa 10/10/2 giữ chưa phân bổ. Kiểm 30.000 dòng giả, truy vấn theo ngày và đối tượng trả cùng 6 và 3 dòng, số khối từ 7.503 còn 5 và 6.
- **1.20, 8.20, W2 và W9.** [Tệp 5, 15:00–20:00, 50:00–52:35 và 57:30–59:00](../../requirements/oc07-2026-12-22/5.md). Đầu nhận thử nay dùng [bộ xuất Excel của ứng dụng](../../../src/backend/infrastructure/excel/daily-workbook.ts). Thử gửi lại cùng mã yêu cầu, đối chiếu mã tệp và byte. Ghi ra đĩa rồi đọc lại, so SHA-256, từng ô của hai trang, người, đợt, phiên bản, ngày có mặt, mã lần thực hiện và giờ hoàn tất tại Việt Nam trước khi tạo bằng chứng giả. Chặn tệp hỏng, thiếu hoặc thừa trang, nhầm người, đợt hoặc giờ. Tải tệp, xác nhận lưu và đối chiếu từng trường W9 là ba việc riêng.
- [Giới hạn G3](oc07-g3-values-identity.md) theo [Điều 69, 110 Luật Khám bệnh, chữa bệnh](https://xaydungchinhsach.chinhphu.vn/toan-van-luat-15-2023-qh15-kham-benh-chua-benh-119231127164453959.htm) và [Điều 4 Nghị định 356/2025/NĐ-CP](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/01/356-nd.signed.pdf#page=3). Không thay quy tắc chuyên môn, quyền ảnh, chính sách giá nội bộ hay quy trình BHYT.

## Hai phiên Chrome và máy dùng chung

Chrome 159 trên Windows, hai hồ sơ trình duyệt với chứng thư thử riêng. Kiểm nâng cấp từ 26 lên 62 bảng theo manifest, giữ dữ liệu cũ, thu hồi 3 phiên cũ và không cấp quyền tự động. Kiểm chặn quyền ảnh trước khi phục vụ trạm. Thay chứng thư HTTPS thử, tải tài nguyên, đăng nhập, nhận SSE rồi đăng xuất. Mất mạng trước ghi không phát lệnh. Mất phản hồi sau commit còn một lần hoàn tất và một nhật ký. Phiên bản cũ nhận 409, trạm bị thu hồi nhận 403.

| Ca | Quan sát local tính bằng ms |
| --- | --- |
| Hướng dẫn và Điều phối | Mất mạng đến ẩn dữ liệu 19, nối lại đến có thao tác 203, từ POST đến dòng Điều phối hiển thị 263, thu hồi trạm đến lúc ẩn 53 |
| Gỡ quyền Đo khi có hai phiên | PATCH 32, kết thúc hai luồng SSE sau 799 và 93, ẩn dữ liệu sau 801 và 100, kết nối lại 38, thu hồi trạm đến lúc ẩn 75 |

Thử đầu phát hiện kịch bản muốn bấm lại nút Đo đã mất quyền. Đã tách phép đo, kiểm nút biến mất. Một lần khác tài nguyên web đổi tên giữa lúc tải lại trả 404. Loại lần lỗi, chạy lại trọn ca trên bản dựng ổn định. Hai ca có dấu bản dựng khác nhau, không gộp để kết luận đạt ngưỡng. Sau chuyển người, Back không mở dữ liệu cũ và không thể tải tệp của phiên trước. Đổi chế độ từ trạm còn quyền và gửi lại chỉ tạo một nhật ký, không thay giữ chỗ.

## Tải khi sao lưu và phục hồi

20 phiên HTTPS kèm SSE, 6 vị trí. 2.414 quan sát gồm cả kết quả từ chối mong đợi. Không ghi nhận lỗi ngoài dự kiến hoặc hết giờ. Danh sách công việc có p95 564 ms ở 20 mẫu đầu, 386 ms ở 120 mẫu kế, 277 ms ở 420 mẫu khi sao lưu. Hai phản hồi phân giường 200 và hai 409 do phiên bản cũ. 14 lần đọc giá trị thiếu quyền trả 403. Không tính các từ chối này là đã ghi hoặc đã xem.

- Kiểm lịch trùng, bù lịch, thiếu chỗ và dữ liệu tạm sai. Trong ba lần tạo, giữ hai bản tốt. Phục hồi cách ly từng bản, kiểm 62 bảng, 10 hồ sơ, 10 lượt, 7 chỉ định, 13 liên kết tài khoản với vị trí và 19 nhật ký mỗi bản. Thời gian từng lượt kiểm 14,585 và 14,948 giây. Chặn dùng bản cũ sau khi nguồn phát sinh ghi. Chưa đo RTO vận hành.
- Lấy mẫu 9 giai đoạn, khoảng 100 ms. Mức giảm dung lượng trống lớn nhất quan sát khi sao lưu 159.653.888 byte, khi phục hồi 299.335.680 byte. RSS lớn nhất của tiến trình Node 382.267.392 byte. Tại các mốc đếm tệp, hai bản giữ lại chiếm 114.382.722 byte và thư mục thử khi phục hồi đạt 1.072.397.495 byte. Các tiến trình khác cùng dùng ổ. Không suy ra đỉnh liên tục hoặc RAM cả máy từ số này.
- [Dự toán một ổ](../../architecture/08-web-vps.md) với 120 lượt/ngày và 300 ngày/năm. 50 kB/lượt cần 114 GB sau 5 năm và 174 GB sau 10 năm. 100 kB/lượt tương ứng 174 và 294 GB. Đây là giả định quy hoạch, chưa đủ căn cứ chốt cấu hình cho khách.

## Đính chính và bằng chứng

Bài 8.20 trên 4 lượt, 7 pha và 5 lần thực hiện đạt. Gửi lại cùng yêu cầu không sinh tệp mới. Biên nhận ghép sai tệp bị từ chối. Trước sửa, ba kỳ lần lượt là 80.000, 160.000 và 170.000 đồng. Sau sửa, ba kỳ là 160.000, 80.000 và 170.000 đồng, cùng 5 mã lần thực hiện, tổng 410.000 đồng. Chỉ kỳ 1 và 2 phải xuất lại. Cả ba tệp gốc tải lại đúng từng byte. Các trường W9 cũ phải kiểm lại, trường ở ngày mới chờ đối chiếu. Không ghi nhận thay phần mềm đích.

Trên Chrome, bài hai kỳ 7.46 kiểm mất mạng, phục hồi kết nối, trạng thái chờ và đã lưu, đính chính qua nửa đêm, thu hồi quyền xem và tải. Ngày ra viện và dữ liệu chuyên môn gốc không bị sửa. Thư viện ảnh cục bộ `tmp/ClinicFlow-OC07-42-review.html` tập hợp 30 tình huống, 102 ảnh chụp từ các ca đạt. Đã thử mở đủ ảnh ở chiều rộng 1440, 390 và 320 px. Ảnh và dữ liệu đo chỉ nằm trong thư mục thử.

Kiểm kiểu và lint đạt. Bộ npm đạt 675/675 trong 92 tệp trên cây làm việc. Kiểm tệp Excel 3/3. Đối chiếu phạm vi và phép đo 16/16, gồm 10 ca đo. OpenSpec strict 12/12, schema intent-driven, doctor, 9 kiểm tra quy trình và Git diff đạt. Không chạy lại G5 hoặc xác nhận gói 9.4 cho đợt bổ sung công cụ này.

## Cách kiểm lại

Dựng web một lần bằng `npm run web:build`. Dùng CSDL thử cô lập, không thay bản dựng trong lúc chạy. Với các lệnh trực tiếp, cấu hình biến môi trường CSDL thử trước. Thư mục ảnh do `CLINICFLOW_SHOTS` chỉ định riêng cho mỗi ca.

```sh
node scripts/oc07-identity-ui.mjs
node scripts/oc07-service-values.mjs
node --test scripts/demo/check-period-workbook.mjs scripts/web/check-nfr.mjs
node scripts/oc07-shared-calendar.mjs --three-periods
node scripts/oc07-clinical-smoke.mjs --record-recheck --midnight --period-review --headed
node scripts/oc07-station-smoke.mjs --upgrade --renew --disconnect --measure-station --samples --headed
node scripts/oc07-station-smoke.mjs --rights --measure-station --samples --headed
node scripts/oc07-restore-drill.mjs --load --samples
```

Đọc từng tệp đo trong `tmp` bằng `node scripts/web/nfr.mjs <tệp>`. Giữ riêng mã bản dựng, cấu hình và môi trường. Kiểm thiếu lần phục hồi, thiếu phiên bị ẩn và gán lại nhãn môi trường. Chỉ dùng phép đo trên hạ tầng đích có ngưỡng đã duyệt giữa hai lần độc lập để nghiệm thu.
