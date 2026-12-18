# Hồ sơ quyết định và bằng chứng

ID `SDP-RECORDS`, phiên bản 1.0 pilot local. Owner: chủ dự án. Các hồ sơ bên dưới phân biệt quyết định thật, kết quả kiểm tra và việc dự kiến. Mẫu chưa thực hiện ở [templates](templates.md), quy tắc ở [handbook](handbook.md).

## Chỉ mục

Bản sửa đang chờ review: [REVIEW-FIX-20261202](#review-fix-20261202), cùng DEC-PRODUCT-036..040 và CHECK-DOC-20261202 ở cuối hồ sơ. Các số lượng/trạng thái trong record ngày trước giữ nguyên như snapshot lịch sử.

| ID | Loại | Trạng thái và nguồn |
| --- | --- | --- |
| DEC-SDP-SOLO-001 | Chốt phương án quy trình và roadmap | Quyết định của người dùng, [hồ sơ gốc](../../openspec/changes/archive/2026-11-28-establish-solo-development-process/proposal.md) |
| DEC-SDP-SOLO-002 | Tiếp tục công việc và commit baseline local | Chỉ dẫn người dùng được ghi ở phần dưới |
| BASE-P0-001 | Baseline trước thay đổi | [71 file và SHA-256](evidence/p0-baseline.json), Git commit af7c1f6 |
| CHECK-P0-001 | Kiểm chứng tooling P0 | Passed cho scope tooling local; 7 checks, 6 pilot cases, 16 skills hợp lệ; không là G1–G7 sản phẩm |
| REVIEW-P0-001 | Self-review P0 | Hoàn thành lượt tự rà soát, findings đã xử lý; không phải review độc lập |
| DEC-PRODUCT-001 | Phạm vi MVP | Manual scheduling có kiểm tra; optimizer Phase 2, theo câu trả lời người dùng; xem discovery |
| DEC-PRODUCT-002 | Định nghĩa nhân viên cũ D01 | Primary của lượt điều trị COMPLETED gần nhất, theo câu trả lời người dùng |
| DEC-PRODUCT-003 | Kênh tiếp nhận MVP D07 | Nhập tay hoặc import Excel; chưa phụ thuộc API HIS; nguồn/mapping mã còn mở |
| DEC-PRODUCT-004 | Cách làm việc khi máy chạy D02 | Có thể nhận ca tiếp/làm việc khác và quay lại theo dõi; giới hạn đồng thời đưa vào cấu hình, trị số/nhịp kiểm tra còn mở |
| DEC-PRODUCT-005 | Cấu hình công đoạn D03 | Chưa có SOP; chuẩn bị/kết thúc/vệ sinh cấu hình linh hoạt, giá trị thực tế chờ cơ sở xác nhận |
| DEC-PRODUCT-006 | Cấu hình thời gian đệm D05 | Cho vào cấu hình ứng dụng để phòng khám thiết lập linh hoạt; thời lượng/phạm vi thực tế chưa cung cấp |
| DEC-PRODUCT-007 | Tách quyền và kiêm nhiệm D06/D08 | Tách xác nhận cấu hình chuyên môn khỏi lập/duyệt lịch; một người có thể được giao cả hai vai trò |
| DEC-PRODUCT-008 | Ưu tiên người cũ so với chờ D09 | MVP chỉ gợi ý; Lead quyết định có chờ hay chọn người khác, không tự giữ lượt |
| DEC-PRODUCT-009 | Khung triển khai solo D12 | Chủ dự án dự kiến tập trung triển khai liên tục một tháng; chưa có số giờ/tuần/ngày bắt đầu/budget |
| DEC-PRODUCT-010 | Kết quả mục tiêu tháng đầu | Bản MVP chạy được và nghiệm thu nội bộ, theo câu trả lời người dùng |
| CHECK-DISC-001 | Rà soát discovery v0.4 sau D01/D02/D07 | Đạt kiểm tra cấu trúc tài liệu, liên kết và hash nguồn; ví dụ nghiệm thu chưa là tests ứng dụng |
| CHECK-DISC-002 | Rà soát discovery v0.5 sau D03/D05 | Đạt kiểm tra cấu trúc tài liệu/liên kết/hash nguồn; 8 ví dụ mới về công đoạn và đệm vẫn Draft |
| PLAN-FND-001 | Planning foundation local | Đủ 5 artifacts; 8 requirements/15 scenarios, 0/21 tasks implementation hoàn thành; chưa là phê duyệt/apply |
| CHECK-PLAN-001 | Rà soát discovery v0.7 và foundation planning | Strict/schema/doctor đạt; 15 Markdown có cấu trúc/liên kết hợp lệ; môi trường còn thiếu prerequisite, chưa chạy build/tests ứng dụng |
| GIT-FND-PLAN-001 | Checkpoint local đề xuất trước foundation apply | Chỉ chuẩn bị danh sách/hash để review; chưa có quyền commit mới, không gồm HTML demo local |
| REVIEW-FND-001 | Chủ dự án giữ planning để review thêm | Chờ review theo phản hồi người dùng; chưa chốt foundation, chưa cho phép commit/apply |
| REVIEW-REQ-001 | Điều chỉnh bước tiếp theo về chuẩn bị yêu cầu | Theo chỉ dẫn mới của người dùng sau khi dừng preflight; xem phần cuối, không dùng trạng thái chờ cũ thay hiện trạng |
| PLAN-REQ-001 | Bộ yêu cầu MVP v0.1 để review | Product Backlog, stories/AC, rules/model và NFR; chưa là baseline G2/G3 hoặc code |
| CHECK-REQ-001 | Kiểm tra authoring yêu cầu v0.1 | Mapping/cấu trúc/liên kết/hash nguồn và OpenSpec đạt trong scope tài liệu; AC và NFR vẫn Not Run |
| DEC-PRODUCT-011 | Phạm vi báo cáo đối soát/xuất mới | Chủ dự án chọn chỉ đề xuất để review, chưa thêm vào Must-MVP |
| REVIEW-REQ-002 | Xử lý review BA/PM từ bản dán | Đã bổ sung tài liệu v0.2; góp ý nguồn/SOP/transaction/quyền thật vẫn mở, không tự duyệt G2 |
| CHECK-REQ-002 | Kiểm tra authoring sau review v0.2 | 30 stories/83 AC/32 rules/15 NFR, links và scope Candidate đạt kiểm tra tài liệu; chưa product tests |

## DEC-SDP-SOLO-002 — Chỉ dẫn tiếp tục và checkpoint Git

| Thuộc tính | Nội dung |
| --- | --- |
| Người quyết định | Chủ dự án — người dùng trong cuộc trao đổi |
| Nguồn 1 | “Sau khi triển khai xong thì cứ đến bước kế tiếp nhé” |
| Phạm vi nguồn 1 | Tiếp tục công việc và bước kế tiếp đã có đủ dữ kiện/phạm vi; không tự vượt thẩm quyền khách hàng hoặc mở quyền push/deploy |
| Nguồn 2 | Câu trả lời cho đề nghị commit baseline: “Cho phép commit local rồi tiếp tục (đề xuất)” |
| Phạm vi nguồn 2 | Một commit baseline local trên main với 71 file đã kiểm kê; tiếp tục P0 |
| Kết quả Git quan sát | Commit `af7c1f6927486fbeaa68e809357906740247d8bc`, message `docs: establish solo development process baseline`; working tree sạch ngay sau commit |
| Ngày ghi hồ sơ | 12/11/2026, Asia/Saigon; không suy đoán timestamp gửi tin nhắn |
| Giới hạn | Không có push, publish, deploy hay chấp thuận G1–G7 của sản phẩm; không suy ra quyền tạo mọi commit tương lai |

Chi tiết P0 được thực hiện theo thiết kế đã chuẩn bị trong scope người dùng giao. ADR phản ánh quyết định tooling được áp dụng; không tạo một biên bản review độc lập hoặc một lời phê duyệt khách hàng mới.

## BASE-P0-001 — Hiện trạng trước triển khai

71 file, khoảng 1,58 MB theo byte làm việc: 35 file `.agents`, 3 file Docs ClinicFlow v2, 1 glossary, 31 OpenSpec và AGENTS. Không có file credential theo tên phổ biến hoặc recognizable credential patterns trong kiểm tra sơ bộ; đây không phải chứng nhận không có secrets.

Snapshot hash và baseline commit cho phép đối chiếu đúng file khi review/khôi phục. Không tự chạy restore/reset hoặc xóa tài liệu người dùng. Tên nguồn khảo sát/EPICS cũ đã được thay bằng bộ ClinicFlow v2 hiện có; discovery sẽ đối chiếu cả DOCX, PDF và workbook.

## CHECK-P0-001 — Kiểm chứng triển khai

Ngày thực hiện: 12/11/2026, Asia/Saigon. Lệnh `node scripts/check-process.mjs --pilot --report Docs/process/evidence/p0-checks.json` trả exit code 0: 7 checks và 6 pilot cases Passed, không có issues. [Output có thời điểm, CLI command/exit code và từng case](evidence/p0-checks.json).

Các checks gồm contract schema, links/companion/traceability, nội dung ADR index, skill metadata/guard, schema validation, strict change validation và doctor. Pilot chạy CLI thật trong fixture riêng, không dùng dữ liệu ứng dụng:

1. Chỉ có README/glossary trong ADR: thiếu index nên ADR chưa done, tasks blocked.
2. Không có quyết định đáng kể: index Not Applicable có lý do mở dependency mà không tạo ADR giả.
3. Có ADR thật của fixture: index liên kết đúng, status Proposed giữ nguyên, không suy ra phê duyệt.
4. Index ghi Not Applicable nhưng còn ADR thật: content checker phát hiện mâu thuẫn.
5. Index thiếu lý do: CLI thấy file nhưng content checker phát hiện thiếu; tách hai lớp kết luận.
6. Chỉ có spec glossary: main spec thiếu nên specs không done, tasks blocked.

Fixture là dữ liệu tổng hợp có nhãn riêng, không phải ADR/gate của dự án. Đã cleanup đúng root tạm sau khi xác minh đường dẫn tuyệt đối; `.git` và tài liệu người dùng không bị xóa.

Validator `skill-creator/scripts/quick_validate.py` đã chạy cho cả 16 skills, exit code 0 cho từng skill; [kết quả](evidence/skill-validation.json). Lần đầu validator Not Run vì thiếu PyYAML; đã tải PyYAML 6.0.3 vào `tmp/p0-python` được ignore, rồi chạy lại thật. Không cài dependency ứng dụng. Metadata compatibility được giữ dưới `metadata.compatibility` để phù hợp các trường validator chấp nhận, không xóa thông tin giới hạn runtime.

### Review mẫu hồ sơ theo tình huống

Đây là tabletop review nội dung/mẫu, không phải kết quả thực thi một approval engine hoặc tests ứng dụng:

| Tình huống | Quan sát và kết luận trong phạm vi tài liệu |
| --- | --- |
| Thiếu người quyết định/nguồn hoặc lệch revision | T06 yêu cầu đúng người, scope, version/hash và nguồn; handbook không cho file/check tự thành Approved |
| Ngoại lệ hết hạn hoặc khác release | T07 và handbook giữ actual result, yêu cầu xem lại phần quyết định liên quan; không dùng lại ngầm |
| Check chưa chạy | T08 ghi Not Run, lý do và tác động; output không có thì không ghi Passed |
| Chưa có UAT khách hàng | T10 phân biệt internal acceptance và đúng người khách hàng xác nhận; không ký thay |
| Artifact đổi sau G6 | T11 liên kết artifact/test/G6 và yêu cầu impact/recheck; không dùng quyết định của A cho B |
| Migration tác động dữ liệu | T11 xét backup/restore/forward recovery, trigger/owner/xác minh; không chỉ hạ version code |
| Chưa có mẫu KPI | T13 và đủ tám KPI ở handbook quy định N/A/số mẫu/định nghĩa; không sinh dữ liệu Production |
| Yêu cầu mâu thuẫn hoặc chưa chốt | T02/T04 giữ Unknown, source và change impact trước baseline mới |

Không có source app, PostgreSQL runtime, UAT khách hàng hay deployment Production để tuyên bố đã kiểm thử. Các scenarios nghiệp vụ sản phẩm phải được kiểm chứng trong change sản phẩm sau này.

## REVIEW-P0-001 — Self-review

Ngày 12/11/2026, Codex thực hiện lượt rà soát diff và đối chiếu 21 requirements với handbook/templates/records, schema, skills và pilot. Đây là self-review hỗ trợ mô hình solo, không phải reviewer độc lập hoặc quyết định G3/G5 sản phẩm.

| Finding | Xử lý / bằng chứng |
| --- | --- |
| Glob ADR có thể bắt nhầm tài liệu phụ | Output chính xác `adr-index.md`; pilot thiếu index vẫn blocked |
| Glob specs cũng có thể bắt nhầm companion | Thu hẹp `specs/**/spec.md`; pilot chỉ có glossary vẫn blocked; context apply chỉ chứa main specs |
| Not Applicable có thể che ADR thật | Checker đối chiếu các file quyết định thật; pilot tiêu cực mới phát hiện mâu thuẫn |
| Tool/path cũ và hỏi lại change đã rõ | Sửa cách gọi tool và resolution cho core skills; optional delegation ngoài mặc định solo |
| Commands sao chép có thể lệch skills | Chuyển chín command files thành reference tới skill được duy trì; nội dung cũ còn trong baseline commit |
| Validator thiếu dependency và không nhận top-level compatibility | Bổ sung PyYAML tạm, giữ compatibility dưới metadata; chạy lại đủ 16 skills đạt |
| Nguồn khảo sát/EPICS cũ không còn | Cập nhật config và handbook sang bộ ClinicFlow v2; chưa giả định ba nguồn đồng nhất |
| Chưa có quyền commit/push tiếp theo | Chỉ commit baseline được phép đã thực hiện; phần triển khai để ở working tree, chưa push hoặc archive |

`git diff --check` đạt; Git chỉ có baseline commit đã được phép. Không sử dụng reset hard, regenerate skills hàng loạt, chỉnh package OpenSpec toàn máy hoặc tạo microservices.

## Kết quả P0 và bước kế tiếp

26/26 tasks P0 của change đã có artifact/bằng chứng tương ứng. P0.01–P0.07 trong roadmap hoàn thành; 53 nhiệm vụ P1–P8 vẫn chưa được ghi Done ở thời điểm kết thúc P0. Sổ tay và công cụ đã dùng được cho pilot local.

Phần triển khai chưa có commit mới hoặc archive; commit baseline ban đầu không cấp quyền cho các commit về sau. Điều này không ngăn discovery/soạn planning độc lập đã được người dùng cho tiếp tục. Bước kế tiếp là kiểm kê và đối chiếu ba nguồn ClinicFlow v2, lập yêu cầu/context/MVP ở trạng thái Draft và chỉ hỏi các quyết định thiết yếu chưa có căn cứ.

## Discovery đã bắt đầu sau P0

Đã đọc-only ba nguồn ClinicFlow v2, ghi inventory/hash, đối chiếu văn bản DOCX/PDF và các phần EPICS cũ/v2; nguồn gốc không sửa. [Một file đọc chính](../_archive/discovery/overview.md) giữ registry yêu cầu, context ứng viên, D01–D12, charter/risk Draft và quyết định scope.

DEC-PRODUCT-001 ghi đúng câu trả lời người dùng: “MVP: Lead xếp lịch có kiểm tra; engine tối ưu ở Phase 2 (đề xuất)”. Quyết định này giải quyết mâu thuẫn scope giữa tổng quan cũ và backlog mới; không được dùng thay clinical approval, G1–G3, UAT hoặc các quyết định nghiệp vụ khác. Ngày ghi: 12/11/2026, Asia/Saigon; chưa biết timestamp chính xác gửi thông điệp.

## DEC-PRODUCT-002 — D01 nhân viên cũ

- Người quyết định: chủ dự án — người dùng trong cuộc trao đổi.
- Nguồn: câu trả lời “Người phụ trách chính của lượt điều trị COMPLETED gần nhất (đề xuất)” cho câu hỏi D01.
- Scope: chốt phương án A cho MVP; lịch sử cùng người bệnh lấy primary của phiên hoàn tất gần nhất, không lấy người khám, người chạm máy cuối hoặc người làm từng thủ thuật thay thế.
- Ngày ghi: 12/11/2026, Asia/Saigon; không suy đoán timestamp gửi thông điệp.
- Tác động: cập nhật glossary, discovery, DISC-R05, rủi ro RISK-02 và AC continuity; giữ nguyên DOCX/PDF/XLSX nguồn. Chi tiết query/contract và AC mới vẫn được ghi Draft khi chưa có implementation/kiểm chứng.
- Giới hạn: không xác nhận nhân viên cũ đang khả dụng hoặc đủ quyền chuyên môn; không đóng D02–D12, G1–G3, UAT hoặc cấp thêm quyền commit/push/deploy.

## DEC-PRODUCT-003 — D07 nhập tay hoặc Excel trong MVP

- Người quyết định: chủ dự án — người dùng trong cuộc trao đổi.
- Nguồn: câu trả lời “trường hợp ban đầu tôi chưa hề được xem trước nên chúng ta có thể nhập tay hoặc import bằng excel nhé” cho câu hỏi kênh nhận bệnh nhân/lượt/y lệnh.
- Scope: MVP hỗ trợ nhập tay và import Excel; khảo sát API HIS/đồng bộ để sau khi có thông tin phần mềm hiện hữu. Không bắt buộc API để thực hiện intake MVP.
- Ngày ghi: 12/11/2026, Asia/Saigon; không suy đoán timestamp gửi thông điệp.
- Tác động: cập nhật discovery v0.3, EP04/DISC-R01, D07, context map, RISK-03 và glossary. Mục 14 discovery có dữ liệu tối thiểu, preview/validation, xử lý trùng/xung đột và 8 ví dụ nghiệm thu Draft.
- Giới hạn: chưa đóng nguồn/mapping mã của D07, quyền D06 hoặc xác minh trạng thái y lệnh. Chưa có mẫu Excel chốt, API thực tế hoặc importer đã viết/chạy; không tạo hồ sơ bệnh án hay cấp quyền chỉ định cho người nhập.

## DEC-PRODUCT-004 — D02 cho phép công việc khác khi máy chạy

- Người cung cấp mô tả: chủ dự án — người dùng trong cuộc trao đổi.
- Nguồn 1: “Nhân viên có thể nhận được bệnh nhân tiếp theo và liên tục theo dõi máy chạy nhé, có thể qua xem một chút rồi thực hiện tiếp công việc được giao”.
- Nguồn 2, trả lời câu hỏi giới hạn bệnh nhân theo dõi đồng thời: “Giới hạn này sẽ được thêm vào config của ứng dụng cho linh hoạt nhé”.
- Scope đã rõ: nhân viên có thể nhận bệnh nhân tiếp/làm việc khác trong giai đoạn máy chạy, vẫn chịu trách nhiệm theo dõi và quay lại kiểm tra; giới hạn đồng thời là cấu hình ứng dụng, không hard-code một trị số.
- Ngày ghi: 12/11/2026, Asia/Saigon; không suy đoán timestamp gửi thông điệp.
- Tác động: cập nhật discovery v0.4 D02/DISC-R10/RISK-01, glossary và mục 15; phân biệt thao tác trực tiếp, chiếm dụng máy/giường và nghĩa vụ theo dõi; bổ sung cấu hình/revision/recheck và 6 ví dụ nghiệm thu Draft. Mục 16 tiếp tục workflow xuyên module theo các quyết định hiện có.
- Phần còn mở: trị số/phạm vi áp dụng của cấu hình, nhịp/thời gian kiểm tra, bàn giao, phản ứng sự cố và điều kiện ngừng nhận thêm ca. Không cần hỏi lại một con số để hard-code; chưa tự đặt capacity hoặc thời lượng kiểm tra.
- Giới hạn: mô tả nội bộ không thay SOP được người có thẩm quyền phía cơ sở xác nhận, không đóng D02 toàn bộ hoặc D03–D05, không đủ để tuyên bố lịch mẫu đã hợp lệ.

## CHECK-DISC-001 — Rà soát discovery v0.4

Ngày 12/11/2026, Codex kiểm tra bốn file đang cập nhật: discovery overview, companion của overview, business glossary và records. Không phát hiện liên kết local bị thiếu, ký tự thay thế do lỗi encoding, fence chưa đóng hoặc whitespace cuối dòng. Đối chiếu đủ DEC-PRODUCT-003/004 và nguyên văn câu trả lời về giới hạn cấu hình trong discovery/records.

Rà cấu trúc ba khối Gherkin: 8 ví dụ continuity, 8 intake và 6 giới hạn giám sát; mỗi ví dụ có Given/When/Then. Đây là kiểm tra cấu trúc và self-review tài liệu, không là parse bằng runner Gherkin hoặc kết quả thực thi 22 tests ứng dụng. Workflow sáu bước trong mục 16 giữ các điều kiện chưa đủ ở trạng thái mở; P2.02 tiếp tục được phân tích, không tự ghi toàn bộ P2 hoặc G2/G3 đã hoàn thành.

SHA-256 của cả DOCX/PDF/XLSX vẫn khớp [inventory](../_archive/discovery/source-inventory.json). `git diff --check` đã đạt; Git HEAD vẫn là baseline `af7c1f6`, chưa có commit mới. Các file discovery/records chưa được Git theo dõi đã được kiểm tra whitespace trực tiếp, không chỉ dựa vào `git diff`.

Tại lần rà soát v0.4 đã gửi câu hỏi D03 về quy trình chuẩn bị/kết thúc/vệ sinh, chưa có câu trả lời khi ghi CHECK-DISC-001. Câu trả lời sau đó được ghi riêng ở DEC-PRODUCT-005, không dùng để sửa lại kết quả lịch sử của lần rà soát này.

## DEC-PRODUCT-005 — D03 cấu hình công đoạn, chờ xác nhận SOP

- Người quyết định: chủ dự án — người dùng trong cuộc trao đổi.
- Nguồn: câu trả lời “Chưa có; cấu hình linh hoạt, chờ xác nhận (đề xuất)” cho câu hỏi quy trình chuẩn bị/kết thúc/vệ sinh, người thực hiện và thời lượng.
- Scope: các bước này cấu hình được; chưa có SOP thực tế, người/thời lượng/tài nguyên do cơ sở xác nhận trước áp dụng. Không hỏi lại trị số để hard-code hoặc tự dùng duration 0 khi thiếu dữ liệu.
- Ngày ghi: 12/11/2026, Asia/Saigon; không suy đoán timestamp gửi thông điệp.
- Tác động: discovery v0.5 cập nhật D03, EP01, DISC-R02/R06/R10, RISK-01, workflow mục 16, chi tiết cấu hình mục 17 và glossary; DOCX/PDF/XLSX gốc giữ nguyên.
- Giới hạn: xác nhận khả năng cấu hình không là xác nhận SOP chuyên môn, quyền D06/D08, định mức hoặc G2/G3. Chưa có code cấu hình hay thực thi công đoạn để nghiệm thu.

## DEC-PRODUCT-006 — D05 cấu hình thời gian đệm trong ứng dụng

- Người quyết định: chủ dự án — người dùng trong cuộc trao đổi.
- Nguồn: “Cho phép vào config của ứng dụng để có thể linh hoạt triển khai cho phòng khám áp dụng luôn nhé”, trả lời đề xuất cấu hình riêng thời lượng và tài nguyên áp dụng nhân viên/giường/máy.
- Scope: đưa khả năng thiết lập đệm giữa thủ thuật/giữa bệnh nhân vào cấu hình ứng dụng để triển khai linh hoạt cho phòng khám; không hard-code một phạm vi tài nguyên chung hoặc định mức ví dụ.
- Ngày ghi: 12/11/2026, Asia/Saigon; không suy đoán timestamp gửi thông điệp.
- Tác động: discovery v0.5 cập nhật D05, DISC-R06/R10, RISK-01, workflow, mục 17 và glossary. Đề xuất lưu loại chuyển tiếp, thời lượng, tài nguyên, quan hệ với vệ sinh, phiên bản và hiệu lực; 8 ví dụ nghiệm thu chung cho D03/D05 vẫn Draft.
- Giới hạn: người dùng chưa cung cấp trị số/phạm vi áp dụng thực tế hoặc xác nhận 1/2 phút; quyền chỉnh/áp dụng, quan hệ đệm-vệ sinh và xử lý lịch bị ảnh hưởng cần đặc tả. Không suy ra quyền cài đặt, deploy hay mở cấu hình trên hệ thống phòng khám đang vận hành.

## CHECK-DISC-002 — Rà soát discovery v0.5

Ngày 12/11/2026, Codex đối chiếu DEC-PRODUCT-005/006 với câu trả lời thật, DOCX T024/T025/T033/P0234 và Excel DecisionLog_12 dòng 6/8. Bốn file cập nhật (overview, companion, business glossary và records) không có liên kết local thiếu, fence chưa đóng, ký tự thay thế do encoding hoặc whitespace cuối dòng trong kiểm tra trực tiếp.

Rà cấu trúc 30 ví dụ trong bốn khối Gherkin: 8 continuity, 8 intake, 6 giới hạn giám sát và 8 công đoạn/đệm mới; mỗi ví dụ có Given/When/Then. Lượt self-review kiểm tra giá trị chưa biết không tự thành 0, hoàn tất thủ thuật khác giải phóng tài nguyên, đệm áp đúng phạm vi và thay đổi version không ghi đè lịch sử. Đây là review thiết kế/ví dụ Draft, chưa parse bằng runner Gherkin hoặc chạy tests ứng dụng.

Cả ba hash DOCX/PDF/XLSX vẫn khớp [source inventory](../_archive/discovery/source-inventory.json); `git diff --check` đạt, HEAD vẫn là `af7c1f6`. Không có code ứng dụng, commit hoặc triển khai mới trong scope cập nhật này. Tại lần rà soát v0.5 đã gửi câu hỏi tách quyền xác nhận cấu hình và lập/duyệt lịch (D06/D08), chưa có câu trả lời khi ghi CHECK-DISC-002; câu trả lời tiếp theo được ghi riêng tại DEC-PRODUCT-007.

## DEC-PRODUCT-007 — D06/D08 tách quyền, cho phép kiêm nhiệm

- Người quyết định: chủ dự án — người dùng trong cuộc trao đổi.
- Nguồn: “Tách quyền, cho phép kiêm nhiệm (đề xuất)”, trả lời câu hỏi tách quyền xác nhận cấu hình chuyên môn của **Medical Lead** khỏi quyền lập/duyệt lịch của **Team Lead**, với khả năng cùng người được giao cả hai vai trò.
- Scope: tách hai nhóm quyền trong MVP; một người có thể kiêm nhiệm, không tự bắt buộc hai người khác nhau. Mỗi thao tác vẫn phải đáp ứng đúng quyền và điều kiện dữ liệu/nghiệp vụ.
- Ngày ghi: 12/11/2026, Asia/Saigon; không suy đoán timestamp gửi thông điệp.
- Tác động: discovery v0.6 cập nhật D06/D08, DISC-R08/R09, RISK-09, glossary và mục 18; ma trận và 7 ví dụ nghiệm thu mới cụ thể hóa kiểm tra quyền/kiêm nhiệm ở trạng thái Draft.
- Giới hạn: chưa đóng quyền intake/dữ liệu, cấp/thu hồi vai trò thực tế, quyền soạn thảo/áp dụng cấu hình hoặc override mềm. Không tự chọn identity provider, cấp quyền chuyên môn cho người cụ thể hoặc ghi G2/G3 đã đạt.

## DEC-PRODUCT-008 — D09 chỉ gợi ý, Lead quyết định chờ

- Người quyết định: chủ dự án — người dùng trong cuộc trao đổi.
- Nguồn: “Chỉ gợi ý; Lead quyết định có chờ hay không (đề xuất)”, trả lời lựa chọn giữa gợi ý để Lead quyết định và tự giữ lượt chờ theo thời gian cấu hình.
- Scope: MVP không tự giữ lượt, trì hoãn hoặc giữ chỗ do ưu tiên người cũ; Lead có thể chọn người khác đủ điều kiện hoặc chủ động chọn chờ. Chọn chờ vẫn cần kiểm tra và duyệt lịch như phương án khác.
- Ngày ghi: 12/11/2026, Asia/Saigon; không suy đoán timestamp gửi thông điệp.
- Tác động: discovery v0.6 cập nhật D09, EP06/DISC-R05/RISK-02, glossary và mục 13; thêm 2 ví dụ nghiệm thu vào 8 ví dụ continuity đã có. Hàm điểm/weights của optimizer vẫn thuộc Phase 2.
- Giới hạn: không chốt quy tắc chuyên môn/khả dụng còn thiếu, không tự đưa timer giữ lượt vào MVP, không thay xác nhận khách hàng hoặc kết quả tests ứng dụng.

## DEC-PRODUCT-009 — D12 tập trung triển khai một tháng

- Người cung cấp kế hoạch: chủ dự án — người dùng trong cuộc trao đổi.
- Nguồn: “Tôi sẽ triển khai liên tục trong 1 tháng, cố gắng tận dụng thời gian làm việc tập trung hết vào dự án này”, trả lời câu hỏi năng lực giờ/tuần và hạn MVP.
- Scope: dùng một tháng tập trung làm khung planning solo; chưa có số giờ cụ thể, ngày bắt đầu/kết thúc hoặc budget, không tự quy đổi thành 160 giờ hoặc cam kết hoàn thành đủ mọi scope.
- Ngày ghi: 12/11/2026, Asia/Saigon; không suy đoán timestamp gửi thông điệp.
- Tác động: discovery v0.7 cập nhật D12/charter/RISK-08 và mục 19; khung tuần tương đối có checkpoint/re-estimate thay vì coi bản 15 tuần trong nguồn là cam kết.
- Giới hạn: chưa là estimate đã được kiểm chứng, G1/G4 hoặc cho phép thêm commit/push/deploy. Phụ thuộc bên phòng khám và môi trường chưa được giả định đã sẵn sàng.

## DEC-PRODUCT-010 — Mục tiêu tháng đầu là MVP nghiệm thu nội bộ

- Người quyết định: chủ dự án — người dùng trong cuộc trao đổi.
- Nguồn: “MVP chạy được, nghiệm thu nội bộ (đề xuất)”, trả lời câu hỏi chọn kết quả sau tháng đầu giữa nghiệm thu nội bộ và dùng thử thực tế tại phòng khám.
- Scope: mục tiêu một bản MVP chạy được, kiểm thử và nghiệm thu nội bộ; giữ các quyết định scope đã chốt. Dữ liệu/SOP còn thiếu được dùng giả lập có nhãn rõ trong môi trường nội bộ, chưa coi là cấu hình chuyên môn thực tế.
- Ngày ghi: 12/11/2026, Asia/Saigon; không suy đoán timestamp gửi thông điệp.
- Tác động: discovery v0.7 mục 1/11/19, D12 và RISK-08; bổ sung mục tiêu, checkpoint và tiêu chí bản nội bộ làm đầu vào chuẩn bị change foundation.
- Giới hạn: lựa chọn mục tiêu không tự là nghiệm thu đã đạt hoặc quyết định gate; chưa có MVP/actual tests để xác nhận hoàn thành. Không bao gồm pilot khách hàng, vận hành dữ liệu thật, UAT khách hàng hoặc triển khai phòng khám.

## PLAN-FND-001 — Change foundation local đã được soạn

Ngày 12/11/2026, Codex tiếp tục scope planning đã giao theo khung một tháng/nghiệm thu nội bộ và tạo [establish-clinicflow-local-foundation](../../openspec/changes/establish-clinicflow-local-foundation/proposal.md). Năm artifacts proposal/specs/design/adr-index/tasks đã có, kèm companion; 8 requirements, 15 scenarios và 21 tasks implementation chưa thực hiện. ADR review kết luận Not Applicable có lý do cụ thể, zero ADR; không tự tạo quyết định Accepted.

Change tập trung host/SPA local, health/OpenAPI, cấu hình an toàn và provider check bằng PostgreSQL thật trong test project. Chưa tạo module/context nghiệp vụ, auth users, importer, bảng bệnh nhân/y lệnh hoặc migration production. HTML demo local mới của người dùng giữ nguyên, không nằm trong checkpoint đề xuất và không tự thành baseline UI/roles.

CLI báo artifacts complete/apply state ready là kết quả dependency của planning, không chứng minh runtime/Git/gate đã sẵn sàng. Hiện chỉ baseline commit `af7c1f6` đã có quyền; cần planning checkpoint mới trên main trước apply theo Git discipline. Chưa commit, tạo branch, push, archive hoặc áp dụng source foundation.

## CHECK-PLAN-001 — Kiểm chứng planning và kiểm kê môi trường

- Scope: discovery v0.7 với DEC-PRODUCT-007–010 và foundation planning; ngày ghi 12/11/2026, Asia/Saigon.
- Kết quả: 15 Markdown (10 của change và 5 discovery/glossary/records) không thiếu liên kết local, companion bắt buộc, đóng fence, encoding hoặc whitespace; đủ 39 ví dụ discovery và 15 scenarios foundation, mapping FND-01–08 tới tasks; 0/21 tasks được đánh dấu Done.
- `openspec validate establish-clinicflow-local-foundation --strict --json` đạt sau sửa warning phần mô tả Draft phía trên section không được sync; schema `intent-driven` valid và doctor healthy. Warning ban đầu và lần kiểm tra lại được ghi trong [evidence](evidence/foundation-planning-checks.json), không gọi lần đầu là Passed.
- Đã đọc lại nguồn primary .NET 11/Npgsql ở design; metadata provider stable và dependency được ghi đúng. Chưa chạy restore/build/provider integration để xác nhận runtime.
- Kiểm kê read-only qua CLI hiện hành: SDK 10.0.102/10.0.301, Node 24.13.0, npm 11.6.2; chưa thấy SDK 11 trong danh sách active dotnet. Docker CLI 29.3.1 có nhưng Linux engine named pipe chưa sẵn sàng; psql/pg_ctl không nằm trên PATH, chưa suy ra mọi PostgreSQL ngoài PATH đều không tồn tại. Không khởi động service/cài SDK hoặc database ở bước planning.
- Ba SHA-256 DOCX/PDF/XLSX vẫn khớp source inventory. Chưa có source app hay actual application tests để ghi Passed; chưa phê duyệt G1–G7, nghiệm thu nội bộ hoặc khách hàng chỉ từ các file/CLI này.

## GIT-FND-PLAN-001 — Checkpoint cần quyết định riêng

Đã chuẩn bị [manifest checkpoint](evidence/foundation-planning-checkpoint.json) cho phần P0 đã triển khai local, discovery/quyết định và planning foundation hiện hành. Manifest liệt kê file/byte/hash cụ thể; nguồn DOCX/PDF/XLSX không thay đổi, HTML demo local mới không thuộc danh sách. Dự kiến một commit local trên main với message `chore: checkpoint process and ClinicFlow foundation planning`; chưa staging hoặc commit.

Căn cứ: [OpenSpec Git Discipline](../../.agents/skills/openspec-git-discipline/SKILL.md) yêu cầu planning được commit trên main trước apply và cấm tự commit khi chưa có chỉ dẫn. Quyền baseline commit ban đầu chỉ áp dụng một lần; cần chủ dự án xem proposal/phạm vi checkpoint này và quyết định trước khi bắt đầu implementation foundation. Checkpoint không bao gồm push/deploy và không biến các task ứng dụng chưa chạy thành Done.

## REVIEW-FND-001 — Chờ chủ dự án review thêm

- Người quyết định: chủ dự án — người dùng trong cuộc trao đổi.
- Nguồn: “Giữ planning để tôi review thêm”, trả lời đề nghị chốt phạm vi foundation và cho phép commit local checkpoint 57 file rồi triển khai.
- Ngày ghi: 12/11/2026, Asia/Saigon; không suy đoán timestamp gửi thông điệp.
- Trạng thái hiện hành: Awaiting User Review; chưa ghi Approved hoặc Rejected cho planning foundation, chưa có quyền commit mới hoặc apply.
- Hành động: giữ nguyên proposal/specs/design/adr-index/tasks hiện có để người dùng đọc; chỉ ghi phản hồi trong hồ sơ này. Dừng tự tiếp tục triển khai foundation và chờ góp ý/chỉ dẫn mới, không lặp lại câu hỏi commit trong lúc người dùng review.
- Checkpoint: manifest GIT-FND-PLAN-001 giữ nguyên snapshot trước phản hồi; việc bổ sung record này làm thay đổi hash của records.md so với snapshot. Khi có yêu cầu tiếp tục/commit sau review, phải đối chiếu và cập nhật lại danh sách/hash hiện hành trước thao tác, không dùng snapshot cũ như quyền đã được cấp.
- Giới hạn: không staging, commit, tạo source ứng dụng, cài SDK/database hoặc push/deploy trong bước ghi nhận này. Các quyết định sản phẩm đã ghi trước đó vẫn được giữ, chưa có MVP hoặc nghiệm thu thực tế mới.

## Việc chưa có hồ sơ thật

G1–G7 sản phẩm, baseline MVP đã được khách hàng xác nhận, UAT khách hàng, deployment/rollback Production, incident và KPI vận hành chưa được ghi là đã hoàn thành. Không tạo record mẫu với trạng thái Approved/Passed để lấp các mục này.

## REVIEW-REQ-001 — Chuẩn bị yêu cầu trước khi tiếp tục code

- Người chỉ dẫn: chủ dự án — người dùng trong cuộc trao đổi; ngày ghi 12/11/2026, Asia/Bangkok (UTC+07:00), không suy đoán timestamp gửi.
- Nguồn theo thứ tự: “Oke hãy triển khai nhé” kèm skill apply; sau đó “Khoan đã soạn bước 1 chuẩn bị tài liệu chưa?” và danh sách bốn nhóm tài liệu tối thiểu; tiếp theo “Oke vậy là chưa tới bước tạo tài liệu đúng không, vậy hãy tiếp tục nhé”.
- Diễn giải phạm vi từ ngữ cảnh: tiếp tục hoàn thiện tài liệu yêu cầu trước code. Đã giải thích tài liệu nháp có sẵn; chưa hoàn tất baseline. Không hiểu “tiếp tục” là bỏ qua yêu cầu review mới hoặc tự quay lại triển khai ứng dụng.
- Actual trước authoring: `main` tại `142388abe1abb97d69060fb0da39604dd92e3a46`, working tree sạch; planning foundation và HTML demo đã tracked trong commit này. Snapshot GIT-FND-PLAN-001 và các ghi chú untracked/HEAD cũ được giữ như lịch sử, không còn mô tả trạng thái Git hiện tại. Commit có mặt không chứng minh gate đã được phê duyệt; không tạo commit mới để lặp checkpoint.
- Preflight đã thực hiện: OpenSpec status/apply instructions cho foundation đầy đủ artifacts, 0/21 tasks; máy quan sát SDK .NET 10.0.401, Node 24.21.0, npm 12.2.1. Docker CLI có nhưng lệnh info báo không có named pipe Linux engine; không khởi động dịch vụ hoặc kết luận mọi PostgreSQL ngoài PATH không tồn tại. Truy metadata Microsoft ngoài sandbox nhận SDK 11.0.100 stable; tra npm React 19.3.1/Vite 8.3.8. Đây là kết quả tra metadata, chưa tải/cài/restore/build/test ứng dụng hoặc pin dependency.
- Một lệnh kiểm kê trong sandbox bị chặn DNS/Service Control Manager, đã chạy lại kiểm kê cần thiết ngoài sandbox; không coi lỗi đó là kết quả build của dự án. Không có application source/config/runtime installation được tạo trong lượt preflight.
- Hành động hiện hành: giữ foundation chưa triển khai; soạn bộ yêu cầu và kiểm tra tài liệu. Không tự ghi G1–G4 Approved, không đổi checkbox task implementation sang Done, không commit/push/archive/deploy.

## PLAN-REQ-001 — Bộ yêu cầu MVP để review

Đã soạn [REQ-PACK-001 v0.1](../_archive/requirements-legacy/README.md) theo bốn nhóm tối thiểu người dùng nhắc: Product Backlog có cấu trúc thay cho tài liệu BRD/SRS trùng lặp; 25 stories và AC; 28 business rules cùng mô hình/ngôn ngữ/quyền/workflow/ownership ứng viên; 12 NFR với tiêu chí đo/profile nội bộ Proposed. Dùng lại DEC-PRODUCT-001–010 và nguồn discovery; không sửa DOCX/PDF/XLSX hoặc HTML demo.

Mỗi story có nguồn, rule, AC và dependency; chặng change/task/code/test/release nghiệp vụ giữ Pending. REQ-Q01–09 tập hợp điểm cần review và phần bị chặn, không yêu cầu quyết định lại những hướng đã chốt. Các AC chưa chạy, ngưỡng NFR mới chưa được người dùng xác nhận, SOP/trị số thật chưa có. Đây là bộ Draft được soạn để review, không phải baseline G2 hoặc thiết kế G3 đã Approved.

## CHECK-REQ-001 — Kiểm tra bộ yêu cầu v0.1

Ngày ghi 12/11/2026, Asia/Bangkok. [Report authoring](evidence/requirements-authoring-checks.json) giữ kết quả thực sự chạy và hash năm tài liệu đọc chính. Kiểm tra 16 Markdown mới/ảnh hưởng: liên kết local/anchor, companion, encoding, fence và whitespace; mapping đủ 25 stories tới 67 scenarios trong 25 khối Gherkin, 28 rules, 12 NFR và 9 mục review không trùng ID. Cả ba hash nguồn khớp inventory, HTML demo giữ nguyên; foundation vẫn 0/21 tasks và chưa có src/tests ứng dụng.

Đã chạy schema validation, doctor, strict validation cả hai changes, checker quy trình (7 checks; không chạy lại pilot) và `git diff --check`; các lệnh đạt trong scope tương ứng. Kiểm tra Gherkin là cấu trúc và lượt đọc nội dung; parser Cucumber và renderer/parser Mermaid không cài trong runtime kiểm tra, giữ Not Run cho các công cụ đó. Không gọi đây là application tests, hiệu năng/bảo mật/recovery hoặc gate Approved.

Lượt self-review tài liệu đã bổ sung ví dụ về limit 0 so với thiếu cấu hình, interval giáp ranh còn buffer, interval sai, cutoff/tie-break continuity và Admin không tự xác nhận chuyên môn. Đã kiểm tra phân biệt hồ sơ Git cũ với trạng thái hiện tại, đề xuất NFR với cam kết thật và scope EP10 nâng cao với xử lý ngoại lệ MVP. Các điểm cần quyết định vẫn ở REQ-Q01–09; không tự đóng chúng bởi checker đạt. Không tạo commit/push/archive hoặc code trong bước authoring này.

## DEC-PRODUCT-011 — Đối soát và xuất báo cáo là Candidate

- Người quyết định: chủ dự án — người dùng trong cuộc trao đổi.
- Nguồn: trả lời “Đề xuất để review, chưa thêm vào Must-MVP” cho câu hỏi về xuất báo cáo đối soát/kiểm tra sau khi cung cấp review BA/PM.
- Ngày ghi: 12/11/2026, Asia/Bangkok (UTC+07:00); không suy đoán timestamp gửi câu trả lời.
- Scope: soạn Report Catalog, stories/AC/NFR cho đối soát/xuất ở mức Candidate; chưa thêm US-RPT-04/05 vào Must-MVP. US-RPT-01–03 giữ hướng báo cáo cơ bản đã có. Chưa chọn format/retention, dữ liệu thật hoặc cam kết đáp ứng kiểm tra pháp lý.
- Tác động: bộ yêu cầu v0.2 ghi 28 Proposed Must-MVP và 2 Candidate, ước lượng C1 riêng. Không mở scope foundation, không ghi G2/G3 Approved hoặc cấp quyền code/commit/push/deploy.

## REVIEW-REQ-002 — Vòng chỉnh sửa từ review BA và PM

Nguồn được người dùng dán qua attachment và đã giữ nguyên tại [review source](../_archive/requirements-legacy/reviews/2026-11-12-ba-pm-review-source.txt). Bản review nêu Needs Revision, 8/10 chất lượng tài liệu và 4/10 sẵn sàng triển khai trong phạm vi 10 Markdown v0.1; đây là ý kiến reviewer, không phải điểm checker hoặc quyết định G2 của chủ dự án. Danh tính/thẩm quyền khách hàng chưa được xác nhận. Bản dán nhắc file riêng REV-01–REV-18 nhưng không kèm nội dung file, vì vậy [register xử lý](../_archive/requirements-legacy/review-resolution.md) dùng 12 nhóm RR mới từ phần thực sự nhận được, không tự dựng 18 issue.

Đã chỉnh bộ yêu cầu lên v0.2, bổ sung luồng chọn/tạo PatientRef trước phân công, bàn trực ban có direct/duty/resource/as-of/stale, nhắc đến hạn/quá giờ/vệ sinh/bàn giao và phân biệt acknowledge với hoàn tất. Report Catalog/cutoff/manifest/quyền tải/đối soát ở mức Candidate theo DEC-PRODUCT-011. Data dictionary/cardinality/transition và consistency questions được mở rộng để review G3, không chọn DB schema/transaction strategy hoặc ADR Accepted ngầm.

Backlog có 30 stories, AC có 83 scenarios, rules tăng từ 28 lên 32 và NFR từ 12 lên 15. ROM F0–F5 cùng hoàn thiện nội bộ 186–310 giờ công, C1 Candidate 12–24 giờ riêng: đều là đề xuất độ tin cậy thấp, chưa có velocity/capacity để chốt thời hạn. Không tự coi một tháng bằng 160 giờ hoặc giảm scope hai kênh intake/quyền/invariant.

Các blocker SOP thật, mapping/quyền dữ liệu thực và quyết định concurrency/G3 vẫn Open; phần bổ sung nội dung được đánh dấu Addressed in Draft, chờ review lại. Các viện dẫn chuyên môn/pháp lý trong review không được chuyển thành kết luận áp dụng hoặc cấu hình điều trị. Không sửa file nguồn DOCX/PDF/XLSX/HTML, không tạo application source, không cài SDK/database, không commit/push/archive/deploy trong vòng chỉnh tài liệu.

## CHECK-REQ-002 — Kiểm tra vòng sửa v0.2

Ngày ghi 12/11/2026, Asia/Bangkok. [Report v0.2](evidence/requirements-revision-02-checks.json) giữ actual checks và hash 9 tài liệu đọc chính; report v0.1 giữ nguyên như lịch sử. Kiểm tra 24 Markdown mới/ảnh hưởng, gồm 18 file requirements/companion: cấu trúc, bảng, links/anchors, companion và whitespace đạt. Mapping 30 stories tới 83 AC không trùng ID; giữ 67 AC gốc, bổ sung 16 AC, trong đó 5 AC thuộc 2 stories Candidate. Registry đủ 32 BR, 15 NFR, 12 nhóm xử lý review và 9 câu hỏi chưa tự đóng.

Schema/doctor, strict validation cả hai OpenSpec changes, checker quy trình 7 checks và `git diff --check` đạt. Không chạy lại pilot hoặc parser Cucumber/renderer Mermaid chưa cài; mọi AC và NFR execution vẫn Not Run. Bản copy review có hash khớp attachment; 3 hash DOCX/PDF/XLSX và hash HTML demo giữ nguyên, foundation vẫn 0/21 tasks, chưa có src/tests ứng dụng.

Self-review đối chiếu các giới hạn scope: luồng tạo tham chiếu không tạo master HIS, board stale không báo rảnh giả, acknowledge không complete/release, export Candidate không cộng vào ROM Must-MVP, dữ liệu đến muộn không sửa bản đối soát cũ. RR-01/03/04/09 và Qxx liên quan giữ điều kiện đóng bên ngoài hoặc G3; reviewer recheck và quyết định G2 chưa được thay bằng Passed của checker.

## REVIEW-REQ-003 — Tiếp nhận hỏi đáp chuyển chat điều phối

Ngày ghi 13/11/2026, Asia/Bangkok; nguồn là bản tổng hợp người dùng chuyển sang chat dự án, không suy đoán timestamp các tin gốc. Giữ nguyên bytes tại [source chuyển chat](../_archive/discovery/sources/2026-11-13-dispatch-interview-source.txt), SHA-256 `ce9f800684525bf59dae204f1f29c33bd6fe1085235c0a291ba0d699e96a5b4b`. Bản nguồn có 13 cặp hỏi đáp và phần phụ lục lịch sử; phần trợ lý đề xuất không tự trở thành quyết định người dùng. Không nhập ngữ cảnh dự án chuỗi cung ứng heo vào ClinicFlow.

[CR-DISPATCH-001](../_archive/requirements-legacy/dispatch-scope-reconciliation.md) giữ đối chiếu before/after, source locators, fixture matrix và các câu hỏi D-*. Hướng tự chọn/giao việc thay manual-only, không tự thay các quyết định hai kênh intake, continuity lịch sử, kiêm nhiệm, báo cáo export Candidate hoặc quyền Git.

## DEC-PRODUCT-012–018 — Hướng và dữ kiện điều phối từ nguồn mới

Người xác nhận hướng/dữ kiện: chủ dự án trong hỏi đáp được chuyển sang; Codex ghi lại ngày 13/11/2026. Nguồn chi tiết và giới hạn xem bảng mục 1 của CR-DISPATCH-001.

| ID | Nội dung ghi nhận | Locator / giới hạn |
| --- | --- | --- |
| DEC-PRODUCT-012 | Mục tiêu hệ thống tự chọn/giao công việc tiếp theo, giảm Lead điều khiển từng lần | Câu 3.2 và 1.3/2.3; thay phần manual-only DEC-001; auto permission/objective/transaction còn review |
| DEC-PRODUCT-013 | Mốc đầu 9 giường, nguồn lực cấu hình và staff độc lập, không cố định một người/giường | Câu 2.1, mục 10–11; 12/15 là fixture kiểm mở rộng, không là quyết định mua sắm |
| DEC-PRODUCT-014 | Hai ca 07:30–11:30 và 13:30–17:00, có phương án nhận tới cuối hoặc sớm hơn và phục vụ xong đợt cuối | Yêu cầu đầu, 1.5/2.5; cutoff/start/finish/overtime là các mốc/policy riêng chưa đóng |
| DEC-PRODUCT-015 | Nhiều thủ thuật trên cùng giường, nhân viên chuyển giường, thứ tự có thể linh hoạt | 1.2/2.3/2.4; không tự cho mọi overlap hoặc bỏ bước/điều kiện chỉ định |
| DEC-PRODUCT-016 | Khám đầu liệu trình một lần ngày đầu, một bàn riêng 5 phút; có hẹn nhưng có thể vắng | 1.4; readiness là contract đầu vào, không tự tạo module khám/EMR |
| DEC-PRODUCT-017 | Dữ kiện điện châm 5 phút thao tác +20 phút máy; Cứu 15 phút; Xoa bóp 20 phút; mix theo người, chưa có mẫu thật | 1.1/2.2/3.1; không xác nhận các trị số đã gồm mọi closeout/vệ sinh/SOP |
| DEC-PRODUCT-018 | Đổi nguồn lực có hiệu lực, giữ running/actual/history; giường có người ngừng nhận mới thay vì xóa công việc | Mục 10–11; protocol/drain/ownership chốt G3 |

Ghi nhận trên không là G1/G2/G3/G4 Approved, không phê duyệt thuật toán tối ưu, con số staffing/công suất, SOP thật, cài đặt môi trường hoặc deployment. DEC-001 được giữ như lịch sử; chỉ phần scope manual-only được DEC-012 thay, không sửa mất nguồn quyết định cũ.

## DEC-PRODUCT-019 — Cách diễn đạt đệm đề xuất theo phản hồi

Nguồn trực tiếp: người dùng trả lời câu hỏi “1 phút giữa thủ thuật và 2 phút giữa người bệnh chiếm tài nguyên nào?” bằng: “1 phút trên cùng người bệnh, 2 phút đổi người trên giường; không mặc định khóa nhân viên suốt khoảng đệm (đề xuất để xác nhận)”. Ngày ghi 13/11/2026, Asia/Bangkok; chưa suy thời điểm gửi.

Trạng thái: có cách diễn đạt đề xuất, chờ xác nhận khi chốt policy; không gán Approved/Confirmed cho cấu hình vận hành từ nhãn đề xuất. DSP-04 mô tả hành vi có điều kiện khi profile chọn policy này. Không hỏi lại như chưa nhận phản hồi. Còn phải mô hình mốc bắt đầu đệm, quan hệ với closeout/vệ sinh, machine release và di chuyển thực tế; không mặc định khóa staff toàn bộ hoặc tự đặt công việc thực tế bằng 0.

## PLAN-REQ-003 — Draft v0.3 và change tự điều phối

Bộ đọc chính cập nhật [README v0.3](../_archive/requirements-legacy/README.md), inventory 35 stories (30 cũ +5 bổ sung), giữ 83 AC cũ và thêm 26 scenario trong 13 requirements DSP/SIM của [change mới](../../openspec/changes/introduce-configurable-automatic-dispatch/proposal.md). Business rules/NFR/operational/data contracts được đối chiếu theo scope mới; report export vẫn Candidate. ROM 186–310 giờ là lịch sử v0.2, cần ước lượng lại cho scope tự động, không cộng số giờ tùy ý để cam kết.

Design/ADR-0001 đề xuất tách engine thuần khỏi authoritative commit, status Proposed; context/schema/transaction vẫn chưa đóng. Tasks là kế hoạch theo layers, tất cả chưa thực hiện; chưa có source app hoặc simulation run. Foundation vẫn 0/21. Các số 135/54/72/81/90 lượt và 6/8 người giữ nhãn ví dụ/cận dưới, chưa là kết quả lịch khả thi. Các vòng authoring không thay bằng chứng kiểm thử sản phẩm hoặc quyết định gate.

## CHECK-REQ-003 — Kiểm tra authoring v0.3

Ngày ghi 13/11/2026, Asia/Bangkok. [Evidence v0.3](evidence/requirements-revision-03-checks.json) lưu kiểm tra tài liệu thực sự chạy, CLI outputs và input hashes; evidence v0.1/v0.2 giữ nguyên như lịch sử. Đối chiếu 40 Markdown ảnh hưởng: links/anchors, bảng, fences, encoding, whitespace và companion; inventory 35 stories, 30 Feature/83 AC cũ, 13 requirements/26 scenario mới, 32 BR, 15 NFR, 12 RR và 9 câu hỏi Q hiện có. Checklist dispatch 0/31 và foundation 0/21; không có src/tests ứng dụng.

Đã chạy schema validate intent-driven, doctor, strict validation 3 changes, process checker 7 checks (không chạy lại pilot) và git diff check. Lượt tự rà soát đã sửa scope đệm từ diễn đạt “đã chốt” thành đề xuất chờ xác nhận đúng phản hồi, cập nhật sơ đồ manual-only sang auto/manual theo quyền và phân biệt monitoring numerical bắt buộc theo policy với profile mô phỏng giới hạn. Không xem CLI isComplete hoặc đủ file là gate Approved/implementation Done.

Hash source hỏi đáp khớp attachment nguyên văn; DOCX/PDF/XLSX, source review BA/PM và HTML demo giữ nguyên. Kiểm Gherkin/Mermaid ở mức cấu trúc/nội dung; parser/renderer, scheduler runs, application tests, NFR execution và SDK/provider runtime compatibility chưa chạy. Các mục D-* còn mở theo owner/phần phụ thuộc, không tự đóng bằng kết quả checker. Không cài môi trường, commit, push, archive hoặc deploy trong lần soạn này.

## DEC-PRODUCT-020 — Hướng ưu tiên cho mô phỏng đầu tiên

Ngày ghi 13/11/2026, Asia/Bangkok. Người chọn: chủ dự án trả lời trực tiếp “Số lượt hoàn tất trước, thời gian chờ sau (Đề xuất)” cho câu hỏi về mô phỏng đầu: tối đa số lượt hoàn tất trong ca, rồi giảm thời gian chờ; số nhân viên so qua kịch bản riêng. Ghi nhận đây là hướng ưu tiên đã chọn cho mô phỏng đầu, không là phê duyệt toàn bộ objective policy, thuật toán hoặc chế độ auto vận hành.

Trước đó người dùng nói “oke ổn rồi nhé” sau hướng dẫn review; lời đồng ý chung không tự cung cấp cutoff/overtime, quyền bật/dừng auto hoặc xác nhận mọi câu hỏi Q/D. Các mục đó vẫn Open. D-OBJ-01 nay được xử lý một phần: thứ tự throughput trong ca -> waiting đã có; còn cách đếm lượt, hàm tổng hợp chờ/người chưa phục vụ, fairness/continuity, tie-break và budget. Đề xuất đo phiên điều trị hoàn tất là chi tiết cần review, không gán là lời người dùng.

Đã đồng bộ CR-DISPATCH-001, README/backlog, proposal/design/tasks và thêm SIM-05/SIM-05-S1 kiểm thứ tự ưu tiên bằng fixture ba lịch hợp lệ; tổng hiện hành 14 requirements/27 scenarios và 31 tasks chưa làm, giữ 83 AC cũ và foundation 0/21. Các evidence v0.3 trước đó giữ nguyên như snapshot lịch sử; chưa chạy scheduler hoặc tests ứng dụng.

Kiểm tra sau cập nhật DEC-020: strict validation change đạt, process checker 7 checks đạt, links/anchors/companions và cấu trúc 16 Markdown ảnh hưởng đạt, git diff check đạt. Lần strict đầu cảnh báo requirement SIM-03 quá dài; đã tách behavior mục tiêu thành SIM-05 rồi kiểm lại đạt, không bỏ chế độ strict. Đây là kiểm tra authoring, chưa thực thi SIM-05-S1 hoặc kiểm thử ứng dụng; G2/G3/G4 chưa được đánh dấu Approved.

## SPIKE-END-001 — Giả lập ngừng nhận cuối ca hoặc trước 20 phút

Ngày ghi 16/11/2026, Asia/Bangkok. Nguồn: người dùng yêu cầu “giả lập trường hợp ghi nhận nghỉ vào cuối ca hoặc cuối vào trước 20p”. Cách hiểu đã công bố khi thực hiện là ngừng tiếp nhận người mới ở giờ cuối ca hoặc trước 20 phút; không tự ghi nhận nghỉ nhân viên thực tế. Đây là yêu cầu so hai trường hợp, chưa chọn một phương án hoặc giới hạn overtime làm policy.

Đã tạo và chạy [calculator khám phá](../_archive/simulations/cutoff-comparison.mjs), [kết quả/manifest/lịch chi tiết](../_archive/simulations/cutoff-comparison-results.json) và [bản giải thích giả định/kết quả](../_archive/simulations/cutoff-comparison.md). 8 runs: hai ca độc lập × hai profile E/E-C-M × hai cutoff 0/20 phút. Dùng cùng arrivals mỗi 5 phút, 9 giường/9 máy/6 staff độc lập và cùng heuristic cố định giữa mỗi cặp; staff count/machine count không là quyết định vận hành. Input hash giữa mỗi cặp khớp; không chạy bộ giải tối ưu hoặc chọn thuật toán sản phẩm.

Kết quả ca chiều chỉ điện châm: nhận tới 17:00 có 43 lượt, 38 xong trong ca, người cuối xong 17:25; ngừng 16:40 có 39 lượt, vẫn 38 xong trong ca, người cuối xong 17:05. Đệm giường 2 phút cho các mốc 17:27/17:07 theo giả định, chưa thêm vệ sinh/closeout. Profile cả ba thủ thuật với hàng chờ cho 19:45/19:25; đây là hậu quả fixture tải cao và heuristic, không phải công suất/nghỉ thực tế. Chờ được báo cả toàn nhóm nhận và cùng nhóm nhận bởi hai policy; bốn người đến muộn không bị coi đã phục vụ hoặc chờ bằng 0.

ResourceFeasibleOnly: dữ liệu giả đã đủ điều kiện khám, không numerical monitoring/extra closeout/vệ sinh/di chuyển hoặc giờ nghỉ; giả định khả dụng để đo phần còn lại trong cửa sổ tính tới 4 giờ sau ca, không cấp quyền overtime. Ca sáng có thể kéo qua trưa trong phép tính độc lập, không ghép ca chiều để công bố roster/ngày khả thi. Không có backend/frontend/db/concurrency hoặc runtime .NET tests từ spike; foundation vẫn 0/21, dispatch vẫn 0/31 và D-END-01/G2/G3 còn mở đúng phần phụ thuộc.

[Checks của spike](../_archive/simulations/cutoff-comparison-checks.json): 8/8 runs đạt constraint đã mô hình, replay khớp dữ liệu lưu; input hash trong mỗi cặp bằng nhau. Đã kiểm logic hiển thị và 4 tổ hợp chọn ca/profile, 8 hàng kết quả khớp và state restore bằng DOM stub; chưa xem render trình duyệt. Đã rà links/anchors/companions của 6 Markdown ảnh hưởng; kết quả không thay application tests hoặc giờ nghỉ thực tế.

Git diff check đạt. Process checker lần này dừng tại preflight vì runtime Node không tìm/đọc được OpenSpec CLI, kể cả khi chỉ định đường dẫn OPENSPEC_CLI đã biết; không ghi 7 checks quy trình là Passed trong phiên này. Calculator độc lập và các kiểm tra số liệu/tương tác nêu trên đã chạy đạt; không cài lại môi trường hoặc thay config để vượt kiểm tra tùy chọn.

## DEC-PRODUCT-021 — Quản lý thực tế, không tự đặt quy định cuối ca

Ngày ghi 16/11/2026, Asia/Bangkok. Nguồn: người dùng sửa trực tiếp cách hiểu, nêu đây là phần mềm quản lý; có thông tin ngừng nhận/nghỉ thì ghi thêm, không có thì thôi. Người quyết định hướng: chủ dự án trong chat. Codex đã đặt cutoff/giới hạn overtime thành điều kiện phải chốt không đúng phạm vi; sửa cách diễn đạt đó, không yêu cầu chọn lại số phút.

Hướng hiện hành: ca là mốc tham chiếu cho kế hoạch, ghi nhận và báo cáo. Ghi nhận nhận/bắt đầu/hoàn tất/nghỉ theo thực tế. Cutoff/ngừng nhận hoặc giới hạn ngoài ca là dữ kiện tùy chọn khi có, không có thì không sinh quy tắc chặn hoặc báo thiếu cấu hình. Ca kết thúc không tự đóng công việc, giải phóng tài nguyên hoặc ghi nhân viên đã nghỉ. Khả dụng và nghỉ/vắng thực tế đã ghi nhận vẫn được xét đúng người/hiệu lực khi phân công, không biến một nhân viên nghỉ thành cả cơ sở dừng tiếp nhận.

D-END-01 không còn blocker về việc chọn chính sách cuối ca; dữ liệu actual/khả dụng tiếp tục review trong Q05/Q08 như hợp đồng quản lý thông thường. Sửa DSP-08 và SIM-01, BR-09, AC-RES-01A, US-SCH-06, design/tasks, README/CR/contracts/board và chú thích report spike. Hai cutoff đã tính giữ như ví dụ giả, không là hai policy bắt buộc phải chọn. Hướng ưu tiên mô phỏng DEC-020 không tự trở thành quy định nhân viên phải xong/nghỉ trong ca.

Tổng hiện hành 14 requirements/28 scenarios, giữ 35 stories/83 AC và 31 tasks chưa làm; foundation vẫn 0/21. Quyết định này không tự phê duyệt G2/G3 của các phần còn lại hoặc cấp quyền commit/push/deploy.

Kiểm tra DEC-021: strict validation change đạt, không có issue. Lần chạy trong sandbox bị Access denied; chạy lại cùng lệnh kiểm tra theo cơ chế cấp quyền môi trường đã đạt, không cài lại công cụ hoặc sửa ứng dụng. Kiểm tra cấu trúc 28 Markdown ảnh hưởng/102 links và anchors/companions đạt; 14 requirements/28 scenario duy nhất, giữ counts backlog/AC/tasks nêu trên. Application tests và thực thi các scenario mới chưa chạy. Các kết quả spike cutoff lưu trước đó được giữ nguyên, phần giải thích đã sửa để không suy thành chính sách vận hành bắt buộc.

## DEC-TECH-001 — Đổi backend sang Node.js/NestJS trước scaffold

Ngày ghi 16/11/2026, Asia/Bangkok. Nguồn: người dùng yêu cầu đổi ASP.NET Core sang Node.js để dễ deploy/triển khai, sau đó trực tiếp chọn “NestJS + TypeScript (Đề xuất)” thay Express. Ghi nhận hướng backend đã chọn, không suy mọi thư viện/hosting hoặc G2–G4 đã được phê duyệt.

Baseline mới: Node.js 24 LTS + NestJS + strict TypeScript, giữ PostgreSQL và React/Vite, modular monolith + Clean Architecture + DDD. Domain/Application không Nest decorators/HTTP/persistence imports; API factory providers là composition root. Foundation probe dùng pg/SELECT 1; chưa chọn production ORM/migrations. Kiểm tài liệu Node LTS, Nest deployment/providers/testing và node-postgres compatibility; exact patches/peer dependencies và runtime builds kiểm khi scaffold, không cài tool/app trong lần chỉnh planning.

Đã retarget AGENTS/config, foundation proposal/spec/design/tasks và ADR index/ADR-0001, pending dispatch design/tasks, mô hình/contracts yêu cầu và roadmap toolchain. Giữ 8 FND requirements/15 scenarios và foundation 0/21; dispatch 14 requirements/28 scenarios, 0/31. Chưa có backend để port hoặc DB để migrate; source discovery, kết quả mô phỏng và evidence cũ giữ lịch sử. Không tạo commit/push/archive/deploy hoặc package/application projects từ việc đổi baseline.

Rủi ro/giới hạn: đồng bộ ngôn ngữ có thể thuận tiện cho người dùng, không là benchmark deploy rẻ/dễ hơn mọi host. Search CPU-heavy cần budget/đo event loop và worker threads nội bộ nếu cần; không tự đổi thành microservices. Bước tiếp vẫn review lát cắt và foundation theo scope mới, không quay lại yêu cầu chốt cutoff/nghỉ đã giải quyết ở DEC-PRODUCT-021.

## CHECK-TECH-001 — Kiểm tra baseline Node.js/NestJS

[Evidence](evidence/nodejs-baseline-change-checks.json) lưu input hashes, sources và kết quả actual. Schema intent-driven, doctor, strict validation cả 3 changes và process checker 7 checks đạt; các lệnh CLI được chạy qua cơ chế cấp quyền môi trường cần thiết để đọc công cụ ngoài sandbox. Rà 32 Markdown/101 links, anchors, companions, fences/encoding/whitespace; foundation giữ 8 requirements/15 scenarios/0 trên 21 tasks, dispatch 0 trên 31 tasks. ADR-0001 foundation Accepted cho hướng nền tảng, implementation design/gates vẫn xét riêng.

Ba file nghiệp vụ DOCX/PDF/XLSX và HTML demo giữ hash gốc. Chưa có src/tests ứng dụng, cài dependency hoặc đổi database; không có build/API/PostgreSQL/NFR/deployment tests để ghi Passed. ORM nghiệp vụ và nơi hosting chưa được chọn ngầm. Các pin patch/peer dependency phải được xác minh trong bước scaffold; kiểm tài liệu tương thích không thay thế runtime evidence.


## AUDIT-PROD-001 — Kiểm toán mức độ sẵn sàng Production và đối chiếu Clean Architecture

Ngày ghi 25–27/11/2026, Asia/Ho_Chi_Minh. Đã thực hiện kiểm toán toàn diện kho tài liệu OpenSpec, `Docs/**` (DOCX, PDF, XLSX 19 sheets, HTML demo, simulations) và đối chiếu khuôn mẫu Clean Architecture từ `E:\travel-agent`. Kết quả xuất bản thành 12 báo cáo tại [thư mục kiểm toán](../_archive/audits/production-readiness/01-executive-summary.md). Xác nhận dự án ở trạng thái Pre-Alpha (`0%` mã nguồn ứng dụng, `0/21` foundation tasks, `0/31` dispatch tasks) và lập danh sách 14 nhánh quyết định mở để chốt qua phiên `grill-me`.

## DEC-PRODUCT-022..034 & DEC-TECH-002 — Chốt toàn bộ quyết định nghiệp vụ, UX và kiến trúc MVP qua phiên Grill-Me

Ngày ghi 27/11/2026, Asia/Ho_Chi_Minh. Người quyết định: chủ dự án trả lời trực tiếp từng nhánh câu hỏi `grill-me` (14 câu hỏi tuần tự). Toàn bộ nội dung chi tiết được tổng hợp thành mốc phạm vi tại [MVP Scope Baseline v1.0](../requirements/mvp-scope-baseline-v1.md):

| ID quyết định | Nội dung đã chốt bởi chủ dự án | Tác động chuẩn hóa đặc tả & kiến trúc |
| --- | --- | --- |
| DEC-PRODUCT-022 | Nguồn lực ($N$ giường, $M$ máy, $K$ nhân viên, $E$ bàn khám) cấu hình động 100% trong CSDL, mở rộng trên UI không sửa code; dữ liệu seed khởi đầu 9 giường điều trị + 1 bàn khám riêng | Xóa bỏ mọi giả định hardcode số giường/máy/nhân viên; hỗ trợ mở rộng quy mô trực tiếp lúc vận hành |
| DEC-PRODUCT-023 | Quan hệ máy – giường linh hoạt cả hai: gắn mặc định vào trạm (`FIXED_TO_STATION`, ưu tiên dùng tại chỗ) kết hợp kho máy lưu động (`PORTABLE_POOL`) khi mở thêm giường hoặc thay máy hỏng | Bổ sung bảng `station_device_assignments` bảo toàn trọn vẹn lịch sử gắn/tháo/thay thế thiết bị |
| DEC-PRODUCT-024 | Thủ thuật Điện châm có bước bắt buộc `CLOSEOUT` (tắt máy & rút kim, cấu hình động, mặc định 2 phút nhân viên trực tiếp); ưu tiên người châm kim quay lại rút nhưng cho phép nhân viên đủ chứng chỉ khác rút thay nếu người chính bận ca dài | Vá triệt để lỗ hổng `0 phút` rút kim (`BLK-02`) mà không gây nghẽn dây chuyền nhân sự |
| DEC-PRODUCT-025 | Khi máy chạy 20 phút, nhân viên được sang làm giường khác; mỗi giường chạy máy gắn tên 1 người giám sát với trần cấu hình động (mặc định tối đa 3 giường máy/nhân viên, chỉnh được trên UI) | Đóng điểm mở `D02` / `D-MON-01` bằng tham số `max_concurrent_monitored_beds` |
| DEC-PRODUCT-026 | Mặc định cứng toàn hệ thống là `Scenario A` (tuần tự, `allow_concurrent_moxibustion = false`); vẫn hỗ trợ `Scenario B` (Cứu trong lúc máy chạy) qua cờ cấu hình chỉ mở khi Phụ trách chuyên môn phê duyệt | Đảm bảo an toàn y khoa mặc định (`BLK-03`), khớp `BR-18` và khắc phục lỗi bật tràn lan trong bản HTML demo |
| DEC-PRODUCT-027 | Tách bạch khoảng đệm theo bản chất vật lý (cấu hình động): Giường khóa 1p giữa 2 thủ thuật + tối thiểu 2p `CLEANING` giữa 2 khách; Nhân viên khóa 1p rửa tay/di chuyển giữa 2 thao tác trực tiếp; Máy lưu động cộng 1p khi đổi giường | Đóng dứt điểm `DEC-PRODUCT-019` / `D-BUF-01` thành quy tắc kiểm tra `tstzrange` chính xác |
| DEC-PRODUCT-028 | Hỗ trợ linh hoạt người khám qua cờ năng lực `can_examine` (chuyên trách bàn khám hoặc kiêm nhiệm điều trị tại giường không trùng lịch); buổi 1 của `TreatmentCourse` bắt buộc qua Khám đầu 5 phút trên bàn khám riêng để chốt gói & số buổi (trừ khi nhập mã y lệnh khám sẵn hợp lệ) | Bổ sung `treatment_courses` và `initial_examinations`, đóng `D-DATA-01` |
| DEC-PRODUCT-029 | Quản lý kỹ năng động theo từng nhân viên – từng thủ thuật (`employee_qualifications`); ưu tiên 1 nhân viên làm trọn buổi (`Continuity`), cho phép chuyển giao từng thủ thuật (`Step Handoff`) cho người đủ chứng chỉ khi phân hóa chuyên môn hoặc kẹt lịch | Đưa `Continuity` vào tuple xếp hạng của `Auto-Dispatch` mà vẫn hỗ trợ phòng khám tách Bác sĩ châm kim – KTV xoa bóp |
| DEC-PRODUCT-030 | Thứ tự giữa `Điện châm`, `Cứu`, `Xoa bóp` có thể cố định (`FIXED`) hoặc tự động đảo hoán vị linh hoạt (`FLEXIBLE`) để hoàn thành sớm nhất tùy theo Người điều phối chọn (ở cấu hình chung hoặc từng ca lẻ) | Giải tỏa nghẽn chờ máy điện châm (`EC-02`) và trao toàn quyền chủ động cho Điều phối viên |
| DEC-PRODUCT-031 | Không dùng khung giờ ca làm rào chắn cứng chặn nhận khách hay ép kết thúc: hệ thống nhận và xếp lịch theo công tắc thực tế Mở/Ngưng nhận khách tại quầy và trạng thái trực thực tế (`ON_DUTY` / `ON_BREAK` / `OFF_DUTY`) của nhân viên; khung giờ Sáng/Chiều chỉ làm mốc lọc báo cáo | Củng cố `DEC-PRODUCT-021`, giữ tối đa tính linh hoạt vận hành thực tế của phòng khám |
| DEC-PRODUCT-032 | MVP chạy 100% theo `Walk-in Queue` khi khách đã có mặt (dời đặt giữ giường từ xa sang Phase 2); khách dừng ngang trên giường bắt buộc chuyển giường sang `CLEANING` và cho chọn nhanh *"Tính buổi"* hoặc *"Bảo lưu buổi"* | Loại bỏ tình trạng treo giường chờ khách hẹn chưa tới và chuẩn hóa cách đếm buổi liệu trình |
| DEC-PRODUCT-033 | Tập trung thao tác trên PC/Tablet tại Quầy lễ tân & Bàn điều phối (Kỹ thuật viên tại giường không cần dùng điện thoại/tài khoản); Dashboard 3 nhóm (`Đang điều trị / Sẵn sàng / Đang vệ sinh`) có công tắc `Gợi ý chờ duyệt <-> Tự động gán` và nút hành động 1-nhấp trên thẻ giường | Tinh gọn mạnh mẽ Frontend UX và RBAC (chỉ cấp tài khoản cho Lễ tân, Người khám/Chuyên môn, Điều phối, Chủ/Admin) |
| DEC-PRODUCT-034 | MVP tiếp nhận & tra cứu nhanh trực tiếp trên UI Lễ tân (kèm nạp CSV danh sách khách ban đầu đơn giản nếu cần); hoãn đồng bộ/import đa file phức tạp với phần mềm ngoài (`US-INT-02/03`) và đóng gói thanh tra nâng cao (`US-RPT-04/05`) sang Phase 2 | Cắt bỏ sự phụ thuộc bên thứ ba, khóa gọn phạm vi Must-MVP |
| DEC-TECH-002 | Chuẩn hóa Clean Architecture 5 tầng theo mẫu `E:\travel-agent` trên NestJS + PostgreSQL 18 (3 module nội bộ, 17 bảng cốt lõi, `PgUnitOfWork` + `EXCLUDE USING gist` trên `resource_reservations`, đồng bộ UI bằng `SSE`), đóng gói 1 bộ Docker Compose (`Caddy HTTPS + App + PG 18`) ưu tiên triển khai trên Cloud VPS Việt Nam | Đóng dứt điểm `REQ-Q08` / `D-BOUND-01` / `RR-03` và sẵn sàng bước vào thiết kế chi tiết HLD & LLD |

Giới hạn trung thực: việc chốt `DEC-PRODUCT-022..034` và `DEC-TECH-002` khóa phạm vi đặc tả MVP (`Baseline Scope v1.0`) để chuyển sang thiết kế HLD/LLD và triển khai code; các task implementation trong `src/` vẫn là `0%` tại thời điểm ghi hồ sơ này và chưa có commit/push/deploy mới.


## DEC-PRODUCT-035 — Bổ sung giao diện Mobile cho Nhân viên điều trị để đề xuất khách hàng, giữ 100% quyền vận hành trên màn hình Admin/Leader

Ngày ghi 28/11/2026, Asia/Ho_Chi_Minh. Nguồn: chủ dự án yêu cầu bổ sung: *"Tôi muốn bổ sung thêm về việc nhân viên sử dụng điện thoại mobile vì đây là tính năng chúng ta sẽ đề xuất cho khách hàng, nhưng đa phần chỉ có leader của họ điều phối và họ hiện tại chưa được xem nên toàn bộ chức năng đều nằm trên màn hình của admin còn việc phát triển thêm thì vẫn làm để đề xuất cho khách hàng nhé"*.

| Thuộc tính | Nội dung đã chốt |
| --- | --- |
| Quan hệ với DEC-PRODUCT-033 | Mở rộng (bổ sung kênh Mobile tự chọn, không bỏ nguyên tắc tập trung) |
| Màn hình Admin / Leader (PC/Tablet) | Giữ **100% toàn bộ chức năng điều hành và thao tác 1-nhấp** cho mọi trạm; phòng khám vẫn vận hành trơn tru trọn vẹn kể cả khi không nhân viên nào mở điện thoại |
| Giao diện Mobile Nhân viên (`/my-tasks`) | Vẫn thiết kế và phát triển đầy đủ ngay trên cùng React SPA (responsive mobile-first) để **demo và đề xuất giá trị gia tăng cho khách hàng**, có công tắc bật/tắt (`enable_practitioner_mobile`) trên màn hình Admin |
| Phân quyền & Bảo mật PII (`PRACTITIONER`) | Mở rộng thành **7 vai trò RBAC** (thêm `PRACTITIONER` gắn với `users.employee_id`); kỹ thuật viên khi đăng nhập trên điện thoại chỉ thấy đúng ca/giường mình được phân công thực hiện hoặc giám sát, nhận nhắc giờ rút kim và chỉ bấm xác nhận được bước của chính mình (không thấy KPI/doanh số hay danh sách toàn phòng) |


## ARCHIVE-CLEANUP-001 — Dọn gọn thư mục tài liệu lịch sử & lưu trữ change quy trình cũ

Ngày ghi 28/11/2026, Asia/Ho_Chi_Minh. Nguồn: chủ dự án yêu cầu thực hiện cả 2 bước dọn gọn (*"oke hãy giải quyết 1 và 2 luôn nhé"*).
- Đã chuyển toàn bộ tư liệu khảo sát ban đầu (DOCX/PDF/XLSX/HTML demo), discovery, simulations, audits và các bản nháp yêu cầu v0.1–v0.3 vào Docs/_archive/ (giữ nguyên nội dung gốc để truy vết).
- Đã đồng bộ 5 specs quy trình sang openspec/specs/ và chuyển establish-solo-development-process vào openspec/changes/archive/2026-11-28-establish-solo-development-process/.
- Đã loại bỏ 63 file phụ *-glossary-reference.md và cập nhật scripts/check-process.mjs để vùng làm việc chỉ còn đúng bộ tài liệu chốt hiện hành (mvp-scope-baseline-v1.md, Docs/architecture/01..04 và 6 gói OpenSpec OC-01..OC-06).


## DEC-TECH-003 — Chuyển Backend sang Node.js + Express + TypeScript thuần (thay NestJS), giữ chuẩn ReactJS (Vite)

Ngày ghi 28/11/2026, Asia/Ho_Chi_Minh. Nguồn: sau khi đối chiếu giữa `ReactJS + Node.js` và `Next.js + Node.js`, chủ dự án chọn trực tiếp phương án 1: *"1 nhé, vì tôi đang học và theo thuẩn ReactJS nên muốn làm quen luôn"* (`ReactJS [Vite] + Node.js [Express + strict TypeScript + Zod]`, bỏ NestJS).

| Thuộc tính | Nội dung đã chốt |
| --- | --- |
| Thay thế một phần DEC-TECH-001 | Giữ nguyên **Node.js 24 LTS + strict TypeScript + PostgreSQL 18 + React 19 (Vite 8)**, thay framework `NestJS` bằng **`Express` + `Zod`** gọn nhẹ, không dùng decorators/DI container phức tạp ([ADR-0003](../../openspec/changes/establish-clinicflow-local-foundation/adr/0003-adopt-express-over-nestjs.md) thay thế [ADR-0001](../../openspec/changes/establish-clinicflow-local-foundation/adr/0001-adopt-nodejs-nestjs.md)) |
| Lợi ích kỹ thuật & học tập | Mã nguồn thuần chuẩn công nghiệp **ReactJS + Node.js**, lắp ráp Clean Architecture bằng constructor TypeScript tường minh trong `bootstrap/container.ts` (tương đồng trực tiếp với `E:\travel-agent`), cực nhẹ RAM và dễ đọc/debug bằng F12 |


## DEC-PRODUCT-036 — Đi làm và Nghỉ của từng nhân viên

Ngày ghi 02/12/2026, Asia/Bangkok; nguồn là yêu cầu người dùng trong cùng chat ngày làm việc 01/12 và AGENTS.md được gửi lại ngày 02/12. Nguồn trực tiếp: nhân viên thêm chức năng on/off để thể hiện đi làm hoặc nghỉ nhằm xếp lịch.

Quyết định sản phẩm: công tắc Đi làm=ON_DUTY, Nghỉ=OFF_DUTY, giữ Tạm nghỉ=ON_BREAK. Nhân viên ACTIVE/ON_DUTY/không pending mới nhận việc. Attendance không suy từ đăng nhập/điện thoại/giờ ca. User/Leader quyền quản lý duty độc lập tài khoản Practitioner. Thiết kế pending handoff giữ trách nhiệm đang mở và chặn mới ngay theo AGENTS hiện hành; runtime chưa có. CAT-06/DSP-08/EXE và Backend3/FE4 là đầu ra để review.

## DEC-PRODUCT-037 — Trống lịch trước rồi mới ưu tiên người đã phục vụ

Nguồn trực tiếp: người dùng nhấn mạnh lịch phải trống trước, sau đó mới kiểm tra đã từng phục vụ bệnh nhân để ưu tiên. Ngày ghi 02/12/2026, không suy timestamp thông điệp gốc.

Quyết định: lọc đi làm, kỹ năng, calendar/buffers/closeout/monitor đủ điều kiện ở mốc sớm nhất trước. Trong nhóm hợp lệ ưu tiên hasServedPatientBefore theo actual completed history của patient qua các course, rồi previous primary gần nhất theo DEC-PRODUCT-002, cohesion/load/canonical tie-break. Không đề xuất/giữ bệnh nhân chờ người cũ bận khi có người đủ kỹ năng đang rảnh. Manual wait là lựa chọn riêng có lý do. DSP-10-S1..S4 và Backend3.2 thể hiện bận/rảnh, closeout và nhân viên phục vụ ở buổi xa hơn.

## DEC-PRODUCT-038 — Báo cáo thực hiện ngày xuất Excel

Nguồn: người dùng yêu cầu báo cáo ngày xuất file Excel, một dòng tương ứng bệnh nhân + nhân viên phục vụ, ngày giờ và phương pháp. Ngày ghi 02/12/2026.

Scope mới: XLSX thật với grain một procedure execution + một actual participant. Cùng phương pháp nhiều phase/cùng nhân viên gộp dòng, khác người tách dòng; ngày giờ actual, identity/name tối thiểu, method/diagnosis snapshot, status/backfill và metadata. Actor Leader bấm hộ không là performer; nhiều dòng nhân viên không tăng usage/KPI. Export names theo permission riêng, không phone/clinical notes. Đây là basic operational export được giao thêm, không tự mở gói thanh tra/đối soát nâng cao đã hoãn. RPT-02/verification3/Backend8/FE6 là contract; chưa sinh workbook thật vì chưa có app/data.

## DEC-PRODUCT-039 — Danh mục mã bệnh và lịch sử theo bệnh nhân

Nguồn: người dùng yêu cầu CRUD mã bệnh theo bệnh nhân và nêu mốc42 lần liên tiếp cùng loại mã bệnh. User cũng đã cung cấp AGENTS hiện hành: truthful clinical confirmation, 42-session threshold triggers review, never automatically rotate codes to evade insurance checks. Ngày ghi 02/12/2026.

Phạm vi thực hiện: diagnosis_codes thuộc resources-catalog, patient_diagnoses thuộc clinical-operations, có source/reason/effective time/confirmer, visit snapshot và immutable history. Sau 42 completed visits liên tiếp cùng primary code cần clinical review trước lượt 43; không tự đảo/gợi ý mã chỉ để né kiểm tra bảo hiểm. Cập nhật chẩn đoán phải phản ánh thực tế; reviewer có thể ghi quyết định chăm sóc đúng cùng mã kèm lý do/source, không cần ghi mã sai để tiếp tục. Không tuyên bố ngưỡng là quy định bảo hiểm hoặc review là chấp thuận chi trả. CAT-07/INT-06 và Backend8 là phạm vi đã cụ thể hóa để review; không thành EMR/HIS đầy đủ.

## DEC-PRODUCT-040 — Giới hạn thủ thuật21 lần và bảy ngày trước quay lại

Nguồn: người dùng thay ngưỡng14 bằng tối đa21 lần mỗi thủ thuật, sau đó làm rõ: Đổi thủ thuật ít nhất7 ngày thì sẽ cho quay lại chọn được bình thường. AGENTS hiện hành xác nhận patient/method cap21 với >=7 ngày sau completed alternative trước khi quay lại. Ngày ghi 02/12/2026.

Ngưỡng14 ban đầu đã được thay thế, không cùng tồn tại hai rule. Đếm DISTINCT completed procedure_execution_id theo patient/method; 21 được thực hiện, lần 22 bị chặn. Sau lần 21 cần completed alternate rồi đủ 7*24h; mốc chi tiết dùng alternate completion timestamp thật để review rõ, không tính từ lúc sửa order hoặc chỉ chờ. Quay lại hợp lệ bắt đầu count mới, history cũ còn nguyên. Không reset qua employee/course/package/rename/version; nhiều phase/participant không đếm nhiều lần. Method interrupted chưa hoàn tất không tăng; method đã hoàn tất vẫn được tính dù session có lựa chọn bảo lưu buổi. INT-05/FIX-METHOD-01/DSP-02/EXE-04 thể hiện guard và feedback; chưa là rule bảo hiểm được xác minh.

## REVIEW-FIX-20261202

Scope: người dùng yêu cầu điều chỉnh toàn bộ 13 findings ở lượt review trước để review lại, đồng thời thêm duty, availability-before-continuity, Excel và clinical catalogs/usage guards. Từ01/12 đến hoàn thiện ngày 02/12/2026, Asia/Bangkok; không tạo source app/migration thực thi/commit/push/deploy. Đây là authoring/self-review, không review độc lập hoặc UAT.

Baseline v1.1, HLD/3LLD, verification contracts, config, glossary và 6 change proposal/design/specs/tasks/index đã đồng bộ. Physical tables:26=12 catalog+9 clinical+5 IAM (24 bảng từ review ban đầu cộng diagnosis_codes/patient_diagnoses theo scope mới). Migration031 exam-only đi trước040 session upgrade; pending course không dùng total giả. Giữ lịch sử Accepted/Superseded ADR cũ;5 ADR mới Proposed cho transaction scopes, aggregate locks, reservation phases, SSE resync/revoke và PITR. Các chi tiết sửa đang chờ chủ dự án review, không tự Accepted hoặc G3/G4 Approved.

| Finding | Bản sửa tài liệu | Trạng thái |
| --- | --- | --- |
| RV-01 Monitor race | Employee lock/sweep-line/revalidate cả khác bed; DSP-09 | Addressed for Review; runtime Not Run |
| RV-02 Overrun | PLANNED/ACTUAL + actual-start gate, READY-only commit, replan chưa bắt đầu | Addressed for Review; runtime Not Run |
| RV-03 Pending course | total_sessions nullable khi PENDING, ACTIVE bắt buộc total; INT-03 | Addressed for Review; runtime Not Run |
| RV-04 RBAC | Backend matrix chuẩn, clinical kiêm role, self không cleanup, preview riêng | Addressed for Review; runtime Not Run |
| RV-05 Stream revoke | Close/scope lại streams sau auth/mobile/handoff, DB fallback sweep | Addressed for Review; runtime Not Run |
| RV-06 Ownership/UoW | Opaque context/module scope/public ports, clinical backfill | Addressed for Review; runtime Not Run |
| RV-07 DB manifest/constraints |26 physical tables/owners, bed+machine exclusions, cleanup min 2 | Addressed for Review; DDL Not Run |
| RV-08 Checklist cũ |6 tasks lists rebuild, readiness/Compose/boundary AC, không fake PG/EF implementation | Addressed for Review; implementation0 |
| RV-09 Migration dependency |010 catalog ->020 IAM ->030 clinical ->031 exam claims ->040 sessions ALTER | Addressed for Review; migrations Not Run |
| RV-10 Objective/replay | Horizon/cohort/unserved wait, candidate budget/worker watchdog/stable ranking | Addressed for Review; simulation Not Run |
| RV-11 KPI/exception AC |11 KPI dictionary, XLSX participant grain, swap/handoff/amend/count-preserve | Addressed for Review; AC Not Run |
| RV-12 SSE recovery | Durable revision, subscribe-buffer-snapshot, DB heartbeat/restart recovery | Addressed for Review; UI tests Not Run |
| RV-13 RPO/PITR | Physical base+continuous off-host WAL, isolated restore/failure drills | Addressed for Review; RPO/RTO Not Run |

Đầu vào review: [Baseline](../requirements/mvp-scope-baseline-v1.md), [verification/mapping](../requirements/verification-contracts.md), [HLD](../architecture/01-system-hld.md), [DB](../architecture/02-database-lld.md), [Backend](../architecture/03-backend-lld.md), [Frontend](../architecture/04-frontend-lld.md). Không chỉnh nội dung file trong Docs/_archive hoặc archived changes. Sửa hai control characters lỗi encoding tại record ARCHIVE-CLEANUP-001 về chữ audits/v0.1, không thay ý nghĩa/quyết định lịch sử.

## CHECK-DOC-20261202

Trạng thái: Passed trong phạm vi kiểm tra tài liệu và tooling local, ngày02/12/2026. [Report hiện hành](evidence/review-remediation-2026-12-02.json) có lệnh, môi trường, Git base revision, SHA-256 inputs và kết quả từng check; [lịch sử kiểm tra/retest](evidence/review-remediation-2026-12-02-check-history.json) giữ cả lần Git whitespace lỗi và lần sửa đạt. [Snapshot kiểm tra đầu](evidence/review-remediation-2026-12-02-initial.json) giữ như bằng chứng của lượt trước.

| Kiểm tra đã chạy | Actual result | Phạm vi |
| --- | --- | --- |
| openspec validate --all --strict --json --no-interactive | Passed11/11:6 changes+5 synced specs | Cấu trúc/cú pháp artifacts, không chạy AC |
| openspec schema validate intent-driven --json | Valid, không issues | Schema hiện hành |
| openspec doctor --json | Healthy | OpenSpec root/config |
| node --check scripts/check-process.mjs | Exit0 | Cú pháp checker |
| node scripts/check-process.mjs --report Docs/process/evidence/review-remediation-2026-12-02.json | Passed9/9, không issues | Links/active anchors/fences/encoding, ADR status,26-table owner/manifest/FK references, requirement/scenario/task IDs và tiến độ, skill guards, CLI checks |
| git -c core.autocrlf=false diff --check | Exit0 sau sửa | Tệp tracked không còn trailing whitespace/EOF blank lines |

Inventory hiện hành:53 requirements,110 scenarios đặc tả,180 tasks implementation ở trạng thái0/180;26 bảng vật lý theo manifest12+9+5. FK reference check chỉ kiểm tên bảng/cột trong blueprint, chưa chạy SQL. Năm ADR kỹ thuật mới vẫn Proposed; không có gate hoặc Accepted status được tạo từ việc checks xanh.

Self-review phát hiện quyền GET catalog/roster/patient cần tách khỏi quyền sửa để Lễ tân/Người khám/Leader dùng được màn hình đã giao; đã đồng bộ Backend matrix/routes và Frontend. Seed clinical ở DRAFT/inactive tới khi có tài khoản Medical Lead approve sau IAM020; không dùng approver giả. Planned claims cũ được released theo phase/bước để không khóa giả sau actual completion. Lượt đầu Git check với autocrlf=false trả exit1 do mixed CRLF/EOF; đã chuẩn hóa49 tệp active được kiểm tra (48 tệp thay đổi định dạng), giữ nguyên nội dung5 ADR lịch sử và archives, retest exit0. Không đổi kết quả lỗi đầu thành Passed.

Application build/unit/PG contention/migrations, browser/Mermaid rendering, XLSX read-back/export, scheduler simulation, performance/security runtime và PITR drills vẫn Not Run vì chưa triển khai ứng dụng. Bản sửa hoàn tất để chủ dự án review; không commit/push/branch/apply/archive/deploy trong phạm vi này.

## DOC-CHECKPOINT-20261202

Ngày ghi 02/12/2026, Asia/Bangkok. Nguồn: chủ dự án trực tiếp yêu cầu thực hiện toàn bộ bước 1–2 của câu trả lời trước (chốt tài liệu và commit local trên main); đồng thời nêu bước 3–4 sẽ review kỹ kiến trúc sau và phải dựa vào tài liệu kiến trúc E:/travel-agent, thích nghi với tech stack ClinicFlow. Đây là chỉ dẫn mới cho một checkpoint local, không tái dùng quyền commit baseline cũ như quyền vĩnh viễn.

| Trường | Quyết định và phạm vi |
| --- | --- |
| Loại record | Xác nhận baseline yêu cầu cho planning và ủy quyền checkpoint tài liệu |
| Người quyết định / nguồn | Chủ dự án trong thông điệp yêu cầu bước 1–2 của chat hiện tại; chưa suy timestamp chính xác của thông điệp |
| Bản được chốt | MVP-SCOPE-BASELINE-001 v1.1, DEC-PRODUCT-022..040 và stack DEC-TECH-001..003; 53 requirements/110 scenarios hiện hành, 180 tasks chưa triển khai |
| Yêu cầu sản phẩm | Confirmed cho mốc planning/checkpoint theo các quyết định đã ghi; không đổi nghiệp vụ trong lần chốt này |
| HLD/LLD và verification | Đưa bản hiện hành vào checkpoint để review; chi tiết kiến trúc, formula/profile NFR và readiness kỹ thuật vẫn theo status Proposed/In Review, không tự phê duyệt toàn bộ gate |
| G3 kiến trúc | In Review: chủ dự án giữ bước 3–4 để review kiến trúc; 5 ADR mới giữ Proposed, 4 Accepted và 1 Superseded lịch sử không đổi |
| G4 triển khai | On Hold theo chỉ dẫn người dùng, chờ review kiến trúc và quyền apply sau; không tự scaffold/cài dependencies/chạy migrations |
| G5–G7 / runtime | Not Started/Not Run; authoring checks không là build/tests/UAT/deployment |
| Git được phép | Một local commit trên main cho AGENTS.md, Docs, glossary, openspec và scripts/check-process.mjs, gồm các moves/archive/retired companions đã nằm trong mốc tài liệu; không push/merge/branch hoặc future commits |
| Revision identity | Parent 142388abe1abb97d69060fb0da39604dd92e3a46; input hashes nằm trong checkpoint check report; checkpoint là commit chứa record DOC-CHECKPOINT-20261202, tra bằng git log theo records.md sau commit |
| Ngoại lệ | Không tạo ngoại lệ bỏ gate; phạm vi triển khai/kiến trúc được giữ để review sau theo yêu cầu |

### ARCH-REFERENCE-20261202

Đã đọc architecture sources và đối chiếu code mẫu của E:/travel-agent, HEAD650bb0ea8972a25d2246a105017d67f091ea6eb5. [Reference inventory](evidence/planning-checkpoint-2026-12-02-reference.json) giữ SHA-256 của 15 source files, HEAD/status selected files và kiểm tra bảo toàn 4 original inputs; HEAD không thay cho hash working tree. Kho tham chiếu chỉ đọc; không đưa code, dependencies, seed data hoặc Git changes của travel-agent vào ClinicFlow.

Nguồn chính là project-structure.md, các phần Architecture/Repository/UseCase/Presentation/Testing trong clean-architecture-fastapi-ai-prompt-v2.md và openspec/config.yaml. Code repository/UoW/UseCase/DTO/mapper/router/bootstrap minh họa tương ứng. development.md còn MySQL/mock auth/paths cũ và diagrams.md là demo/lorem, không dùng làm baseline. [Backend mapping](../architecture/03-backend-lld.md#11-nen-tham-chieu-travel-agent-cho-buoc-34) nối nguồn với Domain/Application/Infrastructure/Presentation/Bootstrap, Express/Zod/pg và frontend React/Vite cùng test plan tương ứng. LLM/Redis/RAG/SQLAlchemy/Dishka trong kho mẫu không tự mở scope hoặc thay stack đã chốt.

### GIT-PLANNING-20261202

Checkpoint gồm các bản sửa tài liệu và công cụ kiểm tra đã chuẩn bị trong working tree; index ban đầu trống, branch main và Git identity đã được cấu hình. Không có non-sample commit hooks được quan sát. Git blob của HTML/DOCX/PDF/XLSX tại Docs/_archive/original-inputs khớp nguyên bản ở parent sau staging theo core.autocrlf=true hiện hành, vì vậy đây là di chuyển bảo toàn nội dung; không đổi cấu hình Git hoặc bytes file archive trên đĩa. Retired glossary companions bị loại theo chỉ dẫn cleanup đã có; không tạo companions mới. Ứng dụng/src vẫn chưa tồn tại; mọi task ứng dụng giữ unchecked.

Commit message dự kiến: docs: checkpoint ClinicFlow MVP planning and architecture review boundary. Định danh commit được báo trong kết quả Git/final sau khi thực hiện, không ghi một SHA tương lai vào record. Sau khi checkpoint này có mặt trên main, quyền commit một lần đã dùng; bước 3–4 và commit/push về sau vẫn cần chỉ dẫn tương ứng. Không coi việc proposal đã nằm trên main là owner đã duyệt G3/G4.

### CHECK-CHECKPOINT-20261202

Trạng thái: Passed trong phạm vi tài liệu/tooling local, ngày 02/12/2026. [Report checkpoint](evidence/planning-checkpoint-2026-12-02-checks.json) ghi lệnh, môi trường, parent revision và SHA-256 của đầu vào kiểm tra; không thay thế các report lịch sử của lượt sửa trước.

| Kiểm tra đã chạy | Actual result |
| --- | --- |
| openspec validate --all --strict --json --no-interactive | Passed 11/11: 6 changes và 5 synced specs |
| openspec schema validate intent-driven --json | Valid, không issues |
| openspec doctor --json | Healthy |
| node --check scripts/check-process.mjs | Exit 0 |
| node scripts/check-process.mjs --report Docs/process/evidence/planning-checkpoint-2026-12-02-checks.json | Passed 9/9, không issues |
| git -c core.autocrlf=false diff --check | Exit 0 |
| git diff --cached --check, loại hai thư mục archive khỏi phạm vi active | Exit 0 cho toàn bộ file active được stage |
| git diff --cached --check, gồm archive | Exit 2: giữ 15 vị trí whitespace lịch sử tại 4 file archive, không sửa nội dung nguồn để làm xanh check |

Staging/commit chỉ thực hiện sau khi kiểm tra active đạt và staged scope khớp phần được ủy quyền. [Lịch sử staged checks](evidence/planning-checkpoint-2026-12-02-git-checks.json) giữ lần staging với autocrlf=false làm lệch canonical HTML blob, lần diff dùng setting không đồng nhất, và kết quả cuối theo setting repository. Bốn original input Git blobs đã khớp parent; SHA-256 của 48 archive files trên đĩa không đổi. Whitespace lịch sử của archive được báo riêng; không đổi Failed thành Passed hoặc coi archive là tài liệu active.

Inventory vẫn 53 requirements, 110 scenarios, 0/180 tasks và 26 physical tables; 5 ADR kỹ thuật mới Proposed. Kết quả authoring không thay runtime Not Run hoặc quyết định G3/G4 còn chờ chủ dự án review.

## BUSINESS-REVIEW-20261202

| Trường | Nội dung |
| --- | --- |
| Loại / nguồn | Authoring phục vụ review nghiệp vụ: người dùng làm rõ cần business, luồng dữ liệu và chức năng cần thiết kế, sau đó yêu cầu tiếp tục |
| Ngày ghi / timezone | 02/12/2026, Asia/Bangkok; không suy timestamp chính xác của thông điệp người dùng |
| Bản chuẩn bị | BUSINESS-REVIEW-001 v1.0 tại [business-review-guide.md](../requirements/business-review-guide.md), theo parent ed206f1e0e8588e7ae4aea4c6accf75df4707a6f |
| Scope | Tổng hợp nguồn hiện hành thành hành trình, 2 sơ đồ nghiệp vụ, vai trò/quyền, dữ liệu, quy tắc 21/7/42, ngoại lệ, KPI/Excel và nhóm màn hình; thêm điều hướng ở Docs/README và baseline |
| Trạng thái | Sẵn sàng để chủ dự án review; BIZ-REV-01..13 đều Chờ review; không gán phản hồi Đồng ý/Approved cho chủ dự án |
| Chuẩn thuật ngữ | Dùng glossary/business.md hiện hành; không thêm thuật ngữ mới hoặc companion glossary reference |
| Thay đổi yêu cầu | Không thay nội dung rule/spec, 53 requirements/110 scenarios; tài liệu hướng dẫn không tự tạo requirement hoặc AC mới |
| Giới hạn quyền | Chỉ viết tài liệu local; không stage/commit/push hoặc mở bước triển khai ứng dụng; G3/G4 và ADR mới giữ trạng thái hiện hành |
| Người review tiếp | Chủ dự án góp ý theo mục 10 của hướng dẫn; thay đổi nghiệp vụ nếu có sẽ được ghi nguồn và cập nhật baseline/spec tương ứng |

### CHECK-BUSINESS-REVIEW-20261202

Trạng thái: Passed trong phạm vi authoring local, ngày 02/12/2026. [Report authoring](evidence/business-review-authoring-2026-12-02.json) giữ lệnh, môi trường, parent revision, input hashes và kết quả checks. Các report checkpoint trước được giữ nguyên.

| Kiểm tra đã chạy | Actual result |
| --- | --- |
| openspec validate --all --strict --json --no-interactive | Passed 11/11: 6 changes và 5 synced specs |
| openspec schema validate intent-driven --json | Valid, không issues |
| openspec doctor --json | Healthy |
| node scripts/check-process.mjs --report Docs/process/evidence/business-review-authoring-2026-12-02.json | Passed 9/9, không issues |

Self-review đối chiếu hướng dẫn với baseline, spec, thuật ngữ và phần quyền nghiệp vụ hiện hành: tách đúng buổi liệu trình/lần thực hiện/dòng Excel; điều kiện trống lịch trước continuity; 21/7 và 42; actor khác performer; nhập bù khác nguồn lực hiện tại. Hướng dẫn chứa 2 sơ đồ và 13 dòng góp ý Chờ review. Không đổi rule hoặc checkbox implementation trong OpenSpec; G3/G4 và 5 ADR mới giữ trạng thái cũ. Đây là self-review tài liệu, không reviewer độc lập hoặc UAT.

Application/SQL/Excel/runtime và render Mermaid vẫn Not Run trong phạm vi này. Chủ dự án review nghiệp vụ qua BIZ-REV-01..13; không suy Accepted/Approved hoặc quyền triển khai từ authoring checks xanh.

## BUSINESS-CONFIRM-20261202

| Trường | Nội dung |
| --- | --- |
| Loại quyết định | Xác nhận nội dung nghiệp vụ BUSINESS-REVIEW-001 v1.0 sau lượt tổng hợp/review |
| Người quyết định / nguồn | Chủ dự án trực tiếp xác nhận trong chat: “oke chốt như vậy nhé”, sau khi nhận hướng dẫn và danh sách BIZ-REV-01..13 |
| Ngày ghi / timezone | 02/12/2026, Asia/Bangkok; chưa có timestamp chính xác của thông điệp, không suy từ thời điểm ghi hồ sơ |
| Bản được xem xét | BUSINESS-REVIEW-001 v1.0 trước cập nhật trạng thái, SHA-256 bbb1b8d681eb5ed4cf400c23f2f274406e922452b714b4927af01d2f8b76401a; nội dung nguồn giữ theo [evidence xác nhận](evidence/business-confirmation-2026-12-02-source.json) |
| Phạm vi chốt | Luồng bệnh nhân và dữ liệu; vai trò/quyền nghiệp vụ; danh mục/nguồn lực; Đi làm/Nghỉ/bàn giao; availability trước continuity; giới hạn 21/7 và rà soát 42; thực hiện/vệ sinh/tính buổi; ngoại lệ, KPI/Excel và nhóm chức năng cần thiết kế |
| Kết quả | Confirmed về nghiệp vụ; BIZ-REV-01..13 chuyển từ Chờ review sang Đã chốt theo đặc tả trong hướng dẫn |
| Tác động | Đồng bộ trạng thái tại hướng dẫn, Docs/README và liên kết baseline. Giữ v1.0/v1.1 vì không thay nội dung quy tắc hoặc bổ sung requirement/AC |
| Bằng chứng bản trước | 75 input hashes khớp report authoring trước khi ghi nhận; report trước được bảo toàn, SHA-256 và reference hashes nằm trong evidence xác nhận |
| Ranh giới quyết định | Xác nhận hướng dẫn và phần business được trình bày; reference hashes chỉ định danh nguồn, không tự phê duyệt nguyên tài liệu tham chiếu. Không tự ghi Approved toàn bộ G2/NFR hoặc UAT/runtime |
| G3 / G4 | Kiến trúc vẫn In Review; triển khai vẫn On Hold chờ review kiến trúc; 5 ADR mới Proposed, không đổi Accepted/Superseded lịch sử |
| Quyền Git / ứng dụng | Xác nhận nghiệp vụ không mở quyền stage/commit/push/deploy, scaffold hoặc chạy ứng dụng; giữ local |
| Bước tiếp theo | Dùng bản nghiệp vụ đã chốt làm đầu vào review kiến trúc và thiết kế giao diện; kiến trúc tiếp tục đối chiếu E:/travel-agent theo chỉ dẫn đã có |
| Lịch sử thay đổi | Tiếp nối BUSINESS-REVIEW-20261202: trạng thái Chờ review ở hồ sơ authoring là lịch sử trước thông điệp xác nhận này |

### CHECK-BUSINESS-CONFIRM-20261202

Trạng thái: Passed trong phạm vi authoring local ngày 02/12/2026. [Report kiểm tra](evidence/business-confirmation-2026-12-02-checks.json) ghi command/môi trường/parent revision/input hashes cho bản cập nhật trạng thái; không thay report authoring trước.

| Kiểm tra đã chạy | Actual result |
| --- | --- |
| openspec validate --all --strict --json --no-interactive | Passed 11/11: 6 changes và 5 synced specs |
| openspec schema validate intent-driven --json | Valid, không issues |
| openspec doctor --json | Healthy |
| node scripts/check-process.mjs --report Docs/process/evidence/business-confirmation-2026-12-02-checks.json | Passed 9/9, không issues |

Nội dung rule/spec, kiến trúc và tasks implementation giữ nguyên; 13 mục chuyển trạng thái theo nguồn xác nhận của người dùng. Việc checks xanh chỉ chứng minh tính toàn vẹn tài liệu trong phạm vi checker, không là nguồn của quyết định chốt nghiệp vụ. Runtime/SQL/Excel/render Mermaid vẫn Not Run.

## ARCH-REVIEW-Q01-20261202

| Trường | Nội dung |
| --- | --- |
| Quyết định | Cloud VPS primary; mất Internet tại phòng khám dùng giấy dự phòng, nhập bù sau khi kết nối phục hồi |
| Câu hỏi / lựa chọn | Câu 1: mất Internet bên ngoài nhưng PC/LAN vẫn hoạt động. A: giấy/nhập bù với Cloud primary; B: ứng dụng tiếp tục đầy đủ trong LAN |
| Người quyết định / nguồn | Chủ dự án trả lời trực tiếp “A nhé” trong cuộc phỏng vấn kiến trúc |
| Ngày ghi / timezone | 02/12/2026, Asia/Bangkok; không suy timestamp chính xác của thông điệp |
| ADR | [OC-06 ADR-0002](../../openspec/changes/harden-security-rbac-reporting-and-ops/adr/0002-cloud-primary-and-paper-fallback.md), Accepted trong phạm vi lựa chọn A |
| Hệ quả thiết kế | UI mất kết nối/stale và khóa ghi cần máy chủ; không yêu cầu queue ghi offline hoặc LAN tự tiếp quản. Reconnect lấy snapshot, đối chiếu lệnh mất response và nhập bù có kiểm soát theo contract hiện hành |
| Tài liệu đồng bộ | HLD2.2, Frontend7, openspec/config.yaml và ADR/index OC-06 |
| Trạng thái còn lại | G3 vẫn In Review, G4 vẫn On Hold; năm ADR transaction/capacity/reservations/SSE/PITR còn Proposed; các mục NFR khác chưa được chốt từ câu trả lời này |
| Hình thức phỏng vấn tiếp | Người dùng yêu cầu mỗi lượt 5–10 câu để trả lời một lần; áp dụng thay cách hỏi một câu/lượt của skill grill-me |
| Giới hạn quyền | Ghi nhận thiết kế local; không stage/commit/push/implement/deploy hoặc chạy ứng dụng |

### CHECK-ARCH-REVIEW-Q01-20261202

Passed trong phạm vi authoring local ngày 02/12/2026: openspec validate --all --strict --json --no-interactive đạt 11/11; openspec schema validate intent-driven --json hợp lệ; openspec doctor --json healthy; node scripts/check-process.mjs --report Docs/process/evidence/architecture-review-q01-2026-12-02.json đạt 9/9. [Report kiểm tra](evidence/architecture-review-q01-2026-12-02.json) giữ command/môi trường/parent revision/input hashes và kết quả; không thay report business/checkpoint trước. Runtime vẫn Not Run.

## ARCH-REVIEW-Q02-Q08-20261202

Ngày ghi 02/12/2026, Asia/Bangkok; người quyết định là chủ dự án trong cuộc phỏng vấn này. Nguồn trực tiếp: thông điệp “2. A”, sau đó “3. A / 4. A / 5. A / 6. A”; câu 7 hỏi có cần thiết không; câu 8 yêu cầu “Lưu toàn bộ dữ liệu của khách hàng không giới hạn ngày tháng có bao nhiêu lưu bấy nhiêu”. Không suy timestamp chính xác của từng thông điệp.

| Câu | Trạng thái | Nội dung ghi nhận |
| --- | --- | --- |
| 2A | Confirmed | Cho phép bảo trì/cập nhật khoảng 5–10 phút ngoài giờ, có kế hoạch/thông báo; không phải quyền deploy hiện tại |
| 3A | Confirmed | Mốc thiết kế/kiểm thử 20 thiết bị đồng thời, không là giới hạn cứng, không phê duyệt toàn bộ profile/latency |
| 4A | Confirmed target | Khi phải phục hồi sau lỗi nặng VPS/CSDL, chấp nhận RPO<=15 phút; chưa là proof phục hồi hoặc chấp thuận toàn bộ cơ chế backup |
| 5A | Confirmed target | RTO<=30 phút từ bắt đầu khôi phục; chưa chốt phạm vi trực/độ trễ phát hiện và phản hồi sự cố |
| 6A | Confirmed | Tài khoản có nhiều phiên PC/Mobile, quản lý/thu hồi từng phiên; không tự đăng xuất phiên cũ khi login mới |
| 7 | Pending | Chủ dự án hỏi “Tôi thấy điều này có cần thiết không?”; chưa chọn absolute/idle timeout. 10h/30m vẫn là đề xuất |
| 8 — dữ liệu khách hàng | Confirmed | Giữ toàn bộ dữ liệu khách hàng thuộc phạm vi MVP mà không tự xóa theo ngày tháng; không tự mở rộng loại dữ liệu thu thập |
| 8b — bản backup | Pending clarification | Câu trả lời về hồ sơ không xác định thời hạn giữ từng bản backup. PITR30 ngày/bản tháng12 tháng vẫn Proposed, không tự đổi thành lưu mọi backup vĩnh viễn |

Phiên đăng nhập khác buổi điều trị và tuổi dữ liệu. Hết hạn login yêu cầu xác thực lại, không tự dừng treatment_session hoặc xóa hồ sơ. Tham khảo [OWASP Session Management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) để giải thích idle/absolute expiry; đây không là nguồn quyết định cho mốc 10h/30m của dự án.

Đã tạo [ADR-0003 bảo trì](../../openspec/changes/harden-security-rbac-reporting-and-ops/adr/0003-planned-maintenance-window.md), [ADR-0004 nhiều phiên](../../openspec/changes/harden-security-rbac-reporting-and-ops/adr/0004-concurrent-login-sessions.md), [ADR-0005 giữ lịch sử](../../openspec/changes/harden-security-rbac-reporting-and-ops/adr/0005-preserve-patient-history-without-age-expiry.md), Accepted đúng phạm vi lựa chọn. Các con số tải/RPO/RTO là quality targets, ghi tại verification contracts; ADR-0001 PITR vẫn Proposed. HLD/DB/Backend, config và ADR index được đồng bộ; không đổi 26-table manifest hoặc DDL thực thi.

G3 vẫn In Review, G4 vẫn On Hold; năm ADR transaction/capacity/reservations/SSE/PITR còn Proposed. Functional/PG/Excel/performance/security/recovery/maintenance tests vẫn Not Run, mọi task implementation giữ unchecked. Thời gian backup/restore và đáp ứng tải phải đo lại khi dữ liệu tăng, không suy mục tiêu RPO thành dữ liệu tự xóa sau 15 phút hoặc dataset mẫu thành số khách tối đa. Giữ local, không stage/commit/push/implement/deploy. Hỏi tiếp theo nhóm 5–10 câu như người dùng yêu cầu.

### CHECK-ARCH-REVIEW-Q02-Q08-20261202

Passed trong phạm vi authoring local ngày 02/12/2026: openspec validate --all --strict --json --no-interactive đạt 11/11; openspec schema validate intent-driven --json hợp lệ; openspec doctor --json healthy; node scripts/check-process.mjs --report Docs/process/evidence/architecture-review-q02-q08-2026-12-02.json đạt 9/9. [Report kiểm tra](evidence/architecture-review-q02-q08-2026-12-02.json) giữ command/môi trường/parent revision/input hashes và kết quả; các report checkpoint/business/câu 1 được bảo toàn.

Self-review tách rõ mục tiêu được chọn khỏi runtime Passed, chính sách lưu dữ liệu khỏi backup retention, phiên đăng nhập khỏi buổi điều trị. Chỉ các lựa chọn 2A–6A và yêu cầu giữ dữ liệu đã được xác nhận; không gán đáp án cho câu 7 hoặc 8b. Không đổi 26-table manifest, không chạy ứng dụng hoặc đổi checkbox implementation.

## ARCH-REVIEW-Q07-Q11-20261202

Ngày ghi 02/12/2026, Asia/Bangkok. Nguồn: chủ dự án trả lời “7. A / 8. B / 9. A / 10. A / 11. A” cho bảng làm rõ 7/8b và các câu 9–11; “8. B” được đối chiếu với lựa chọn 8bB trong bảng ngay trước. Không suy timestamp chính xác của thông điệp.

| Câu | Quyết định đã xác nhận | Giới hạn/phần còn mở |
| --- | --- | --- |
| 7A | Absolute10h/idle30m; phiên hết hạn yêu cầu đăng nhập lại | Không dừng buổi điều trị/xóa hồ sơ; thiết kế activity/heartbeat cần kiểm chứng |
| 8bB | Giữ mọi bản backup đã tạo không tự hết hạn theo tuổi | Khác chính sách giữ hồ sơ; cần storage/key/catalog/compatibility; cơ chế PITR và nhà cung cấp chưa được duyệt toàn bộ |
| 9A | Có người trực xử lý trong thời gian phòng khám vận hành thực tế | Không hứa human24/7; RTO30m tính từ bắt đầu khôi phục, chưa gộp thời gian chờ phản hồi |
| 10A | Giám sát ngoài VPS, Email + Dashboard khi App truy cập được | Chưa có nhà cung cấp/người nhận/SMTP/probe cadence/escalation; không gửi email thật trong lượt thiết kế |
| 11A | Owner/Admin cấp hoặc reset mật khẩu tạm, bắt người dùng đổi lại | Chưa chọn thời hạn sử dụng mật khẩu tạm; không bật self-service reset qua email |

Các quyết định được ghi riêng tại [ADR-0006 retention backup](../../openspec/changes/harden-security-rbac-reporting-and-ops/adr/0006-retain-all-created-backups.md), [ADR-0007 timeout](../../openspec/changes/harden-security-rbac-reporting-and-ops/adr/0007-server-enforced-login-expiry.md), [ADR-0008 credential](../../openspec/changes/harden-security-rbac-reporting-and-ops/adr/0008-admin-issued-temporary-credentials.md) và [ADR-0009 monitoring](../../openspec/changes/harden-security-rbac-reporting-and-ops/adr/0009-independent-monitoring-and-email-alerts.md), Accepted theo lựa chọn đã trả lời. Các trạng thái Pending tại record lượt trước là lịch sử trước thông điệp này; không xóa lịch sử đó.

Tác động thiết kế: cập nhật HLD/container ngoài VPS, DB blueprint trong 26 bảng hiện có, Auth/Frontend, verification contracts, OpenSpec SEC/OPS scenarios và tasks. Mật khẩu tạm/secret không vào audit/log/idempotency cache; phiên bắt đổi mật khẩu chưa đọc dữ liệu nghiệp vụ. Sau reset/đổi mật khẩu cần kiểm thu hồi phiên cũ; prototype activity/temporary-password TTL cần review/kiểm chứng trước apply. Việc bổ sung scenario/task là kế hoạch, không đổi checkbox sang Done.

G3 vẫn In Review, G4 vẫn On Hold. Năm ADR transaction/capacity/reservations/SSE/PITR còn Proposed, không coi việc chọn backup forever là chấp thuận cơ chế PITR. Giữ local; không stage/commit/push, triển khai ứng dụng, gửi mail hoặc kết nối dịch vụ thật.

### CHECK-ARCH-REVIEW-Q07-Q11-20261202

Passed trong phạm vi authoring local ngày 02/12/2026. OpenSpec strict đạt 11/11; schema intent-driven valid; doctor healthy; node scripts/check-process.mjs --report Docs/process/evidence/architecture-review-q07-q11-2026-12-02.json đạt 9/9. [Report hiện hành](evidence/architecture-review-q07-q11-2026-12-02.json) giữ command/môi trường/parent revision/input hashes và actual result.

[Lần đầu chưa đạt](evidence/architecture-review-q07-q11-2026-12-02-initial.json) được bảo toàn: strict trả exit1 do hai requirement SEC-01/OPS-02 dài hơn500 ký tự. Đã tách SEC-05 (mật khẩu tạm) và OPS-04 (retention) khỏi session/recovery, chuyển các ví dụ mới về nhóm tương ứng rồi retest đạt; không đổi kết quả lỗi đầu thành Passed.

Inventory hiện hành: 56 requirements, 118 scenarios, 0/190 tasks implementation (OC-06:0/45); 26 bảng vật lý vẫn12+9+5. Bổ sung SEC-05, OPS-03, OPS-04 và 8 scenarios/10 task mới theo quyết định của chủ dự án; chỉ các bản kế hoạch được cập nhật, không có code đã chạy.

Self-review kiểm ranh giới external monitor ngoài VPS/ba module trong App, session expiry tách hoạt động nền, phiên bắt đổi không truy cập bệnh nhân, không cache secret credential, backup archive khác WAL làm việc và key/metadata cần cho recovery. Thêm thuật ngữ UserSession vào glossary kỹ thuật, không tạo companion files. Năm ADR transaction/capacity/reservations/SSE/PITR còn Proposed; TTL mật khẩu tạm và vendor/recipient/cadence/escalation vẫn mở. Runtime/DDL/email delivery/Mermaid render vẫn Not Run.

## ARCH-REVIEW-Q12-Q27-20261203

Ngày ghi 03/12/2026, Asia/Bangkok. Chủ dự án là người quyết định. Nguồn: thông điệp “12A, 13A, 14B, 15A, 16A, 17A, 18A, 19A, 20A” kèm yêu cầu ngừng nhận trước cuối ca20 phút và dự báo khả năng nhận thêm; sau ví dụ hai lệnh cùng đọc tải2/3, chủ dự án chọn **14A**. Trả lời làm rõ: **21A, 22A, 23A, 24A, 25B, 26A, 27A**. Không suy timestamp chính xác của thông điệp; các Pending/Proposed tại record trước là lịch sử.

| Câu | Quyết định đã chốt | Phạm vi và tác động |
| --- | --- | --- |
| 12A | Mật khẩu tạm có hạn24 giờ, bắt đổi lần đầu | Tính từ lúc cấp/reset bằng server time; cả phiên hạn chế cũng không vượt temp expiry; quá hạn phải cấp lại |
| 13A | Ghi clinical/resource/audit/idempotency trong một ACID transaction qua opaque context và module-scoped public ports | Chấp thuận OC-01 ADR-0004, không mở global repositories hoặc lộ pg/HTTP vào core |
| 14B → 14A | Sau minh họa, chốt khóa hàng employee và đọc/kiểm lại tải trong transaction | Chấp thuận OC-04 ADR-0003; hai lệnh tranh slot monitor cuối không cùng nhận vượt3/3 |
| 15A | PLANNED hữu hạn tách ACTUAL giữ đến xác nhận | Chấp thuận OC-04 ADR-0004; ETA/đồng hồ không cấp quyền dùng nguồn lực thật |
| 16A | Reporting đọc public readers/DTO trên snapshot read-only nhất quán | Bổ sung OC-01 ADR-0004, không SQL vào internals module khác |
| 17A | CPU scheduling/simulation chạy qua worker giới hạn ngân sách/cancel | OC-04 ADR-0005; Application dùng port, worker API nằm Infrastructure; số worker/ngân sách cần đo |
| 18A | SSE invalidation tối thiểu + durable revision + snapshot/refetch đã xác thực | Chấp thuận OC-05 ADR-0001, không giả event memory là durable replay |
| 19A | Physical base + continuous encrypted off-host WAL/PITR và logical dump riêng | Chấp thuận OC-06 ADR-0001; vẫn cần drill, không ghi RPO/RTO đã đạt |
| 20A | Sau restore phải đối chiếu giường/máy/nhân viên và phần lịch sử có thể thiếu trước nhận/phân bổ mới | OC-06 ADR-0010; trạng thái OPEN/READY trong backup không chứng minh thực tế hiện tại |
| 21A | Chỉ xếp kế hoạch kịp điều trị, đệm và vệ sinh trong ca | Điều phối xử lý người còn chờ không kịp sang ca khác/hẹn lại; đã bắt đầu tiếp tục an toàn |
| 22A | Tách đang chờ, có phương án kịp, chưa có phương án kịp, nhận mới thêm | Dữ liệu chưa đủ hiển thị riêng, không biến N/A thành0 hoặc giấu queue |
| 23A | Điều phối chọn gói/cơ cấu gói và tỷ lệ cần khám đầu | Hiển thị giả định; không thay y lệnh bệnh nhân thật hoặc khẳng định tối ưu toàn cục khi chưa chứng minh |
| 24A | Dự báo0 trước cutoff chỉ cảnh báo | Không tự đóng nhận sớm từ ước tính; kiểm điều kiện thực tế khi xếp |
| 25B | Owner/Admin/Leader duyệt gia hạn nhận có lý do và thời hạn | Không tự kéo dài giờ kết thúc ca, không vượt PAUSED/recovery/clinical/resource guards |
| 26A | Người có quyền mở thủ công từng ca | Đồng hồ chỉ ngừng nhận ở cutoff; không tự mở ca sau hoặc đổi duty |
| 27A | RTO<=30m tính tới phục hồi, đối chiếu xong và có thể vận hành an toàn | Từ bắt đầu khôi phục, gồm thời gian đối chiếu; không dừng đồng hồ ở DB ping/app smoke |

### DEC-PRODUCT-041 — Giờ nhận theo ca và gia hạn có kiểm soát

Mặc định ngừng nhận20 phút trước hết ca: 11:10 khi ca sáng kết thúc11:30, 16:40 nếu ca cuối kết thúc17:00. Cấu hình có phiên bản; mở từng ca thủ công. Gia hạn theo25B chỉ thay hạn nhận, không đổi giờ kết thúc ca. Kế hoạch mới đủ điều trị/đệm/vệ sinh trong ca theo21A, việc đã bắt đầu không auto-stop. Quyết định này **thay phần không rào chắn giờ nhận của DEC-PRODUCT-031** và ví dụ cũ DSP-08-S1; không thay attendance thủ công hoặc an toàn ACTUAL holds. Baseline v1.2 và [SHIFT-CAPACITY-001](../requirements/shift-intake-and-capacity-forecast.md) là nguồn hiện hành.

### DEC-PRODUCT-042 — Dự báo khả năng nhận thêm cuối ca

Theo22A–24A, dự báo read-only theo profile gói/cơ cấu và tỷ lệ khám đầu, tới toàn bộ giờ kết thúc ca; tách queue có thể phục vụ khỏi khách nhận mới thêm. Bảo vệ công việc hiện có; expose giả định/độ mới/phần thiếu dữ liệu. Dự báo0 trước cutoff chỉ cảnh báo, không đóng quầy; sau cutoff không gia hạn thì nhận mới thêm0 vì gate. Không viết reservation, không thêm KPI thứ12 hoặc giả chứng minh tối ưu.

Tác động: baseline v1.2, business guide v1.1, verification, HLD/LLDs, glossary và sáu change được đồng bộ. BIZ-REV-14/15 ghi nhận phần hành vi bổ sung theo nguồn trên; xác nhận BUSINESS-REVIEW-001 v1.0 ngày02/12 vẫn được bảo toàn riêng. Năm ADR từng Proposed nay Accepted theo câu13/14/15/18/19; ADR mới ghi nhận17A,041/042 và20A/27A. Các lựa chọn implementation như field JSON/snapshot, recovery epoch chống stale replay, API path và worker budget là blueprint để review, không gán thành câu trả lời riêng của chủ dự án.

G3 toàn bộ vẫn In Review, G4 On Hold. Không thêm bảng ngoài manifest26, không có task implementation Done. Không stage/commit/push/apply/deploy, không chạy ứng dụng/DB/restore hoặc gửi email. Runtime AC/NFR, DDL, UI và recovery drill vẫn Not Run. Kết quả kiểm tra authoring sẽ ghi sau khi thực thi checker, không lấy các mục tiêu được chọn làm bằng chứng đã đạt.

### CHECK-ARCH-REVIEW-Q12-Q27-20261203

Kiểm tra authoring local ngày03/12/2026 đạt9/9: OpenSpec strict11/11; schema intent-driven valid; doctor healthy; integrity links/anchors/fences, ADR/index, manifest26 và stable requirement/scenario/task IDs đều Passed. Lệnh `node scripts/check-process.mjs --report Docs/process/evidence/architecture-review-q12-q27-and-shift-cutoff-2026-12-03.json` ghi [report của lượt này](evidence/architecture-review-q12-q27-and-shift-cutoff-2026-12-03.json), parent revision, môi trường và SHA-256 từng đầu vào. Report được làm mới sau cập nhật hồ sơ để gắn đúng working-tree inputs; report các lượt trước giữ nguyên.

Inventory: **62 requirements,148 scenarios,0/217 tasks implementation** (OC-01:20, OC-02:35, OC-03:34, OC-04:43, OC-05:34, OC-06:51); tăng6 requirements/30 scenarios/27 tasks từ lượt trước. 26 bảng vẫn12+9+5; các fields ca/epoch/recovery nằm trong bảng hiện có. Năm ADR nền chuyển Accepted theo nguồn đã chọn, bốn ADR mới ghi nhận ca/worker/forecast/recovery review; không đánh implementation Done từ việc hoàn thiện artifact.

Self-review riêng đã đối chiếu rule041 thay031 và ví dụ cũ DSP-08-S1, cutoff kiểm sau chờ khóa, gia hạn không đổi shiftEnd, thời gian forecast đầy đủ khác online horizon120m, queue trước additional demand, unknown/best-found không giả0/optimum. Recovery gate kiểm theo loại command để không chặn complete/closeout/cleanup an toàn; restored state/revision/session không tự cấp quyền vận hành, epoch/marker là blueprint được nêu rõ. `git diff --check` đạt; index rỗng, HEAD giữ ed206f1e0e8588e7ae4aea4c6accf75df4707a6f và chưa có src. Runtime/DB/worker/SSE/UI/Excel/restore/email vẫn Not Run; G3 In Review/G4 On Hold.

## ARCH-REVIEW-Q28-Q33-20261216

Ngày ghi 16/12/2026, Asia/Bangkok. Chủ dự án trả lời trực tiếp “28. Admin vận hành”, 29B, 30B, 31A, 32B và 33B. Phạm vi là vận hành OC-06 và tiêu chí kiểm chứng. Các lựa chọn này không thay quy tắc xếp lịch hoặc quyền chuyên môn.

| Câu | Lựa chọn đã chốt | Dùng để làm gì |
| --- | --- | --- |
| 28 | Admin vận hành nhận email đầu tiên về sự cố, sao lưu và dung lượng | Xác định đầu mối xử lý. Người dự phòng nhận khi chuyển cấp theo câu 30 |
| 29B | Kiểm tra dịch vụ mỗi 30 giây, cảnh báo khi lỗi liên tục đủ 3 phút | Tránh báo động khi kết nối gián đoạn ngắn. Kiểm tra thành công bắt đầu lại việc đếm thời gian lỗi |
| 30B | Nếu chưa ai xác nhận nhận việc, nhắc sau 15 phút và báo người dự phòng sau 30 phút | Tách việc nhận xử lý khỏi việc khắc phục xong. Khi đã xác nhận thì dừng nhắc nhận việc |
| 31A | Vẫn theo dõi trong bảo trì đã thông báo và có hạn. Chỉ tạm ngưng email cho gián đoạn dự kiến, hết hạn mà còn lỗi thì cảnh báo | Vẫn cảnh báo riêng khi sao lưu lỗi hoặc mất dữ liệu |
| 32B | Chỉ Owner giữ khóa giải mã bản sao lưu ngoài VPS | Admin vận hành và người dự phòng không tự có quyền giữ khóa. Việc phục hồi phụ thuộc khả năng cung cấp khóa của Owner |
| 33B | Diễn tập phục hồi hằng quý trên môi trường tách biệt và sau thay đổi lớn về cấu trúc cơ sở dữ liệu hoặc sao lưu | Kiểm khả năng giải mã, phục hồi và đối chiếu thực tế đến khi vận hành an toàn theo câu 27A |

Quy ước thiết kế để kiểm thử câu 30 là tính cả hai mốc từ cảnh báo đầu tiên của cùng sự cố. Ví dụ, nếu phát cảnh báo lúc 09:03 thì nhắc lúc 09:18 và chuyển cấp lúc 09:33 nếu chưa có ai nhận xử lý. Các mốc này tách biệt với RTO 30 phút tính từ lúc bắt đầu khôi phục. Khi diễn tập, ghi riêng thời gian chờ Owner cung cấp khóa và tính phần chờ sau khi bắt đầu khôi phục vào RTO.

**Câu 34 chưa có lựa chọn.** Quy mô kiểm thử 20 thiết bị đã chốt ở câu 3. Ngưỡng p95 cho mở/tìm dữ liệu, gợi ý và dự báo cuối ca vẫn là đề xuất. Nhà cung cấp giám sát, địa chỉ email và danh tính người dự phòng chưa được chỉ định.

Đối chiếu [hợp đồng kiểm chứng](../requirements/verification-contracts.md#52-cảnh-báo-và-diễn-tập-phục-hồi) và [đặc tả OC-06](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md). Chỉ cập nhật tài liệu. G3 In Review, G4 On Hold. Gửi email, cấu hình dịch vụ, diễn tập khôi phục và đo tốc độ vẫn Not Run.

Phạm vi review sau khi chủ dự án hỏi về mức độ cần thiết của các chi tiết này được làm rõ trong [thiết kế OC-06](../../openspec/changes/harden-security-rbac-reporting-and-ops/design.md). Các lựa chọn 28–33 là đầu vào cấu hình vận hành và diễn tập. Câu 34 có thể để đến lúc kiểm thử hiệu năng. Không dùng các câu hỏi này làm điều kiện khởi động OC-01 và không suy ra yêu cầu xây hệ thống quản lý sự cố riêng.

### CHECK-ARCH-REVIEW-Q28-Q33-20261216

[Báo cáo kiểm tra tài liệu](evidence/architecture-review-q28-q33-2026-12-16.json) ghi 9/9 kiểm tra đạt, gồm OpenSpec strict 11/11, schema intent-driven và doctor. Sáu gói có 63 yêu cầu, 156 tình huống và 0/219 tác vụ triển khai hoàn thành. Lần gọi ban đầu không khởi chạy được bộ kiểm tra vì môi trường giới hạn không đọc được OpenSpec trong thư mục npm của người dùng. Chạy lại với quyền truy cập công cụ đã cài cho kết quả trên. Các kiểm tra này chỉ đánh giá tài liệu và cấu trúc đặc tả.

## BUSINESS-REVIEW-Q35-Q42-20261216

Ngày 16/12/2026, chủ dự án yêu cầu đồng bộ tài liệu và đặc tả theo 35A, 36B, 37C, 38C, 39A, 40A, 41A, 42A. Riêng 40A xác nhận việc dọn đã nằm trong khoảng 1–2 phút. Các quyết định sau có hiệu lực cho MVP. Giữ nguyên bản ghi cũ để truy vết.

| Quyết định | Nội dung đã chọn | Phần cập nhật và yêu cầu liên quan |
|---|---|---|
| DEC-PRODUCT-043 · 35A | Giữ định mức ban đầu 5/20/2 phút cho Điện châm, 15 cho Cứu, 20 cho Xoa bóp. Hiệu chỉnh theo phiên bản sau quan sát. | Làm rõ 024, CAT-04 |
| DEC-PRODUCT-044 · 36B | Phụ trách chuyên môn đặt trần giám sát riêng cho từng nhân viên. | Thay trần chung mặc định 3 ở 025, CAT-03/05, DSP-09 |
| DEC-PRODUCT-045 · 37C | Ưu tiên người chờ lâu nhất có thể phục vụ. Chỉ vượt vì chưa đủ điều kiện hoặc ngoại lệ được xác nhận có lý do. | Thay thứ tự tối ưu số lượt trước ở D-OBJ-01, DSP-13, SIM-05. Giữ quy tắc chọn nhân viên 037. |
| DEC-PRODUCT-046 · 38C | Nhắc Leader khi bị vượt ít nhất 2 lượt hoặc chờ từ 30 phút, tùy mốc đến trước. | DSP-14, EXE-01 |
| DEC-PRODUCT-047 · 39A | Leader xác nhận tạm vắng trước khi dùng giường, nhả tài nguyên, giữ cùng lượt và mốc chờ để xét lại khi trở về. | Bổ sung 032, INT-09, RPT-01 |
| DEC-PRODUCT-048 · 40A | Nhân viên vừa làm dọn trong đệm 1 phút giữa hai thủ thuật hoặc tối thiểu 2 phút giữa bệnh nhân. Không cộng hai lần. | Làm rõ 027 và dự báo 042, DSP-04/11/12, EXE-03, SIM-03 |
| DEC-PRODUCT-049 · 41A | Mặc định FIXED, chỉ đảo trong giới hạn chỉ định cho phép. Điều kiện Scenario B giữ riêng. | Giới hạn quyền chọn thứ tự ở 030, INT-03, DSP-03 |
| DEC-PRODUCT-050 · 42A | Sự cố thiếu máy thay, giường không dùng được hoặc mất người giám sát phải báo Leader và phụ trách chuyên môn. Chỉ chuyển giường do sự cố khi đã có xác nhận chuyên môn và bàn giao hợp lệ. | Bổ sung ngoại lệ giữ cùng giường, EXE-04/07, SEC-02, RPT-02 |

**Quy ước thiết kế cần đối chiếu khi review** gồm mốc vào hàng chờ giường, phân thứ tự trùng giờ bằng visitId, tính một lần trên mỗi cặp lượt khi chốt, loại thời gian vắng khỏi cơ hội phân công nhưng bảo toàn thời gian chờ gốc, dùng người hoàn tất bước trực tiếp cuối làm người dọn. Trần chưa duyệt chặn giao giám sát mới. Phân quyền chi tiết, trạng thái, API và cấu trúc lưu trữ vẫn là thiết kế đang review.

[Danh mục 78 quy tắc](../requirements/business-rules.md) giữ mã gốc 001–076 và thêm 077–078. [Hướng dẫn nghiệp vụ](../requirements/business-review-guide.md), [baseline v1.3](../requirements/mvp-scope-baseline-v1.md), [dự báo](../requirements/shift-intake-and-capacity-forecast.md), [nghiệm thu](../requirements/verification-contracts.md) và OC-02..06 cùng áp dụng. OC-01 giữ phạm vi nền. Sáu gói có 67 yêu cầu, 182 tình huống và 0/219 tác vụ triển khai hoàn thành.

Giữ nguyên báo cáo kiểm toán và CSV ngày 16/12 như ảnh chụp trước thay đổi. Chưa có đo đạc AS-IS, mức giám sát thực được duyệt hoặc kết quả chạy ứng dụng. Không tự đóng phát hiện kiểm toán, tăng điểm sẵn sàng, trả lời thay câu 34 hay phê duyệt G3/G4.

### CHECK-BUSINESS-REVIEW-Q35-Q42-20261216

[Kết quả kiểm tra tài liệu và OpenSpec](evidence/business-review-q35-q42-2026-12-16.json) ghi 9/9 mục đạt, gồm kiểm tra liên kết, 26 bảng, truy vết yêu cầu, schema intent-driven, OpenSpec strict 11/11 và doctor. Báo cáo lưu SHA-256 của 90 đầu vào. Đối chiếu với danh mục 199 tệp trước cập nhật cho thấy 35 tệp thay đổi trong phạm vi tài liệu, hướng dẫn và đặc tả. Danh mục quy tắc hiện hành và báo cáo kiểm tra là hai tệp bổ sung. Không có kết quả kiểm thử ứng dụng.

## LOCAL-WINDOWS-20261216

Ngày 16/12/2026, chủ dự án chỉ định `E:\Smart Weighbridge & Business Management System` và chọn mô hình cài, sử dụng duy nhất trên một máy Windows. Đã đối chiếu tài liệu, cấu hình đóng gói, trình cài, mã khởi động, lưu trữ, kiểm tra bản sao và kiểm tra bộ cài trong `apps/scale-agent`. Kiến trúc năm tầng tiếp tục theo `E:\travel-agent`. [Bản đồ áp dụng](../architecture/05-windows-standalone.md) tách quyết định của khách với phương án kỹ thuật.

| Phạm vi | Quyết định |
|---|---|
| Nơi chạy | [OC-06 ADR-0012](../../openspec/changes/harden-security-rbac-reporting-and-ops/adr/0012-windows-standalone.md) thay ADR-0002 và phần VPS của câu 1. Electron mở React, Node.js và Express nội bộ, PostgreSQL 18 cục bộ. Không dùng SQLite, máy chủ LAN hoặc đồng bộ dữ liệu hoạt động với VPS. |
| Giao diện | Thay kênh cá nhân của DEC-PRODUCT-035. Chỉ dùng màn hình trung tâm. Không có /my-tasks, API cá nhân hoặc vai trò đăng nhập KTV trên bản Windows. Giữ phân công, tải, kỹ năng và báo cáo theo người thực hiện. EXE-05 và BR-061 được sửa tại chỗ để kiểm điều kiện này. Mốc 20 thiết bị trước đây chỉ còn dùng làm tải thử tổng hợp. |
| Sao lưu | [OC-06 ADR-0013](../../openspec/changes/harden-security-rbac-reporting-and-ops/adr/0013-local-backups-s3-and-alerts.md) bổ sung bản tại máy lúc 00:00 mỗi ngày, tối thiểu hai phiên bản, tự gửi qua API đến một đích S3. Giữ WAL liên tục, không tự xóa bản cũ, Owner giữ khóa và đối chiếu sau phục hồi. |
| Cảnh báo | Tại máy là chính, chỉ gửi email khi bật và có mạng, thay quy định kênh bắt buộc tại ADR-0009. Giữ thời gian nhắc và chuyển cấp, không cam kết thông báo ngay khi máy tắt. |

Giả định thiết kế gồm bản cài x64, PostgreSQL như dịch vụ Windows riêng, tác vụ nền không cần Electron, múi giờ Việt Nam, chạy bù khi bỏ lỡ, xác minh bản mã S3 và báo mốc phục hồi theo từng nơi. Giữ các bản logic trong ngày của thiết kế trước với vai trò bổ sung. Chưa có thông số máy, tài khoản dịch vụ, bucket hoặc cấu hình email thật. Không sao chép dữ liệu, khóa hay nghiệp vụ trạm cân.

Sáu change hiện hành có 70 yêu cầu, 197 tình huống và 0/228 tác vụ triển khai hoàn thành. Chưa có ứng dụng, bộ cài, dịch vụ Windows, tác vụ sao lưu hay hoạt động gửi dữ liệu. Thiết kế kỹ thuật tổng thể vẫn chờ review G3/G4.

### CHECK-LOCAL-WINDOWS-20261216

Kết quả cuối nằm tại `Docs/process/evidence/windows-standalone-2026-12-16-final.json`, gồm kiểm tra schema, OpenSpec strict, doctor, nội dung ADR, liên kết và cấu trúc tài liệu. Đã sửa liên kết tới tiêu đề Mobile cũ trong ADR-0002. [Lần xuất đầu](evidence/windows-standalone-2026-12-16.json) báo thiếu chính tệp kết quả vì kiểm tra liên kết diễn ra trước khi tệp được tạo. Báo cáo cuối dùng đường dẫn văn bản để không phụ thuộc tệp chưa sinh. Các kiểm tra này không chứng minh đã tạo bộ cài hoặc đã phục hồi thành công.

### WINDOWS-SERVICE-TASK-SCHEDULER-20261216

Ngày 16/12/2026, chủ dự án chốt hai lựa chọn triển khai trong [thiết kế Windows một máy](../architecture/05-windows-standalone.md). Hai lựa chọn này thay phần giả định tương ứng của LOCAL-WINDOWS-20261216.

| Thành phần | Quyết định | Kiểm chứng dự kiến |
|---|---|---|
| [ADR-0012](../../openspec/changes/harden-security-rbac-reporting-and-ops/adr/0012-windows-standalone.md) | PostgreSQL 18 chạy dưới dạng Windows Service riêng của ClinicFlow | OPS-07-S4 kiểm tra khởi động lại máy, thoát Electron và cách ly cụm PostgreSQL có sẵn |
| [ADR-0013](../../openspec/changes/harden-security-rbac-reporting-and-ops/adr/0013-local-backups-s3-and-alerts.md) | Windows Task Scheduler gọi công cụ sao lưu theo lịch 00:00 giờ Việt Nam | OPS-09-S1/S3/S6 kiểm tra không có người đăng nhập, lịch bị lỡ và dịch vụ dữ liệu khởi động chậm |

Giữ phạm vi sao lưu trên ổ đĩa và S3, chính sách giữ lịch sử và đối chiếu phục hồi đã chốt. Báo cáo kiểm tra tài liệu tại `Docs/process/evidence/windows-service-task-scheduler-2026-12-16.json`. Chưa cài dịch vụ, đăng ký tác vụ hoặc chạy kiểm thử ứng dụng. Trạng thái G3/G4 giữ nguyên.

## ARCH-REVIEW-Q34C-Q43-Q54-20261216

Ngày 16/12/2026 · Chủ dự án xác nhận 34C, 43A–49A, 50A, 51B, 53A, 54B. Câu 52 yêu cầu giữ linh hoạt, không chọn sẵn A hoặc B. Phạm vi là tài liệu và đặc tả.

| Câu | Quyết định | Kiểm chứng dự kiến |
|---|---|---|
| 34C | Chốt ngưỡng sau khi đo trên máy khách, tách tìm bệnh nhân, gợi ý và dự báo. | [NFR-05/16](../requirements/verification-contracts.md#54-đo-hiệu-năng-trên-máy-đích) |
| 43A | Một máy Windows 11 x64, bộ cài ngoại tuyến. | OPS-07-S5 |
| 44A | Dùng chung tài khoản Windows, từng người dùng tài khoản ClinicFlow riêng. | SEC-01-S5 |
| 45A | X thu nhỏ khi đang điều trị, giữ nhắc việc. Thoát hẳn có xác nhận. | EXE-08 |
| 46A | Owner trực tiếp đặt mật khẩu lần đầu khi bàn giao bản mới. | SEC-06-S1/S2 |
| 47A | Phòng khám sở hữu và trả phí cho kho S3. | OPS-09-S7 |
| 48A | Kỹ thuật dùng công cụ phục hồi riêng, Owner trực tiếp mở khóa. | OPS-05-S5 |
| 49A | Kỹ thuật cập nhật thủ công ngoài giờ. | OPS-08-S4 |
| 50A | Sau bàn giao, đăng nhập Windows tự mở đến màn hình đăng nhập ClinicFlow. | OPS-07-S6 |
| 51B | Bấm X giữ phiên cho đến đăng xuất hoặc hết hạn sau 30 phút không hoạt động hay 10 giờ tuyệt đối. | EXE-08-S1/S2 |
| 52 | Yêu cầu thao tác linh hoạt, tránh buộc người trực đăng nhập lại chỉ để giữ chế độ điều phối. | DSP-05-S3..S5 |
| 53A | Admin không cấp lại mật khẩu Owner. Owner dùng mã cá nhân một lần, tách khỏi khóa sao lưu. | SEC-06-S3..S5 |
| 54B | Hỗ trợ nhập hàng loạt lịch sử liệu trình dở, xem trước lỗi và đối chiếu. | INT-10, OPS-01 |

**Diễn giải thiết kế để review**. Với 52, dùng hai chế độ hiện có. Nếu ứng dụng còn chạy, Auto đã bật tiếp tục gán hợp lệ trong ca dưới danh tính SYSTEM kể cả khi khóa, hết phiên hoặc đăng xuất. Gợi ý chờ người có quyền duyệt. Không tự bắt đầu hay xác nhận điều trị. Đề xuất CSV ban đầu cho 54B được thay bằng Excel theo [55A](#arch-review-q55-q59-20261216). Không thêm vai trò kỹ thuật lâm sàng, module hay bảng thứ 27.

Xem [vận hành Windows](../architecture/05-windows-standalone.md), [luồng chuyển lịch sử](../requirements/business-review-guide.md#nhập-lịch-sử-khi-chuyển-sang-clinicflow) và [nghiệm thu](../requirements/verification-contracts.md#53-nghiệm-thu-bộ-cài-windows-một-máy). Bổ sung ADR-0012/0013 và thu hẹp cấp lại mật khẩu tạm về tài khoản không có vai trò Owner. Giữ các quyết định khác và lịch sử trước đây. G3/G4 chưa mở. Chưa cài, nhập dữ liệu, thử phục hồi hay đo hiệu năng thực tế.

## ARCH-REVIEW-Q55-Q59-20261216

Ngày 16/12/2026 · Chủ dự án chốt 55A, 56A, 57A, 58A, 59A và bổ sung trực tiếp về trường hợp không có dữ liệu cũ. Phạm vi là thiết kế và đặc tả INT-10, SEC-02, RPT-02 và OPS-01.

**Nhập lịch sử là tùy chọn.** Không có dữ liệu cũ thì bắt đầu mới ngay. Có thể bổ sung sau. Nếu có dữ liệu, chỉ kiểm phần được cung cấp và đối chiếu với lịch sử đã lưu. Không yêu cầu một tệp rỗng, không tự đánh dấu thiếu lịch sử khi người dùng bỏ qua. Không xóa dữ liệu có sẵn, không bỏ qua đối chiếu bắt buộc sau sự cố.

| Câu | Quyết định | Tình huống nghiệm thu |
|---|---|---|
| 55A | Nhập trực tiếp Excel .xlsx. CSV hồ sơ cơ bản và báo cáo ngày có luồng riêng. | INT-10-S10 |
| 56A | Nguồn cũ có từng buổi, thời gian, thủ thuật, nhân viên và mã bệnh. Đối chiếu theo mã và lần thực hiện. | INT-10-S1..S5, RPT-02-S4 |
| 57A | Lễ tân được chuẩn bị và xem lỗi. Chỉ Owner, Admin hoặc Leader xác nhận ghi. Chuyên môn cần quyền riêng. | SEC-02-S4 |
| 58A | Cho nhập 95 người đã khớp, giữ danh sách 5 người lỗi để sửa sau. Không ghi dở một người. | INT-10-S7 |
| 59A | Nhận toàn bộ lịch sử đối chiếu được của mọi bệnh nhân, kể cả liệu trình đã kết thúc. | INT-10-S8 |
| Bổ sung | Bỏ qua, hủy hoặc để trống không khóa vận hành. | INT-10-S6/S9 |

[Luồng nghiệp vụ](../requirements/business-review-guide.md#nhập-lịch-sử-khi-chuyển-sang-clinicflow) · [Mẫu Excel v1 để review](../requirements/templates/ClinicFlow-History-v1.xlsx) · [Hợp đồng đọc tệp](../architecture/03-backend-lld.md#chuyển-lịch-sử-excel-tùy-chọn-54b-và-55a59a)

Mẫu v1 đề xuất 16 cột, trang nhập trống và ví dụ mã giả riêng. Đã kiểm tra bố cục, tiêu đề, vùng nhập trống, ba danh sách chọn và mở lại tệp bằng công cụ tạo bảng tính. SHA-256 `24aaa5ff70da453471528a8f3a9b00590ec0e5604cc271cd2e941a3ccd5d4169`. Chưa thử nhập vào ứng dụng hoặc với dữ liệu thật. Bằng chứng kiểm tra tài liệu cho các câu 34C và 43–59 tại `Docs/process/evidence/windows-review-q34c-q43-q59-2026-12-16.json`. Chưa mở G3/G4.

## ARCH-REVIEW-Q52-CONFIRMED-20261216

Ngày 16/12/2026 · **Confirmed by user**. Chủ dự án trả lời “Oke chốt câu 52 như vậy nhé.” Quyết định này thay trạng thái đề xuất của câu 52 tại [lượt trước](#arch-review-q34c-q43-q54-20261216).

- Giữ hai chế độ, mặc định Gợi ý. Thu nhỏ, khóa, đăng xuất hoặc hết phiên không đổi chế độ. Auto đã bật được chốt gán dưới SYSTEM khi tiến trình còn chạy trong ca đã mở, đủ điều kiện thực tế và kịp cả vệ sinh. Không mượn quyền người đã rời phiên. Không tự bắt đầu, xác nhận hoặc nhả giường.
- Gợi ý chờ người có quyền duyệt. Chuyển chế độ trong lúc đang tính phải kiểm lại trước ghi. Thoát hẳn dừng nhận tác vụ mới. Đăng nhập lại đọc trạng thái hiện hành.
- Truy vết qua BR-044, [DSP-05-S1..S7](../../openspec/changes/introduce-configurable-automatic-dispatch/specs/configurable-automatic-dispatch/spec.md#requirement-dsp-05-auto-recommend-và-manual-override), OC-04 task 3.8, EXE-08 và SEC-01/04. Kiểm thử ứng dụng chưa chạy.

## PRECODE-REVIEW-20261216

Ngày 16/12/2026 · Chủ dự án yêu cầu rà lại kiến trúc, toàn bộ OpenSpec và áp dụng kỷ luật, UI/UX, skills của Smart Weighbridge trước khi code. Đối chiếu trên working tree của main tại HEAD `ed206f1`, gồm cả tài liệu sửa và tệp chưa theo dõi. Không đổi dự án tham chiếu.

- [Kết luận và phát hiện](../architecture/06-precode-review.md) · [Chuẩn review UI tại quầy](../architecture/07-desktop-ui-review.md) · [Hướng dẫn agent](../../AGENTS.md).
- Mang bốn skill còn thiếu vào kho, giữ 16 skill hiện có. Bổ sung [ARC-06..08](../../openspec/specs/architecture-and-development-discipline/spec.md#requirement-arc-06-phân-tích-và-kiểm-chứng-theo-phạm-vi) cho quy trình và ranh giới hiện hành. Không sao chép nghiệp vụ trạm cân. Giữ sáu gói sản phẩm và 26 bảng. Không archive.
- [Truy vết từng yêu cầu và dấu kiểm tra nguồn](evidence/precode-trace-2026-12-16.json). Báo cáo kiểm tra quy trình tại `Docs/process/evidence/precode-review-2026-12-16.json`. Bằng chứng phiên bản trước giữ nguyên.
- Kết quả là review tài liệu. G3 còn review, G4 chưa phê duyệt. Không coi đề xuất xử lý phát hiện là quyết định sản phẩm, không triển khai, không chạy ứng dụng, không chuyển dữ liệu và không tự commit.

## UI-STITCH-20261216

Ngày 16/12/2026 · Chủ dự án yêu cầu tự thiết kế từng màn hình và chức năng trong Google Stitch trước khi làm UI. Sau khi xem mẫu thẻ xanh dương, chủ dự án loại mẫu đó và chọn B cho bảng điều phối.

- [Quy trình và phạm vi bàn giao](../design/stitch/README.md) · [ARC-09-S1/S2](../../openspec/specs/architecture-and-development-discipline/spec.md#requirement-arc-09-chủ-dự-án-thiết-kế-từng-giao-diện-trên-google-stitch) · [Kiểm tra UX](../architecture/07-desktop-ui-review.md).
- Gửi trước prompt, phong cách và mẫu minh họa bằng dữ liệu giả. Chủ dự án tạo và gửi bản Stitch. Rà UX rồi tối ưu trong phạm vi được giao. Áp dụng cả chức năng bổ sung trên màn hình cũ.
- [Mẫu 01](../design/stitch/01-board.md) dùng trắng ấm, xanh ngọc đậm, khoảng thở rộng và sơ đồ giường trực quan. Vị trí cố định và hàng chờ bên phải là đề xuất bố cục. Chưa nhận bản Stitch, chưa phê duyệt UI hay code. Không thay đổi quyền vận hành, nghiệp vụ hoặc phạm vi bản Windows.

## VERIFY-BEFORE-ACTION-20261216

Ngày 16/12/2026 · Chủ dự án yêu cầu kiểm chứng từng câu hỏi, đưa ra giải pháp hoặc phản biện có căn cứ và xác nhận chưa đến giai đoạn UI/UX. Áp dụng [quy tắc ra quyết định](../../AGENTS.md#cách-ra-quyết-định) cho toàn dự án theo [ARC-06](../../openspec/specs/architecture-and-development-discipline/spec.md#requirement-arc-06-phân-tích-và-kiểm-chứng-theo-phạm-vi).

- Đính chính thời điểm của [UI-STITCH-20261216](#ui-stitch-20261216). Hướng B là sở thích để tham khảo về sau. Không có yêu cầu thiết kế đang chờ chủ dự án. Giữ quy trình Stitch khi đến đúng đầu việc.
- Đối chiếu [checkpoint](#doc-checkpoint-20261202), [G3/G4](handbook.md#quality-gates-g1g7) và [review trước triển khai](../architecture/06-precode-review.md). Commit local `ed206f1` hoàn thành mốc bước 1–2. Bản kế hoạch hiện hành của OC-01 còn thay đổi ngoài commit. G3 tiếp tục review, G4 vẫn On Hold. Không duyệt thay chủ dự án hay mở quyền triển khai.

## ARCH-REVIEW-Q60-Q66-20261216

Ngày 16/12/2026 · Chủ dự án trả lời “60A, 61A, 62A, 63A, 64A, 65A, 66B” và yêu cầu đồng bộ tài liệu rồi tiếp tục review. Các lựa chọn dưới đây đã chốt cho thiết kế. Bổ sung [baseline v1.6](../requirements/mvp-scope-baseline-v1.md), [trạng thái khởi động](../architecture/05-windows-standalone.md#khởi-động-và-nhận-diện-dữ-liệu) và [tiêu chí kiểm chứng](../requirements/verification-contracts.md).

| Quyết định | Thay đổi so với kế hoạch trước | Nguồn nghiệm thu |
|---|---|---|
| 60A | Tách GET /api/v1/system/startup khỏi health. Chỉ trả trạng thái tối thiểu cho phiên mở đã xác minh. | [OC-01 ADR-0005](../../openspec/changes/establish-clinicflow-local-foundation/adr/0005-startup-status.md), FND-09/12 |
| 61A | Thay khoảng chờ chưa xác định bằng tối đa 30 giây tự thử PostgreSQL, mỗi lần trong 3 giây, sau đó thử thủ công. | FND-12-S1/S2, OPS-07-S7 |
| 62A | Cấp quyền một lần cho phiên bàn giao bộ mới. Owner tự đặt mật khẩu, không cần thêm mã kích hoạt riêng. | [OC-06 ADR-0008](../../openspec/changes/harden-security-rbac-reporting-and-ops/adr/0008-admin-issued-temporary-credentials.md), SEC-06-S1..S7 |
| 63A | Đối chiếu định danh bộ dữ liệu trong cấu hình máy và 010 cùng định danh cụm và phiên bản. Giữ 26 bảng. | [OC-02 ADR-0002](../../openspec/changes/define-core-clinical-resources-and-catalog/adr/0002-dataset-identity.md), CAT-08, OPS-07/09 |
| 64A | Thực hiện cả PgUnitOfWork trong OC-01. Giữ triển khai ReadSnapshotRunner ở OC-04. | [OC-01 ADR-0004](../../openspec/changes/establish-clinicflow-local-foundation/adr/0004-module-scoped-transaction-ports.md), FND-06/11 |
| 65A | OC-01 kiểm chứng Electron tối thiểu trước bản cài đầy đủ của OC-06. | [OC-06 ADR-0012](../../openspec/changes/harden-security-rbac-reporting-and-ops/adr/0012-windows-standalone.md), FND-13, OPS-07 |
| 66B | Sau dừng bất thường, bảo toàn dữ liệu và chế độ, chờ người trực xác nhận trước khi Auto tiếp tục. Giữ [câu 52](#arch-review-q52-confirmed-20261216) khi tiến trình còn chạy và OPS-05 khi thực sự phục hồi. | [OC-04 ADR-0007](../../openspec/changes/introduce-configurable-automatic-dispatch/adr/0007-resume-auto-after-interruption.md), BR-044/055, DSP-05-S8..S11, EXE-08-S4, OPS-07-S9 |

[Review tiếp theo](../architecture/08-review-oc01-oc02.md) tách đề xuất chưa duyệt khỏi bảy quyết định. Câu hỏi về ORM chưa thay đổi nền pg và migration SQL hiện hành. R01 có hướng xử lý, chưa có bằng chứng thực thi. G3 vẫn In Review, G4 On Hold. Không cấp quyền triển khai, commit, push hoặc thiết kế UI. Kết quả kiểm tra tài liệu riêng của lượt này lưu tại `Docs/process/evidence/architecture-review-q60-q66-2026-12-16.json`.

## ARCH-REVIEW-Q67-Q74-20261216

**16/12/2026 · Chủ dự án chốt 67A, 68A, 69A, 70A, 71A, 72A, 73A, 74A.** Cập nhật [baseline v1.7](../requirements/mvp-scope-baseline-v1.md), [hướng dẫn nghiệp vụ](../requirements/business-review-guide.md), [kiến trúc](../architecture/01-system-hld.md), [DDL](../architecture/02-database-lld.md), [truy cập dữ liệu và quyền](../architecture/03-backend-lld.md) cùng OC-01..06. [Đối chiếu phương án](../architecture/08-review-oc01-oc02.md).

| Câu | Kết quả ở cấp thiết kế | Truy vết |
|---|---|---|
| 67A | Owner, Admin và Leader dùng dispatch:mode để xác nhận tiếp tục Auto sau dừng bất thường. Giữ nguyên 52, 66B và OPS-05. | [OC-04 ADR-0007](../../openspec/changes/introduce-configurable-automatic-dispatch/adr/0007-resume-auto-after-interruption.md), DSP-05, EXE-08, SEC-02 |
| 68A | Giữ các kỳ kỹ năng không chồng nhau theo nhân viên và thủ thuật. | [OC-02 ADR-0003](../../openspec/changes/define-core-clinical-resources-and-catalog/adr/0003-qualification-periods.md), CAT-03, DSP-01 |
| 69A | Tách trực tiếp, thiết lập, giám sát và kết thúc. Kiểm trần riêng, kiểm đủ kỳ cho từng bước. | CAT-03, DSP-01, SIM-01/02 |
| 70A | Giữ phiên bản gói và mã bệnh, bản đang dùng tồn tại khi soạn nháp. | [OC-02 ADR-0004](../../openspec/changes/define-core-clinical-resources-and-catalog/adr/0004-versioned-catalog.md), CAT-04/07, INT-03/06, RPT-02 |
| 71A | Khi ngừng thủ thuật, giữ phần liên quan chưa làm để chuyên môn rà lại. Không tự thay hoặc ngắt việc thật. | CAT-04, INT-11, DSP-02, EXE-04 |
| 72A | Duyệt lại phần thay đổi và phụ thuộc, cả chỉ định khi không xác định được phạm vi. | [OC-03 ADR-0001](../../openspec/changes/implement-course-intake-and-initial-exam/adr/0001-scoped-order-review.md), INT-11 |
| 73A | Giữ node-postgres, SQL tham số hóa, migration SQL và PgUnitOfWork, không dùng ORM. | [OC-01 ADR-0006](../../openspec/changes/establish-clinicflow-local-foundation/adr/0006-pg-explicit-sql.md), FND-06/11 |
| 74A | Application kiểm cặp thủ thuật và phiên bản qua catalog. Thêm FK ghép trên bước ở 040. | R06, INT-03/10, DSP-06 |

Thiết kế cụ thể dùng code ổn định, id từng bản và row_version để kiểm sửa đồng thời. Lưu phạm vi duyệt theo mục trong chỉ định. Giữ 26 bảng. [Kiểm chứng](../requirements/verification-contracts.md) sẽ cần PostgreSQL 18 thật khi được phép. [Review OC-03](../architecture/09-review-oc03.md) ghi riêng các đề xuất 75–82 chưa phê duyệt. G3 In Review, G4 On Hold. Không thay đổi quyền code, UI, Git hay triển khai. Kiểm tra tài liệu tại `Docs/process/evidence/architecture-review-q67-q74-2026-12-16.json`. Migration và kiểm thử ứng dụng vẫn Not Run.

## ARCH-REVIEW-Q75-Q82-20261216

**16/12/2026 · Chủ dự án chốt 75A, 76A, 77A, 78A, 79A, 80A, 81A và 82A** theo [bảng phương án OC-03](../architecture/09-review-oc03.md). Phạm vi là [baseline v1.8](../requirements/mvp-scope-baseline-v1.md), [luồng nghiệp vụ](../requirements/business-review-guide.md), [quy tắc](../requirements/business-rules.md), [dự báo](../requirements/shift-intake-and-capacity-forecast.md), [kiến trúc](../architecture/01-system-hld.md) và các gói liên quan OC-02..06. Giữ nền tảng OC-01.

| Quyết định | Điểm thay đổi và phạm vi giữ nguyên | Đối chiếu |
|---|---|---|
| 75A | Thay nhánh chuyển lượt chưa rõ bằng đóng lượt hoãn có lý do rồi nhận lượt liên kết khi khách thực sự quay lại. Không cộng buổi. Tạm vắng trong ca giữ vị trí. | [ADR-0002](../../openspec/changes/implement-course-intake-and-initial-exam/adr/0002-visit-and-course-lifecycle.md), INT-12-S1..S4, DSP-11/12, RPT-01 |
| 76A | Ghi tiếp xúc sớm hoặc cùng lúc bắt đầu. Chưa rõ thì xác minh, đã dùng phải dọn. | INT-09-S2/S4, DSP-07, EXE-02/03 |
| 77A | Bổ sung giới hạn một liệu trình mở bên cạnh một lượt hoạt động. Không tự đóng liệu trình cũ. | INT-02-S3/S4, INT-10, BR-003 |
| 78A | Quầy tiếp nhận y lệnh ngoài chưa xác minh, chờ chuyên môn, không giữ tài nguyên. Nếu thiếu căn cứ thì khám đầu. | INT-03-S6/S7, DSP-02, SEC-02 |
| 79A | Tách kết thúc khám khỏi đủ dữ kiện xếp giường. Trả bàn và người sau đệm, cho phép bổ sung vào kết quả cũ. | INT-03-S8..S10, BR-005 |
| 80A | Kiểm cả chỉ định khi duyệt và sửa, không cắt bớt mục nếu tổng số lần vượt 21. Giữ quy tắc quay lại sau đổi và đủ 168 giờ. | INT-05-S5, DSP-02, EXE-04 |
| 81A | Xác nhận riêng từng lượt sau ngưỡng 42 khi chuỗi vẫn tiếp tục. Không tự đổi mã. | INT-06-S5, BR-036 |
| 82A | Đối chiếu ngay trong nhóm nhập. Phân biệt nguồn, người xác minh và người duyệt ghi. Không mở lại danh mục, nhập vẫn tùy chọn. | [ADR-0003](../../openspec/changes/implement-course-intake-and-initial-exam/adr/0003-history-evidence.md), CAT-07, INT-10-S12..S14, OPS-01 |

[Thiết kế dữ liệu](../architecture/02-database-lld.md) giữ 26 bảng. Hai trạng thái chờ, khóa ngoại ghép lượt và liệu trình, đường dẫn lệnh và tên quyền trong [Backend LLD](../architecture/03-backend-lld.md) là cách cụ thể hóa của thiết kế. Kiểm theo [hợp đồng nghiệm thu](../requirements/verification-contracts.md). Điểm xuất phát main `ed206f1` kèm thay đổi cục bộ. Xác thực bằng `node scripts/check-process.mjs`, gồm OpenSpec strict, schema và doctor. Bằng chứng tài liệu `Docs/process/evidence/architecture-review-q75-q82-2026-12-16.json`.

[Review OC-04](../architecture/10-review-oc04.md) ghi riêng câu 83–89 đang chờ quyết định. Chưa chốt các đề xuất đó. G3 In Review, G4 On Hold. Migration, kiểm chứng PostgreSQL, ứng dụng và hiệu năng vẫn Not Run. Không mở quyền code, UI, commit hay triển khai.

## ARCH-REVIEW-Q83-Q89-20261216

**16/12/2026 · Chủ dự án chốt 83A, 84A, 85A, 86A, 87B, 88A và B, 89A** theo [bảng phương án OC-04](../architecture/10-review-oc04.md). Áp dụng cho [baseline v1.9](../requirements/mvp-scope-baseline-v1.md), [luồng nghiệp vụ](../requirements/business-review-guide.md), [quy tắc](../requirements/business-rules.md), [dự báo](../requirements/shift-intake-and-capacity-forecast.md), [HLD](../architecture/01-system-hld.md), các LLD và OC-02..06. Giữ nền tảng OC-01.

| Câu | Thay đổi so với trước | Đối chiếu |
|---|---|---|
| 83A | Xét đồng thời các giường trước khi chọn người cũ. Bảo vệ thứ tự và giờ sớm nhất của người trước, so số lượt kịp và chi phí chờ rồi mới ưu tiên lịch sử. Gán cùng giờ không tính vượt nhau. | [ADR-0008](../../openspec/changes/introduce-configurable-automatic-dispatch/adr/0008-parallel-dispatch-and-timeout.md), DSP-06/10/13, SIM-02/05 |
| 84A | Auto được thay người nghỉ đột xuất trên phân công Auto đã xác minh chưa dùng giường, giữ khách, giường, chỉ định và giờ. Kiểm lại, thông báo, ghi lý do. Đã tiếp xúc hoặc chưa rõ thì báo quầy. | [ADR-0009](../../openspec/changes/introduce-configurable-automatic-dispatch/adr/0009-staff-replacement-wait-and-move.md), CAT-06, DSP-15-S1..S4, EXE-04-S7/S8 |
| 85A | Leader đặt mốc xét lại trong ca có lý do. Đến hạn xét lại theo chế độ hiện hành, giữ giờ chờ, lượt vượt và nhắc việc. Không giữ tài nguyên hay tự cấp phép vượt. | DSP-13/14, DSP-16-S1..S4, EXE-01-S6, SEC-02 |
| 86A | Chuyển máy lưu động giữa giường chiếm cả máy và người chuyển trong cùng một phút. Ai chỉ chuyển máy không thành người phục vụ trên lịch sử, KPI hoặc Excel. | DSP-04, EXE-02-S6, EXE-05-S4, RPT-02 |
| 87B | Nhập lịch sử nhiều người cùng buổi cần đối chiếu người chính thuộc tập đã phục vụ trước khi ghi nhóm bệnh nhân. Giữ các người tham gia khác. Nhóm lỗi chờ sửa riêng, không bắt nhập khi dùng mới. | INT-13-S1..S4, DSP-10, OPS-01, RPT-02 |
| 88A+B | Diễn giải hai lựa chọn theo chế độ hiện hành khi hết thời gian tìm lịch. Auto kiểm lại dưới khóa rồi chốt phương án hợp lệ tốt nhất đã tìm thấy. Gợi ý chờ duyệt. Không ghi nếu chưa kiểm đủ, bị hủy hoặc đầu vào đã đổi. | ADR-0008, DSP-17-S1..S4, SIM-04, EXE-01-S7 |
| 89A | Dự báo được ước tính thêm trên tập đủ dữ liệu khi có giả định hợp lệ. Tách rõ số chưa xét, thời điểm và điều kiện. Cửa nhận đóng vẫn cho số nhận thêm bằng 0. | DSP-11/12, EXE-01-S3/S5, NFR-16 |

[Thiết kế dữ liệu](../architecture/02-database-lld.md) giữ 26 bảng. Giữ mẫu Excel v1 A–P, đối chiếu người chính tại bước xác minh. Cách phân nhánh theo chế độ cho 88A+B, mốc chờ ở 030, cặp giữ máy và người ở 040 cùng các đường dẫn [Backend](../architecture/03-backend-lld.md) là phần cụ thể hóa của thiết kế. Xem [hợp đồng nghiệm thu](../requirements/verification-contracts.md). Điểm xuất phát main `ed206f1` kèm thay đổi cục bộ. Kiểm tài liệu bằng `node scripts/check-process.mjs` gồm OpenSpec strict, schema và doctor. Bằng chứng tại `Docs/process/evidence/architecture-review-q83-q89-2026-12-16.json`.

[Review OC-05](../architecture/11-review-oc05.md) tách riêng các phương án 90–96 đang chờ quyết định. G3 In Review, G4 On Hold. Chưa duyệt các đề xuất này. Migration, PostgreSQL, ứng dụng và hiệu năng vẫn Not Run. Chưa có quyền triển khai, thiết kế UI hoặc commit.

## ARCH-REVIEW-Q90-Q96-20261217

**17/12/2026 · Chủ dự án chốt 90A, 91A, 92A, 93A, 94A, 95A và 96A** theo [bảng OC-05](../architecture/11-review-oc05.md). Thay trạng thái chờ ngày 16/12, chọn 95A thay cho khuyến nghị 95B. Áp dụng vào [baseline v1.10](../requirements/mvp-scope-baseline-v1.md), [quy tắc](../requirements/business-rules.md), thiết kế vận hành OC-04..06 và [ADR-0002](../../openspec/changes/build-station-dashboard-and-execution-workflow/adr/0002-execution-segments-and-corrections.md).

| Câu | Làm rõ hành vi trước và sau | Truy vết |
|---|---|---|
| 90A | Khi báo muộn giữ giờ thật, giờ ghi và lý do. Kiểm xung đột, không nhả chỗ hồi tố. | EXE-09-S1/S2 |
| 91A | Thay máy không đồng nghĩa chạy lại. Ghi thời gian ngừng và chỉ tiếp tục cùng lần sau xác nhận chuyên môn. | EXE-09-S3/S4, EXE-07 |
| 92A | Bàn giao cả giữa bước trực tiếp. Tách từng đoạn, không ghi đè người trước hoặc đếm thêm lần. | EXE-09-S5/S6, RPT-02 |
| 93A | Tách rời giường và bắt đầu dọn khi muộn. Ghi chung nếu đồng thời. Tính thời lượng từ lúc thực dọn. | EXE-10-S1/S2/S5, BKPI-07 |
| 94A | Giữ mặc định 40A, bổ sung Leader chỉ định người dọn thay khi có ngoại lệ, đủ điều kiện và lý do. | EXE-10-S3/S4 |
| 95A | Owner, Admin hoặc Leader sửa trực tiếp người hoặc giờ sau chốt có căn cứ. Giữ bản gốc, quyền chuyên môn, kiểm báo cáo và lịch sử liên quan. | EXE-11-S1/S2, SEC-07-S1..S4, RPT-01/02 |
| 96A | Việc quá hạn nhắc ngay, nhắc gộp mặc định hai phút đến khi đã thấy hoặc xử lý. Không tự hoàn tất. | EXE-12-S1/S2, EXE-08 |

## ARCH-REVIEW-Q97-Q102-20261217

**17/12/2026 · Chủ dự án yêu cầu cấu hình hoạt động ngay tại quầy và chọn 97A, 98A, 99A, 100A, 101A, 102A** trong lần hỏi bổ sung. Áp dụng cho [cấu hình và điều phối](../requirements/configurable-dispatch.md), [luồng nghiệp vụ](../requirements/business-review-guide.md), [dự báo](../requirements/shift-intake-and-capacity-forecast.md), [HLD](../architecture/01-system-hld.md), LLD và OC-02..06. [ADR-0010](../../openspec/changes/introduce-configurable-automatic-dispatch/adr/0010-versioned-dispatch-inputs.md) bổ sung lựa chọn phụ cho ADR-0008. Giữ OC-01, 26 bảng và mẫu nhập Excel v1.

| Câu | Điều chỉnh có hiệu lực | Truy vết |
|---|---|---|
| 97A | Bỏ giới hạn số đã tính không được vượt tổng ở thiết kế 030. Cảnh báo trước mỗi lượt vượt, cần xác nhận có lý do. Lưu 11/10 thật, không đổi tổng, không tự đóng hoặc mở lại. Lịch sử có căn cứ vượt tổng không còn bị loại chỉ vì vượt. | INT-14-S1..S6, INT-10-S13, DSP-18-S6 |
| 98A | Bản gói gợi ý tổng, chuyên môn xác nhận hoặc chỉnh riêng từng liệu trình. | CAT-09-S4, INT-14-S7 |
| 99A | Chỉ định đã duyệt giữ nội dung gốc, trước công việc mới kiểm điều kiện hiện hành. Không tự dừng việc thật. | INT-15-S1..S3, DSP-18-S5 |
| 100A | Sau các tiêu chí chính cho chọn lịch sử hoặc cân bằng tải, mặc định lịch sử. Ưu tiên hàng chờ và kiểm trống lịch giữ nguyên. | DSP-10, DSP-18-S1/S2, SIM-05-S5 |
| 101A | Thay giới hạn cứng 21, 7, 42 bằng mức khởi tạo. MEDICAL_LEAD duyệt thay đổi cả hai chiều có phiên bản. Không thay cơ chế xác nhận đúng mã bệnh và kiểm quay lại sau đổi phương pháp. | CAT-05, CAT-09-S3, INT-05/06/15 |
| 102A | Ngừng nhận việc mới ngay khi giảm nguồn lực, giữ việc thật đến hoàn tất hoặc bàn giao, xét lại phần chưa chạy. | CAT-01/06/09, DSP-18-S3..S5 |

Cách lưu đoạn thực hiện, kiểm phiên bản và tính tải trong [Database](../architecture/02-database-lld.md) và [Backend](../architecture/03-backend-lld.md) là cụ thể hóa kỹ thuật. [Review OC-06](../architecture/12-review-oc06.md) ghi các đề xuất 103–108 đang chờ, gồm phân quyền chi tiết cho hai thao tác mới. Không ghi nhận các đề xuất này là quyết định.

**Bằng chứng cho cả hai nhóm.** Main `ed206f1` kèm thay đổi cục bộ, Windows, Node.js 24.21.0. Kiểm theo [hợp đồng nghiệm thu](../requirements/verification-contracts.md) và `node scripts/check-process.mjs` gồm OpenSpec strict, schema và doctor. Kết quả kiểm tài liệu trong `Docs/process/evidence/architecture-review-q90-q102-2026-12-17.json`. G3 In Review, G4 On Hold. Migration, ứng dụng, UI, PostgreSQL, Excel thực, công suất và phục hồi vẫn Not Run. Không mở quyền code, thiết kế UI, commit hoặc triển khai.

## ARCH-REVIEW-Q103-Q108-20261217

**Nguồn và trạng thái.** Ngày 17/12/2026 chủ dự án trả lời “103A, 104A, 105A, 106A, 107A, 108B” và yêu cầu đồng bộ tài liệu, OpenSpec, rà soát lần cuối sáu gói. Chốt các lựa chọn còn chờ tại [Q97–102](#arch-review-q97-q102-20261217). [Review OC-06](../architecture/12-review-oc06.md) lưu phương án so sánh. Phạm vi gồm [baseline v1.11](../requirements/mvp-scope-baseline-v1.md), BR-087..092, kiến trúc và sáu gói hiện hành. Giữ các lựa chọn trước ngoài phần được làm rõ.

| Câu | Trước và sau | Truy vết |
|---|---|---|
| 103A | 97A yêu cầu lý do từng lượt vượt. Chốt Owner/Admin/Leader được xác nhận riêng lượt này, không duyệt thay chuyên môn. | INT-14-S8, EXE-01-S8, SEC-02-S8 |
| 104A | Chưa có lệnh kết thúc chủ động. Chỉ EXAMINER hoặc MEDICAL_LEAD kết thúc khi hết việc mở. Không tự đóng khi đạt tổng, không cắt số thực. | INT-16-S1..S5, EXE-01-S8, OC-03 ADR-0002 |
| 105A | 100A cho chọn tiêu chí phụ. Chốt Owner/Admin/Leader đổi trong ca có audit. Loại phương án theo bản cũ, không vượt điều kiện bắt buộc. | CAT-09-S7, DSP-18-S7, SEC-02-S8, OC-04 ADR-0010 |
| 106A | Tách danh sách lọc các đợt thực sự vượt, một dòng mỗi đợt kể cả đã đóng. Giữ nguyên 11 KPI và cột Excel ngày. | RPT-03-S1..S4, RPT-02 |
| 107A | Từ thông báo khi sửa sang nhắc bền từng ngày đã bị tác động tới khi lưu đủ bản hiện hành. Không thay tệp đã giao. | EXE-11-S3, SEC-07-S3/S5, RPT-04-S1..S5, OC-06 ADR-0014 |
| 108B | Từ theo dõi dung lượng chung sang cảnh báo theo số GB trống cấu hình và cảnh báo riêng nếu không đủ cho lần kế. Không dự báo ngày hoặc tự xóa. | OPS-10-S1..S4, OPS-04/09, OC-06 ADR-0013 |

**Kết quả rà soát.** [Tổng hợp sáu gói](../architecture/06-precode-review.md) và [tiêu chí nghiệm thu](../requirements/verification-contracts.md). Bổ sung đường lưu cờ Auto sau sự cố và kiểm vai trò sau phục hồi, tách chặn lệnh mới khỏi xử lý an toàn. Làm rõ chế độ CONTINUITY của các ví dụ DSP-10 và SIM-05. Chỉnh bảng OC-04 từng lặp 88 thay 86 và bổ sung actualDirectMinutes còn thiếu ở danh sách Backend theo hợp đồng Excel hiện có. Kỹ thuật đề xuất dùng audit hiện có cho mốc ngày, Electron Main xác nhận lưu, GB thập phân và Owner/Admin chỉnh ngưỡng. Đây là chi tiết thiết kế cần kiểm chứng. Chưa chốt một con số GB cho phòng khám.

**Bằng chứng.** Windows, Node.js 24.21.0, main `ed206f1e0e8588e7ae4aea4c6accf75df4707a6f` kèm thay đổi cục bộ. [Đối chiếu yêu cầu và nguồn tham chiếu](evidence/architecture-review-q103-q108-trace-2026-12-17.json) gồm 94 yêu cầu, 419 kịch bản, 347 đầu việc chưa thực thi và 39 ADR, 13 tệp tham chiếu khớp SHA-256. Lệnh `node scripts/check-process.mjs --report Docs/process/evidence/architecture-review-q103-q108-2026-12-17.json` gồm OpenSpec strict toàn bộ, schema intent-driven và doctor. [Kết quả theo từng lệnh và mã băm đầu vào](evidence/architecture-review-q103-q108-2026-12-17.json). Kiểm thêm liên kết và `git diff --check`. G3 In Review, G4 On Hold. Runtime, migration PG18, đo lịch, Excel, UI, sao lưu và diễn tập phục hồi đều Not Run. Không cấp quyền Apply, commit hoặc triển khai.

## ARCH-APPROVAL-OC01-20261217

**Quyết định ngày 17/12/2026, Asia/Bangkok.** Chủ dự án xác nhận “Oke chốt kiến trúc như vậy nhé” và giao tạo một commit local tài liệu cùng các spec trên main, sau đó bắt đầu OC-01 theo kế hoạch. Áp dụng cho [bản tổng hợp](../architecture/06-precode-review.md) sau câu 108 trên nền ed206f1, [kiểm tra và mã băm trước duyệt](evidence/architecture-review-q103-q108-2026-12-17.json) và [ma trận sáu gói](evidence/architecture-review-q103-q108-trace-2026-12-17.json). Thay thế trạng thái chờ duyệt trước đó trong phạm vi dưới đây. Giữ lịch sử các lần review.

- **G3 Approved** cho kiến trúc đã review của OC-01..06. Giữ ba module, năm trách nhiệm kiến trúc, pg và PostgreSQL 18, Express nội bộ và React trong Electron. Không duyệt thay thiết kế Stitch từng chức năng hoặc UAT.
- **G4 Approved cho OC-01** theo yêu cầu bắt đầu [29 đầu việc](../../openspec/changes/establish-clinicflow-local-foundation/tasks.md). Thực hiện tại workspace sau khi đối chiếu commit planning với main. Kiểm công cụ và phụ thuộc, chạy kiểm tra đơn vị, HTTP, build và môi trường thử cô lập. Phân biệt bằng chứng thật với Not Run. Không dùng dữ liệu khách, tạo bảng nghiệp vụ hay cài đặt dịch vụ. Rollback bằng dừng tiến trình thử, tách dữ liệu thử và quay về bản planning khi được giao. Không đụng dữ liệu phòng khám.
- **G4 các gói khác vẫn On Hold.** Một commit tài liệu gồm quy tắc/skill đi kèm, bằng chứng, glossary, Docs và OpenSpec. Thay đổi triển khai OC-01 để cục bộ chưa commit. Không tạo nhánh, push, archive hoặc triển khai cho khách. Ghi revision thực tế và bằng chứng chạy trong lần Apply.

## OC01-APPLY-20261217

**Triển khai local, 17/12/2026 Asia/Bangkok.** Theo [quyết định của chủ dự án](#arch-approval-oc01-20261217), đã tạo đúng một commit planning trên main `983fe9b59fcf216197cd7e9a61fe9e262a1eb490` từ ed206f1 với 175 tệp. Tại điểm bắt đầu Apply, Git sạch, đủ proposal, specs, design, ADR và tasks trên main. OpenSpec intent-driven ready 0/29. Chỉ thực hiện OC-01. Giữ nguyên 50 dòng có khoảng trắng cuối dòng trong hai tệp skill tham chiếu để bảo toàn bản sao. Không push hoặc commit code.

**Kết quả.** [Báo cáo kiểm chứng FND-01..13](evidence/oc01-foundation-2026-12-17.md) và [mã băm bản làm việc](evidence/oc01-foundation-files-2026-12-17.json). 28/29 đầu việc. Đã chạy install sạch, typecheck, lint, build, 40 kiểm thử Vitest, 6 kiểm thử với PostgreSQL 18.7, trình duyệt và Electron ẩn. Docker chỉ phục vụ thử nghiệm. Tắt container cuối lượt và giữ volume. Dùng chứng thư tạm theo tiến trình trong phiên thử, ghim đúng nguồn trong Electron, không sửa kho tin cậy Windows.

**Còn mở.** [5.1](../../openspec/changes/establish-clinicflow-local-foundation/tasks.md) có khung React/Vite kỹ thuật. [Đã chuyển prompt và mẫu](../design/stitch/README.md), chờ thiết kế của chủ dự án rồi mới thực hiện phần hiển thị và xác minh lại FND-03. G5 In Review. Không xác nhận Done, UAT, sync hoặc archive. Không áp dụng OC-02..06.

## OC01-STITCH-20261217

**Nguồn và phạm vi.** Chủ dự án gửi [ClinicFlow Desktop Connection States](https://stitch.google.com/projects/5813312897090601705) ngày 17/12/2026. [Bản xuất và rà UX](../design/stitch/02-connection-review.md) ghi dấu SHA-256, bốn khung 1440×900 và khung lỗi 1024×768. Theo [G4 của OC-01](#arch-approval-oc01-20261217), chỉ triển khai kết nối tại máy. Giữ nguyên thiết kế trên Stitch. Áp dụng bố cục của khung nhỏ cho ba trạng thái còn lại.

**Thay đổi.** Đã giải quyết phần còn mở của [lần kiểm 28/29](#oc01-apply-20261217). [Đầu việc 5.1](../../openspec/changes/establish-clinicflow-local-foundation/tasks.md) chuyển từ khung kỹ thuật ẩn sang màn hình kết nối React hiển thị trong Electron. Thử lại giữ focus và ngăn lệnh lặp. Kết quả /health/live chỉ xác nhận phản hồi của dịch vụ. Đã sửa lỗi ẩn cửa sổ ở bản chạy thường.

**Kết quả.** [Kiểm chứng FND-03 S1–S2, FND-13 và tám ảnh](evidence/oc01-ui-2026-12-17.md) · [Mã băm](evidence/oc01-ui-files-2026-12-17.json). Hoàn thành 29/29 đầu việc triển khai, 41 bài Vitest và 6 bài PostgreSQL đạt. Kiểm trình duyệt, Electron ẩn và hiển thị cửa sổ thật đạt. G5 In Review để chủ dự án đánh giá. Không xác nhận UAT, commit code, push, archive hay cấp quyền OC-02..06.

## OC01-APPROVED-OC02-START-20261217

**Quyết định ngày 17/12/2026, Asia/Bangkok.** Chủ dự án chốt OC-01, yêu cầu một commit local trên main cho toàn bộ OC-01 rồi triển khai OC-02 theo kế hoạch. Thay thế trạng thái chờ G5 của [OC-01](#oc01-stitch-20261217) và chờ G4 của riêng OC-02 trong [phạm vi đã duyệt](#arch-approval-oc01-20261217).

- **G5 Approved cho OC-01.** [29/29 đầu việc](../../openspec/changes/establish-clinicflow-local-foundation/tasks.md) trên nền 983fe9b. Đối chiếu [100 tệp và 8 ảnh](evidence/oc01-ui-files-2026-12-17.json) khớp SHA-256 trước commit, [kiểm chứng](evidence/oc01-ui-2026-12-17.md) và [kiểm tra quy trình](evidence/oc01-ui-checks-2026-12-17.json). Giữ các giới hạn đã ghi về môi trường thử và UAT.
- **G4 Approved cho OC-02** theo [48 đầu việc](../../openspec/changes/define-core-clinical-resources-and-catalog/tasks.md) sau commit OC-01. Chỉ dùng môi trường thử cô lập. Chưa giao commit OC-02, sync, archive, push, triển khai cho khách hoặc các gói sau. Giữ quy trình Stitch cho từng giao diện mới.

## OC02-010-OC06-020-20261217

**Mốc và thẩm quyền.** Sau commit local OC-01 `1350d1f5aa9333cbee6aaceab3cdadfe5b0cebed` trên main, Git sạch, đã kiểm tra đủ artifact của OC-02, schema intent-driven, 0/48. Kiểm xong migration 010 sau lần chạy `npm run check` trên Windows với PostgreSQL 18 thử, 59 bài đơn vị/HTTP/giao diện và 19 bài PostgreSQL đạt. Chưa xác nhận tích hợp IAM từ các cổng thử này.

**G4 Approved bổ sung có giới hạn.** Chủ dự án trả lời ngày 17/12/2026 “Cho phép làm riêng phần 020 của OC-06 sau khi kiểm xong 010. Chưa mở các phần khác”. Sau 010 cho phép [lát cắt SEC của OC-06](../../openspec/changes/harden-security-rbac-reporting-and-ops/tasks.md) theo [manifest](../architecture/02-database-lld.md#4-manifest-migration-va-thu-tu-phu-thuoc), kết nối quyền vào OC-02. Đã đối chiếu 20 tệp planning OC-06 với main, chưa đổi, CLI ready 0/87. Chưa cho phép các phần còn lại, tài khoản thật, phát hành, commit thêm hoặc push. Giao diện từng chức năng chờ Stitch.

## OC02-APPLY-IAM-020-20261217

**17/12/2026, Asia/Bangkok · In Progress.** Theo [quyền OC-02 và 020](#oc02-010-oc06-020-20261217), đã thực hiện 40/48 đầu việc OC-02 và 20/87 đầu việc OC-06 thuộc lát cắt IAM. Trước đó các cổng danh mục chưa có nguồn phiên thực. Sau 020, API kiểm phiên do server quản lý, RBAC, cùng giao dịch cho dữ liệu, audit và chống ghi lặp. Chạy kiểm tra độc lập và tích hợp trên nền commit local `1350d1f`. [Kết quả, giới hạn, truy vết CAT/SEC](evidence/oc02-010-iam-020-2026-12-17.md) · [SHA-256](evidence/oc02-010-iam-020-files-2026-12-17.json).

**Còn mở.** [Prompt Stitch đã gửi](../design/stitch/03-resources-prompt.txt). Chưa nhận giao diện mới. Chờ tích hợp với ca tiếp nhận OC-03, trách nhiệm lâm sàng, SSE và bàn giao thật theo phụ thuộc. Không bật tài khoản hoặc ghi dữ liệu khi thiếu cấu hình triển khai đã xác minh. Không xác nhận G5 cho OC-02/OC-06, UAT, quyền bổ sung, commit mới, push, sync hay archive.

## OC02-RESOURCES-AND-NEXT-20261217

**17/12/2026, Asia/Bangkok · OC-02 In Progress.** Chủ dự án gửi bản Stitch đã chỉnh theo mẫu 08, yêu cầu “Oke hãy triển khai theo kế hoạch”. Trước đó Giường và máy mới có prompt. Đã [rà soát bản xuất và các điều chỉnh](../design/stitch/03-resources-review.md), triển khai [5.1 và hợp đồng 5.7](../../openspec/changes/define-core-clinical-resources-and-catalog/tasks.md) trên nền main `1350d1f5aa9333cbee6aaceab3cdadfe5b0cebed`. [Kết quả kiểm tra CAT-01/02/03/06/08](evidence/oc02-resources-2026-12-17.md). Chưa hoàn tất UI của 5.2/5.3/5.4/5.6, kiểm tại quầy và tự rà soát cuối gói. Chưa xác nhận G5 hoặc UAT.

**Quyền triển khai tiếp theo đã được giao theo thứ tự.** Trong cùng lượt, chủ dự án yêu cầu “xong O2 triển khải luôn 3 4 luôn nhé, không cần hỏi lại tôi, về báo cáo xuất ra tôi kiểm tra sau”. Trước đó quyền thực hiện giới hạn ở OC-02 và phần IAM 020. Sau khi hoàn tất OC-02, tiếp tục [OC-03](../../openspec/changes/implement-course-intake-and-initial-exam/tasks.md) rồi [OC-04](../../openspec/changes/introduce-configurable-automatic-dispatch/tasks.md) trong phạm vi kế hoạch đã chốt, không yêu cầu duyệt lại quyền thực hiện. Đã kiểm hai thư mục planning trên main không có khác biệt cục bộ. Thứ tự [migration](../architecture/02-database-lld.md#4-manifest-migration-va-thu-tu-phu-thuoc) là 010 → 020 → 030 → 031 → 040. Kiểm lại điều kiện kỹ thuật từng gói trước Apply. Việc chủ dự án kiểm báo cáo xuất để sau. Không mở OC-05, các phần OC-06 ngoài 020, commit mới, push, sync, archive hoặc triển khai máy khách. Giữ quy trình [nhận thiết kế Stitch](../design/stitch/README.md) theo từng chức năng.

## OC02-STITCH-REVIEW-20261217

**17/12/2026, Asia/Bangkok · OC-02 In Progress.** Chủ dự án báo đã hoàn tất các màn hình còn lại, gửi lại [dự án Stitch](https://stitch.google.com/projects/5813312897090601705) và giao rà soát, tối ưu, triển khai theo kế hoạch. Trước đó đã xem bản xuất 16:58 đến khung 11. Đã nhận liên kết mới, chưa đọc được nội dung mới qua trình duyệt hoặc tệp xuất. Giữ 5.2/5.3/5.4/5.6 và kiểm tra cuối 5.5/5.8 ở trạng thái mở theo [quy trình thiết kế](../design/stitch/README.md).

**Thay đổi đã kiểm.** Sửa cách đối chiếu bản nháp 5.1 để tránh ghi đè dữ liệu vừa thay đổi, sắp khu vực và thu gọn hàng có một giường. Bổ sung đọc danh mục nhất quán, trạng thái nhận theo giờ máy chủ và lệnh dữ liệu cho các chức năng còn lại. [Bằng chứng CAT-01 đến CAT-09 và giới hạn](evidence/oc02-review-2026-12-17.md) · [Đầu việc OC-02](../../openspec/changes/define-core-clinical-resources-and-catalog/tasks.md). Giữ nguyên quyền và thứ tự OC-02 → OC-03 → OC-04 đã ghi ở trên. Chưa nghiệm thu toàn gói.

## OC02-STITCH-1915-20261217

**17/12/2026 · Implementation complete, kiểm tra cục bộ.** Chủ dự án cung cấp ZIP (2) từ Downloads, yêu cầu review, tối ưu và tiếp tục triển khai theo kế hoạch. Đã đọc [55 khung, gồm 36 khung mới](../design/stitch/06-oc02-review.md). Thay trạng thái chờ thiết kế ở trên. [OC-02](../../openspec/changes/define-core-clinical-resources-and-catalog/tasks.md) từ 42/48 lên 48/48 đầu việc triển khai. Bổ sung UI nhân viên, năng lực, danh mục, phiên bản, tùy chọn và lịch. Kiểm giường trống khi gắn, tháo, lưu kho cùng giao dịch, khắc phục lỗi hiện lại ưu tiên cũ. [Bằng chứng kiểm, giới hạn, ảnh và truy vết](evidence/oc02-office-2026-12-17.md). Giữ quyền [tiếp tục OC-03 rồi OC-04](#oc02-resources-and-next-20261217). Không tự xác nhận G5, UAT, quyền Git hay phát hành.

## OC03-INTAKE-20261217

**17/12/2026 · In Progress.** Theo [quyền triển khai OC-03, OC-04 đã giao](#oc02-resources-and-next-20261217) và yêu cầu tiếp tục sau bản Stitch (2). Trước đó 0/65, nền main `1350d1f5aa9333cbee6aaceab3cdadfe5b0cebed`. Sau kiểm 010/020 và OC-02 tại máy, đã chạy 030/031 trong schema thử, kiểm [18/65 đầu việc OC-03](../../openspec/changes/implement-course-intake-and-initial-exam/tasks.md). [Hồ sơ kiểm INT-01..09/11/12, số liệu và giới hạn](evidence/oc03-intake-2026-12-17.md). CSV hồ sơ được kiểm theo cả tệp, tách khỏi nhập lịch sử Excel từng bệnh nhân. Không cho quầy tự duyệt y lệnh hoặc trả giường chưa xác minh. [Prompt 32–43](../design/stitch/07-intake-prompts.txt) đã gửi, chờ thiết kế OC-03. Giữ quyền và thứ tự các gói, chưa mở OC-05 hoặc phần OC-06 ngoài 020. Không tự xác nhận G5, UAT, bàn giao hoặc quyền Git.

## OC03-STITCH-2011-20261217

**17/12/2026 · Đang thực hiện.** Chủ dự án gửi bản xuất Stitch (3) từ Downloads cho nhóm 32–43 sau khi nhận prompt. [Đã so bản (2), ghi SHA-256, đọc 42 khung bổ sung và đối chiếu từng nhóm](../design/stitch/08-oc03-review.md). Thay trạng thái chờ thiết kế ở mốc [OC03-INTAKE](#oc03-intake-20261217). Giữ quyết định mở ca thủ công, chỉ xác nhận chuyên môn có căn cứ, ưu tiên phiên bản được duyệt và điều kiện theo lịch sử. Không sao chép hành vi tự mở ca, tự thay mã, tự đổi thủ thuật hoặc quy trình CSV nhập một phần.

Theo [quyền tiếp tục đã giao](#oc02-resources-and-next-20261217), [OC-03](../../openspec/changes/implement-course-intake-and-initial-exam/tasks.md) từ 18 lên 29/65 đầu việc đã kiểm. Đã có giao diện và API từ tiếp nhận đến chờ giường. [OC-04](../../openspec/changes/introduce-configurable-automatic-dispatch/tasks.md) từ 0 lên 2/65 để thực hiện nâng cấp sau 031 và đọc lịch sử thực hiện trong 040. [Truy vết INT và DSP, kết quả và giới hạn](evidence/oc03-desk-2026-12-17.md) · [24 ảnh kiểm](evidence/oc03-desk/index.html). Chưa đóng OC-03, OC-04 hoặc mở các phần khác của OC-06 ngoài 020. Không triển khai OC-05, xác nhận thay UAT, phát hành, commit hoặc push.

## OC03-FINAL-20261217

**17/12/2026 · Hoàn tất phần triển khai cục bộ OC-03.** Chủ dự án giao toàn bộ phần còn lại, sau đó review, lập kế hoạch, kiểm lại phần đã triển khai và chuẩn bị OC-04. Tiếp nối [mốc 29/65](#oc03-stitch-2011-20261217) theo [quyền đã giao](#oc02-resources-and-next-20261217). [65/65 đầu việc](../../openspec/changes/implement-course-intake-and-initial-exam/tasks.md) có [bằng chứng theo nhóm INT-01..16](evidence/oc03-final-2026-12-17.md) và [31 ảnh chạy thử](evidence/oc03-final/index.html). Bảo lưu lịch sử các mốc trước.

Đã triển khai trả giường sau xác minh chưa dùng, kết thúc khám kèm chỉ định hoặc bổ sung sau, thay chẩn đoán có nguồn, duyệt lại đúng phần và kiểm trước gán hoặc bắt đầu. Luồng Excel tùy chọn dùng bộ ghi trong clinical-operations theo OC-03 3.8 sau 040. Tách nguồn gốc, người xác minh và người duyệt. Đổi căn cứ hoặc thay người chính buộc đọc lại. Một giao dịch cho mỗi nhóm, không tạo giữ chỗ thật. Quy trình OPS-01 độc lập và phần OC-06 ngoài 020 chưa mở.

[Tự kiểm và kế hoạch OC-04](../architecture/13-oc04-readiness.md) giữ [OC-04 ở 2/65](../../openspec/changes/introduce-configurable-automatic-dispatch/tasks.md). Bước đề nghị kế tiếp là 1.2–1.4. Chưa tạo UI điều phối, chưa có số đo công suất, chưa mở OC-05, UAT, G5, phát hành hoặc quyền Git.

## OC02-OC03-CHECKPOINT-20261217

**17/12/2026 · Chủ dự án chốt OC-02 và OC-03**, cho phép tạo một commit cục bộ trên `main` từ nền `1350d1f`. Mốc này lưu [OC-02, 48/48](../../openspec/changes/define-core-clinical-resources-and-catalog/tasks.md) và [OC-03, 65/65](../../openspec/changes/implement-course-intake-and-initial-exam/tasks.md) cùng mã nguồn, OpenSpec, thiết kế, kiểm thử và bằng chứng đang có trong thư mục làm việc.

Bao gồm [IAM 020](evidence/oc02-010-iam-020-2026-12-17.md) và [migration 040](evidence/oc03-desk-2026-12-17.md) đã dùng cho hai gói. Đối chiếu [nguồn lực](evidence/oc02-office-2026-12-17.md) và [tiếp nhận](evidence/oc03-final-2026-12-17.md). Giữ nguyên trạng thái OC-04 và OC-06. Chưa nghiệm thu tại máy khách, archive, phát hành hoặc push.

## BACKEND-LAYER-FIRST-20261217

**17/12/2026 · Đã chốt B và giao refactor.** Sau [checkpoint OC-02/03](#oc02-oc03-checkpoint-20261217) ở `62152a0`, chủ dự án yêu cầu cập nhật AGENTS, tài liệu và OpenSpec, chuyển toàn bộ backend sang năm tầng tập trung, review và kiểm lại trước OC-04. Thay bố cục lặp theo module bằng [ADR-0007](../../openspec/changes/establish-clinicflow-local-foundation/adr/0007-layer-first-backend.md). Giữ ba chủ sở hữu, đúng cổng theo giao dịch, 26 bảng, phiên bản dữ liệu và HTTP hiện hành. Lõi cân của Smart Weighbridge và travel-agent là mẫu tổ chức, không chuyển phần cứng hoặc stack từ dự án mẫu.

Quyền thiết kế và thực hiện chỉ áp dụng cho [nhóm 7 của OC-01](../../openspec/changes/establish-clinicflow-local-foundation/tasks.md), FND-11-S6..S8 và các điểm nối liên quan trong các gói hiện có. Không thêm tính năng hoặc mở phần kế tiếp của OC-04. Ghi riêng kết quả kiểm, giữ nguyên các mốc lịch sử, không tự thực hiện UAT, archive, commit hay push.

## BACKEND-LAYER-FIRST-VERIFY-20261218

**18/12/2026 · Hoàn thành refactor và tự kiểm cục bộ** theo [quyết định B](#backend-layer-first-20261217) trên main `62152a0c2f8052e4989679c661108b37b571eb7c` cùng thay đổi chưa commit. [OC-01](../../openspec/changes/establish-clinicflow-local-foundation/tasks.md) giữ 29 đầu việc gốc, hoàn thành thêm 7.1–7.4, tổng 33/33. [FND-11-S6..S8](../../openspec/changes/establish-clinicflow-local-foundation/specs/local-runtime-foundation/spec.md) thay kiểm cây riêng mỗi module bằng kiểm năm tầng tập trung và ba chủ sở hữu, bảo toàn giao dịch, API và sáu migration.

[Bằng chứng, lệnh và giới hạn](evidence/backend-layer-first-2026-12-18.md) · [Kiểm OpenSpec](evidence/backend-layer-first-checks-2026-12-18.json). Sửa thiếu kiểu datasetId khi tách bootstrap. Bổ sung chặn pg ở router, Express ở kho và kiểm tra alias thật. Đạt 189 bài ứng dụng, 49 bài PostgreSQL và hai luồng tại quầy thử. Kiểm riêng trình duyệt và Electron đạt. Giữ cảnh báo Vite trong báo cáo.

[OC-04](../architecture/13-oc04-readiness.md) giữ 2/65 đầu việc đã có. Bước tiếp theo là 1.2–1.4 trên dữ liệu giả. Chưa triển khai thêm điều phối. Giữ nguyên phạm vi OC-02, OC-03, OC-05 và OC-06. Lần tự kiểm này không thay UAT, G5, bản cài Windows thật hoặc phê duyệt Git.

## OC04-START-20261218

**18/12/2026 · Chủ dự án chốt refactor, giao một commit local trên main rồi tiếp tục OC-04 và kiểm thử kỹ.** Thay giới hạn của [lần kiểm trước](#backend-layer-first-verify-20261218) trong phạm vi này. Đã lưu toàn bộ refactor năm tầng, tài liệu và OpenSpec ở `1697c44f66a5c9d0ca7399626ddf8f45f3be1768` trên main, 176 tệp. Kiểm cây làm việc sạch trước khi bắt đầu thay đổi OC-04. Không cấp quyền commit thêm, đẩy lên remote, triển khai thật, archive hoặc mở OC-05.

[OC-04](../../openspec/changes/introduce-configurable-automatic-dispatch/tasks.md) từ 2/65 lên 42/65 dòng có bằng chứng. [Kế hoạch và giới hạn](../architecture/13-oc04-readiness.md) · [DSP-01..18](../../openspec/changes/introduce-configurable-automatic-dispatch/specs/configurable-automatic-dispatch/spec.md) · [SIM-01..05](../../openspec/changes/introduce-configurable-automatic-dispatch/specs/dispatch-simulation-evaluation/spec.md). Đi theo năm tầng, giao dịch giữ chỗ nguyên tử và kiểm tra lại trước ghi. Đã có bộ tính theo giới hạn, Auto theo SYSTEM, duyệt gợi ý, xếp tay, chờ, xác minh thay người trước tiếp xúc, dự báo và mô phỏng. Các phần đã có một phần code nhưng chưa kiểm đủ giữ đầu việc mở.

[Bằng chứng và lỗi đã sửa](evidence/oc04-dispatch-2026-12-18.md) · [Cặp mô phỏng](evidence/oc04-pair-2026-12-18.json) · [Kiểm OpenSpec](evidence/oc04-dispatch-checks-2026-12-18.json). Hồi quy cục bộ đạt 216 bài ứng dụng, 62 bài tích hợp, hai luồng quầy và kiểm riêng Chrome, Electron. [Prompt 44–49](../design/stitch/09-oc04-prompts.txt) chờ bản thiết kế trước khi code UI. Chưa phê duyệt hoàn thành OC-04, G5 hoặc UAT.

## OC04-UI-20261218

**18/12/2026 · Đang thực hiện.** Chủ dự án bàn giao ZIP Stitch (4) và yêu cầu review, tối ưu, tiếp tục OC-04. Thay trạng thái chờ thiết kế ở [mốc backend](#oc04-start-20261218). [Đối chiếu 34 khung mới và nguồn](../design/stitch/10-oc04-review.md). Giữ nguyên 97 HTML trước và hệ thống thiết kế. Tổ chức chức năng 44–48 tại /board, 49 tại /reports, giữ các bước xác nhận tại quầy theo quyền.

[Tiến độ](../../openspec/changes/introduce-configurable-automatic-dispatch/tasks.md) từ 42/65 lên 55/65. [DSP-05, DSP-06, DSP-10..18](../../openspec/changes/introduce-configurable-automatic-dispatch/specs/configurable-automatic-dispatch/spec.md) và [SIM-01..05](../../openspec/changes/introduce-configurable-automatic-dispatch/specs/dispatch-simulation-evaluation/spec.md). Chỉ ký đề xuất duyệt ở Gợi ý. Chặn kết quả lỗi thời khi đổi chế độ. Điều chỉnh cơ cấu dự báo trong cùng ngăn. Chỉ thay một nguồn lực hoặc riêng ưu tiên phụ theo SIM-05-S5. [Bằng chứng cho từng đầu việc và phần mở](evidence/oc04-ui-2026-12-18.md) · [Ảnh Chrome](evidence/oc04-ui/index.html). Chưa đóng OC-04, chưa mở OC-05 hoặc phần khác của OC-06, chưa nghiệm thu máy khách, không commit hoặc push.

## OC04-FINAL-20261218

**18/12/2026 · Hoàn tất triển khai cục bộ, chờ chủ dự án đánh giá.** Chủ dự án yêu cầu hoàn thiện mười đầu việc, kiểm lại các phần đã triển khai, chuẩn bị OC-05 và bổ sung một tệp hướng dẫn toàn bộ chức năng, màn hình, dữ liệu liên kết cùng bản chạy thử tại máy. Kế tiếp [mốc giao diện](#oc04-ui-20261218), [OC-04](../../openspec/changes/introduce-configurable-automatic-dispatch/tasks.md) từ 55/65 lên 65/65. Giữ nguyên phạm vi [DSP-01..18](../../openspec/changes/introduce-configurable-automatic-dispatch/specs/configurable-automatic-dispatch/spec.md) và [SIM-01..05](../../openspec/changes/introduce-configurable-automatic-dispatch/specs/dispatch-simulation-evaluation/spec.md).

Đã kiểm tính lại phần chưa chạy, giao dịch đồng thời, nhân viên thực sự đang làm, chuyển máy, dọn giường, thay đổi phiên và chế độ, quá hạn, phục hồi, hủy tính và cập nhật bảng. Bổ sung ràng buộc cuối 040 cho cả schema mới và schema thử đã có 040. [Bằng chứng và giới hạn](evidence/oc04-final-2026-12-18.md) · [Hướng dẫn OC-01 đến OC-04 và 26 bảng](evidence/ClinicFlow-Review-OC01-OC04.html) · [Chạy thử trên dữ liệu giả](../../ClinicFlow-Demo.cmd). Chọn bản demo tách biệt trên PostgreSQL thử để chuyển sáu vai trò, giữ đường khởi động thông thường. Dữ liệu của lần demo được dọn khi xác nhận thoát.

[OC-05](../architecture/14-oc05-readiness.md) mới chuẩn bị kế hoạch và prompt. Chưa triển khai các lệnh thực hiện thật của OC-05 hoặc mở thêm OC-06. Chưa nghiệm thu tại phòng khám, chưa đóng gói, chưa archive, commit hay push.

## UX-CONFIRM-20261218

**18/12/2026 · Đã ghi nhận để sửa, chưa triển khai.** Khi review demo OC-01 đến OC-04, chủ dự án gửi ảnh ngăn Thêm bệnh nhân và yêu cầu thống nhất mọi xác nhận thao tác trong phần mềm. [Hiện trạng OC-03](../../src/frontend/src/features/intake/IntakePanel.tsx) chèn câu hỏi “Chưa lưu thay đổi” và hai nút ngay trong ngăn, đẩy nội dung xuống. Thay bằng một hộp thoại xác nhận dùng chung, ưu tiên trường hợp bỏ dữ liệu chưa lưu. Rà lại các xác nhận khác khi sửa giao diện và dùng cùng quy ước cho màn hình mới. Giữ các bước kiểm quyền, kiểm dữ liệu và lý do nghiệp vụ hiện hành.

[Quy ước và tiêu chí UI-09](../architecture/07-desktop-ui-review.md#hộp-thoại-xác-nhận-dùng-chung) · [Tiếp nhận INT-01](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md) · [Luồng kiểm tại quầy cần bổ sung](../../tests/desktop/intake.test.ts). Kiểm thử hộp thoại mới **Not Run**. Yêu cầu này ghi nhận phản hồi sau mốc OC-04, chưa thay đổi bản demo.

## UX-DISMISS-20261218

**18/12/2026 · Đã ghi nhận để sửa, chưa triển khai.** Chủ dự án yêu cầu nhấp bên ngoài màn hình con để đóng, minh họa bằng chi tiết giường G07. [Ngăn điều phối OC-04](../../src/frontend/src/features/dispatch/Workspace.tsx) hiện có nút Đóng, dấu × và xử lý Escape, chưa xử lý nhấp vùng nền. Áp dụng nhất quán cho các ngăn và hộp thoại toàn ứng dụng, kể cả [tiếp nhận](../../src/frontend/src/features/intake/IntakePanel.tsx), [nguồn lực](../../src/frontend/src/features/resources/Editor.tsx) và [danh mục](../../src/frontend/src/features/resources/Panel.tsx).

[Tiêu chí UI-10](../architecture/07-desktop-ui-review.md#nhấp-bên-ngoài-để-đóng-màn-hình-con) kết hợp [UI-09](#ux-confirm-20261218). Ngăn chỉ xem đóng ngay. Giữ phần chưa lưu cho tới khi người dùng chủ động chọn bỏ. Một lần nhấp chỉ tác động lớp trên cùng. Kiểm thử tương tác mới **Not Run**.

## DESK-ROLES-20261218

**18/12/2026 · Đã chốt và giao triển khai tại máy.** Sau khi thử bản OC-04, chủ dự án duyệt ma trận ba vai trò và các điều chỉnh giao diện. Thay thế các phần phân quyền cũ của 44A, 52, 57A, 67A–69A, 81A–82A, 103A–107A và các mốc trước nếu có khác biệt. Giữ nguyên lịch sử quyết định. [Ma trận chuẩn](../architecture/03-backend-lld.md#5-ma-tran-quyen-hanh-dong) · [SEC-02](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md).

Từ sáu vai trò xuống OWNER, ADMIN và TEAM_LEAD. Hai vai trò quản lý tương đương về vận hành, cấu hình, tài khoản và nhật ký. Chỉ Owner giữ quyền phục hồi tài khoản Owner và khóa sao lưu. Cả ba hoàn thành quy trình tại quầy không cần đổi phiên. Ghi riêng tài khoản, nhân viên thực tế và căn cứ xác nhận. Chỉ Owner/Admin thay cấu hình thuật toán, các ngưỡng, danh mục và năng lực. Điều phối viên chọn chế độ và xử lý ngoại lệ. Thu hồi phiên khi nâng cấp, vô hiệu hóa tài khoản chỉ có vai trò bị bỏ để quản lý xét lại. Không cấp quyền tự động hoặc thay lịch sử.

Dùng lại các mẫu Stitch quầy [OC-02](../design/stitch/06-oc02-review.md), [OC-03](../design/stitch/08-oc03-review.md) và [OC-04](../design/stitch/10-oc04-review.md) cùng ảnh phản hồi trực tiếp. CAT-04/07/09 cho thao tác tại dòng và lưu, áp dụng phiên bản sau đối chiếu. INT-01 tìm hồ sơ cũ ngay trong ngăn, đối chiếu trước khi chọn, giữ dữ liệu khi tạo mới. Áp dụng [UI-09 và UI-10](../architecture/07-desktop-ui-review.md) cho các ngăn. Phạm vi bản chạy gồm OC-01 đến OC-04 và IAM 020. OC-05 và phần còn lại của OC-06 chỉ đồng bộ kế hoạch. Không tự commit, archive hay triển khai lên dữ liệu thật.

**Đã kiểm cục bộ ngày 18/12/2026.** Hoàn tất R3.1 cho OC-02, OC-03, OC-04 và IAM 020 của OC-06. Thay trạng thái chờ sửa UX-CONFIRM và UX-DISMISS phía trên ở các ngăn đã triển khai. Đối chiếu đủ 55 quyền, kiểm nâng cấp cô lập, 231 bài unit/HTTP/React và 81 bài tích hợp đạt, cùng ba luồng Chrome, OC-01 và demo Electron. [Kết quả, phạm vi và giới hạn](evidence/desk-three-roles-2026-12-18.md) · [Hướng dẫn 30 nhóm và 77 ảnh](evidence/ClinicFlow-Review-OC01-OC04.html). Chưa UAT, chưa chuyển dữ liệu thật, chưa commit.

## OC04-ACCEPT-OC05-START-20261218

**Ngày 18/12/2026 · Đã chốt OC-04 và mở triển khai OC-05 tại máy.** Chủ dự án xác nhận sau [đợt sửa ba vai trò và thao tác tại quầy](#desk-roles-20261218), yêu cầu một commit cục bộ trên main rồi tiếp tục theo kế hoạch. Đã ghi OC-04 cùng các thay đổi đã duyệt ở `0c3befbb95ae66d6d814c375e69d01100e892f41`. Cây làm việc sạch trước khi bắt đầu OC-05. [Kiểm thử OC-04](evidence/oc04-final-2026-12-18.md) · [Kiểm thử ba vai trò](evidence/desk-three-roles-2026-12-18.md).

OC-05 chuyển từ chuẩn bị sang triển khai theo [thứ tự bàn giao](../architecture/14-oc05-readiness.md) và [EXE-01 đến EXE-12](../../openspec/changes/build-station-dashboard-and-execution-workflow/specs/station-dashboard-and-execution/spec.md). Giữ ranh giới ba vai trò và phân biệt người thao tác, người thực hiện, người xác nhận chuyên môn. Tận dụng migration 040 và luồng cập nhật tại quầy. Bắt đầu với một phiên thật trên dữ liệu giả trong PostgreSQL cô lập. [Kết quả và giới hạn](evidence/oc05-execution-2026-12-18.md) · [Đầu việc](../../openspec/changes/build-station-dashboard-and-execution-workflow/tasks.md).

Chờ nhận và review [Stitch 50–57](../design/stitch/11-oc05-prompts.txt) trước khi làm giao diện tương ứng. Phạm vi này không bao gồm commit OC-05, đẩy mã, lưu trữ gói, triển khai OC-06, cài máy khách hoặc nghiệm thu thay phòng khám.

## OC05-UI-20261218

18/12/2026 · Chủ dự án đã hoàn thành Stitch 50–57 và yêu cầu review, tối ưu, tiếp tục OC-05 tại máy. Từ chờ mẫu sang đã nhận và rà [43 khung](../design/stitch/12-oc05-review.md). [Kết quả và giới hạn](evidence/oc05-ui-2026-12-18.md). Triển khai trên bảng trung tâm với ba vai trò, giữ xác nhận chung, phân biệt người thao tác và người thực hiện, kiểm phiên khi mở lại. Phạm vi [EXE-01…12 và các ca kiểm](../../openspec/changes/build-station-dashboard-and-execution-workflow/tasks.md). Không mở OC-06, không phê duyệt UAT hay commit.

## OC05-FINAL-20261218

18/12/2026 · Chủ dự án yêu cầu hoàn thành 20 mục còn lại của OC-05, rà soát và chạy lại OC-01 đến OC-05 rồi mở demo tại máy. Từ [33/53 ở mốc giao diện](#oc05-ui-20261218) sang [53/53 đầu việc có bằng chứng cục bộ](../../openspec/changes/build-station-dashboard-and-execution-workflow/tasks.md). Đã kiểm lại ba vai trò tại quầy. Không thay đổi quyền, các ngưỡng do người dùng cấu hình hay quy tắc tính buổi.

[Đối chiếu đầu việc, mã nguồn, lệnh kiểm và giới hạn](evidence/oc05-final-2026-12-18.md) · [EXE-01 đến EXE-12](../../openspec/changes/build-station-dashboard-and-execution-workflow/specs/station-dashboard-and-execution/spec.md) · [Ảnh 50–57](evidence/oc05-ui/index.html). Tách kết quả bản QA đóng gói trên máy phát triển khỏi cài đặt tại phòng khám. Trạng thái chờ chủ dự án dùng thử. Chưa phê duyệt UAT, chưa commit OC-05, chưa mở phần tiếp theo của OC-06 hay triển khai máy khách.

## OC06-REPORTING-20261218

18/12/2026 · Sau [mốc OC-05 tại máy](#oc05-final-20261218), chủ dự án yêu cầu tiếp tục triển khai. Theo thứ tự phụ thuộc, tiếp tục phần cục bộ của [OC-06](../../openspec/changes/harden-security-rbac-reporting-and-ops/tasks.md). Từ IAM 020 và R3.1 đã có 21/88 sang 34/88 với kiểm thử thu hồi phiên, khôi phục mã tài khoản, tính KPI, xuất Excel theo người thực hiện, theo dõi ngày bị đính chính và danh sách liệu trình vượt. Giữ nguyên ba vai trò. Sửa việc nhắc dư ngày bằng cách xét giờ kết thúc của toàn bộ thủ thuật trước và sau đính chính.

[SEC-01, SEC-04, SEC-06, SEC-07 và RPT-01…04](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md) · [ADR-0014](../../openspec/changes/harden-security-rbac-reporting-and-ops/adr/0014-daily-export-reconciliation.md) · [Đối chiếu tác vụ, kiểm thử và việc còn mở](evidence/oc06-reporting-2026-12-18.md). Sửa bộ đếm bỏ sót R3.1 và cập nhật tiến độ hiện tại của OC-02, OC-03, OC-04 và OC-06 theo các ô đã đánh dấu. Đã thử luồng lưu tệp qua Electron Main bằng dữ liệu giả. KPI đang ở phần tính toán. [Stitch 58–61](../design/stitch/13-oc06-account-prompts.txt) và [62–64](../design/stitch/14-oc06-daily-prompts.txt) chờ thiết kế. Không thay đổi dữ liệu thật, vận hành sao lưu, cấp quyền triển khai tại phòng khám, tự nghiệm thu hoặc commit.

## OC06-DESK-UI-20261218

18/12/2026 · Chủ dự án đã báo hoàn tất Stitch 58–64 và yêu cầu tiếp tục. Sau [mốc báo cáo](#oc06-reporting-20261218), đã nhận và [rà soát 37 khung trong bản xuất (6)](../design/stitch/15-oc06-review.md), giữ 175 khung cũ. Chuyển từ chờ thiết kế sang triển khai tại máy với ba vai trò đã chốt. Nối giao diện tài khoản, mật khẩu tạm, mã riêng của Owner, báo cáo ngày, nhắc xuất lại và liệu trình vượt. Dùng chung hộp xác nhận và ngăn chi tiết. Giữ tên tệp theo ngày, chọn nơi lưu qua Electron Main, dùng lại bộ đọc lịch sử và cập nhật nhắc bằng xác nhận của máy chủ. Giữ Mô phỏng ở đường dẫn hiện có.

[SEC-01…06 và RPT-02…04](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md) · [Đầu việc 3.7, 3.10 và phần giao diện ngày của 5.6](../../openspec/changes/harden-security-rbac-reporting-and-ops/tasks.md) · [Bằng chứng, cách dùng và giới hạn](evidence/oc06-ui-2026-12-18.md). Tiến độ kiểm tại máy từ 34 lên 36/88. Vẫn mở 3.13 và 5.6, gồm xác minh bàn giao từ bộ cài và KPI vận hành. Không mở thêm giao diện chưa có mẫu, không sửa dữ liệu thật, không tự duyệt UAT, commit, đẩy mã hay triển khai tại phòng khám.

## OC06-KPIS-20261218

18/12/2026 · Chủ dự án yêu cầu tiếp tục OC-06 theo kế hoạch và gửi một lượt tất cả prompt còn lại trong chat. Sau [mốc 58–64](#oc06-desk-ui-20261218), tách các phần có thể triển khai ở máy chủ khỏi giao diện cần Stitch. Có [47 mã 65–75](../design/stitch/16-oc06-remaining-prompts.txt), hai kích thước và một bản in A4 cho phiếu 67B. Giữ 01–64. Chưa nhận thiết kế mới, chưa thêm các màn hình này vào demo.

[Đầu việc 4.3, 4.4, 5.1, 5.5 và 5.8](../../openspec/changes/harden-security-rbac-reporting-and-ops/tasks.md) · Từ 36 lên 41/88 đầu việc kiểm tại máy. Đã nối báo cáo KPI, xuất tổng hợp Excel riêng và đọc nhật ký có phân quyền theo [RPT-01, RPT-02 và SEC-03](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md). Dùng lịch sử có mốc hiệu lực. Khi thiếu căn cứ, trả rõ dữ liệu còn thiếu. Tách báo cáo cũ khỏi thay đổi phiên bản danh mục. [Bằng chứng và giới hạn](evidence/oc06-kpis-2026-12-18.md). Không tự nghiệm thu, commit, triển khai thật hay thao tác dữ liệu của phòng khám.

## OC06-DESK-65-68-20261218

18/12/2026 · Sau [mốc KPI](#oc06-kpis-20261218), chủ dự án gửi bản xuất Stitch (7), yêu cầu rà soát toàn bộ và tiếp tục OC-06. Đã [kiểm 95 khung 65–75](../design/stitch/17-oc06-review.md) và triển khai 65–68 tại máy. Giữ đúng người thực hiện, mã bệnh và thủ thuật lịch sử. Chặn trùng khoảng giờ của cùng bệnh nhân giữa phiếu và Excel, không tự thay người đã nghỉ. Tách tệp tổng hợp khỏi xác nhận tệp ngày, nhật ký chỉ đọc cho OWNER/ADMIN.

[SEC-02/03, RPT-01/02 và OPS-01](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md) · [Đầu việc 5.6, 5.7, 6.1–6.3, 6.33, 6.37, 6.38](../../openspec/changes/harden-security-rbac-reporting-and-ops/tasks.md) · [Kiểm thử và giới hạn](evidence/oc06-desk-65-68-2026-12-18.md). Từ 41 lên 49/88. Chưa nghiệm thu, cài lên máy khách, commit hay triển khai.

Theo yêu cầu xem các mẫu điều hướng dọc, đã tách ba phương án so sánh tại hai cỡ ngoài ứng dụng. Trạng thái đề xuất, chưa chốt thay thế thanh ngang. Phân quyền và quy trình Stitch giữ nguyên.

## NAV-A · Chốt hướng thiết kế sidebar dọc

Chủ dự án chọn mẫu A sau khi xem ba phương án và yêu cầu gửi prompt trực tiếp để thiết kế lại các khung 01–75 trên Stitch. Quyết định này thay trạng thái đề xuất ở [mốc 65–68](#oc06-desk-65-68-20261218). Thay hàng phân hệ ngang trong vùng làm việc đã đăng nhập bằng sidebar xanh ngọc trái 212 px ở 1440×900, 96 px có nhãn ở 1024×768. Bản gọn mở phủ 212 px. Giữ tab nội dung, Tình trạng hệ thống trong menu người trực và các trạng thái độc lập như đăng nhập, in A4, khay và công cụ Windows. Đưa Tài khoản và Nhật ký lên sidebar theo [quyền hiện hành](../architecture/03-backend-lld.md#5-ma-tran-quyen-hanh-dong).

Đối chiếu [danh sách khung](../design/stitch/README.md), [luồng 65–75](../design/stitch/17-oc06-review.md) và [thanh điều hướng hiện tại](../../src/frontend/src/features/resources/Navigation.tsx). Khi nhận bản Stitch, kiểm đổi phân hệ, vai trò, mở phủ, Escape, bản nháp và focus theo [UI-09/10](../architecture/07-desktop-ui-review.md). Đã chốt phương án thiết kế. Chưa thay đổi mã ứng dụng. Kiểm thử sidebar trong ứng dụng vẫn là Not Run.

## OC06-SIDEBAR-V2-20261218

18/12/2026 · Chủ dự án gửi ZIP Stitch (8), yêu cầu rà soát, tối ưu và triển khai Sidebar A cho ứng dụng, tiếp tục nhóm 65–75. Quyết định này thay trạng thái chờ thiết kế tại NAV-A. Áp dụng thanh điều hướng dọc 212/96 px sau đăng nhập. Giữ màn hình độc lập, menu người trực và tab cấp hai. Khi đang đối chiếu chỉ mở các nhóm phục hồi. Giữ quyền ba vai trò. Chủ đối chiếu quyền trước khi các tài khoản khác hỗ trợ.

Đã kiểm [thiết kế](../design/stitch/18-sidebar-v2-review.md), [giao diện tại máy](evidence/oc06-v2/index.html), giám sát, phiên hạn chế, bản sao logic, bản nền vật lý và WAL trong môi trường thử tách biệt. [SEC-03, OPS-01–10 và kịch bản OPS-05](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md) · [Đầu việc](../../openspec/changes/harden-security-rbac-reporting-and-ops/tasks.md) từ 49 lên 56/88 · [Bằng chứng và giới hạn](evidence/oc06-v2-2026-12-18.md).

73–75 mới có công cụ kiểm tra điều kiện. Các phần Windows Service, Task Scheduler, WAL ngoài máy, S3 và diễn tập tới khi vận hành an toàn còn mở. Chưa nghiệm thu OC-06, chưa triển khai máy khách, commit, push hoặc archive.

## OC06-WINDOWS-20261218

Ngày 18/12/2026, chủ dự án giao tiếp 32 đầu việc OC-06, kiểm lại OC-01–06, mở demo và yêu cầu đối chiếu trực tiếp mã Smart Weighbridge. Phạm vi local, dữ liệu giả, không có quyền cài lên máy khách hoặc gửi dữ liệu ra ngoài. Mốc trước là 56/88 trên nền main 0c3befb. Trạng thái đang triển khai.

Sau khi kiểm tra lại mẫu tại 4b2c2e4, áp dụng nhận dạng thư mục, thử ghi và kiểm tệp trước khi dùng, giữ khóa phục hồi riêng của Owner. Tách kiểm thử chương trình cục bộ với nghiệm thu cài thật như guard-standalone-update. Giữ PostgreSQL 18, WAL và toàn bộ thế hệ sao lưu. Lần đầu kiểm bản sao trên Windows không đọc được manifest. Giữ mục phục hồi mở đến khi kiểm được dữ liệu và độ sẵn sàng sau đối chiếu.

[SEC-06, RPT-01/02 và OPS-02/04/05/07–10](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md) · [Đầu việc](../../openspec/changes/harden-security-rbac-reporting-and-ops/tasks.md) · [Đối chiếu và kết quả](evidence/oc06-windows-2026-12-18.md).

Rà soát mã và kiểm hồi quy OC-01–06 đã qua. Checklist hiện ghi 75/88 việc đạt bằng chứng, hoàn thành thêm 19/32 việc của đợt này. Đã chạy diễn tập PITR trong cụm PostgreSQL 18 Windows tách biệt và mở bản demo dữ liệu giả. Mười ba mục có điều kiện nghiệm thu còn mở trong [hồ sơ kiểm chứng](evidence/oc06-windows-2026-12-18.md). Chưa áp dụng lên máy phòng khám.

## OC06-INSTALLER-20261218

Ngày 18/12/2026, chủ dự án giao tiếp 13 mục OC-06, yêu cầu dùng mã Smart Weighbridge cho cài, nâng cấp và gỡ cài rồi cập nhật bằng chứng. Áp dụng trên main 0c3befb với baseline 75/88 đã ghi ở đợt trước. Thử với chương trình và PostgreSQL giả lập riêng. Môi trường thực thi không có token quản trị Windows. Không có thông tin kho S3 của phòng khám.

Dùng lại mô hình khóa từ `standalone-installer.nsh`, kiểm lại biên nhận từ `standalone-storage.mjs` và phục hồi đổi thư mục từ `maintenance/index.mjs` tại revision 4b2c2e4. Bản cài trạng thái hiện tại có 26 bảng tới migration 040. Bộ bảo trì chỉ đổi giữa các gói dùng cùng chuỗi SQL đã kiểm. Bản có thay đổi SQL bị chặn trước khi ghi vì chưa có migration kế tiếp đã duyệt. Gỡ ứng dụng đưa thư mục chương trình ra khỏi đường dẫn chạy, giữ thư mục dữ liệu, cấu hình, WAL và sao lưu tại vị trí cũ. Cài lại cùng gói gắn lại hồ sơ cũ.

[OPS-02/05/07–10](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md) · [Bằng chứng đợt cài và bảo trì](evidence/oc06-installer-2026-12-18.md).

## OC06-CLOUDINARY-20261218

Chủ dự án xác nhận dùng Cloudinary và không dùng AWS. Quyết định thay đích S3 ở ADR-0013 trước đây. Phía Windows giữ định danh cụm, hai phiên bản tối thiểu tại máy, mã hóa trước khi gửi, lịch 00:00, bảo vệ WAL và quy tắc Owner giữ khóa. Tách bản mã thành asset raw/authenticated nhỏ để phù hợp giới hạn mỗi tệp. Yêu cầu API key chỉ thêm và đọc trong thư mục dành riêng. Giữ bằng chứng S3 cũ là lịch sử, không dùng để chấm nghiệm thu Cloudinary.

[ADR-0013 cập nhật](../../openspec/changes/harden-security-rbac-reporting-and-ops/adr/0013-local-backups-s3-and-alerts.md) · [OPS-02/04/09](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md) · [Kết quả kiểm thử](evidence/oc06-installer-2026-12-18.md).

Kết quả đợt thử cài là 79/88. Chốt bằng chứng 6.19 và 6.24–6.26 ở mức đã chạy tại máy. Bản NSIS Check chạy thành công ở chế độ ngoại tuyến. Còn 9 mục liên quan quyền dịch vụ và lịch trên Windows sạch, đo PC đích, quyền Cloudinary thật và chuyển máy. [Ma trận chứng cứ](evidence/oc06-installer-2026-12-18.md).

## OC06-PC-ACCEPTANCE-20261218

Chủ dự án giao tiếp 9 mục của OC-06 theo mốc 79/88. Chủ dự án xác nhận dùng PC hiện có cho thử cài và gỡ bản ClinicFlow thử, không yêu cầu VM. PC được kiểm Windows 11 x64 build 26300, tài khoản có thể xin quyền quản trị qua UAC, không có dịch vụ ClinicFlow trước khi thử. Phiên này dùng thư mục và dữ liệu giả riêng. Kiểm PC hiện có không thay bằng chứng Windows sạch hoặc quyền Cloudinary thật. Chủ dự án sẽ chuẩn bị thư mục và khóa thử có quyền giới hạn.

Nâng cấp, gỡ và gắn lại đã chạy với bộ dữ liệu giả trên PC. Sau khi gắn lại, Owner thử đăng nhập được và các bản sao lưu giữ đúng SHA-256. Bài HTTPS tại quầy phát hiện đổi mật khẩu đồng thời với ghi nhận hoạt động phiên có thể trả HTTP 500. SEC-05 đã tái hiện trước khi sửa thứ tự khóa và xác nhận phiên cũ bị thu hồi sau sửa. Bài sao lưu chạy bù cũng tái hiện hai mốc PostgreSQL lệch một giây ở biên đồng hồ trên đúng cụm. Phép kiểm nguồn chuyển sang đối chiếu PID của listener với PID đã ghi tại thư mục dữ liệu. Chốt 6.23, 6.35 và 6.39, tổng 82/88. Giữ các mục phụ thuộc Windows sạch, cold boot, Cloudinary thật, chuyển máy và tải đại diện ở trạng thái mở.

[Tiêu chí và bằng chứng từng đợt](evidence/oc06-acceptance-2026-12-18.md) · [Checklist OpenSpec](../../openspec/changes/harden-security-rbac-reporting-and-ops/tasks.md).

## OC05-OC06-LOCAL-CHECKPOINT-20261218

Ngày 18/12/2026, chủ dự án cho phép tạo một commit Git cục bộ trên main cho phần đã triển khai OC-05 và OC-06, cùng cập nhật OpenSpec về Cloudinary và bằng chứng kiểm thử. Checkpoint tập hợp mã, tài liệu và bằng chứng đã kiểm trên nền `0c3befb`. OC-05 có 53/53 mục đã kiểm tại máy. OC-06 có 82/88 mục, giữ nguyên sáu mục 6.27, 6.28, 6.30, 6.31, 6.32 và 7.1. Cloudinary thật và nghiệm thu tại phòng khám vẫn chờ xác minh. Phạm vi được giao là Git cục bộ, chưa push hoặc archive. Trước khi lưu, chạy lại OpenSpec validate strict, schema intent-driven, doctor, kiểm quy trình và npm run check. Toàn bộ đạt, gồm 306 bài unit, HTTP và frontend cùng 115 bài tích hợp PostgreSQL trên dữ liệu thử.

[OC-05 và bằng chứng hồi quy](evidence/oc05-final-2026-12-18.md) · [OC-06 và bằng chứng kiểm Windows](evidence/oc06-acceptance-2026-12-18.md) · [Quyết định Cloudinary](#oc06-cloudinary-20261218) · [Checklist OC-06](../../openspec/changes/harden-security-rbac-reporting-and-ops/tasks.md).
