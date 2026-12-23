# ClinicFlow · Review OC-05 — Thực hiện tại quầy

> [Cập nhật phân quyền ngày 18/12](../process/records.md#desk-roles-20261218) thay thế các lựa chọn phân quyền trước đây trong bản review này, kể cả 104A và 105A. Dùng [ma trận hiện hành](../architecture/03-backend-lld.md#5-ma-tran-quyen-hanh-dong) khi triển khai và kiểm thử.

**17/12/2026 · trạng thái khi review trước phê duyệt.** Đã đối chiếu [đề xuất](../../openspec/changes/build-station-dashboard-and-execution-workflow/proposal.md), [12 yêu cầu và 59 kịch bản](../../openspec/changes/build-station-dashboard-and-execution-workflow/specs/station-dashboard-and-execution/spec.md), [thiết kế](../../openspec/changes/build-station-dashboard-and-execution-workflow/design.md), [2 ADR](../../openspec/changes/build-station-dashboard-and-execution-workflow/adr-index.md) và [53 đầu việc](../../openspec/changes/build-station-dashboard-and-execution-workflow/tasks.md). Đã chốt [90A–96A](../process/records.md#arch-review-q90-q96-20261217), kể cả 95A thay khuyến nghị ban đầu. Xem [97A–102A](../requirements/configurable-dispatch.md) và [review OC-06](12-review-oc06.md).

Cập nhật sau review theo [ARCH-APPROVAL-OC01-20261217](../process/records.md#arch-approval-oc01-20261217). Kiến trúc đã duyệt, chỉ OC-01 được giao triển khai.

## 1. Nhận định trước khi triển khai

Giữ ứng dụng Windows một máy, màn hình trung tâm theo quyền và cách lấy lại trạng thái từ PostgreSQL khi kết nối lại. Vấn đề lớn nhất nằm ở việc xác định **điều gì thực sự đã xảy ra, lúc nào và ai thực hiện** khi quầy ghi nhận chậm, đổi người hoặc đổi máy.

| Tình huống giả định | Rủi ro trong thiết kế trước khi chốt | Kết quả cần bảo vệ |
|---|---|---|
| Kết thúc chuyên môn 09:00, rời giường 09:03, bắt đầu dọn 09:05 | Điều kiện trong [DDL của đoạn giường](../architecture/02-database-lld.md) trước đây so giờ xác nhận với `bed_vacated_at + 2 phút`. Đúng 09:05 đã qua điều kiện thời gian dù mới bắt đầu dọn. `work_ended_at` là lúc xong chuyên môn. | Nếu bắt đầu dọn lúc 09:05 thì sớm nhất 09:07 mới đủ hai phút. Còn phải xác nhận và kiểm trạng thái giường. Khi rời và dọn ngay, giữ đệm hai phút đã chốt ở 40A. |
| M01 dừng 09:10, M02 có mặt 09:14 | EXE-04 và EXE-07 giữ các đoạn máy nhưng một cặp giờ bắt đầu và kết thúc bước chưa cho biết khoảng nào máy thật sự chạy. Có máy thay cũng chưa chứng minh đã tiếp tục. | Lưu bốn phút ngừng và mọi thời gian chờ sau đó, giữ giường đang dùng. Chỉ người có thẩm quyền chuyên môn mới quyết định phần tiếp theo. Không tự suy ra thời lượng còn lại. |
| A thực hiện trước, B tiếp quản, Leader ghi nhận | Một `assigned_employee_id` trên bước chỉ biểu diễn một người. Ghi đè A bằng B sẽ làm sai [Excel ngày](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md) và ưu tiên người cũ. | Nếu có hai người thực sự tham gia cùng lần, Excel giữ hai dòng, bộ đếm thủ thuật chỉ tăng một lần khi hoàn tất. Leader, người chuyển máy hoặc người dọn không được tính chỉ vì thao tác hỗ trợ. |

**Đã cập nhật thiết kế 040.** Tách mốc dọn và giờ rời, dùng các đoạn thực tế cho máy và bàn giao. Cần kiểm PG18, quyền và hiệu lực báo cáo sau đính chính.

## 2. Chủ dự án chọn A cho cả bảy câu

| Câu hỏi | A | B | Lý do và điểm cần kiểm |
|---|---|---|---|
| **90.** Bắt đầu 09:00, quầy đến 09:05 mới ghi nhận. Xử lý giờ thực tế thế nào? | Người có quyền xác nhận ghi 09:00 kèm lý do. Hệ thống giữ cả giờ ghi 09:05 và kiểm lại lịch. | Mọi lần ghi muộn phải có người thứ hai đối chiếu trước khi công nhận giờ 09:00. | **A.** Quầy một máy có thể bận. Nếu mốc giờ mâu thuẫn, giữ sự việc chờ đối chiếu, không ghi đè lịch hoặc cấp quyền hồi tố. |
| **91.** Máy hỏng giữa một bước, sau đó có máy thay. | Cho ghi tạm ngừng và tiếp tục cùng lần thực hiện sau xác nhận chuyên môn, lưu rõ khoảng ngừng. | Chốt bước bị gián đoạn. Muốn tiếp tục phải có bước được duyệt bổ sung, liên kết về lần đang dở. | **A.** Phù hợp trường hợp chỉ thay thiết bị. Không tự chạy lại, không tự cộng phút điều trị hoặc tạo thêm lượt. B có thêm thao tác khi đổi máy. |
| **92.** Đang làm dở một bước trực tiếp, cần đổi người giữa bước. | Cho bàn giao tại mốc xác nhận, kiểm đủ điều kiện, tách đoạn A và B trong cùng lần. | Quy trình thông thường chỉ đổi ở ranh giới bước. Nếu buộc đổi giữa bước, ghi sự cố và xử lý gián đoạn trước. | **A.** Ghi sát thực tế và tránh phải dừng cả bước chỉ để đổi người. Phải kiểm quyền, kỹ năng, lịch và việc nhận bàn giao. |
| **93.** Lúc khách rời giường và bắt đầu vệ sinh có thể khác nhau. | Xác nhận chung khi dọn ngay, ghi riêng lúc bắt đầu dọn nếu muộn. | Luôn xác nhận rời giường và bắt đầu dọn bằng hai thao tác riêng. | **A.** Giảm thao tác thường ngày. Cả hai cách đều tính tối thiểu hai phút từ lúc thực sự bắt đầu dọn giữa hai khách. |
| **94.** Khách đã dùng giường rồi rời trước thủ thuật đầu, hoặc người vừa làm gặp sự cố. Ai dọn? | Leader chỉ định người đủ điều kiện đang rảnh và ghi lý do ngoại lệ. | Chỉ dùng người dự phòng đã chỉ định đầu ca, nếu vắng phải chờ bố trí lại. | **A.** Không cần lập thêm lịch dự phòng. 40A vẫn là mặc định. Luôn giữ giường cho tới xác nhận và ghi đúng người thực sự dọn. |
| **95.** Sau khi chốt buổi mới phát hiện sai người hoặc giờ. Ai được xác nhận đính chính? | Owner, Admin hoặc Leader được đính chính có lý do và bằng chứng. | Leader lập yêu cầu, chỉ Owner hoặc Admin xác nhận thay đổi. | **95A đã chốt.** B từng được đề xuất để có kiểm tra chéo. A cho quầy xử lý ngay cả khi Owner/Admin vắng. Bắt buộc giữ bản cũ, căn cứ, quyền, lịch sử và danh sách ngày báo cáo cần xuất lại. |
| **96.** Đã quá hạn kết thúc bước, cửa sổ đang thu nhỏ. | Nhắc ngay, sau đó gộp nhắc mỗi hai phút tới khi có người xác nhận đã thấy hoặc việc được xử lý. | Nhắc một lần ngoài cửa sổ, giữ cảnh báo liên tục trên bảng. | **A.** Khi quầy bận có thể lỡ thông báo đầu. Mốc hai phút là mặc định cấu hình cho nhắc việc tại máy. B giảm gián đoạn nếu luôn có người theo dõi bảng. |

**Giới hạn của các lựa chọn**

- 90 áp dụng lúc phiên đang chạy. Lệnh ghi muộn không làm giường trống trong quá khứ, bỏ kiểm tra xung đột, vượt giờ nhận hoặc thay thế quy trình nhập bù sau sự cố. 95 áp dụng sau chốt. Cả hai phương án 95 giữ bản gốc và lịch sử ai sửa, lúc nào, vì sao, trước và sau. Giữ riêng quyền chuyên môn. Tính lại các báo cáo và điều kiện chịu ảnh hưởng, đánh dấu bản xuất cũ cần xuất lại. Không sửa tệp Excel đã giao hoặc viết lại audit.
- 91–92 không thay quyền duyệt chuyển giường, quy tắc giám sát và bàn giao đã có. Ghi đúng khoảng không có người nhận, không cho Auto đổi người sau tiếp xúc. Chỉ tách đoạn trong cùng lần khi thực sự tiếp tục lần đó. Ghi nhận gián đoạn khác với quyết định có tính buổi hay không.
- 93–94 dùng mức khởi tạo một phút giữa hai thủ thuật và tối thiểu hai phút cuối giữa khách theo bản cấu hình. Không cộng hai lần. Khi chưa dọn hoặc dọn lâu hơn, phần chờ thực tế làm thay đổi dự báo. Giường cũ sau chuyển vẫn phải dọn riêng. Nếu giường hỏng, xác nhận sạch không làm hết hỏng.
- 96 chỉ áp dụng cho việc quá hạn tại trạm. Nhắc ngoài cửa sổ không hiện thông tin bệnh nhân. Xác nhận đã thấy không hoàn tất bước hay nhả tài nguyên. Không thay ngưỡng 2 lượt hoặc 30 phút của hàng chờ, cảnh báo sự cố tức thời hoặc quy trình nhắc sự cố hạ tầng.

## 3. Đối chiếu từng yêu cầu với kiểm chứng cần có

| Yêu cầu | Phần đã có căn cứ | Tình huống cần thử khi được phép triển khai |
|---|---|---|
| EXE-01 · Bảng trung tâm | Câu 52, 83, 85, 88, 89. Tách khách đang chờ, khả thi, không kịp, chưa đủ dữ liệu và ước tính nhận thêm. | Hai giường gán cùng giờ trong khi người trực đang chọn khách. Mốc xét lại đến khi không có sự kiện mới. Kết quả hết thời gian chờ duyệt chỉ trong Gợi ý. Dữ liệu cũ không được đổi đích thao tác. |
| EXE-02 · Thực hiện | Câu 76, 84, 86. Ghi đúng tiếp xúc và công đoạn, giữ việc đang chạy cả khi đã quá giờ. | Ghi nhận tiếp xúc đồng thời với Auto thay người. Hai lệnh bắt đầu cùng phiên bản. Chuyển máy quá một phút. Lệnh tới muộn không trả nhầm giường hoặc ghi trùng. Xem 90. |
| EXE-03 · Vệ sinh | 40A và 76A. Giường đã dùng phải dọn, chỉ lần xác nhận cuối mới có thể cộng buổi. | Thử ví dụ ở mục 1. Chốt lại cùng lệnh, dọn giường cũ sau giường cuối, giường hỏng, khách rời trước bước đầu và ca gián đoạn bảo lưu. Xác nhận sai đoạn hoặc thiếu quyền phải bị từ chối. Xem 93–94. |
| EXE-04 · Ngoại lệ | 68A–69A, 80A, 84A. Đổi máy, bàn giao, sửa chỉ định giữ lịch sử, chỉ lập lại phần chưa chạy. | Đổi máy hai lần, nhân viên thay hết hạn kỹ năng giữa đoạn, giám sát đã đủ tải, hai lệnh bàn giao tranh cùng người. Thêm mục vượt 21 bị từ chối. Xem 91–92. |
| EXE-05 · Người thực hiện | 43–54, 86–87. Làm tại quầy, tách người xác nhận, người thực hiện và người hỗ trợ. | Quầy đổi tài khoản trong khi phản hồi cũ còn đang về. Hai người trong một lần, một người chỉ chuyển máy. Đối chiếu số dòng Excel, số lần hoàn tất và lịch sử người chính. Xem 95. |
| EXE-06 · Đồng bộ | [ADR-0001](../../openspec/changes/build-station-dashboard-and-execution-workflow/adr/0001-revision-snapshot-sse-and-revocation.md) và quy tắc phục hồi. | Ghi xong nhưng mất sự kiện, phản hồi đến sai thứ tự, mất heartbeat, thu hồi phiên giữa lúc tải, phục hồi về revision nhỏ hơn ở epoch mới. Tải lại theo quyền hiện tại, không phát lại lệnh cũ. |
| EXE-07 · Sự cố | 42A. Báo Leader và phụ trách chuyên môn, ghi cả lúc chưa có phương án thay. Chuyển giường cần chuyên môn duyệt, Leader thực hiện. | Đích vừa được giữ, mất giám sát, máy hỏng thiếu máy thay. Kiểm lại hai trạm khi ghi. Cùng lượt, phiên và lần thực hiện. Sự cố phải còn được ghi dù lần chuyển thất bại. |
| EXE-08 · Vòng đời ứng dụng | 45A, 51B, 52, 66B, 67A. Thu nhỏ vẫn nhắc, phiên hết hạn phải đăng nhập lại, dừng bất thường cần xác nhận tiếp tục Auto. | Khi ẩn quá 30 phút không thao tác hoặc đủ 10 giờ, kiểm thông báo ngoài cửa sổ và dữ liệu lúc mở lại. Thử hủy thoát, thoát thật, khởi động lại và đối chiếu lệnh cuối. Xem 96. |
| EXE-09 · Giờ và đoạn thực tế | 90A–92A | Mốc muộn xung đột, dừng hai lần, dùng lại xác nhận cũ, đổi người giữa bước. |
| EXE-10 · Dọn thật | 93A–94A | Bắt đầu muộn, dọn ngay, bàn giao khi người thay đang bận, kiểm đoạn giường cũ. |
| EXE-11 · Đính chính | 95A và SEC-07 | Leader sửa trực tiếp, hai yêu cầu cùng phiên bản, xuất lại cả hai ngày. |
| EXE-12 · Quá hạn | 96A | Đổi chu kỳ, nhiều việc đồng thời, đã thấy một phần, mở lại ứng dụng. |

## 4. Hướng kỹ thuật và thứ tự làm sau khi chốt

1. **Áp dụng ngay quy tắc đã có.** [Ma trận và HTTP](../architecture/03-backend-lld.md#6-hop-dong-http) đã tách `execution:any` cho kết thúc điều trị và `cleanup:confirm` cho cả hai lệnh vệ sinh. Đối chiếu đoạn giường cụ thể, phiên bản, thời gian và quyền trên máy chủ. Trạng thái việc đã hoàn tất, đã tính buổi và đã trả giường có thể khác nhau.
2. **Kiểm các khoảng thực tế trong 040.** Theo 91A–94A, kiểm nơi lưu mốc bắt đầu vệ sinh và cách phân đoạn ngừng, tiếp tục, thay người. Tận dụng đoạn giữ tài nguyên thực tế và sự kiện có thời điểm. Không dùng một khoảng bắt đầu đến kết thúc cho cả thời gian chạy máy và thời gian chiếm giường. Kiểm [BKPI-07](../requirements/verification-contracts.md) để tách thời gian chờ dọn khỏi thời gian thực dọn khi đo.
3. **Giữ một nguồn sự thật tại máy.** Theo [Backend](../architecture/03-backend-lld.md#7-sse-session-và-thu-hồi-quyền) và [Windows](05-windows-standalone.md), cập nhật phiên bản trong giao dịch, chỉ phát thông báo thay đổi sau khi ghi thành công. Khi mất đồng bộ, tải lại từ máy chủ. Đối chiếu cả tài khoản, phiên và epoch trước khi áp phản hồi. Không cần dịch vụ hàng đợi riêng. Phần về màn hình cá nhân trong bối cảnh ADR cũ đã được thay thế bởi EXE-05.
4. **Đối chiếu [OC-06](12-review-oc06.md).** [103A–107A, 108B](../process/records.md#arch-review-q103-q108-20261217). Kiểm quyền theo lượt, việc chưa chốt trước khi kết thúc đợt và hai ngày cần xuất lại qua EXE-01/11, INT-16, SEC-07, RPT-04.

**Giới hạn bằng chứng.** Ví dụ trên dùng dữ liệu giả định để soát thiết kế. Chưa chạy ứng dụng, kiểm PostgreSQL, đồng hồ, lỗi thiết bị hoặc đo thao tác ở phòng khám. Chưa thực hiện thiết kế giao diện.
