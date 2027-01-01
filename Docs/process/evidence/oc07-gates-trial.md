# OC-07 · Phiếu thử tại cơ sở sau khi chốt 14 mục

**Chưa chạy tại cơ sở.** Dùng một bản sao cho từng lượt diễn tập. [Lựa chọn đã duyệt](../oc07-gates-local.md) · [Kết quả trên máy phát triển](oc07-gates-checks.md) · [Bốn ngoại lệ UAT](oc07-93-uat.md). Chỉ ghi mã giả, không kèm tên bệnh nhân, chứng thư, cookie hay khóa. Để trống các ô chưa đo.

## 1.2A · Xác nhận điều kiện

| Dữ kiện | Dự kiến để thử | Thực tế và người xác nhận |
|---|---|---|
| Phân công | Một ca đủ sáu vị trí và một ca kiêm nhiệm. Ghi mã người, ca, quyền đã cấp, người trực thay | |
| Quy mô | Ghi riêng PC, điện thoại, phiên đồng thời cao nhất và số lượt cao điểm. 20 phiên tổng hợp và 120 lượt/ngày chỉ là giả định | |
| Hạ tầng | Một tên miền, một VPS, PostgreSQL, dung lượng hiện có, tăng trưởng, bản độc lập, chủ giữ khóa và trực sự cố | |
| Kế hoạch | Ngày thử, hai mạng, chi phí dự kiến và người phê duyệt. Dừng nếu nhầm môi trường hoặc còn kết nối nguồn thật | |

## 1.6A · Hai lượt kiểm riêng

**Lượt A — thăm dò.** Ghi revision, dấu gói, mã bộ giả, số lượt, thiết bị và trình duyệt, mạng, số phiên cùng lúc, thời gian bắt đầu và kết thúc, tình trạng sao lưu. Tách yêu cầu đầu tiên, lặp, ca đông và khi sao lưu. Dùng cùng một đồng hồ đo khoảng thời gian cho từng mẫu. Chỉ báo cáo số đo khi chưa có ngưỡng. Không lấy thời gian chạy tự động thay thời gian thao tác thật.

**Giữa hai lượt.** Chủ dự án duyệt cấu hình và ngưỡng riêng theo từng luồng, ngày và người duyệt. Lưu mã hồ sơ tải, số mẫu tối thiểu, tỷ lệ lỗi cho phép và mốc p95. Nếu đổi cấu hình liên quan, ghi rõ thay đổi và lấy lại mốc tham chiếu. Không thay ngưỡng dựa vào kết quả lượt B.

**Lượt B — nghiệm thu.** Dùng một lần chạy mới với hồ sơ đã duyệt. Ghi lại cả lỗi và lần hết thời gian. Với n mẫu thành công, xếp tăng dần rồi lấy phần tử ở vị trí làm tròn lên của 0,95 × n tính từ 1. Không gộp các luồng. Không kết luận khi thiếu số mẫu hoặc dữ liệu sai.

| Luồng đo | Mốc đầu → cuối | Lượt A, số mẫu, lỗi, p50, p95 | Ngưỡng và người duyệt | Lượt B và kết quả |
|---|---|---|---|---|
| API | Lúc gửi → nhận và đọc xong phản hồi. Tách tìm kiếm, danh sách, phân, dự báo, ngày, ra viện, chi tiết và KPI | | | |
| Cập nhật trạm | Lệnh đã ghi → trạm kia hiển thị đúng phiên bản. Ghi riêng lần nối lại SSE | | | |
| Thu hồi | Yêu cầu thu hồi → trạm che nội dung. Kiểm API, luồng tin và đăng nhập người sau | | | |
| Người dùng | Nhận diện đúng người → hoàn tất tác vụ. Ghi số thao tác và thời gian theo sáu vị trí, không tính thời lượng điều trị | | | |
| Máy chủ | Mẫu CPU, bộ nhớ, dung lượng đĩa và tải PostgreSQL trong cùng khoảng đo. Tách từng tiến trình | | | |

Sai người, sai đợt, ghi lặp, lộ nội dung, còn quyền sau thu hồi, trùng giường hoặc lệch tổng là lý do dừng và giữ bằng chứng. Đo RPO, RTO trong lần phục hồi riêng với chủ giữ khóa. Tính RTO đến khi rà xong và mở an toàn.

### Ghi và đối chiếu số đo

Trên máy phát triển, sau khi dựng web và chuẩn bị PostgreSQL 18 thử, chạy `node scripts/oc07-restore-drill.mjs --load --samples`. Lệnh dùng cụm tạm và in đường dẫn JSON trong `tmp` sau khi kiểm toàn vẹn, khôi phục và dọn cụm thành công. Chỉ dùng tệp này để kiểm công cụ. Các phản hồi 409 dự kiến khi tranh một giường được đo riêng, không tính là phân giường thành công. Nếu bài thử dừng giữa chừng, giữ nhật ký lỗi và không dùng các mẫu dở dang.

Với `--load --samples`, báo cáo phân biệt số đo ổ đĩa, RSS tiến trình Node, từng lần phục hồi và dự toán dung lượng 5–10 năm. Chạy `node scripts/web/nfr.mjs <đường-dẫn-JSON>` cho từng tệp riêng. Ca trạm thêm `--measure-station --samples` vào lệnh kiểm Chrome. Tách ca `--disconnect` (hiển thị sau khi gửi, mất mạng và nối lại) và `--rights` (hai phiên bị thu hồi quyền Đo). Sau thu hồi, không bấm lại nút Đo để lấy thời gian. Xem [lệnh và giới hạn số liệu local](oc07-42-local.md).

1. Lưu riêng bản mô tả điều kiện đã đo ở trên, băm chính xác tệp này làm `profile` và giữ dấu gói dựng `build` (SHA-256, hex thường). Mỗi lượt có `environment` bằng `target` cho máy đích hoặc `local` cho máy thử, `id` riêng, hai dấu trên, `started`, `ended`, `integrity` và `samples`. Dùng giờ ISO UTC có mili giây. Với tệp `target`, ghi rõ `modified` là false khi đã kiểm đúng bản dựng sạch. Tệp cũ thiếu cờ phải kiểm lại nguồn trước khi dùng. Chỉ đặt `integrity` bằng true sau kiểm toàn vẹn. Trong `samples`, mỗi mã luồng có mảng thời gian thành công tính bằng ms, hoặc chuỗi `error`, `timeout` cho từng lần lỗi. Không đưa nội dung hồ sơ vào tệp. Mã dùng chữ hoặc số ASCII ở đầu, có thể kèm `.`, `_`, `/`, `-`, tối đa 120 ký tự.

   Ca local `oc07-load-v3` kiểm số trạm và số mẫu theo lượt chạy, tách yêu cầu thành công, từ chối xem giá và xung đột giường. Vẫn đọc được v1/v2 theo cấu trúc cũ. Nếu một luồng của lượt A chỉ có lỗi hoặc hết giờ, phải đo lại luồng đó trước khi dùng để so ngưỡng. Không dùng các số lượng mẫu giả làm ngưỡng tại cơ sở.
2. Chạy `npm run review:nfr -- A.json` để lấy dấu `baseline` và số đo từng luồng. Lượt A không có trường `approval`. Sau lượt A và trước khi đo B, lưu tệp duyệt gồm `baseline`, mã `reviewer`, `approvedAt` và `limits` cho đúng các mã luồng. Mỗi luồng cần `minSuccess` nguyên dương, `maxErrorRate` từ 0 đến 1 và `p95Ms` dương. Giữ riêng SHA-256 của tệp duyệt cùng biên bản của người duyệt trước lượt B.
3. Đo B độc lập trên cùng gói và điều kiện. Gắn dấu tệp duyệt vào trường `approval` của B. Chạy `npm run review:nfr -- A.json duyet.json SHA256_DA_LUU B.json`. Công cụ chặn so sánh dữ liệu local, khác gói, thiếu luồng, sai thứ tự thời gian hoặc thay đổi tệp đã duyệt. Kiểm từng ngưỡng trên B, dùng phân vị theo hạng làm tròn lên của mẫu thành công trước khi làm tròn số hiển thị. Tỷ lệ lỗi tính cả hết giờ chia cho tổng số lần thử. Vượt ngưỡng hoặc thiếu mẫu thành công trả mã thoát khác 0.

Dấu tệp giúp đối chiếu nội dung. Người phụ trách vẫn phải kiểm nguồn dữ liệu, người duyệt, điều kiện đo và tính độc lập của hai lần chạy. Công cụ luôn để trống quyết định phát hành.

## Chạy hai ca và ghi ngoại lệ

| Mã | Tình huống đối chiếu | Dấu cần thấy | Kết quả, người xác nhận và mã bằng chứng |
|---|---|---|---|
| 1.3A | Quầy thuần và người kiêm nhiệm đổi vị trí giữa ca | Không cộng quyền. Thử thiếu liên kết, đo riêng, ghi thay, Auto và thu hồi quyền giữa hai trạm | |
| 1.4A | Sổ khớp, đổi gói, thiếu căn cứ, bản cũ | Chỉ nhận một lượt. Giữ chờ khi lệch, chưa giữ tài nguyên. Đo trước khi thực hiện | |
| 1.5A | Thiếu giấy, đợt dừng ở buổi 6/15, sửa sau ghi ra viện | Theo [phiếu rà hồ sơ](oc07-record-recheck.md), thử đủ và thiếu từng quyền, bảo toàn mốc gốc | |
| 1.13A | Thiếu mốc, chờ bác sĩ, chuyển chiều trước điều trị, ngoại lệ số buổi | Không bù ngày nhập. Giữ mốc chờ. Không tính khám lần hai. Chỉ tính suất từ lúc bắt đầu điều trị | |
| 1.16A | Trạm A yêu cầu tệp. B tắt đúng tính năng trước, trong và sau khi giao, rồi thử thu hồi quyền | Chặn trước giao. Không ghi đã lưu, giữ nhắc. Kiểm báo cáo độc lập và mẫu ẩn danh theo kỳ. Không giả định xóa tệp đã nhận | |
| 1.19A | Ngày 03 vắng trong kỳ 01–07, ngày lễ, ngày 14 và 21, thay cấu hình, bác sĩ kiêm nhiệm | Đến hạn khác phát sinh dịch vụ. Giữ mốc và phiên bản. Kiểm đã đo, người phụ trách và quyền ghi ra viện | |
| 1.11A | Chủ đăng ký hai trạm, gia hạn, thay, báo mất và thu hồi từng trạm trên hai mạng | Chứng thư cũ và phiên cũ không dùng lại. SSE trạm bị thu hồi kết thúc. Trạm còn quyền tiếp tục. So manifest cài mới, nâng cấp và phiên bản API | |

Nếu chưa có mạng, máy hoặc người xác nhận, ghi phần chưa thử. Quyết định triển khai, cắt chuyển và kiểm sau phát hành dùng riêng 9.4–9.6.
