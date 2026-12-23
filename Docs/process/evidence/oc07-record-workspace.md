# OC-07 · Công việc tại bàn khám và hồ sơ cuối đợt

Ngày kiểm 23/12/2026. Mốc trước khi làm là `489a5e1` trên main. Thay đổi kế tiếp ở cây làm việc. Dùng dữ liệu giả trong schema PostgreSQL riêng cho từng lần chạy và máy chủ tạm trên cổng tự cấp. Không ghi thông tin đăng nhập vào bằng chứng.

## Từ yêu cầu đến giao diện

| Mục | Trước khi sửa | Kết quả kiểm tại máy |
|---|---|---|
| 6.8 · POS-01-S2, POS-06-S3 | Có kiểm danh sách theo người. Một số thử nghiệm gọi báo cáo thiếu bộ lọc ngày. | Thử cả mã việc và mã lượt. Đổi sang mã của người khác cho cùng kết quả 404 như mã không có. KTV thứ hai không thấy nhắc việc hay đồng hồ của KTV thứ nhất. Hai KTV và người làm Hồ sơ không nhận JSON hoặc XLSX của báo cáo ngày, KPI và ra viện khi gửi đúng bộ lọc. |
| 6.20 · POS-25-S2, POS-27-S1, POS-28-S1, POS-29-S1 | Kiểm quyền tra cứu, nhận mẫu, hướng dẫn và xem khoảng khả thi theo đúng vị trí, đúng lượt. | Tiếp nhận tìm hai hồ sơ cùng tên, cùng năm sinh, chỉ thấy đuôi điện thoại và nhận đúng mã. Bác sĩ và Điều phối bị từ chối tra cứu này. Chỉ bác sĩ được giao có mẫu khi khám. Hướng dẫn không lấy được danh sách người nhận hay xem trước lịch. Điều phối xem được khoảng, không thể giữ giường khi chờ hướng dẫn. |
| 7.12 · POS-03-S1, POS-03-S3 | Bàn khám nhận lượt theo phân công. Cần chứng minh lệnh ký cũ đến sau không ghi đè. | Điều phối đổi bác sĩ trước khám trên web. Thử riêng tình huống đổi người khi chờ bổ sung bằng dữ liệu kiểm thử. B nhận đúng việc, không nhận nháp của A. B ký thành công. Lệnh A đến sau nhận 404, trang A bỏ chi tiết và PostgreSQL giữ đúng một chỉ định của B. |
| 7.18 · POS-05-S1, POS-05-S3 | Hồ sơ chỉ có danh sách. Bàn khám bỏ qua việc cần bổ sung. | Trên cùng `/worklist`, danh sách theo người nhận và hiển thị lý do khi cần bổ sung. Đúng bác sĩ đã ký trả lời. Người phụ trách xem được phản hồi trước khi xác nhận. |

## Rà UX và quyền

- Tái dùng bố cục danh sách và chi tiết của Bàn khám, luồng SSE, nháp RAM theo phiên và phiên bản, modal chung, nút ghi, ngăn bàn giao và toast. Danh sách hồ sơ hiển thị bước tiếp theo. Chỉ mở trường lý do khi chọn trả. Escape trong xác nhận bỏ nháp giữ nguyên nội dung. Kiểm 1440×900, 1024×768, 390×844 và 320×680 trên Chromium 159.0.8154.113. Kiểm tràn ngang, thao tác cảm ứng giả lập và chế độ giảm chuyển động. Chưa nghiệm thu trên thiết bị thật.
- `CF7-05` thiếu quyết định kết thúc nên không có nút trả hay hoàn thiện. `CF7-01` đã hoàn tất hai thủ thuật, trả giường và xác nhận sạch. Bác sĩ kết thúc thử ở 1/10 buổi và chọn người nhận. Các thao tác hành chính không tự cộng buổi, không chiếm lại giường.
- Lý do trống bị chặn. Khi còn yêu cầu mở, không thể hoàn thiện. Sau khi bác sĩ trả lời, `records` có quyền hoàn thiện nhưng không có nút ghi ra viện. Bàn giao sang `discharge` giữ nguyên quyết định, câu trả lời và số buổi. Người cũ mất quyền. Người mới xác nhận ra viện riêng, kiểm cả kết quả ghi và việc hàng rời danh sách qua SSE.
- Giữ nguyên các lệnh, đường dẫn, cơ chế khóa, xác nhận chuyên môn và chống ghi lặp. Phản hồi đọc bổ sung tên người bệnh cho việc theo dõi và cờ quyền từ máy chủ. Nhãn trong danh sách dựa vào trạng thái trao đổi gần nhất và mốc hoàn thiện. Không đưa lý do, nội dung trả lời hoặc căn cứ vào danh sách.
- Phần đổi phân công sau trả bàn của `--draft-handoff` chỉ mô phỏng biến cố trong schema thử bằng cách đổi người phụ trách và tăng phiên bản. Trình duyệt dùng lệnh ký thật của hai phiên. Không bổ sung thao tác đổi bác sĩ giữa lúc đang khám cho vận hành.

## Kiểm thử

| Lệnh | Kết quả |
|---|---|
| `npm.cmd run typecheck`, `npm.cmd run lint` | Đạt. Kiểm 5 tầng, 3 miền sở hữu và 203 tệp. |
| `npm.cmd test` | 416/416, 59 tệp. Bổ sung 5 ca giao diện về quyền, yêu cầu mở, lý do trắng, phiên bản, lịch sử trao đổi và đường dẫn xác nhận. |
| `$env:CLINICFLOW_WAIT_CLEAN='1'` rồi `node --env-file=.env node_modules/vitest/vitest.mjs run tests/integration/oc07-web-access.test.ts` | 29/29, gồm tranh chấp yêu cầu, gửi lại, kiểm quyền, ghi ra viện đúng một lần và tách quyền sau thay đổi. |
| `node --env-file=.env scripts/web-access-smoke.mjs` | Đạt trên các phiên cùng nguồn với tài khoản ở sáu vị trí và một phiên bác sĩ riêng để kiểm tra sai đối tượng. |
| `node --env-file=.env scripts/oc07-clinical-smoke.mjs` và từng biến thể `--sequential`, `--recovery`, `--draft-handoff` | Đạt. Nhánh mặc định tiếp tục qua [bài kiểm Hồ sơ](../../../scripts/demo/records.mjs) sau khi xác nhận giường sạch. |

Các biến thể `--dispatch`, `--guidance` và `--examining` của `scripts/oc07-team-smoke.mjs` đã đạt. Có 10 lượt, khe trống 22 phút, bảo toàn đệm, hai lần tăng ca, bác sĩ bận không thể nhận Kéo, tải Hướng dẫn còn một sau khi hoàn tất và gửi lại. Khi giờ kết thúc giả rơi vào 23:50–23:59, kịch bản tăng ca hai lần 5 phút sẽ qua ngày. Bộ thử dịch giờ kết thúc và mốc ngừng nhận sớm 10 phút riêng trong schema thử. Không thay đổi đồng hồ hoặc quy tắc sản phẩm.

Bài thử ghi thay ban đầu đưa nhầm trường `earlyReason` của KTV vào lệnh `PROXY_COMPLETE`. Đã tách trường thừa thành ca 422 và giữ ca gửi thời điểm trước bắt đầu trả 409. Dùng phiên bản bước đã đọc trước khi chuyển tài khoản. Bài thử di động dùng phần tử DOM để phân biệt danh sách tạm ẩn khi xem chi tiết và hàng thực sự bị loại.

Kịch bản cuối trả hai lần trên cùng một lượt. Kiểm bàn phím để mở trao đổi cũ, người ký chỉ nhận yêu cầu hiện hành, người nhận bàn giao mở lịch sử bằng cảm ứng và đối chiếu được lý do, phản hồi, thứ tự thời gian. Ghi ra viện nhận HTTP 200, hàng việc biến mất khỏi DOM và lần đọc tiếp theo bằng phiên người nhận trả 404.

OpenSpec ghi nhận 108/252 việc. `validate --all --strict` đạt 5/5, `schema validate intent-driven` và `doctor` trả mã 0, `node scripts/check-process.mjs` đạt 9/9. Đã kiểm `git diff --check` và cú pháp bốn tệp kịch bản web.

## Giới hạn nghiệm thu

7.17 và 7.19 còn mở. Màn hình hiển thị trao đổi gần nhất và các trao đổi cũ cùng lượt trong phần thu gọn chỉ dành cho Hồ sơ được giao. Cho phép trả tiếp khi đã nhận trả lời. Cần đối chiếu G2 cho trường bắt buộc, sai lệch giữa đợt, lịch sử xác nhận và tái kiểm sau đính chính. Chưa triển khai thay đổi mốc ra viện hay tự động đóng đợt. Chưa nghiệm thu G2–G4, UAT hoặc phát hành.

[Danh sách việc](../../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) · [Chạy thử](../../../README.md#thử-trả-hồ-sơ-và-ghi-ra-viện)
