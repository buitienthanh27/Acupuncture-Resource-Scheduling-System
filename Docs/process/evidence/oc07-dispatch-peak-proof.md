# OC-07 · Điều phối ca đông và bàn giao Hồ sơ

28/12/2026 · So sánh mốc local `41cc260` trên main với cây làm việc sau mốc ấy. Chỉ dùng hồ sơ giả, PostgreSQL thử và Chrome 159 trên Windows. Chưa triển khai VPS, duyệt G5 hay ký UAT. [Danh sách 82 mục còn mở](oc07-local-queue.md).

## Phạm vi

- POS-28-S6, POS-29-S1/S2/S4/S10 và LAN-04-S6. [Bản trích 5](../../requirements/oc07-2026-12-22/5.md) 00:00–05:00 và 59:00–60:40 về khoảng trống và giờ thực tế. [Bản trích 7](../../requirements/oc07-2026-12-22/7.md) 05:00–10:30 và 11:40–12:20 về người thực hiện và điều phối. Giữ nguyên thứ tự, thao tác xác nhận và giới hạn tài nguyên. Không tạo dịch vụ từ chỗ trống hay lấy giờ dự kiến làm giờ thực hiện.
- POS-05-S1/S2/S4 và POS-15-S3/S4. [Điều 69 Luật Khám bệnh, chữa bệnh](https://vanban.chinhphu.vn/?docid=220829&pageid=27160) và [giới hạn áp dụng đã rà](../yhct-vietnam.md). Giữ căn cứ và lịch sử đối chiếu. Phân người kiểm tra và trả lại là luồng nội bộ. Chưa thay đổi quyền hoặc quy định chuyên môn.

## Thay đổi bộ giải

1. Khi mọi cặp giường và nhân viên đều phù hợp ở mốc sớm nhất và cả hai nhóm sẽ dùng hết cho N lượt trực tiếp giống nhau liên tiếp, mọi hoán đổi đều giữ nguyên thời điểm, tải và khoảng trống. Giữ cặp đầu theo khóa phân hạng cũ. Mỗi lượt vẫn qua bước tạo phương án và kiểm độc lập.
2. Khi toàn bộ lượt đủ điều kiện chỉ có một bước trực tiếp, giữ một lựa chọn cho mỗi nhân viên trên các giường có cùng khoảng bận, cấu hình và khoảng bận của máy cố định. Giữ riêng giường có khả năng khác. Không gộp nhân viên theo chức danh.
3. Khi đã duyệt hết và không có chỗ, dùng lại kết luận cho các lượt giống hệt kề nhau tới khi thay yêu cầu. Không dùng kết luận cắt ngắn để bỏ lượt. Không dùng phép rút gọn cho yêu cầu chờ xét, chỉ định đích danh, có ưu tiên nhân viên cũ, phải khám, cần bác sĩ trực tiếp, chồng pha hay máy ở lượt đó. Bộ so sánh khoảng trống tùy chỉnh chưa khai báo đặc tính vẫn xem xét các hoán đổi.
4. Mỗi lần tính chỉ dựa vào đầu vào hiện tại. Không lưu kết quả sang lần sau. Giữ mức 10.000 phương án, giới hạn thời gian, kiểm phiên bản, khóa và kiểm lại lúc ghi. Lịch bất đồng nhất vẫn có thể đạt ngưỡng. Không suy ra một khoảng trống khi kết quả chưa đủ.

## Đo tại máy phát triển

Dùng dữ liệu đầu vào từ ca thử trên web. Lấy tiền tố hàng chờ đã sắp theo quy tắc hiện hành. Đo hai phiên bản `solve` và `gapFinder` từ Git và bản dựng local xen kẽ, đảo thứ tự mỗi lần. Khởi tạo hàm chấm điểm trước đồng hồ. Mỗi mức bỏ 3 lần làm nóng, đo 21 lần mỗi phiên bản. P50 là giá trị thứ 11, P95 là giá trị thứ 20 sau khi sắp tăng. Chạy `validateSchedule` riêng ngoài thời gian tính. Đây là số đo bộ giải, không phải ngưỡng NFR hoặc thời gian API.

| Người chờ | P50 cũ → mới (ms) | P95 cũ → mới (ms) | Phương án cũ → mới | Ngay / sau / chưa xếp |
| --- | --- | --- | --- | --- |
| 30 | 15,757 → 3,062 | 23,003 → 4,534 | 10.000 → 1.110 | 9 / 9 / 12 |
| 36 | 15,413 → 2,893 | 20,648 → 5,004 | 10.000 → 1.110 | 9 / 9 / 18 |
| 40 | 13,984 → 2,749 | 19,482 → 4,047 | 10.000 → 1.110 | 9 / 9 / 22 |
| 50 | 17,132 → 3,103 | 21,612 → 5,764 | 10.000 → 1.110 | 9 / 9 / 32 |
| 8, có giường đang dùng | 102,111 → 6,965 | 115,512 → 8,438 | 10.000 → 1.218 | 3 / 2 / 3 thiếu chỉ định |

Cả năm mẫu từ `CANDIDATE_LIMIT` sang `BEST_FOUND`. Bốn hàng đầu khớp toàn bộ lịch giữa hai bản. Ca 8 kiểm cùng thứ tự lượt và mốc bắt đầu. Không cam kết tốc độ này cho ca, máy hoặc cấu hình khác.

## Kiểm tại quầy

| Cách mở và thao tác | Kết quả đã đối chiếu |
| --- | --- |
| Điều phối → Lịch tài nguyên → Khoảng có thể xếp | Bốn mẫu 30–50 có 9 giường và 9 nhân viên, còn gần một giờ. Một lượt thử 20 phút cộng 2 phút đệm. Kế hoạch hai đợt đủ 18 người, không có khoảng tiếp cho gói đang xét. Khi đổi gói kiểm riêng trường hợp cần 22 phút, còn 17 phút, thiếu 5 phút. |
| Hai quầy → Bảng điều phối → Phân 9 lượt | Mỗi ca một 200 và một 409 STALE_REVISION. Đúng 9 lượt giữ giường, chưa sinh giờ bắt đầu. Kế hoạch sau không giữ chỗ. Cả hai quầy thấy 9/9 giường ở 1366×768, 1440×900, 1920×1080 và 1024×768. |
| Từng KTV → mở lượt được giao → bắt đầu | Đúng 9 giường và 9 nhân viên khác nhau. Không phân mới khi cả 9 giường đang dùng. Số vẫn chờ tương ứng 21, 27, 31 và 41. |
| Phân thủ công và tự động | Giữ nháp khi mất mạng, chặn bản cũ, giường bận, thiếu đo và hướng dẫn. Ca tự động ghi hai lượt, bước Kéo theo cấu hình bác sĩ, đổi về Gợi ý giữ nguyên việc thật. |
| KTV xin nghỉ → Điều phối bàn giao → KTV mới hoàn tất | Người cũ gửi sau bàn giao bị chặn 404. Hai đoạn nối nhau, không nhân đôi, giữ giờ thực và giường. |
| Sáu vị trí → trả bổ sung → chuyển người kiểm → trả lần hai → ghi ra viện | Đã chờ đủ thời gian vệ sinh. Khi đổi người cùng trạm, phiên cũ nhận 401. Người chưa được giao và người đã giao đi không đọc được lượt. Giữ cả hai yêu cầu, người gửi và hai phản hồi. Từ chối phản hồi cũ, yêu cầu còn mở và mã kiểm sai. Gửi lại cùng khóa không ghi lần hai. Đúng một buổi. |

## Kiểm lại

- `npm run web:build` đạt, Vite có cảnh báo chỉ thị module. `npm run typecheck`, `npm run lint` và ranh giới import đạt. `npm audit --omit=dev` báo 0 ở lần kiểm thư viện chạy ứng dụng.
- Vitest với `--maxWorkers=2` đạt 576 kiểm thử trong tests/unit, tests/http và tests/frontend. Đạt 179 trong tests/integration. Chạy thêm cùng bài sáu vị trí với `CLINICFLOW_WAIT_CLEAN=1` và bộ lọc `OC07 six positions`, không cộng lần chạy này vào tổng. Đã sửa bài thử dùng phiên hết hiệu lực sau khi đổi người, không nới kiểm tra đăng nhập.
- [Đối chiếu phương án](../../../tests/unit/scheduling-parallel.test.ts) gồm thứ tự, thời gian lệch, tải, máy cố định, giữ giường trong tương lai, thủ thuật ngắn chen sau lượt không còn kịp, chế độ ưu tiên và ngưỡng tìm. Kiểm khác biệt với cách duyệt đầy đủ trên ca nhỏ.
- `node --env-file=.env scripts/oc07-schema-check.mjs` trong CSDL thử. 39 migration, 54 bảng, hai cấu trúc khớp. Nâng cấp giữ 5 người, 5 lượt, 4 chỉ định và 19 nhật ký, loại 3 phiên cũ.
- Chạy `node --env-file=.env scripts/oc07-desk-contention.mjs --surge --headed --waiting=36` với 30, 36, 40 và 50. Chạy `node --env-file=.env scripts/oc07-team-smoke.mjs --headed` với từng cờ `--leave-race`, `--gap-review`, `--manual`, `--automatic`. Đặt CLINICFLOW_SHOTS riêng từng lần. Chỉ dùng CSDL thử cô lập. Ảnh và bảng lọc ở `tmp/ClinicFlow-OC07-Dieu-phoi-cao-diem.html`.
- Đã kiểm 142 ảnh trong báo cáo, nút xem cỡ gốc, lọc nhóm và tìm theo mã. Không tràn ngang trang ở 1440×900, 1024×768, 390×844 và 320×680. Ảnh lấy từ 4 ca đông (72), bàn giao (34), khoảng trống (28), thủ công (6) và tự động (2). Dữ liệu được dựng riêng cho từng ca, không tái sử dụng giao dịch thật.
- OpenSpec strict đạt 12/12, schema intent-driven hợp lệ, doctor báo healthy. Kiểm quy trình đạt 9/9. Đối chiếu 82 mã chưa hoàn tất với bảng phân loại, không thừa, thiếu hay trùng. Tiến độ là 172/254 ở thời điểm đo.

Chưa đóng 2.9, 4.24, 7.17. Phần trả bổ sung vừa kiểm thuộc đợt đã kết thúc. Để xử lý sai lệch giữa đợt theo POS-15-S3, cần chốt G2 ở 1.5 về người được giao khi chưa có hồ sơ cuối đợt. Giữ 5.3 và 9.1 mở để duyệt G3 và G5.
