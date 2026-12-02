# Product Backlog MVP ClinicFlow

Cập nhật 13/11/2026 theo [đối chiếu phạm vi v0.3](dispatch-scope-reconciliation.md): hướng tự điều phối thay manual-only; các chi tiết mới vẫn Draft, chưa G2/G3. Khi có khác biệt, đọc DSP/SIM và bảng impact trước mô tả v0.2 bên dưới.

| Thuộc tính | Giá trị |
| --- | --- |
| ID / phiên bản | PB-CLINICFLOW-001 / 0.3 |
| Trạng thái | Draft for review; chưa là **Baseline** G2 |
| Owner / ngày ghi | Chủ dự án / 13/11/2026, Asia/Bangkok |
| Phạm vi | Inventory scope mới theo CR-DISPATCH-001; giữ mục tiêu nội bộ DEC-PRODUCT-010, cần review lại MVP/estimate |

Backlog này là nguồn chính cho danh sách stories mới. [AC](acceptance-criteria.md), [rules/model](business-rules-and-model.md) và [NFR](nonfunctional-requirements.md) giữ nội dung chi tiết, tránh sao chép cùng rule ở nhiều nơi. Nguồn sơ bộ và mức xác nhận tại [discovery](../discovery/overview.md). Tất cả stories có trạng thái **Proposed / chưa Ready for Dev**; owner công việc là chủ dự án, vai trò trong story là người dùng sản phẩm.

## 1. Mục tiêu và phạm vi

Luồng cần chứng minh bằng dữ liệu giả: cấu hình đủ điều kiện và nguồn lực -> nhận lượt có tham chiếu hợp lệ -> hệ thống tự chọn/giao theo policy được cấp quyền hoặc **Team Lead** xử lý thủ công/ngoại lệ qua cùng validator -> nhân viên ghi actual và giải phóng tài nguyên có điều kiện -> Owner xem báo cáo từ actual. Lịch hợp lệ xét công đoạn, con người, người bệnh, giường, máy, monitoring, buffer và version được phép áp dụng. ClinicFlow không tạo chẩn đoán/y lệnh hoặc thay HIS/EMR.

Ưu tiên `Must-MVP` nghĩa cần cho kết quả EP01–EP08 đã chọn, không là thời hạn đã cam kết. 25 stories v0.1 giữ nguyên mức này; ba chi tiết vận hành mới US-INT-05/SCH-05/EXE-05 là Proposed Must-MVP cho luồng đã có, chưa được G2 chấp thuận. US-RPT-04/05 là Candidate: chủ dự án đã chọn “Đề xuất để review, chưa thêm vào Must-MVP” cho xuất báo cáo đối soát. Phần chi tiết Proposed có thể chỉnh sau impact review; không tự bỏ epic hoặc một kênh intake để khớp khung tháng.

Ngoài scope mặc định: optimizer/top-k (EP09), tối ưu nâng cao ngoài phạm vi DSP/SIM (không dùng nhãn EP10 để loại tự chọn việc tiếp theo), rule tổ hợp/DAG nâng cao (EP11), phân tích sâu/dự báo (EP12), HIS hai chiều (EP13), IoT, bệnh án, thanh toán/BHYT/CRM. Xử lý ngoại lệ tối thiểu và sửa lịch thủ công ở US-SCH-04/US-EXE-04 vẫn thuộc MVP.

## 2. Nguồn quy ước

| Mã | Locator gốc / discovery | Cách dùng |
| --- | --- | --- |
| S-CAT | DOCX mục 19; Excel `Backlog_V2!A4:E4`, `Rules_2026!A18:F19`; DISC-R02/R09/R10 | Danh mục, version và config; chi tiết còn Draft |
| S-RES | DOCX mục 18–20; Excel `Backlog_V2!A5:E6`, `Rules_2026!A5:F7`, `A12:F12`; DISC-R03 | Ca/kỹ năng/tài nguyên; trị số/capacity thực tế chưa xác nhận |
| S-INT | DOCX mục 22; Excel `V2_TongQuan!B11:C11`; DEC-PRODUCT-003; DISC-R01 và discovery mục 14 | Nhập tay/Excel, nguồn/mapping và xác minh |
| S-SCH | DOCX mục 16.2, 20, 22, 24; Excel `Backlog_V2!A8:E8`, `UAT_20!A4:E7`, `A15:E15`; DISC-R04 | Lịch thủ công, kiểm tra và giao dịch duyệt |
| S-CON | DOCX mục 17; Excel `Backlog_V2!A9:E9`, `UAT_20!A8:E12`; DEC-PRODUCT-002/008; DISC-R05 | Người cũ và lựa chọn của Lead |
| S-EXE | DOCX mục 18.3, 19, 24; Excel `Backlog_V2!A10:E10`, `UAT_20!A16:E21`; DISC-R06/R10 | Planned/actual, closeout và ngoại lệ |
| S-RPT | DOCX mục 23; Excel `Backlog_V2!A11:E11`, `UAT_20!A22:E22`; DISC-R07 | Báo cáo, công thức và quyền |
| S-IAM | DOCX mục 16, 24; Excel `Roles_TeamLead!A4:D9`, `UAT_20!A14:E14`, `A23:E23`; DEC-PRODUCT-007; DISC-R08/R11 | Identity/quyền/audit; giao thức và phần quyền mở rộng còn Proposed |
| S-REV | [Review BA/PM 12/11/2026](reviews/2026-11-12-ba-pm-review-source.txt), mục 4–6 | Board, thông báo, luồng tham chiếu, report catalog và estimate; góp ý mới không tự thành SOP/khả năng HIS đã xác nhận |
| S-HANDOFF | [Hỏi đáp chuyển chat](../discovery/sources/2026-11-13-dispatch-interview-source.txt), 13 cặp hỏi đáp/mục 10–12; [đối chiếu](dispatch-scope-reconciliation.md) | Tự chọn việc, 9 giường cấu hình, ca/khám đầu, hiệu lực và đệm đề xuất từ phản hồi trực tiếp |

## 3. Stories và truy vết

Inventory 35 stories: 30 v0.2 (khi đó 28 Proposed Must-MVP, 2 Candidate) và 5 bổ sung theo nguồn mới. Cần review lại phạm vi Must-MVP/dependency; RPT-04/05 vẫn Candidate, manual SCH-01/03 là fallback chứ không bước bắt buộc từng lần auto. Tất cả chưa Ready for Dev. Phạm vi một cơ sở giả lập cho nghiệm thu nội bộ là đề xuất chờ REQ-Q07/Q08; không kết luận sản phẩm cuối chỉ hỗ trợ một chi nhánh. AC được định danh theo story, ví dụ AC-CAT-01A. BR-* là ID trong [rules/model](business-rules-and-model.md#2-business-rules).

| Story | User Story và kết quả tối thiểu | Nguồn / độ xác nhận | Rules / AC | Dependency và câu hỏi chặn |
| --- | --- | --- | --- | --- |
| US-CAT-01 | Là người soạn cấu hình được giao quyền, tôi muốn khai báo thủ thuật/version/công đoạn và nhu cầu tài nguyên để thêm loại thủ thuật trong các kiểu bước được hỗ trợ | S-CAT; DEC-005/006 chốt hướng, cấu trúc Proposed | BR-02/03; AC-CAT-01A/B | Quyền soạn, bộ kiểu bước/trường bắt buộc; Q01/Q02 |
| US-CAT-02 | Là Medical Lead, tôi muốn xác nhận nội dung chuyên môn đúng version để chỉ bản đủ điều kiện được kích hoạt | S-CAT/S-IAM; DEC-007 chốt quyền xác nhận, kích hoạt Proposed | BR-04/05/19; AC-CAT-02A/B/C | CAT-01, IAM-01/02; Q02/Q04 |
| US-CAT-03 | Là người cấu hình được cấp quyền, tôi muốn thiết lập monitoring, closeout/vệ sinh và buffer theo tài nguyên để không suy đoán khả dụng từ một duration | S-CAT; DEC-004/005/006; DISC-R10 | BR-03/06/07/08; AC-CAT-03A/B/C/D | CAT-01/02; Q01/Q04 |
| US-RES-01 | Là người quản lý nguồn lực được giao quyền, tôi muốn quản lý nhân viên, phạm vi chuyên môn, ca/nghỉ/vắng để chỉ phân việc đủ điều kiện | S-RES; Proposed detail | BR-09/19; AC-RES-01A/B | IAM-01/02; Q02/Q04 |
| US-RES-02 | Là người quản lý nguồn lực được giao quyền, tôi muốn khai báo giường/máy, vị trí, khả năng và thời gian ngừng hoạt động để ngăn giữ chỗ tài nguyên không dùng được | S-RES; Proposed detail | BR-10/11; AC-RES-02A/B | IAM-01/02; Q04/Q08 |
| US-INT-01 | Là người tiếp nhận được cấp quyền, tôi muốn nhập tay mã người bệnh/lượt và y lệnh tham chiếu để nhận lượt khi chưa có HIS API | S-INT; DEC-003 chốt kênh, trường Proposed | BR-01/12/13; AC-INT-01A/B | CAT/RES đủ cho bước lập lịch sau; IAM-01/02; Q03 |
| US-INT-02 | Là người tiếp nhận được cấp quyền, tôi muốn preview Excel, xem lỗi và xác nhận các nhóm lượt hợp lệ để nhập hàng loạt có kiểm soát | S-INT; DEC-003, discovery mục 14 Proposed | BR-13/14; AC-INT-02A/B/C | INT-01 dùng chung validation; Q03 |
| US-INT-03 | Là người tiếp nhận, tôi muốn phân biệt đã tồn tại và xung đột mã để không nhân đôi hoặc ghi đè dữ liệu | S-INT; Proposed detail | BR-12/15; AC-INT-03A/B/C | INT-01/02; Q03 |
| US-INT-04 | Là người được giao đối chiếu nguồn, tôi muốn ghi nhận đổi/hủy y lệnh tham chiếu và lượt bị ảnh hưởng để lịch cũ không tiếp tục được coi hợp lệ | S-INT/S-EXE; Proposed detail | BR-01/16/25; AC-INT-04A/B | IAM-02, SCH-04, EXE-04; Q03/Q05 |
| US-SCH-01 | Là Team Lead, tôi muốn chọn nhân viên/giường/máy và thời gian trên lịch nháp, xem lịch theo nguồn lực để chủ động điều phối | S-SCH; DEC-001 lịch sử, manual fallback theo DEC-012 | BR-17/18; AC-SCH-01A/B | CAT/RES/INT; Q01/Q05/Q08 |
| US-SCH-02 | Là Team Lead, tôi muốn kiểm tra phương án và thấy từng lý do chặn để sửa trước khi duyệt | S-SCH; DISC-R04/R10; chi tiết Proposed | BR-03/06–11/17/18; AC-SCH-02A/B/C/D/E | CAT/RES, SCH-01; Q04/Q08 |
| US-SCH-03 | Là Team Lead có quyền, tôi muốn duyệt đúng revision và giữ chỗ toàn bộ hoặc không giữ chỗ để hai lần duyệt không chiếm trùng | S-SCH; DOCX mục 24, UAT TC12 | BR-20/21/22; AC-SCH-03A/B/C | SCH-02, IAM-02; Q05/Q08 |
| US-SCH-04 | Là Team Lead, tôi muốn sửa/hủy phần chưa bắt đầu có kiểm tra để xử lý trễ, vắng hoặc máy lỗi mà bảo toàn công việc đang chạy | S-SCH/S-EXE; manual exception cùng DSP-07 tính lại phần chưa chạy | BR-20/22/25; AC-SCH-04A/B/C | SCH-03, EXE-01/04; Q05/Q08 |
| US-CON-01 | Là Team Lead, tôi muốn biết primary của phiên COMPLETED gần nhất cùng người bệnh để tham chiếu lịch sử đúng | S-CON; DEC-002 | BR-23; AC-CON-01A/B/C/D | PatientRef đáng tin cậy, lịch sử qua contract; Q03/Q08 |
| US-CON-02 | Là Team Lead, tôi muốn xem người cũ như gợi ý và tự quyết định đổi người hay chờ để giữ quyền điều phối | S-CON; DEC-008 | BR-23/24; AC-CON-02A/B | CON-01, SCH-02; Q05 |
| US-EXE-01 | Là nhân viên được phân công, tôi muốn xác nhận bắt đầu và hoàn tất công đoạn bằng mốc actual để phản ánh công việc thật | S-EXE/S-IAM; Proposed detail | BR-16/19/25/26; AC-EXE-01A/B/C | SCH-03, IAM-02; Q05 |
| US-EXE-02 | Là người được giao thực hiện kết thúc/vệ sinh, tôi muốn xác nhận từng điều kiện để tài nguyên chỉ được dùng lại khi sẵn sàng | S-EXE; DEC-005/006 | BR-07/08/26; AC-EXE-02A/B | EXE-01, CAT-03; Q04/Q05 |
| US-EXE-03 | Là người được giao giám sát, tôi muốn thấy nghĩa vụ đang có và xác nhận bàn giao để không mất người chịu trách nhiệm | S-EXE; DEC-004, bàn giao Proposed | BR-06/19/26; AC-EXE-03A/B/C | EXE-01, CAT-03, RES-01; Q04/Q05 |
| US-EXE-04 | Là nhân viên/Lead có quyền tương ứng, tôi muốn ghi nhận gián đoạn/overrun/tài nguyên lỗi để chặn phân công mới bị ảnh hưởng và xử lý thủ công | S-EXE; DOCX mục 24, UAT TC13/15 | BR-10/16/25/26; AC-EXE-04A/B | EXE-01, RES-02, SCH-04; Q05 |
| US-RPT-01 | Là Owner được cấp quyền, tôi muốn xem lượt hoàn tất và thời gian chờ trong kỳ để theo dõi vận hành từ actual | S-RPT; định nghĩa Proposed | BR-27; AC-RPT-01A/B | EXE-01, INT-01; Q06 |
| US-RPT-02 | Là Owner, tôi muốn xem mức sử dụng nhân viên/giường/máy với mẫu số rõ để không nhầm máy chạy với thao tác trực tiếp | S-RPT; định nghĩa Proposed | BR-27; AC-RPT-02A/B | EXE actual, ca và downtime; Q06 |
| US-RPT-03 | Là Owner, tôi muốn xem continuity có mẫu số đủ điều kiện và phạm vi dữ liệu phù hợp để hiểu đúng tỷ lệ | S-RPT/S-CON; định nghĩa Proposed | BR-23/27; AC-RPT-03A/B | CON-01/02, SCH snapshot, EXE; Q06 |
| US-IAM-01 | Là người dùng được cấp tài khoản, tôi muốn đăng nhập/đăng xuất và được giao quyền đúng phạm vi để truy cập chức năng được phép | S-IAM; cơ chế identity Proposed | BR-19; AC-IAM-01A/B | Foundation; Q02/Q07/Q08 |
| US-IAM-02 | Là người dùng, tôi muốn từng thao tác và đối tượng được kiểm tra quyền hiện hành, vẫn cho phép kiêm Medical Lead/Team Lead khi được giao | S-IAM; DEC-007 | BR-04/19; AC-IAM-02A/B/C/D/E | IAM-01; Q02 |
| US-IAM-03 | Là người được cấp quyền xem nhật ký, tôi muốn truy actor/thao tác/version/kết quả để kiểm tra thay đổi mà không lộ dữ liệu thừa | S-IAM; Proposed detail | BR-28; AC-IAM-03A/B | Các lệnh ghi; Q02/Q06/Q08 |
| US-INT-05 | Là người có quyền tiếp nhận, tôi muốn tìm/chọn hoặc tạo tham chiếu nội bộ trước phân công để định danh đúng người mà không tạo thêm master patient HIS | S-INT/S-REV mục 5B; Proposed Must-MVP | BR-12/13/29; AC-INT-05A/B/C | IAM-02, INT-01/03; Q02/Q03; luồng tại operational-workflows |
| US-SCH-05 | Là Team Lead, tôi muốn bàn trực ban hiển thị việc/duty/tài nguyên và độ mới dữ liệu để quyết định dựa trên trạng thái đủ rõ | S-SCH/S-REV mục 5A; Proposed Must-MVP | BR-06/16/19/30; AC-SCH-05A/B/C/D | RES/EXE/contracts hiện hành; Q05/Q07/Q08; NFR-13 |
| US-EXE-05 | Là người được giao việc hoặc Lead có quyền, tôi muốn nhận/acknowledge nhắc đến hạn, quá giờ và vệ sinh để biết việc cần xử lý | S-EXE/S-REV mục 4/5A; Proposed Must-MVP | BR-19/26/31; AC-EXE-05A/B/C/D | CAT-03, EXE-01–04, SCH-05; Q04/Q05/Q07/Q08; NFR-14 |
| US-RPT-04 | Là Owner có quyền, tôi muốn xem catalog và bản đối soát theo cutoff/version để giải thích số liệu và các dòng thiếu | S-RPT/S-REV mục 5C; Candidate, chưa Must-MVP | BR-27/28/32; AC-RPT-04A/B | RPT-01–03; Q02/Q06/Q08; report-catalog |
| US-RPT-05 | Là người có quyền xuất, tôi muốn tạo/tải gói báo cáo đúng scope/field và có manifest/audit để đối soát nội bộ | S-REV mục 5C; Candidate theo câu trả lời người dùng | BR-19/28/32; AC-RPT-05A/B/C | RPT-04, IAM-02/03; cần quyết định scope riêng, Q06/Q07; NFR-15 |

`DEC-xxx` viết ngắn trong bảng nghĩa `DEC-PRODUCT-xxx`, không phải ID DEC-01 của workbook cũ. Qxx viết ngắn nghĩa `REQ-Qxx` tại [review register](README.md#4-danh-sách-điểm-cần-chốt).


### Bổ sung v0.3 — behavior tại OpenSpec DSP/SIM

| Story | User Story và kết quả | Nguồn / mức xác nhận | AC / dependency |
| --- | --- | --- | --- |
| US-DSP-01 | Là người điều phối, tôi muốn hệ thống tự chọn/giao việc tiếp tại giường đang có người hoặc nhận người mới để giảm Lead quan sát từng lần | S-HANDOFF; DEC-012/015/018, policy detail Proposed | DSP-03/05/06/07/09; IAM/RES/INT/EXE, D-AUTO/MON/OBJ/BOUND |
| US-DSP-02 | Là chủ dự án, tôi muốn so lịch/staffing cùng dữ liệu và policy với validator/metrics rõ; mô phỏng đầu ưu tiên số lượt hoàn tất trong ca trước, thời gian chờ sau | S-HANDOFF; DEC-020 chọn hướng ưu tiên, method/metrics còn Proposed | SIM-01–05, SIM-05-S1; DSP validator, D-OBJ/END |
| US-RES-03 | Là người quản lý nguồn lực, tôi muốn cấu hình số lượng và hiệu lực từ mốc 9 giường, drain không xóa running để mở rộng không sửa mã | S-HANDOFF; DEC-013/018 | DSP-01/07; RES-01/02, D-BOUND |
| US-INT-06 | Là người tiếp nhận, tôi muốn ghi có mặt và điều kiện khám đầu liệu trình một lần để chỉ giao người sẵn sàng | S-HANDOFF; DEC-016, data contract Proposed | DSP-02; INT-01/05, D-DATA |
| US-SCH-06 | Là người quản lý, tôi muốn ghi ca tham chiếu và thời gian/khả dụng thực tế; có dữ kiện nghỉ/ngừng nhận thì ghi thêm, không có thì tiếp tục quản lý bình thường | S-HANDOFF; DEC-014/017/021, detail Proposed | DSP-08; SIM-03; D-END không còn chặn quyết định cutoff |

DSP/SIM có tổng 28 scenario mới sau DEC-021 trong [change](../../openspec/changes/introduce-configurable-automatic-dispatch/proposal.md); giữ 83 AC cũ, không dựng 5 Feature rỗng hoặc coi các checkbox đã thực hiện. Đệm 1/2 phút dùng DSP-04 theo policy đang đề xuất DEC-019, chưa khóa vận hành.

## 4. Lát cắt và điều kiện Ready

| Lát cắt đề xuất | Stories | Điều kiện trước code / cách kiểm chứng dự kiến |
| --- | --- | --- |
| F0 Foundation riêng | FND-01–08 ở change đã có | Scope/review, Git preflight, toolchain; API/SPA/provider checks; không chứa use case sản phẩm |
| F1 Quyền, cấu hình và nguồn lực tối thiểu | IAM-01/02/03, CAT-01/02/03, RES-01/02 | Q01/Q02/Q04 bộ giả/Q08; review ownership; unit use cases, PostgreSQL version/constraints, UI/quyền |
| F2 Tiếp nhận hai kênh | INT-01/02/03 và phần đối chiếu INT-04 | Q03, ma trận quyền; mẫu Excel giả; unit validation, integration chống trùng/ghi nhóm, UI preview |
| F3 Dispatch/validator/commit và continuity | SCH-01–06, DSP-01/02, RES-03, INT-06, CON-01/02 | Config đủ trường, source/version/revision, Q05/Q08; unit invariant, PostgreSQL concurrency/idempotency, UI board/freshness/lỗi; board actual hoàn thiện cùng F4 |
| F4 Actual và giải phóng | EXE-01/02/03/04/05, hoàn thiện INT-04/SCH-04/05 | Q04/Q05, state/permission rõ; unit transitions, integration ghi lặp/overrun/handover, behavior tests nhắc việc |
| F5 Báo cáo/nghiệm thu nội bộ | RPT-01/02/03, regression toàn luồng | Q06/Q07; đối chiếu bộ actual độc lập, quyền, performance/recovery thích hợp, checklist AC đúng revision |
| C1 Báo cáo đối soát/xuất Candidate | RPT-04/05 | Chưa trong Must-MVP; cần quyết định scope/format/quyền/cutoff, estimate riêng trước implementation |

Đây là dependency, không là yêu cầu làm tất cả F1 xong rồi mới nhận phản hồi. F2 còn gồm INT-05 theo [luồng hồ sơ](operational-workflows.md). Có thể tách change nhỏ hơn khi review ownership; các phần INT-04/SCH-04 cần hợp đồng ngay lúc thiết kế, không giả đã hoàn thành khi mới có form nhập liệu. Mỗi use case implementation phải có task unit test; persistence đặc thù/concurrency phải thử PostgreSQL thật. [Tasks DSP/SIM](../../openspec/changes/introduce-configurable-automatic-dispatch/tasks.md) đã chia phiên dự kiến dưới khoảng 2 giờ, đều chưa thực hiện/đạt DoR; phần chưa rõ giữ discovery. F1/F2 phải bao gồm RES-03/INT-06 contracts trước consumers.

### Thứ tự và ước lượng sơ bộ để review

**Lịch sử v0.2, chưa bao gồm scope tự điều phối v0.3; không dùng để cam kết triển khai mới.** Đây là ROM do Codex đề xuất từ scope tài liệu, độ tin cậy thấp; tính bằng giờ công tập trung gồm coding/tests/review của người solo có công cụ hỗ trợ, chưa có velocity đo được. Không quy đổi “một tháng” thành 160 giờ, không đặt ngày hoặc cam kết giao. Không gồm thời gian chờ khảo sát/SOP/feedback, hosting/pilot hoặc dữ liệu thật. Kiểm tra lại sau F0 và lát cắt đầu có actual; story trên 2 giờ sẽ được chia task ở bước planning implementation.

| Thứ tự | Nhóm / kết quả checkpoint | Khoảng giờ công đề xuất | Rủi ro tăng ước lượng |
| --- | --- | --- | --- |
| 0 | F0: API/SPA/provider và checks nền | 10–18 | SDK/DB chưa sẵn sàng; dependency/provider mismatch |
| 1 | F1: quyền tối thiểu, version/config, ca/giường/máy bằng dữ liệu giả | 44–72 | Identity, công đoạn/approval và ownership còn mở |
| 2 | F2: chọn/tạo tham chiếu, intake tay/Excel, preview/trùng | 24–40 | Định danh/mapping và atomic nhóm; không có định dạng HIS chuẩn |
| 3 | F3: draft/check/approve/concurrency, continuity và board cơ bản | 40–64 | Transaction protocol, actual occupancy và read model stale |
| 4 | F4: actual/closeout/giải phóng, gián đoạn, nhắc việc và board actual | 32–52 | SOP/transition/recipient; không biến reminder thành auto-complete |
| 5 | F5: báo cáo cơ bản + kiểm tra tích hợp | 20–36 | Coverage actual, công thức/quyền/NFR |
| 6 | Hoàn thiện nghiệm thu nội bộ/recovery và sửa lỗi tích hợp chưa tính ở từng nhóm | 16–28 | Phát sinh sau luồng xuyên suốt; không cộng lặp tests đã nằm ở F0–F5 |
| Riêng | C1 Candidate: RC-04/05 và CSV theo policy được chốt | 12–24 | Chưa gồm PDF; file retention/download/cutoff/engine đích |

Tổng F0–F5 và phần hoàn thiện: **186–310 giờ công đề xuất**, không cộng C1. Đây là cảnh báo bất định cho khung tháng đã chọn, chưa là kết luận phải cắt scope. Điểm quyết định sau F0: so effort actual, giờ thực có và backlog chưa rõ; nếu không phù hợp, trình phương án đổi độ sâu/từng lát cắt kèm impact để chủ dự án chọn. Không âm thầm bỏ Excel, quyền hoặc invariant để đạt mốc.

## 5. Truy vết và trạng thái sau tài liệu

Chuỗi **Traceability** hiện có: source S-* / DISC-Rxx -> US-* -> BR-* -> AC-* / NFR-* -> lát cắt F*. Chặng DSP/SIM đã có change/spec/design/ADR Proposed/tasks; code revision, test execution và release: **Pending**, không có bằng chứng implementation để điền. Foundation dùng ID FND riêng và không được tính là đã thực hiện các stories này.

| Discovery | Stories chính |
| --- | --- |
| DISC-R01 | INT-01–04 |
| DISC-R02/R09 | CAT-01–03, SCH-03, IAM-03 |
| DISC-R03 | RES-01/02, SCH-02 |
| DISC-R04 | SCH-01–04 |
| DISC-R05 | CON-01/02, RPT-03 |
| DISC-R06 | EXE-01–04 |
| DISC-R07 | RPT-01–03 |
| DISC-R08 | IAM-01–03, CAT-02 |
| DISC-R10 | CAT-03, SCH-02, EXE-02/03 |
| DISC-R11 | NFR-01–12, IAM-01–03 |
| DISC-R12 | Ngoài MVP: EP09/optimizer; không tạo task engine trong F0–F5 |
