# Giờ nhận bệnh nhân và dự báo khả năng phục vụ cuối ca

> **OC-07 · đề xuất 22/12/2026**. [POS-07, 09, 13, 19, 23 và 24](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) giữ giờ mở, cutoff và đệm. Tách tổng năm nhóm đang chờ trên báo cáo khỏi tập có thể phân ngay và số nhận thêm có điều kiện. Chưa xác nhận đo hoặc thiếu phê duyệt thì chưa được giữ giường. Không coi chưa biết là 0. Dự báo thật vẫn dùng các tham số lịch hiện hành khi tắt mô phỏng. POS-28–29 tách tải hướng dẫn, dồn kế hoạch trong buổi và kiểm chồng pha chỉ khi được duyệt. Đối chiếu ngày nghỉ, lễ và mở bù trước khi xếp lịch mới, giữ nguyên việc thật.

> **[ĐP01A, ĐP03A, ĐP06B và ĐP08B](oc07-dispatch-review.md).** Giữ tổng năm nhóm kể cả người đang thiếu đo hay hướng dẫn. Chỉ tính khả năng phân ngay khi đã đủ điều kiện. Hiện khe liên tục đủ gói, ví dụ 22 phút đủ 17 phút kể cả đệm nhưng chưa đạt mục tiêu mềm 30 phút. Không suy ra còn nhận mới nếu đã tới giờ ngừng nhận. Tăng ca dịch mốc ngừng nhận theo cấu hình, không mở lại quầy đang tạm dừng. Việc mới vượt cuối ca gốc cần giờ riêng bao phủ cả đệm. Sau hai lần tăng vẫn dùng mốc gốc khi thiếu giờ riêng. Dự báo và xếp thật cùng kiểm [kết hợp theo loại chính](configurable-dispatch.md#kết-hợp-theo-loại-bệnh-chính), lịch bác sĩ và năng lực từng pha.

| Thuộc tính | Giá trị |
| --- | --- |
| ID / phiên bản | SHIFT-CAPACITY-001 / v1.1, 16/12/2026, Asia/Bangkok |
| Nguồn | DEC-PRODUCT-041..050 và [câu 21–27 đã trả lời](../process/records.md#arch-review-q12-q27-20261203) |
| Trạng thái | Hành vi đã chốt; thiết kế chi tiết bên dưới để review, chưa triển khai/chạy kiểm thử |
| Phạm vi | OC-02 cấu hình, OC-03 tiếp nhận, OC-04 dự báo/xếp lịch, OC-05 Dashboard, OC-06 phục hồi |

## 1. Khi nào nhận bệnh nhân mới

Người có quyền `intake:gate` mở thủ công từng ca. Đồng hồ không tự mở ca mới, không chuyển nhân viên sang Đi làm/Nghỉ và không kết thúc công việc đang thực hiện. Ca được định danh bằng ngày địa phương và mã ca; trạng thái OPEN của buổi sáng không mở luôn buổi chiều hoặc ngày hôm sau.

Giờ ngừng nhận mặc định bằng **giờ kết thúc ca trừ 20 phút**. Lịch hiện tại: sáng 07:30–11:30, ngừng nhận lúc **11:10**; chiều 13:30–17:00, ngừng nhận lúc **16:40**. Khung giờ và khoảng ngừng nhận được lưu cấu hình có phiên bản, không viết cứng trong thuật toán. Sửa lịch áp dụng cho ca chưa mở; ca đang mở giữ snapshot, mọi thay đổi có audit.

Một lượt mới được tiếp nhận khi đã có mặt, ca hiện tại đã được mở thủ công, không PAUSED, đã tới giờ bắt đầu, chưa tới hạn nhận hiệu lực và không có chặn phục hồi. Mở/chọn ca tương lai không cấp quyền nhận ngay để vượt cutoff ca hiện tại; đây là điều kiện calendar của blueprint để review. Tại đúng 11:10:00 đã ngừng nhận theo mặc định. Server kiểm thời gian hiện tại sau khi có khóa, không lấy đồng hồ trình duyệt hoặc thời điểm request còn chờ khóa. Lặp lại một lệnh đã commit trước hạn trả kết quả cũ theo idempotency, không tạo lượt mới.

Owner/Admin/Leader (`TEAM_LEAD`) được duyệt **kéo dài giờ nhận** cho ca hiện tại với lý do và thời hạn cụ thể; lưu người duyệt, giờ duyệt, hạn cũ/mới. Hạn mới phải sau thời điểm duyệt và không quá giờ kết thúc ca; hết hạn tự mất hiệu lực. Gia hạn không mở ca đang PAUSED, không tự kéo dài giờ kết thúc ca và không bỏ qua điều kiện chuyên môn, lịch trống, tải giám sát hoặc giới hạn 21/7 ngày/42 buổi.

## 2. Bệnh nhân đã chờ và công việc đã bắt đầu

Mọi kế hoạch mới phải hoàn tất khám nếu cần, điều trị gồm CLOSEOUT, đệm tài nguyên và **vệ sinh giường trước hoặc đúng giờ kết thúc ca**. Kiểm lại khi evaluate, commit và trước khi bắt đầu phiên chưa chạy; không chỉ kiểm giờ bệnh nhân đến. Ví dụ đến lúc 11:09 vẫn không đủ cho Điện châm 27 phút cộng vệ sinh tối thiểu 2 phút trước 11:30.
Trong thời lượng dự kiến, dùng định mức đã duyệt, mặc định 1 phút giữa hai thủ thuật tuần tự và tối thiểu 2 phút cuối đã gồm dọn. Giữ cả giường lẫn người vừa làm trong cùng khoảng, không cộng đệm chuyển việc trùng. Cứu 15 phút cần 17 phút. Bắt đầu đúng 11:13 có thể kịp 11:30 nếu đã chờ và mọi điều kiện khác đều đạt. Đây không phải giờ nhận mới.

**[75A](../process/records.md#arch-review-q75-q82-20261216).** PAUSED hoặc tới hạn nhận chỉ ngăn lượt mới. Hàng đợi đã có vẫn được xét trong ca. Quầy xác minh và đóng lượt hoãn bằng LEFT_WAITING với lý do SHIFT_CAPACITY_DEFERRED, không tăng buổi. Khi khách đến lại, kiểm cửa nhận ca mới, tạo lượt mới có liên kết, đặt lại mốc chờ và số lần bị vượt. Trở lại sau tạm vắng trong cùng ca vẫn giữ mốc. Không tự hủy hoặc tự chuyển người chưa xác minh. Không nhả chỗ nếu chưa rõ tình trạng tiếp xúc.

**Phiên đã bắt đầu được xử lý an toàn tới hoàn tất/bàn giao**, kể cả thực tế quá giờ kết thúc ca. Không chặn rút kim, xác nhận hoàn tất, xử lý sự cố hoặc vệ sinh vì đồng hồ; không tự trả giường/máy/nhân viên về rảnh. Kế hoạch chưa bắt đầu bị ảnh hưởng phải được tính lại.

## 3. Điều phối nhìn thấy gì

| Chỉ số | Ý nghĩa |
| --- | --- |
| Đang chờ | Khách hiện diện còn chờ xác minh, khám, bổ sung hoặc chờ giường cho ca hiện tại; không gồm người đang điều trị hoặc tạm vắng |
| Có phương án kịp ca | Phần hàng đợi có phương án hợp lệ hoàn tất cả vệ sinh trước hết ca trong kết quả đang xét |
| Chưa có phương án kịp ca | Phần hàng đợi chưa tìm được phương án trong ngân sách tính; có danh sách/lý do để điều phối xử lý, không tự kết luận bất khả thi tuyệt đối |
| Có thể nhận mới thêm | Số khách mới bổ sung có phương án phục vụ theo gói/cơ cấu gói và tỷ lệ cần khám đầu đã chọn, sau khi bảo vệ phần hàng đợi phục vụ được |

Khách đang chờ xác minh y lệnh hoặc bổ sung sau khám, khách thiếu chỉ định, lịch sử chưa được đối chiếu hoặc thiếu dữ liệu được đánh dấu **chưa đủ dữ liệu**, tách khỏi kết luận không kịp. Khi đầy đủ dữ liệu, đang chờ = có phương án kịp + chưa có phương án kịp; khi thiếu dữ liệu, cộng thêm nhóm chưa đủ dữ liệu. Không gán N/A thành 0. Khách đã được phân bổ/đang chạy không thuộc số đang chờ nhưng vẫn chiếm nguồn lực trong phép tính.

Theo [89A](../process/records.md#arch-review-q83-q89-20261216), khi có profile hợp lệ và còn nhận, tính trên phần đủ dữ kiện và nêu rõ số chưa tính. Ví dụ 10 chờ = 6 có lịch kịp + 1 chưa tìm được lịch + 3 chưa rõ. Nếu có thể thêm 2 theo giả định, trả số 2 với nhãn có điều kiện và ghi rõ đã xét 7, chưa tính 3. Không loại ba người khỏi tổng chờ. Thiếu profile hoặc dữ liệu không thể tính khác với có khách chưa rõ. Cửa nhận đã đóng vẫn trả 0 theo lý do đóng.

Điều phối chọn gói hoặc cơ cấu nhiều gói, tỷ lệ khách mới cần khám đầu và chế độ thứ tự hợp lệ. Khách giả định dùng FIXED khi không có giả định được phép đảo rõ ràng. Kết quả ghi rõ giả định khách mới có mặt ngay tại thời điểm tính, đủ điều kiện chuyên môn/lịch sử, không dự đoán nhu cầu khách sẽ đến. Blueprint profile quy đổi N khách thành số nguyên từng gói bằng phần nguyên rồi phân phần dư theo tỷ lệ lớn nhất, hòa theo package ID; số cần khám là ceil(N × tỷ lệ khám) và cách phân bổ khám theo gói cũng ghi trong profile. Không thay mix bằng toàn gói ngắn để tăng số; không giả tính khả thi luôn đơn điệu khi làm tròn mix. Quy tắc làm tròn là chi tiết thiết kế để review, không gán thành lựa chọn riêng của chủ dự án. Kết quả là **ước tính theo profile**, không bảo đảm số khách thực tế hoặc tối ưu toàn cục.

Khi manual PAUSED, chưa mở ca hoặc recovery đang chặn, số nhận mới thêm cũng bằng0 kèm đúng lý do gate; năng lực tiềm năng nếu mở lại chỉ được hiển thị riêng có điều kiện. Sau hạn nhận hiệu lực, số **nhận mới thêm = 0 do đã ngừng nhận**, dù có thể còn nguồn lực phục vụ người đã chờ. Trước hạn, dự báo bằng 0 chỉ cảnh báo; không tự PAUSED hoặc đóng sớm. Mỗi bệnh nhân cụ thể vẫn phải qua kiểm tra điều kiện thực tế khi tiếp nhận/xếp lịch. Gia hạn hợp lệ làm dự báo tính lại trong giờ kết thúc ca cũ.

## 4. Đầu vào và cách tính để review thiết kế

Tính trên snapshot nhất quán qua public read ports: ca/ngày, giờ kết thúc và hạn nhận hiệu lực, queue/order/exam, giường/máy, nhân viên Đi làm/kỹ năng/lịch trống/pending, tải giám sát, ACTUAL occupancy, PLANNED chưa chạy, buffers/cleanup, policy và các guard bệnh nhân. Không dùng SQL xuyên ownership. Phạm vi dự báo là **toàn bộ thời gian còn lại tới hết ca**, không âm thầm cắt theo online horizon mặc định 120 phút.

Theo [68A–72A](../process/records.md#arch-review-q67-q74-20261216), kiểm kỳ kỹ năng suốt từng bước, trần giám sát riêng và phiên bản gói theo giả định. Không tính phần bị giữ chờ duyệt lại như một lịch khả thi. Không tự thay thủ thuật đã ngừng để tăng số nhận thêm.

Giữ việc đã commit/đang chạy, xét hàng đợi trước rồi mới thêm khách giả định; không bớt người đã chờ phục vụ được để làm đẹp số khách mới. Lịch sử theo L/D và ngưỡng R hiện hành phải kiểm với bệnh nhân thật; khách giả định chỉ được ghi là giả định đủ điều kiện. ACTUAL hold không tự được giải phóng bởi ETA; nếu cần dự đoán thời điểm giải phóng thì hiển thị giả định/độ bất định, còn quá hạn chưa có ETA đáng tin phải tính bảo thủ hoặc báo chưa đủ dữ liệu.
Xét hàng chờ giường theo DSP-13, trần giám sát riêng và thứ tự y lệnh. Không giả định duyệt ngoại lệ. Giữ mốc chờ của người tạm vắng nhưng chỉ đưa vào tính lại khi họ trở lại cùng ca. Lượt khác ca không tham gia hàng chờ mới, nhưng công việc và tài nguyên thực tế vẫn phải tính. Không phát sinh lượt vượt hay nhắc Leader từ lịch giả định. Khi có sự cố, không giả định chuyển giường, người thay hoặc giờ nhả tài nguyên chưa được xác nhận.
Áp dụng 83A–86A cho các mốc trong dự báo. Xét chung các giường trước ưu tiên người cũ, tính đúng mốc Leader yêu cầu xét lại, đủ khoảng chuyển máy của người và máy. Không giả đã thay được nhân viên nghỉ khi chưa đủ điều kiện, không tự cấp quyền vượt hoặc giữ chỗ. Theo 88A+B, cả khi hết thời gian dự báo vẫn chỉ đọc.

Theo [97A–102A](configurable-dispatch.md), dùng đúng phiên bản và tiêu chí phụ như khi gán thật. Khách vượt tổng chưa xác nhận thuộc phần chờ xác nhận, tính vào unknown và không giữ tài nguyên. Không giả đã được duyệt. Khi xác nhận, thêm thủ thuật, thay giường, đổi người, tạm dừng máy, chờ dọn hoặc đổi chính sách, làm mới dự báo. Giữ phần thực tế đang bị chiếm, không dựa vào mốc kết thúc cũ để báo còn trống. Theo [103A và 105A](../process/records.md#arch-review-q103-q108-20261217), Owner/Admin/Leader xác nhận vượt riêng đúng lượt. Chỉ Owner và Admin được thay tiêu chí phụ giữa ca. Dự báo đọc lại cấu hình mới, không dùng lại kết quả cũ hay tự xác nhận thay người trực.

Application `ForecastRemainingShiftCapacity` lấy snapshot read-only, đóng transaction đọc trước khi chạy tính toán qua worker có ngân sách/cancel; không giữ connection/khóa ghi trong suốt phép tìm kiếm. Domain nhận DTO bất biến, không biết HTTP/Zod/pg/worker API. Kết quả phải qua validator độc lập; không tạo visit, session, reservation hay thay y lệnh thật. Worker adapter thuộc Infrastructure, constructor wiring tại Bootstrap như nền travel-agent đã chuyển sang Express/TypeScript.

Trả `asOf`, `serverTime`, `windowKey`, `shiftEnd`, `defaultCutoff`, `effectiveCutoff`, `recoveryEpoch`, `boardRevision`, `configVersion`, `profile`, `inputHash`, assumptions và trạng thái. `boardRevision` dạng chuỗi. Kết quả cũ khi thời gian/nguồn lực/order/cấu hình đổi phải ghi stale và tính lại, không dùng làm quyền giữ chỗ.

Thuật toán có ngân sách trả số tìm được và trạng thái như `BEST_FOUND`, `TIME_LIMIT`, `NEEDS_PROFILE`, `UNCERTAIN`, `INTAKE_CLOSED`; chỉ báo tối đa đã chứng minh nếu có cận trên hợp lệ bằng nghiệm khả thi. Không dùng phép chia thời lượng trung bình để khẳng định tối ưu. Chi tiết solver/ngân sách/cache/chu kỳ refresh là thiết kế cần đo ở bước triển khai, không gán là quyết định người dùng đã chọn. Đây là thẻ vận hành, **không thêm BKPI thứ 12**.

## 5. Ví dụ và kiểm tra biên

| Ví dụ | Kết quả mong đợi |
| --- | --- |
| 10:30–11:30, một giường READY, một nhân viên đủ kỹ năng Đi làm, khách tái khám đủ điều kiện chỉ làm Cứu 15 phút + vệ sinh 2 phút, không cần khám | Có 3 lượt khả thi liên tiếp; nếu một khách đã chờ thì nhận mới thêm 2 theo profile này, không phải 3 |
| Một giường, còn 45 phút. Ba khách đã chờ theo thứ tự, nhu cầu 45, 22, 22 phút gồm dọn, đều khả thi ngay | Đang chờ 3, kịp 1, chưa kịp 2, thêm 0. Giữ người đầu, không tự cho hai khách sau vượt |
| 11:09:59 và 11:10:00, không gia hạn | Trước hạn có thể tiếp nhận theo gate; tại hạn từ chối lượt mới với lý do, vẫn kiểm kịp ca riêng |
| Request đến 11:09:59 nhưng đợi khóa tới 11:10:01 | Từ chối nhận mới; không dùng timestamp cũ để vượt hạn |
| Gia hạn nhận đến 11:20, ca kết thúc 11:30 | Không hứa nhận được gói 29 phút; không đổi giờ kết thúc ca thành 11:40 |
| Dự báo trước hạn bằng 0 rồi một nguồn lực trở lại READY | Chỉ cảnh báo, tính lại; không cần mở lại gate do dự báo tự đóng |
| Đang điều trị thực tế trễ qua 11:30 | Tiếp tục closeout/xử lý an toàn, giữ actual holds và vệ sinh có xác nhận |
| Sang ca chiều hoặc ngày mới | Cần mở thủ công ca đó, không kế thừa OPEN hoặc gia hạn ca trước |
| Phục hồi backup chứa trạng thái OPEN cũ | Cổng phục hồi chặn nhận/phân bổ mới tới đối chiếu; không tin OPEN trong backup |

## 6. Đối chiếu triển khai

Nguồn hành vi: CAT-03/08, INT-04/07..09, DSP-03/04/08/09/11..14, EXE-01/03/07, OPS-05 trong sáu change hiện hành. Thiết kế API/quyền ở [Backend LLD](../architecture/03-backend-lld.md); schema vẫn 26 bảng theo [DB LLD](../architecture/02-database-lld.md); UI ở [Frontend LLD](../architecture/04-frontend-lld.md). AC/fixture/NFR tiếp tục **Not Run** cho tới khi có ứng dụng và bằng chứng thật.
