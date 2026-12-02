# Đối chiếu phạm vi tự điều phối và nguồn lực cấu hình

| Thuộc tính | Giá trị |
| --- | --- |
| ID / phiên bản | CR-DISPATCH-001 / 0.3 |
| Ngày ghi / owner | 13/11/2026, Asia/Bangkok / Chủ dự án |
| Nguồn mới | [Bản chuyển ngữ cảnh nguyên văn](../discovery/sources/2026-11-13-dispatch-interview-source.txt), 13 cặp hỏi đáp, mục 10–12 và phụ lục lịch sử |
| Trạng thái | Ghi nhận hướng đã xác nhận và impact; chi tiết thuật toán/G2/G3 chưa được duyệt |

Trang này là điểm đọc đầu tiên của bộ yêu cầu sau nguồn chuyển chat ngày 13/11. Nội dung hỏi đáp được người dùng mang sang đúng repository; không cần tạo lại biên bản phỏng vấn hoặc hỏi lại số giường. Phần phân tích của trợ lý trong nguồn vẫn là đề xuất, không tự trở thành quyết định người dùng. Không dùng ngữ cảnh chuỗi cung ứng heo làm yêu cầu ClinicFlow.

## 1. Hướng, dữ kiện và đề xuất từ nguồn mới

| ID ghi nhận mới | Hướng / dữ kiện | Nguồn cụ thể và giới hạn |
| --- | --- | --- |
| DEC-PRODUCT-012 | Tự chọn và giao công việc tiếp theo theo bệnh nhân thực tế có mặt, chỉ định, trạng thái giường/máy và nhân viên; không yêu cầu Lead quan sát để điều khiển mọi lần giao việc | Câu 3.2 và yêu cầu tối ưu ở 1.3/2.3. Thay hướng manual-only ở DEC-001; cơ chế auto-commit, override và mục tiêu chấm phương án cần đặc tả, không là phê duyệt G2/G3 |
| DEC-PRODUCT-013 | Nguồn lực là danh mục/cấu hình, mốc đầu 9 giường; nhân viên theo ca và khả dụng, không cố định một người/giường. Kiểm mở rộng 9/12/15 giường | Câu 2.1, mục 10 và xác nhận “Oke chốt như vậy nhé” ở mục 11. Không suy 12/15 là kế hoạch mua sắm; số máy/quan hệ máy–giường phải có config đủ dùng, không hard-code 9 máy hoặc 9 nhân viên |
| DEC-PRODUCT-014 | Hai ca 07:30–11:30 và 13:30–17:00; có thể nhận đến giờ kết ca hoặc cutoff sớm hơn, cố gắng phục vụ xong đợt cuối | Yêu cầu đầu, câu 1.5/2.5. Cutoff tiếp nhận, latest start, actual finish là ba mốc riêng; giới hạn làm thêm chưa có, không tự đặt 0 hoặc vô hạn |
| DEC-PRODUCT-015 | Nhiều thủ thuật trên cùng giường, nhân viên được chuyển giường, thứ tự thủ thuật có thể thay đổi | Câu 1.2/2.3/2.4. Cứu đồng thời máy điện châm vẫn cần điều kiện áp dụng; linh hoạt thứ tự không tự cho phép mọi tổ hợp đồng thời hoặc bỏ chỉ định |
| DEC-PRODUCT-016 | Đầu liệu trình qua một bàn khám riêng, thời lượng được cung cấp 5 phút, chỉ khám một lần ngày đầu; có hẹn nhưng có thể vắng | Câu 1.4. Đây là đầu vào điều phối/tình trạng khám, không tự đưa khám/chẩn đoán hoặc tạo y lệnh vào phần mềm. Vai trò xác nhận, liệu trình và mốc sẵn sàng cần contract |
| DEC-PRODUCT-017 | Điện châm 5 phút thao tác + 20 phút máy; Cứu 15 phút trực tiếp; Xoa bóp 20 phút trực tiếp; hỗn hợp chỉ định tùy người, mẫu thật chưa có | Câu 1.1/2.2/3.1. Là trị số người dùng cung cấp để đặc tả/mô phỏng, không xác nhận đã bao gồm closeout/vệ sinh hoặc mọi SOP thực tế |
| DEC-PRODUCT-018 | Thay đổi nguồn lực theo hiệu lực; giữ công việc đang chạy và lịch sử, tính lại phần chưa bắt đầu; giường đang có người được yêu cầu dừng thì ngừng nhận mới | Mục 10–11 được xác nhận. Cách chuyển giao trách nhiệm, protocol concurrency và trạng thái drain cần G3; không tự đóng/rút người đang thực hiện |
| DEC-PRODUCT-019 | Đề xuất: 1 phút giữa thủ thuật trên cùng người bệnh; 2 phút chuyển người trên giường; không mặc định khóa nhân viên suốt khoảng đệm | Câu trả lời trực tiếp trong chat Clinic ngày ghi 13/11/2026. Cách diễn đạt đề xuất theo lựa chọn có ghi “đề xuất để xác nhận”; chưa tự phê duyệt base policy hoặc thay câu 3.3 bằng kết luận đã được duyệt; không kết luận di chuyển thực tế bằng 0 hoặc buffer đã thay mọi closeout/vệ sinh |
| DEC-PRODUCT-020 | Mô phỏng đầu tiên ưu tiên số lượt hoàn tất trong ca trước, rồi thời gian chờ; số nhân viên là biến ở các kịch bản so sánh riêng | Câu trả lời trực tiếp chọn “Số lượt hoàn tất trước, thời gian chờ sau (Đề xuất)” ngày ghi 13/11/2026. Chốt hướng ưu tiên của mô phỏng đầu, chưa chọn hàm đo chờ/tie-break/search budget hoặc phê duyệt auto vận hành |
| DEC-PRODUCT-021 | Phần mềm quản lý ghi nhận thực tế, không tự đặt quy định ngừng nhận/nghỉ hoặc yêu cầu người dùng chốt cutoff/overtime. Có dữ kiện bổ sung thì ghi nhận; không có thì không tạo ràng buộc này | Phản hồi trực tiếp ngày ghi 16/11/2026. Ca là mốc tham chiếu, không tự ngừng nhận/cho nhân viên nghỉ. Khả dụng/nghỉ/vắng được ghi nhận thực tế vẫn dùng cho phân công; không biến thiếu cutoff thành lỗi cấu hình |

Ngày trên là ngày ghi/nguồn tổng hợp, không suy đoán timestamp từng tin nhắn hoặc chữ ký Medical Lead/cơ sở. Quyết định cuối về phạm vi nguồn lực ở mục 11 không tự phê duyệt mọi thuật toán/cận dưới nhân sự mà trợ lý đã nêu trước đó.

## 2. Before và after theo artifact

| Phần v0.2 / quyết định cũ | Hướng hiện hành / xử lý |
| --- | --- |
| DEC-001 và README/backlog ghi Lead xếp lịch, optimizer chỉ Phase 2 | DEC-012 thay hướng **manual-only**. Tự điều phối việc tiếp theo đi vào phạm vi đang đặc tả. Bộ giải tối ưu toàn cục/thư viện CP-SAT và chứng minh tối ưu chưa được chọn; không giữ câu “mọi tự động ở Phase 2” như scope hiện tại |
| US-SCH-01/03 và AC về Lead chọn/duyệt | Giữ làm chế độ thủ công/ngoại lệ có quyền; không là bước bắt buộc cho mỗi lần auto-dispatch. Thêm US-DSP-01 và spec kiểm giao tự động/giữ chỗ atomic/giải thích lý do |
| Ví dụ 10 giường/10 máy/10 nhân viên và profile INT-01 | Dữ liệu v2 gốc giữ nguyên; fixture đầu mới có 9 giường, staff/machines theo config. Thử 12/15 và nhiều số nhân viên; không biến mọi fixture cũ thành yêu cầu mua sắm |
| Lịch có thể chuyển người bệnh giữa các vị trí | Luồng mới giữ cùng giường qua nhiều thủ thuật cho một đợt phục vụ; xét task tiếp của người đã nằm giường và nhận người mới vào giường trống riêng. Đổi giường do ngoại lệ cần policy riêng, không tự điều phối di chuyển người bệnh |
| Trình tự thủ thuật cố định trong một số ví dụ | Hệ thống được xét các thứ tự được phép trong chỉ định/config; không cố định “điện châm luôn đầu/cuối” làm thuật toán chung |
| Điều kiện trong ca chưa rõ; không vượt ca | DEC-021 sửa cách hiểu: ca là mốc tham chiếu để ghi nhận/báo cáo. Không bắt chốt cutoff hoặc overtime, không tự chặn tiếp nhận khi quá giờ ca. Dữ kiện ngừng nhận/nghỉ nếu có được ghi nhận theo thực tế và phạm vi, không tự sinh chính sách |
| BR-06/CAT-03 yêu cầu missing monitoring limit luôn báo không đủ config | Câu 3.2 không cung cấp con số và không muốn dùng nó để cản xây logic nguồn lực. Mô phỏng có thể tách profile không mô hình hóa numerical monitoring capacity, gắn nhãn ResourceFeasibleOnly; chưa suy ra không cần giám sát hoặc capacity vô hạn khi dùng thật |
| BR-08 và các AC minh họa buffer theo từng scope | DEC-019 ghi cách diễn đạt đề xuất: người bệnh chưa sang bước tiếp trong 1 phút, giường chưa nhận người mới trong 2 phút; không mặc định khóa NV suốt hai khoảng đó. Cần xác nhận khi chốt policy và biểu thị riêng công việc thực tế/di chuyển nếu có |
| ROM 186–310 giờ và 28 Proposed Must-MVP | Là ROM của v0.2, không còn estimate hiện hành cho scope tự động. Chưa cộng/nhân effort khi chưa review heuristic, dữ liệu và scope. Các stories cũ là inventory để phân tích impact, không ép triển khai toàn bộ trước lát cắt tự điều phối |
| EP08 và export Candidate theo DEC-011 | Giữ Candidate đối soát/xuất; chỉ số công suất cơ bản cho so sánh mô phỏng thuộc US-DSP-02. Không kéo báo cáo chuyên sâu/PDF vào change mới |
| Nhiều context ứng viên / gợi ý gộp một module ở nguồn phụ lục | Không có quyết định bỏ Clean Architecture/modular monolith hoặc gộp mọi ownership. Nhóm điều phối là trọng tâm use case; boundary/transaction phải review từ invariant, không lấy “9 trạm” hoặc một giường/máy/người làm module cố định |

## 3. Hành vi mục tiêu và giới hạn

**Điều phối tự động (Automatic Dispatch)**: tìm công việc sẵn sàng ở giường đang có người và bệnh nhân đã có mặt đủ điều kiện khi có giường sẵn sàng; thử phân công vào nhân viên phù hợp, kiểm ràng buộc và giữ chỗ trước giao. Đồng thời nhiều nhân viên rảnh không được nhận trùng task/resource. Sự kiện đến/vắng/kết thúc/giường sẵn sàng/nguồn lực đổi làm tính lại phần chưa bắt đầu; running và actual không bị dời hoặc xóa.

Không dùng “giường đang có người” để kết luận không có việc cho nhân viên. Không dùng “NV không thao tác trực tiếp” để kết luận mọi ràng buộc đều thỏa. Giai đoạn máy chiếm đúng máy/giường và có nghĩa vụ theo policy áp dụng. Các công việc chọn/giao tự động phải có giải thích nguồn, rule version, revision và lý do không giao được.

Mô phỏng đầu tiên dùng thứ tự mục tiêu theo DEC-020: so số lượt hoàn tất trong ca trước, chỉ dùng thời gian chờ để phân hạng khi số hoàn tất bằng nhau. Không tự đổi thành tổng điểm có trọng số cho phép ít lượt hơn thắng vì chờ ngắn hơn. Số nhân viên được thay qua các kịch bản riêng, chưa là mục tiêu tự giảm staffing trong một run. Cách đếm lượt và hàm đo chờ còn cần định nghĩa: đề xuất đếm phiên điều trị hoàn tất, không đếm từng thủ thuật thành một người; phải khai cách xử lý người chưa được phục vụ để không làm đẹp thời gian chờ.

Thuật toán theo cận nhìn trước, aging, fairness/continuity, tie-break và budget vẫn là đề xuất. Cần so với lịch đối chứng hợp lệ cùng dữ liệu/nguồn lực/policy và ghi chất lượng tìm kiếm; không gọi greedy/heuristic là tối ưu toàn cục khi chưa có chứng minh. Cận dưới nhân sự từ workload không thay lịch khả thi.

## 4. Dữ liệu giả và ma trận so sánh để chuẩn bị

| Nhóm fixture đề xuất | Nội dung cố định / biến thể | Kết quả cần lưu khi implementation |
| --- | --- | --- |
| FIX-D01 Single | Chỉ điện châm, chỉ Cứu, chỉ Xoa bóp; ngày đầu liệu trình/đã khám tách biệt | Lịch task/direct/machine/bed; chờ và actual/planned phân biệt |
| FIX-D02 Mixed | Các tổ hợp hai/ba; mỗi người có danh sách chỉ định riêng; thứ tự được phép khác nhau | Validator đủ hard constraints, số người hoàn tất và phiên/thủ thuật riêng |
| FIX-D03 Combination | Cùng đầu vào với policy Cứu trong giai đoạn máy cho phép/cấm/thiếu xác nhận | Khác biệt lịch/tổng thời gian, không tự cho ALLOW khi Unknown |
| FIX-D04 Arrivals | Sẵn sàng đầu ca để stress, đến dồn, rải rác, hẹn nhưng chưa có mặt/no-show | Không giao công việc cho người chưa sẵn sàng; ảnh hưởng bàn khám đầu ca |
| FIX-D05 Resources | 9/12/15 giường; staff 6/7/8/9 là ví dụ thử; máy theo capability/config; thay đổi ca/hiệu lực/drain | Không trùng nhân viên/giường/máy; running/history bảo toàn; không hard-code số lượng |
| FIX-D06 Shift | Hai ca tham chiếu; có/không có ghi nhận ngừng nhận/nghỉ. Cutoff cuối ca/trước 20 phút chỉ là giả định so sánh tùy chọn, không thành input bắt buộc | Ghi actual riêng; không tự chặn hoặc complete theo giờ ca. Giới hạn cửa sổ tính mô phỏng không là chính sách overtime |
| FIX-D07 Buffer sensitivity | Policy đề xuất theo DEC-019; các scope khác chỉ là biến thể giả định có tên/version để so độ nhạy | Dải kết quả theo từng assumption; không trộn kết quả hai policy hoặc bỏ buffer khỏi số báo cáo |
| FIX-D08 Contention | Hai lần dispatch cùng revision/event retry; task kết thúc/asset đổi giữa tính và ghi | Một kết quả nhất quán, conflict/retry rõ; không giữ chỗ một phần |

Chưa có dữ liệu thật hoặc scheduler sản phẩm đã chạy. Ma trận này là kế hoạch fixture; SPIKE-END-001 đã chạy calculator khám phá riêng trên dữ liệu giả. Mỗi run phải định danh dataset, nguồn fake/real, seed, input hash, resource availability, config/giả định, objective/algorithm version, output schedule và validation result. Nếu không dùng cutoff/overtime, manifest ghi rõ không áp dụng; không coi đó là thiếu cấu hình. Mẫu thật sẽ hiệu chỉnh khi có.

## 5. Kiểm tra các số đã mang sang

| Số trong nguồn | Diễn giải phải giữ |
| --- | --- |
| 135 lượt/ngày | Ví dụ chu kỳ 30 phút × 9 giường, đủ người/đầu vào, không là công suất thực tế |
| 54/72/81/90 | Ví dụ đồng bộ các giường theo chu kỳ/overlap/cutoff khác nhau, chưa chứng minh khả thi với staff 6/8 |
| 6 hoặc 8 người | Cận dưới tải bình quân, chưa là lịch bố trí nhân sự đủ mọi thời điểm |
| 12 người mới/giờ | Cận lý thuyết một bàn khám × 5 phút liên tục; không cho biết tỷ lệ người mới, giờ đến, giờ nghỉ hoặc nghẽn trong toàn luồng |
| Ví dụ hai giường A/B | Minh họa tác động thứ tự, chưa đủ xét fairness, monitoring, thời gian di chuyển hoặc hard constraints còn thiếu |

Không tính lại thành một chỉ tiêu mới trong lần authoring này. Khi mô phỏng phải công bố đầy đủ policy thao tác/kết thúc/giám sát/buffer, giờ vào và staffing, không dùng phép chia bình quân làm bằng chứng “tối ưu”.

## 6. Các câu hỏi còn chặn phần phụ thuộc

| ID | Chưa rõ / hành động | Owner / mức ảnh hưởng |
| --- | --- | --- |
| D-BUF-01 | Đã có cách diễn đạt đề xuất tại DEC-019 cho scope 1/2 phút; cần xác nhận lúc chốt policy và mô hình quan hệ với vệ sinh/closeout, di chuyển, machine release | Không hỏi lại như chưa nhận phản hồi; scope và quan hệ thực tế xét ở Q04/G3 |
| D-AUTO-01 | Chính sách auto giao/commit và actor audit; quyền Lead xử lý ngoại lệ/stop/resume, snapshot configuration nào cho phép auto | Review thiết kế theo DEC-012, không hỏi lại có muốn mục tiêu tự chọn việc hay không |
| D-MON-01 | Chính sách monitoring không có giới hạn số học sẽ được mô hình ở profile nào; readiness clinical và ResourceFeasibleOnly tách thế nào | Chủ dự án/Medical Lead theo áp dụng; không hỏi lại số tối đa để hard-code, không suy miễn giám sát |
| D-END-01 | Đã giải quyết hướng theo DEC-021: không yêu cầu chốt cutoff/giới hạn overtime. Ghi nhận giờ và khả dụng thực tế; ngừng nhận/nghỉ là dữ kiện tùy chọn nếu có. [SPIKE-END-001](../simulations/cutoff-comparison.md) giữ hai giả định so sánh, không là chính sách phải chọn | Không còn blocker quyết định cuối ca. Contract ghi nhận thời điểm/actor/hiệu lực tiếp tục theo Q05/Q08 thông thường; không hỏi lại số phút bắt buộc |
| D-OBJ-01 | Đã chọn hướng throughput trong ca trước, thời gian chờ sau cho mô phỏng đầu theo DEC-020. Còn định nghĩa completed count/wait metric, người chưa phục vụ, fairness/continuity, tie-break và search budget | Chủ dự án; không hỏi lại hướng ưu tiên đã chọn, chưa phê duyệt toàn bộ objective policy |
| D-DATA-01 | Trạng thái đầu liệu trình/đã khám, người xác nhận, mapping chỉ định và quyền xem tên/mã | Q02/Q03; nhận từ nguồn/nhập có quyền, không tạo bệnh án mới |
| D-BOUND-01 | Chủ transaction task/assignment/reservation/actual và giao thức resource revision | Q08/G3; không dùng source handoff để tự chốt gộp module |

**Baseline** G2, G3, task **Definition of Ready**, quyền commit/apply vẫn xét riêng. [Change mới](../../openspec/changes/introduce-configurable-automatic-dispatch/proposal.md) giữ planning scope tự điều phối; foundation chưa triển khai vẫn là prerequisite kỹ thuật độc lập. Không sửa lịch sử quyết định cũ, không tự commit hoặc apply từ việc tiếp nhận nguồn này.
