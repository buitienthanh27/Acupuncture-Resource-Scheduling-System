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
