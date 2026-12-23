# ClinicFlow · Review OC-04 — Điều phối và mô phỏng

> [Cập nhật phân quyền ngày 18/12](../process/records.md#desk-roles-20261218) thay thế các lựa chọn phân quyền trước đây trong bản review này, kể cả 104A và 105A. Dùng [ma trận hiện hành](../architecture/03-backend-lld.md#5-ma-tran-quyen-hanh-dong) khi triển khai và kiểm thử.

**17/12/2026 · trạng thái khi review trước phê duyệt.** Đối chiếu [proposal](../../openspec/changes/introduce-configurable-automatic-dispatch/proposal.md), [18 yêu cầu điều phối](../../openspec/changes/introduce-configurable-automatic-dispatch/specs/configurable-automatic-dispatch/spec.md), [5 yêu cầu mô phỏng](../../openspec/changes/introduce-configurable-automatic-dispatch/specs/dispatch-simulation-evaluation/spec.md), [thiết kế](../../openspec/changes/introduce-configurable-automatic-dispatch/design.md), [10 ADR](../../openspec/changes/introduce-configurable-automatic-dispatch/adr-index.md) và [65 đầu việc](../../openspec/changes/introduce-configurable-automatic-dispatch/tasks.md). Tổng cộng 99 kịch bản. Đầu vào đã chốt tới [75A–82A](../process/records.md#arch-review-q75-q82-20261216). Chủ dự án đã chốt [83–89](../process/records.md#arch-review-q83-q89-20261216). [Review OC-05](11-review-oc05.md) đã chốt 90–96. [Cấu hình 97–102](../requirements/configurable-dispatch.md) bổ sung DSP-18 và tùy chọn ưu tiên ở các lịch tương đương. Chưa chạy bộ lập lịch, đo tải hay thử PostgreSQL.

Cập nhật sau review theo [ARCH-APPROVAL-OC01-20261217](../process/records.md#arch-approval-oc01-20261217). Kiến trúc đã duyệt, chỉ OC-01 được giao triển khai.

**Kết luận.** Giữ bộ đánh giá và kiểm tra lịch thuần TypeScript, worker có giới hạn, giao dịch pg ngắn và ba module hiện tại. Đã thống nhất cách ưu tiên khi một nhân viên có thể phục vụ hai khách, cách xử lý phần đã gán nhưng chưa bắt đầu và cách tính lịch sử khi thiếu tên người phụ trách chính. Không cần thêm dịch vụ điều phối hoặc công cụ tối ưu mới ở bước này.

## 1. Trường hợp có thể khiến hai cách đọc đặc tả cho kết quả khác nhau

11:13 còn hai giường READY, hai nhân viên cùng trống, cả hai lượt đã qua kiểm tra. P1 chờ trước, Lan từng phục vụ P1. Minh cũng đủ kỹ năng cho P1. Chỉ Lan đủ kỹ năng cho P2. Giả sử mọi điều kiện khác và khoảng đệm đều đáp ứng, hai chỉ định khác kỹ năng, mỗi lượt giả định cần 17 phút đã gồm dọn và còn đúng 17 phút trong ca. Cả hai khách đã chờ từ trước hạn nhận 11:10.

| Cách chọn | P1 được bắt đầu | P2 được bắt đầu | Số lượt kịp ca | Lượt bị vượt |
|---|---|---|---:|---:|
| Chọn người cũ ngay cho P1 | Lan, ngay | Không còn người hợp lệ | 1 | 0 |
| Xét cả hai giường trước khi chọn người | Minh, ngay | Lan, cùng lúc | 2 | 0 |

Đây là phép so hai phương án giả định. [DSP-10](../../openspec/changes/introduce-configurable-automatic-dispatch/specs/configurable-automatic-dispatch/spec.md) xét nhiều giường trước ưu tiên người cũ. [SIM-05](../../openspec/changes/introduce-configurable-automatic-dispatch/specs/dispatch-simulation-evaluation/spec.md) và [Backend mục 4](../architecture/03-backend-lld.md#4-điều-phối-hàm-mục-tiêu-và-ngân-sách) xét số lượt kịp và chi phí chờ trước số người khớp lịch sử. Chọn người cũ ngay khi sinh phương án có thể loại mất phương án thứ hai trước lúc so điểm. Đã chốt 83A. Khi chỉ có P1 hoặc hai lịch phục vụ tương đương, vẫn ưu tiên Lan. Khi Lan bận, chọn Minh ngay. Không dùng ví dụ này để cho P2 vượt P1.

## 2. Các quyết định đã chốt

**83A, 84A, 85A, 86A, 87B, 88A+B và 89A.** Bảng dưới giữ phương án đối chiếu. 88A+B được cụ thể hóa theo chế độ đang dùng. Chọn đúng một đường xử lý cho mỗi kết quả hợp lệ. Auto kiểm lại dưới khóa rồi ghi, Gợi ý chỉ chờ duyệt. Không có phương án đã qua kiểm tra thì không chốt.

| Câu và lựa chọn đã chốt | Phương án A | Phương án B |
|---|---|---|
| **83A** · Người cũ của P1 là người duy nhất làm được cho P2 | Xét đồng thời các giường. Nếu P1 vẫn bắt đầu ngay, ưu tiên phục vụ được cả hai, rồi ưu tiên người cũ giữa các phương án tương đương. | Luôn giữ người cũ cho P1 nếu đủ điều kiện và cùng giờ, dù P2 có thể lỡ ca. Duy trì liên tục tốt hơn cho P1. |
| **84A** · Auto đã gán, nhân viên nghỉ đột xuất trước khi khách dùng giường | Auto được đổi sang người đủ điều kiện nếu giữ nguyên khách, giường, chỉ định và giờ bắt đầu. Thông báo thay đổi, ghi lý do, kiểm lại mọi ràng buộc. Nếu không giữ được điều kiện thì báo điều phối. | Luôn chờ điều phối xác nhận thay người sau khi đã gán. Dễ quản lý khi quầy đã gọi tên nhân viên nhưng có thể gây chờ. |
| **85A** · Leader chủ động cho khách chờ có lý do | Ghi mốc xét lại trong ca. Tới mốc thì xét lại theo chế độ đang chọn, giữ giờ chờ gốc. Tránh bỏ quên. | Chỉ nhắc ở mốc đó, Leader phải xác nhận đưa lại vào diện xét. Chủ động hơn khi phụ thuộc yêu cầu riêng của khách. |
| **86A** · Chuyển máy lưu động giữa hai giường | Giữ đồng thời máy và nhân viên chuyển trong thời lượng cấu hình, khởi tạo một phút. Chỉ chuyển máy không tạo lượt phục vụ. | Chỉ giữ máy sẽ bỏ sót xung đột nếu người chuyển đang làm việc khác. |
| **87B** · Tệp lịch sử có nhiều người phục vụ nhưng không ghi người phụ trách chính | Giữ mọi người thực sự tham gia theo nguồn. Khi đủ căn cứ hoàn tất thì tính từng phục vụ, bỏ ưu tiên phụ trách chính cho buổi không rõ. | Yêu cầu đối chiếu thêm người phụ trách chính mới ghi cả nhóm. Có đầy đủ thông tin xếp hạng nhưng có thể kẹt nhóm cũ. |
| **88A+B** · Hết thời gian tìm lịch, có phương án đã kiểm đủ | Trong Auto, kiểm lại rồi chốt lịch tốt nhất hợp lệ, lưu nhãn giới hạn và số đã kiểm. Không khẳng định tối ưu. | Trong Gợi ý, chờ người duyệt. Khi chế độ đổi trong lúc tính, loại kết quả cũ và tính lại, không tự duyệt. |
| **89A** · Dự báo có khách thật còn thiếu chỉ định | Hiện số nhận thêm theo phần đã đủ dữ liệu, ghi rõ số chưa tính và đây là ước tính có điều kiện. | Tạm hiện “Chưa đủ dữ liệu” cho số nhận thêm đến khi sáng tỏ toàn bộ. Thận trọng hơn nhưng có thể mất thông tin dự báo trong lúc đông khách. |

Các điều kiện đi kèm vẫn giữ nguyên.

- **83–85.** Không bỏ qua người chờ lâu hơn còn phục vụ được. Không giữ giường hoặc chờ tự động vì người cũ bận. Chờ theo yêu cầu riêng của Leader vẫn cần lý do và duyệt vượt theo DSP-13 nếu có. Không tự bắt đầu điều trị. Không đổi người đang thực hiện theo quy tắc 84. Trường hợp đã tiếp xúc hoặc đang giám sát đi theo quy trình bàn giao và xử lý sự cố.
- **86–87.** Một lần chuyển chỉ cộng một khoảng theo cấu hình cho máy (khởi tạo một phút), không cộng cả lúc rời và lúc tới. Di chuyển hoặc dọn không tự tạo dòng người thực hiện trên Excel. Không suy ai là người chính từ thứ tự dòng Excel, tên đăng nhập hay người nhập liệu.
- **88–89.** Chưa kiểm xong điều kiện bắt buộc hoặc chưa xác định được tính khả thi của người chờ trước thì không được tự ý vượt. Dự báo chỉ đọc, luôn tách nhóm thiếu dữ kiện. Khi cửa nhận đóng, số có thể nhận thêm theo cửa nhận bằng 0 cùng lý do. Trước hạn, số 0 do dự báo không tự đóng nhận.

## 3. Truy vết và điểm cần kiểm trước khi triển khai

| Nhóm | Nhận định | Kiểm chứng đề nghị |
|---|---|---|
| DSP-01/08/09 · nguồn lực | Trạng thái trực, kỳ kỹ năng, trần giám sát riêng, nhân viên làm trực tiếp và máy là các điều kiện độc lập. Có trần không đồng nghĩa được giao mọi bước. | Thử ca hết hạn kỹ năng giữa bước, pending nghỉ khi đã gán, hai giường tranh suất cuối, bàn giao đúng biên thời gian. Kiểm cả người thực hiện việc chuyển máy theo câu 86. |
| DSP-02/10 · điều kiện và người cũ | 75A–82A loại lượt sai ca hoặc chưa đủ căn cứ. Lịch sử của người thực hiện khác với người xác nhận. | Sau khi gợi ý, nạp bổ sung lịch sử hoặc ngừng một thủ thuật. Kiểm lại khi gán và bắt đầu. Thử P1/P2, người cũ bận, giờ kết thúc xung đột và trường hợp không biết người chính. |
| DSP-03/04 · lịch đầy đủ | FIXED mặc định. FLEXIBLE chỉ trong phạm vi được duyệt. Làm đồng thời cần cả chính sách và xác nhận từng ca. Người đặt kim được ưu tiên ở công đoạn kết thúc nếu hợp lệ. | Kiểm đủ các công đoạn, người giám sát, đệm và lịch người thay. Nếu thiếu quy tắc cho phần giao nhau thì không sinh phương án chồng. So với ví dụ tuần tự 27 + 1 + 15 + 2 = 45 phút. |
| DSP-05/06/07/15/17 · ghi và giữ thực tế | Chốt ngay trên giường READY tạo giữ chỗ thực tế. Gợi ý, giờ dự kiến và trạng thái đã gán không cấp quyền bắt đầu. | Đăng xuất khi Auto chạy, đổi chế độ trong lúc tính, dừng bất thường, phục hồi, dữ liệu cũ, hai lệnh tranh giường và lệnh đến muộn sau tiếp xúc. Xem quy tắc 52, 66B, 67A và 76A. |
| DSP-11/12 · dự báo và ca | Khoảng tính trực tuyến 120 phút khác thời gian còn lại toàn ca. Dự báo cần tách khách thiếu căn cứ và lượt khác ca. | Kiểm [ví dụ cuối ca](../requirements/shift-intake-and-capacity-forecast.md), đúng 11:10, gia hạn, hoàn tất dọn đúng 11:30, ca sau không kế thừa và tải của việc chạy quá giờ. |
| DSP-13/14/16 · xếp thứ tự | Hai người bắt đầu song song không vượt nhau. Một lần gán cho người sau khi người trước thực sự chưa khả thi phải ghi nguyên nhân. | Kiểm thứ tự khi hai lệnh ghi nối tiếp nhưng cùng giờ bắt đầu, lượt đứng trước bỗng đủ điều kiện, tạm vắng, gửi lại lệnh và mốc nhắc 2 lượt hoặc 30 phút. |
| SIM-01/02 · đầu vào và kiểm tra | Bộ kiểm tra độc lập phải phát hiện lịch đẹp về điểm nhưng thiếu bước, sai quyền hoặc dùng sai ca. | Lưu bộ dữ liệu giả, vai trò, thời điểm, phiên bản chính sách, giới hạn và quyền ngoại lệ thực có. Cố ý thiếu CLOSEOUT, sai cặp thủ thuật, xếp lượt PENDING_EXTERNAL hoặc dùng xác nhận lượt 43 cho lượt 44. |
| SIM-03/05 · so sánh | Cùng tập khách, cùng khoảng đo, giữ người chưa phục vụ trong chi phí chờ. Tách số kết thúc điều trị trong kỳ khỏi số dọn xong kịp ca. | Thử 45/22/22, trường hợp ở mục 1, chỉ thêm một nguồn lực mỗi lần, mẫu số 0 và khách không đủ thông tin. Không gộp phút dư hai ca. |
| SIM-04 · hết thời gian | Hết giới hạn thời gian khác với duyệt hết số ứng viên. Cả hai đều không tự chứng minh tối ưu. | Cố định thứ tự, phiên bản, seed và số ứng viên đã kiểm xong khi chạy lại. Hủy giữa chừng không được chốt ứng viên chưa qua kiểm tra. Không ghi từ mô phỏng hoặc dự báo. |

## 4. Kiến nghị kỹ thuật, không cần quyết định nghiệp vụ riêng

1. **Tránh tính vượt giả khi ghi nối tiếp.** Đánh giá một nhóm có thể bắt đầu đồng thời trên cùng snapshot. Giữ một mốc bắt đầu theo lịch cho nhóm. Nếu chốt nhóm cùng lúc, khóa lượt và tài nguyên theo thứ tự chung, kiểm lại cả nhóm, ghi một lần theo từng cặp bị vượt. Khi thay đổi đầu vào thì hủy lần chốt đó và tính lại. Không dùng thứ tự câu lệnh SQL để đo vượt. Trường hợp chỉ chốt một lượt độc lập vẫn dùng cùng quy tắc kiểm.
2. **Phân biệt ba kết quả của người chờ trước.** Có phương án, đã xác định trở ngại cụ thể, hoặc chưa kiểm đủ. Hết ngân sách và hết cửa sổ trực tuyến thuộc nhóm cuối nếu chưa có căn cứ khác. Không biến “chưa kiểm đủ” thành “không thể làm” để tăng số lượt.
3. **Kiểm xung đột ngay lúc ghi.** [ADR-0002](../../openspec/changes/introduce-configurable-automatic-dispatch/adr/0002-postgresql-gist-reservation-uow.md) có nêu mục tiêu không xếp trùng. [ADR-0004](../../openspec/changes/introduce-configurable-automatic-dispatch/adr/0004-separate-planned-and-actual-reservations.md) và [Database LLD](../architecture/02-database-lld.md) tách PLANNED và ACTUAL. Không dựa riêng vào GiST để chứng minh không trùng giữa hai loại, kiểm trần giám sát hoặc kết luận đã qua thử tải. Cần kiểm phiên bản, giờ, lịch sử, tài nguyên thực, khóa nhân viên và thử trên PG18. Không giữ giao dịch khi tìm lịch trong worker.
4. **Đối chiếu 040 với lịch sử.** Theo 87B và [INT-13](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md), giữ primary_employee_id bắt buộc. Mẫu nhập v1 giữ nguyên. Khi nhiều người phục vụ phải đối chiếu ở bước xác minh và có bằng chứng trước khi ghi nhóm bệnh nhân. Không tự chọn theo thứ tự dòng hoặc bỏ những người thực hiện khác.
5. **Hợp đồng thao tác.** [Backend LLD](../architecture/03-backend-lld.md#6-hop-dong-http) ghi lệnh đặt chờ, xác minh chưa dùng cho phép xét thay và ghi nhận chuyển máy. Thử theo cả hai chế độ và lúc không còn phiên đăng nhập. Không xóa nhắc 30 phút hoặc tự giữ tài nguyên khi Leader hẹn xét lại.

**Đối chiếu cuối.** [103A–107A, 108B](../process/records.md#arch-review-q103-q108-20261217). Theo cập nhật ngày 18/12 cho 105A, chỉ Owner/Admin đổi ưu tiên ngay trong ca, có lưu vết. Khi thay đổi trong lúc tính, kiểm DSP-18-S7. Sau dừng bất thường, kiểm DSP-05-S13 trước khi tự gán. [Review OC-05](11-review-oc05.md) đối chiếu việc thực tế.

## Chuẩn bị triển khai sau OC-03

[Review nền, thứ tự triển khai và kiểm hồi quy](13-oc04-readiness.md). Đã có 1.1 và 4.1. Ưu tiên 1.2–1.4, dữ liệu thử và bộ kiểm lịch trước khi thử ghi phân công. Chưa chạy mô phỏng công suất hoặc giao diện điều phối.
