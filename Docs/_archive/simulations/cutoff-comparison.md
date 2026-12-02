# Giả lập ngừng nhận cuối ca hoặc trước 20 phút

| Thuộc tính | Giá trị |
| --- | --- |
| ID / ngày ghi | SPIKE-END-001 / 16/11/2026, Asia/Bangkok |
| Nguồn yêu cầu | Người dùng yêu cầu giả lập trường hợp cuối ca hoặc trước 20 phút trong chat dự án |
| Cách hiểu đang dùng | Ngừng tiếp nhận người mới; không phải ghi nhận nghỉ thực tế của nhân viên hoặc bắt buộc dừng mọi điều trị tại giờ ca |
| Trạng thái | Đã chạy phép tính khám phá trên dữ liệu giả; chưa chọn policy vận hành hoặc hoàn thành scheduler sản phẩm |
| Tái lập | Chạy `node Docs/simulations/cutoff-comparison.mjs --write` từ root repository |
| Bằng chứng | [Calculator](cutoff-comparison.mjs), [manifest/input hashes/lịch chi tiết/validation](cutoff-comparison-results.json) |

Cập nhật theo DEC-PRODUCT-021 ngày ghi 16/11/2026: hai mốc cutoff dưới đây chỉ là giả định của phép so sánh đã chạy. Phần mềm không bắt cơ sở chọn một mốc, giới hạn làm thêm hoặc quyết định giờ nghỉ; có dữ kiện thì ghi nhận, không có thì không phát sinh ràng buộc này. Kết quả cũ không là bằng chứng phải áp dụng chính sách ngừng nhận.

## 1. Hai chính sách được so sánh

| Ca | A — nhận đến cuối ca | B — ngừng nhận trước 20 phút |
| --- | --- | --- |
| 07:30–11:30 | Nhận người có mặt tới 11:30, bao gồm đúng mốc | Nhận tới 11:10, bao gồm đúng mốc |
| 13:30–17:00 | Nhận tới 17:00, bao gồm đúng mốc | Nhận tới 16:40, bao gồm đúng mốc |

Người đã nhận vẫn có thể chờ, bắt đầu hoặc hoàn tất sau các mốc này. Nếu muốn ngừng bắt đầu lượt mới hoặc bảo đảm nghỉ đúng giờ, cần rule khác. Việc chọn cách hiểu này cho phép tính không xác nhận giờ nghỉ của từng nhân viên.

## 2. Dữ liệu giả và giới hạn

- Cùng 9 giường, 9 máy và 6 nhân viên cho cả hai chính sách; các số độc lập, không cố định một nhân viên/giường. 6 người là tham số thử, không phải đề xuất staffing đủ vận hành.
- Một người đến mỗi 5 phút từ đầu ca đến đúng cuối ca: 49 người ở ca sáng, 43 ở ca chiều. Cùng toàn bộ arrivals và input hash giữa hai policy; người đến sau cutoff được đếm riêng, không giả đã hẹn lại hoặc gán thời gian chờ bằng 0.
- Mọi người giả đã có mặt, xác minh chỉ định và đủ điều kiện khám đầu; không có no-show, bàn khám hoặc sự cố trong fixture này.
- Cả 6 nhân viên giả đủ điều kiện làm các công đoạn trực tiếp, 9 máy giả đều hỗ trợ điện châm; không xét khác biệt kỹ năng hoặc ưu tiên continuity trong fixture.
- Nhóm E chỉ điện châm: 5 phút thao tác và 20 phút máy. Nhóm E-C-M có cả ba theo thứ tự giả cố định điện châm -> Cứu 15 phút -> Xoa bóp 20 phút, với hai **Thời gian đệm (Buffer)** 1 phút, nên tối thiểu 62 phút nếu không chờ. Không mô hình Cứu chồng giai đoạn máy.
- Dùng đề xuất DEC-019: 1 phút chuyển thủ thuật trên cùng người, 2 phút đổi người trên giường, không giữ nhân viên bằng riêng buffer. Chưa tính thêm closeout/vệ sinh, di chuyển, nghỉ giải lao hoặc numerical monitoring capacity; kết quả chỉ là ResourceFeasibleOnly. Giường sẵn sàng trong phép tính không chứng minh đã sạch/sẵn sàng thực tế.
- So cùng heuristic cố định: công việc đang sẵn sàng trên giường có người trước, sau đó FCFS; bảo toàn interval/không trùng trực tiếp, giường hoặc máy. Chưa chạy tìm kiếm tối ưu theo DEC-020, không gọi đây là lịch tốt nhất hoặc công suất cơ sở.
- Để đo phần còn lại, giả định tài nguyên tiếp tục khả dụng trong cửa sổ tính hữu hạn tới 4 giờ sau ca. 4 giờ chỉ là ngưỡng dừng phép tính, không phải giới hạn làm thêm được đề xuất hoặc phê duyệt.
- Hai ca được chạy độc lập. Đặc biệt ca sáng quá giờ qua trưa/13:30 không được ghép với ca chiều để suy công suất cả ngày hoặc roster khả thi.

## 3. Kết quả đã tính

Mỗi người trong fixture có một **Lượt điều trị (TreatmentSession)**. “Trong ca” tính toàn phiên hoàn tất không muộn hơn giờ kết ca; không đếm ba thủ thuật thành ba người. “Xong người cuối” khác giường sẵn sàng và khác giờ nhân viên đã được nghỉ.

| Nhóm / ca | Cutoff | Đã nhận | Hoàn tất trong ca | Hoàn tất sau ca | Đến sau cutoff | Xong người cuối | Giường cuối sẵn sàng theo mô hình |
| --- | --- | --- | --- | --- | --- | --- | --- |
| E / sáng | 11:30 | 49 | 44 | 5 | 0 | 11:55 | 11:57 |
| E / sáng | 11:10 | 45 | 44 | 1 | 4 | 11:35 | 11:37 |
| E / chiều | 17:00 | 43 | 38 | 5 | 0 | 17:25 | 17:27 |
| E / chiều | 16:40 | 39 | 38 | 1 | 4 | 17:05 | 17:07 |
| E-C-M / sáng | 11:30 | 49 | 24 | 25 | 0 | 14:39 | 14:41 |
| E-C-M / sáng | 11:10 | 45 | 24 | 21 | 4 | 13:58 | 14:00 |
| E-C-M / chiều | 17:00 | 43 | 18 | 25 | 0 | 19:45 | 19:47 |
| E-C-M / chiều | 16:40 | 39 | 18 | 21 | 4 | 19:25 | 19:27 |

Tất cả lượt đã nhận trong 8 runs hoàn tất trong cửa sổ tính; không còn người chờ khi đạt ngưỡng. Không gán người đến sau cutoff là “chưa hoàn tất” của các lượt đã nhận hoặc coi họ đã được phục vụ.

## 4. Thời gian chờ và so sánh cùng nhóm

Chờ đầu vào = bắt đầu điều trị − có mặt. Chờ giữa thủ thuật = khoảng giữa các thủ thuật − buffer 1 phút tương ứng; không tính giai đoạn máy là chờ. So riêng nhóm được nhận bởi cả hai chính sách để tránh kết luận giảm chờ chỉ do bỏ bốn người đến muộn.

| Nhóm / ca | Số người chung | Chờ đầu vào TB: A / B (phút) | Chờ giữa thủ thuật TB: A / B (phút) |
| --- | --- | --- | --- |
| E / sáng | 45 | 0 / 0 | 0 / 0 |
| E / chiều | 39 | 0 / 0 | 0 / 0 |
| E-C-M / sáng | 45 | 51,18 / 51,18 | 3,51 / 3,44 |
| E-C-M / chiều | 39 | 43,64 / 43,64 | 3,23 / 3,23 |

Theo hướng DEC-020, không có cải thiện số hoàn tất trong ca ở các mẫu này; dừng sớm giảm số nhận và khối lượng phục vụ sau ca. Không suy điều đó luôn đúng cho arrival mix, staffing hoặc thuật toán khác. Mẫu cả ba thủ thuật có hàng chờ lớn với 6 nhân viên, nên cắt tiếp nhận 20 phút không xử lý hết backlog.

## 5. Kết luận trong phạm vi phép tính

Ngay mẫu chỉ điện châm và không chờ, người nhận lúc 16:40 cần 25 phút nên xong lúc 17:05; buffer giường kết thúc lúc 17:07 theo giả định. Vì thế dừng nhận trước 20 phút chưa bảo đảm nghỉ đúng giờ. Mẫu có nhiều thủ thuật/hàng chờ còn kéo dài hơn.

Các mốc trên có thể dùng để hiển thị dự báo/ghi nhận vượt giờ tham chiếu, không tự chặn tiếp nhận hoặc bắt quy định giờ nghỉ. D-END-01 được giải quyết về hướng theo DEC-021: không yêu cầu chọn A/B hoặc một mức overtime. Nghỉ/ngừng nhận nếu được ghi nhận thì phản ánh đúng thời điểm/phạm vi; giờ nghỉ thực tế không được suy từ giả định calculator.

## 6. Kiểm tra đã thực hiện

Calculator kiểm interval nhân viên trực tiếp, máy và giường không chồng; đúng thứ tự/thời lượng/buffer, giữ cùng giường, readiness/attendance, completeness và cùng input giữa mỗi cặp. 8/8 runs đạt các constraint đã mô hình; hash source calculator và lịch chi tiết nằm trong JSON. [Bằng chứng kiểm tra](cutoff-comparison-checks.json) ghi replay xác định, đối chiếu 8 hàng dữ liệu hiển thị với kết quả, 4 tổ hợp tương tác và khôi phục lựa chọn qua state; chưa kiểm render trình duyệt. Đây không kiểm monitoring/SOP chưa mô hình hoặc transaction/concurrency/backend/frontend của sản phẩm; foundation và tasks OpenSpec không được đánh dấu hoàn thành từ spike này.
