# Hồ sơ quyết định và bằng chứng

ID `SDP-RECORDS`, phiên bản 1.0 pilot local. Owner: chủ dự án. Các hồ sơ bên dưới phân biệt quyết định thật, kết quả kiểm tra và việc dự kiến. Mẫu chưa thực hiện ở [templates](../process/templates.md), quy tắc ở [handbook](../process/handbook.md).

## Chỉ mục

Bản sửa đang chờ review: [REVIEW-FIX-20261202](#review-fix-20261202), cùng DEC-PRODUCT-036..040 và CHECK-DOC-20261202 ở cuối hồ sơ. Các số lượng/trạng thái trong record ngày trước giữ nguyên như snapshot lịch sử.

| ID | Loại | Trạng thái và nguồn |
| --- | --- | --- |
| DEC-SDP-SOLO-001 | Chốt phương án quy trình và roadmap | Quyết định của người dùng, [hồ sơ gốc](../../openspec/changes/archive/2026-11-28-establish-solo-development-process/proposal.md) |
| DEC-SDP-SOLO-002 | Tiếp tục công việc và commit baseline local | Chỉ dẫn người dùng được ghi ở phần dưới |
| BASE-P0-001 | Baseline trước thay đổi | [71 file và SHA-256](../process/evidence/p0-baseline.json), Git commit af7c1f6 |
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

Ngày thực hiện: 12/11/2026, Asia/Saigon. Lệnh `node scripts/check-process.mjs --pilot --report Docs/process/evidence/p0-checks.json` trả exit code 0: 7 checks và 6 pilot cases Passed, không có issues. [Output có thời điểm, CLI command/exit code và từng case](../process/evidence/p0-checks.json).

Các checks gồm contract schema, links/companion/traceability, nội dung ADR index, skill metadata/guard, schema validation, strict change validation và doctor. Pilot chạy CLI thật trong fixture riêng, không dùng dữ liệu ứng dụng:

1. Chỉ có README/glossary trong ADR: thiếu index nên ADR chưa done, tasks blocked.
2. Không có quyết định đáng kể: index Not Applicable có lý do mở dependency mà không tạo ADR giả.
3. Có ADR thật của fixture: index liên kết đúng, status Proposed giữ nguyên, không suy ra phê duyệt.
4. Index ghi Not Applicable nhưng còn ADR thật: content checker phát hiện mâu thuẫn.
5. Index thiếu lý do: CLI thấy file nhưng content checker phát hiện thiếu; tách hai lớp kết luận.
6. Chỉ có spec glossary: main spec thiếu nên specs không done, tasks blocked.

Fixture là dữ liệu tổng hợp có nhãn riêng, không phải ADR/gate của dự án. Đã cleanup đúng root tạm sau khi xác minh đường dẫn tuyệt đối; `.git` và tài liệu người dùng không bị xóa.

Validator `skill-creator/scripts/quick_validate.py` đã chạy cho cả 16 skills, exit code 0 cho từng skill; [kết quả](../process/evidence/skill-validation.json). Lần đầu validator Not Run vì thiếu PyYAML; đã tải PyYAML 6.0.3 vào `tmp/p0-python` được ignore, rồi chạy lại thật. Không cài dependency ứng dụng. Metadata compatibility được giữ dưới `metadata.compatibility` để phù hợp các trường validator chấp nhận, không xóa thông tin giới hạn runtime.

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
- `openspec validate establish-clinicflow-local-foundation --strict --json` đạt sau sửa warning phần mô tả Draft phía trên section không được sync; schema `intent-driven` valid và doctor healthy. Warning ban đầu và lần kiểm tra lại được ghi trong [evidence](../process/evidence/foundation-planning-checks.json), không gọi lần đầu là Passed.
- Đã đọc lại nguồn primary .NET 11/Npgsql ở design; metadata provider stable và dependency được ghi đúng. Chưa chạy restore/build/provider integration để xác nhận runtime.
- Kiểm kê read-only qua CLI hiện hành: SDK 10.0.102/10.0.301, Node 24.13.0, npm 11.6.2; chưa thấy SDK 11 trong danh sách active dotnet. Docker CLI 29.3.1 có nhưng Linux engine named pipe chưa sẵn sàng; psql/pg_ctl không nằm trên PATH, chưa suy ra mọi PostgreSQL ngoài PATH đều không tồn tại. Không khởi động service/cài SDK hoặc database ở bước planning.
- Ba SHA-256 DOCX/PDF/XLSX vẫn khớp source inventory. Chưa có source app hay actual application tests để ghi Passed; chưa phê duyệt G1–G7, nghiệm thu nội bộ hoặc khách hàng chỉ từ các file/CLI này.

## GIT-FND-PLAN-001 — Checkpoint cần quyết định riêng

Đã chuẩn bị [manifest checkpoint](../process/evidence/foundation-planning-checkpoint.json) cho phần P0 đã triển khai local, discovery/quyết định và planning foundation hiện hành. Manifest liệt kê file/byte/hash cụ thể; nguồn DOCX/PDF/XLSX không thay đổi, HTML demo local mới không thuộc danh sách. Dự kiến một commit local trên main với message `chore: checkpoint process and ClinicFlow foundation planning`; chưa staging hoặc commit.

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

Ngày ghi 12/11/2026, Asia/Bangkok. [Report authoring](../process/evidence/requirements-authoring-checks.json) giữ kết quả thực sự chạy và hash năm tài liệu đọc chính. Kiểm tra 16 Markdown mới/ảnh hưởng: liên kết local/anchor, companion, encoding, fence và whitespace; mapping đủ 25 stories tới 67 scenarios trong 25 khối Gherkin, 28 rules, 12 NFR và 9 mục review không trùng ID. Cả ba hash nguồn khớp inventory, HTML demo giữ nguyên; foundation vẫn 0/21 tasks và chưa có src/tests ứng dụng.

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

Ngày ghi 12/11/2026, Asia/Bangkok. [Report v0.2](../process/evidence/requirements-revision-02-checks.json) giữ actual checks và hash 9 tài liệu đọc chính; report v0.1 giữ nguyên như lịch sử. Kiểm tra 24 Markdown mới/ảnh hưởng, gồm 18 file requirements/companion: cấu trúc, bảng, links/anchors, companion và whitespace đạt. Mapping 30 stories tới 83 AC không trùng ID; giữ 67 AC gốc, bổ sung 16 AC, trong đó 5 AC thuộc 2 stories Candidate. Registry đủ 32 BR, 15 NFR, 12 nhóm xử lý review và 9 câu hỏi chưa tự đóng.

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

Ngày ghi 13/11/2026, Asia/Bangkok. [Evidence v0.3](../process/evidence/requirements-revision-03-checks.json) lưu kiểm tra tài liệu thực sự chạy, CLI outputs và input hashes; evidence v0.1/v0.2 giữ nguyên như lịch sử. Đối chiếu 40 Markdown ảnh hưởng: links/anchors, bảng, fences, encoding, whitespace và companion; inventory 35 stories, 30 Feature/83 AC cũ, 13 requirements/26 scenario mới, 32 BR, 15 NFR, 12 RR và 9 câu hỏi Q hiện có. Checklist dispatch 0/31 và foundation 0/21; không có src/tests ứng dụng.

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

[Evidence](../process/evidence/nodejs-baseline-change-checks.json) lưu input hashes, sources và kết quả actual. Schema intent-driven, doctor, strict validation cả 3 changes và process checker 7 checks đạt; các lệnh CLI được chạy qua cơ chế cấp quyền môi trường cần thiết để đọc công cụ ngoài sandbox. Rà 32 Markdown/101 links, anchors, companions, fences/encoding/whitespace; foundation giữ 8 requirements/15 scenarios/0 trên 21 tasks, dispatch 0 trên 31 tasks. ADR-0001 foundation Accepted cho hướng nền tảng, implementation design/gates vẫn xét riêng.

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

Trạng thái: Passed trong phạm vi kiểm tra tài liệu và tooling local, ngày02/12/2026. [Report hiện hành](../process/evidence/review-remediation-2026-12-02.json) có lệnh, môi trường, Git base revision, SHA-256 inputs và kết quả từng check; [lịch sử kiểm tra/retest](../process/evidence/review-remediation-2026-12-02-check-history.json) giữ cả lần Git whitespace lỗi và lần sửa đạt. [Snapshot kiểm tra đầu](../process/evidence/review-remediation-2026-12-02-initial.json) giữ như bằng chứng của lượt trước.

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

Đã đọc architecture sources và đối chiếu code mẫu của E:/travel-agent, HEAD650bb0ea8972a25d2246a105017d67f091ea6eb5. [Reference inventory](../process/evidence/planning-checkpoint-2026-12-02-reference.json) giữ SHA-256 của 15 source files, HEAD/status selected files và kiểm tra bảo toàn 4 original inputs; HEAD không thay cho hash working tree. Kho tham chiếu chỉ đọc; không đưa code, dependencies, seed data hoặc Git changes của travel-agent vào ClinicFlow.

Nguồn chính là project-structure.md, các phần Architecture/Repository/UseCase/Presentation/Testing trong clean-architecture-fastapi-ai-prompt-v2.md và openspec/config.yaml. Code repository/UoW/UseCase/DTO/mapper/router/bootstrap minh họa tương ứng. development.md còn MySQL/mock auth/paths cũ và diagrams.md là demo/lorem, không dùng làm baseline. [Backend mapping](../architecture/03-backend-lld.md#11-nen-tham-chieu-travel-agent-cho-buoc-34) nối nguồn với Domain/Application/Infrastructure/Presentation/Bootstrap, Express/Zod/pg và frontend React/Vite cùng test plan tương ứng. LLM/Redis/RAG/SQLAlchemy/Dishka trong kho mẫu không tự mở scope hoặc thay stack đã chốt.

### GIT-PLANNING-20261202

Checkpoint gồm các bản sửa tài liệu và công cụ kiểm tra đã chuẩn bị trong working tree; index ban đầu trống, branch main và Git identity đã được cấu hình. Không có non-sample commit hooks được quan sát. Git blob của HTML/DOCX/PDF/XLSX tại Docs/_archive/original-inputs khớp nguyên bản ở parent sau staging theo core.autocrlf=true hiện hành, vì vậy đây là di chuyển bảo toàn nội dung; không đổi cấu hình Git hoặc bytes file archive trên đĩa. Retired glossary companions bị loại theo chỉ dẫn cleanup đã có; không tạo companions mới. Ứng dụng/src vẫn chưa tồn tại; mọi task ứng dụng giữ unchecked.

Commit message dự kiến: docs: checkpoint ClinicFlow MVP planning and architecture review boundary. Định danh commit được báo trong kết quả Git/final sau khi thực hiện, không ghi một SHA tương lai vào record. Sau khi checkpoint này có mặt trên main, quyền commit một lần đã dùng; bước 3–4 và commit/push về sau vẫn cần chỉ dẫn tương ứng. Không coi việc proposal đã nằm trên main là owner đã duyệt G3/G4.

### CHECK-CHECKPOINT-20261202

Trạng thái: Passed trong phạm vi tài liệu/tooling local, ngày 02/12/2026. [Report checkpoint](../process/evidence/planning-checkpoint-2026-12-02-checks.json) ghi lệnh, môi trường, parent revision và SHA-256 của đầu vào kiểm tra; không thay thế các report lịch sử của lượt sửa trước.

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

Staging/commit chỉ thực hiện sau khi kiểm tra active đạt và staged scope khớp phần được ủy quyền. [Lịch sử staged checks](../process/evidence/planning-checkpoint-2026-12-02-git-checks.json) giữ lần staging với autocrlf=false làm lệch canonical HTML blob, lần diff dùng setting không đồng nhất, và kết quả cuối theo setting repository. Bốn original input Git blobs đã khớp parent; SHA-256 của 48 archive files trên đĩa không đổi. Whitespace lịch sử của archive được báo riêng; không đổi Failed thành Passed hoặc coi archive là tài liệu active.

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

Trạng thái: Passed trong phạm vi authoring local, ngày 02/12/2026. [Report authoring](../process/evidence/business-review-authoring-2026-12-02.json) giữ lệnh, môi trường, parent revision, input hashes và kết quả checks. Các report checkpoint trước được giữ nguyên.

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
| Bản được xem xét | BUSINESS-REVIEW-001 v1.0 trước cập nhật trạng thái, SHA-256 bbb1b8d681eb5ed4cf400c23f2f274406e922452b714b4927af01d2f8b76401a; nội dung nguồn giữ theo [evidence xác nhận](../process/evidence/business-confirmation-2026-12-02-source.json) |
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

Trạng thái: Passed trong phạm vi authoring local ngày 02/12/2026. [Report kiểm tra](../process/evidence/business-confirmation-2026-12-02-checks.json) ghi command/môi trường/parent revision/input hashes cho bản cập nhật trạng thái; không thay report authoring trước.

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

Passed trong phạm vi authoring local ngày 02/12/2026: openspec validate --all --strict --json --no-interactive đạt 11/11; openspec schema validate intent-driven --json hợp lệ; openspec doctor --json healthy; node scripts/check-process.mjs --report Docs/process/evidence/architecture-review-q01-2026-12-02.json đạt 9/9. [Report kiểm tra](../process/evidence/architecture-review-q01-2026-12-02.json) giữ command/môi trường/parent revision/input hashes và kết quả; không thay report business/checkpoint trước. Runtime vẫn Not Run.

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

Passed trong phạm vi authoring local ngày 02/12/2026: openspec validate --all --strict --json --no-interactive đạt 11/11; openspec schema validate intent-driven --json hợp lệ; openspec doctor --json healthy; node scripts/check-process.mjs --report Docs/process/evidence/architecture-review-q02-q08-2026-12-02.json đạt 9/9. [Report kiểm tra](../process/evidence/architecture-review-q02-q08-2026-12-02.json) giữ command/môi trường/parent revision/input hashes và kết quả; các report checkpoint/business/câu 1 được bảo toàn.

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

Passed trong phạm vi authoring local ngày 02/12/2026. OpenSpec strict đạt 11/11; schema intent-driven valid; doctor healthy; node scripts/check-process.mjs --report Docs/process/evidence/architecture-review-q07-q11-2026-12-02.json đạt 9/9. [Report hiện hành](../process/evidence/architecture-review-q07-q11-2026-12-02.json) giữ command/môi trường/parent revision/input hashes và actual result.

[Lần đầu chưa đạt](../process/evidence/architecture-review-q07-q11-2026-12-02-initial.json) được bảo toàn: strict trả exit1 do hai requirement SEC-01/OPS-02 dài hơn500 ký tự. Đã tách SEC-05 (mật khẩu tạm) và OPS-04 (retention) khỏi session/recovery, chuyển các ví dụ mới về nhóm tương ứng rồi retest đạt; không đổi kết quả lỗi đầu thành Passed.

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

Kiểm tra authoring local ngày03/12/2026 đạt9/9: OpenSpec strict11/11; schema intent-driven valid; doctor healthy; integrity links/anchors/fences, ADR/index, manifest26 và stable requirement/scenario/task IDs đều Passed. Lệnh `node scripts/check-process.mjs --report Docs/process/evidence/architecture-review-q12-q27-and-shift-cutoff-2026-12-03.json` ghi [report của lượt này](../process/evidence/architecture-review-q12-q27-and-shift-cutoff-2026-12-03.json), parent revision, môi trường và SHA-256 từng đầu vào. Report được làm mới sau cập nhật hồ sơ để gắn đúng working-tree inputs; report các lượt trước giữ nguyên.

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

[Báo cáo kiểm tra tài liệu](../process/evidence/architecture-review-q28-q33-2026-12-16.json) ghi 9/9 kiểm tra đạt, gồm OpenSpec strict 11/11, schema intent-driven và doctor. Sáu gói có 63 yêu cầu, 156 tình huống và 0/219 tác vụ triển khai hoàn thành. Lần gọi ban đầu không khởi chạy được bộ kiểm tra vì môi trường giới hạn không đọc được OpenSpec trong thư mục npm của người dùng. Chạy lại với quyền truy cập công cụ đã cài cho kết quả trên. Các kiểm tra này chỉ đánh giá tài liệu và cấu trúc đặc tả.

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

[Kết quả kiểm tra tài liệu và OpenSpec](../process/evidence/business-review-q35-q42-2026-12-16.json) ghi 9/9 mục đạt, gồm kiểm tra liên kết, 26 bảng, truy vết yêu cầu, schema intent-driven, OpenSpec strict 11/11 và doctor. Báo cáo lưu SHA-256 của 90 đầu vào. Đối chiếu với danh mục 199 tệp trước cập nhật cho thấy 35 tệp thay đổi trong phạm vi tài liệu, hướng dẫn và đặc tả. Danh mục quy tắc hiện hành và báo cáo kiểm tra là hai tệp bổ sung. Không có kết quả kiểm thử ứng dụng.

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

Kết quả cuối nằm tại `Docs/process/evidence/windows-standalone-2026-12-16-final.json`, gồm kiểm tra schema, OpenSpec strict, doctor, nội dung ADR, liên kết và cấu trúc tài liệu. Đã sửa liên kết tới tiêu đề Mobile cũ trong ADR-0002. [Lần xuất đầu](../process/evidence/windows-standalone-2026-12-16.json) báo thiếu chính tệp kết quả vì kiểm tra liên kết diễn ra trước khi tệp được tạo. Báo cáo cuối dùng đường dẫn văn bản để không phụ thuộc tệp chưa sinh. Các kiểm tra này không chứng minh đã tạo bộ cài hoặc đã phục hồi thành công.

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
- [Truy vết từng yêu cầu và dấu kiểm tra nguồn](../process/evidence/precode-trace-2026-12-16.json). Báo cáo kiểm tra quy trình tại `Docs/process/evidence/precode-review-2026-12-16.json`. Bằng chứng phiên bản trước giữ nguyên.
- Kết quả là review tài liệu. G3 còn review, G4 chưa phê duyệt. Không coi đề xuất xử lý phát hiện là quyết định sản phẩm, không triển khai, không chạy ứng dụng, không chuyển dữ liệu và không tự commit.

## UI-STITCH-20261216

Ngày 16/12/2026 · Chủ dự án yêu cầu tự thiết kế từng màn hình và chức năng trong Google Stitch trước khi làm UI. Sau khi xem mẫu thẻ xanh dương, chủ dự án loại mẫu đó và chọn B cho bảng điều phối.

- [Quy trình và phạm vi bàn giao](../design/stitch/README.md) · [ARC-09-S1/S2](../../openspec/specs/architecture-and-development-discipline/spec.md#requirement-arc-09-chủ-dự-án-thiết-kế-từng-giao-diện-trên-google-stitch) · [Kiểm tra UX](../architecture/07-desktop-ui-review.md).
- Gửi trước prompt, phong cách và mẫu minh họa bằng dữ liệu giả. Chủ dự án tạo và gửi bản Stitch. Rà UX rồi tối ưu trong phạm vi được giao. Áp dụng cả chức năng bổ sung trên màn hình cũ.
- [Mẫu 01](../design/stitch/01-board.md) dùng trắng ấm, xanh ngọc đậm, khoảng thở rộng và sơ đồ giường trực quan. Vị trí cố định và hàng chờ bên phải là đề xuất bố cục. Chưa nhận bản Stitch, chưa phê duyệt UI hay code. Không thay đổi quyền vận hành, nghiệp vụ hoặc phạm vi bản Windows.

## VERIFY-BEFORE-ACTION-20261216

Ngày 16/12/2026 · Chủ dự án yêu cầu kiểm chứng từng câu hỏi, đưa ra giải pháp hoặc phản biện có căn cứ và xác nhận chưa đến giai đoạn UI/UX. Áp dụng [quy tắc ra quyết định](../../AGENTS.md#cách-ra-quyết-định) cho toàn dự án theo [ARC-06](../../openspec/specs/architecture-and-development-discipline/spec.md#requirement-arc-06-phân-tích-và-kiểm-chứng-theo-phạm-vi).

- Đính chính thời điểm của [UI-STITCH-20261216](#ui-stitch-20261216). Hướng B là sở thích để tham khảo về sau. Không có yêu cầu thiết kế đang chờ chủ dự án. Giữ quy trình Stitch khi đến đúng đầu việc.
- Đối chiếu [checkpoint](#doc-checkpoint-20261202), [G3/G4](../process/handbook.md#quality-gates-g1g7) và [review trước triển khai](../architecture/06-precode-review.md). Commit local `ed206f1` hoàn thành mốc bước 1–2. Bản kế hoạch hiện hành của OC-01 còn thay đổi ngoài commit. G3 tiếp tục review, G4 vẫn On Hold. Không duyệt thay chủ dự án hay mở quyền triển khai.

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

**Bằng chứng.** Windows, Node.js 24.21.0, main `ed206f1e0e8588e7ae4aea4c6accf75df4707a6f` kèm thay đổi cục bộ. [Đối chiếu yêu cầu và nguồn tham chiếu](../process/evidence/architecture-review-q103-q108-trace-2026-12-17.json) gồm 94 yêu cầu, 419 kịch bản, 347 đầu việc chưa thực thi và 39 ADR, 13 tệp tham chiếu khớp SHA-256. Lệnh `node scripts/check-process.mjs --report Docs/process/evidence/architecture-review-q103-q108-2026-12-17.json` gồm OpenSpec strict toàn bộ, schema intent-driven và doctor. [Kết quả theo từng lệnh và mã băm đầu vào](../process/evidence/architecture-review-q103-q108-2026-12-17.json). Kiểm thêm liên kết và `git diff --check`. G3 In Review, G4 On Hold. Runtime, migration PG18, đo lịch, Excel, UI, sao lưu và diễn tập phục hồi đều Not Run. Không cấp quyền Apply, commit hoặc triển khai.

## ARCH-APPROVAL-OC01-20261217

**Quyết định ngày 17/12/2026, Asia/Bangkok.** Chủ dự án xác nhận “Oke chốt kiến trúc như vậy nhé” và giao tạo một commit local tài liệu cùng các spec trên main, sau đó bắt đầu OC-01 theo kế hoạch. Áp dụng cho [bản tổng hợp](../architecture/06-precode-review.md) sau câu 108 trên nền ed206f1, [kiểm tra và mã băm trước duyệt](../process/evidence/architecture-review-q103-q108-2026-12-17.json) và [ma trận sáu gói](../process/evidence/architecture-review-q103-q108-trace-2026-12-17.json). Thay thế trạng thái chờ duyệt trước đó trong phạm vi dưới đây. Giữ lịch sử các lần review.

- **G3 Approved** cho kiến trúc đã review của OC-01..06. Giữ ba module, năm trách nhiệm kiến trúc, pg và PostgreSQL 18, Express nội bộ và React trong Electron. Không duyệt thay thiết kế Stitch từng chức năng hoặc UAT.
- **G4 Approved cho OC-01** theo yêu cầu bắt đầu [29 đầu việc](../../openspec/changes/establish-clinicflow-local-foundation/tasks.md). Thực hiện tại workspace sau khi đối chiếu commit planning với main. Kiểm công cụ và phụ thuộc, chạy kiểm tra đơn vị, HTTP, build và môi trường thử cô lập. Phân biệt bằng chứng thật với Not Run. Không dùng dữ liệu khách, tạo bảng nghiệp vụ hay cài đặt dịch vụ. Rollback bằng dừng tiến trình thử, tách dữ liệu thử và quay về bản planning khi được giao. Không đụng dữ liệu phòng khám.
- **G4 các gói khác vẫn On Hold.** Một commit tài liệu gồm quy tắc/skill đi kèm, bằng chứng, glossary, Docs và OpenSpec. Thay đổi triển khai OC-01 để cục bộ chưa commit. Không tạo nhánh, push, archive hoặc triển khai cho khách. Ghi revision thực tế và bằng chứng chạy trong lần Apply.

## OC01-APPLY-20261217

**Triển khai local, 17/12/2026 Asia/Bangkok.** Theo [quyết định của chủ dự án](#arch-approval-oc01-20261217), đã tạo đúng một commit planning trên main `983fe9b59fcf216197cd7e9a61fe9e262a1eb490` từ ed206f1 với 175 tệp. Tại điểm bắt đầu Apply, Git sạch, đủ proposal, specs, design, ADR và tasks trên main. OpenSpec intent-driven ready 0/29. Chỉ thực hiện OC-01. Giữ nguyên 50 dòng có khoảng trắng cuối dòng trong hai tệp skill tham chiếu để bảo toàn bản sao. Không push hoặc commit code.

**Kết quả.** [Báo cáo kiểm chứng FND-01..13](../process/evidence/oc01-foundation-2026-12-17.md) và [mã băm bản làm việc](../process/evidence/oc01-foundation-files-2026-12-17.json). 28/29 đầu việc. Đã chạy install sạch, typecheck, lint, build, 40 kiểm thử Vitest, 6 kiểm thử với PostgreSQL 18.7, trình duyệt và Electron ẩn. Docker chỉ phục vụ thử nghiệm. Tắt container cuối lượt và giữ volume. Dùng chứng thư tạm theo tiến trình trong phiên thử, ghim đúng nguồn trong Electron, không sửa kho tin cậy Windows.

**Còn mở.** [5.1](../../openspec/changes/establish-clinicflow-local-foundation/tasks.md) có khung React/Vite kỹ thuật. [Đã chuyển prompt và mẫu](../design/stitch/README.md), chờ thiết kế của chủ dự án rồi mới thực hiện phần hiển thị và xác minh lại FND-03. G5 In Review. Không xác nhận Done, UAT, sync hoặc archive. Không áp dụng OC-02..06.

## OC01-STITCH-20261217

**Nguồn và phạm vi.** Chủ dự án gửi [ClinicFlow Desktop Connection States](https://stitch.google.com/projects/5813312897090601705) ngày 17/12/2026. [Bản xuất và rà UX](../design/stitch/02-connection-review.md) ghi dấu SHA-256, bốn khung 1440×900 và khung lỗi 1024×768. Theo [G4 của OC-01](#arch-approval-oc01-20261217), chỉ triển khai kết nối tại máy. Giữ nguyên thiết kế trên Stitch. Áp dụng bố cục của khung nhỏ cho ba trạng thái còn lại.

**Thay đổi.** Đã giải quyết phần còn mở của [lần kiểm 28/29](#oc01-apply-20261217). [Đầu việc 5.1](../../openspec/changes/establish-clinicflow-local-foundation/tasks.md) chuyển từ khung kỹ thuật ẩn sang màn hình kết nối React hiển thị trong Electron. Thử lại giữ focus và ngăn lệnh lặp. Kết quả /health/live chỉ xác nhận phản hồi của dịch vụ. Đã sửa lỗi ẩn cửa sổ ở bản chạy thường.

**Kết quả.** [Kiểm chứng FND-03 S1–S2, FND-13 và tám ảnh](../process/evidence/oc01-ui-2026-12-17.md) · [Mã băm](../process/evidence/oc01-ui-files-2026-12-17.json). Hoàn thành 29/29 đầu việc triển khai, 41 bài Vitest và 6 bài PostgreSQL đạt. Kiểm trình duyệt, Electron ẩn và hiển thị cửa sổ thật đạt. G5 In Review để chủ dự án đánh giá. Không xác nhận UAT, commit code, push, archive hay cấp quyền OC-02..06.

## OC01-APPROVED-OC02-START-20261217

**Quyết định ngày 17/12/2026, Asia/Bangkok.** Chủ dự án chốt OC-01, yêu cầu một commit local trên main cho toàn bộ OC-01 rồi triển khai OC-02 theo kế hoạch. Thay thế trạng thái chờ G5 của [OC-01](#oc01-stitch-20261217) và chờ G4 của riêng OC-02 trong [phạm vi đã duyệt](#arch-approval-oc01-20261217).

- **G5 Approved cho OC-01.** [29/29 đầu việc](../../openspec/changes/establish-clinicflow-local-foundation/tasks.md) trên nền 983fe9b. Đối chiếu [100 tệp và 8 ảnh](../process/evidence/oc01-ui-files-2026-12-17.json) khớp SHA-256 trước commit, [kiểm chứng](../process/evidence/oc01-ui-2026-12-17.md) và [kiểm tra quy trình](../process/evidence/oc01-ui-checks-2026-12-17.json). Giữ các giới hạn đã ghi về môi trường thử và UAT.
- **G4 Approved cho OC-02** theo [48 đầu việc](../../openspec/changes/define-core-clinical-resources-and-catalog/tasks.md) sau commit OC-01. Chỉ dùng môi trường thử cô lập. Chưa giao commit OC-02, sync, archive, push, triển khai cho khách hoặc các gói sau. Giữ quy trình Stitch cho từng giao diện mới.

## OC02-010-OC06-020-20261217

**Mốc và thẩm quyền.** Sau commit local OC-01 `1350d1f5aa9333cbee6aaceab3cdadfe5b0cebed` trên main, Git sạch, đã kiểm tra đủ artifact của OC-02, schema intent-driven, 0/48. Kiểm xong migration 010 sau lần chạy `npm run check` trên Windows với PostgreSQL 18 thử, 59 bài đơn vị/HTTP/giao diện và 19 bài PostgreSQL đạt. Chưa xác nhận tích hợp IAM từ các cổng thử này.

**G4 Approved bổ sung có giới hạn.** Chủ dự án trả lời ngày 17/12/2026 “Cho phép làm riêng phần 020 của OC-06 sau khi kiểm xong 010. Chưa mở các phần khác”. Sau 010 cho phép [lát cắt SEC của OC-06](../../openspec/changes/harden-security-rbac-reporting-and-ops/tasks.md) theo [manifest](../architecture/02-database-lld.md#4-manifest-migration-va-thu-tu-phu-thuoc), kết nối quyền vào OC-02. Đã đối chiếu 20 tệp planning OC-06 với main, chưa đổi, CLI ready 0/87. Chưa cho phép các phần còn lại, tài khoản thật, phát hành, commit thêm hoặc push. Giao diện từng chức năng chờ Stitch.

## OC02-APPLY-IAM-020-20261217

**17/12/2026, Asia/Bangkok · In Progress.** Theo [quyền OC-02 và 020](#oc02-010-oc06-020-20261217), đã thực hiện 40/48 đầu việc OC-02 và 20/87 đầu việc OC-06 thuộc lát cắt IAM. Trước đó các cổng danh mục chưa có nguồn phiên thực. Sau 020, API kiểm phiên do server quản lý, RBAC, cùng giao dịch cho dữ liệu, audit và chống ghi lặp. Chạy kiểm tra độc lập và tích hợp trên nền commit local `1350d1f`. [Kết quả, giới hạn, truy vết CAT/SEC](../process/evidence/oc02-010-iam-020-2026-12-17.md) · [SHA-256](../process/evidence/oc02-010-iam-020-files-2026-12-17.json).

**Còn mở.** [Prompt Stitch đã gửi](../design/stitch/03-resources-prompt.txt). Chưa nhận giao diện mới. Chờ tích hợp với ca tiếp nhận OC-03, trách nhiệm lâm sàng, SSE và bàn giao thật theo phụ thuộc. Không bật tài khoản hoặc ghi dữ liệu khi thiếu cấu hình triển khai đã xác minh. Không xác nhận G5 cho OC-02/OC-06, UAT, quyền bổ sung, commit mới, push, sync hay archive.

## OC02-RESOURCES-AND-NEXT-20261217

**17/12/2026, Asia/Bangkok · OC-02 In Progress.** Chủ dự án gửi bản Stitch đã chỉnh theo mẫu 08, yêu cầu “Oke hãy triển khai theo kế hoạch”. Trước đó Giường và máy mới có prompt. Đã [rà soát bản xuất và các điều chỉnh](../design/stitch/03-resources-review.md), triển khai [5.1 và hợp đồng 5.7](../../openspec/changes/define-core-clinical-resources-and-catalog/tasks.md) trên nền main `1350d1f5aa9333cbee6aaceab3cdadfe5b0cebed`. [Kết quả kiểm tra CAT-01/02/03/06/08](../process/evidence/oc02-resources-2026-12-17.md). Chưa hoàn tất UI của 5.2/5.3/5.4/5.6, kiểm tại quầy và tự rà soát cuối gói. Chưa xác nhận G5 hoặc UAT.

**Quyền triển khai tiếp theo đã được giao theo thứ tự.** Trong cùng lượt, chủ dự án yêu cầu “xong O2 triển khải luôn 3 4 luôn nhé, không cần hỏi lại tôi, về báo cáo xuất ra tôi kiểm tra sau”. Trước đó quyền thực hiện giới hạn ở OC-02 và phần IAM 020. Sau khi hoàn tất OC-02, tiếp tục [OC-03](../../openspec/changes/implement-course-intake-and-initial-exam/tasks.md) rồi [OC-04](../../openspec/changes/introduce-configurable-automatic-dispatch/tasks.md) trong phạm vi kế hoạch đã chốt, không yêu cầu duyệt lại quyền thực hiện. Đã kiểm hai thư mục planning trên main không có khác biệt cục bộ. Thứ tự [migration](../architecture/02-database-lld.md#4-manifest-migration-va-thu-tu-phu-thuoc) là 010 → 020 → 030 → 031 → 040. Kiểm lại điều kiện kỹ thuật từng gói trước Apply. Việc chủ dự án kiểm báo cáo xuất để sau. Không mở OC-05, các phần OC-06 ngoài 020, commit mới, push, sync, archive hoặc triển khai máy khách. Giữ quy trình [nhận thiết kế Stitch](../design/stitch/README.md) theo từng chức năng.

## OC02-STITCH-REVIEW-20261217

**17/12/2026, Asia/Bangkok · OC-02 In Progress.** Chủ dự án báo đã hoàn tất các màn hình còn lại, gửi lại [dự án Stitch](https://stitch.google.com/projects/5813312897090601705) và giao rà soát, tối ưu, triển khai theo kế hoạch. Trước đó đã xem bản xuất 16:58 đến khung 11. Đã nhận liên kết mới, chưa đọc được nội dung mới qua trình duyệt hoặc tệp xuất. Giữ 5.2/5.3/5.4/5.6 và kiểm tra cuối 5.5/5.8 ở trạng thái mở theo [quy trình thiết kế](../design/stitch/README.md).

**Thay đổi đã kiểm.** Sửa cách đối chiếu bản nháp 5.1 để tránh ghi đè dữ liệu vừa thay đổi, sắp khu vực và thu gọn hàng có một giường. Bổ sung đọc danh mục nhất quán, trạng thái nhận theo giờ máy chủ và lệnh dữ liệu cho các chức năng còn lại. [Bằng chứng CAT-01 đến CAT-09 và giới hạn](../process/evidence/oc02-review-2026-12-17.md) · [Đầu việc OC-02](../../openspec/changes/define-core-clinical-resources-and-catalog/tasks.md). Giữ nguyên quyền và thứ tự OC-02 → OC-03 → OC-04 đã ghi ở trên. Chưa nghiệm thu toàn gói.

## OC02-STITCH-1915-20261217

**17/12/2026 · Implementation complete, kiểm tra cục bộ.** Chủ dự án cung cấp ZIP (2) từ Downloads, yêu cầu review, tối ưu và tiếp tục triển khai theo kế hoạch. Đã đọc [55 khung, gồm 36 khung mới](../design/stitch/06-oc02-review.md). Thay trạng thái chờ thiết kế ở trên. [OC-02](../../openspec/changes/define-core-clinical-resources-and-catalog/tasks.md) từ 42/48 lên 48/48 đầu việc triển khai. Bổ sung UI nhân viên, năng lực, danh mục, phiên bản, tùy chọn và lịch. Kiểm giường trống khi gắn, tháo, lưu kho cùng giao dịch, khắc phục lỗi hiện lại ưu tiên cũ. [Bằng chứng kiểm, giới hạn, ảnh và truy vết](../process/evidence/oc02-office-2026-12-17.md). Giữ quyền [tiếp tục OC-03 rồi OC-04](#oc02-resources-and-next-20261217). Không tự xác nhận G5, UAT, quyền Git hay phát hành.

## OC03-INTAKE-20261217

**17/12/2026 · In Progress.** Theo [quyền triển khai OC-03, OC-04 đã giao](#oc02-resources-and-next-20261217) và yêu cầu tiếp tục sau bản Stitch (2). Trước đó 0/65, nền main `1350d1f5aa9333cbee6aaceab3cdadfe5b0cebed`. Sau kiểm 010/020 và OC-02 tại máy, đã chạy 030/031 trong schema thử, kiểm [18/65 đầu việc OC-03](../../openspec/changes/implement-course-intake-and-initial-exam/tasks.md). [Hồ sơ kiểm INT-01..09/11/12, số liệu và giới hạn](../process/evidence/oc03-intake-2026-12-17.md). CSV hồ sơ được kiểm theo cả tệp, tách khỏi nhập lịch sử Excel từng bệnh nhân. Không cho quầy tự duyệt y lệnh hoặc trả giường chưa xác minh. [Prompt 32–43](../design/stitch/07-intake-prompts.txt) đã gửi, chờ thiết kế OC-03. Giữ quyền và thứ tự các gói, chưa mở OC-05 hoặc phần OC-06 ngoài 020. Không tự xác nhận G5, UAT, bàn giao hoặc quyền Git.

## OC03-STITCH-2011-20261217

**17/12/2026 · Đang thực hiện.** Chủ dự án gửi bản xuất Stitch (3) từ Downloads cho nhóm 32–43 sau khi nhận prompt. [Đã so bản (2), ghi SHA-256, đọc 42 khung bổ sung và đối chiếu từng nhóm](../design/stitch/08-oc03-review.md). Thay trạng thái chờ thiết kế ở mốc [OC03-INTAKE](#oc03-intake-20261217). Giữ quyết định mở ca thủ công, chỉ xác nhận chuyên môn có căn cứ, ưu tiên phiên bản được duyệt và điều kiện theo lịch sử. Không sao chép hành vi tự mở ca, tự thay mã, tự đổi thủ thuật hoặc quy trình CSV nhập một phần.

Theo [quyền tiếp tục đã giao](#oc02-resources-and-next-20261217), [OC-03](../../openspec/changes/implement-course-intake-and-initial-exam/tasks.md) từ 18 lên 29/65 đầu việc đã kiểm. Đã có giao diện và API từ tiếp nhận đến chờ giường. [OC-04](../../openspec/changes/introduce-configurable-automatic-dispatch/tasks.md) từ 0 lên 2/65 để thực hiện nâng cấp sau 031 và đọc lịch sử thực hiện trong 040. [Truy vết INT và DSP, kết quả và giới hạn](../process/evidence/oc03-desk-2026-12-17.md) · [24 ảnh kiểm](../process/evidence/oc03-desk/index.html). Chưa đóng OC-03, OC-04 hoặc mở các phần khác của OC-06 ngoài 020. Không triển khai OC-05, xác nhận thay UAT, phát hành, commit hoặc push.

## OC03-FINAL-20261217

**17/12/2026 · Hoàn tất phần triển khai cục bộ OC-03.** Chủ dự án giao toàn bộ phần còn lại, sau đó review, lập kế hoạch, kiểm lại phần đã triển khai và chuẩn bị OC-04. Tiếp nối [mốc 29/65](#oc03-stitch-2011-20261217) theo [quyền đã giao](#oc02-resources-and-next-20261217). [65/65 đầu việc](../../openspec/changes/implement-course-intake-and-initial-exam/tasks.md) có [bằng chứng theo nhóm INT-01..16](../process/evidence/oc03-final-2026-12-17.md) và [31 ảnh chạy thử](../process/evidence/oc03-final/index.html). Bảo lưu lịch sử các mốc trước.

Đã triển khai trả giường sau xác minh chưa dùng, kết thúc khám kèm chỉ định hoặc bổ sung sau, thay chẩn đoán có nguồn, duyệt lại đúng phần và kiểm trước gán hoặc bắt đầu. Luồng Excel tùy chọn dùng bộ ghi trong clinical-operations theo OC-03 3.8 sau 040. Tách nguồn gốc, người xác minh và người duyệt. Đổi căn cứ hoặc thay người chính buộc đọc lại. Một giao dịch cho mỗi nhóm, không tạo giữ chỗ thật. Quy trình OPS-01 độc lập và phần OC-06 ngoài 020 chưa mở.

[Tự kiểm và kế hoạch OC-04](../architecture/13-oc04-readiness.md) giữ [OC-04 ở 2/65](../../openspec/changes/introduce-configurable-automatic-dispatch/tasks.md). Bước đề nghị kế tiếp là 1.2–1.4. Chưa tạo UI điều phối, chưa có số đo công suất, chưa mở OC-05, UAT, G5, phát hành hoặc quyền Git.

## OC02-OC03-CHECKPOINT-20261217

**17/12/2026 · Chủ dự án chốt OC-02 và OC-03**, cho phép tạo một commit cục bộ trên `main` từ nền `1350d1f`. Mốc này lưu [OC-02, 48/48](../../openspec/changes/define-core-clinical-resources-and-catalog/tasks.md) và [OC-03, 65/65](../../openspec/changes/implement-course-intake-and-initial-exam/tasks.md) cùng mã nguồn, OpenSpec, thiết kế, kiểm thử và bằng chứng đang có trong thư mục làm việc.

Bao gồm [IAM 020](../process/evidence/oc02-010-iam-020-2026-12-17.md) và [migration 040](../process/evidence/oc03-desk-2026-12-17.md) đã dùng cho hai gói. Đối chiếu [nguồn lực](../process/evidence/oc02-office-2026-12-17.md) và [tiếp nhận](../process/evidence/oc03-final-2026-12-17.md). Giữ nguyên trạng thái OC-04 và OC-06. Chưa nghiệm thu tại máy khách, archive, phát hành hoặc push.

## BACKEND-LAYER-FIRST-20261217

**17/12/2026 · Đã chốt B và giao refactor.** Sau [checkpoint OC-02/03](#oc02-oc03-checkpoint-20261217) ở `62152a0`, chủ dự án yêu cầu cập nhật AGENTS, tài liệu và OpenSpec, chuyển toàn bộ backend sang năm tầng tập trung, review và kiểm lại trước OC-04. Thay bố cục lặp theo module bằng [ADR-0007](../../openspec/changes/establish-clinicflow-local-foundation/adr/0007-layer-first-backend.md). Giữ ba chủ sở hữu, đúng cổng theo giao dịch, 26 bảng, phiên bản dữ liệu và HTTP hiện hành. Lõi cân của Smart Weighbridge và travel-agent là mẫu tổ chức, không chuyển phần cứng hoặc stack từ dự án mẫu.

Quyền thiết kế và thực hiện chỉ áp dụng cho [nhóm 7 của OC-01](../../openspec/changes/establish-clinicflow-local-foundation/tasks.md), FND-11-S6..S8 và các điểm nối liên quan trong các gói hiện có. Không thêm tính năng hoặc mở phần kế tiếp của OC-04. Ghi riêng kết quả kiểm, giữ nguyên các mốc lịch sử, không tự thực hiện UAT, archive, commit hay push.

## BACKEND-LAYER-FIRST-VERIFY-20261218

**18/12/2026 · Hoàn thành refactor và tự kiểm cục bộ** theo [quyết định B](#backend-layer-first-20261217) trên main `62152a0c2f8052e4989679c661108b37b571eb7c` cùng thay đổi chưa commit. [OC-01](../../openspec/changes/establish-clinicflow-local-foundation/tasks.md) giữ 29 đầu việc gốc, hoàn thành thêm 7.1–7.4, tổng 33/33. [FND-11-S6..S8](../../openspec/changes/establish-clinicflow-local-foundation/specs/local-runtime-foundation/spec.md) thay kiểm cây riêng mỗi module bằng kiểm năm tầng tập trung và ba chủ sở hữu, bảo toàn giao dịch, API và sáu migration.

[Bằng chứng, lệnh và giới hạn](../process/evidence/backend-layer-first-2026-12-18.md) · [Kiểm OpenSpec](../process/evidence/backend-layer-first-checks-2026-12-18.json). Sửa thiếu kiểu datasetId khi tách bootstrap. Bổ sung chặn pg ở router, Express ở kho và kiểm tra alias thật. Đạt 189 bài ứng dụng, 49 bài PostgreSQL và hai luồng tại quầy thử. Kiểm riêng trình duyệt và Electron đạt. Giữ cảnh báo Vite trong báo cáo.

[OC-04](../architecture/13-oc04-readiness.md) giữ 2/65 đầu việc đã có. Bước tiếp theo là 1.2–1.4 trên dữ liệu giả. Chưa triển khai thêm điều phối. Giữ nguyên phạm vi OC-02, OC-03, OC-05 và OC-06. Lần tự kiểm này không thay UAT, G5, bản cài Windows thật hoặc phê duyệt Git.

## OC04-START-20261218

**18/12/2026 · Chủ dự án chốt refactor, giao một commit local trên main rồi tiếp tục OC-04 và kiểm thử kỹ.** Thay giới hạn của [lần kiểm trước](#backend-layer-first-verify-20261218) trong phạm vi này. Đã lưu toàn bộ refactor năm tầng, tài liệu và OpenSpec ở `1697c44f66a5c9d0ca7399626ddf8f45f3be1768` trên main, 176 tệp. Kiểm cây làm việc sạch trước khi bắt đầu thay đổi OC-04. Không cấp quyền commit thêm, đẩy lên remote, triển khai thật, archive hoặc mở OC-05.

[OC-04](../../openspec/changes/introduce-configurable-automatic-dispatch/tasks.md) từ 2/65 lên 42/65 dòng có bằng chứng. [Kế hoạch và giới hạn](../architecture/13-oc04-readiness.md) · [DSP-01..18](../../openspec/changes/introduce-configurable-automatic-dispatch/specs/configurable-automatic-dispatch/spec.md) · [SIM-01..05](../../openspec/changes/introduce-configurable-automatic-dispatch/specs/dispatch-simulation-evaluation/spec.md). Đi theo năm tầng, giao dịch giữ chỗ nguyên tử và kiểm tra lại trước ghi. Đã có bộ tính theo giới hạn, Auto theo SYSTEM, duyệt gợi ý, xếp tay, chờ, xác minh thay người trước tiếp xúc, dự báo và mô phỏng. Các phần đã có một phần code nhưng chưa kiểm đủ giữ đầu việc mở.

[Bằng chứng và lỗi đã sửa](../process/evidence/oc04-dispatch-2026-12-18.md) · [Cặp mô phỏng](../process/evidence/oc04-pair-2026-12-18.json) · [Kiểm OpenSpec](../process/evidence/oc04-dispatch-checks-2026-12-18.json). Hồi quy cục bộ đạt 216 bài ứng dụng, 62 bài tích hợp, hai luồng quầy và kiểm riêng Chrome, Electron. [Prompt 44–49](../design/stitch/09-oc04-prompts.txt) chờ bản thiết kế trước khi code UI. Chưa phê duyệt hoàn thành OC-04, G5 hoặc UAT.

## OC04-UI-20261218

**18/12/2026 · Đang thực hiện.** Chủ dự án bàn giao ZIP Stitch (4) và yêu cầu review, tối ưu, tiếp tục OC-04. Thay trạng thái chờ thiết kế ở [mốc backend](#oc04-start-20261218). [Đối chiếu 34 khung mới và nguồn](../design/stitch/10-oc04-review.md). Giữ nguyên 97 HTML trước và hệ thống thiết kế. Tổ chức chức năng 44–48 tại /board, 49 tại /reports, giữ các bước xác nhận tại quầy theo quyền.

[Tiến độ](../../openspec/changes/introduce-configurable-automatic-dispatch/tasks.md) từ 42/65 lên 55/65. [DSP-05, DSP-06, DSP-10..18](../../openspec/changes/introduce-configurable-automatic-dispatch/specs/configurable-automatic-dispatch/spec.md) và [SIM-01..05](../../openspec/changes/introduce-configurable-automatic-dispatch/specs/dispatch-simulation-evaluation/spec.md). Chỉ ký đề xuất duyệt ở Gợi ý. Chặn kết quả lỗi thời khi đổi chế độ. Điều chỉnh cơ cấu dự báo trong cùng ngăn. Chỉ thay một nguồn lực hoặc riêng ưu tiên phụ theo SIM-05-S5. [Bằng chứng cho từng đầu việc và phần mở](../process/evidence/oc04-ui-2026-12-18.md) · [Ảnh Chrome](../process/evidence/oc04-ui/index.html). Chưa đóng OC-04, chưa mở OC-05 hoặc phần khác của OC-06, chưa nghiệm thu máy khách, không commit hoặc push.

## OC04-FINAL-20261218

**18/12/2026 · Hoàn tất triển khai cục bộ, chờ chủ dự án đánh giá.** Chủ dự án yêu cầu hoàn thiện mười đầu việc, kiểm lại các phần đã triển khai, chuẩn bị OC-05 và bổ sung một tệp hướng dẫn toàn bộ chức năng, màn hình, dữ liệu liên kết cùng bản chạy thử tại máy. Kế tiếp [mốc giao diện](#oc04-ui-20261218), [OC-04](../../openspec/changes/introduce-configurable-automatic-dispatch/tasks.md) từ 55/65 lên 65/65. Giữ nguyên phạm vi [DSP-01..18](../../openspec/changes/introduce-configurable-automatic-dispatch/specs/configurable-automatic-dispatch/spec.md) và [SIM-01..05](../../openspec/changes/introduce-configurable-automatic-dispatch/specs/dispatch-simulation-evaluation/spec.md).

Đã kiểm tính lại phần chưa chạy, giao dịch đồng thời, nhân viên thực sự đang làm, chuyển máy, dọn giường, thay đổi phiên và chế độ, quá hạn, phục hồi, hủy tính và cập nhật bảng. Bổ sung ràng buộc cuối 040 cho cả schema mới và schema thử đã có 040. [Bằng chứng và giới hạn](../process/evidence/oc04-final-2026-12-18.md) · [Hướng dẫn OC-01 đến OC-04 và 26 bảng](../process/evidence/ClinicFlow-Review-OC01-OC04.html) · [Chạy thử trên dữ liệu giả](../../ClinicFlow-Demo.cmd). Chọn bản demo tách biệt trên PostgreSQL thử để chuyển sáu vai trò, giữ đường khởi động thông thường. Dữ liệu của lần demo được dọn khi xác nhận thoát.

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

**Đã kiểm cục bộ ngày 18/12/2026.** Hoàn tất R3.1 cho OC-02, OC-03, OC-04 và IAM 020 của OC-06. Thay trạng thái chờ sửa UX-CONFIRM và UX-DISMISS phía trên ở các ngăn đã triển khai. Đối chiếu đủ 55 quyền, kiểm nâng cấp cô lập, 231 bài unit/HTTP/React và 81 bài tích hợp đạt, cùng ba luồng Chrome, OC-01 và demo Electron. [Kết quả, phạm vi và giới hạn](../process/evidence/desk-three-roles-2026-12-18.md) · [Hướng dẫn 30 nhóm và 77 ảnh](../process/evidence/ClinicFlow-Review-OC01-OC04.html). Chưa UAT, chưa chuyển dữ liệu thật, chưa commit.

## OC04-ACCEPT-OC05-START-20261218

**Ngày 18/12/2026 · Đã chốt OC-04 và mở triển khai OC-05 tại máy.** Chủ dự án xác nhận sau [đợt sửa ba vai trò và thao tác tại quầy](#desk-roles-20261218), yêu cầu một commit cục bộ trên main rồi tiếp tục theo kế hoạch. Đã ghi OC-04 cùng các thay đổi đã duyệt ở `0c3befbb95ae66d6d814c375e69d01100e892f41`. Cây làm việc sạch trước khi bắt đầu OC-05. [Kiểm thử OC-04](../process/evidence/oc04-final-2026-12-18.md) · [Kiểm thử ba vai trò](../process/evidence/desk-three-roles-2026-12-18.md).

OC-05 chuyển từ chuẩn bị sang triển khai theo [thứ tự bàn giao](../architecture/14-oc05-readiness.md) và [EXE-01 đến EXE-12](../../openspec/changes/build-station-dashboard-and-execution-workflow/specs/station-dashboard-and-execution/spec.md). Giữ ranh giới ba vai trò và phân biệt người thao tác, người thực hiện, người xác nhận chuyên môn. Tận dụng migration 040 và luồng cập nhật tại quầy. Bắt đầu với một phiên thật trên dữ liệu giả trong PostgreSQL cô lập. [Kết quả và giới hạn](../process/evidence/oc05-execution-2026-12-18.md) · [Đầu việc](../../openspec/changes/build-station-dashboard-and-execution-workflow/tasks.md).

Chờ nhận và review [Stitch 50–57](../design/stitch/11-oc05-prompts.txt) trước khi làm giao diện tương ứng. Phạm vi này không bao gồm commit OC-05, đẩy mã, lưu trữ gói, triển khai OC-06, cài máy khách hoặc nghiệm thu thay phòng khám.

## OC05-UI-20261218

18/12/2026 · Chủ dự án đã hoàn thành Stitch 50–57 và yêu cầu review, tối ưu, tiếp tục OC-05 tại máy. Từ chờ mẫu sang đã nhận và rà [43 khung](../design/stitch/12-oc05-review.md). [Kết quả và giới hạn](../process/evidence/oc05-ui-2026-12-18.md). Triển khai trên bảng trung tâm với ba vai trò, giữ xác nhận chung, phân biệt người thao tác và người thực hiện, kiểm phiên khi mở lại. Phạm vi [EXE-01…12 và các ca kiểm](../../openspec/changes/build-station-dashboard-and-execution-workflow/tasks.md). Không mở OC-06, không phê duyệt UAT hay commit.

## OC05-FINAL-20261218

18/12/2026 · Chủ dự án yêu cầu hoàn thành 20 mục còn lại của OC-05, rà soát và chạy lại OC-01 đến OC-05 rồi mở demo tại máy. Từ [33/53 ở mốc giao diện](#oc05-ui-20261218) sang [53/53 đầu việc có bằng chứng cục bộ](../../openspec/changes/build-station-dashboard-and-execution-workflow/tasks.md). Đã kiểm lại ba vai trò tại quầy. Không thay đổi quyền, các ngưỡng do người dùng cấu hình hay quy tắc tính buổi.

[Đối chiếu đầu việc, mã nguồn, lệnh kiểm và giới hạn](../process/evidence/oc05-final-2026-12-18.md) · [EXE-01 đến EXE-12](../../openspec/changes/build-station-dashboard-and-execution-workflow/specs/station-dashboard-and-execution/spec.md) · [Ảnh 50–57](../process/evidence/oc05-ui/index.html). Tách kết quả bản QA đóng gói trên máy phát triển khỏi cài đặt tại phòng khám. Trạng thái chờ chủ dự án dùng thử. Chưa phê duyệt UAT, chưa commit OC-05, chưa mở phần tiếp theo của OC-06 hay triển khai máy khách.

## OC06-REPORTING-20261218

18/12/2026 · Sau [mốc OC-05 tại máy](#oc05-final-20261218), chủ dự án yêu cầu tiếp tục triển khai. Theo thứ tự phụ thuộc, tiếp tục phần cục bộ của [OC-06](../../openspec/changes/harden-security-rbac-reporting-and-ops/tasks.md). Từ IAM 020 và R3.1 đã có 21/88 sang 34/88 với kiểm thử thu hồi phiên, khôi phục mã tài khoản, tính KPI, xuất Excel theo người thực hiện, theo dõi ngày bị đính chính và danh sách liệu trình vượt. Giữ nguyên ba vai trò. Sửa việc nhắc dư ngày bằng cách xét giờ kết thúc của toàn bộ thủ thuật trước và sau đính chính.

[SEC-01, SEC-04, SEC-06, SEC-07 và RPT-01…04](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md) · [ADR-0014](../../openspec/changes/harden-security-rbac-reporting-and-ops/adr/0014-daily-export-reconciliation.md) · [Đối chiếu tác vụ, kiểm thử và việc còn mở](../process/evidence/oc06-reporting-2026-12-18.md). Sửa bộ đếm bỏ sót R3.1 và cập nhật tiến độ hiện tại của OC-02, OC-03, OC-04 và OC-06 theo các ô đã đánh dấu. Đã thử luồng lưu tệp qua Electron Main bằng dữ liệu giả. KPI đang ở phần tính toán. [Stitch 58–61](../design/stitch/13-oc06-account-prompts.txt) và [62–64](../design/stitch/14-oc06-daily-prompts.txt) chờ thiết kế. Không thay đổi dữ liệu thật, vận hành sao lưu, cấp quyền triển khai tại phòng khám, tự nghiệm thu hoặc commit.

## OC06-DESK-UI-20261218

18/12/2026 · Chủ dự án đã báo hoàn tất Stitch 58–64 và yêu cầu tiếp tục. Sau [mốc báo cáo](#oc06-reporting-20261218), đã nhận và [rà soát 37 khung trong bản xuất (6)](../design/stitch/15-oc06-review.md), giữ 175 khung cũ. Chuyển từ chờ thiết kế sang triển khai tại máy với ba vai trò đã chốt. Nối giao diện tài khoản, mật khẩu tạm, mã riêng của Owner, báo cáo ngày, nhắc xuất lại và liệu trình vượt. Dùng chung hộp xác nhận và ngăn chi tiết. Giữ tên tệp theo ngày, chọn nơi lưu qua Electron Main, dùng lại bộ đọc lịch sử và cập nhật nhắc bằng xác nhận của máy chủ. Giữ Mô phỏng ở đường dẫn hiện có.

[SEC-01…06 và RPT-02…04](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md) · [Đầu việc 3.7, 3.10 và phần giao diện ngày của 5.6](../../openspec/changes/harden-security-rbac-reporting-and-ops/tasks.md) · [Bằng chứng, cách dùng và giới hạn](../process/evidence/oc06-ui-2026-12-18.md). Tiến độ kiểm tại máy từ 34 lên 36/88. Vẫn mở 3.13 và 5.6, gồm xác minh bàn giao từ bộ cài và KPI vận hành. Không mở thêm giao diện chưa có mẫu, không sửa dữ liệu thật, không tự duyệt UAT, commit, đẩy mã hay triển khai tại phòng khám.

## OC06-KPIS-20261218

18/12/2026 · Chủ dự án yêu cầu tiếp tục OC-06 theo kế hoạch và gửi một lượt tất cả prompt còn lại trong chat. Sau [mốc 58–64](#oc06-desk-ui-20261218), tách các phần có thể triển khai ở máy chủ khỏi giao diện cần Stitch. Có [47 mã 65–75](../design/stitch/16-oc06-remaining-prompts.txt), hai kích thước và một bản in A4 cho phiếu 67B. Giữ 01–64. Chưa nhận thiết kế mới, chưa thêm các màn hình này vào demo.

[Đầu việc 4.3, 4.4, 5.1, 5.5 và 5.8](../../openspec/changes/harden-security-rbac-reporting-and-ops/tasks.md) · Từ 36 lên 41/88 đầu việc kiểm tại máy. Đã nối báo cáo KPI, xuất tổng hợp Excel riêng và đọc nhật ký có phân quyền theo [RPT-01, RPT-02 và SEC-03](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md). Dùng lịch sử có mốc hiệu lực. Khi thiếu căn cứ, trả rõ dữ liệu còn thiếu. Tách báo cáo cũ khỏi thay đổi phiên bản danh mục. [Bằng chứng và giới hạn](../process/evidence/oc06-kpis-2026-12-18.md). Không tự nghiệm thu, commit, triển khai thật hay thao tác dữ liệu của phòng khám.

## OC06-DESK-65-68-20261218

18/12/2026 · Sau [mốc KPI](#oc06-kpis-20261218), chủ dự án gửi bản xuất Stitch (7), yêu cầu rà soát toàn bộ và tiếp tục OC-06. Đã [kiểm 95 khung 65–75](../design/stitch/17-oc06-review.md) và triển khai 65–68 tại máy. Giữ đúng người thực hiện, mã bệnh và thủ thuật lịch sử. Chặn trùng khoảng giờ của cùng bệnh nhân giữa phiếu và Excel, không tự thay người đã nghỉ. Tách tệp tổng hợp khỏi xác nhận tệp ngày, nhật ký chỉ đọc cho OWNER/ADMIN.

[SEC-02/03, RPT-01/02 và OPS-01](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md) · [Đầu việc 5.6, 5.7, 6.1–6.3, 6.33, 6.37, 6.38](../../openspec/changes/harden-security-rbac-reporting-and-ops/tasks.md) · [Kiểm thử và giới hạn](../process/evidence/oc06-desk-65-68-2026-12-18.md). Từ 41 lên 49/88. Chưa nghiệm thu, cài lên máy khách, commit hay triển khai.

Theo yêu cầu xem các mẫu điều hướng dọc, đã tách ba phương án so sánh tại hai cỡ ngoài ứng dụng. Trạng thái đề xuất, chưa chốt thay thế thanh ngang. Phân quyền và quy trình Stitch giữ nguyên.

## NAV-A · Chốt hướng thiết kế sidebar dọc

Chủ dự án chọn mẫu A sau khi xem ba phương án và yêu cầu gửi prompt trực tiếp để thiết kế lại các khung 01–75 trên Stitch. Quyết định này thay trạng thái đề xuất ở [mốc 65–68](#oc06-desk-65-68-20261218). Thay hàng phân hệ ngang trong vùng làm việc đã đăng nhập bằng sidebar xanh ngọc trái 212 px ở 1440×900, 96 px có nhãn ở 1024×768. Bản gọn mở phủ 212 px. Giữ tab nội dung, Tình trạng hệ thống trong menu người trực và các trạng thái độc lập như đăng nhập, in A4, khay và công cụ Windows. Đưa Tài khoản và Nhật ký lên sidebar theo [quyền hiện hành](../architecture/03-backend-lld.md#5-ma-tran-quyen-hanh-dong).

Đối chiếu [danh sách khung](../design/stitch/README.md), [luồng 65–75](../design/stitch/17-oc06-review.md) và [thanh điều hướng hiện tại](../../src/frontend/src/features/resources/Navigation.tsx). Khi nhận bản Stitch, kiểm đổi phân hệ, vai trò, mở phủ, Escape, bản nháp và focus theo [UI-09/10](../architecture/07-desktop-ui-review.md). Đã chốt phương án thiết kế. Chưa thay đổi mã ứng dụng. Kiểm thử sidebar trong ứng dụng vẫn là Not Run.

## OC06-SIDEBAR-V2-20261218

18/12/2026 · Chủ dự án gửi ZIP Stitch (8), yêu cầu rà soát, tối ưu và triển khai Sidebar A cho ứng dụng, tiếp tục nhóm 65–75. Quyết định này thay trạng thái chờ thiết kế tại NAV-A. Áp dụng thanh điều hướng dọc 212/96 px sau đăng nhập. Giữ màn hình độc lập, menu người trực và tab cấp hai. Khi đang đối chiếu chỉ mở các nhóm phục hồi. Giữ quyền ba vai trò. Chủ đối chiếu quyền trước khi các tài khoản khác hỗ trợ.

Đã kiểm [thiết kế](../design/stitch/18-sidebar-v2-review.md), [giao diện tại máy](../process/evidence/oc06-v2/index.html), giám sát, phiên hạn chế, bản sao logic, bản nền vật lý và WAL trong môi trường thử tách biệt. [SEC-03, OPS-01–10 và kịch bản OPS-05](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md) · [Đầu việc](../../openspec/changes/harden-security-rbac-reporting-and-ops/tasks.md) từ 49 lên 56/88 · [Bằng chứng và giới hạn](../process/evidence/oc06-v2-2026-12-18.md).

73–75 mới có công cụ kiểm tra điều kiện. Các phần Windows Service, Task Scheduler, WAL ngoài máy, S3 và diễn tập tới khi vận hành an toàn còn mở. Chưa nghiệm thu OC-06, chưa triển khai máy khách, commit, push hoặc archive.

## OC06-WINDOWS-20261218

Ngày 18/12/2026, chủ dự án giao tiếp 32 đầu việc OC-06, kiểm lại OC-01–06, mở demo và yêu cầu đối chiếu trực tiếp mã Smart Weighbridge. Phạm vi local, dữ liệu giả, không có quyền cài lên máy khách hoặc gửi dữ liệu ra ngoài. Mốc trước là 56/88 trên nền main 0c3befb. Trạng thái đang triển khai.

Sau khi kiểm tra lại mẫu tại 4b2c2e4, áp dụng nhận dạng thư mục, thử ghi và kiểm tệp trước khi dùng, giữ khóa phục hồi riêng của Owner. Tách kiểm thử chương trình cục bộ với nghiệm thu cài thật như guard-standalone-update. Giữ PostgreSQL 18, WAL và toàn bộ thế hệ sao lưu. Lần đầu kiểm bản sao trên Windows không đọc được manifest. Giữ mục phục hồi mở đến khi kiểm được dữ liệu và độ sẵn sàng sau đối chiếu.

[SEC-06, RPT-01/02 và OPS-02/04/05/07–10](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md) · [Đầu việc](../../openspec/changes/harden-security-rbac-reporting-and-ops/tasks.md) · [Đối chiếu và kết quả](../process/evidence/oc06-windows-2026-12-18.md).

Rà soát mã và kiểm hồi quy OC-01–06 đã qua. Checklist hiện ghi 75/88 việc đạt bằng chứng, hoàn thành thêm 19/32 việc của đợt này. Đã chạy diễn tập PITR trong cụm PostgreSQL 18 Windows tách biệt và mở bản demo dữ liệu giả. Mười ba mục có điều kiện nghiệm thu còn mở trong [hồ sơ kiểm chứng](../process/evidence/oc06-windows-2026-12-18.md). Chưa áp dụng lên máy phòng khám.

## OC06-INSTALLER-20261218

Ngày 18/12/2026, chủ dự án giao tiếp 13 mục OC-06, yêu cầu dùng mã Smart Weighbridge cho cài, nâng cấp và gỡ cài rồi cập nhật bằng chứng. Áp dụng trên main 0c3befb với baseline 75/88 đã ghi ở đợt trước. Thử với chương trình và PostgreSQL giả lập riêng. Môi trường thực thi không có token quản trị Windows. Không có thông tin kho S3 của phòng khám.

Dùng lại mô hình khóa từ `standalone-installer.nsh`, kiểm lại biên nhận từ `standalone-storage.mjs` và phục hồi đổi thư mục từ `maintenance/index.mjs` tại revision 4b2c2e4. Bản cài trạng thái hiện tại có 26 bảng tới migration 040. Bộ bảo trì chỉ đổi giữa các gói dùng cùng chuỗi SQL đã kiểm. Bản có thay đổi SQL bị chặn trước khi ghi vì chưa có migration kế tiếp đã duyệt. Gỡ ứng dụng đưa thư mục chương trình ra khỏi đường dẫn chạy, giữ thư mục dữ liệu, cấu hình, WAL và sao lưu tại vị trí cũ. Cài lại cùng gói gắn lại hồ sơ cũ.

[OPS-02/05/07–10](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md) · [Bằng chứng đợt cài và bảo trì](../process/evidence/oc06-installer-2026-12-18.md).

## OC06-CLOUDINARY-20261218

Chủ dự án xác nhận dùng Cloudinary và không dùng AWS. Quyết định thay đích S3 ở ADR-0013 trước đây. Phía Windows giữ định danh cụm, hai phiên bản tối thiểu tại máy, mã hóa trước khi gửi, lịch 00:00, bảo vệ WAL và quy tắc Owner giữ khóa. Tách bản mã thành asset raw/authenticated nhỏ để phù hợp giới hạn mỗi tệp. Yêu cầu API key chỉ thêm và đọc trong thư mục dành riêng. Giữ bằng chứng S3 cũ là lịch sử, không dùng để chấm nghiệm thu Cloudinary.

[ADR-0013 cập nhật](../../openspec/changes/harden-security-rbac-reporting-and-ops/adr/0013-local-backups-s3-and-alerts.md) · [OPS-02/04/09](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md) · [Kết quả kiểm thử](../process/evidence/oc06-installer-2026-12-18.md).

Kết quả đợt thử cài là 79/88. Chốt bằng chứng 6.19 và 6.24–6.26 ở mức đã chạy tại máy. Bản NSIS Check chạy thành công ở chế độ ngoại tuyến. Còn 9 mục liên quan quyền dịch vụ và lịch trên Windows sạch, đo PC đích, quyền Cloudinary thật và chuyển máy. [Ma trận chứng cứ](../process/evidence/oc06-installer-2026-12-18.md).

## OC06-PC-ACCEPTANCE-20261218

Chủ dự án giao tiếp 9 mục của OC-06 theo mốc 79/88. Chủ dự án xác nhận dùng PC hiện có cho thử cài và gỡ bản ClinicFlow thử, không yêu cầu VM. PC được kiểm Windows 11 x64 build 26300, tài khoản có thể xin quyền quản trị qua UAC, không có dịch vụ ClinicFlow trước khi thử. Phiên này dùng thư mục và dữ liệu giả riêng. Kiểm PC hiện có không thay bằng chứng Windows sạch hoặc quyền Cloudinary thật. Chủ dự án sẽ chuẩn bị thư mục và khóa thử có quyền giới hạn.

Nâng cấp, gỡ và gắn lại đã chạy với bộ dữ liệu giả trên PC. Sau khi gắn lại, Owner thử đăng nhập được và các bản sao lưu giữ đúng SHA-256. Bài HTTPS tại quầy phát hiện đổi mật khẩu đồng thời với ghi nhận hoạt động phiên có thể trả HTTP 500. SEC-05 đã tái hiện trước khi sửa thứ tự khóa và xác nhận phiên cũ bị thu hồi sau sửa. Bài sao lưu chạy bù cũng tái hiện hai mốc PostgreSQL lệch một giây ở biên đồng hồ trên đúng cụm. Phép kiểm nguồn chuyển sang đối chiếu PID của listener với PID đã ghi tại thư mục dữ liệu. Chốt 6.23, 6.35 và 6.39, tổng 82/88. Giữ các mục phụ thuộc Windows sạch, cold boot, Cloudinary thật, chuyển máy và tải đại diện ở trạng thái mở.

[Tiêu chí và bằng chứng từng đợt](../process/evidence/oc06-acceptance-2026-12-18.md) · [Checklist OpenSpec](../../openspec/changes/harden-security-rbac-reporting-and-ops/tasks.md).

## OC05-OC06-LOCAL-CHECKPOINT-20261218

Ngày 18/12/2026, chủ dự án cho phép tạo một commit Git cục bộ trên main cho phần đã triển khai OC-05 và OC-06, cùng cập nhật OpenSpec về Cloudinary và bằng chứng kiểm thử. Checkpoint tập hợp mã, tài liệu và bằng chứng đã kiểm trên nền `0c3befb`. OC-05 có 53/53 mục đã kiểm tại máy. OC-06 có 82/88 mục, giữ nguyên sáu mục 6.27, 6.28, 6.30, 6.31, 6.32 và 7.1. Cloudinary thật và nghiệm thu tại phòng khám vẫn chờ xác minh. Phạm vi được giao là Git cục bộ, chưa push hoặc archive. Trước khi lưu, chạy lại OpenSpec validate strict, schema intent-driven, doctor, kiểm quy trình và npm run check. Toàn bộ đạt, gồm 306 bài unit, HTTP và frontend cùng 115 bài tích hợp PostgreSQL trên dữ liệu thử.

[OC-05 và bằng chứng hồi quy](../process/evidence/oc05-final-2026-12-18.md) · [OC-06 và bằng chứng kiểm Windows](../process/evidence/oc06-acceptance-2026-12-18.md) · [Quyết định Cloudinary](#oc06-cloudinary-20261218) · [Checklist OC-06](../../openspec/changes/harden-security-rbac-reporting-and-ops/tasks.md).

## OC06-BOOT-NFR-FOLLOWUP-20261219

Ngày 19/12/2026, theo yêu cầu tiếp tục sau checkpoint `834a93d`, thu thập bằng chứng trên bản thử hiện có và chạy hồ sơ NFR độc lập với dữ liệu giả. Trước đợt này chỉ có bằng chứng khởi động lại riêng dịch vụ. Sau đợt này có thêm thời điểm Windows khởi động, phiên người dùng quan sát, bản sao lưu chạy bù và Electron tự mở qua Windows Explorer. Bản sao lưu hoàn tất sau đăng nhập và trước Electron. Mở lần hai vẫn giữ một tiến trình chính và thấy màn hình đăng nhập. Thiếu bằng chứng sao lưu trước đăng nhập và chặn nâng cấp khi ứng dụng nằm dưới khay.

Đo thêm tìm hồ sơ trong hồ sơ API thử, ghi mẫu đầu, p95, bộ nhớ, số lượt và giới hạn. Thử ghi đọc đủ 10.000 dòng Excel và chạy thêm 21 bài rủi ro cục bộ. Giữ mốc 82/88 và sáu mục mở. Bản cài Windows sạch, hồ sơ UI tại máy đích, Cloudinary thật và diễn tập chuyển máy vẫn chờ điều kiện đầu cuối. Không mở rộng phạm vi Git và phát hành.

[Bằng chứng OPS-07/09 và NFR-05/10/16](../process/evidence/oc06-acceptance-2026-12-18.md) · [Dữ liệu đo](../process/evidence/oc06-acceptance/pc-boot-and-nfr-2026-12-19.json) · [Checklist OC-06](../../openspec/changes/harden-security-rbac-reporting-and-ops/tasks.md).

## OC06-DEFER-LIVE-CLOUDINARY-20261219

Ngày 19/12/2026, chủ dự án yêu cầu hoãn phần Cloudinary và sẽ tự thực hiện sau. Trước đó 6.30 và phần quyền kho của 6.32 chờ bộ khóa thử. Từ mốc này, hoãn các ca cần Cloudinary thật, tiếp tục kiểm Windows, đọc bản sao từ ổ đĩa, đối chiếu phục hồi và đo hiệu năng độc lập. Cloudinary vẫn là đích ngoài máy theo ADR-0013. Trạng thái các ca Cloudinary thật giữ Not Run. Phạm vi hiện tại là triển khai và kiểm tra tại máy.

Ca OPS-07-S5 cho thấy bộ cài cũ đã tạo thư mục chương trình khi mô phỏng Windows 10 build 19045. Đã chuyển kiểm phiên bản và kiến trúc lên đầu đường chuẩn bị, khởi tạo và bảo trì. Chạy lại trên gói sửa đã từ chối trước ghi thư mục chương trình hoặc dữ liệu. Diễn tập phục hồi bằng bản nền và WAL trên ổ đĩa đã qua 26 bảng và yêu cầu đối chiếu trước khi mở vận hành.

[Quyết định Cloudinary](#oc06-cloudinary-20261218) · [Chứng cứ Windows và phục hồi](../process/evidence/oc06-acceptance-2026-12-18.md) · [OPS-05/07/09](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md) · [Checklist OC-06](../../openspec/changes/harden-security-rbac-reporting-and-ops/tasks.md).

## OC06-PLATFORM-UPGRADE-ATTEMPT-20261219

Ngày 19/12/2026, chủ dự án yêu cầu dùng bộ Setup đã sửa để nâng cấp đúng PC thử, kiểm các ca Windows còn lại và xác nhận sẽ bấm Yes khi Windows hiện UAC. Cloudinary tiếp tục hoãn. Đã đối chiếu SHA-256 Setup `9c5d92769651853d0bd8b0b35d3cddb7de8fc02667630ff65baa3ec1384f6dde`. Lần mở quyền lúc 12:13–12:15 bị Windows trả về hủy trước khi gọi trình bảo trì. Lúc 12:16, bản thử vẫn ở manifest `4ceba666fd6c8876b86992d52745ba4e06b13589e463ac24b70c750f094622b0`, PostgreSQL Service vẫn chạy và còn hai thế hệ sao lưu đã xác minh. Đã mở lại cửa sổ đăng nhập của bản thử cũ.

Khi ghi lần đầu, ca nâng cấp, kiểm chặn khi nằm dưới khay và chạy Daily sau nâng cấp còn Not Run, trạng thái 82/88. [Kết quả lần mở lại UAC](#oc06-platform-upgrade-verified-20261219) · [Bộ cài và bằng chứng trước khi triển khai](../process/evidence/oc06-acceptance-2026-12-18.md) · [Checklist OC-06](../../openspec/changes/harden-security-rbac-reporting-and-ops/tasks.md).

## OC06-PLATFORM-UPGRADE-VERIFIED-20261219

Ngày 19/12/2026, chủ dự án yêu cầu mở lại UAC và xác nhận trực tiếp. Trình bảo trì từ chối nâng cấp khi bản thử còn dưới khay. Sau xác nhận thoát trên máy, Setup đã nâng cấp đúng bản thử từ manifest `4ceba666…` lên `64f6141d…`, giữ bộ dữ liệu và cả hai bản sao lưu đã đối chiếu. PostgreSQL 18 Service và ba tác vụ định kỳ vẫn hoạt động theo cấu hình. `ClinicFlow-Daily` chạy qua Windows Task Scheduler khi Electron đã đóng, trả mã 0 và không tạo thêm bản trùng ngày. Đã kiểm bằng tài khoản thử cũ sau nâng cấp. Kết hợp ca chặn phiên bản Windows không hỗ trợ và ca tự mở đã ghi, đóng 6.31, nâng checklist lên 83/88. Các ca Cloudinary thật giữ trạng thái hoãn.

[Báo cáo kiểm tại máy](../process/evidence/oc06-acceptance-2026-12-18.md#nâng-cấp-trên-pc-thử-ngày-19122026) · [Dữ liệu kiểm thử](../process/evidence/oc06-acceptance/pc-platform-upgrade-2026-12-19.json) · [OPS-07/08/09](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md) · [Checklist OC-06](../../openspec/changes/harden-security-rbac-reporting-and-ops/tasks.md).

## OC06-FAST-STARTUP-OBSERVATION-20261219

Ngày 19/12/2026, chủ dự án báo đã khởi động lại máy để thử 6.28. Nhật ký Windows ghi tắt nguồn và Fast Startup lúc 14:10. Mốc khởi động kernel vẫn giữ từ 10:14. Bản ClinicFlow đã nâng cấp tự mở sau khi Windows trở lại. Dấu kiểm nguồn sao lưu vẫn thuộc lần chạy 12:30, giữ hai bản sao lưu hợp lệ của cùng bộ dữ liệu. Bằng chứng này xác nhận ứng dụng tự mở sau Fast Startup. Cần đo lại bằng Restart với phiên đăng nhập chờ đủ lâu để xác minh tác vụ tại mốc 6.28. Không thay đổi cấu hình nguồn điện của máy.

[Mốc đọc trên PC](../process/evidence/oc06-acceptance/pc-platform-upgrade-2026-12-19.json) · [Báo cáo kiểm tại máy](../process/evidence/oc06-acceptance-2026-12-18.md#đối-chiếu-lần-bật-lại-qua-fast-startup) · [Checklist OC-06](../../openspec/changes/harden-security-rbac-reporting-and-ops/tasks.md).

## OC06-DESK-HANDOVER-20261219

Ngày 19/12/2026, chủ dự án yêu cầu tự chạy lại OC-01 đến OC-06 và chuẩn bị một lần review. Phần hướng dẫn phải bắt đầu từ thao tác cơ bản, đi vào từng chức năng, làm nổi bật vùng đang thao tác và giải thích dữ liệu. Đã chạy lại bộ kiểm tổng, demo Electron, phục hồi PITR và hồ sơ hiệu năng trên dữ liệu giả. Ghi riêng kết quả browser, giới hạn quan sát trước khi đăng nhập Windows và các ca còn mở. Giữ quyết định hoãn Cloudinary thật.

Đã tạo MP4 có thuyết minh tiếng Việt bằng VieNeu-TTS chạy cục bộ và kịch bản có mốc. Video gồm 48 bước trong bảy chương, dùng ảnh kiểm và thao tác từ bản thử. Đã kiểm giải mã hình, tiếng và tua qua 48 mốc cùng khung cuối. SHA-256 của bản MP4 là `7c3fd5fca9ea17586c481c001b5c55ef2caa4976fed56535f17816106cd4f44c`.

Ca browser phát hiện hủy lần tính gợi ý khi chuyển màn hình bị đếm vào lỗi máy chủ. Đã tái hiện bằng ca HTTP đóng kết nối, sửa đường trả kết quả đọc của điều phối, dự báo và mô phỏng. Test phân biệt được hủy ở snapshot, hủy ở worker, lần tính tiếp theo và lỗi thực sự. Sửa trên mã nguồn sau khi nâng cấp PC thử. Trạng thái nghiệm thu OC-06 vẫn 83/88.

[Tổng hợp bằng chứng và giới hạn](../process/evidence/oc06-desk-handover-2026-12-19.md) · [Checklist OC-06](../../openspec/changes/harden-security-rbac-reporting-and-ops/tasks.md).

## OC06-RELEASE-REMEDIATION-20261220

Ngày 19–20/12/2026, chủ dự án giao sửa các lỗi đã xác nhận trong rà soát độc lập và yêu cầu kiểm bộ cài ngoài repo. Trước đó bản thử dưới repo dùng nhầm fflate từ thư mục cha và thiếu tệp mẫu Excel. Sau thay đổi, phụ thuộc runtime và tệp mẫu có trong manifest. Bộ đọc Excel phân biệt địa chỉ từng cột, bỏ ô rỗng mang định dạng ngoài mẫu và vẫn từ chối dữ liệu ngoài mẫu hoặc địa chỉ trùng.

Tệp xác thực tác vụ và bảo trì được tách theo quyền NTFS. Tiền kiểm xác nhận danh tính Windows của phiên quầy trước khi cài hoặc bảo trì. Mở lại từ khay kiểm phiên thụ động và giữ tài liệu đang nhập khi phiên còn hiệu lực. Đã đồng bộ quyền chỉnh ưu tiên thứ cấp theo Owner/Admin trong các kịch bản và tài liệu liên quan. Chủ dự án giữ Cloudinary thật trong phạm vi hoãn. Các đề xuất tối ưu thứ tự, công bằng hàng chờ và giao diện từ tài liệu tiếp theo chưa có quyết định áp dụng.

[Bằng chứng kiểm hồi quy](../process/evidence/oc06-release-remediation-2026-12-20.md) · [INT-10](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md) · [SEC-01/OPS-07](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md) · [Checklist OC-06](../../openspec/changes/harden-security-rbac-reporting-and-ops/tasks.md).

## DESK-NAVIGATION-20261220

Ngày 20/12/2026, chủ dự án báo sidebar bị dựng lại khi chuyển trang Phân tích và Quản trị. Tái hiện trên bản build trước sửa, nền Git `834a93d`, bằng liên kết từ Điều phối sang Báo cáo ngày. Kiểm tra định danh DOM thất bại tại `/reports/daily`. Trước sửa, từng trang tự dựng sidebar và fallback tải mã bao cả router. Sau sửa, một layout giữ sidebar trong phiên đã xác minh và fallback chỉ thay vùng nội dung. Dùng chung một lượt đọc cho bốn tab danh mục và một lượt đọc danh sách ngày cần xuất lại trong nhóm Báo cáo. Mỗi trang vẫn giữ quy tắc xác nhận, phân quyền và thao tác tải lại của mình.

Trên Windows với Electron và PostgreSQL 18.7 cách ly, `NODE_ENV=production npm run build` và `node tmp/clinicflow-remediation-desktop.mjs --desktop` đạt. Kịch bản Electron dùng dữ liệu giả đi qua 23 tuyến, kiểm cùng node sidebar, đổi sang cửa sổ 1024×768 và đóng lớp phủ sau khi chọn mục. Kiểm thêm ba vai trò, Excel ngày và KPI, giữ nháp khi mở lại từ khay và ẩn dữ liệu nếu phiên bị thu hồi. `node tmp/clinicflow-remediation-session-browser.mjs --session-ui` đạt hai luồng Chromium về tài khoản, báo cáo và tiếp nhận ở 1440×900 và 1024×768. `npm test` đạt 309/309 và `npm run lint` đạt. Kiểm này chạy trên bản phát triển, chưa thay thế bản cài trên PC.

[Thiết kế layout](../architecture/04-frontend-lld.md#điều-hướng-v2-và-vận-hành-sau-phục-hồi) · [Kịch bản Electron](../../scripts/demo/main.mjs) · [SEC-01/02 và RPT-02](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md).

## DESK-EMPLOYEE-CREATION-20261220

Ngày 20/12/2026, chủ dự án yêu cầu bỏ bắt buộc nhập lý do khi tạo nhân viên, giữ nhật ký ai tạo và lúc nào, vẫn đòi lý do khi chuyển sang Nghỉ. Đã áp dụng cục bộ cho OC-02, task 2.14. Trước đây cả tạo hồ sơ và đổi trực dùng chung điều kiện lý do bắt buộc. Nay chỉ tạo mới được bỏ trống. Máy chủ chuẩn hóa lý do trống thành “Tạo hồ sơ nhân viên”, lưu người thao tác từ phiên và thời điểm cùng giao dịch. Nếu có nhập, lưu nội dung sau khi bỏ khoảng trắng hai đầu. Hồ sơ mới mặc định Nghỉ. Yêu cầu nghỉ thực tế thiếu lý do bị từ chối kể cả khi nhân viên đang rảnh. Không đổi quyền, cấu trúc bảng, quy tắc bàn giao hay điều kiện khi sửa hồ sơ.

[CAT-03-S8/S9 và CAT-06-S7](../../openspec/changes/define-core-clinical-resources-and-catalog/specs/clinical-resources-and-catalog/spec.md) · [Task 2.14](../../openspec/changes/define-core-clinical-resources-and-catalog/tasks.md) · [Tái hiện và kiểm hồi quy](../process/evidence/clinicflow-ux-review-2026-12-20.md#kiểm-thử).

## DESK-WORKFLOW-REVIEW-20261220

Nguồn là yêu cầu rà soát quầy và năm câu trả lời của chủ dự án ngày 20/12/2026. Đã xác nhận nhu cầu nghiệp vụ. Hiện quầy phải mở lại lượt sau khi tiếp nhận và chọn lại gói cho lượt tiếp theo. Báo cáo mở ở trang chi tiết ngày. Hướng thay đổi đã ghi nhận gồm các điểm sau.

- Sổ đã ký ghi tên gói hoặc danh sách thủ thuật, mã bệnh và số buổi. Chỉ theo dõi bàn và thời gian khám khi người bệnh thực sự cần chờ khám tại phòng khám.
- Cùng liệu trình, đối chiếu sổ và dùng tiếp chỉ định còn hiệu lực nếu không đổi. Nếu khác gói, chọn gói gần nhất rồi chỉnh thủ thuật riêng cho lượt theo sổ.
- Khi mở Báo cáo, ưu tiên số lượt, số đang chờ, thời gian chờ và công suất giường.

[Rà soát các nhóm màn hình, hai luồng đo thực tế và đề xuất nghiệm thu](../process/evidence/clinicflow-ux-review-2026-12-20.md) · [OC-03](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md) · [OC-06](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md). Đây là kết quả khảo sát. Chưa áp dụng thay đổi trạng thái lượt, quy tắc dùng lại chỉ định, chỉnh gói hay các chỉ số mặc định. Không suy ra quyền ký thay, tự động duyệt, bỏ kiểm tra chuyên môn hay bỏ lý do ở các ngoại lệ khác.

## CR-OC07-20261220

**ClinicFlow · T01/T04 · OC-07 v0.1 · 20/12/2026, Asia/Ho_Chi_Minh.** Chủ dự án yêu cầu rà soát tiến độ, thay đổi phạm vi và đánh giá lại mốc 15 ngày. Codex chuẩn bị trên main tại `834a93d9c45b12795e3bc5b769adba7155fb3cb7` cùng thay đổi chưa commit. Chủ dự án xác nhận mục tiêu và cho lập change mới. Thiết kế, chi phí, thời điểm triển khai và G1–G7 của phạm vi mới còn **Proposed/Pending**.

### Nguồn và quyết định phạm vi OC-07

- **Trước thay đổi**. [MVP một máy](../requirements/mvp-scope-baseline-v1.md#6-bản-cài-windows-một-máy-ngày-16122026), [OC-06 ADR-0012](../../openspec/changes/harden-security-rbac-reporting-and-ops/adr/0012-windows-standalone.md) và [ba vai trò tại quầy](#desk-roles-20261218) là hợp đồng của bản hiện có. [Rà soát luồng quầy](#desk-workflow-review-20261220) ghi nhận sổ ký, dùng tiếp chỉ định cùng liệu trình và nhu cầu báo cáo.
- **Đã xác nhận cho đợt mới**. Trong hai lượt trả lời ngày 20/12, chủ dự án yêu cầu nhiều máy và phân quyền ngay đợt này, chọn tên `enable-multi-workstation-clinic-workflow`, một máy chủ tại phòng khám, các máy Windows cùng LAN, tài khoản cá nhân, quầy tiếp nhận/điều phối, bác sĩ, người hoàn thiện hồ sơ và kỹ thuật viên tự xác nhận phần việc. Không lấy một máy thay cho mục tiêu này. Giữ quyền riêng của Owner và không tự đổi quyền của tài khoản cũ.
- **Nguồn khảo sát**. Ghi âm tại Docs/GhiAm, mốc xấp xỉ. Bản 1 đoạn 00:00–00:43 và 03:32–04:05 về máy và bàn giao, 00:43–01:39 và 03:07–03:32 về giấy tờ. Bản 2 đoạn 00:13–01:37 về các vị trí và hồ sơ trước ra viện, 01:50–02:35 về tự xác nhận và các bước, 03:49–03:56 về số máy, 04:08–04:34 về phí. Đây là căn cứ làm rõ, không phải xác nhận UAT. Không đính kèm bản ghi hoặc dữ liệu thật.
- **Đề xuất cần kiểm**. TEAM_LEAD tiếp tục giữ quyền quầy, thêm DOCTOR, TECHNICIAN và RECORDS có giới hạn. Kiểm xem có nhân viên chỉ tiếp nhận. Chốt giao khám, quyền ghi thay, ký, đơn vị hồ sơ, trường bắt buộc, trường hợp trả lại, ra viện, xử lý lượt cũ và sửa sau chốt. Xác minh máy đọc, ảnh giấy tờ, cổng ngoài, đơn giá/doanh thu, tùy biến bước và báo cáo ở G2 trước khi tính thêm vào cam kết.
- **Trách nhiệm**. Chủ dự án trực tiếp diễn lại ca với người phụ trách từng vị trí, ghi nhận khác biệt và duyệt nghiệp vụ. Kỹ thuật rà G3, phụ thuộc G4 và bằng chứng. Giữ nguyên lịch sử OC-01–06. [Ma trận tác động](../../openspec/changes/enable-multi-workstation-clinic-workflow/design.md) liệt kê đề nghị sửa nối tiếp. Duyệt từng thay đổi liên quan trước Apply, gồm AGENTS.md, config, baseline, ADR và các LLD. Không ghi đè thiết kế cũ trong lượt lập change.

### Truy vết và khả thi OC-07

| Nguồn và yêu cầu | Kịch bản tiêu biểu và đầu việc | Trạng thái |
|---|---|---|
| Một máy chủ, nhiều máy, tài khoản cá nhân · [LAN-01–06](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md) | LAN-01-S1, LAN-02-S3, LAN-03-S2, LAN-04-S1/S2, LAN-05-S3, LAN-06-S2 · nhóm 2–6, 8–9 | Mục tiêu Confirmed, cách cấp máy và kiểm soát phiên Proposed |
| Quầy, bác sĩ, kỹ thuật viên, hồ sơ · [POS-01–06](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) | POS-01-S2, POS-02-S2/S3, POS-03-S2, POS-04-S1/S2, POS-05-S1/S4, POS-06-S2 · nhóm 1–7 và 8.14 | Vị trí Confirmed, ma trận chi tiết và quy tắc hồ sơ Proposed |
| Bàn giao · [OC-06](../../openspec/changes/harden-security-rbac-reporting-and-ops/tasks.md), báo cáo cục bộ `oc06-release-remediation-2026-12-20.md` và quyết định hoãn Cloudinary ngày 19/12 | 6.27, 6.28, 6.30, 6.32 và 7.1 còn mở. Đối chiếu tại 8.6–8.12 và G6 | Chưa có bằng chứng LAN. Ca Cloudinary thật tiếp tục hoãn theo chủ dự án |

[Proposal](../../openspec/changes/enable-multi-workstation-clinic-workflow/proposal.md) · [Bốn ADR Proposed](../../openspec/changes/enable-multi-workstation-clinic-workflow/adr-index.md) · [Kế hoạch 15 ngày và 100 việc](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Tác động dự kiến gồm hai loại cài, dịch vụ tại máy chủ, xác minh từng máy, bảo vệ từng đối tượng và bổ sung hai bảng nếu duyệt phương án hồ sơ. Chi phí hạ tầng và hỗ trợ còn Unknown. Giữ một nguồn ghi và đường phục hồi có đối chiếu.

Ngày 20/12, `openspec list --json` và checklists OC-01–06 cho 351/356 việc. OC-07 bắt đầu 0/100. Giả định 6 giờ/ngày liên tục từ 21/12 đến 04/01 tương đương 90 giờ. Dự báo 150–210 giờ gồm 20% dự phòng, khoảng 25–35 ngày làm việc khi đủ điều kiện, chưa gồm chờ phản hồi, máy, thiết kế và quyền. Ngày 15 kiểm tiến độ lõi và thử hai máy nếu đủ điều kiện. Chưa chốt ngày đưa vào sử dụng. Kiểm lại ngày 3, 7, 10 và 15. Dừng phát hành nếu sai quyền, sai lượt, mất ghi, hai nguồn ghi hoặc chưa có bằng chứng bắt buộc.

**Phạm vi lượt làm việc**. Chỉ lập hồ sơ tại chỗ, không chuyển sang Apply, UI, tạo commit, push, archive hoặc triển khai. Toàn bộ kiểm chứng ứng dụng OC-07, NFR, UAT và vận hành giữ **Not Run**.

### Kiểm tra hồ sơ OC-07 ngày 20/12/2026

Codex kiểm trên Windows build 26300, Node.js 24.21.0, OpenSpec 2.0.0, revision và working tree nêu trên. Lệnh `openspec status --change enable-multi-workstation-clinic-workflow --json` báo đủ 5/5 loại artifact. Kiểm riêng 11 tệp mới bằng PowerShell cho 12 yêu cầu, 37 mã kịch bản khớp hai chiều với 100 việc chưa đánh dấu, không có việc thiếu mã ca hoặc khoảng trắng cuối dòng.

| Lệnh | Kết quả tài liệu |
|---|---|
| `openspec validate --all --strict --json --no-interactive` | Đạt 12/12, gồm 7 change và 5 spec nền |
| `openspec schema validate intent-driven --json` | Hợp lệ, không có issue |
| `openspec doctor --json` | Đúng root dự án, healthy, không có cảnh báo trạng thái |
| `node scripts/check-process.mjs` | Đạt 9 kiểm tra, không có issue |
| `git diff --check` | Mã thoát 0. Tệp mới chưa track đã kiểm riêng |

Báo cáo có định danh đầu vào được lưu tại `Docs/process/evidence/oc07-planning-2026-12-20.json` bằng tùy chọn `--report`. Kết quả này không thay thế G3/G4 hoặc bằng chứng chạy ứng dụng.

**Bàn giao cho phiên thực hiện**. Đọc CR này và mục 1 của OC-07 trước khi thay giả định một máy hoặc mở quyền mới. Đối chiếu các việc OC-06 còn độc lập, giữ đúng thẩm quyền đang có. Dùng ba ca giả để chủ dự án kiểm lại với người phụ trách trong một lượt trao đổi ngắn. Bệnh nhân quay lại với sổ khác gói thì ai duyệt thay đổi. Kỹ thuật viên được thay giữa bước thì ai xác nhận từng đoạn. Hồ sơ bị trả sau khi đã dọn giường thì ai bổ sung, ai được ghi ra viện và việc nào phải chờ. Ghi đáp án và ngoại lệ vào G2, không yêu cầu khách hàng soạn tài liệu kỹ thuật.

## OC07-Q01-20261220

**OC-07 · nhóm 1, mục 1.3 · G2 · quyết định 01A đã xác nhận ngày 20/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là trả lời trực tiếp của chủ dự án cho câu 01 về quầy. Codex ghi nhận tại main `834a93d` cùng các thay đổi chưa commit. Phạm vi là yêu cầu nghiệp vụ cho OC-07.

- **Trước**. [Quyết định ba vai trò](#desk-roles-20261218) và [mã quyền hiện hành](../../src/backend/domain/identity/permissions.ts) cho cả ba vai trò tại quầy tiếp nhận và điều phối. [CR-OC07-20261220](#cr-oc07-20261220) và [thiết kế đề xuất](../../openspec/changes/enable-multi-workstation-clinic-workflow/design.md) còn để mở nhu cầu tách quyền.
- **Sau**. Tiếp nhận và Điều phối là hai nhóm quyền cấp riêng. Một người có thể kiêm nhiệm cả hai trên tài khoản cá nhân khi được cấp đủ quyền. Người chỉ được cấp Tiếp nhận không mặc nhiên có quyền Điều phối. Giữ nguyên tài khoản và quyền của bản đang chạy.
- **Điều kiện kiểm chứng**. Bổ sung khi duyệt sửa [POS-01 và các ca POS-01-S1/S2](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) hai ca tại quầy. Người chỉ có quyền Tiếp nhận bị chặn khi thử lệnh dành riêng cho Điều phối, kể cả gọi API trực tiếp. Người được cấp cả hai có thể thực hiện công việc tương ứng và truy được người thao tác. Hai ca hiện có minh họa vị trí khác. Kiểm thử quầy mới **Not Run**.
- **Còn mở**. Chủ dự án chốt tiếp quyền giao khám, ghi thay và các thao tác chi tiết. Cách chuyển vai trò trong [ADR-0002](../../openspec/changes/enable-multi-workstation-clinic-workflow/adr/0002-position-scope.md) vẫn Proposed. Chưa duyệt trọn ma trận, mã vai trò hay G2. [Mục 1.3](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) đang thực hiện.

## OC07-Q02-20261220

**OC-07 · nhóm 1, mục 1.3 · G2 · quyết định 02A đã xác nhận ngày 20/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là câu trả lời trực tiếp của chủ dự án cho câu 02, sau [01A về tách quyền](#oc07-q01-20261220). Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit. Ghi âm 1, khoảng 03:32–04:05, mô tả chuyển thông tin sang bàn khám. Chủ dự án là người chốt cách phân công.

- **Trước**. [Thiết kế OC-07](../../openspec/changes/enable-multi-workstation-clinic-workflow/design.md) mô tả quầy chuyển lượt và giao khám. [POS-02-S1, POS-03-S1/S3](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) chưa quy định ai chọn bàn và bác sĩ lần đầu.
- **Sau**. Với lượt thực sự cần khám tại chỗ, nhân viên Tiếp nhận chọn **Chuyển khám**. Phần mềm tự phân bàn khám và bác sĩ đủ điều kiện, đang sẵn sàng. Chưa có cặp phù hợp thì giữ đúng lượt chờ khám và xét lại khi có nguồn lực. Điều phối viên được can thiệp khi cần. Quyền Tiếp nhận riêng không bao gồm quyền đổi phân công. Bác sĩ được giao thấy đúng lượt và bấm **Bắt đầu khám** khi thực sự khám. Thời điểm giao việc không khởi động đồng hồ khám.
- **Kiểm chứng cần bổ sung**. Giữ [INT-03-S1/S2](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md) và [kiểm tra khi bắt đầu khám](../../src/backend/application/use-cases/examinations/initial-exams.ts). Thử bàn bận, bác sĩ bận hoặc có cả hai cùng rảnh, hai lượt tranh cùng cặp và điều phối đổi người trước khi khám. Kỳ vọng không gán trùng, không xếp giường khi chờ khám, không tự bắt đầu, người cũ không ghi theo phân công đã đổi. Kiểm quyền khi can thiệp và lưu vết người thao tác. Các ca mới giữ **Not Run**.
- **Ranh giới**. 02A không thay quy tắc xếp giường tại [DSP-05](../../openspec/changes/introduce-configurable-automatic-dispatch/specs/configurable-automatic-dispatch/spec.md) và [Q52](#arch-review-q52-confirmed-20261216). Khi sửa đặc tả cần làm rõ cách ghép bác sĩ với bàn, phạm vi can thiệp và quan hệ giữa phân khám với chế độ điều phối. Không lấy số bàn trong ví dụ làm cấu hình. [Mục 1.3](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) còn mở, chưa duyệt G2 hoặc chuyển sang Apply.

## OC07-Q03-20261220

**OC-07 · nhóm 1, mục 1.3 · G2 · quyết định 03A đã xác nhận ngày 20/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn A và yêu cầu linh hoạt theo từng phòng khám của chủ dự án ở câu 03. Codex ghi nhận tại main `834a93d` cùng thay đổi chưa commit. Quyết định bổ sung [02A về tự động phân khám](#oc07-q02-20261220).

- **Trước**. [CAT-01, CAT-03, CAT-06 và CAT-09](../../openspec/changes/define-core-clinical-resources-and-catalog/specs/clinical-resources-and-catalog/spec.md) cho phép thay đổi nguồn lực. [MVP](../requirements/mvp-scope-baseline-v1.md) cho phép người khám kiêm điều trị. 02A còn để mở cách ghép bác sĩ với bàn.
- **Sau**. Mỗi phòng khám cấu hình số bàn khám và nhân sự theo thực tế. Số bàn và số bác sĩ nhận khám độc lập, không cố định theo mẫu, không bắt buộc bằng nhau và không gắn sẵn một bác sĩ với một bàn. Khi có lượt chờ khám, phần mềm tự ghép một bàn đang hoạt động, sẵn sàng với một bác sĩ đủ năng lực, được phép nhận khám và đang rảnh. Không chờ một bác sĩ cụ thể khi có người khác phù hợp. Thiếu bàn hoặc người thì giữ lượt chờ và xét lại khi có thay đổi. Giữ quyền can thiệp theo 02A.
- **Ràng buộc hiện hành**. Giữ [quy tắc thay đổi nguồn lực](../requirements/configurable-dispatch.md) và [kiểm tra khi bắt đầu khám](../../src/backend/application/use-cases/examinations/initial-exams.ts). Kiểm lại khả năng khám, đi làm, chờ nghỉ, công việc đang giữ và khoảng thời gian cần thiết gồm đệm. Không phân trùng một người hoặc một bàn. Tạm ngừng nhận việc mới phải bảo toàn ca khám đang diễn ra.
- **Ca cần bổ sung khi duyệt sửa [POS-02-S1 và POS-03](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md)**. Với đủ người bệnh chờ và các điều kiện khác đều đạt, hai bàn trống và ba bác sĩ rảnh chỉ nhận đồng thời hai lượt. Ba bàn trống và một bác sĩ rảnh chỉ nhận một lượt. Khi bác sĩ khác đang điều trị, bác sĩ đủ điều kiện còn rảnh có thể nhận bàn trống. Thêm hoặc tạm ngừng bàn phải làm thay đổi lựa chọn cho lượt tiếp theo mà không cần sửa mã. Đây là dữ liệu giả để kiểm chứng, kết quả ứng dụng **Not Run**.
- **Còn mở**. Phân biệt năng lực lâu dài trong [hồ sơ nhân viên](../../src/frontend/src/features/resources/Staff.tsx) với việc có nhận khám trong một ca cụ thể. Chưa chọn cơ chế giới hạn người nhận khám theo ca. Không suy ra yêu cầu quản lý nhiều cơ sở trên một máy chủ. [Mục 1.3](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) còn mở, chưa duyệt G2 hay chuyển sang Apply.

## OC07-Q04-20261220

**OC-07 · nhóm 1, mục 1.3 · G2 · quyết định 04A đã xác nhận ngày 20/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là trả lời trực tiếp của chủ dự án cho câu 04. Codex ghi nhận trên main `834a93d` cùng thay đổi chưa commit. Quyết định giải quyết phần giới hạn nhận việc trong ca còn mở ở [03A](#oc07-q03-20261220).

- **Trước**. [CAT-03, CAT-06, CAT-08](../../openspec/changes/define-core-clinical-resources-and-catalog/specs/clinical-resources-and-catalog/spec.md) và [điều kiện phân công hiện tại](../../src/backend/domain/scheduling/availability.ts) phân biệt năng lực, đi làm, lịch bận và bàn giao. Hồ sơ nhân viên có khả năng khám và điều trị. Chưa có quyết định về việc tách hai loại nhiệm vụ trong ca.
- **Sau**. Điều phối viên được bật hoặc tắt độc lập **Nhận khám** và **Nhận điều trị** cho từng nhân viên trong ca, chỉ trong phạm vi năng lực đã được phê duyệt. Người kiêm nhiệm có thể nhận cả hai loại việc nếu lịch và nguồn lực cho phép. Tắt một loại chỉ chặn giao mới loại đó. Tắt cả hai không chuyển nhân viên sang Nghỉ. Bật lại không làm thay đổi trạng thái Đi làm, quyền tài khoản hoặc phê duyệt năng lực. Riêng quyền Tiếp nhận theo [01A](#oc07-q01-20261220) không cho phép thay đổi nhiệm vụ.
- **Bảo toàn công việc**. Giữ [DSP-08 và DSP-15](../../openspec/changes/introduce-configurable-automatic-dispatch/specs/configurable-automatic-dispatch/spec.md) và [quy tắc thay đổi nguồn lực](../requirements/configurable-dispatch.md). Kiểm lại việc chưa bắt đầu khi nhiệm vụ thay đổi. Việc đang thực hiện hoặc giám sát phải hoàn tất hoặc bàn giao hợp lệ. Không tự nhả tài nguyên hoặc tự chuyển người chỉ vì tắt nhận việc. Quyền điều phối không cho phép sửa năng lực trong [ma trận hiện hành](../../src/backend/domain/identity/permissions.ts).
- **Kiểm chứng đề nghị**. Khi duyệt sửa [POS-01, POS-03 và POS-04](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), bổ sung ca một bác sĩ tắt nhận khám nhưng vẫn được xét điều trị, ca tắt nhận điều trị khi đang giám sát, ca bật vượt năng lực bị từ chối và ca hai trạm phân công đồng thời với thay đổi nhiệm vụ. Kiểm lại trên máy chủ trước khi ghi, lưu người thao tác, thời điểm và thay đổi, đồng bộ các trạm đúng quyền. Kiểm thử ứng dụng **Not Run**.
- **Còn mở**. Cách khởi tạo hai lựa chọn khi mở ca mới chưa được chốt. Không suy từ việc đăng nhập, lịch làm việc hoặc năng lực chuyên môn. [Mục 1.3, 1.8 và 1.9](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) còn mở. Chưa thay đổi mã hoặc phê duyệt G2.

## OC07-Q05-20261220

**OC-07 · nhóm 1, mục 1.3 · G2 · làm rõ câu 05 ngày 20/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là mô tả trực tiếp của chủ dự án về cách bố trí nhân sự thường ngày và yêu cầu tối giản thao tác. Codex ghi nhận trên main `834a93d` cùng thay đổi chưa commit.

- **Thực tế và yêu cầu đã xác nhận**. Thông thường một hoặc hai bác sĩ phụ trách khám, các nhân viên còn lại thực hiện điều trị tại giường. Cách bố trí ít thay đổi. Phần mềm cần cho phép thay đổi khi cần và giảm thao tác lặp lại. Con số này mô tả phòng khám, không giới hạn quy mô. Giữ [03A](#oc07-q03-20261220) về ghép bàn linh hoạt và [04A](#oc07-q04-20261220) về hai lựa chọn nhận việc độc lập.
- **Điều chỉnh đề xuất**. Phương án 05A ban đầu yêu cầu rà và xác nhận lại danh sách mỗi ca. Đề xuất lưu nhiệm vụ thường lệ theo từng người, dùng lại khi mở ca, chỉ chỉnh người có thay đổi. Ca bình thường cần **0 thao tác bổ sung để xác nhận lại phân công**. Giữ thao tác [mở ca theo INT-04-S2](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md) và [Đi làm/Nghỉ theo CAT-06, CAT-08-S3](../../openspec/changes/define-core-clinical-resources-and-catalog/specs/clinical-resources-and-catalog/spec.md) độc lập. Không tự bật Đi làm hay suy ra nhiệm vụ chỉ từ năng lực.
- **Chưa chốt**. Khi Điều phối viên đổi nhiệm vụ để hỗ trợ trong một ca, cần xác định sang ca sau sẽ về phân công thường lệ hay giữ thay đổi tới khi chỉnh lại. Chưa ghi nhận lựa chọn 05A/B/C. [Mục 1.3](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) còn mở.
- **Kiểm chứng đề nghị**. Với [POS-01 và POS-03](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), thử mở hai ca liên tiếp có cùng nhân sự, một bác sĩ nghỉ và một người chỉ hỗ trợ khám buổi sáng. Kiểm số thao tác, người thực sự được xét nhận việc và [điều kiện đi làm, năng lực, lịch trống](../../src/backend/domain/scheduling/availability.ts). Kiểm thử ứng dụng **Not Run**.

## OC07-Q05A-20261220

**OC-07 · nhóm 1, mục 1.3 · G2 · 05A đã xác nhận ngày 20/12/2026 (Asia/Ho_Chi_Minh).** Chủ dự án xác nhận trực tiếp việc giữ ba trạng thái qua ca và ngày. Codex ghi nhận tại main `834a93d` cùng thay đổi chưa commit. Quyết định này giải quyết phần còn mở trong [lượt làm rõ câu 05](#oc07-q05-20261220).

- **Trước**. Chưa chọn giữa việc giữ thay đổi và tự khôi phục phân công thường lệ khi chuyển ca. Phương án ban đầu từng yêu cầu xác nhận lại cả danh sách.
- **Sau**. Với từng nhân viên, **Đi làm/Nghỉ**, **Nhận khám** và **Nhận điều trị** giữ nguyên giá trị đã lưu qua các ca và các ngày đến khi người có quyền chủ động thay đổi. Không sao chép hay đặt lại theo lịch, không yêu cầu xác nhận lại danh sách. Nếu bật Nhận khám cho người hỗ trợ, lựa chọn đó vẫn bật sang hôm sau đến khi được tắt. Nếu đánh dấu Nghỉ, nhân viên vẫn nghỉ đến khi được chuyển lại. Không tự đặt người mới vào trạng thái Đi làm.
- **Giới hạn**. [04A](#oc07-q04-20261220) xác định quyền thay đổi nhiệm vụ. Giữ quy tắc [CAT-06 và CAT-08-S3](../../openspec/changes/define-core-clinical-resources-and-catalog/specs/clinical-resources-and-catalog/spec.md) về đi làm, nghỉ và bàn giao. [INT-04-S2](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md) vẫn yêu cầu mở ca mới. Trạng thái lưu lâu dài không chứng minh nhân viên thực sự có mặt hoặc còn đủ năng lực. Khi giao việc vẫn kiểm lại [điều kiện hiện hành](../../src/backend/domain/scheduling/availability.ts), gồm tạm nghỉ, yêu cầu nghỉ đang chờ, năng lực và lịch bận.
- **Rủi ro và đề xuất**. Nếu quên báo vắng hoặc quên tắt nhiệm vụ hỗ trợ, hệ thống có thể xét nhầm người. Đề xuất hiển thị nhanh người nhận khám, nhận điều trị và người nghỉ ngay tại bước mở ca sẵn có để quầy sửa ngoại lệ. Không thêm bước xác nhận riêng. Đây là gợi ý giao diện, chưa duyệt thiết kế.
- **Ca cần kiểm khi sửa [POS-01, POS-03 và POS-04](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md)**. Chuyển sáng sang chiều và sang ngày tiếp theo giữ đúng cả ba trạng thái trên hai máy. Người nghỉ không được giao việc, người tắt nhận khám nhưng vẫn nhận điều trị chỉ được xét điều trị phù hợp. Thay đổi được phép giữ hiệu lực sau đăng nhập lại. Người mất năng lực không được phân công dù lựa chọn cũ còn bật. Không phát sinh bước xác nhận lại danh sách. Thực thi **Not Run**. [Mục 1.3](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) còn phần quyền duyệt và ghi thay.

## VERIFY-BEFORE-ACTION-20261220

**Quy tắc làm việc toàn dự án · Confirmed · 20/12/2026, Asia/Ho_Chi_Minh.** Nguồn là hai chỉ dẫn trực tiếp của chủ dự án về kiểm chứng phát biểu và đưa ra 2–3 giải pháp khi phản biện. Codex cập nhật [AGENTS.md](../../AGENTS.md#cách-ra-quyết-định) trên main `834a93d` cùng thay đổi chưa commit.

- **Trước**. [Quyết định 16/12](#verify-before-action-20261216) yêu cầu kiểm chứng câu hỏi và nhận định độc lập, chưa quy định số phương án thay thế.
- **Sau**. Kiểm cả nhận định lẫn đề xuất của chủ dự án. Chỉ tán thành phần có căn cứ. Tách quyết định của chủ dự án, xác nhận của khách hàng và kết quả kiểm chứng phần mềm. Thiếu căn cứ thì chỉ rõ điều cần kiểm. Khi phản biện toàn bộ hoặc một phần, nêu điểm chưa phù hợp, căn cứ và hệ quả, so sánh 2–3 giải pháp thay thế khả thi theo cùng tiêu chí rồi đề xuất một phương án kèm lý do.
- **Đối chiếu**. Áp dụng [ARC-06](../../openspec/specs/architecture-and-development-discipline/spec.md#requirement-arc-06-phân-tích-và-kiểm-chứng-theo-phạm-vi). Ví dụ [05A](#oc07-q05a-20261220) chốt cách lưu trạng thái, còn việc có mặt thực tế và kết quả kiểm thử cần bằng chứng riêng. Không thay đổi quyền Apply hoặc các mốc phê duyệt.

## OC07-Q06-20261220

**OC-07 · nhóm 1, mục 1.3 · G2 · 06C đã xác nhận ngày 20/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn C và lời xác nhận trực tiếp của chủ dự án về kết quả khám và chỉ định điều trị. Ghi âm 2, khoảng 01:14–01:45, gợi ý nhân viên hồ sơ có thể hỗ trợ thao tác. Quyền nhập nháp và người xác nhận do chủ dự án chốt. Codex ghi nhận trên main `834a93d` cùng thay đổi chưa commit.

- **Trước**. [Ma trận đề xuất OC-07](../../openspec/changes/enable-multi-workstation-clinic-workflow/design.md) giao bác sĩ nhập và xác nhận, chưa mô tả việc nhân viên hồ sơ nhập nháp cho lượt khám. [POS-01-S1 và POS-03-S1–S3](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) yêu cầu tách quyền hồ sơ khỏi quyền sửa chỉ định và kiểm lại người được giao.
- **Sau**. Bác sĩ có thể tự nhập và xác nhận trực tiếp, hoặc nhân viên hồ sơ hỗ trợ nhập bản nháp để bác sĩ kiểm tra và xác nhận. Cả hai đường đều cần bác sĩ có thẩm quyền với lượt khám xác nhận kết quả và chỉ định. Nhập nháp không cấp quyền xác nhận thay bác sĩ, sửa bản đã xác nhận hay tự đưa lượt vào hàng chờ điều trị. Lưu riêng người nhập, người khám, người xác nhận và thời điểm tương ứng. Quyết định này áp dụng cho khám tại phòng khám, không thay quy trình xác minh y lệnh ngoài.
- **Đối chiếu**. Tuân thủ [INT-03-S8/S9](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md) và [BR-005](../requirements/business-rules.md). Khi đã kết thúc khám thực tế và còn thiếu dữ kiện, trả bàn và người sau đệm, giữ đúng lượt chờ bổ sung. Nhân viên hồ sơ lưu nháp không tự kết thúc khám. Chỉ xếp hàng điều trị một lần khi xác nhận đúng phiên bản và đạt mọi điều kiện. Phải tách quyền ghi nháp của lượt khám khỏi quyền quản trị danh mục và phê duyệt trong [ma trận hiện hành](../architecture/03-backend-lld.md#5-ma-tran-quyen-hanh-dong).
- **Kiểm chứng đề nghị**. Bác sĩ tự nhập không cần chuyển qua phòng hồ sơ. Khi nhân viên hỗ trợ, kiểm tài khoản hồ sơ gọi lệnh xác nhận bị từ chối, bản nháp thay đổi trên máy khác không thể được duyệt theo phiên bản cũ, bác sĩ đã bàn giao không thể xác nhận, gửi lại lệnh thành công không nhân đôi kết quả hoặc lượt chờ. Kiểm thử ứng dụng **Not Run**.
- **Còn mở**. Cách chuyển đúng lượt cho nhân viên hồ sơ nhập nháp. Chưa duyệt phạm vi xem toàn bộ danh sách khám hoặc cách chọn người hỗ trợ. [Mục 1.3, 1.8 và 1.10](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) còn mở. Khi trình sửa đặc tả, cần ghi rõ ngoại lệ nhập nháp và giữ nguyên giới hạn với bản đã xác nhận.

## OC07-Q07-20261220

**OC-07 · nhóm 1, mục 1.3 · G2 · 07A đã xác nhận ngày 20/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là câu trả lời trực tiếp của chủ dự án cho câu 07. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [06C](#oc07-q06-20261220) đã cho phép bác sĩ tự nhập hoặc nhờ nhân viên hồ sơ nhập nháp. Cách chuyển việc còn mở.
- **Sau**. Khi cần hỗ trợ, bác sĩ chủ động bấm **Chuyển phòng hồ sơ** trên đúng lượt khám. Nhân viên hồ sơ nhận yêu cầu, nhập nháp rồi gửi lại để bác sĩ kiểm tra và xác nhận kết quả khám cùng chỉ định điều trị. Trong danh sách hỗ trợ nhập nháp chỉ hiện những lượt được chuyển tới. Thiếu thông tin không tự tạo yêu cầu. Bác sĩ tự nhập đủ có thể xác nhận trực tiếp. Việc chuyển nháp và việc hoàn thiện hồ sơ sau điều trị theo [POS-05](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) có mục đích riêng.
- **Đối chiếu bằng chứng**. Bản ghi 1 khoảng 03:44–04:06 đề cập máy tại bàn khám, sổ người bệnh và máy của điều phối. Bản ghi 2 khoảng 01:17–01:38 đề cập khả năng người làm hồ sơ thao tác giúp bác sĩ. Hai đoạn này không xác định nguồn chuyển nội dung chuyên môn để nhập nháp. [Khảo sát quầy](#desk-workflow-review-20261220) nêu nội dung sổ đã ký. Chủ dự án là nguồn chốt thao tác chuyển việc theo 07A.
- **Kiểm chứng đề nghị**. Với [POS-01-S2, POS-03-S1–S3](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), thử bác sĩ đang tự nhập dở và một lượt khác cần hỗ trợ. Chỉ lượt được chuyển xuất hiện trong danh sách nhập nháp. Gửi lặp không tạo việc trùng. Bác sĩ nhận lại đúng lượt và bản nháp hiện hành. Không thể dùng tài khoản hồ sơ để phê duyệt. Tuân thủ [INT-03-S8/S9](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md) khi kết thúc khám còn thiếu dữ kiện. Gửi nháp không tự xếp giường. Kiểm thử ứng dụng **Not Run**.
- **Còn mở**. Khi chuyển việc, nhân viên hồ sơ nhận nội dung kết quả khám và chỉ định từ nguồn nào. [Nhóm 1](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) vẫn đang khảo sát, chưa duyệt G2.

### Căn cứ cho từng câu hỏi tiếp theo của OC-07

Theo yêu cầu của chủ dự án ngày 20/12/2026, trước mỗi câu hỏi nghiệp vụ, đối chiếu cả hai tệp trong `Docs/GhiAm`. Nêu riêng mốc thời gian gần đúng và thông tin liên quan từ mỗi bản ghi. Nếu một bản không đề cập trực tiếp, nói rõ giới hạn đó. Tách nội dung trao đổi, quyết định của chủ dự án và đề xuất của người phân tích. Chỉ hỏi từng câu về phần chưa chốt, kèm khuyến nghị có căn cứ theo [quy tắc kiểm chứng](#verify-before-action-20261220).

## OC07-Q08-20261220

**OC-07 · nhóm 1, mục 1.3 và 1.4 · G2 · 08A đã xác nhận ngày 20/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn A và ý kiến bổ sung của chủ dự án về việc chọn trước trên phần mềm rồi ghi vào sổ khám. Codex ghi nhận tại main `834a93d` cùng thay đổi chưa commit.

- **Trước**. [06C](#oc07-q06-20261220) và [07A](#oc07-q07-20261220) xác định người nhập nháp, cách chuyển việc và người xác nhận. Chưa xác định nhân viên hồ sơ căn cứ vào đâu để nhập chỉ định.
- **Sau**. Khi cần hỗ trợ, bác sĩ ghi chỉ định và ký vào sổ khám. Nhân viên hồ sơ dựa vào sổ đã ký của đúng người, đúng lượt để nhập nháp rồi gửi bác sĩ kiểm tra và xác nhận trên phần mềm. Bác sĩ có thể chọn trước nội dung trên phần mềm rồi ghi và ký vào sổ. Bước chọn trước là tùy chọn. Không yêu cầu bác sĩ nhập đủ hai lần hoặc chuyển qua phòng hồ sơ nếu tự hoàn tất. Bản nháp chưa được bác sĩ xác nhận không đủ điều kiện xếp hàng điều trị.
- **Căn cứ**. Ghi âm 1 khoảng 03:41–04:06 đề cập máy bàn khám và sổ người bệnh mang theo. Ghi âm 2 khoảng 01:10–01:38 đề cập người phụ trách hồ sơ và khả năng hỗ trợ thao tác trên máy. [Khảo sát quầy](#desk-workflow-review-20261220) nêu gói hoặc thủ thuật, mã bệnh và số buổi trên sổ. Cách nhập dựa vào sổ ký là quyết định của chủ dự án. Hai đoạn ghi âm chưa xác định quyền xử lý khi nội dung khác nhau.
- **Đề xuất cần đối chiếu**. Dùng chung một bản nháp theo lượt. Giữ phần bác sĩ đã chọn để nhân viên đối chiếu và bổ sung phần còn thiếu. Nếu khác sổ, giữ được nội dung gốc, nêu rõ chỗ khác cho bác sĩ xử lý. Còn mở quyền sửa phần bác sĩ đã nhập khi chưa xác nhận. Không suy ra quyền sửa chỉ định đã duyệt, gói gốc hay lịch sử.
- **Kiểm chứng đề nghị**. Bổ sung vào [POS-03-S1–S3](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) các ca chỉ có sổ ký, bác sĩ chọn trước một phần, thiếu chữ ký, chọn sai người hoặc lượt và số buổi trên sổ khác bản nháp. Giữ [INT-03-S8/S9](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md) về chờ bổ sung, chống ghi lặp và từ chối bản cũ. Kiểm riêng tình huống quay lại của POS-02-S2/S3 theo [mục 1.4](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Kiểm thử ứng dụng **Not Run**.

## OC07-Q09-20261220

**OC-07 · nhóm 1, mục 1.3 và 1.4 · G2 · 09A đã xác nhận ngày 20/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn A trực tiếp của chủ dự án cho câu 09. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [06C](#oc07-q06-20261220), [07A](#oc07-q07-20261220) và [08A](#oc07-q08-20261220) cho phép nhân viên hồ sơ nhập nháp theo sổ khám đã ký khi bác sĩ chuyển yêu cầu. Chưa chốt cách xử lý phần bác sĩ đã nhập nhưng khác với sổ.
- **Sau**. Với đúng bệnh nhân, đúng lượt được chuyển và sổ khám đã ký, nhân viên hồ sơ được chỉnh **bản nháp chưa xác nhận** theo sổ. Giữ nội dung ban đầu và dấu vết ai chỉnh, lúc nào. Khi gửi lại, hiển thị nổi bật cho bác sĩ từng mục đã thay đổi cùng giá trị trước và sau, kể cả thủ thuật bị bỏ. Bác sĩ kiểm tra và xác nhận bản hiện hành trước khi lượt được xét vào hàng chờ điều trị. Quyền này không cho phép sửa chỉ định đã xác nhận, gói dùng chung hoặc lịch sử. Thiếu căn cứ hoặc không đọc rõ thì giữ chờ làm rõ, không tự suy diễn.
- **Căn cứ**. Bản ghi 1 khoảng 03:41–04:06 đề cập sổ người bệnh và máy tại bàn khám. Bản ghi 2 khoảng 01:10–01:38 đề cập nhân viên hồ sơ hỗ trợ bác sĩ. Quyền sửa nháp do chủ dự án xác nhận, không suy từ ghi âm. [Rà soát tại quầy](../process/evidence/clinicflow-ux-review-2026-12-20.md) phân biệt thay đổi riêng cho lượt với thay đổi gói gốc.
- **Kiểm chứng đề nghị**. Khi trình sửa [POS-01-S1 và POS-03-S1–S3](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), thử bản nháp 15 buổi có thủ thuật bổ sung, sổ ký 10 buổi không có thủ thuật đó. Bác sĩ phải thấy cả hai khác biệt. Nếu bản đã được bác sĩ xác nhận trên máy khác, từ chối ghi nháp cũ. Tài khoản hồ sơ không thể xác nhận thay bác sĩ. Khi đủ điều kiện, một lần xác nhận chỉ tạo một lần vào hàng chờ theo [INT-03-S9](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md). Kiểm thử ứng dụng **Not Run**.
- **Phạm vi còn mở**. [POS-02-S2/S3](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) đề cập người trực quầy. Sau [01A](#oc07-q01-20261220), cần xác định quyền đưa lượt quay lại vào hàng chờ khi sổ khớp hoàn toàn. 09A không cho sửa trực tiếp chỉ định của lượt trước. [Mục 1.4](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) còn mở.

## OC07-WAIT-7D-20261220

**OC-07 · nhóm 1, mục 1.4 · Chờ phản hồi khách hàng · 20/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là yêu cầu tạm gác của chủ dự án sau câu 10. Codex ghi nhận trên main `834a93d` cùng thay đổi chưa commit.

- **Trước**. Khi trao đổi về bệnh nhân quay lại, chủ dự án nhắc đến mốc 7 ngày trong đoạn trao đổi bị thiếu khỏi ghi âm. Chưa rõ đây là quy tắc 21/7 đã có hay khách hàng có quy tắc riêng khi bệnh nhân gián đoạn điều trị.
- **Quyết định**. Tạm gác việc làm rõ đoạn thiếu cho đến khi chủ dự án nhận được phản hồi của khách hàng. Không suy ra bệnh nhân nghỉ 7 ngày phải khám lại, bị khóa điều trị hoặc phải mở liệu trình mới. Giữ nguyên [quy tắc 21/7 hiện hành](../requirements/business-review-guide.md#56-giới-hạn-thủ-thuật-21-lần-và-quay-lại-sau-7-ngày) và [INT-05-S1–S3](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md) về thời gian chờ sau khi hoàn tất thủ thuật thay thế.
- **Theo dõi riêng**. [Câu 09](#oc07-q09-20261220) đã chốt quyền sửa nháp. Câu 10 về người được đưa lượt quay lại vào hàng chờ khi sổ khớp và đủ điều kiện vẫn chưa có câu trả lời. Không coi lựa chọn đề xuất là quyết định. [POS-02-S2/S3](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) và [mục 1.4](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) giữ nguyên trạng thái.

## OC07-EXAM-DESK-20261220

**OC-07 · nhóm 1, mục 1.3 · G2 · nguyên tắc tổ chức theo vị trí làm việc và phương án A tại Bàn khám đã xác nhận ngày 20/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn trực tiếp của chủ dự án trong phần làm rõ Bàn khám. Codex ghi nhận trên main `834a93d` cùng thay đổi chưa commit. Quyết định này tách riêng với [câu 10 về tiếp nhận lượt quay lại](#oc07-wait-7d-20261220).

- **Trước**. [Thiết kế OC-07](../../openspec/changes/enable-multi-workstation-clinic-workflow/design.md) dự kiến mỗi vị trí có danh sách công việc theo quyền. [06C](#oc07-q06-20261220) cho phép hỗ trợ nhập nháp, chưa chốt hai người dùng chung biểu mẫu hay dùng hai giao diện riêng.
- **Sau**. Tổ chức giao diện theo vị trí làm việc, gồm Tiếp nhận, Điều phối, Bàn khám, Thực hiện thủ thuật và Hoàn thiện hồ sơ. Bác sĩ và người hỗ trợ dùng chung biểu mẫu **Bàn khám** cho cùng lượt, mỗi người đăng nhập bằng tài khoản cá nhân. Có thể dùng chung máy hoặc làm trên các máy được phép. Không suy ra số máy, chỗ ngồi cố định hoặc quyền từ vị trí đặt máy. Một người chỉ kiêm nhiệm các công việc đã được cấp theo [01A](#oc07-q01-20261220).
- **Ranh giới quyền**. Bác sĩ tự nhập hoặc chuyển yêu cầu hỗ trợ theo [07A](#oc07-q07-20261220). Người hỗ trợ chỉ được nhập và chỉnh bản nháp của lượt được chuyển theo [08A](#oc07-q08-20261220) và [09A](#oc07-q09-20261220). Bác sĩ có thẩm quyền xem phần thay đổi và xác nhận bản hiện hành. Dùng chung biểu mẫu không cấp quyền xem toàn bộ hàng khám, xác nhận thay bác sĩ hoặc đưa lượt vào hàng chờ điều trị. Giữ riêng người thao tác, người khám và người xác nhận.
- **Căn cứ**. Ghi âm 1 khoảng 03:41–04:06 đề cập máy điều phối, máy bàn khám và sổ người bệnh. Ghi âm 2 khoảng 01:01–01:32 đề cập người làm hồ sơ riêng và khả năng hỗ trợ thao tác cho bác sĩ. Các đoạn này không xác định người tiếp nhận ngồi cạnh bác sĩ. Cách tổ chức giao diện và tài khoản do chủ dự án chốt.
- **Ca cần bổ sung khi duyệt sửa**. Đối chiếu [LAN-03-S1/S2](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md) và [POS-01, POS-03, POS-06](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md). Thử đổi người tại cùng máy và chuyển việc giữa hai máy. Người sau chỉ thấy lượt đúng quyền, không kế thừa phiên hoặc nháp riêng chưa gửi. Bác sĩ nhận được bản nháp đã gửi của đúng lượt, xem được ai chỉnh và phải kiểm lại nếu bản đã đổi. Máy chủ từ chối lệnh xác nhận bằng tài khoản hỗ trợ. Kiểm thử ứng dụng **Not Run**. [Mục 1.3 và 1.4](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) chưa đóng. Chưa phê duyệt giao diện, Apply hay G2.

## OC07-Q10-20261220

**OC-07 · nhóm 1, mục 1.4 · G2 · 10A đã xác nhận ngày 20/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn trực tiếp của chủ dự án về quyền tiếp nhận và lời bổ sung về đo huyết áp mỗi lần người bệnh quay lại. Codex ghi nhận trên main `834a93d` cùng thay đổi chưa commit.

- **Trước**. Sau [01A](#oc07-q01-20261220), [POS-02-S2/S3](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) chưa nêu rõ nhân viên chỉ có quyền Tiếp nhận được đưa lượt hợp lệ vào hàng chờ hay phải qua một người duyệt thêm.
- **Sau**. Nhân viên Tiếp nhận được trực tiếp đưa lượt quay lại vào hàng chờ điều trị sau khi xác nhận có mặt, đối chiếu đúng người, sổ ký khớp chỉ định còn hiệu lực trong cùng liệu trình và các điều kiện hiện hành đều đạt. Không cần Điều phối hay Phòng hồ sơ duyệt lại thường quy. Không tạo lần khám đầu giả, không trao quyền sửa chỉ định đã xác nhận, phân giường hoặc tự bắt đầu thủ thuật. Giữ [MVP mục 6](../requirements/mvp-scope-baseline-v1.md) và [DSP-02, DSP-05](../../openspec/changes/introduce-configurable-automatic-dispatch/specs/configurable-automatic-dispatch/spec.md). Nếu sổ khác, thiếu căn cứ hoặc cần rà soát, giữ đúng lượt, chưa giữ giường và chuyển xử lý theo quyền.
- **Yêu cầu bổ sung từ chủ dự án**. Đo huyết áp mỗi lần người bệnh quay lại. Phân biệt đo huyết áp của lượt này với khám đầu và xác nhận lại chỉ định. Chưa chốt thời điểm đo so với vào hàng chờ, phân giường và bắt đầu thủ thuật, người thực hiện, nội dung phần mềm cần lưu hoặc cách xử lý ngoại lệ. Không suy ra việc đã đo từ lần trước. Không tự đặt ngưỡng, quyết định chuyên môn hay quyền đo cho nhân viên Tiếp nhận.
- **Căn cứ ghi âm**. Đã nghe cả hai tệp trong Docs/GhiAm. Bản 1 khoảng 03:35–04:06 đề cập bệnh nhân mới đến khám lần đầu, chuyển thông tin sang bàn khám và mang sổ khi quay lại. Bản 2 khoảng 00:06–00:13 có nhắc đoạn gián đoạn ghi âm, 00:14–00:42 mô tả các bước khám, thủ thuật, hồ sơ. Không nghe được phát biểu đủ rõ xác nhận tần suất khám lại hoặc đo huyết áp mỗi lần quay lại. Có nhạc và tiếng nói chồng. Không gán nội dung còn thiếu cho khách hàng. Căn cứ không lặp khám đầu khi đủ điều kiện đến từ tài liệu dự án.
- **Kiểm chứng đề nghị**. Khi trình sửa [mục 1.4](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md), kiểm tài khoản chỉ có Tiếp nhận đưa đúng lượt đủ điều kiện vào hàng chờ một lần, kể cả khi gửi lại. Từ chối phân giường thủ công hoặc sửa chỉ định bằng tài khoản đó. Kiểm riêng trường hợp chưa đo huyết áp theo mốc sẽ chốt. [Vấn đề gián đoạn 7 ngày](#oc07-wait-7d-20261220) vẫn chờ phản hồi khách hàng. Mục 1.4 còn mở. Kiểm thử ứng dụng **Not Run**.

## OC07-Q11-20261220

**OC-07 · nhóm 1, mục 1.4 · G2 · 11B đã xác nhận ngày 20/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn B của chủ dự án về thứ tự tiếp nhận, đo huyết áp và phân giường cho bệnh nhân quay lại. Codex ghi nhận trên main `834a93d` cùng thay đổi chưa commit.

- **Trước**. [10A](#oc07-q10-20261220) cho phép Tiếp nhận đưa lượt hợp lệ vào hàng chờ và yêu cầu đo huyết áp mỗi lần quay lại. Chưa chốt thời điểm đo so với thời điểm phân giường.
- **Sau**. Khi đủ điều kiện tiếp nhận theo 10A, người bệnh vào hàng chờ một lần, giữ mốc đến và mốc vào hàng của lượt đó. Hiển thị **Chờ đo huyết áp**. Đo trong lúc chờ. Chỉ xét phân giường sau khi hoàn tất bước đo và xác nhận theo quy trình phòng khám cho đúng lượt, đồng thời các điều kiện khác vẫn đạt. Không dùng xác nhận của buổi trước, không tạo cuộc khám đầu mới chỉ để đo và không tự bắt đầu điều trị.
- **Đối chiếu điều phối**. Theo [DSP-02, DSP-05, DSP-13](../../openspec/changes/introduce-configurable-automatic-dispatch/specs/configurable-automatic-dispatch/spec.md), trạng thái chờ đo phải loại lượt khỏi các phương án gán tự động, gợi ý và gán tay, không giữ giường. Người đến sau đủ điều kiện có thể được phục vụ trước. Khi lượt ban đầu đủ điều kiện thì xét lại theo mốc chờ gốc, không đưa xuống cuối hàng hoặc thu hồi giường đã giao hợp lệ. Cần kiểm điều kiện khi chốt phân công trên máy chủ, kể cả khi hai máy xem các phiên bản khác nhau. [Đầu vào điều phối hiện tại](../../src/backend/application/use-cases/scheduling/inputs.ts) chưa có điều kiện riêng này.
- **Căn cứ ghi âm**. Ghi âm 1 khoảng 03:34–04:00 đề cập khám lần đầu và sổ bệnh nhân. Ghi âm 2 khoảng 01:48–02:10 đề cập nhân viên xác nhận phần việc đã làm. Cả hai đoạn đều không xác định bước đo huyết áp, người đo hay quyền ghi nhận. Quyết định 11B đến từ chủ dự án.
- **Kiểm chứng đề nghị**. Bổ sung khi duyệt sửa [POS-02-S2/S3 và POS-06](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md). Lượt A chờ đo, B đến sau đã đủ điều kiện, còn một giường. Quầy vẫn thấy A nhưng chỉ B có thể nhận giường lúc đó. Khi A hoàn tất bước đo, giữ mốc chờ gốc và xét lại đúng một lần. Thử xác nhận lặp, khác lượt, thiếu quyền và gợi ý cũ khi điều kiện thay đổi. Kiểm thử ứng dụng **Not Run**.
- **Còn mở**. Người thực hiện và người được ghi nhận bước đo, dữ liệu cần lưu và xử lý khi phải đánh giá thêm. Không tự gán quyền đo cho quầy hoặc đặt ngưỡng chuyên môn. [Mục 1.4, 1.8 và 1.9](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) còn mở, chưa phê duyệt G2. [Gián đoạn điều trị 7 ngày](#oc07-wait-7d-20261220) tiếp tục chờ khách hàng.

## OC07-Q12-20261220

**OC-07 · nhóm 1, mục 1.3 và 1.4 · G2 · 12C đã xác nhận ngày 20/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn C trực tiếp của chủ dự án về người thực hiện và ghi nhận đo huyết áp cho lượt quay lại. Codex ghi nhận trên main `834a93d` cùng thay đổi chưa commit.

- **Trước**. [10A](#oc07-q10-20261220) và [11B](#oc07-q11-20261220) đã chốt tiếp nhận vào hàng chờ, đo huyết áp trong lúc chờ và kiểm điều kiện trước khi phân giường. Chưa xác định ai được thực hiện và ghi nhận.
- **Sau**. Nhân viên y tế được phòng khám phân quyền cho nhiệm vụ này có thể đo và tự ghi nhận cho đúng lượt đang chờ bằng tài khoản cá nhân. Không cố định ở Quầy tiếp nhận hoặc Bàn khám. Vị trí máy, quyền tiếp nhận hay chức danh đơn thuần không tự cấp quyền này. Ghi nhận đã đo không tự trao quyền phê duyệt chuyên môn, sửa chỉ định hoặc phân giường. Giữ mốc chờ và các điều kiện của 11B.
- **Đối chiếu nguồn**. Ghi âm 1 khoảng 03:34–04:06 đề cập lượt khám đầu, sổ người bệnh và máy tại bàn khám. Ghi âm 2 khoảng 01:53–02:10 đề cập nhân viên xác nhận phần việc đã làm. Hai đoạn không quy định quyền đo huyết áp hoặc dữ liệu phải lưu. [Ma trận hiện hành](../../src/backend/domain/identity/permissions.ts) chưa có quyền riêng cho thao tác này.
- **Đề xuất khi trình sửa**. Dùng thao tác trên danh sách chờ theo quyền và phạm vi lượt, kiểm lại tại máy chủ, ghi người đo, người thao tác và thời điểm. Không cần lập vị trí đăng nhập riêng chỉ để đo huyết áp. Dữ liệu số đo, quyền xem, trường hợp đo lại và xử lý khi cần đánh giá thêm còn mở. Không tự đặt ngưỡng ra quyết định.
- **Ca kiểm chứng đề nghị**. Với [POS-01-S2, POS-02-S2 và POS-06-S1](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) và [LAN-03-S2, LAN-04-S2](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md), thử hai người cùng vị trí nhưng chỉ một người có quyền. Máy chủ từ chối tài khoản thiếu quyền hoặc vừa bị thu hồi, kể cả khi biết mã lượt. Người có quyền ghi nhận đúng lượt, gửi lại cùng lệnh không tạo bản ghi trùng, không tái dùng kết quả của lượt trước. Kiểm thử ứng dụng **Not Run**. [Nhóm 1](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) còn mở.

## OC07-Q13-20261220

**OC-07 · nhóm 1, mục 1.4 · G2 · 13B có điều chỉnh đã xác nhận ngày 20/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là câu trả lời trực tiếp của chủ dự án chọn B và làm rõ việc nhập số đo là tùy chọn. Codex ghi nhận trên main `834a93d` cùng thay đổi chưa commit.

- **Trước**. [11B](#oc07-q11-20261220) yêu cầu đo trong lúc chờ cho mỗi lượt quay lại. [12C](#oc07-q12-20261220) giao nhân viên y tế có quyền thực hiện và ghi nhận. Đề xuất B ban đầu mô tả nhập hai số rồi xác nhận.
- **Sau**. Nhân viên có quyền vẫn thực hiện đo và xác nhận **Đã đo** cho đúng lượt. Hai chỉ số huyết áp tâm thu và tâm trương có thể để trống. Ghi người đo và thời điểm ghi nhận theo tài khoản cá nhân. Trạng thái xác nhận độc lập với việc có nhập số hay không. Không điền số 0, dùng lại số của lượt trước hoặc suy ra kết quả bình thường khi không có số liệu. Chỉ nhập số chưa thay thế việc xác nhận.
- **Hàng chờ**. Khi chưa xác nhận, giữ trạng thái Chờ đo huyết áp và chưa xét phân giường. Sau khi xác nhận, không chặn chỉ vì thiếu hai số đo. Giữ mốc chờ và kiểm các điều kiện khác trước khi phân giường. Không tự kết luận chuyên môn hoặc bắt đầu điều trị từ trạng thái đã đo. Quy trình khi người đo cần bác sĩ đánh giá thêm còn mở.
- **Căn cứ**. Bản ghi 1 khoảng 03:34–04:06 nói về khám đầu và sổ bệnh nhân. Bản ghi 2 khoảng 01:53–02:10 nói về nhân viên xác nhận công việc. Không đoạn nào xác định trường dữ liệu huyết áp bắt buộc. Quyết định cho phép bỏ trống là của chủ dự án.
- **Ca kiểm chứng đề nghị**. Khi trình sửa [POS-01-S2, POS-02-S2 và POS-06-S1](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), kiểm riêng chưa xác nhận, đã xác nhận không nhập số và đã xác nhận có số. Hai trường hợp sau cùng hoàn tất bước đo, chỉ trường hợp có nhập mới hiển thị số đo của lượt đó. Kiểm đúng người, lượt, quyền và kết quả trên hai máy theo [LAN-03-S2, LAN-04-S2](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md). Chưa sửa mã hay xác nhận G2. Kiểm thử ứng dụng **Not Run**.

## OC07-Q14-20261220

**OC-07 · nhóm 1, mục 1.4 · G2 · xử lý thủ công đã xác nhận ngày 20/12/2026 (Asia/Ho_Chi_Minh).** Chủ dự án yêu cầu xử lý thủ công để đơn giản khi người đo thấy cần trao đổi thêm với bác sĩ. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [13B](#oc07-q13-20261220) cho phép xác nhận đã đo mà không nhập chỉ số. Khi hỏi câu 14, đã đề xuất thêm nút yêu cầu bác sĩ kiểm tra và luồng thông báo riêng.
- **Sau**. Nhân viên xử lý ngoại lệ bằng cách trao đổi trực tiếp với bác sĩ và phối hợp với Điều phối viên khi cần. Không đưa nút hoặc luồng thông báo riêng vào phạm vi đã chốt. Không tự diễn giải số đo, không tự quyết định chuyên môn. Chủ dự án chưa chỉ định người thao tác cuối cùng trên phần mềm. Giữ quyền ghi nhận của [12C](#oc07-q12-20261220) và điều kiện trước phân giường của [11B](#oc07-q11-20261220).
- **Rủi ro và đề xuất**. [DSP-16](../../openspec/changes/introduce-configurable-automatic-dispatch/specs/configurable-automatic-dispatch/spec.md) và [kiểm tra lịch](../../src/backend/domain/scheduling/validate.ts) cho phép xét lại khi mốc chờ hết hạn. Hết thời gian không chứng minh bác sĩ đã phản hồi. Đề xuất dùng chính thao tác hoàn tất bước đo, giữ lượt chưa đủ điều kiện xếp giường trong lúc chờ ý kiến. Tách thời điểm đo thực tế khỏi thời điểm bấm xác nhận. Không làm mất mốc chờ gốc. Đây là đề xuất triển khai, chưa phải quyết định thay đổi cách xác nhận.
- **Căn cứ và kiểm chứng**. Ghi âm 1 khoảng 03:34–04:06 nói về bàn khám và sổ bệnh nhân. Ghi âm 2 khoảng 01:53–02:10 nói về nhân viên xác nhận phần việc. Hai đoạn không quy định cách giải quyết ngoại lệ sau đo. Khi trình sửa [POS-02-S2/S3 và POS-06](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), kiểm tình huống hết mốc chờ mà chưa có phản hồi, hai máy thao tác đồng thời và chỉ xét lại khi xác nhận hợp lệ, đủ các điều kiện khác. Kiểm thử ứng dụng **Not Run**. [Mục 1.4](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) còn mở.

## OC07-Q15-20261220

**OC-07 · nhóm 1, mục 1.4 · G2 · 15C đã xác nhận ngày 20/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn trực tiếp của chủ dự án khi được hỏi bác sĩ thay đổi chỉ định giữa liệu trình thì áp dụng riêng buổi này hay từ buổi này cho phần còn lại. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [Rà soát tại quầy, dòng Sổ khác gói](../process/evidence/clinicflow-ux-review-2026-12-20.md) đề xuất chỉ lưu thay đổi cho một lượt. [10A](#oc07-q10-20261220) cho phép Tiếp nhận dùng lại chỉ định hợp lệ khi sổ khớp. Chưa phân biệt thay đổi tạm thời với thay đổi cho các buổi sau.
- **Sau**. Khi đổi chỉ định, bác sĩ chọn **Chỉ buổi này** hoặc **Từ buổi này đến hết liệu trình hiện tại** khi xác nhận. Với lựa chọn đầu, buổi kế tiếp đối chiếu sổ với chỉ định còn hiệu lực của liệu trình, không sao chép ngoại lệ buổi trước. Với lựa chọn sau, dùng bản mới đã xác nhận từ buổi hiện tại cho đến khi có thay đổi tiếp theo hoặc kết thúc liệu trình đó. Giữ nguyên gói dùng chung, lịch sử các buổi đã thực hiện và tổng số buổi đã duyệt. Quyền nhập, sửa nháp theo [09A](#oc07-q09-20261220) không trao quyền quyết định phạm vi thay bác sĩ.
- **Giới hạn**. Nếu chưa rõ phạm vi hoặc sổ không khớp, giữ đúng lượt chờ xác minh theo [POS-02-S2/S3 và POS-03](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), chưa giữ giường. Kiểm lại điều kiện hiện hành theo [INT-11, INT-14 và INT-15](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md). Không suy ra quyền sửa hồi tố, tự tăng số buổi hoặc kết luận về [gián đoạn 7 ngày](#oc07-wait-7d-20261220).
- **Căn cứ ghi âm**. Bản 1 khoảng 03:35–04:06 nói về bàn khám và sổ mang theo khi quay lại. Bản 2 khoảng 00:14–00:59 và 01:01–01:32 nói về khám, thủ thuật, hoàn thiện hồ sơ và hỗ trợ thao tác. Hai đoạn không xác định thời hạn áp dụng khi đổi chỉ định. 15C là quyết định của chủ dự án.
- **Ca kiểm chứng đề nghị**. Đã xong 5/15 buổi, buổi 6 bác sĩ bỏ thủy châm. Khi sổ khớp và các điều kiện đều đạt, với lựa chọn đầu, buổi 7 có lại thủy châm theo bản còn hiệu lực. Với lựa chọn sau, buổi 7 tiếp tục không có thủy châm. Cả hai giữ nguyên năm buổi trước và tổng 15. Nếu sổ trái với bản áp dụng cho buổi 7, Tiếp nhận không được tự chọn bản khác. [Mục 1.4](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) còn mở cho trường hợp thiếu bằng chứng. Chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q16-20261220

**OC-07 · nhóm 1, mục 1.4 · G2 · 16A đã xác nhận ngày 20/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn trực tiếp của chủ dự án về cách tiếp nhận người bệnh quay lại trong cùng liệu trình, quên mang sổ khám nhưng trên phần mềm có chỉ định đã được bác sĩ xác nhận. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [10A](#oc07-q10-20261220) cho phép Tiếp nhận đưa lượt vào hàng chờ khi sổ ký khớp chỉ định còn hiệu lực. [POS-02-S2/S3](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) yêu cầu giữ lượt chờ xác minh khi thiếu căn cứ, chưa nêu ai được xác minh nếu quên sổ.
- **Sau**. Tiếp nhận đối chiếu đúng người, giữ chính lượt đang mở để bác sĩ xác minh trên phần mềm, chưa đưa vào hàng chờ điều trị và chưa giữ giường. Bác sĩ kiểm tra chỉ định áp dụng cho buổi này theo [15C](#oc07-q15-20261220) và xác nhận có thể tiếp tục. Khi đủ các điều kiện hiện hành, lượt được vào hàng chờ một lần mà không cần mang sổ trở lại hoặc tạo lần khám đầu chỉ vì quên sổ. Giữ yêu cầu xác nhận đã đo huyết áp trước khi phân giường theo [11B](#oc07-q11-20261220) và [13B](#oc07-q13-20261220).
- **Giới hạn quyền**. Quyền Tiếp nhận hoặc nhập nháp không cho phép xác minh thay bác sĩ. Ghi đúng người xác minh và căn cứ trên phần mềm, không ghi đã đối chiếu sổ giấy. Nếu bác sĩ chưa xác nhận được hoặc chỉ định cần duyệt lại, giữ nguyên lượt chờ xử lý theo [POS-02-S3 và POS-03](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md). Số buổi đã thực hiện không chứng minh chỉ định còn hiệu lực. [Quy tắc gián đoạn 7 ngày](#oc07-wait-7d-20261220) vẫn chờ khách hàng.
- **Căn cứ ghi âm**. Bản 1 khoảng 03:35–04:06 đề cập bàn khám và việc mang sổ khi quay lại. Bản 2 khoảng 00:14–00:59 mô tả khám, thủ thuật và phòng hồ sơ. Hai đoạn không nêu cách xử lý khi quên sổ. Ngoại lệ này do chủ dự án chọn.
- **Ca kiểm chứng đề nghị**. Sau 5/15 buổi, người bệnh quên sổ. Từ chối tài khoản chỉ có quyền Tiếp nhận tự xác minh. Nếu bác sĩ xác nhận đúng phiên bản còn hiệu lực và các điều kiện khác đạt, gửi lại cùng yêu cầu vẫn chỉ có một lượt chờ, tiến độ vẫn là 5/15. Nếu bác sĩ chưa xác minh được, không giữ giường. Ghi nhận cho [mục 1.4](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md), chưa duyệt G2, chưa sửa đặc tả hay mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q17-20261220

**OC-07 · nhóm 1, mục 1.5 · G2 · chủ dự án nghiêng về 17C ngày 20/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là phản hồi trực tiếp về việc Phòng hồ sơ kiểm tra từng buổi, chỉ kiểm cuối đợt hay xử lý các buổi có vấn đề rồi rà soát cả đợt. Codex ghi nhận hướng ưu tiên trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [Thiết kế mục 3](../../openspec/changes/enable-multi-workstation-clinic-workflow/design.md) và [ADR-0003 đang đề xuất](../../openspec/changes/enable-multi-workstation-clinic-workflow/adr/0003-record-completion.md) theo dõi từng lượt đã thực hiện. Nếu yêu cầu Phòng hồ sơ duyệt riêng từng lượt, liệu trình 15 buổi đủ thông tin vẫn cần 15 lần xác nhận. Chỉ kiểm cuối đợt lại có nguy cơ phát hiện thiếu sót quá muộn.
- **Hướng 17C**. Giữ thông tin từng buổi do bác sĩ và kỹ thuật viên xác nhận theo trách nhiệm. Trong liệu trình, Phòng hồ sơ chỉ xử lý các buổi có thông tin thiếu hoặc sai, không phải bấm xác nhận lại từng buổi đầy đủ. Cuối đợt, người có quyền kiểm tra tổng thể và xác nhận hoàn thiện trước khi ghi nhận ra viện. Không coi việc không có cảnh báo là chữ ký của nhân viên. Việc này tách khỏi hỗ trợ nhập nháp tại [07A](#oc07-q07-20261220), trả giường, đếm buổi và đóng liệu trình.
- **Căn cứ và giới hạn**. Ghi âm 1 khoảng 02:41–02:49 và 03:15–03:35 đề cập dữ liệu bệnh án. Ghi âm 2 khoảng 00:00–00:06 và 00:30–00:59 đề cập hồ sơ cuối đợt và người phụ trách xác nhận hoàn thiện trước ra viện. Chưa có căn cứ từ hai bản ghi để bắt buộc xác nhận từng buổi hoặc xác định đủ các trường phải kiểm. Phần mềm có thể kiểm tra dữ liệu đã lưu nhưng không tự phát hiện chênh lệch với giấy tờ chưa nhập.
- **Ca kiểm chứng đề nghị**. Theo [POS-05-S1–S4](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), nếu cả 15 buổi đủ thông tin thì không phát sinh 15 việc duyệt thủ công, cuối đợt vẫn phải rà soát. Nếu riêng buổi 6 có sai sót, truy được đúng buổi cần bổ sung, không ghi ra viện khi chưa giải quyết, không giữ lại giường đã sạch hay đổi số buổi. Đã xác nhận đo nhưng bỏ trống chỉ số huyết áp theo [13B](#oc07-q13-20261220) không phải lỗi thiếu dữ liệu.
- **Còn mở**. [Mục 1.5](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) cần làm rõ căn cứ phát hiện sai sót, thông tin bắt buộc, người ký và quyền ghi ra viện, ca bỏ dở và dữ liệu cũ. Khi trình sửa, đối chiếu việc theo dõi từng buổi và xác nhận cuối đợt với POS-05, thiết kế, ADR-0003 và các ca kiểm liên quan. Chưa duyệt G2 hay sửa đặc tả, mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q18-20261220

**OC-07 · nhóm 1, mục 1.5 · G2 · 18A đã xác nhận ngày 20/12/2026 (Asia/Ho_Chi_Minh).** Chủ dự án chọn kết hợp kiểm tra tự động và thủ công, chỉ cần một thao tác **Yêu cầu bổ sung**. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [17C](#oc07-q17-20261220) ưu tiên xử lý các buổi có vấn đề trong liệu trình và rà soát tổng thể cuối đợt. [POS-05-S1](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) mô tả trả hồ sơ có lý do, chưa chốt cách phát hiện thiếu sót.
- **Sau**. Phần mềm kiểm tra thông tin bắt buộc còn thiếu theo dữ liệu đã lưu. Nhân viên Phòng hồ sơ có thể phát hiện sai lệch khi đối chiếu thực tế kể cả khi các trường đã có dữ liệu. Với cả hai nguồn, nhân viên dùng chung một thao tác **Yêu cầu bổ sung** trên đúng lượt, nêu mục cần xử lý và lý do để chuyển đến vị trí có trách nhiệm. Không cần đánh dấu sai rồi lập thêm một yêu cầu riêng. Phát hiện thiếu dữ liệu không phải là xác nhận sai chuyên môn hoặc hoàn thiện hồ sơ.
- **Quyền và giới hạn**. Theo [thiết kế mục 3](../../openspec/changes/enable-multi-workstation-clinic-workflow/design.md), người nhận chỉ được sửa trong phạm vi quyền đang có. Phòng hồ sơ không tự sửa chỉ định đã duyệt. [09A](#oc07-q09-20261220) chỉ cho phép chỉnh nháp theo sổ. Ví dụ, nếu sai người thực hiện hoặc giờ sau chốt, phải áp dụng [EXE-11](../../openspec/changes/build-station-dashboard-and-execution-workflow/specs/station-dashboard-and-execution/spec.md), không tự trao quyền đính chính cho kỹ thuật viên. Yêu cầu còn mở phải được giải quyết trước khi ghi ra viện, không đổi số buổi hoặc giữ giường đã sạch.
- **Căn cứ ghi âm**. Bản 1 khoảng 02:41–02:49 đề cập dữ liệu cần đưa vào bệnh án. Bản 2 khoảng 00:30–00:59 mô tả người phụ trách xác nhận hoàn thiện hồ sơ trước ra viện. Hai đoạn chưa xác định danh sách trường bắt buộc hoặc thao tác yêu cầu bổ sung. Cách kiểm kết hợp và thao tác chung là lựa chọn của chủ dự án.
- **Ca kiểm chứng đề nghị**. Dữ liệu thiếu một trường bắt buộc thì chỉ rõ mục thiếu trên đúng lượt. Đã xác nhận đo nhưng bỏ trống chỉ số huyết áp theo [13B](#oc07-q13-20261220) không phát sinh cảnh báo thiếu chỉ số. Nếu phát hiện sai lệch trên giấy ở buổi 6 dù dữ liệu đã điền đủ, gửi một yêu cầu kèm lý do, đúng vị trí nhận được và gửi lại cùng lệnh không tạo yêu cầu trùng. Không cho người chỉ có quyền hồ sơ tự đính chính kết quả. Đối chiếu [POS-05-S1–S4, mục 1.5 và 4.10–4.11](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md).
- **Còn mở**. 18A chưa chốt danh sách chi tiết từng trường, cách xác nhận đã khắc phục, quyền ghi nhận ra viện, ca bỏ dở hoặc dữ liệu cũ. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q19-20261220

**OC-07 · nhóm 1, mục 1.5 · G2 · 19A do chủ dự án đề xuất ngày 20/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là phản hồi trực tiếp về người ghi nhận ra viện và điều kiện tiên quyết là liệu trình đã kết thúc đúng thẩm quyền. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [17C](#oc07-q17-20261220) nêu việc rà soát cuối đợt, [18A](#oc07-q18-20261220) xác định cách yêu cầu bổ sung. [Thiết kế OC-07](../../openspec/changes/enable-multi-workstation-clinic-workflow/design.md) còn để mở quyền ghi nhận ra viện của Phòng hồ sơ.
- **Phương án 19A**. Sau khi người có thẩm quyền đã kết thúc liệu trình theo [BR-088](../requirements/business-rules.md) và [INT-16](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md), nhân viên Phòng hồ sơ được cấp quyền rà soát đúng đợt. Nếu hồ sơ đầy đủ và không còn yêu cầu bổ sung chưa giải quyết, nhân viên dùng một thao tác **Hoàn thiện hồ sơ và ghi nhận ra viện**. Ghi đúng người thao tác, thời điểm và đợt, để quầy thấy kết quả. Không cần quầy xác nhận ra viện thêm lần nữa.
- **Ranh giới**. Quyền hồ sơ không cấp quyền quyết định kết thúc điều trị hay thực hiện `course:close`. [CloseCourse hiện hành](../../src/backend/application/use-cases/treatments/courses.ts) kiểm quyền, đợt đang mở và công việc còn tồn tại. Đạt tổng buổi hoặc bấm hoàn thiện hồ sơ không thay thế việc kết thúc theo thẩm quyền. Giữ riêng dấu vết kết thúc liệu trình và ghi nhận ra viện. Không tự cộng buổi, sửa chỉ định hoặc phát sinh dịch vụ.
- **Căn cứ ghi âm**. Bản 1 khoảng 03:15–03:35 đề cập thông tin bệnh án, chưa xác định người ghi nhận ra viện. Bản 2 khoảng 00:00–00:06 và 00:30–01:13 nêu hồ sơ sau liệu trình, có người phụ trách hoàn thiện trước khi ra viện. Gộp hai thao tác hành chính là đề xuất của chủ dự án. Không suy ra quyền quyết định chuyên môn hoặc ký giấy ra viện từ lời ghi âm.
- **Ca kiểm chứng đề nghị**. Theo [POS-05-S1–S4](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), từ chối ghi nhận ra viện nếu liệu trình còn mở dù đã đủ 15/15 buổi, hoặc đợt đã kết thúc nhưng vẫn còn yêu cầu bổ sung. Khi đủ điều kiện và đúng quyền, ghi cả hai kết quả hành chính cùng giao dịch, gửi lại không tạo thêm lần ra viện. Nếu máy khác vừa trả hồ sơ trước khi xác nhận, kiểm lại và không ghi dở dang. Từ chối tài khoản chỉ có quyền hồ sơ cố đóng liệu trình.
- **Còn mở**. [Mục 1.5, 4.11 và 5.8](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) cần đối chiếu trường hợp bỏ dở, dữ liệu cũ, các trường bắt buộc và việc xử lý yêu cầu đã bổ sung. Giữ riêng [mốc gián đoạn 7 ngày](#oc07-wait-7d-20261220). Chưa duyệt G2, chưa sửa đặc tả hay mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q20-20261220

**OC-07 · nhóm 1, mục 1.5 · G2 · 20A đã xác nhận ngày 20/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn trực tiếp của chủ dự án cho câu hỏi “Bệnh nhân chủ động ngừng điều trị giữa liệu trình thì xử lý hồ sơ thế nào?”. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [19A](#oc07-q19-20261220) cho phép Phòng hồ sơ hoàn thiện và ghi nhận ra viện khi đủ điều kiện. [BR-088](../requirements/business-rules.md) và [INT-16](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md) giữ số buổi thực tế khi kết thúc đợt nhưng chưa làm rõ tình huống người bệnh xin ngừng sớm.
- **Sau**. Khi người bệnh chủ động xin ngừng và việc kết thúc đã được xác nhận đúng thẩm quyền sau khi giải quyết hết công việc đang mở, giữ cả số buổi thực hiện và tổng đã duyệt, ghi lý do kết thúc sớm và phân biệt với hoàn thành đủ liệu trình. Phòng hồ sơ rà soát các buổi thực tế. Không tạo hồ sơ cho các buổi chưa làm. Không tự đóng đợt vì vắng mặt hoặc suy ra lý do chỉ từ số buổi. [Gián đoạn 7 ngày](#oc07-wait-7d-20261220) vẫn chờ khách hàng.
- **Giới hạn của 19A**. Việc đã kết thúc sớm và lý do dừng không tự chứng minh đủ căn cứ ra viện. Nếu thiếu căn cứ thì vẫn giữ kết quả kết thúc sớm, chưa ghi nhận ra viện. Chỉ nhân viên Phòng hồ sơ có quyền mới được ghi nhận ra viện khi đủ căn cứ, hồ sơ đầy đủ và các [yêu cầu bổ sung](#oc07-q18-20261220) đã được giải quyết. Quyền này không cho phép quyết định kết thúc điều trị.
- **Căn cứ và khoảng thiếu**. Bản ghi 1 khoảng 02:41–02:49 nói về dữ liệu bệnh án. Bản ghi 2 khoảng 00:00–00:06 và 00:30–00:59 nói về hoàn thiện hồ sơ trước ra viện. Hai đoạn chưa quy định căn cứ ra viện khi dừng sớm. Đọc tĩnh [CloseCourse](../../src/backend/application/use-cases/treatments/courses.ts) và [lệnh lưu kết thúc](../../src/backend/infrastructure/repositories/clinical/desk.ts) cho thấy giữ số buổi và ghi trạng thái `COMPLETED`, người, thời điểm, phiên bản. Lệnh này chưa lưu lý do kết thúc sớm. Cần đối chiếu khi trình sửa [POS-05-S1/S2](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) và INT-16.
- **Ca kiểm chứng đề nghị**. Người bệnh xin ngừng sau 6/15 buổi, đợt đã kết thúc hợp lệ. Hiện 6/15 kèm lý do, chỉ kiểm sáu buổi, không đổi thành 6/6 hoặc 15/15. Khi sáu buổi đã đủ hồ sơ nhưng thiếu căn cứ ra viện, không ghi người hoặc thời điểm ra viện. Khi có đủ căn cứ và các điều kiện khác đạt, ghi nhận đúng đợt một lần theo 19A, giữ nguyên 6/15 và lý do. [Mục 1.5](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) còn mở về nguồn căn cứ và các nội dung chưa chốt. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q21-20261220

**OC-07 · nhóm 1, mục 1.5 · G2 · 21C đã xác nhận ngày 20/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn trực tiếp của chủ dự án cho câu hỏi “Khi kết thúc sớm, Phòng hồ sơ dựa vào đâu để xác định đủ căn cứ ra viện?”. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [20A](#oc07-q20-20261220) giữ số buổi thực tế và lý do kết thúc sớm, chỉ ghi nhận ra viện khi đủ căn cứ. Chưa chốt nguồn xác nhận của bác sĩ.
- **Sau**. Ưu tiên bác sĩ trực tiếp xác nhận trên phần mềm. Khi cần, nhân viên Phòng hồ sơ có quyền được đối chiếu và ghi nhận theo giấy tờ đã được bác sĩ xác nhận cho đúng người bệnh và đúng đợt. Không bắt buộc có cả hai nguồn cho cùng một xác nhận. Giữ riêng nguồn, bác sĩ xác nhận chuyên môn và tài khoản thực tế ghi nhận. Không ghi thành bác sĩ đã trực tiếp thao tác trên phần mềm nếu căn cứ là giấy.
- **Giới hạn**. Theo [19A](#oc07-q19-20261220) và [POS-05-S1–S3](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), Phòng hồ sơ không tự quyết định chuyên môn hoặc kết thúc điều trị. Dù dùng nguồn nào vẫn cần đợt đã kết thúc đúng thẩm quyền, hồ sơ đầy đủ và các [yêu cầu bổ sung](#oc07-q18-20261220) đã được giải quyết. Không tự ghi ra viện khi nhận căn cứ. 21C không quyết định việc lưu ảnh giấy tờ hoặc áp dụng cho toàn bộ chỉ định điều trị.
- **Căn cứ ghi âm**. Bản 1 khoảng 03:48–04:03 đề cập sổ khám khi quay lại. Bản 2 khoảng 00:30–00:59 đề cập người phụ trách hồ sơ xác nhận hoàn thiện trước ra viện. Các đoạn này không quy định loại giấy tờ được chấp nhận khi kết thúc sớm. Hai nguồn và thứ tự ưu tiên do chủ dự án chọn.
- **Ca kiểm chứng đề nghị**. Với cùng tình huống 6/15 buổi đã kết thúc hợp lệ, kiểm riêng xác nhận trực tiếp và căn cứ giấy đã được bác sĩ xác nhận. Mỗi trường hợp đủ điều kiện cho phép ghi nhận ra viện một lần, truy đúng nguồn và người, không đổi số buổi hoặc lý do. Giấy thiếu xác nhận hoặc sai đợt không đủ làm căn cứ. Nếu phần mềm và giấy mâu thuẫn, đề xuất giữ cả hai để bác sĩ làm rõ trước khi ghi nhận ra viện, không tự ghi đè theo thứ tự ưu tiên.
- **Phạm vi**. Khi trình sửa [thiết kế OC-07](../../openspec/changes/enable-multi-workstation-clinic-workflow/design.md) cần đối chiếu cách lưu căn cứ với [ADR-0003](../../openspec/changes/enable-multi-workstation-clinic-workflow/adr/0003-record-completion.md). [Mục 1.5](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) còn mở về dữ liệu cũ và chi tiết kiểm tra hồ sơ. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q22-20261220

**OC-07 · nhóm 1, mục 1.5 · G2 · 22A đã xác nhận ngày 20/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn trực tiếp của chủ dự án cho câu hỏi “Xử lý hồ sơ bệnh nhân cũ khi bắt đầu sử dụng phần mềm như thế nào?”. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [55A–59A](#arch-review-q55-q59-20261216) và [INT-10](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md) cho phép nhập lịch sử đã đối chiếu của cả liệu trình đã kết thúc và liệu trình đang điều trị. [Thiết kế OC-07](../../openspec/changes/enable-multi-workstation-clinic-workflow/design.md) chưa chốt phạm vi công việc Phòng hồ sơ khi chuyển dữ liệu.
- **Sau**. Xét từng liệu trình. Đợt cũ đã kết thúc chỉ lưu lịch sử, không tự tạo việc cho Phòng hồ sơ, không tự đánh dấu đã hoàn thiện hồ sơ hoặc đã ra viện nếu thiếu căn cứ. Giữ dữ liệu gốc để tra cứu và kiểm các giới hạn hiện hành. Đợt đang điều trị dở tiếp tục đúng liệu trình và tiến độ đã đối chiếu, áp dụng quy trình mới cho các lượt tiếp theo. Nhập lịch sử không thay cho việc kiểm tra căn cứ điều trị theo [10A](#oc07-q10-20261220) và [16A](#oc07-q16-20261220).
- **Giới hạn**. Quyết định chỉ phân biệt công việc khi chuyển dữ liệu. Đợt kết thúc trong quy trình mới vẫn theo [17C](#oc07-q17-20261220), [18A](#oc07-q18-20261220), [19A](#oc07-q19-20261220) và [20A](#oc07-q20-20261220). Nhập thêm không được xóa yêu cầu bổ sung đang có hoặc ghi đè dữ liệu tại quầy. Thiếu bằng chứng cần thiết cho lần điều trị tiếp theo thì đối chiếu đúng phần thiếu theo INT-10-S5. Không suy ra số 0 hoặc tự đóng một đợt khi có xung đột.
- **Căn cứ ghi âm**. Bản 1 khoảng 03:07–03:35 nói về lấy thông tin và lưu dữ liệu bệnh án. Bản 2 khoảng 00:30–00:59 nói về người phụ trách hoàn thiện hồ sơ trước ra viện. Hai đoạn không quy định cách xử lý hồ sơ cũ khi chuyển hệ thống. Phân loại theo tình trạng liệu trình là quyết định của chủ dự án.
- **Ca kiểm chứng đề nghị**. Một người có một đợt cũ đã kết thúc, thiếu thông tin ra viện, và một đợt đang điều trị 3/10. Sau khi nhập nhóm hợp lệ, đợt cũ không tạo việc hay mốc ra viện. Đợt đang điều trị giữ 3/10, buổi kế tiếp dự kiến là buổi 4 sau khi đủ điều kiện. Nhập lại cùng dữ liệu không tăng số buổi, không sinh đợt mới, việc trùng hoặc giữ giường. Đối chiếu INT-10-S2/S5/S8/S13, [POS-05-S1/S2](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) và [mục 1.5](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q23-20261220

**OC-07 · nhóm 1, mục 1.5 · G2 · 23A đã xác nhận ngày 20/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn trực tiếp của chủ dự án cho câu hỏi “Sau khi nhân viên bổ sung thông tin còn thiếu, ai xác nhận vấn đề đã được giải quyết?”. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [18A](#oc07-q18-20261220) chốt một thao tác **Yêu cầu bổ sung** cho cả vấn đề do phần mềm phát hiện và sai lệch khi đối chiếu thủ công. Chưa rõ gửi lại dữ liệu đã sửa có tự kết thúc yêu cầu hay cần Phòng hồ sơ kiểm tra.
- **Sau**. Cảnh báo tự động biến mất khi phần mềm kiểm tra lại và dữ liệu đã hợp lệ. Mọi yêu cầu do nhân viên Phòng hồ sơ chủ động gửi đều cần Phòng hồ sơ kiểm tra lại, kể cả yêu cầu xuất phát từ cảnh báo tự động. Người có quyền sửa dữ liệu nguồn bổ sung rồi gửi lại. Khi đó yêu cầu vẫn chờ kiểm tra. Phòng hồ sơ xác nhận đã giải quyết nếu nội dung khớp, nếu còn sai thì yêu cầu bổ sung tiếp kèm lý do. Chỉ kiểm tra lại phần có vấn đề, giữ cách rà soát tổng thể cuối đợt theo [17C](#oc07-q17-20261220).
- **Giới hạn**. Hết cảnh báo không tự đóng yêu cầu đã gửi. Khi còn yêu cầu chờ kiểm tra, chưa được ghi nhận ra viện theo [19A](#oc07-q19-20261220). Giải quyết một yêu cầu không tự ghi ra viện, không giữ lại giường đã sạch hoặc thay đổi số buổi. Quyền kiểm tra không cấp quyền sửa kết quả chuyên môn. Chưa xác định có bắt buộc đúng tài khoản đã gửi yêu cầu kiểm tra lại khi đổi ca hay không.
- **Căn cứ ghi âm**. Bản 1 khoảng 02:41–02:49 đề cập dữ liệu bệnh án. Bản 2 khoảng 00:30–00:59 nêu người phụ trách Phòng hồ sơ xác nhận hoàn thiện trước ra viện. Hai đoạn chưa quy định việc kiểm tra lại sau bổ sung. Cách phân biệt cảnh báo với yêu cầu đã gửi do chủ dự án chọn.
- **Ca kiểm chứng đề nghị**. Cùng một trường bắt buộc bị thiếu. Nếu chỉ có cảnh báo, dữ liệu hợp lệ thì hết cảnh báo, không phát sinh việc duyệt. Nếu Phòng hồ sơ đã gửi yêu cầu cho trường đó, khi dữ liệu hợp lệ và gửi lại thì hết cảnh báo nhưng vẫn còn yêu cầu chờ kiểm tra. Nếu nội dung vẫn khác giấy tờ, không cho ghi ra viện. Khi Phòng hồ sơ xác nhận đúng, chỉ yêu cầu tương ứng được giải quyết. Đối chiếu [POS-01, POS-05-S1–S4](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [thiết kế mục 3](../../openspec/changes/enable-multi-workstation-clinic-workflow/design.md) và [mục 1.5, 4.10–4.11](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q24-20261220

**OC-07 · nhóm 1, mục 1.3 và 1.5 · G2 · 24A đã xác nhận ngày 20/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn trực tiếp của chủ dự án cho câu hỏi “Nhân viên Phòng hồ sơ có được xử lý công việc của nhau không?”. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [23A](#oc07-q23-20261220) yêu cầu Phòng hồ sơ kiểm tra lại các yêu cầu bổ sung đã gửi. [Thiết kế OC-07](../../openspec/changes/enable-multi-workstation-clinic-workflow/design.md) có danh sách hồ sơ chung tại cơ sở. Chưa rõ có phải chờ đúng người đã gửi yêu cầu hoặc bàn giao khi đổi ca.
- **Sau**. Nhân viên được cấp quyền tại vị trí Phòng hồ sơ dùng chung danh sách công việc trong phạm vi được phép. A gửi yêu cầu bổ sung, người có quyền sửa dữ liệu nguồn bổ sung rồi gửi lại. B có quyền kiểm tra được tiếp tục trên chính yêu cầu đó bằng tài khoản cá nhân, không cần A bàn giao riêng. Giữ riêng người gửi yêu cầu, người bổ sung, người thực tế kiểm tra lại và thời điểm từng thao tác. Nếu còn sai, giữ lịch sử các lần trả và kiểm tra tiếp theo.
- **Giới hạn**. Áp dụng cho công việc hoàn thiện hồ sơ theo [18A](#oc07-q18-20261220) và [23A](#oc07-q23-20261220). Theo [nguyên tắc vị trí làm việc](#oc07-exam-desk-20261220) và [POS-01, POS-05](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), không dùng chung tài khoản, không mở rộng quyền sửa dữ liệu nguồn, duyệt chuyên môn hoặc xem lượt ngoài phạm vi. Giữ điều kiện ghi nhận ra viện theo [19A](#oc07-q19-20261220).
- **Căn cứ ghi âm**. Bản 1 khoảng 03:35–04:06 đề cập trao đổi thông tin giữa các vị trí. Bản 2 khoảng 00:47–01:13 nêu người phụ trách tại Phòng hồ sơ. Hai đoạn chưa quy định ai kiểm tra lại khi người gửi nghỉ. Danh sách dùng chung và việc không cần bàn giao riêng là quyết định của chủ dự án.
- **Ca kiểm chứng đề nghị**. A gửi yêu cầu rồi hết ca. B có quyền thấy yêu cầu đã bổ sung, kiểm tra và xác nhận. Lịch sử vẫn ghi A yêu cầu, B kiểm tra. Tài khoản thiếu quyền không được xem hoặc xác nhận. Nếu hai máy cùng kiểm tra một phiên bản, chỉ ghi kết quả hợp lệ đầu tiên, máy còn lại phải đối chiếu lại và không ghi đè người đã kiểm tra. Gửi lại cùng lệnh sau mất phản hồi không tạo lần xác nhận thứ hai. Đối chiếu [LAN-03-S2, LAN-04](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md) và [mục 1.5, 4.10–4.11, 6.7](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q25-20261220

**OC-07 · nhóm 1, mục 1.5 · G2 · 25A đã xác nhận ngày 20/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn trực tiếp của chủ dự án cho câu hỏi “ClinicFlow cần kiểm tra những thông tin nào trước khi hoàn thiện hồ sơ?”. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [18A](#oc07-q18-20261220) kết hợp kiểm tra tự động và đối chiếu thủ công, chưa chốt phạm vi dữ liệu phải rà soát và có cần đánh dấu từng loại giấy tờ hay không.
- **Sau**. ClinicFlow kiểm tra dữ liệu sẵn có theo đúng người, đợt và các buổi thực tế. Nhân viên Phòng hồ sơ đối chiếu giấy tờ thủ công trước khi xác nhận. Không yêu cầu nhập lại dữ liệu đã có hoặc đánh dấu riêng từng loại giấy tờ. Không suy ra đã đối chiếu giấy chỉ vì dữ liệu trên phần mềm đầy đủ.

| Nhóm | Nội dung kiểm tra theo 25A |
|---|---|
| Người bệnh | Mã bệnh nhân và họ tên |
| Khám bệnh | Chẩn đoán, mã bệnh và bác sĩ xác nhận |
| Chỉ định | Danh sách thủ thuật áp dụng cho từng buổi theo [15C](#oc07-q15-20261220) và tổng số buổi đã duyệt |
| Điều trị | Thủ thuật thực tế, người thực hiện và thời gian thực hiện |
| Liệu trình | Tiến độ thực, kết quả kết thúc đợt và lý do nếu kết thúc sớm theo [20A](#oc07-q20-20261220) |
| Hồ sơ | Các yêu cầu bổ sung đã được kiểm tra và giải quyết theo [23A](#oc07-q23-20261220) và [24A](#oc07-q24-20261220) |
| Ra viện | Căn cứ phù hợp trước khi ghi nhận ra viện theo [19A](#oc07-q19-20261220) và [21C](#oc07-q21-20261220) |

- **Giới hạn**. [13B](#oc07-q13-20261220) vẫn cho phép bỏ trống chỉ số huyết áp khi đã xác nhận đo. [17C](#oc07-q17-20261220) không yêu cầu duyệt lại từng buổi hợp lệ. Không tạo việc hồi tố cho đợt cũ đã kết thúc theo [22A](#oc07-q22-20261220). Giữ việc kết thúc liệu trình đúng thẩm quyền tách khỏi ghi nhận ra viện. Không mở rộng sang quản lý toàn bộ bệnh án hoặc tích hợp cổng ngoài.
- **Căn cứ ghi âm**. Bản 1 khoảng 02:41–02:49 và 03:07–03:35 đề cập dữ liệu bệnh án và cách lấy thông tin người bệnh. Bản 2 khoảng 00:30–00:59 nêu người phụ trách xác nhận hoàn thiện hồ sơ trước ra viện. Hai bản chưa liệt kê đủ các trường hoặc loại giấy tờ bắt buộc. Bảng trên là quyết định về phạm vi phần mềm của chủ dự án.
- **Ca kiểm chứng đề nghị**. Đợt kết thúc sớm 6/15 chỉ kiểm sáu buổi thực tế. Nếu thông tin trên máy đầy đủ nhưng giấy tờ buổi 4 không khớp, Phòng hồ sơ gửi một yêu cầu bổ sung cho buổi 4. Không ghi ra viện khi yêu cầu còn chờ kiểm tra. Khi đã đối chiếu và giải quyết, đợt kết thúc đúng thẩm quyền, có lý do và đủ căn cứ, người có quyền xác nhận theo 19A một lần, giữ 6/15 và không nhập lại dữ liệu. Đối chiếu [INT-01 và INT-16](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md), [POS-03-S1, POS-04-S1 và POS-05-S1/S2](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) cùng [mục 1.5](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q26-20261220

**OC-07 · nhóm 1, mục 1.2 và 1.3 · G2 · 26A đã xác nhận ngày 20/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn trực tiếp của chủ dự án cho câu hỏi “Kỹ thuật viên sẽ sử dụng máy tính nào để xác nhận công việc?”. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [Phạm vi OC-07](#cr-oc07-20261220) đã yêu cầu kỹ thuật viên dùng tài khoản cá nhân để tự xác nhận phần việc. Chưa xác định cách bố trí máy phục vụ thao tác này.
- **Sau**. Kỹ thuật viên dùng chung một hoặc nhiều máy Windows được cấp quyền tại khu vực điều trị. Không yêu cầu máy riêng cho từng người hay từng giường. Mỗi người đăng nhập bằng tài khoản ClinicFlow của mình, chỉ xem và xác nhận phần việc được giao. Số lượng 20 giường và 8 kỹ thuật viên trong câu hỏi là ví dụ, chưa chốt số máy hoặc tải thực tế.
- **Giới hạn**. Theo [POS-01-S2 và POS-04-S1/S2](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), dùng chung máy không cấp quyền xem hay làm thay phần việc của người khác. Khác với [24A](#oc07-q24-20261220), không suy ra dùng chung danh sách việc của cả nhóm. Khi đổi người, kết thúc phiên cũ trên máy đó và loại bỏ dữ liệu cũ trước khi người tiếp theo sử dụng. Đổi người đăng nhập không chuyển phân công, đổi trạng thái đi làm hay tự kết thúc một bước đang thực hiện. [SEC-01](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md) và [LAN-03](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md) vẫn áp dụng. Chưa chốt cách rời máy sau mỗi lần thao tác.
- **Căn cứ ghi âm**. Bản 1 khoảng 00:00–00:28 trao đổi kết nối các máy qua LAN. Bản 2 khoảng 01:53–02:10 nói về nhân viên tự bấm hoàn thành và khoảng 03:49–03:56 đề cập bố trí máy. Hai đoạn không xác định số máy riêng cho khu điều trị hoặc cách đổi tài khoản. Việc dùng chung máy tại đây là lựa chọn của chủ dự án.
- **Ca kiểm chứng đề nghị**. T1 ghi bắt đầu bước được giao rồi đăng xuất. T2 đăng nhập đúng máy đó, không thấy dữ liệu của T1 khi quay lại màn hình cũ, không thể xác nhận bước của T1 khi chưa được giao. Bước đang làm và nguồn lực thực tế của T1 vẫn được giữ. Nếu T2 đã được giao bước kết thúc của cùng một thủ thuật, ghi đúng hai người và chỉ đếm một lần. Đối chiếu [LAN-03-S1/S2 và LAN-04](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md) cùng [mục 1.2–1.3, 4.2 và 6.3](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q27-20261221

**OC-07 · nhóm 1, mục 1.3 · G2 · 27A đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn của chủ dự án về cách kỹ thuật viên đổi người sử dụng máy tại khu điều trị. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [26A](#oc07-q26-20261220) chốt dùng chung máy và đăng nhập cá nhân, chưa chọn cách xác thực và rời máy.
- **Sau**. Kỹ thuật viên đăng nhập ClinicFlow bằng tài khoản cá nhân và mật khẩu. Có thể xác nhận liên tiếp các phần việc được giao trong phiên còn hiệu lực. Khi rời máy, chọn **Xác nhận và đăng xuất** để xác nhận phần việc đang chọn và kết thúc phiên tại máy đó. Giữ đăng xuất riêng khi không có việc cần xác nhận. Không chọn PIN hoặc thẻ trong 27A. Đăng xuất không tự hoàn tất các bước khác hoặc chuyển phân công.
- **Căn cứ**. Bản ghi 1 khoảng 00:00–00:28 đề cập các máy kết nối trong LAN. Bản 2 khoảng 01:53–02:10 đề cập nhân viên tự bấm hoàn thành, 02:10–02:35 trao đổi về giảm thao tác. Cả hai chưa chốt cách đăng nhập. [Đường dẫn xác thực hiện có](../../src/backend/presentation/routers/identity.ts) nhận tài khoản và mật khẩu, có lệnh đăng xuất riêng. Chưa có bằng chứng thực thi thao tác kết hợp cho kỹ thuật viên.
- **Ca kiểm chứng đề nghị**. Sau khi T1 xác nhận đúng một phần việc và rời máy, T2 đăng nhập không thấy dữ liệu hay lệnh của T1. Phiên độc lập trên máy khác không bị đóng theo. Nếu mất phản hồi lúc ghi, che dữ liệu cũ, không báo thành công khi chưa rõ kết quả, không tự gửi lại bằng tài khoản T2. Khi kết nối lại, đối chiếu kết quả đúng người và đúng lệnh, không ghi trùng. Không coi thu nhỏ cửa sổ là đăng xuất. Đối chiếu [SEC-01-S3](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md), [LAN-03-S1, LAN-04-S2/S3](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md), [POS-04 và POS-06-S2](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) và [mục 1.3, 4.2, 6.3, 6.10](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md).

## OC07-WAIT-7D-20261221

**OC-07 · nhóm 1, mục 1.4 · G2 · đã làm rõ đối tượng khóa, còn mở cách tính ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Chủ dự án quay lại [câu hỏi tạm gác ngày 20/12](#oc07-wait-7d-20261220) và nêu “Không khoá theo thủ thuật mà khóa theo mặt bệnh, bệnh thay đổi thì thủ thuật thay đổi”. Codex ghi nhận trên main `834a93d`. Đây là lời chủ dự án cung cấp bổ sung cho đoạn bị thiếu, chưa có xác nhận độc lập qua ghi âm.

- **Trước**. [DEC-PRODUCT-040](../requirements/mvp-scope-baseline-v1.md) và [INT-05-S1–S3](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md) đếm từng thủ thuật theo bệnh nhân. Mặc định sau 21 lần hoàn tất, phải hoàn tất thủ thuật khác và chờ đủ 7 × 24 giờ để dùng lại thủ thuật ban đầu. Đọc tĩnh [evaluateOrder](../../src/backend/domain/clinical/history.ts) cho thấy mã dùng `procedureId` khi đếm và tìm lần thay thế.
- **Yêu cầu mới**. Với quy tắc đang hỏi, đối tượng khóa là **mặt bệnh của từng bệnh nhân**. Khi mặt bệnh thay đổi, chỉ định thủ thuật thay đổi theo mặt bệnh mới. Chỉ thay thủ thuật không chứng minh người bệnh đã đổi mặt bệnh. Giữ căn cứ chuyên môn và lịch sử từng lượt theo [06C](#oc07-q06-20261220), [15C](#oc07-q15-20261220) và [POS-02-S2/S3, POS-03](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md). Không suy ra quyền tự đổi mã bệnh, tự chọn thủ thuật thay bác sĩ hoặc ghi đè chỉ định cũ.
- **Điểm chưa chốt**. Cần xác định sự kiện bắt đầu khóa, mốc tính và điều kiện kết thúc thời gian chờ, cách nhận diện cùng một mặt bệnh, cùng phạm vi thay thế quy tắc cũ. Chưa chuyển số 21 sang số buổi cùng mặt bệnh. [INT-06 và BR-036](../requirements/business-rules.md) hiện dùng mốc mặc định 42 lượt liên tiếp cùng mã chính để rà soát chuyên môn. Chưa có căn cứ dùng 42 làm ngưỡng khóa hoặc tự khóa vì bệnh nhân vắng 7 ngày.
- **Căn cứ và tình huống cần đối chiếu**. Bản ghi 1 khoảng 02:41–02:49 nói về dữ liệu bệnh án và 03:48–04:03 nói về sổ. Bản 2 khoảng 00:06–00:13 nhắc đoạn gián đoạn ghi âm, 00:14–00:42 mô tả khám, thủ thuật và hồ sơ. Các đoạn này không xác định sự kiện bắt đầu tính 7 ngày. Đối chiếu riêng ca cùng mặt bệnh A chỉ đổi thủ thuật, ca bác sĩ xác nhận mặt bệnh B rồi thay đổi chỉ định và ca quay lại A sát mốc chờ. Giữ lịch sử và không dùng đổi thủ thuật đơn thuần để mở khóa A.
- **Phạm vi**. Ghi nhận mâu thuẫn để trình sửa [mục 1.4, 1.8–1.9](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) sau khi đủ thông tin. Hai bản ghi trên chỉ thuộc khảo sát, chưa thay thế đặc tả hiện hành, chưa sửa mã, chưa duyệt G2. Kiểm thử ứng dụng **Not Run**.

## OC07-Q28-20261221

**OC-07 · nhóm 1, mục 1.4 · G2 · đã chốt mốc bắt đầu và yêu cầu cấu hình ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là phản hồi trực tiếp của chủ dự án cho câu 28 về thời điểm chốt sổ theo mặt bệnh. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [Phản hồi về mặt bệnh](#oc07-wait-7d-20261221) đã xác định đối tượng của quy tắc nhưng chưa xác định mốc tính. Cả ba lựa chọn của câu 28 đều thiếu mốc bắt đầu khám. Giả định phải đủ 21 buổi cùng mặt bệnh mới bắt đầu tính thời hạn không phù hợp với câu trả lời này.
- **Sau**. Tính thời hạn chốt sổ và thay đổi mặt bệnh của từng bệnh nhân kể từ khi **bắt đầu khám** cho mặt bệnh đó. Số ngày D là tham số cấu hình trong phần mềm, giá trị ban đầu 7 ngày. Dùng giá trị cấu hình được duyệt khi tính và hiển thị hạn. Không viết cố định số 7 trong quy tắc. Không lấy lúc tiếp nhận, phân bàn, đủ số buổi, kết thúc liệu trình, đổi thủ thuật hoặc hoàn tất thủ thuật thay thế làm mốc bắt đầu tính D.
- **Đối chiếu**. [POS-02-S1 và POS-03](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) phân biệt phân bàn và bắt đầu khám. [Lệnh bắt đầu khám](../../src/backend/infrastructure/repositories/clinical/desk.ts) lưu `initial_examinations.actual_started_at` cho khám tại chỗ. [evaluateOrder](../../src/backend/domain/clinical/history.ts) hiện tính `returnDays` từ lần hoàn tất thủ thuật thay thế theo [INT-05](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md). Đổi giá trị tham số cũ không thay được mốc tính. Cần trình sửa quy tắc và cấu hình liên quan theo [mục 1.4, 1.8–1.9](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md).
- **Giới hạn**. Chưa chốt tính theo ngày lịch hay đủ D × 24 giờ, thao tác khi đến hạn và cách xác định mốc gốc nếu không có dữ liệu bắt đầu khám. Không tự suy ra chốt sổ là đóng liệu trình hoặc ra viện. Khi mặt bệnh thay đổi, thủ thuật thay đổi theo chỉ định được bác sĩ xác nhận. Không tự đổi chẩn đoán hoặc thủ thuật theo đồng hồ. Chưa kết luận bỏ hoặc chuyển các ngưỡng 21 và 42 sang quy tắc mới. Giữ lịch sử và thẩm quyền chuyên môn theo [06C](#oc07-q06-20261220), [15C](#oc07-q15-20261220) và [INT-06](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md).
- **Căn cứ ghi âm**. Bản 1 khoảng 03:35–04:06 đề cập khám lần đầu, bàn khám và sổ. Bản 2 khoảng 00:06–00:13 nhắc đoạn gián đoạn ghi âm, 00:14–00:42 phân biệt tiếp nhận, khám và thủ thuật. Hai đoạn không xác định cách đếm ngày. Mốc bắt đầu khám và khả năng cấu hình là thông tin do chủ dự án bổ sung.
- **Ca kiểm chứng đề nghị**. Cùng một giờ bắt đầu khám, kiểm riêng với D = 7 và D = 5 cho hai đợt mới, giữ số buổi và thời điểm thực hiện thủ thuật như nhau. Hạn phải thay đổi theo cấu hình, không chờ đủ 21 buổi. Với lần khám bắt đầu lúc 15:00 ngày 01/12, đối chiếu lượt quay lại lúc 08:00 ngày 08/12 để phân biệt hai cách tính trước khi chốt kết quả mong đợi. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q29-20261221

**OC-07 · nhóm 1, mục 1.4 · G2 · 29A đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Chủ dự án chọn tính theo ngày lịch, bao gồm ngày khám đầu tiên và cả những ngày bệnh nhân không đến điều trị. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [Câu 28](#oc07-q28-20261221) xác định mốc bắt đầu khám cho mặt bệnh và số ngày D có thể cấu hình, ban đầu là 7. Còn mở việc tính theo ngày lịch hay chờ đủ D × 24 giờ.
- **Sau**. Ngày bắt đầu khám thực tế cho mặt bệnh là ngày 1 theo [lịch phòng khám](../../src/backend/domain/resources/calendar.ts) tại Asia/Ho_Chi_Minh. Tính liên tục mọi ngày lịch, kể cả khi bệnh nhân vắng mặt. Nếu ngày khám là N, ngày cuối của kỳ là N + (D − 1) ngày. Đến hạn chốt sổ từ đầu ngày N + D, không chờ đến giờ khám ban đầu. Không cộng thêm ngày vì vắng mặt, không tính một ngày vắng thành một buổi điều trị. Giữ D theo cấu hình.
- **Ví dụ nghiệp vụ**. Bắt đầu khám lúc 15:00 ngày 01/12/2026, D = 7. Ngày 07/12 vẫn là ngày thứ 7. Đầu ngày 08/12 đã đến hạn, kể cả khi bệnh nhân chỉ thực hiện 3/10 buổi và trở lại lúc 08:00. Tiến độ lúc đó vẫn là 3/10.
- **Giới hạn**. 29A chỉ chốt cách tính ngày. Cần phân biệt chốt sổ theo mặt bệnh với kết thúc liệu trình và ghi nhận ra viện theo [19A](#oc07-q19-20261220). Chưa quyết định cách xử lý lượt quay lại khi đến hạn. Không tự đổi mã bệnh, thủ thuật hoặc đóng liệu trình chỉ vì qua ngày. Khi trình sửa [mục 1.4, 1.8–1.9](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md), đối chiếu [POS-02-S2/S3 và POS-03](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) cùng [INT-02, INT-05, INT-06 và INT-16](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md). Phép tính [returnDays hiện hành](../../src/backend/domain/clinical/history.ts) dùng thời điểm hoàn thành thủ thuật thay thế, chưa thể hiện quy tắc này.
- **Căn cứ ghi âm**. Bản 1 khoảng 03:35–04:06 đề cập khám lần đầu và sổ mang theo khi quay lại. Bản 2 khoảng 00:06–00:13 nhắc đoạn bị thiếu, 00:14–00:42 mô tả các bước tiếp nhận, khám và thủ thuật. Không có căn cứ trong các đoạn này về cách đếm ngày vắng. 29A là quyết định của chủ dự án.
- **Kiểm tra ví dụ**. Trên Windows PowerShell, dùng `[DateTime]::ParseExact` và `AddDays` tính riêng ngày đến hạn, đối chiếu bốn kết quả dự kiến. Ngày 01/12/2026 với D = 7 đến hạn 08/12/2026. Ngày 29/12/2026 với D = 7 và D = 5 lần lượt đến hạn 05/01/2027 và 03/01/2027. Ngày 27/02/2028 với D = 3 đến hạn 01/03/2028. Khớp 4/4 phép tính ngày độc lập. Chưa sửa đặc tả hay mã, chưa duyệt G2. Kiểm thử ứng dụng **Not Run**.

## OC07-Q30-20261221

**OC-07 · nhóm 1, mục 1.4 · G2 · chủ dự án làm rõ ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Câu 30 hỏi cách xử lý liệu trình khi đến hạn chốt sổ. Chủ dự án xác nhận chỉ thay đổi phương pháp điều trị khi đến hạn, theo dõi riêng số buổi bệnh nhân thực hiện và nhắc lại khóa theo mặt bệnh. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [Câu 28](#oc07-q28-20261221) và [29A](#oc07-q29-20261221) đã chốt thời hạn D ngày lịch từ ngày bắt đầu khám, mặc định 7, có thể cấu hình. Còn mở việc chốt sổ có kết thúc liệu trình, mở đợt mới hoặc chuyển hồ sơ ra viện hay không.
- **Sau**. Đến hạn thì thay đổi phương pháp điều trị theo chỉ định có xác nhận chuyên môn. Mốc này áp dụng cho [mặt bệnh của từng bệnh nhân](#oc07-wait-7d-20261221), không khóa riêng từng thủ thuật. Khi mặt bệnh thay đổi, các thủ thuật thay đổi theo chỉ định mới. Giữ nguyên các lượt đã thực hiện và người xác nhận. Không tự sửa chẩn đoán khi qua ngày hoặc tự suy ra mặt bệnh đã đổi chỉ vì đổi thủ thuật.
- **Tiến độ độc lập với thời hạn**. Theo dõi số buổi thực tế so với tổng đã duyệt. Bệnh nhân có thể không đi đủ số buổi. Đến hạn không buộc phải hoàn thành số buổi còn lại, không tự đóng hoặc mở lại liệu trình, đặt lại bộ đếm, sửa tổng hay tạo việc ra viện. Nếu bệnh nhân thực sự xin ngừng thì áp dụng [20A](#oc07-q20-20261220) và [19A](#oc07-q19-20261220) khi đủ điều kiện. Quyết định này làm rõ hệ quả của việc chốt sổ, không mặc định bệnh nhân phải khám đầu lại.
- **Đối chiếu**. [INT-02, INT-14 và INT-16](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md) tách việc tính buổi, vượt tổng và kết thúc đợt. [Quy tắc cũ theo thủ thuật](../requirements/configurable-dispatch.md) và [evaluateOrder](../../src/backend/domain/clinical/history.ts) chưa thể hiện yêu cầu theo mặt bệnh. Cần đối chiếu INT-05, INT-06 và [POS-02-S2/S3, POS-03](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) khi trình sửa [mục 1.4, 1.8–1.9](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa kết luận về các ngưỡng riêng 21 và 42.
- **Căn cứ và điểm còn mở**. Bản 1 khoảng 03:35–04:06 nói về khám lần đầu và sổ mang theo khi quay lại. Bản 2 khoảng 00:00–00:06 và 00:30–00:59 nói về hồ sơ sau liệu trình và xác nhận trước ra viện. Các đoạn này không nêu quy tắc ngày thứ 8. Cần xác định nếu bác sĩ đánh giá mặt bệnh vẫn là A thì một chỉ định mới cho A có đủ điều kiện tiếp tục hay mặt bệnh A vẫn bị khóa.
- **Ca kiểm chứng đề nghị**. Bắt đầu khám 01/12, D = 7, đã thực hiện 5/15 buổi. Sáng 08/12 vẫn là 5/15, không tự sinh đợt, lượt hay mốc ra viện. Khi có chỉ định mới hợp lệ và các điều kiện khác đạt, lượt tiếp theo là buổi dự kiến thứ 6. Chỉ tăng thành 6/15 khi buổi đó đủ điều kiện được tính theo INT-02. Năm buổi trước giữ nguyên lịch sử. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q31-20261221

**OC-07 · nhóm 1, mục 1.4 · G2 · 31B đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Câu 31 hỏi liệu có được giữ nguyên mặt bệnh A và chỉ thay đổi phương pháp điều trị sau khi hết hạn. Chủ dự án chọn B, xác nhận khóa mặt bệnh A kể cả khi đã đổi thủ thuật. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [Câu 30](#oc07-q30-20261221) đã tách kỳ theo mặt bệnh khỏi số buổi của liệu trình, còn mở việc thay đổi chỉ định có đủ để tiếp tục cùng mặt bệnh sau hạn hay không.
- **Sau**. Với từng bệnh nhân, hết D ngày lịch theo [câu 28](#oc07-q28-20261221) và [29A](#oc07-q29-20261221) thì khóa mặt bệnh A cho các lượt điều trị tiếp theo. D cấu hình được, mặc định 7 ngày, tính cả ngày bắt đầu khám và các ngày vắng. Khi A còn khóa, không dùng lại chỉ định cũ hoặc dùng chỉ định mới cho A để tiếp tục điều trị, kể cả khi toàn bộ thủ thuật đã thay đổi. Quyền thay đổi phạm vi chỉ định theo [15C](#oc07-q15-20261220) không gỡ khóa này.
- **Xử lý tại quầy**. Với lượt quay lại vẫn là A, giữ đúng lượt chờ xử lý chuyên môn, nêu rõ mặt bệnh đã đến hạn, chưa chuyển vào hàng chờ điều trị hoặc giữ giường theo [POS-02-S2/S3, POS-03](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md). Vẫn ghi nhận chẩn đoán đúng thực tế. Không tự đổi hoặc đề nghị đổi mã bệnh để vượt khóa. Giữ nguyên tiến độ, lịch sử và tình trạng liệu trình, không tự ghi ra viện. Khi bác sĩ xác nhận mặt bệnh thực sự thay đổi, áp dụng chỉ định tương ứng và kiểm lại đầy đủ điều kiện.
- **Đối chiếu**. [INT-05 và INT-06-S3](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md) và [mã hiện tại](../../src/backend/domain/clinical/history.ts) xử lý giới hạn từng thủ thuật và rà soát chuỗi mã bệnh. Xác nhận chẩn đoán vẫn là A và quyền tiếp tục điều trị theo A là hai việc riêng. Cần đối chiếu khi trình sửa [mục 1.4, 1.8–1.9](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa xác định điều kiện dùng lại A sau khi khóa. Không suy ra thời gian khóa cũng là D ngày, đổi thủ thuật sẽ mở khóa hoặc các ngưỡng 21 và 42 tự thay đổi.
- **Căn cứ ghi âm**. Bản 1 khoảng 03:35–04:06 nêu việc khám lần đầu và mang sổ khi quay lại. Bản 2 khoảng 00:06–00:13 nhắc đoạn gián đoạn ghi âm, 00:14–00:42 mô tả các bước khám, thủ thuật và hồ sơ. Các đoạn này không xác định quy tắc khóa hoặc mở lại A. 31B là quyết định của chủ dự án.
- **Ca kiểm chứng đề nghị**. Khám A ngày 01/12, D = 7. Ngày 07/12 chưa bị khóa theo thời hạn này. Từ đầu ngày 08/12, người bệnh đã làm 5/15 buổi, vẫn là A. Thử cả chỉ định cũ và chỉ định thay toàn bộ thủ thuật. Cả hai đều giữ lượt chờ xử lý, chưa giữ giường, vẫn 5/15. Không áp khóa của người này cho bệnh nhân khác. Chưa sửa đặc tả hoặc mã ứng dụng, chưa duyệt G2. Kiểm thử ứng dụng **Not Run**.

## OC07-Q32-20261221

**OC-07 · nhóm 1, mục 1.3 và 1.4 · G2 · 32C đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn trực tiếp của chủ dự án cho câu hỏi “Khi nào bệnh nhân được phép điều trị lại mặt bệnh A đã bị khóa?”. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [31B](#oc07-q31-20261221) đã chốt khóa mặt bệnh A của từng bệnh nhân khi hết D ngày lịch, kể cả khi đổi toàn bộ thủ thuật. Chưa xác định điều kiện để sử dụng lại A.
- **Sau**. Giữ khóa A cho đến khi người có thẩm quyền chuyên môn xác nhận đúng bệnh nhân đủ điều kiện điều trị lại A, kèm cả căn cứ và lý do. D theo [28](#oc07-q28-20261221) và [29A](#oc07-q29-20261221) xác định thời điểm bắt đầu khóa. Chờ thêm D ngày, đổi thủ thuật hoặc kết thúc chu kỳ điều trị mặt bệnh B đều không tự mở A. Chỉ xác nhận chẩn đoán vẫn là A cũng chưa đủ để mở khóa.
- **Phạm vi quyền**. Thiếu thẩm quyền, căn cứ hoặc lý do thì vẫn giữ khóa và giữ lượt chờ xử lý theo [POS-02-S3](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md). Theo POS-01 và POS-03, phân biệt người thao tác, người xác nhận chuyên môn, nguồn và thời điểm. Không mặc nhiên cấp quyền mở khóa từ [quyền rà soát mã bệnh hiện hành](../../src/backend/domain/identity/permissions.ts) hoặc quyền ghi nhận ra viện theo [21C](#oc07-q21-20261221). Xác nhận đủ điều kiện không tự đổi mã, sửa chỉ định, cộng buổi, giữ giường hoặc bắt đầu điều trị. Giữ tiến độ theo [câu 30](#oc07-q30-20261221) và kiểm lại điều kiện khác trước khi xếp.
- **Căn cứ ghi âm**. Bản 1 khoảng 03:35–04:06 nhắc bàn khám và sổ người bệnh. Bản 2 khoảng 00:14–00:59 mô tả các bước khám, thủ thuật và hồ sơ. Hai đoạn không xác định thẩm quyền mở lại A. Điều kiện xác nhận có căn cứ và lý do do chủ dự án chọn.
- **Ca kiểm chứng đề nghị**. A bị khóa từ 08/12. Ngày 15/12 chưa có xác nhận hợp lệ thì vẫn khóa, kể cả khi đã hoàn tất điều trị B. Từ chối từng trường hợp thiếu quyền, thiếu căn cứ, thiếu lý do hoặc xác nhận cho người bệnh khác. Với xác nhận hợp lệ, chỉ xét lại đúng người và A, giữ lịch sử và tiến độ 5/15, kiểm riêng các điều kiện khác theo [INT-06, INT-14 và INT-15](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md). Không dùng xác nhận này thay cho quyết định rà soát riêng khi đạt ngưỡng mã bệnh.
- **Còn mở**. [Mục 1.3–1.4](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) cần xác định vị trí được phép xác nhận, phạm vi hiệu lực và mốc tính tiếp theo khi được điều trị lại. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q33-20261221

**OC-07 · nhóm 1, mục 1.3 và 1.4 · G2 · 33B đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn trực tiếp của chủ dự án cho câu hỏi “Ai có quyền mở khóa mặt bệnh?” và yêu cầu cấp riêng quyền này cho từng tài khoản trong chức năng phân quyền. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [32C](#oc07-q32-20261221) yêu cầu người có thẩm quyền chuyên môn xác nhận đủ điều kiện điều trị lại, kèm căn cứ và lý do. Chưa xác định tài khoản nào được xác nhận.
- **Sau**. Chủ phòng khám hoặc Quản trị viên cấp, thu hồi quyền **Mở khóa mặt bệnh** theo từng tài khoản cá nhân của bác sĩ có thẩm quyền. Chỉ bác sĩ được cấp riêng quyền này mới được xác nhận điều trị lại cho đúng bệnh nhân và mặt bệnh trong phạm vi được giao. Không tự cấp cho tất cả bác sĩ, tài khoản quản trị hoặc người được quyền nhập hồ sơ. Không cần tạo thêm vị trí làm việc. Bác sĩ chưa có quyền chuyển yêu cầu đến bác sĩ có quyền, giữ khóa đến khi có xác nhận hợp lệ.
- **Căn cứ và giới hạn**. Vẫn bắt buộc có cả căn cứ và lý do. Lưu bác sĩ xác nhận, tài khoản thao tác, thời điểm, bệnh nhân và mặt bệnh liên quan. Phân biệt quyền cấp quyền với quyền xác nhận chuyên môn. Áp dụng [POS-01-S1–S3, POS-02-S3 và POS-03](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) và [LAN-03-S2](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md). Việc cấp quyền cho bác sĩ không mở toàn bộ hồ sơ của phòng khám. Chưa chốt hiệu lực mỗi lần xác nhận hoặc mốc tính kỳ tiếp theo.
- **Đối chiếu hiện trạng**. [Ma trận quyền hiện hành](../../src/backend/domain/identity/permissions.ts) và [bảng user_roles](../../src/backend/infrastructure/database/migrations/020_identity_audit.sql) đang cấp quyền qua ba vai trò tại quầy. Quyền rà soát chẩn đoán hiện có không đủ để biểu diễn 33B. Khi trình sửa [mục 1.3–1.4, 1.8 và 1.10](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md), đối chiếu [ADR-0002](../../openspec/changes/enable-multi-workstation-clinic-workflow/adr/0002-position-scope.md) và [SEC-02](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md) với yêu cầu phân quyền theo tài khoản. Chưa thay đổi quyền của tài khoản hiện có.
- **Căn cứ ghi âm**. Bản 1 khoảng 03:35–04:06 đề cập bác sĩ ở bàn khám và sổ khi quay lại. Bản 2 khoảng 00:14–00:59 phân biệt các bước khám, thủ thuật và hồ sơ. Các đoạn này chưa nêu quyền mở khóa. 33B là quyết định của chủ dự án.
- **Ca kiểm chứng đề nghị**. Hai tài khoản bác sĩ có cùng vai trò, chỉ B được cấp quyền. A không được xác nhận kể cả qua API, B được xác nhận yêu cầu thuộc phạm vi được giao khi đủ căn cứ và lý do. Từ chối nếu B đang dùng vị trí Hồ sơ, thiếu một trong hai thông tin, hoặc quyền bị thu hồi trên máy khác trước khi ghi. Khi từ chối, mặt bệnh vẫn khóa. Không tự cộng buổi hay bắt đầu điều trị khi mở khóa. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q34-20261221

**OC-07 · nhóm 1, mục 1.4 · G2 · 34A đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn trực tiếp của chủ dự án cho câu hỏi “Sau khi mở khóa mặt bệnh, thời hạn điều trị được tính lại như thế nào?”. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [31B](#oc07-q31-20261221), [32C](#oc07-q32-20261221) và [33B](#oc07-q33-20261221) đã chốt điều kiện khóa, căn cứ, lý do và quyền riêng theo tài khoản bác sĩ. Chưa xác định hiệu lực sau khi mở khóa.
- **Sau**. Một lần mở khóa hợp lệ cho đúng bệnh nhân và mặt bệnh bắt đầu một chu kỳ mới theo số ngày D được cấu hình, mặc định 7. Chu kỳ đầu tính từ ngày bắt đầu khám theo [câu 28](#oc07-q28-20261221). Với chu kỳ mở lại, **ngày mở khóa thành công là ngày 1**, tính cả ngày vắng theo [29A](#oc07-q29-20261221) tại Asia/Ho_Chi_Minh. Nếu ngày mở khóa là N, ngày cuối là N + (D − 1). Từ đầu ngày N + D mặt bệnh lại bị khóa theo 31B, chỉ mở lại theo 32C và 33B.
- **Giới hạn**. Theo [câu 30](#oc07-q30-20261221), giữ nguyên liệu trình, tổng đã duyệt, tiến độ và lịch sử điều trị cũ, kể cả lịch sử các lần khóa và mở. Không tự tạo lượt, cộng buổi, đổi chỉ định hoặc bắt đầu điều trị khi mở khóa. Tiếp tục kiểm tra các điều kiện áp dụng cho lượt mới theo [POS-02-S2/S3 và POS-03](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) và [INT-02, INT-06, INT-14, INT-15](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md).
- **Căn cứ ghi âm**. Bản 1 khoảng 03:35–04:06 nói về khám lần đầu và sổ khi quay lại. Bản 2 khoảng 00:14–00:59 mô tả các bước khám, thủ thuật và hồ sơ. Các đoạn này không quy định thời hạn sau khi mở khóa. 34A là lựa chọn của chủ dự án.
- **Ca kiểm chứng đề nghị**. A bị khóa ngày 08/12, bác sĩ đủ quyền mở lại ngày 10/12 khi tiến độ là 5/15. D = 7 thì ngày 16/12 vẫn thuộc chu kỳ, ngày 17/12 lại khóa, kể cả khi bệnh nhân chưa quay lại. Nếu chỉ có thao tác mở khóa thì tiến độ vẫn là 5/15. Theo [LAN-04-S2](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md), gửi lại cùng lệnh sau mất phản hồi không tạo chu kỳ thứ hai hay dời ngày khóa. Lệnh bị từ chối không khởi tạo chu kỳ.
- **Kiểm tra ví dụ**. Windows PowerShell, `[DateTime]::ParseExact` và `AddDays`, kiểm riêng ngày cuối và ngày khóa lại. Mở 10/12/2026 với D = 7 được 16/12 và 17/12, với D = 5 được 14/12 và 15/12. Mở 28/12/2026 với D = 7 được 03/01 và 04/01/2027. Khớp 3/3 trường hợp tính lịch độc lập. [Mục 1.4](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) còn cần phân biệt một mặt bệnh với mã bệnh chính trong danh mục. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q35-20261221

**OC-07 · nhóm 1, mục 1.4 · G2 · 35A đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn trực tiếp của chủ dự án cho câu hỏi “Một mặt bệnh được xác định bằng mã bệnh hay nhóm mã bệnh?”. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [31B](#oc07-q31-20261221) và [34A](#oc07-q34-20261221) đã xác định khóa theo mặt bệnh và bắt đầu chu kỳ mới khi mở khóa hợp lệ. Chưa rõ hai mã bệnh khác nhau có dùng chung chu kỳ nếu thuộc cùng nhóm hay không.
- **Sau**. Mỗi mã bệnh là một mặt bệnh riêng. Với từng bệnh nhân, mỗi mã có mốc bắt đầu, hạn, trạng thái khóa và lịch sử mở khóa độc lập. Không gộp các mã theo nhóm. Khóa hoặc mở lại X01 không thay đổi trạng thái hay dời hạn X02 của cùng bệnh nhân, cũng không tác động X01 của người khác. Giữ cách tính ngày theo [28](#oc07-q28-20261221), [29A](#oc07-q29-20261221) và [34A](#oc07-q34-20261221). Mở lại đúng mã phải đáp ứng [32C](#oc07-q32-20261221) và [33B](#oc07-q33-20261221).
- **Đối chiếu**. Theo [CAT-07-S3](../../openspec/changes/define-core-clinical-resources-and-catalog/specs/clinical-resources-and-catalog/spec.md) và [INT-06-S1/S4](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md), đổi tên hay duyệt phiên bản mới của cùng mã vẫn giữ định danh và lịch sử. Không tạo chu kỳ khác cho cùng mã chỉ vì thay phiên bản danh mục. Mã khác vẫn cần chẩn đoán thực tế, bác sĩ xác nhận và chỉ định hợp lệ. Không tự chuyển mã để vượt khóa.
- **Căn cứ ghi âm**. Bản 1 khoảng 02:41–02:49 nhắc dữ liệu bệnh án. Bản 2 khoảng 00:14–00:42 đề cập khám và thực hiện thủ thuật. Hai đoạn không xác định đơn vị khóa hoặc số mã điều trị trong một lượt. Quy tắc một mã là một mặt bệnh do chủ dự án xác nhận.
- **Ca kiểm chứng đề nghị**. Với D = 7, ở cùng bệnh nhân, X01 có ngày đầu 01/12 và X02 có ngày đầu 05/12. Ngày 08/12 X01 bị khóa, X02 chưa đến hạn. Đổi tên X01 trong danh mục không mở khóa. Mở lại X01 hợp lệ ngày 10/12 thì X01 khóa lại ngày 17/12, X02 vẫn đến hạn ngày 12/12. Đối chiếu thêm một bệnh nhân khác có X01 với ngày đầu 05/12. Việc mở lại X01 của người đầu không đổi hạn của người sau, không cộng buổi hoặc sửa lịch sử.
- **Còn mở**. [Migration 030](../../src/backend/infrastructure/database/migrations/030_intake_diagnoses.sql) giới hạn một chẩn đoán hiện hành cho mỗi bệnh nhân và có một trường liên kết chẩn đoán trên lượt. [Mục 1.4 và 1.8](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) cần làm rõ liệu có chỉ định điều trị cho nhiều mã trong cùng lượt. Chu kỳ độc lập không tự quyết định số mã được ghi trên một lượt. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q36-20261221

**OC-07 · nhóm 1, mục 1.4 · G2 · 36A đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn trực tiếp của chủ dự án cho câu hỏi “Một bệnh nhân có thể được điều trị nhiều mặt bệnh trong cùng một buổi không?”. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [35A](#oc07-q35-20261221) chốt chu kỳ khóa độc lập theo từng bệnh nhân và mã bệnh. Chưa xác định số mặt bệnh được điều trị trong một buổi.
- **Sau**. Mỗi buổi điều trị chỉ áp dụng cho **một mặt bệnh**, tương ứng một mã bệnh được xác nhận. Bác sĩ có thể chỉ định nhiều thủ thuật cho mặt bệnh đó trong cùng buổi. Không gộp thủ thuật điều trị hai mã bệnh khác nhau vào một buổi. Kiểm tra khóa theo đúng cặp bệnh nhân và mã bệnh của buổi, giữ độc lập lịch sử các mã khác theo [31B](#oc07-q31-20261221) và [34A](#oc07-q34-20261221).
- **Đối chiếu**. [Migration 030](../../src/backend/infrastructure/database/migrations/030_intake_diagnoses.sql) có một trường liên kết chẩn đoán trên lượt. Theo [INT-02, INT-03 và INT-06](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md), giữ riêng từng lần thực hiện thủ thuật và chỉ cộng một buổi khi đủ điều kiện chốt vệ sinh cuối phiên. [POS-04-S1](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) giữ đúng từng người làm nhưng không nhân đôi thủ thuật nhiều người cùng thực hiện. Quy tắc một mặt bệnh mỗi buổi không đặt giới hạn số buổi trong một ngày. [BR-003 và BR-060](../requirements/business-rules.md) quy định một lượt hoạt động tại một thời điểm và cách cộng buổi.
- **Căn cứ ghi âm**. Bản 1 khoảng 02:41–02:49 nhắc dữ liệu bệnh án. Bản 2 khoảng 00:14–00:42 nói về khám và thực hiện thủ thuật. Hai đoạn chưa xác định số mã điều trị trong cùng buổi. Đây là quyết định của chủ dự án.
- **Ca kiểm chứng đề nghị**. Tiến độ ban đầu 5/15. Buổi điều trị X01 có ba thủ thuật hợp lệ, mỗi thủ thuật được thực hiện đúng một lần. Khi xác nhận vệ sinh cuối phiên đủ điều kiện, tiến độ thành 6/15 và lịch sử có ba lần thực hiện. Gửi lại cùng lệnh không tăng thêm buổi. Nếu trong cùng buổi đề nghị thêm thủ thuật điều trị X02 thì không cho gộp, giữ nguyên dữ liệu đã ghi. Đối chiếu [mục 1.4 và 1.8–1.9](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q37-20261221

**OC-07 · nhóm 1, mục 1.4 · G2 · 37B đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là câu trả lời trực tiếp của chủ dự án về số buổi điều trị trong ngày. Chủ dự án yêu cầu xét cả luồng thường gặp và ngoại lệ khi làm rõ nghiệp vụ. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [36A](#oc07-q36-20261221) chốt một mặt bệnh mỗi buổi, có thể có nhiều thủ thuật. [BR-003 và BR-060](../requirements/business-rules.md) giới hạn một lượt đang hoạt động và cách cộng buổi. Chưa chốt có cho tiếp nhận buổi khác cùng ngày hay không.
- **Sau**. Thông thường bệnh nhân điều trị một buổi trong ngày. Cho phép nhiều buổi theo lịch thực tế nếu từng buổi có chỉ định hợp lệ. Chỉ tiếp nhận riêng buổi sau khi buổi trước đã hoàn tất. Không tự tạo lượt tiếp theo từ lịch, không đặt giới hạn cứng một buổi mỗi ngày, không yêu cầu phải đổi mã bệnh chỉ vì cùng ngày. Mỗi lượt mới phải kiểm lại đúng người có mặt, ca còn nhận, chỉ định áp dụng, trạng thái khóa mặt bệnh, tiến độ, điều kiện vượt buổi nếu có và các điều kiện phân giường. Theo [10A](#oc07-q10-20261220), [11B](#oc07-q11-20261220), [13B](#oc07-q13-20261220) và [15C](#oc07-q15-20261220), không dùng lại xác nhận đo huyết áp hoặc thay đổi chỉ định chỉ dành cho buổi trước. Không cộng buổi khi mới tiếp nhận.
- **Căn cứ**. Bản ghi 1 khoảng 03:35–04:06 nhắc bàn khám và sổ mang theo khi quay lại. Bản 2 khoảng 01:53–02:10 đề cập nhân viên xác nhận xong phần việc. Các đoạn này không nêu giới hạn số buổi mỗi ngày. Quyết định 37B do chủ dự án xác nhận. Đọc tĩnh [CheckInPatientVisit](../../src/backend/application/use-cases/patients/visits.ts) và [confirmCleanup](../../src/backend/domain/clinical/execution.ts) cho thấy phải kiểm lượt đang mở và chỉ chốt lượt ở lần xác nhận vệ sinh cuối phiên.
- **Cách kiểm chứng**. Khi phân tích các tình huống của OC-07, ghi rõ kết quả mong đợi cho luồng thông thường, ngoại lệ hợp lệ và trường hợp phải ngăn thao tác sai. Dưới đây là các ca đề nghị cho [mục 1.4, 2.6, 4.5 và 5.6](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md).

| Tình huống | Kết quả cần kiểm |
|---|---|
| Thông thường, bắt đầu ngày ở 5/15, chỉ điều trị buổi sáng | Tiếp nhận theo luồng thường. Khi đủ điều kiện tính buổi, tiến độ là 6/15. Không tạo lượt chiều hoặc yêu cầu giải trình vì chỉ đi một buổi. |
| Ngoại lệ hợp lệ, bệnh nhân trở lại buổi chiều có chỉ định áp dụng cho buổi này | Sau khi lượt sáng đã chốt, tạo lượt chiều riêng. Vẫn 6/15 lúc tiếp nhận. Chỉ tăng thành 7/15 nếu buổi chiều cũng đủ điều kiện tính buổi. Hai lượt có lịch sử riêng. |
| Đã xong thủ thuật nhưng lượt sáng còn chờ vệ sinh cuối phiên | Chưa tạo lượt thứ hai, chỉ ra lượt còn mở để xử lý. Không tự đóng lượt sáng. |
| Hai quầy đồng thời tiếp nhận cùng lần trở lại hoặc gửi lại lệnh sau khi mất phản hồi | Chỉ tạo một lượt mới cho lần trở lại đó, không nhân đôi hàng chờ hoặc cộng trùng buổi. |
| Thiếu căn cứ cho buổi sau, mã bệnh bị khóa hoặc buổi sáng đã đạt tổng | Kiểm đúng điều kiện còn thiếu. Chưa giữ giường khi chưa đủ điều kiện. Xác nhận của buổi sáng không tự cho phép vượt tổng buổi chiều. |

- **Đối chiếu và giới hạn**. [INT-02, INT-04, INT-14 và INT-15](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md), [POS-02-S2/S3](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [LAN-04-S1/S2](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md). Chưa xác định cách quầy xử lý khi chỉ định còn hiệu lực nhưng không ghi rõ có được điều trị thêm buổi cùng ngày. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q38-20261221

**OC-07 · nhóm 1, mục 1.4 · G2 · 38A đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn A của chủ dự án về quyền tiếp nhận buổi tiếp theo trong cùng ngày. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [37B](#oc07-q37-20261221) cho phép nhiều buổi trong ngày nếu buổi trước đã hoàn tất và mỗi buổi mới được tiếp nhận riêng, có chỉ định hợp lệ. Chưa rõ có cần chuyển bác sĩ xác nhận lại từng buổi thêm hay không.
- **Sau**. Từ buổi thứ hai trong ngày, nếu chỉ định hiện hành đã được bác sĩ xác nhận cho phép buổi đang xét và đủ điều kiện theo [10A](#oc07-q10-20261220), [15C](#oc07-q15-20261220) và 37B, Tiếp nhận đưa lượt mới thẳng vào hàng chờ điều trị một lần. Không bắt bác sĩ xác nhận lại chỉ vì cùng ngày. Nếu chưa rõ, giữ chính lượt mới để bác sĩ xác nhận, chưa vào hàng chờ điều trị và chưa giữ giường. Tiếp nhận không tự suy diễn, sửa hoặc mở rộng chỉ định. Sau khi bác sĩ xác nhận, kiểm lại các điều kiện ngay trên lượt đó.
- **Giới hạn**. Quên sổ vẫn theo [16A](#oc07-q16-20261220). Không bỏ kiểm tra khóa mặt bệnh theo [31B](#oc07-q31-20261221) hoặc điều kiện vượt tổng buổi. Mỗi lượt vào hàng chờ đều cần xác nhận đo huyết áp riêng trước khi xét phân giường theo [11B](#oc07-q11-20261220) và [13B](#oc07-q13-20261220).
- **Căn cứ**. Ghi âm 1 khoảng 03:35–04:06 đề cập khám lần đầu và mang sổ khi quay lại. Ghi âm 2 khoảng 00:14–00:42 mô tả luồng khám, thủ thuật và hồ sơ. Hai đoạn chưa xác định quyền tiếp nhận thêm buổi cùng ngày. Đọc tĩnh [OrderInput](../../src/backend/application/use-cases/treatments/orders.ts) và [dữ liệu xác nhận chỉ định](../../src/backend/presentation/routers/patients.ts) thấy tổng số buổi, chưa thấy trường riêng cho số buổi được phép trong ngày. Cách ghi căn cứ cho buổi thêm còn mở.

| Ca kiểm chứng đề nghị | Kết quả mong đợi |
|---|---|
| Thông thường, bệnh nhân chỉ đến một buổi | Giữ luồng hiện hành, không thêm bước xin phép điều trị nhiều buổi. |
| Lượt sáng đã chốt, tiến độ 6/15, sổ khớp và chỉ định cho phép hai buổi hôm nay | Nếu các điều kiện khác đạt, tiếp nhận lượt chiều vào hàng chờ một lần, chờ đo huyết áp. Tiến độ vẫn 6/15 lúc tiếp nhận. |
| Cũng 6/15 nhưng chỉ định không nêu có được thêm buổi | Chuyển bác sĩ xác nhận trên lượt chiều. Không suy ra quyền từ chín buổi còn lại. Hai quầy cùng xử lý vẫn chỉ có một lượt và tối đa một mục hàng chờ. |
| Chỉ định giới hạn một buổi hôm nay hoặc đã dùng hết số buổi cho phép trong ngày | Không tiếp nhận trực tiếp vào hàng chờ điều trị theo chỉ định đó. Muốn điều trị thêm phải có chỉ định hợp lệ cho buổi mới, không dùng lại xác nhận trước. |

- **Truy vết**. [POS-02-S2/S3 và POS-03](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [LAN-04-S1/S2](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md), [mục 1.4, 1.8, 2.6, 4.5 và 5.6](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q39-20261221

**OC-07 · nhóm 1, mục 1.4 · G2 · 39A đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn A của chủ dự án cho câu hỏi “Bác sĩ ghi nhận quyền điều trị nhiều buổi trong ngày bằng cách nào?”. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [37B](#oc07-q37-20261221) cho phép nhiều buổi trong cùng ngày. [38A](#oc07-q38-20261221) quy định khi nào Tiếp nhận được chuyển thẳng vào hàng chờ và khi nào phải chuyển bác sĩ. Chưa chốt cách ghi nhận căn cứ cho buổi thêm. Đọc tĩnh [OrderInput](../../src/backend/application/use-cases/treatments/orders.ts) và [dữ liệu xác nhận chỉ định](../../src/backend/presentation/routers/patients.ts) thấy tổng số buổi của liệu trình, chưa thấy trường riêng cho ngoại lệ theo ngày.
- **Sau**. Thông thường bác sĩ không cần nhập thêm thông tin cho một buổi trong ngày. Khi có ngoại lệ, bác sĩ thiết lập và xác nhận trên chỉ định trong phần mềm **ngày áp dụng và tổng số buổi được phép trong ngày đó**, gồm cả buổi đầu tiên. Tiếp nhận không tự cấp hoặc tăng số buổi. Bản nháp chưa được bác sĩ xác nhận không có hiệu lực theo [06C](#oc07-q06-20261220) và [09A](#oc07-q09-20261220).
- **Kiểm tại quầy**. Khi tiếp nhận buổi tiếp theo, phần mềm đối chiếu ngày, số buổi đã thực hiện trong ngày và chỉ định có hiệu lực. Nếu còn được phép và các điều kiện của 37B, 38A đều đạt, tiếp nhận trực tiếp vào hàng chờ. Nếu thiếu hoặc chưa rõ căn cứ, chuyển bác sĩ xác nhận trên chính lượt đang mở, chưa giữ giường. Khi đã đủ số buổi được phép trong ngày, không dùng lại chỉ định đó để tiếp nhận thêm. Không tự tạo buổi, chuyển phần chưa dùng sang ngày khác, tăng tổng liệu trình hoặc mở khóa mặt bệnh. Phạm vi đổi thủ thuật theo [15C](#oc07-q15-20261220) không kéo dài ngoại lệ theo ngày.
- **Căn cứ ghi âm**. Bản 1 khoảng 03:35–04:06 nhắc sổ khám khi quay lại. Bản 2 khoảng 00:14–00:42 nói về khám, thủ thuật và hồ sơ. Hai đoạn chưa mô tả cách ghi số buổi được phép theo ngày. Phương án thiết lập ngoại lệ là quyết định của chủ dự án.

| Ca kiểm chứng đề nghị | Kết quả mong đợi |
|---|---|
| Chỉ đến một buổi trong ngày, không thiết lập ngoại lệ | Không phát sinh bước nhập tần suất hoặc xin xác nhận thêm. |
| Bác sĩ cho phép tổng cộng hai buổi ngày 21/12. Lượt sáng đã hoàn tất, có ba thủ thuật | Theo [36A](#oc07-q36-20261221), buổi sáng tính một buổi. Còn được phép một buổi trong ngày. Nếu đủ điều kiện, tiếp nhận riêng lượt chiều, đo lại huyết áp trước khi xét phân giường. |
| Hai buổi đã hoàn tất, bệnh nhân quay lại lần thứ ba | Không chuyển trực tiếp vào hàng chờ theo ngoại lệ hai buổi. Tiếp nhận không được tự sửa giới hạn. |
| Bệnh nhân bỏ buổi chiều 21/12 và quay lại 22/12 | Chỉ tính buổi đã thực hiện. Buổi đầu ngày 22/12 theo luồng thường. Nếu muốn thêm buổi ngày 22/12 mà chưa có căn cứ cho ngày này, chuyển bác sĩ xác nhận theo 38A. |

- **Truy vết**. [POS-02-S2/S3 và POS-03](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [mục 1.4, 1.8, 2.6 và 4.5](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q40-20261221

**OC-07 · nhóm 1, mục 1.3 · G2 · 40A đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn A của chủ dự án cho câu hỏi “Ai được phép xác nhận công việc thay kỹ thuật viên?”. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [26A](#oc07-q26-20261220) và [27A](#oc07-q27-20261221) chốt kỹ thuật viên tự xác nhận trên máy dùng chung bằng tài khoản cá nhân. [POS-04-S4](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) nêu người trực có quyền ghi thay, chưa xác định vị trí cụ thể sau khi tách Tiếp nhận và Điều phối theo [01A](#oc07-q01-20261220).
- **Sau**. Bình thường kỹ thuật viên tự xác nhận phần việc được giao. Khi cần thiết, chỉ **Điều phối viên được cấp riêng quyền ghi thay** mới được dùng tài khoản của mình ghi nhận việc kỹ thuật viên đã thực sự làm và có căn cứ xác minh. Lưu người ghi, người thực hiện, đúng lượt và bước, thời điểm thực tế, thời điểm ghi, căn cứ và lý do ghi thay. Không cấp mặc định theo chức danh, máy tính, quyền Tiếp nhận hoặc quyền Điều phối thông thường.
- **Giới hạn**. Ghi thay không chuyển phân công, không cho phép xác nhận trước việc chưa làm, duyệt chuyên môn hoặc sửa lịch sử đã chốt. Kiểm tra lại quyền, người thực hiện, trạng thái, thời gian và phiên bản tại máy chủ. Khi có bàn giao, giữ đúng người làm từng đoạn. Khi đã ghi sai và chốt, áp dụng quy trình đính chính riêng theo [EXE-02, EXE-05, EXE-09 và EXE-11](../../openspec/changes/build-station-dashboard-and-execution-workflow/specs/station-dashboard-and-execution/spec.md).
- **Đối chiếu**. Ghi âm 1 khoảng 00:00–00:28 trao đổi về kết nối máy qua mạng nội bộ. Ghi âm 2 khoảng 01:53–02:10 nhắc nhân viên tự bấm hoàn thành và 02:10–02:35 nói về giảm thao tác. Hai đoạn chưa xác định người được ghi thay hoặc căn cứ được chấp nhận. Đọc tĩnh [ma trận quyền hiện hành](../../src/backend/domain/identity/permissions.ts) và [ExecuteTreatment](../../src/backend/application/use-cases/treatments/execution.ts) cho thấy bản ba vai trò dùng quyền chung `execution:any` và tách `execution:correct`. 40A là yêu cầu mới cho OC-07. Chưa đổi quyền tài khoản hiện có.

| Ca kiểm chứng đề nghị | Kết quả mong đợi |
|---|---|
| Kỹ thuật viên A tự xác nhận phần việc được giao | Ghi A thực hiện và tự xác nhận, không cần Điều phối viên duyệt lại. |
| A đã làm xong, chưa tự ghi được. Điều phối viên B có quyền riêng và đã xác minh | Ghi A là người thực hiện, B là người ghi thay, lưu hai mốc giờ, căn cứ và lý do. Không tính B là người làm. |
| Người chỉ có quyền Tiếp nhận hoặc Điều phối viên chưa được cấp quyền ghi thay gửi lệnh | Máy chủ từ chối. Không thay đổi trạng thái công việc hay giải phóng nguồn lực. |
| A tự xác nhận cùng lúc B ghi thay trên máy khác, hoặc một máy gửi lại do mất phản hồi | Chỉ ghi một kết quả cho cùng bước, giữ đúng người ghi thành công, không nhân đôi lần thực hiện. |
| Đã đến giờ dự kiến nhưng chưa xác minh được thực tế, hoặc đã bàn giao sang người khác | Không tự chốt theo đồng hồ hoặc theo phân công cũ. Đối chiếu người và phần việc thực tế trước khi ghi. |

- **Truy vết**. [POS-01 và POS-04-S1–S4](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [LAN-04-S2](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md), [mục 1.3, 1.9, 4.9, 5.7 và 6.6](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Còn mở loại căn cứ đủ để ghi thay. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q41-20261221

**OC-07 · nhóm 1, mục 1.3 · G2 · 41A đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn A của chủ dự án cho câu hỏi “Điều phối viên cần căn cứ gì để xác nhận thay kỹ thuật viên?”. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [40A](#oc07-q40-20261221) giới hạn việc ghi thay cho Điều phối viên có quyền riêng, yêu cầu lưu căn cứ, lý do và các mốc giờ. Chưa xác định cách xác minh việc đã làm.
- **Sau**. Chấp nhận một trong hai căn cứ cho đúng phần việc đã thực hiện. Kỹ thuật viên thực hiện báo trực tiếp cho Điều phối viên, hoặc Điều phối viên trực tiếp xác minh thực tế. Điều phối viên ghi nhận căn cứ, chọn lý do ghi thay từ danh sách có sẵn và ghi giờ thực tế. Lưu riêng người làm, tài khoản ghi thay và giờ máy chủ ghi nhận. Không bắt buộc đính kèm giấy tờ hoặc yêu cầu kỹ thuật viên xác nhận lại. Tên các lý do trong danh sách chưa được chốt.
- **Giới hạn**. Hết giờ dự kiến hoặc bấm **Đã thấy** không chứng minh công việc đã hoàn thành. Nếu chưa xác minh đúng người, bước và giờ thực tế hoặc có xung đột, không ghi hoàn thành và không tự nhả tài nguyên. Khi nhập muộn, giữ lý do ghi muộn, kiểm lại lịch và không trả tài nguyên hồi tố theo [90A và 96A](#arch-review-q90-q96-20261217). Căn cứ này chỉ áp dụng cho ghi thay theo 40A, không thay thế phê duyệt chuyên môn hoặc bằng chứng đính chính sau chốt.
- **Đối chiếu**. Ghi âm 1 khoảng 00:00–00:28 đề cập kết nối máy trong mạng nội bộ. Ghi âm 2 khoảng 01:53–02:10 nhắc nhân viên tự xác nhận hoàn thành và 02:10–02:35 trao đổi về giảm thao tác. Hai đoạn chưa quy định căn cứ khi ghi thay. Cách xác minh là quyết định của chủ dự án. Đọc tĩnh [alarm](../../src/backend/domain/clinical/execution.ts) và [ExecuteTreatment](../../src/backend/application/use-cases/treatments/execution.ts) thấy lệnh xác nhận đã thấy chỉ ghi nhận cảnh báo, có phân biệt thời gian thực tế và giờ ghi. Chưa kiểm thử hai căn cứ mới trên ứng dụng.

| Ca kiểm chứng đề nghị | Kết quả mong đợi |
|---|---|
| A báo trực tiếp cho B đã hoàn thành bước ở giường 05 lúc 09:15. B có quyền và nhập lúc 09:20 | Khi các kiểm tra đạt, lưu A thực hiện, B ghi thay, căn cứ báo trực tiếp, lý do, giờ thực tế 09:15 và giờ ghi 09:20. Không chờ A xác nhận lại. |
| A chưa thể báo, B có quyền và trực tiếp xác minh đúng người, đúng bước, đúng giờ | Chấp nhận căn cứ xác minh thực tế, không bắt buộc có cả thông báo của A và giấy tờ. |
| Chỉ có cảnh báo hết giờ hoặc B đã bấm Đã thấy | Bước chưa được xác nhận hoàn thành, vẫn giữ nguồn lực đang sử dụng. |
| Thông tin mâu thuẫn với bàn giao hoặc lịch thực tế, hoặc A đã tự xác nhận từ máy khác | Nếu mâu thuẫn, yêu cầu đối chiếu và giữ lịch sử. Nếu đã chốt, không ghi trùng hoặc ghi đè. |

- **Truy vết**. [POS-04-S4 và POS-06-S3](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [EXE-02, EXE-05, EXE-09, EXE-11 và EXE-12](../../openspec/changes/build-station-dashboard-and-execution-workflow/specs/station-dashboard-and-execution/spec.md), [mục 1.3, 1.9, 4.9, 5.7 và 6.6](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q42-20261221

**OC-07 · nhóm 1, mục 1.3 · G2 · 42C đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn C của chủ dự án cho câu hỏi “Ai có quyền cho phép tiếp tục điều trị sau khi xảy ra sự cố?”. Phạm vi là bước điều trị bằng máy đang tạm dừng. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [91A](#arch-review-q90-q96-20261217), [EXE-09-S3/S4](../../openspec/changes/build-station-dashboard-and-execution-workflow/specs/station-dashboard-and-execution/spec.md) và [POS-04-S3](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) yêu cầu xác nhận chuyên môn cho đúng lần tạm dừng. Chưa chốt có phải do chính bác sĩ đã chỉ định hoặc bác sĩ được bàn giao lượt khám xác nhận hay không.
- **Sau**. Bất kỳ bác sĩ nào **đang làm việc, đủ năng lực cho tình huống đó và có quyền riêng xác nhận tiếp tục điều trị** đều có thể kiểm tra và xác nhận cho đúng lần tạm dừng. Phải đáp ứng đồng thời cả ba điều kiện tại thời điểm xác nhận. Không bắt buộc là bác sĩ đã chỉ định, không phải chuyển lượt khám cho bác sĩ khác chỉ để xử lý sự cố. Ghi đúng bác sĩ, tài khoản thao tác, thời điểm, căn cứ, lượt, bước và lần tạm dừng. Giữ nguyên bác sĩ đã chỉ định.
- **Giới hạn**. Quyền này không mở quyền xem toàn bộ hồ sơ hoặc sửa chỉ định. [40A](#oc07-q40-20261221) và [41A](#oc07-q41-20261221) về ghi thay không cấp quyền phê duyệt. Kỹ thuật viên không tự duyệt bằng quyền thực hiện. Khi chưa có xác nhận hợp lệ, bước vẫn tạm dừng, giữ tài nguyên còn sử dụng. Xác nhận của bác sĩ không tự chạy máy. Khi người được giao xác nhận tiếp tục, kiểm lại lần dừng, máy, người và điều kiện hiện hành. Giữ cùng lần thực hiện, loại thời gian dừng khỏi thời gian máy chạy. Không dùng lại xác nhận cho lần dừng mới.
- **Căn cứ**. Ghi âm 1 khoảng 03:35–04:06 đề cập bàn khám và sổ khám. Ghi âm 2 khoảng 01:53–02:10 đề cập nhân viên xác nhận phần việc. Hai đoạn không xác định ai được duyệt tiếp tục sau sự cố. 42C là quyết định của chủ dự án.
- **Đối chiếu hiện trạng**. Đọc tĩnh [ma trận quyền](../../src/backend/domain/identity/permissions.ts) và [ExecuteTreatment](../../src/backend/application/use-cases/treatments/execution.ts) thấy ba vai trò tại quầy có `execution:approve-resume`. Mã kiểm căn cứ và `canExamine` của nhân viên được ghi nhận, tách lệnh phê duyệt khỏi lệnh tiếp tục và gắn với lần dừng. Chưa có bằng chứng cơ chế này đáp ứng 42C theo tài khoản bác sĩ. Khi trình sửa [thiết kế OC-07](../../openspec/changes/enable-multi-workstation-clinic-workflow/design.md), cần phân biệt quyền xem thông tin cần thiết cho sự cố với quyền nhận lượt khám của người khác.

| Ca kiểm chứng đề nghị | Kết quả mong đợi |
|---|---|
| Bác sĩ A chỉ định. Bác sĩ B đang làm việc, đủ năng lực và có quyền xác nhận | B xác nhận được đúng lần dừng, không cần phân công lại lượt khám. Lưu A là người chỉ định và B là người duyệt tiếp tục. Bước vẫn dừng cho đến khi có thao tác tiếp tục hợp lệ. |
| B nghỉ, thiếu năng lực hoặc bị thu hồi quyền trước khi xác nhận | Thử thiếu từng điều kiện riêng đều bị từ chối tại máy chủ, kể cả khi màn hình cũ còn mở. Không tự chuyển quyền cho Điều phối viên hoặc kỹ thuật viên. |
| Dừng lúc 09:10, duyệt lúc 09:15, kỹ thuật viên tiếp tục hợp lệ lúc 09:16 | Sáu phút dừng không tính vào thời gian máy chạy. Gửi lại lệnh không tạo thêm đoạn chạy. |
| Cùng bước lại dừng lúc 09:18 | Xác nhận lúc 09:15 không dùng được cho lần dừng mới. Giữ trạng thái tạm dừng đến khi đủ điều kiện cho lần này. |

- **Còn mở**. [04A](#oc07-q04-20261220) cho phép kiêm nhiệm khám và điều trị. [Mục 2.8](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) yêu cầu ngăn tự duyệt. Cần chốt cách áp dụng khi chính người thực hiện bước đang dừng cũng là bác sĩ được cấp quyền. Không suy ra đổi vai trò là được tự duyệt. Đối chiếu [POS-01-S1 và POS-04-S3](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [mục 1.3, 1.9, 2.8 và 4.9](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q43-20261221

**OC-07 · nhóm 1, mục 1.3 · G2 · 43A đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn A của chủ dự án cho câu hỏi “Bác sĩ kiêm nhiệm điều trị có được tự xác nhận tiếp tục công việc của mình không?”. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [04A](#oc07-q04-20261220) cho phép kiêm nhiệm. [42C](#oc07-q42-20261221) yêu cầu bác sĩ đang làm việc, đủ năng lực và được cấp quyền xác nhận tiếp tục. [Mục 2.8](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) yêu cầu ngăn tự duyệt. Còn mở cách áp dụng khi người trực tiếp thực hiện bước máy đang tạm dừng cũng là bác sĩ có quyền.
- **Sau**. Bắt buộc **một bác sĩ khác với người thực hiện bước đang tạm dừng** xác nhận cho đúng lần dừng. Bác sĩ này phải đáp ứng đầy đủ 42C. So sánh theo định danh nhân viên thực tế. Đổi vai trò, phiên đăng nhập hoặc máy trạm không làm thay đổi người thực hiện. Nếu Điều phối viên ghi thay theo [40A](#oc07-q40-20261221), vẫn đối chiếu với người làm thực tế. Không loại bác sĩ chỉ vì là người đã chỉ định khi bác sĩ đó không thực hiện bước đang dừng.
- **Khi chưa có người đủ điều kiện**. Giữ bước tạm dừng, giữ các tài nguyên thực tế còn sử dụng và để quầy thấy việc đang chờ. Không cho tự duyệt vì thiếu bác sĩ, không tự chạy lại, không tự kết thúc hay cộng buổi. Sau khi có xác nhận hợp lệ, vẫn cần thao tác tiếp tục và kiểm lại điều kiện theo [91A](#arch-review-q90-q96-20261217) và [EXE-09-S3/S4](../../openspec/changes/build-station-dashboard-and-execution-workflow/specs/station-dashboard-and-execution/spec.md). 43A chỉ áp dụng cho quyền cho phép tiếp tục bước máy sau tạm dừng.
- **Căn cứ**. Ghi âm 1 khoảng 03:35–04:06 đề cập bàn khám và sổ khám. Ghi âm 2 khoảng 01:53–02:10 đề cập nhân viên tự xác nhận phần việc. Hai đoạn chưa xác định cách xử lý khi bác sĩ kiêm nhiệm. 43A là quyết định của chủ dự án.
- **Đối chiếu hiện trạng**. Đọc tĩnh [ExecuteTreatment](../../src/backend/application/use-cases/treatments/execution.ts) thấy nhánh `APPROVE_RESUME` kiểm lần dừng, nguồn và khả năng khám của nhân viên xác nhận. Chưa thấy phép đối chiếu hai người ngay tại nhánh này. Khi trình sửa OC-07, cần kiểm tại máy chủ cả khi đổi vai trò hoặc gửi lại lệnh từ trạm khác.

| Ca kiểm chứng đề nghị | Kết quả mong đợi |
|---|---|
| Bác sĩ A trực tiếp thực hiện bước đang dừng. Bác sĩ B đủ điều kiện theo 42C | B xác nhận được cho lần dừng đó. Lưu A là người thực hiện, B là người duyệt. Bước chưa tự chạy lại. |
| A chuyển sang vị trí Bàn khám hoặc dùng máy khác để duyệt chính bước của mình | Từ chối dù A có quyền duyệt. Không phát sinh xác nhận hợp lệ, không thay đổi trạng thái bước. |
| A là bác sĩ duy nhất đang làm việc và chính A thực hiện bước bị dừng | Không có ngoại lệ tự duyệt. Quầy thấy bước còn chờ xác nhận, nguồn lực đang dùng được giữ. |
| A chỉ định, kỹ thuật viên T thực hiện bước bị dừng và A đáp ứng 42C | A có thể xác nhận vì A và T là hai người khác nhau. Không yêu cầu thêm một bác sĩ thứ hai chỉ vì A đã chỉ định. |

- **Truy vết**. [POS-01-S1/S3 và POS-04-S2/S3](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [mục 1.3, 1.9, 2.8, 3.2, 4.9 và 6.6](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Đã giải quyết trường hợp kiêm nhiệm còn mở ở 42C. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q44-20261221

**OC-07 · nhóm 1, mục 1.3 và 1.5 · G2 · 44A đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn A của chủ dự án cho câu hỏi “Ai được quyền quyết định tính buổi hoặc bảo lưu khi bệnh nhân dừng điều trị giữa chừng?”. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. DEC-PRODUCT-032 và [EXE-03, EXE-04-S4](../../openspec/changes/build-station-dashboard-and-execution-workflow/specs/station-dashboard-and-execution/spec.md) đã phân biệt gián đoạn tính buổi và gián đoạn bảo lưu. Bản ba vai trò cho người trực có quyền thực hiện xử lý tại quầy. Sau khi tách [Tiếp nhận và Điều phối](#oc07-q01-20261220), cần chốt người quyết định cho OC-07.
- **Sau**. Khi bệnh nhân đã bắt đầu điều trị và dừng hẳn buổi đang thực hiện giữa chừng, chỉ **Điều phối viên được cấp quyền quyết định tính hoặc bảo lưu buổi** được chọn **Tính buổi** hoặc **Bảo lưu buổi** theo thực tế và quy định của phòng khám, ghi rõ lý do. Khi chưa rõ, Điều phối viên trao đổi với bác sĩ trước khi quyết định. Lưu người quyết định, thời điểm, kết quả và lý do trên đúng lượt. Không mặc nhiên cấp quyền này theo chức danh, theo quyền ghi thay [40A](#oc07-q40-20261221) hoặc theo quyền xác nhận tiếp tục [42C](#oc07-q42-20261221).
- **Giới hạn**. Giữ lịch sử thực hiện theo từng bước, phân biệt phần đã hoàn tất, bị gián đoạn và chưa làm. Hủy kế hoạch còn lại của buổi đã dừng. Giường đã dùng phải vệ sinh. Chỉ cộng buổi đủ điều kiện một lần khi chốt vệ sinh cuối phiên theo [BR-058–060](../requirements/business-rules.md). Không đánh dấu hoàn thành thủ thuật còn dở. Không thay chỉ định, quyết định tiếp tục sau tạm dừng theo [43A](#oc07-q43-20261221) hay kết thúc cả liệu trình theo [20A](#oc07-q20-20261220).
- **Căn cứ**. Ghi âm 1 khoảng 02:41–02:49 đề cập dữ liệu bệnh án. Ghi âm 2 khoảng 00:30–00:59 nói về hoàn thiện hồ sơ trước ra viện. Hai đoạn chưa xác định người quyết định tính hoặc bảo lưu một buổi gián đoạn. 44A là quyết định của chủ dự án.
- **Đối chiếu hiện trạng**. Đọc tĩnh [ExecuteTreatment và FinishTreatment](../../src/backend/application/use-cases/treatments/execution.ts) thấy lệnh gián đoạn nhận lựa chọn tính hoặc bảo lưu theo quyền chung `execution:any`. [finish và confirmCleanup](../../src/backend/domain/clinical/execution.ts) phân biệt kết quả gián đoạn, chặn tính buổi khi chưa bắt đầu và chốt số buổi ở lần vệ sinh cuối. Chưa có bằng chứng thực thi quyền riêng theo 44A.

| Ca kiểm chứng đề nghị, tiến độ ban đầu 5/15 | Kết quả mong đợi |
|---|---|
| Hoàn tất đầy đủ chỉ định theo luồng thường | Không yêu cầu chọn cách xử lý gián đoạn. Sau khi chốt vệ sinh cuối hợp lệ, tiến độ 6/15. |
| Đã dùng giường nhưng rời đi trước thủ thuật đầu tiên | Vẫn vệ sinh giường, không được tính buổi. Tiến độ 5/15. |
| Đã xong một thủ thuật, thủ thuật thứ hai dở dang, thủ thuật thứ ba chưa làm | Điều phối viên có quyền ghi lý do và lựa chọn. Trước khi chốt vệ sinh vẫn 5/15. Sau khi chốt, Tính buổi thành 6/15, Bảo lưu buổi giữ 5/15. Cả hai giữ đúng lịch sử thực tế và liệu trình vẫn mở. |
| Người không được cấp quyền gửi quyết định hoặc hai trạm gửi các lựa chọn trái nhau cho cùng một buổi | Từ chối người không có quyền. Không ghi đè kết quả đã chốt bằng dữ liệu cũ, không cộng trùng khi gửi lại lệnh. |

- **Truy vết**. [INT-02](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md), [POS-01, POS-04 và POS-05](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [mục 1.3, 1.5 và 1.9](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). [39A](#oc07-q39-20261221) quy định số buổi bác sĩ cho phép trong ngày. 44A chưa xác định cách đối chiếu giới hạn đó khi đã thực hiện một phần nhưng bảo lưu tiến độ. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q45-20261221

**OC-07 · nhóm 1, mục 1.4 và 1.5 · G2 · 45A đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn A của chủ dự án cho câu hỏi “Buổi được bảo lưu có được tính vào giới hạn số buổi trong ngày không?”. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [39A](#oc07-q39-20261221) xác định ngày và tổng số buổi bác sĩ cho phép trong ngày. [44A](#oc07-q44-20261221) cho phép Điều phối viên có quyền bảo lưu tiến độ khi bệnh nhân dừng giữa chừng. Chưa xác định buổi được bảo lưu có sử dụng một lượt trong giới hạn ngày hay không.
- **Sau**. Khi bắt đầu thực tế bước điều trị đầu tiên, buổi đó sử dụng **một lượt trong giới hạn của ngày bắt đầu**. Bảo lưu sau khi đã bắt đầu không hoàn lại lượt này. Chưa bắt đầu điều trị thì chưa sử dụng lượt, kể cả đã tiếp nhận, đo huyết áp, phân giường hoặc nằm giường. Giường đã sử dụng vẫn phải vệ sinh. Nhiều thủ thuật trong một buổi, bàn giao, tạm dừng rồi tiếp tục cùng buổi hoặc gửi lại cùng lệnh đều không làm tăng số lượt đã dùng.
- **Phân biệt với tiến độ**. Theo [36A](#oc07-q36-20261221), [44A](#oc07-q44-20261221) và [INT-02](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md), chỉ cộng tiến độ một lần khi đủ điều kiện và chốt vệ sinh cuối phiên. Bảo lưu giữ nguyên tiến độ và lịch sử thực hiện. Khi bệnh nhân trở lại sau khi đã chốt lượt cũ, áp dụng [37B](#oc07-q37-20261221) và [38A](#oc07-q38-20261221) cho lượt mới. Còn lượt trong ngày không tự thay thế chỉ định hợp lệ. Điều phối viên không được tăng số buổi bác sĩ cho phép bằng thao tác bảo lưu.
- **Căn cứ**. Ghi âm 1 khoảng 03:35–04:06 nhắc sổ khi người bệnh quay lại. Ghi âm 2 khoảng 01:53–02:10 đề cập nhân viên xác nhận phần việc thực tế. Hai đoạn không quy định cách đếm buổi bảo lưu trong ngày. 45A là quyết định của chủ dự án.
- **Đối chiếu**. Đọc tĩnh [StartSessionStep](../../src/backend/application/use-cases/treatments/execution.ts) và [startStep, finish, confirmCleanup](../../src/backend/domain/clinical/execution.ts) thấy mốc bắt đầu buổi tách khỏi tiếp xúc giường và kết quả tính tiến độ. Các mốc này là căn cứ lập ca kiểm, chưa chứng minh ứng dụng đã kiểm giới hạn ngày theo 45A.

| Ca kiểm chứng đề nghị, đầu ngày 5/15 và được phép hai buổi | Đã dùng trong ngày | Tiến độ liệu trình |
|---|---|---|
| Nằm giường lúc 09:00, chưa bắt đầu điều trị | 0/2 | 5/15 |
| Bắt đầu bước đầu lúc 09:03, hai trạm gửi trùng lệnh hoặc chuyển sang thủ thuật tiếp theo cùng buổi | 1/2 | 5/15 |
| Tạm dừng rồi tiếp tục hợp lệ cùng buổi | 1/2 | 5/15 |
| Dừng hẳn buổi sáng, chọn bảo lưu và chốt vệ sinh cuối | 1/2 | 5/15 |
| Tiếp nhận riêng lượt chiều hợp lệ, chưa bắt đầu | 1/2 | 5/15 |
| Buổi chiều bắt đầu, sau đó hoàn thành và chốt vệ sinh cuối | 2/2 từ lúc bắt đầu | 5/15 lúc bắt đầu, 6/15 sau khi chốt |
| Xin điều trị lần thứ ba theo cùng chỉ định trong ngày | Đã đủ 2/2, không cho bắt đầu thêm theo chỉ định này | Vẫn 6/15 |

- **Truy vết**. [EXE-02-S2/S3, EXE-03-S2/S3/S5 và EXE-09-S4](../../openspec/changes/build-station-dashboard-and-execution-workflow/specs/station-dashboard-and-execution/spec.md), [POS-02-S2/S3 và POS-04](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [LAN-04-S2](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md), [mục 1.4, 1.5, 1.8, 1.9, 5.6 và 5.7](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). [35A](#oc07-q35-20261221) tách chu kỳ khóa từng mã bệnh. Chưa xác định phạm vi của giới hạn ngày khi các buổi trong ngày điều trị các mã khác nhau. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q46-20261221

**OC-07 · nhóm 1, mục 1.4 · G2 · 46A đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn A của chủ dự án cho câu hỏi “Giới hạn số buổi trong ngày áp dụng theo bệnh nhân hay theo từng mặt bệnh?”. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [35A](#oc07-q35-20261221) quy định mỗi mã bệnh có chu kỳ khóa độc lập. [36A](#oc07-q36-20261221) chốt một mặt bệnh mỗi buổi. [39A](#oc07-q39-20261221) và [45A](#oc07-q45-20261221) xác định số buổi được phép và thời điểm sử dụng lượt. Chưa chốt cách đếm khi các buổi cùng ngày điều trị các mã bệnh khác nhau.
- **Sau**. Mỗi bệnh nhân có **một giới hạn chung cho ngày áp dụng** theo chỉ định bác sĩ. Tính mỗi buổi đã thực sự bắt đầu trong ngày đúng một lần trên tất cả các mã bệnh của người đó, kể cả buổi được bảo lưu sau khi đã bắt đầu. Đổi mã bệnh, đổi thủ thuật hoặc đổi ca không đặt lại số đã dùng. Không cộng dồn hạn mức theo từng mã. Khi đã hết lượt, muốn điều trị thêm phải có chỉ định hợp lệ của bác sĩ cho phép thêm buổi trong ngày đó. Giữ nguyên các lượt đã sử dụng.
- **Giới hạn**. Khi còn lượt, vẫn phải kiểm tra chỉ định và trạng thái khóa của đúng mặt bệnh theo [31B](#oc07-q31-20261221), [33B](#oc07-q33-20261221) và [35A](#oc07-q35-20261221). Mở khóa mặt bệnh không tăng số lượt được phép. Chỉ tiếp nhận riêng sau khi chốt lượt trước theo [37B](#oc07-q37-20261221) và [38A](#oc07-q38-20261221). Tiến độ liệu trình vẫn theo [44A](#oc07-q44-20261221). Hai buổi là ví dụ, không phải giới hạn cố định.
- **Căn cứ**. Ghi âm 1 khoảng 02:41–02:49 nhắc dữ liệu bệnh án. Ghi âm 2 khoảng 00:14–00:42 mô tả khám, chỉ định và thực hiện thủ thuật. Hai đoạn chưa xác định cách tính giới hạn khi đổi mã bệnh trong ngày. 46A là quyết định của chủ dự án.
- **Đối chiếu**. Đọc tĩnh [OrderInput](../../src/backend/application/use-cases/treatments/orders.ts) và [startStep](../../src/backend/domain/clinical/execution.ts) thấy tổng buổi liệu trình, mã bệnh và mốc bắt đầu thực tế. Chưa có bằng chứng thực thi giới hạn theo bệnh nhân và ngày. [INT-05 và INT-06](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md) còn quy định giới hạn thủ thuật và rà soát mã bệnh. 46A chưa thay đổi các ngưỡng cũ.

| Ca kiểm chứng đề nghị, bệnh nhân P được phép hai buổi trong ngày | Kết quả mong đợi |
|---|---|
| P bắt đầu điều trị X01 buổi sáng, đã chốt lượt. Chiều bắt đầu điều trị X02 theo chỉ định hợp lệ | Sáng 1/2, chiều 2/2. Hai mã vẫn giữ chu kỳ khóa độc lập. |
| Buổi sáng của P được bảo lưu sau khi bắt đầu, buổi chiều đổi sang X02 | P đã dùng 1/2 trước khi bắt đầu buổi chiều. Bảo lưu không hoàn lại lượt. |
| P còn một lượt nhưng X02 đang khóa | Không cho điều trị X02 khi chưa đủ điều kiện. Vẫn 1/2. Không tự đổi sang mã khác. |
| P đã dùng 2/2, đề nghị thêm buổi cho X03 hoặc vừa mở khóa X01 | Không cho bắt đầu lần thứ ba theo giới hạn hiện tại, kể cả khi quầy khác còn hiển thị dữ liệu cũ. |
| Bệnh nhân Q cũng điều trị X01 cùng ngày | Số lượt đã dùng của P không ảnh hưởng đến Q. |

- **Truy vết**. [POS-02-S2/S3 và POS-04](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [LAN-04-S1/S2](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md), [mục 1.4, 1.8, 1.9, 5.6 và 5.7](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Đã giải quyết phần còn mở ở 45A. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q47-20261221

**OC-07 · nhóm 1, mục 1.2 và 1.4 · G1/G2 · 47A đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn A của chủ dự án sau khi điều chỉnh câu 47 về xử lý giới hạn 21 lần. Chủ dự án yêu cầu hỗ trợ cả ba chế độ ngay trong đợt triển khai này, mặc định khóa theo mặt bệnh cho khách hàng hiện tại. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [INT-05](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md) áp dụng giới hạn theo từng thủ thuật. [Quyết định 31B](#oc07-q31-20261221) và [35A](#oc07-q35-20261221) xác định khóa theo từng mặt bệnh. Hai đề xuất ban đầu là bỏ giới hạn thủ thuật hoặc chỉ cảnh báo. **47A là lựa chọn sau khi sửa câu hỏi**, thay cả hai đề xuất ban đầu. Không hoãn hai chế độ còn lại sang đợt sau.
- **Sau**. Phòng khám chọn một trong ba chế độ dưới đây. Với khách hàng hiện tại, mặc định **Theo mặt bệnh**. Không chọn riêng cho từng bệnh nhân hoặc từng lượt. Theo [quy định cấu hình](../requirements/configurable-dispatch.md) và [CAT-05, CAT-09-S3](../../openspec/changes/define-core-clinical-resources-and-catalog/specs/clinical-resources-and-catalog/spec.md), chỉ OWNER/ADMIN quản lý cấu hình theo phiên bản được duyệt. Lưu người thay đổi, thời điểm và nội dung thay đổi. Giữ lịch sử điều trị, các lần xác nhận và số liệu đã ghi khi đổi chế độ.

| Chế độ tại phòng khám | Điều kiện áp dụng cho lượt đang xét |
|---|---|
| Theo mặt bệnh | Kiểm tra khóa theo bệnh nhân và mã bệnh. Không chặn theo số lần lặp thủ thuật của INT-05. |
| Theo thủ thuật | Kiểm tra từng thủ thuật theo bệnh nhân theo INT-05. Không chặn do hết chu kỳ ngày của mặt bệnh. |
| Kết hợp | Cả mặt bệnh và từng thủ thuật trong chỉ định đều phải đạt. Nêu đủ nguyên nhân nếu cả hai cùng chặn. Xử lý một điều kiện không tự gỡ điều kiện còn lại. |

- **Tham số độc lập**. Chu kỳ mặt bệnh khởi tạo 7 ngày lịch, tính cả ngày bắt đầu khám hoặc ngày mở lại và cả ngày vắng theo [28](#oc07-q28-20261221), [29A](#oc07-q29-20261221) và [34A](#oc07-q34-20261221). Khi khóa, cần bác sĩ có quyền, căn cứ và lý do theo [32C](#oc07-q32-20261221) và [33B](#oc07-q33-20261221). Giới hạn thủ thuật khởi tạo 21 lần hoàn tất riêng biệt. Sau khi đạt ngưỡng, phải hoàn tất một thủ thuật khác rồi chờ đủ khoảng thời gian cấu hình, khởi tạo 7 × 24 giờ kể từ lần hoàn tất thay thế. Hai khoảng thời gian có mốc khác nhau, thay một giá trị không làm đổi giá trị kia. Không ghi cứng các con số.
- **Giới hạn**. Cả ba chế độ vẫn kiểm tra chỉ định, [giới hạn chung theo bệnh nhân trong ngày](#oc07-q46-20261221) và các điều kiện khác đang có hiệu lực. Giữ đúng chẩn đoán, không tự đổi mã. Rà soát sau chuỗi lượt cùng mã chính theo INT-06 là yêu cầu riêng, 47A không bãi bỏ hay đổi ngưỡng này. Không tự động đổi chế độ để vượt chặn.
- **Căn cứ**. Ghi âm 1 khoảng 02:41–02:49 và 03:48–04:03 nhắc bệnh án và sổ khám. Ghi âm 2 khoảng 00:06–00:13 đề cập đoạn bị gián đoạn, 00:14–00:42 mô tả khám, thủ thuật và hồ sơ. Hai đoạn không xác nhận khách hàng yêu cầu cả ba chế độ. Quy tắc mặt bệnh do chủ dự án [bổ sung sau đoạn thiếu](#oc07-wait-7d-20261221). Hỗ trợ ba chế độ là quyết định phạm vi sản phẩm của chủ dự án.
- **Đối chiếu**. Đọc tĩnh [evaluateOrder và diagnosisReview](../../src/backend/domain/clinical/history.ts) thấy kiểm tra số lần theo thủ thuật, thời gian chờ từ lần thay thế và rà soát theo chuỗi mã chính. Chưa có bằng chứng thực thi ba chế độ. Cần trình sửa [POS-02, POS-03, POS-04](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) và các yêu cầu liên quan ở OC-02–05, gồm [EXE-04-S3/S6](../../openspec/changes/build-station-dashboard-and-execution-workflow/specs/station-dashboard-and-execution/spec.md). Không bỏ kiểm tra chuyên môn bằng công tắc tại quầy.

| Ca kiểm chứng đề nghị với các điều kiện khác đều đạt | Theo mặt bệnh | Theo thủ thuật | Kết hợp |
|---|---|---|---|
| Mặt bệnh còn hiệu lực và thủ thuật còn được phép | Đạt | Đạt | Đạt |
| Mặt bệnh bị khóa, thủ thuật còn được phép | Chặn do mặt bệnh | Đạt | Chặn do mặt bệnh |
| Mặt bệnh còn hiệu lực, thủ thuật đã đủ 21 lần và chưa đủ điều kiện quay lại theo cấu hình khởi tạo | Đạt | Chặn do thủ thuật | Chặn do thủ thuật |
| Cả hai điều kiện không đạt | Chặn do mặt bệnh | Chặn do thủ thuật | Chặn, nêu cả hai lý do |
| Bác sĩ vừa mở lại mặt bệnh hợp lệ, thủ thuật vẫn chưa đủ điều kiện quay lại | Đạt | Chặn do thủ thuật | Vẫn chặn do thủ thuật |

- **Kế hoạch và giới hạn kiểm chứng**. [Mục 1.2, 1.4, 1.8–1.10](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) cần tính cả ba chế độ trong phạm vi bắt buộc, gồm cấu hình, phân quyền, kiểm lại khi duyệt, phân công và bắt đầu, lịch sử khi đổi chế độ và trường hợp trạm giữ dữ liệu cũ. Dự báo cũ 150–210 giờ so với 90 giờ giả định trong 15 ngày chưa tách phần tăng thêm của 47A. Cần ước lượng lại tại G1, chưa có căn cứ cam kết mốc bàn giao. Chưa duyệt trọn G1/G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q48-20261221

**OC-07 · nhóm 1, mục 1.3 và 1.4 · G2 · 48A đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn A của chủ dự án cho câu hỏi “Ai được quyền xác nhận rà soát khi bệnh nhân đạt ngưỡng 42 lượt liên tiếp cùng mã bệnh?”. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [81A](#arch-review-q75-q82-20261216) và [INT-06-S2–S5](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md) yêu cầu rà soát riêng từng lượt sau ngưỡng. [33B](#oc07-q33-20261221) quy định quyền mở khóa mặt bệnh. Chưa chốt ai được rà soát trong mô hình tài khoản cá nhân của OC-07.
- **Sau**. Chủ phòng khám hoặc Quản trị viên cấp và thu hồi **quyền rà soát chẩn đoán** riêng cho từng tài khoản bác sĩ có thẩm quyền. Có thể cấp cho một hoặc nhiều bác sĩ. Kiểm tra tài khoản, liên kết nhân viên, quyền hiện hành và phạm vi lượt trên máy chủ khi xác nhận. Quyền quản trị tài khoản, xác nhận chỉ định hoặc mở khóa mặt bệnh không tự cấp quyền rà soát. Quyền rà soát cũng không cho phép mở khóa. Có thể cấp cả hai cho cùng một bác sĩ.
- **Phạm vi**. Áp dụng độc lập với cả ba chế độ của [47A](#oc07-q47-20261221). Khi đã hoàn tất đủ số lượt liên tiếp cùng mã chính theo ngưỡng cấu hình, khởi tạo 42, mỗi lượt tiếp theo còn đủ ngưỡng phải có quyết định mới đúng người bệnh, lượt, mã và lịch sử hiện hành. Lưu bác sĩ, tài khoản, thời điểm, kết quả, căn cứ và lý do. Giữ mã nếu đúng thực tế, không tự đổi mã. Nếu thiếu xác nhận, giữ lượt chờ xử lý theo [POS-02-S3](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), chưa xếp điều trị hoặc giữ giường.
- **Căn cứ**. Ghi âm 1 khoảng 02:41–02:49 đề cập dữ liệu bệnh án. Ghi âm 2 khoảng 00:14–00:42 mô tả khám, thủ thuật và hồ sơ. Hai đoạn chưa nêu ngưỡng 42 hoặc người được rà soát. Ngưỡng xuất phát từ đặc tả hiện hành. Việc cấp quyền theo từng tài khoản bác sĩ là quyết định của chủ dự án.
- **Đối chiếu hiện trạng**. Đọc tĩnh [ma trận quyền](../../src/backend/domain/identity/permissions.ts), [ConfirmOrder](../../src/backend/application/use-cases/treatments/orders.ts) và [diagnosisReview](../../src/backend/domain/clinical/history.ts) thấy mã đã kiểm `diagnosis:review` khi đạt ngưỡng và đối chiếu đúng lượt. Bản ba vai trò đang cấp quyền đó cho cả OWNER, ADMIN và TEAM_LEAD. Cần trình sửa mô hình cấp quyền theo [SEC-02](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md). Không tự chuyển quyền cũ sang tài khoản bác sĩ.

| Ca kiểm chứng đề nghị với ngưỡng khởi tạo | Kết quả mong đợi |
|---|---|
| Đã hoàn tất 41 lượt liên tiếp cùng mã, chuẩn bị lượt 42 | Chưa yêu cầu rà soát do ngưỡng này. Các điều kiện khác vẫn áp dụng. |
| Đã hoàn tất 42 lượt cùng mã, bác sĩ được cấp quyền rà soát lượt 43 | Cho ghi quyết định có căn cứ và lý do cho đúng lượt. Không tự mở khóa mặt bệnh. |
| Bác sĩ chỉ được mở khóa hoặc chỉ được xác nhận chỉ định | Từ chối cả khi gửi lệnh rà soát trực tiếp. Mở khóa thành công không làm mất yêu cầu rà soát. |
| Lượt 43 đã hoàn tất cùng mã, dùng lại xác nhận đó cho lượt 44 | Yêu cầu quyết định mới cho lượt 44. Không tự tạo xác nhận hoặc đổi mã. |
| Bác sĩ đang mở hồ sơ trên hai máy, quyền rà soát bị thu hồi trước khi gửi | Từ chối lệnh mới từ cả hai máy, giữ nguyên các quyết định hợp lệ đã ghi. |

- **Truy vết**. [POS-01-S1–S3, POS-02-S3 và POS-03](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [LAN-03-S2](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md), [mục 1.3, 1.4, 1.8, 1.10 và 6.3](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa chốt cách thao tác khi một lượt đồng thời cần mở khóa và rà soát. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q49-20261221

**OC-07 · nhóm 1, mục 1.3 và 1.4 · G2 · 49A đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn A của chủ dự án cho câu hỏi “Khi một bệnh nhân đồng thời cần mở khóa mặt bệnh và rà soát chẩn đoán, bác sĩ thao tác như thế nào?”. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [33B](#oc07-q33-20261221) và [48A](#oc07-q48-20261221) tách quyền mở khóa mặt bệnh và quyền rà soát chẩn đoán. Chưa chốt số lần thao tác khi cùng lượt cần cả hai quyết định.
- **Sau**. Khi cùng phát sinh hai yêu cầu, bác sĩ có đủ quyền được xem xét cả hai, nhập đủ căn cứ và lý do cho từng nội dung rồi **xác nhận một lần, lưu riêng hai quyết định**. Thể hiện rõ cả hai nội dung trước khi xác nhận. Kiểm riêng từng quyền, điều kiện và căn cứ. Mỗi quyết định truy được bệnh nhân, mã bệnh, lượt liên quan, bác sĩ, tài khoản, thời điểm, kết quả, căn cứ và lý do. Không tự suy ra một quyết định từ quyết định kia.
- **Phạm vi hiệu lực**. Mở khóa thành công bắt đầu chu kỳ mới cho đúng bệnh nhân và mã bệnh theo [34A](#oc07-q34-20261221). Rà soát chỉ có hiệu lực cho đúng lượt và lịch sử đã kiểm theo [INT-06-S2–S5](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md). Không dùng lại rà soát ở lượt sau. Vẫn kiểm các điều kiện khác, gồm [46A](#oc07-q46-20261221) và [47A](#oc07-q47-20261221).
- **Chỉ có một quyền**. Bác sĩ chỉ được xác nhận riêng nội dung thuộc quyền mình. Lưu đúng người đã quyết định, giữ phần còn thiếu trên cùng lượt để bác sĩ có quyền xử lý. Chưa đưa vào hàng chờ điều trị hoặc giữ giường khi còn thiếu điều kiện. Không bắt người sau ký lại quyết định trước còn hiệu lực.
- **Căn cứ**. Ghi âm 1 khoảng 02:41–02:49 nhắc dữ liệu bệnh án. Ghi âm 2 khoảng 02:10–02:35 trao đổi về giảm thao tác. Hai đoạn không quy định việc xác nhận đồng thời. 49A là quyết định của chủ dự án. Đọc tĩnh [ConfirmOrder](../../src/backend/application/use-cases/treatments/orders.ts) và [diagnosisReview](../../src/backend/domain/clinical/history.ts) thấy đã kiểm rà soát theo lượt, chưa có bằng chứng ứng dụng lưu cả hai quyết định theo 49A.
- **Đề xuất kiểm chứng kỹ thuật**. Theo [thiết kế giao dịch OC-07](../../openspec/changes/enable-multi-workstation-clinic-workflow/design.md) và [LAN-03-S2, LAN-04-S2](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md), khi gửi chung thì kiểm lại cả hai quyền và phiên bản trên máy chủ, ghi cả hai quyết định, nhật ký và kết quả chống lặp trong một giao dịch. Nếu một phần không còn hợp lệ, từ chối cả lệnh chung và báo phần cần kiểm tra, không tự chuyển thành xác nhận riêng. Phân biệt với việc chủ động gửi một quyết định trong phạm vi được phép.

| Ca kiểm chứng đề nghị | Kết quả mong đợi |
|---|---|
| Lượt 43 vừa cần mở khóa mã X01 vừa cần rà soát. Bác sĩ A có cả hai quyền, đủ căn cứ và xác nhận chung | Một thao tác, hai quyết định truy vết riêng. Chu kỳ mới của X01 bắt đầu một lần. Rà soát chỉ áp dụng cho lượt 43. |
| A chỉ được mở khóa, B chỉ được rà soát | A xác nhận riêng mở khóa. Lượt còn chờ rà soát. B xử lý phần còn thiếu trên cùng lượt. Giữ đúng người xác nhận từng phần. |
| Đã mở màn hình với hai quyền, sau đó mất một quyền hoặc dữ liệu bị đổi ở máy khác trước khi ghi | Lệnh chung bị từ chối, không ghi một nửa hoặc ghi đè quyết định hợp lệ từ trạm khác. |
| Đã lưu thành công nhưng máy trạm mất phản hồi | Đối chiếu và gửi lại cùng lệnh đúng quyền thì nhận kết quả cũ, không nhân đôi hai quyết định hay dời ngày mở khóa. |
| Lượt 44 vẫn đủ ngưỡng rà soát và mặt bệnh còn hiệu lực | Chỉ yêu cầu rà soát mới, không bắt mở khóa lại. |

- **Truy vết**. [POS-01, POS-02-S3, POS-03 và POS-06-S1](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [mục 1.3, 1.4, 1.8, 1.10 và 6.3](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa chốt cách chuyển phần còn thiếu tới bác sĩ có quyền. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q50-20261221

**OC-07 · nhóm 1, mục 1.3 và 1.4 · G2 · 50A đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn A của chủ dự án cho câu hỏi “Khi bác sĩ không đủ quyền, phần mềm chuyển yêu cầu phê duyệt cho người khác như thế nào?”. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [33B](#oc07-q33-20261221) và [48A](#oc07-q48-20261221) tách quyền mở khóa mặt bệnh và rà soát chẩn đoán. [49A](#oc07-q49-20261221) giữ phần còn thiếu trên cùng lượt. Chưa chốt có chọn bác sĩ nhận, tự phân công một người hay dùng chung danh sách.
- **Sau**. Khi bác sĩ phụ trách thiếu quyền, phần mềm tự đưa **phần còn cần phê duyệt** vào danh sách chờ chung của các bác sĩ có quyền tương ứng và được phép xử lý yêu cầu đó. Không phải chọn người nhận, không tự gán riêng cho một người, không phân lại bàn khám hoặc chuyển quyền phụ trách toàn bộ lượt. Mỗi người dùng tài khoản cá nhân, chỉ thấy yêu cầu và thông tin thuộc phạm vi được phép. Nếu một quyết định đã có hiệu lực thì giữ nguyên người xác nhận, căn cứ và thời điểm, không yêu cầu ký lại.
- **Xử lý đồng thời**. Nhiều bác sĩ có thể thấy cùng một yêu cầu. Với từng nội dung còn chờ, chỉ quyết định hợp lệ đầu tiên được máy chủ ghi nhận có hiệu lực. Khi đã xử lý, loại đúng phần đó khỏi danh sách chờ trên các trạm, giữ lịch sử và các phần khác chưa giải quyết. Lệnh dựa trên dữ liệu cũ không được ghi đè. Kiểm lại quyền, người bệnh, lượt, nội dung và phiên bản khi ghi. Khi chưa có bác sĩ đủ quyền, giữ yêu cầu chờ trên chính lượt, chưa đưa vào hàng chờ điều trị hoặc giữ giường theo [32C](#oc07-q32-20261221) và [POS-02-S3](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md).
- **Căn cứ**. Ghi âm 1 khoảng 00:00–00:28 đề cập kết nối các máy trong mạng nội bộ. Ghi âm 2 khoảng 02:10–02:35 đề cập giảm thao tác. Hai đoạn chưa xác định cách chuyển yêu cầu giữa bác sĩ. Lựa chọn của chủ dự án tương tự nguyên tắc danh sách chung ở [24A](#oc07-q24-20261220), không cấp quyền phê duyệt chuyên môn cho Phòng hồ sơ.
- **Đối chiếu**. [POS-01, POS-03 và POS-06](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) giới hạn truy cập theo nhiệm vụ, phân biệt người khám với người xác nhận và yêu cầu kiểm lại khi dữ liệu thay đổi. Khi trình sửa [thiết kế OC-07](../../openspec/changes/enable-multi-workstation-clinic-workflow/design.md), cần nêu rõ phạm vi xem một yêu cầu phê duyệt độc lập với quyền nhận lượt khám. Đọc tĩnh [ConfirmOrder](../../src/backend/application/use-cases/treatments/orders.ts) thấy kiểm quyền rà soát khi xác nhận chỉ định, chưa có bằng chứng thực thi danh sách chung theo 50A.

| Ca kiểm chứng đề nghị | Kết quả mong đợi |
|---|---|
| A chỉ có quyền mở khóa và đã mở khóa. B có cả hai quyền, C chỉ được rà soát | B và C cùng thấy phần rà soát còn thiếu trên đúng lượt. Người chỉ có quyền mở khóa không thấy yêu cầu rà soát trong danh sách cần duyệt. Không tạo lượt khám mới. |
| B và C cùng gửi xác nhận cho phần rà soát, B được ghi hợp lệ trước | Giữ quyết định của B và lần mở khóa của A. C thấy yêu cầu đã được xử lý, không ghi đè hoặc tạo thêm quyết định. Gửi lại cùng lệnh sau mất phản hồi không nhân đôi kết quả. |
| C đã mở yêu cầu rồi bị thu hồi quyền | Các phiên cũ của C không thể ghi bằng quyền cũ. Yêu cầu chưa được xử lý vẫn còn cho B nếu B đủ quyền. |
| Chưa có bác sĩ đủ quyền xử lý | Lượt vẫn chờ, không tự duyệt, không giữ giường. Khi có người đủ quyền và đúng phạm vi, người đó thấy chính yêu cầu đang chờ. |

- **Truy vết**. [LAN-03-S2, LAN-04-S2/S3](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md), [mục 1.3, 1.4, 1.8, 1.10, 4.3, 5.5 và 6.3](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Đã giải quyết phần chuyển yêu cầu còn mở ở 49A. Chưa chốt cách phân biệt yêu cầu thiếu thông tin và quyết định không phê duyệt. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q51-20261221

**OC-07 · nhóm 1, mục 1.3 và 1.4 · G2 · 51A đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn A của chủ dự án cho câu hỏi “Khi bác sĩ không đồng ý phê duyệt, phần mềm xử lý như thế nào?”. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [49A](#oc07-q49-20261221) tách từng quyết định chuyên môn. [50A](#oc07-q50-20261221) chuyển phần còn thiếu vào danh sách chờ của bác sĩ có quyền. Chưa phân biệt trường hợp thiếu căn cứ với trường hợp đã có đủ thông tin và bác sĩ không đồng ý.
- **Sau**. Bác sĩ có thẩm quyền chọn một trong ba kết quả cho từng nội dung theo [33B](#oc07-q33-20261221) và [48A](#oc07-q48-20261221). Lưu người xử lý, thời điểm, kết quả, căn cứ và lý do trên đúng yêu cầu, lượt và bệnh nhân. Giữ lịch sử các lần xử lý.

| Kết quả | Hệ quả |
|---|---|
| Phê duyệt | Hoàn tất nội dung đã duyệt. Chỉ áp dụng hiệu lực của quyết định tương ứng, kiểm các điều kiện còn lại trước khi xếp điều trị. |
| Yêu cầu bổ sung | Nêu rõ thông tin còn thiếu, trả về bác sĩ phụ trách trên cùng lượt. Tạm rút nội dung đó khỏi danh sách chờ duyệt. Sau khi bổ sung và gửi lại, yêu cầu trở về danh sách đúng quyền theo 50A, giữ lịch sử lần trả. |
| Không phê duyệt | Ghi lý do, kết thúc yêu cầu và loại khỏi danh sách chờ. Nếu từ chối mở khóa thì mặt bệnh vẫn khóa. Không chuyển nguyên yêu cầu đó sang bác sĩ khác để duyệt lại. Chỉ được gửi lại khi có căn cứ mới, bảo toàn quyết định cũ. |

- **Giới hạn**. Khi điều kiện bắt buộc chưa đạt, chưa xếp điều trị, chưa giữ giường. Một quyết định không tự phê duyệt hoặc hủy quyết định khác. Kết thúc yêu cầu không tự cộng buổi, kết thúc liệu trình hay ghi nhận ra viện theo [19A](#oc07-q19-20261220) và [20A](#oc07-q20-20261220). Phân biệt trả yêu cầu chuyên môn cho bác sĩ với [yêu cầu bổ sung của Phòng hồ sơ](#oc07-q18-20261220).
- **Căn cứ**. Ghi âm 1 khoảng 02:41–02:49 đề cập dữ liệu bệnh án. Ghi âm 2 khoảng 00:30–00:59 nói về hoàn thiện hồ sơ. Hai đoạn chưa mô tả bác sĩ từ chối hoặc trả yêu cầu phê duyệt chuyên môn. Ba kết quả trên là quyết định của chủ dự án.
- **Đối chiếu**. Đọc tĩnh [ConfirmOrder](../../src/backend/application/use-cases/treatments/orders.ts) và [INT-06](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md) thấy quyết định tiếp tục hoặc điều chỉnh chẩn đoán. Hai kết quả đó không thể hiện đủ ba cách xử lý yêu cầu theo 51A. [BR-003](../requirements/business-rules.md) và [CheckInPatientVisit](../../src/backend/application/use-cases/patients/visits.ts) giới hạn một lượt hoạt động mỗi người. Cần phân biệt kết thúc yêu cầu với việc xử lý lượt chờ khi bệnh nhân ra về.

| Ca kiểm chứng đề nghị | Kết quả mong đợi |
|---|---|
| Bác sĩ B phê duyệt yêu cầu mở khóa, vẫn thiếu rà soát | Ghi nhận mở khóa đúng một lần. Chỉ phần rà soát còn chờ. |
| B yêu cầu A bổ sung, C đang mở bản cũ trên máy khác | C không thể duyệt bản cũ. A thấy rõ phần cần bổ sung và gửi lại trên đúng lượt. Bác sĩ đủ quyền kiểm bản cập nhật. |
| B không phê duyệt mở khóa, C thử xác nhận trên màn hình cũ hoặc gửi lại nguyên căn cứ | Giữ khóa và lý do của B. Không tạo yêu cầu chờ trùng, không ghi đè quyết định. |
| Có căn cứ mới sau lần không phê duyệt | Cho gửi lại để bác sĩ có quyền xem xét, truy được lần từ chối trước. Không tự mở khóa, tự duyệt hoặc tạo thêm lượt điều trị. |

- **Truy vết**. [POS-02-S3, POS-03 và POS-06-S1](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [LAN-03-S2, LAN-04-S2/S3](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md), [mục 1.3, 1.4, 1.8, 4.3, 4.5 và 5.5](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Đã giải quyết điểm còn mở tại 50A. Còn mở quyền xác nhận kết thúc lượt chờ nếu bệnh nhân ra về sau khi không được phê duyệt và chưa điều trị. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q52-20261221

**OC-07 · nhóm 1, mục 1.3 và 1.4 · G2 · 52A đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn A của chủ dự án cho câu hỏi “Ai được quyền kết thúc lượt tiếp nhận khi bệnh nhân không được phê duyệt và ra về?”. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [51A](#oc07-q51-20261221) kết thúc yêu cầu khi bác sĩ không phê duyệt. [BR-003](../requirements/business-rules.md) chỉ cho phép một lượt đang hoạt động mỗi bệnh nhân. Chưa xác định người xác nhận ra về sau khi tách quyền [Tiếp nhận và Điều phối](#oc07-q01-20261220).
- **Sau**. Khi bác sĩ đã ghi **Không phê duyệt**, bệnh nhân thực sự ra về và chưa điều trị, nhân viên **Tiếp nhận hoặc Điều phối viên được cấp quyền** xác nhận **Kết thúc lượt – Không điều trị**. Một người có quyền xác nhận một lần là đủ. Hệ thống dùng lại lý do từ đúng quyết định không phê duyệt, không yêu cầu nhập lại. Giữ lịch sử lần đến, bác sĩ quyết định và lý do, lưu riêng tài khoản xác nhận ra về và thời điểm. Không tự đóng lượt ngay khi bác sĩ không phê duyệt.
- **Giới hạn**. Chỉ đóng lượt chờ tương ứng, không thay đổi quyết định chuyên môn hoặc trạng thái khóa. Không cộng tiến độ, không sử dụng lượt điều trị trong ngày theo [45A](#oc07-q45-20261221), không kết thúc liệu trình hay ghi nhận ra viện theo [19A](#oc07-q19-20261220) và [20A](#oc07-q20-20261220). Nếu đã bắt đầu điều trị thì không dùng 52A, xử lý dừng giữa chừng theo [44A](#oc07-q44-20261221). Không bỏ qua xác minh sử dụng giường hoặc vệ sinh khi đã có tiếp xúc. Phân biệt với tạm vắng và hoãn do hết công suất theo [INT-09 và INT-12](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md).
- **Khi quay lại**. Sau khi lượt cũ đã đóng, chỉ tiếp nhận lượt mới khi người bệnh thực sự trở lại và đủ điều kiện tiếp nhận. Kiểm lại chỉ định và điều kiện hiện hành. Không mở lại lượt cũ, không tự gửi lại yêu cầu đã bị từ chối khi chưa có căn cứ mới theo 51A.
- **Căn cứ**. Ghi âm 1 khoảng 03:35–04:06 đề cập khám và sổ khi quay lại. Ghi âm 2 khoảng 00:30–00:59 nói về hoàn thiện hồ sơ và ra viện. Hai đoạn chưa xác định người xác nhận ra về khi chưa điều trị. 52A là quyết định của chủ dự án.
- **Đối chiếu**. Đọc tĩnh [CheckInPatientVisit và CancelWaitingVisit](../../src/backend/application/use-cases/patients/visits.ts), [waitingChange](../../src/backend/domain/clinical/intake.ts) và [ma trận quyền](../../src/backend/domain/identity/permissions.ts) thấy bản ba vai trò có kiểm quyền `visits:cancel`, lý do, người bệnh, mã và phiên bản lượt. Chưa có bằng chứng thực thi việc dùng lại lý do từ 51A hoặc cấp quyền theo hai vị trí mới. Không suy ra quyền hủy các loại lượt khác từ 52A.

| Ca kiểm chứng đề nghị | Kết quả mong đợi |
|---|---|
| Đang 6/15, bác sĩ không phê duyệt mở khóa, bệnh nhân vẫn ở phòng khám | Chỉ kết thúc yêu cầu. Giữ lượt đang mở, chưa xếp điều trị hoặc giữ giường. |
| Bệnh nhân đã về, chưa điều trị. Thử riêng với Tiếp nhận và Điều phối viên có quyền | Mỗi trường hợp chỉ cần một người xác nhận ra về. Dùng lại lý do, lưu đúng người thao tác, giữ 6/15 và liệu trình còn mở. |
| Nhân viên không có quyền, chọn nhầm lượt hoặc lượt đã chuyển sang điều trị | Từ chối, giữ nguyên trạng thái thực tế. Không tự giải phóng tài nguyên. |
| Hai quầy cùng xác nhận ra về hoặc gửi lại sau khi mất phản hồi | Chỉ đóng đúng lượt một lần, không ghi đè người xác nhận thành công. Lệnh cũ không được đóng lượt mới. |
| Bệnh nhân quay lại cùng ngày sau khi lượt trước đã đóng | Cho tiếp nhận lượt mới khi đủ điều kiện. Lượt trước không tiêu hao giới hạn ngày. Vẫn giữ lịch sử và kiểm lại căn cứ theo 51A. |

- **Truy vết**. [POS-01, POS-02-S1/S3 và POS-06-S1](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [LAN-03-S2 và LAN-04-S1/S2](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md), [mục 1.3, 1.4, 1.8, 5.6 và 6.4](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Đã giải quyết điểm còn mở ở 51A. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q53-20261221

**OC-07 · nhóm 1, mục 1.3 và 1.4 · G2 · 53A đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn A của chủ dự án cho câu hỏi “Ai được quyền xác nhận khi bệnh nhân điều trị vượt tổng số buổi của liệu trình?”. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [Quyết định ba vai trò](#desk-roles-20261218), [ma trận quyền](../architecture/03-backend-lld.md#5-ma-tran-quyen-hanh-dong) và [INT-14-S8](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md) cho OWNER, ADMIN và TEAM_LEAD có quyền xác nhận cảnh báo từng lượt vượt. Khi tách [Tiếp nhận và Điều phối](#oc07-q01-20261220), cần xác định vị trí xử lý tại quầy.
- **Sau**. Với liệu trình còn mở đã đủ hoặc vượt tổng được duyệt, Tiếp nhận thấy số buổi đã tính, tổng đã duyệt, số dự kiến sau lượt này và số vượt, rồi chuyển cho **Điều phối viên được cấp quyền xác nhận vượt**. Người có quyền đối chiếu căn cứ cho buổi đang xét, xác nhận và ghi lý do cho đúng lượt. Lưu người xác nhận, thời điểm, lượt, liệu trình và số liệu tại lúc xác nhận. OWNER/ADMIN giữ quyền hiện hành trong phạm vi được cấp. Quyền Tiếp nhận, quyền bác sĩ xác nhận chỉ định hoặc quyền tính và bảo lưu theo [44A](#oc07-q44-20261221) không tự cấp quyền xác nhận vượt. Người kiêm nhiệm phải thao tác trong phạm vi được cấp.
- **Giới hạn**. Trước khi được xác nhận hợp lệ, giữ mốc chờ, chưa gán hoặc giữ giường, kể cả khi điều phối tự động. Xác nhận chỉ cho lượt hiện tại, không điều chỉnh tổng đã duyệt, không tự phân giường hay bắt đầu điều trị, không đóng hoặc mở lại liệu trình. Không thay thế chỉ định của bác sĩ, [giới hạn theo ngày](#oc07-q46-20261221), [quy tắc khóa](#oc07-q47-20261221) hoặc [rà soát chẩn đoán](#oc07-q48-20261221). Khi tiến độ hay lịch sử thay đổi, phải kiểm lại trước khi gán và bắt đầu. Giữ kết quả thực tế theo [BR-060 và BR-083](../requirements/business-rules.md).
- **Căn cứ**. Ghi âm 1 khoảng 03:35–04:06 nhắc người bệnh quay lại và sổ khám. Ghi âm 2 khoảng 00:30–00:59 đề cập hoàn thiện hồ sơ trước ra viện. Hai đoạn chưa xác định người xác nhận vượt tổng buổi. Vị trí xử lý trong mô hình mới do chủ dự án quyết định.
- **Đối chiếu hiện trạng**. Đọc tĩnh [AcknowledgeCourseOverrun và CloseCourse](../../src/backend/application/use-cases/treatments/courses.ts) cùng [mã quyền](../../src/backend/domain/identity/permissions.ts) thấy `course:ack-overrun` tách khỏi `course:close`. Lệnh xác nhận kiểm đúng lượt, tiến độ và ca. Chưa có bằng chứng thực thi phân quyền sau khi tách vị trí tại quầy.

| Ca kiểm chứng đề nghị, liệu trình mở có tổng 15 | Kết quả mong đợi |
|---|---|
| Đang 14/15, buổi 15 đủ điều kiện | Không yêu cầu xác nhận vượt. Khi chốt vệ sinh cuối phiên hợp lệ, tiến độ 15/15, không tự đóng liệu trình. |
| Đang 15/15, bệnh nhân đến lần tiếp theo | Hiển thị dự kiến 16/15, vượt 1. Tiếp nhận chuyển xử lý, không được tự xác nhận bằng quyền Tiếp nhận. Chưa giữ giường. |
| Điều phối viên có quyền xác nhận kèm lý do, buổi đủ điều kiện tính và đã chốt vệ sinh cuối | Ghi 16/15 đúng một lần. Không tăng tổng lên 16. Lượt sau dự kiến 17/15 cần xác nhận mới. |
| Đã bắt đầu buổi vượt từ 15/15, sau đó dừng và bảo lưu | Tiến độ vẫn 15/15. Theo [45A](#oc07-q45-20261221) vẫn tính một lượt trong ngày. Lượt mới phải xác nhận vượt lại. |
| Thiếu lý do, quyền vừa bị thu hồi, tiến độ thay đổi hoặc chỉ định không còn hợp lệ | Từ chối xác nhận không hợp lệ hoặc chặn bước chưa đủ điều kiện. Không dùng dữ liệu cũ hoặc lệnh gửi lại để bỏ qua kiểm tra. |

- **Truy vết**. [INT-14-S1–S8 và INT-16-S2](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md), [POS-01, POS-02 và POS-06](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [LAN-03-S2 và LAN-04-S2](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md), [mục 1.3, 1.4, 1.8–1.10](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). 53A chưa quyết định vị trí được thao tác kết thúc cả liệu trình trong OC-07. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q54-20261221

**OC-07 · nhóm 1, mục 1.3 và 1.5 · G2 · 54A đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn A của chủ dự án cho câu hỏi “Ai được thực hiện thao tác kết thúc liệu trình trên phần mềm?”. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [BR-088](../requirements/business-rules.md) và [INT-16](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md) phân biệt quyết định chuyên môn với việc người có quyền tại quầy ghi nhận kết thúc liệu trình. [19A](#oc07-q19-20261220) và [21C](#oc07-q21-20261220) chốt bước hồ sơ, căn cứ ra viện khi kết thúc sớm. [53A](#oc07-q53-20261221) xác định người ghi nhận vượt số buổi. Chưa chốt ai thao tác kết thúc liệu trình trong OC-07.
- **Sau**. Ưu tiên **bác sĩ có thẩm quyền trực tiếp xác nhận trên phần mềm**. Khi đã có giấy tờ hợp lệ được bác sĩ xác nhận cho đúng người bệnh và đúng đợt, **Điều phối viên được cấp quyền ghi nhận theo giấy** có thể kết thúc liệu trình trên phần mềm theo quyết định đó. Không bắt buộc dùng cả hai hình thức. Điều phối viên không tự quyết định kết thúc điều trị. Quyền xác nhận vượt, quyền ghi thay kỹ thuật viên và quyền hồ sơ không tự cấp quyền này.
- **Truy vết quyết định**. Lưu đúng người bệnh, liệu trình, nguồn xác nhận, bác sĩ quyết định, tài khoản thực tế thao tác, thời điểm ghi nhận và căn cứ. Khi dùng giấy, không ghi thành bác sĩ đã trực tiếp đăng nhập xác nhận. Giữ số buổi thực tế và tổng đã duyệt, kể cả khi vượt tổng. Nếu kết thúc sớm, lưu lý do theo [20A](#oc07-q20-20261220).
- **Điều kiện và bàn giao**. Chỉ kết thúc liệu trình đang hoạt động khi không còn lượt, việc điều trị, vệ sinh hoặc kết quả tính buổi chưa giải quyết. Kiểm tra quyền, đúng đợt và phiên bản trước khi ghi. Không tự đóng vì đủ số buổi. Sau khi kết thúc thành công, Phòng hồ sơ tiếp nhận việc rà soát theo [17C](#oc07-q17-20261220) và [25A](#oc07-q25-20261220). Chỉ ghi nhận ra viện khi đủ điều kiện theo 19A. Không tự ghi ra viện, cộng buổi hay tạo liệu trình mới.
- **Căn cứ**. Ghi âm 1 khoảng 03:15–03:35 đề cập thông tin bệnh án. Ghi âm 2 khoảng 00:00–00:06 và 00:30–01:13 đề cập hồ sơ sau liệu trình, người phụ trách hoàn thiện trước khi ra viện. Hai đoạn chưa xác định ai thao tác đóng đợt trên phần mềm. Hai cách ghi nhận trên là quyết định của chủ dự án.
- **Đối chiếu hiện trạng**. Đọc tĩnh [CloseCourse](../../src/backend/application/use-cases/treatments/courses.ts), [lệnh lưu kết thúc](../../src/backend/infrastructure/repositories/clinical/desk.ts) và [ma trận quyền](../../src/backend/domain/identity/permissions.ts) thấy lệnh hiện kiểm `course:close`, trạng thái hoạt động và công việc mở, cập nhật trạng thái, phiên bản, thời điểm và tài khoản thao tác. Lệnh lưu hiện tại chưa tách nguồn giấy, bác sĩ xác nhận và người nhập theo 54A. Cần trình sửa phạm vi quyền và dữ liệu liên quan, không tự gán quyền mới cho các tài khoản cũ.

| Ca kiểm chứng đề nghị | Kết quả mong đợi |
|---|---|
| Đủ 15/15, đã hết việc mở, bác sĩ xác nhận trực tiếp | Đóng đúng đợt một lần, giữ 15/15 và nguồn trực tiếp. Phòng hồ sơ thấy đợt cần rà soát, chưa tự ghi ra viện. |
| Kết thúc sớm 6/15, bác sĩ A ký giấy hợp lệ, Điều phối viên B có quyền ghi nhận | Lưu A là người quyết định, B là người ghi, nguồn giấy và lý do kết thúc sớm. Giữ 6/15, không cần A xác nhận lần hai trên máy. |
| Giấy thiếu xác nhận, sai đợt hoặc tài khoản chỉ có quyền vượt buổi hay quyền hồ sơ | Không cho đóng theo giấy. Giữ trạng thái, lịch sử và số buổi. |
| Đã đủ 15/15 nhưng đang chờ vệ sinh cuối hoặc còn lượt hoạt động | Chưa đóng, nêu việc còn mở. Không tự trả giường hoặc chốt số buổi. |
| Hai máy cùng đóng một đợt hoặc có lệnh tiếp nhận đồng thời | Chỉ ghi một lần kết thúc hợp lệ. Không ghi đè người đã thao tác, không đóng đợt vừa phát sinh lượt mới hoặc gắn lượt mới vào đợt đã đóng. |

- **Truy vết**. [INT-16-S1–S5](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md), [POS-01 và POS-05-S1–S4](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [LAN-03-S2 và LAN-04-S2](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md), [mục 1.3, 1.5, 1.8, 1.10, 4.11 và 6.7](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa chốt có lưu ảnh giấy xác nhận kết thúc liệu trình hay chỉ lưu thông tin để đối chiếu bản giấy. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q55-20261221

**OC-07 · nhóm 1, mục 1.5 · G2 · 55A đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn A của chủ dự án cho câu hỏi “Có cần lưu ảnh giấy tờ xác nhận kết thúc liệu trình trên phần mềm không?”. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [21C](#oc07-q21-20261220) chấp nhận giấy tờ có xác nhận của bác sĩ khi đối chiếu căn cứ ra viện lúc kết thúc sớm. [54A](#oc07-q54-20261221) cho phép Điều phối viên có quyền ghi nhận kết thúc liệu trình theo giấy. Chưa chốt có lưu bản chụp giấy xác nhận kết thúc liệu trình hay không.
- **Sau**. Phòng khám lưu bản giấy gốc. Khi ghi nhận kết thúc liệu trình theo giấy, ClinicFlow chỉ lưu thông tin của quyết định trên đúng người bệnh và đúng đợt. Không chụp, tải lên hoặc lưu ảnh hay tệp đính kèm của giấy xác nhận này trong phạm vi 55A. Không yêu cầu ảnh để hoàn tất thao tác. Vẫn ưu tiên bác sĩ xác nhận trực tiếp trên phần mềm theo 54A.
- **Thông tin cần lưu**. Điều phối viên có quyền ghi nhận bác sĩ ký, ngày bác sĩ xác nhận trên giấy, nguồn là giấy tờ đã được bác sĩ xác nhận và lý do nếu kết thúc sớm theo [20A](#oc07-q20-20261220). Hệ thống tự ghi tài khoản thực tế thao tác và thời điểm ghi nhận. Phân biệt ngày bác sĩ ký với thời điểm nhập. Không ghi thành bác sĩ đã trực tiếp thao tác trên máy khi người nhập là Điều phối viên.
- **Đối chiếu hồ sơ**. Theo [25A](#oc07-q25-20261220), Phòng hồ sơ xem thông tin đã lưu và đối chiếu bản gốc tại phòng khám, không nhập lại các trường đã có. Không coi việc nhập thông tin là đã kiểm giấy hoặc đã ra viện. Nếu phát hiện thiếu hoặc sai, dùng [18A](#oc07-q18-20261220) và [23A](#oc07-q23-20261220) để yêu cầu bổ sung và kiểm tra lại trước khi ghi nhận ra viện theo [19A](#oc07-q19-20261220). 55A không quyết định việc đọc hoặc lưu ảnh căn cước hay các loại giấy tờ khác trong [phạm vi khảo sát OC-07](../../openspec/changes/enable-multi-workstation-clinic-workflow/proposal.md).
- **Căn cứ**. Ghi âm 1 khoảng 03:41–04:06 đề cập sổ khám người bệnh mang theo. Ghi âm 2 khoảng 00:30–00:59 đề cập người phụ trách hoàn thiện hồ sơ trước ra viện. Hai đoạn chưa xác định việc số hóa giấy xác nhận kết thúc liệu trình. Lưu bản gốc tại phòng khám và chỉ ghi thông tin là quyết định của chủ dự án.
- **Đối chiếu hiện trạng**. Đọc tĩnh [CloseCourse](../../src/backend/application/use-cases/treatments/courses.ts), [lệnh lưu kết thúc](../../src/backend/infrastructure/repositories/clinical/desk.ts) và [migration 030](../../src/backend/infrastructure/database/migrations/030_intake_diagnoses.sql) thấy lệnh đóng đợt ghi thời điểm và tài khoản thao tác. Chưa thấy lệnh này lưu riêng bác sĩ ký, ngày ký, nguồn giấy và lý do kết thúc sớm. Không dùng thời điểm nhập thay cho ngày ký.

| Ca kiểm chứng đề nghị | Kết quả mong đợi |
|---|---|
| Bác sĩ A ký ngày 20/12, Điều phối viên B có quyền ghi theo giấy ngày 21/12 cho đúng đợt đã hết việc mở | Lưu A, ngày xác nhận 20/12, nguồn giấy, B và thời điểm ghi thực tế ngày 21/12. Không yêu cầu tệp hoặc lần xác nhận điện tử thứ hai của A. |
| Kết thúc sớm ở 6/15 theo giấy hợp lệ | Giữ 6/15, lưu lý do kết thúc sớm. Thiếu lý do thì yêu cầu bổ sung, không tự coi là đủ liệu trình. |
| Giấy thiếu xác nhận của bác sĩ hoặc thuộc đợt khác | Không cho đóng theo giấy đó. Đủ trường nhập trên máy không thay thế việc đối chiếu giấy gốc. |
| Phòng hồ sơ phát hiện ngày trên giấy khác ngày xác nhận đã nhập | Gửi yêu cầu bổ sung trên đúng đợt, giữ lịch sử, chưa ghi nhận ra viện khi chưa được kiểm tra lại. |

- **Truy vết**. [INT-16](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md), [POS-05-S1–S4](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [mục 1.5, 1.8, 4.11, 5.8 và 6.7](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Đã giải quyết phần lưu ảnh còn mở ở 54A. Chưa chốt người được đính chính sai sót nhập theo giấy sau khi đã đóng đợt. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q56-20261221

**OC-07 · nhóm 1, mục 1.3 và 1.5 · G2 · 56A đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn A của chủ dự án cho câu hỏi “Ai được quyền sửa thông tin kết thúc liệu trình khi nhập sai từ giấy?”. Tình huống được hỏi là liệu trình đã kết thúc, Phòng hồ sơ phát hiện sai lệch trước khi ghi nhận ra viện. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [54A](#oc07-q54-20261221) cho phép Điều phối viên có quyền ghi nhận kết thúc liệu trình theo giấy của bác sĩ. [55A](#oc07-q55-20261221) chốt lưu thông tin trên phần mềm và đối chiếu bản gốc tại phòng khám. Chưa xác định ai được đính chính dữ liệu nhập sai sau khi đã đóng đợt.
- **Sau**. Phòng hồ sơ gửi **Yêu cầu bổ sung** trên đúng đợt và nêu rõ sai lệch. **Điều phối viên được cấp quyền đính chính** đối chiếu giấy gốc, sửa thông tin đã nhập sai so với giấy, ghi lý do rồi gửi lại cho Phòng hồ sơ kiểm tra. Không bắt buộc người sửa là người nhập ban đầu. Theo [18A](#oc07-q18-20261220), [23A](#oc07-q23-20261220) và [24A](#oc07-q24-20261220), chỉ người có quyền tại Phòng hồ sơ xác nhận yêu cầu đã giải quyết sau khi kiểm lại. Nếu vẫn sai thì trả lại kèm lý do. Chưa ghi nhận ra viện khi còn yêu cầu chưa giải quyết.
- **Truy vết và giới hạn**. Lưu giá trị cũ, giá trị mới, tài khoản người sửa, thời điểm và lý do cho đúng người bệnh, đợt và yêu cầu. Giữ người nhập, thời điểm ghi nhận ban đầu và lịch sử đối chiếu. Sửa tên bác sĩ ký hoặc ngày ký phải khớp bản gốc, không thay đổi thời điểm nhập. Chỉ có quyền nhập theo giấy không tự có quyền đính chính. Nếu cần thay đổi quyết định chuyên môn, chuyển bác sĩ xử lý. Không tự sửa xác nhận điện tử của bác sĩ, mở lại liệu trình, thay đổi số buổi hoặc ghi ra viện.
- **Căn cứ**. Ghi âm 1 khoảng 02:41–02:49 đề cập dữ liệu bệnh án. Ghi âm 2 khoảng 00:30–00:59 nói về người phụ trách hoàn thiện hồ sơ trước ra viện. Hai đoạn chưa quy định ai được sửa dữ liệu nhập theo giấy. Quyền đính chính theo vị trí Điều phối là quyết định của chủ dự án.
- **Đối chiếu hiện trạng**. Đọc tĩnh [CorrectExecution](../../src/backend/application/use-cases/treatments/correct-execution.ts) và [EXE-11](../../openspec/changes/build-station-dashboard-and-execution-workflow/specs/station-dashboard-and-execution/spec.md) thấy đính chính giờ và người thực hiện theo đoạn điều trị. [CloseCourse](../../src/backend/application/use-cases/treatments/courses.ts) và [lệnh lưu kết thúc đợt](../../src/backend/infrastructure/repositories/clinical/desk.ts) áp dụng cho đợt đang hoạt động. Chưa có bằng chứng các lệnh này đáp ứng 56A. Không dùng thao tác đóng đợt lần nữa để sửa dữ liệu.

| Ca kiểm chứng đề nghị | Kết quả mong đợi |
|---|---|
| Giấy ghi bác sĩ A ký ngày 20/12, đã nhập nhầm bác sĩ B và ngày ký 21/12. Người nhập đã hết ca | Điều phối viên khác có quyền sửa thành A và 20/12 sau khi đối chiếu. Truy được cả hai giá trị trước và sau, người nhập, người sửa, thời điểm và lý do. Đợt vẫn đóng, giữ 15/15. |
| Người chỉ có quyền ghi nhận theo giấy hoặc chỉ có quyền Phòng hồ sơ thử sửa | Từ chối sửa trực tiếp. Giữ lịch sử và trạng thái yêu cầu. |
| Thông tin trên máy đã khớp giấy nhưng có đề nghị thay đổi quyết định của bác sĩ | Chuyển bác sĩ xem xét. Điều phối viên không dùng quyền đính chính để thay đổi quyết định chuyên môn. |
| Đã gửi lại bản sửa, Phòng hồ sơ chưa kiểm hoặc một trạm khác đang dùng bản cũ | Yêu cầu còn chờ kiểm. Chặn ghi nhận ra viện theo bản cũ, không ghi đè bản mới. Khi kiểm đạt, chỉ giải quyết yêu cầu, vẫn xét đủ điều kiện ra viện theo [19A](#oc07-q19-20261220). |

- **Truy vết**. [POS-01, POS-05-S1–S4 và POS-06-S1](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [mục 1.3, 1.5, 1.8, 1.10, 4.10–4.11, 5.8 và 6.7](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Còn mở cách xử lý nếu phát hiện sai lệch sau khi đã ghi nhận ra viện theo [ADR-0003 đề xuất](../../openspec/changes/enable-multi-workstation-clinic-workflow/adr/0003-record-completion.md). Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q57-20261221

**OC-07 · nhóm 1, mục 1.3 và 1.5 · G2 · 57A đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn A của chủ dự án cho câu hỏi “Nếu phát hiện sai sót sau khi đã ghi nhận ra viện thì xử lý như thế nào?”. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [56A](#oc07-q56-20261221) chốt quyền đính chính lỗi nhập theo giấy trước khi ra viện. [POS-05-S4](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) đã đề xuất kiểm tra lại hồ sơ khi dữ liệu thực hiện thay đổi. Còn mở trường hợp phát hiện nhập sai giấy xác nhận kết thúc liệu trình sau khi đã ghi nhận ra viện.
- **Sau**. Điều phối viên có quyền đính chính đối chiếu bản gốc và sửa sai sót nhập liệu theo [55A](#oc07-q55-20261221) và 56A. Khi ghi thành công, phần mềm tự đánh dấu hồ sơ của đúng đợt **Cần kiểm tra lại** và đưa phần vừa sửa vào danh sách chung của Phòng hồ sơ. Giữ nguyên trạng thái **Đã ra viện**, người và thời điểm ghi nhận ra viện lần đầu. Không cần Owner/Admin phê duyệt thêm cho lỗi nhập liệu thuộc phạm vi này.
- **Kiểm tra lại**. Người có quyền tại Phòng hồ sơ chỉ đối chiếu phần bị ảnh hưởng. Nếu khớp, xác nhận đã kiểm tra để gỡ dấu cần kiểm tra lại khi không còn mục nào chờ. Nếu còn sai, dùng [18A](#oc07-q18-20261220), [23A](#oc07-q23-20261220) và [24A](#oc07-q24-20261220) để yêu cầu bổ sung rồi kiểm lại. Giữ lịch sử xác nhận gốc, từng lần sửa, nội dung trước và sau, lý do, người sửa, người kiểm tra và thời điểm. Không thực hiện lại thủ tục ra viện theo [19A](#oc07-q19-20261220).
- **Giới hạn**. Không mở lại liệu trình, thay đổi tiến độ, giữ lại giường hoặc tạo lần ra viện mới. Nội dung cần thay đổi quyết định chuyên môn phải chuyển bác sĩ. 57A không mở rộng quyền sửa dữ liệu nguồn. Theo [RPT-02 và RPT-04](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md), chỉ theo dõi xuất lại các ngày có dữ liệu thực hiện đã xuất bị ảnh hưởng. Giữ nguyên tệp đã giao. Không suy ra phải xuất lại Excel chỉ vì sửa tên bác sĩ ký trên giấy kết thúc đợt.
- **Căn cứ**. Ghi âm 1 khoảng 02:41–02:49 đề cập dữ liệu bệnh án. Ghi âm 2 khoảng 00:30–00:59 nói về trách nhiệm hoàn thiện hồ sơ trước ra viện. Hai đoạn không xác định quy trình đính chính sau ra viện. 57A là quyết định của chủ dự án.
- **Đối chiếu**. [Thiết kế OC-07 mục 3–4](../../openspec/changes/enable-multi-workstation-clinic-workflow/design.md) và [ADR-0003 đề xuất](../../openspec/changes/enable-multi-workstation-clinic-workflow/adr/0003-record-completion.md) tách trạng thái kiểm tra hồ sơ khỏi liệu trình và dấu mốc ra viện. Đọc tĩnh [CorrectExecution](../../src/backend/application/use-cases/treatments/correct-execution.ts) thấy xử lý các đoạn thực hiện và ngày ảnh hưởng. Chưa có bằng chứng ứng dụng tự yêu cầu kiểm tra lại khi sửa thông tin trên giấy theo 57A.

| Ca kiểm chứng đề nghị | Kết quả mong đợi |
|---|---|
| Đã ra viện ngày 20/12, đợt 15/15. Ngày 22/12, Điều phối viên có quyền sửa tên bác sĩ ký theo giấy gốc | Vẫn hiển thị đã ra viện ngày 20/12 và 15/15. Phòng hồ sơ tự thấy phần cần kiểm tra lại, không cần lập thêm yêu cầu thủ công. |
| Phòng hồ sơ đối chiếu thấy đúng, hoặc thấy vẫn sai | Nếu đúng thì ghi người và thời điểm kiểm tra, gỡ mục đã giải quyết. Nếu sai thì yêu cầu bổ sung và giữ việc chờ. Cả hai giữ nguyên lần ra viện gốc. |
| Một trạm đang kiểm tra thì trạm khác sửa tiếp cùng nội dung | Không dùng xác nhận của bản cũ để bỏ qua bản sửa mới. Kiểm lại phiên bản mới nhất và giữ lịch sử cả hai lần sửa. |
| Hai máy đồng thời đính chính và ghi nhận ra viện | Nếu đính chính được lưu trước, phải giải quyết phần cần kiểm trước khi ra viện. Nếu ra viện đã được lưu trước, áp dụng 57A. Không mất yêu cầu, không ghi trùng lần ra viện. |
| Sửa giờ thực hiện làm đổi ngày đã xuất báo cáo | Đối chiếu lại hồ sơ và theo dõi các ngày bị ảnh hưởng theo RPT-04. Xác nhận đã kiểm tra hồ sơ không tự xóa nhắc xuất lại. |

- **Truy vết**. [POS-05-S1–S4 và POS-06-S1](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [LAN-04-S2](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md), [mục 1.5, 4.10–4.11, 5.8 và 6.7](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Đã giải quyết phần còn mở ở 56A về kiểm tra lại sau ra viện. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q58-20261221

**OC-07 · nhóm 1, mục 1.5 · G2 · 58A đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn A của chủ dự án cho câu hỏi “Khi bệnh nhân chuyển viện giữa liệu trình, phần mềm xử lý như thế nào?”. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [20A](#oc07-q20-20261220) chốt cách kết thúc sớm khi người bệnh xin ngừng. [Thiết kế OC-07](../../openspec/changes/enable-multi-workstation-clinic-workflow/design.md) còn để mở việc dùng chung quy trình đó hay quản lý chuyển viện riêng.
- **Sau**. Khi bác sĩ quyết định chuyển viện và kết thúc điều trị tại phòng khám, dùng quy trình **Kết thúc sớm** với lý do **Chuyển viện**. Có thể ghi chú nơi chuyển đến, được phép để trống. Giữ số buổi thực tế, tổng đã duyệt và lịch sử. Theo [54A](#oc07-q54-20261221), bác sĩ có thẩm quyền trực tiếp xác nhận hoặc Điều phối viên có quyền ghi nhận theo giấy hợp lệ của bác sĩ. Truy được người quyết định, người thao tác và căn cứ theo [55A](#oc07-q55-20261221).
- **Giữa buổi**. Nếu buổi đang thực hiện phải dừng hẳn, Điều phối viên có quyền xử lý tính hoặc bảo lưu theo [44A](#oc07-q44-20261221). Giữ lịch sử từng thủ thuật, chốt vệ sinh giường đã sử dụng và số buổi theo [BR-058–060](../requirements/business-rules.md). Chỉ ghi kết thúc đợt khi đã xử lý xong lượt và công việc còn mở theo [INT-16](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md). Lý do chuyển viện không tự quyết định tính buổi, không tự giải phóng tài nguyên.
- **Hồ sơ và phạm vi**. Phòng hồ sơ đối chiếu các buổi thực tế và căn cứ của đợt theo [25A](#oc07-q25-20261220), xử lý phần thiếu và chỉ ghi nhận ra viện khi đủ điều kiện theo [19A](#oc07-q19-20261220) và [21C](#oc07-q21-20261220). Không tự tạo buổi tiếp theo, hồ sơ cho phần chưa thực hiện hoặc lượt điều trị tại nơi đến. 58A không bổ sung chức năng quản lý bàn giao hay theo dõi trạng thái tiếp nhận tại cơ sở khác.
- **Căn cứ**. Ghi âm 1 khoảng 02:41–02:49 đề cập dữ liệu bệnh án. Ghi âm 2 khoảng 00:00–00:06 và 00:30–00:59 nói về hoàn thiện hồ sơ và ra viện. Hai đoạn chưa mô tả nghiệp vụ chuyển viện. Dùng chung quy trình kết thúc sớm là quyết định của chủ dự án.
- **Đối chiếu hiện trạng**. Đọc tĩnh [CloseCourse](../../src/backend/application/use-cases/treatments/courses.ts) thấy kiểm tra đợt đang hoạt động, lượt và việc còn mở. [Lệnh lưu kết thúc](../../src/backend/infrastructure/repositories/clinical/desk.ts) cập nhật trạng thái, phiên bản, thời điểm và tài khoản. Chưa thấy lệnh này lưu lý do chuyển viện hoặc ghi chú nơi đến.

| Ca kiểm chứng đề nghị | Kết quả mong đợi |
|---|---|
| Đã hoàn tất 6/15 buổi, không còn việc mở, bác sĩ xác nhận chuyển viện và để trống nơi đến | Kết thúc sớm với lý do Chuyển viện, giữ 6/15, chuyển Phòng hồ sơ rà soát. Không tạo chín buổi còn lại. |
| Điều phối viên có quyền nhập theo giấy hợp lệ, có ghi nơi đến | Lưu nơi đến cùng lý do, đúng bác sĩ quyết định và đúng tài khoản ghi nhận. Không yêu cầu lập hồ sơ chuyển viện riêng. |
| Bắt đầu buổi thứ 7 khi đang 6/15 rồi dừng giữa chừng | Khi còn lượt hoặc chờ vệ sinh, chưa đóng đợt trên phần mềm. Sau khi giải quyết đầy đủ, giữ 6/15 nếu bảo lưu hoặc 7/15 nếu tính buổi. |
| Đợt đã kết thúc nhưng Phòng hồ sơ phát hiện thiếu thông tin | Yêu cầu bổ sung theo [18A](#oc07-q18-20261220), chưa ghi nhận ra viện. Không mở lại liệu trình hay thay đổi số buổi. |

- **Truy vết**. [POS-05-S1/S2](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [mục 1.5, 1.8, 4.11 và 6.7](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). 58A giải quyết trường hợp chuyển viện có quyết định kết thúc điều trị. Khi bệnh nhân không trở lại và chưa có quyết định kết thúc, giữ nguyên nguyên tắc không tự đóng vì vắng mặt theo 20A. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q59-20261221

**OC-07 · nhóm 1, mục 1.5 · G2 · 59A đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn A của chủ dự án cho câu hỏi “Bệnh nhân tự ý bỏ điều trị, không thông báo và không quay lại thì xử lý thế nào?”. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [20A](#oc07-q20-20261220) loại trừ việc tự đóng đợt vì vắng mặt. [58A](#oc07-q58-20261221) áp dụng khi đã có quyết định kết thúc sớm để chuyển viện. Chưa chốt cách tìm những bệnh nhân còn liệu trình mở nhưng lâu ngày chưa quay lại.
- **Sau**. Giữ nguyên liệu trình, số buổi thực tế, tổng đã duyệt và lịch sử. Cho phép nhân viên tra cứu trong phạm vi được cấp quyền, lọc theo khoảng thời gian tùy chọn, xem ngày điều trị gần nhất và số ngày chưa quay lại. Nhân viên có thể chủ động liên hệ bên ngoài phần mềm nếu cần. Không tự gửi tin, gán trạng thái bỏ điều trị, tạo lượt hoặc giữ tài nguyên. Số ngày vắng không phải căn cứ kết thúc đợt hoặc ghi nhận ra viện. Chỉ kết thúc khi đủ điều kiện theo [54A](#oc07-q54-20261221) và [INT-16](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md).
- **Khi trở lại**. Dùng liệu trình còn mở theo [BR-003 và BR-088](../requirements/business-rules.md). Kiểm tra lại chỉ định, giới hạn và các điều kiện hiện hành theo chế độ đang áp dụng [47A](#oc07-q47-20261221). Nếu áp dụng khóa theo mặt bệnh thì ngày vắng vẫn tính vào chu kỳ theo [29A](#oc07-q29-20261221). Khoảng lọc không gia hạn chu kỳ và không mở khóa.
- **Căn cứ**. Ghi âm 1 khoảng 03:35–04:06 đề cập người bệnh quay lại và sổ khám. Ghi âm 2 khoảng 00:30–00:59 đề cập việc hoàn thiện hồ sơ trước ra viện. Hai đoạn chưa quy định bộ lọc hay mốc tính ngày. 59A là quyết định của chủ dự án.
- **Còn mở**. Đọc tĩnh [lượt tiếp nhận](../../src/backend/domain/clinical/intake.ts) và [thực hiện điều trị](../../src/backend/domain/clinical/execution.ts) thấy có các mốc riêng cho lần đến, bắt đầu điều trị và cộng buổi. Bệnh nhân có thể chỉ đến rồi về theo [52A](#oc07-q52-20261221) hoặc đã điều trị nhưng bảo lưu theo [44A](#oc07-q44-20261221) và [45A](#oc07-q45-20261221). Cần chốt mốc tính số ngày và vị trí được tra cứu. 59A chưa cấp thêm quyền cho tài khoản nào.

| Ca kiểm chứng đề nghị | Kết quả mong đợi |
|---|---|
| Đã điều trị 6/15 buổi, qua 30 ngày không đến lại và chưa có quyết định kết thúc | Vẫn mở ở 6/15. Tìm thấy khi chọn khoảng chứa 30 ngày, không thấy khi chọn khoảng loại trừ 30 ngày. Đổi bộ lọc không làm thay đổi hồ sơ. 30 ngày chỉ là ví dụ. |
| Bệnh nhân trở lại, chỉ định còn hợp lệ và đủ điều kiện | Tiếp nhận trên liệu trình cũ, giữ 6/15 khi vừa tiếp nhận. Không mở đợt thứ hai hoặc cộng trước buổi thứ 7. |
| Bệnh nhân trở lại khi mặt bệnh đã khóa trong chế độ có kiểm tra mặt bệnh | Giữ nguyên tiến độ và xử lý theo quy trình chuyên môn hiện hành. Không tự cho điều trị tiếp vì còn buổi. |
| Liệu trình đã kết thúc đúng thẩm quyền, kể cả chuyển viện | Không xuất hiện trong bộ lọc liệu trình còn mở. Lịch sử và lý do kết thúc vẫn được giữ. |

- **Truy vết**. [POS-01, POS-02, POS-05 và POS-06](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [mục 1.5, 4.3 và 5.5](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Đây là yêu cầu cần đối chiếu khi cập nhật đặc tả. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q60-20261221

**OC-07 · nhóm 1, mục 1.5 · G2 · 60A đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn A của chủ dự án cho câu hỏi “Tính số ngày chưa quay lại từ thời điểm nào?”. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [59A](#oc07-q59-20261221) giữ liệu trình mở và cho phép lọc theo khoảng thời gian. Lần đến quầy, lần bắt đầu điều trị và lần được cộng buổi có thể khác ngày.
- **Sau**. Với liệu trình đang mở, lấy lần gần nhất thực sự bắt đầu bước điều trị đầu tiên của một buổi. Tính **Số ngày chưa điều trị** bằng chênh lệch giữa ngày tra cứu và ngày bắt đầu buổi đó theo [lịch phòng khám](../../src/backend/domain/resources/calendar.ts). Trong ngày bắt đầu là 0 ngày. Dùng ngày thực tế kể cả khi nhập muộn. Thực hiện tiếp thủ thuật khác trong cùng buổi không tạo mốc mới.
- **Ngoại lệ**. Đã bắt đầu rồi dừng và bảo lưu theo [44A](#oc07-q44-20261221) vẫn cập nhật ngày điều trị dù không cộng buổi. Chỉ tiếp nhận, đo huyết áp, tiếp xúc giường hoặc [ra về khi chưa điều trị](#oc07-q52-20261221) đều không thay mốc. Nếu chưa từng bắt đầu buổi nào trong liệu trình này thì chưa có mốc để tính. Không lấy ngày từ liệu trình cũ hay suy từ ngày khám. Cách hiển thị trường hợp chưa có mốc chưa chốt.
- **Giới hạn**. Phép tính phục vụ tra cứu. Không thay đổi tiến độ, lượt đã sử dụng trong ngày theo [45A](#oc07-q45-20261221), chu kỳ khóa mặt bệnh theo [29A](#oc07-q29-20261221) hoặc điều kiện kết thúc. Không đặt ngưỡng cố định theo ví dụ.
- **Căn cứ**. Ghi âm 1 khoảng 03:35–04:06 nhắc người bệnh quay lại và sổ khám. Ghi âm 2 khoảng 01:53–02:10 đề cập kỹ thuật viên xác nhận phần việc thực tế. Hai đoạn chưa quy định mốc tính thời gian gián đoạn. 60A là quyết định của chủ dự án.
- **Đối chiếu hiện trạng**. Đọc tĩnh [lượt đến](../../src/backend/domain/clinical/intake.ts) và [startStep, finish, confirmCleanup](../../src/backend/domain/clinical/execution.ts) thấy thời điểm đến, bắt đầu điều trị và cộng buổi được phân biệt. Có thể bảo lưu cả khi chưa bắt đầu. Chỉ căn cứ vào trạng thái bảo lưu sẽ cho kết quả sai trong trường hợp đó.

| Ca kiểm chứng đề nghị | Kết quả mong đợi |
|---|---|
| Hoàn tất buổi thứ 6 ngày 01/12, bắt đầu điều trị ngày 05/12 rồi bảo lưu, ngày 09/12 chỉ đến quầy rồi về. Tra cứu ngày 12/12 | Ngày điều trị gần nhất là 05/12, đã 7 ngày chưa điều trị, tiến độ vẫn 6/15. Tìm thấy trong khoảng chứa 7 ngày. |
| Lần điều trị gần nhất ngày 01/12. Ngày 05/12 có sử dụng giường nhưng dừng trước khi bắt đầu thủ thuật đầu tiên. Tra cứu ngày 12/12 | Giữ mốc 01/12, kết quả 11 ngày kể cả khi lượt ngày 05/12 được bảo lưu. |
| Bắt đầu buổi tiếp theo trong ngày tra cứu, chưa hoàn thành và chưa được cộng buổi | Hiển thị 0 ngày. Không còn trong khoảng lọc từ 1 ngày trở lên. Không tự cộng tiến độ. |

- **Truy vết**. [INT-02](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md), [POS-01, POS-04 và POS-05](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [mục 1.5, 4.3 và 5.5](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Còn mở việc cấp quyền xem danh sách theo vị trí. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q61-20261221

**OC-07 · nhóm 1, mục 1.3 và 1.5 · G2 · 61A đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn A của chủ dự án cho câu hỏi “Vị trí nào được phép xem danh sách bệnh nhân lâu ngày chưa điều trị?”. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [59A](#oc07-q59-20261221) xác định bộ lọc cho liệu trình còn mở. [60A](#oc07-q60-20261221) chốt mốc bắt đầu điều trị thực tế gần nhất. Chưa chốt người được xem danh sách.
- **Sau**. Chủ phòng khám hoặc Quản trị viên cấp riêng quyền xem và lọc danh sách cho từng tài khoản cá nhân theo nhiệm vụ. Ưu tiên đề xuất cấp cho nhân viên Tiếp nhận và Điều phối viên được giao theo dõi. Có thể cấp cho tài khoản ở vị trí khác khi có nhu cầu công việc. Không tự cấp theo chức danh, máy sử dụng hoặc tài khoản cũ. Một người có thể kiêm nhiệm theo [01A](#oc07-q01-20261220).
- **Giới hạn**. Quyền này chỉ cho xem và lọc dữ liệu trong phạm vi được giao. Không tự cấp quyền sửa, kết thúc liệu trình, ghi nhận ra viện, mở toàn bộ bệnh án hoặc xuất báo cáo. Máy chủ kiểm tra quyền và phạm vi của yêu cầu. Cơ chế chuyển vị trí của [ADR-0002](../../openspec/changes/enable-multi-workstation-clinic-workflow/adr/0002-position-scope.md) vẫn là đề xuất.
- **Căn cứ**. Ghi âm 1 khoảng 03:35–04:06 nhắc sổ khám khi người bệnh quay lại. Ghi âm 2 khoảng 00:30–00:59 nói về người hoàn thiện hồ sơ trước ra viện. Hai đoạn chưa giao trách nhiệm theo dõi bệnh nhân gián đoạn điều trị cho một vị trí cụ thể. 61A là quyết định của chủ dự án.
- **Đối chiếu hiện trạng**. [Ma trận quyền hiện hành](../../src/backend/domain/identity/permissions.ts) cấp `patients:read` và `reports:read` cho cả ba vai trò cũ. Dùng một trong hai quyền này làm điều kiện duy nhất sẽ không phân biệt được hai tài khoản cùng vai trò. Chưa có quyền riêng cho danh sách này trong ma trận. 61A chưa chốt mã quyền kỹ thuật.

| Ca kiểm chứng đề nghị | Kết quả mong đợi |
|---|---|
| Hai người cùng làm Tiếp nhận, chỉ người thứ nhất được cấp quyền | Người thứ nhất xem và lọc đúng phạm vi. Người thứ hai không thấy danh sách và bị từ chối khi truy vấn trực tiếp. |
| Một người kiêm Tiếp nhận và Điều phối nhưng chưa được cấp quyền riêng | Kiêm nhiệm không tự mở quyền xem. Khi được cấp, chỉ thấy những bệnh nhân trong phạm vi được giao. |
| Nhân viên Phòng hồ sơ được cấp quyền xem theo nhiệm vụ nhưng không có quyền kết thúc liệu trình | Xem và lọc được danh sách theo phạm vi. Lệnh kết thúc liệu trình bị từ chối, tiến độ giữ nguyên. |
| Chủ phòng khám hoặc Quản trị viên đã thu hồi quyền, nhân viên truy vấn lại bằng bộ lọc cũ | Máy chủ từ chối truy vấn mới, không trả dữ liệu danh sách. Các quyền khác giữ nguyên. |

- **Truy vết**. [POS-01-S1/S2 và POS-06-S3](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [SEC-02](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md), [mục 1.3, 1.5, 4.3, 5.5 và 6.8](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Còn mở cách nhận biết liệu trình đã có chỉ định nhưng chưa từng bắt đầu điều trị trong bộ lọc. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q62-20261221

**OC-07 · nhóm 1, mục 1.5 · G2 · 62A đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn A của chủ dự án cho câu hỏi “Bệnh nhân đã khám, có chỉ định nhưng chưa điều trị buổi nào thì theo dõi thế nào?”. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [59A](#oc07-q59-20261221) theo dõi liệu trình còn mở. [60A](#oc07-q60-20261221) tính thời gian gián đoạn từ lần bắt đầu điều trị thực tế gần nhất. Liệu trình chưa bắt đầu buổi đầu tiên chưa có mốc đó.
- **Sau**. Thêm bộ lọc **Chưa bắt đầu điều trị** ngay trong danh sách theo dõi hiện có ở 59A, dùng cùng quyền xem và phạm vi dữ liệu theo [61A](#oc07-q61-20261221). Không tạo màn hình riêng. Lọc các liệu trình còn mở đã có chỉ định được xác nhận và chưa từng bắt đầu bước điều trị đầu tiên của bất kỳ buổi nào trong chính liệu trình đó. Hiển thị ngày xác nhận chỉ định và số ngày kể từ ngày xác nhận theo lịch phòng khám. Không dùng ngày này thay ngày điều trị gần nhất.
- **Phân biệt**. Theo [06C](#oc07-q06-20261220) và [INT-03](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md), chỉ chờ khám, có bản nháp hoặc đang chờ xác minh y lệnh ngoài thì chưa có chỉ định được xác nhận để tính. Khi thực sự bắt đầu buổi đầu, chuyển sang cách tính của 60A ngay cả khi chưa cộng buổi hoặc sau đó được [bảo lưu](#oc07-q44-20261221). Chỉ tiếp nhận, đo huyết áp hoặc nằm giường chưa đủ để coi là đã bắt đầu theo [45A](#oc07-q45-20261221). Việc lọc không tự xếp lượt, thay tiến độ hoặc đổi mốc khóa mặt bệnh theo [29A](#oc07-q29-20261221).
- **Căn cứ**. Ghi âm 1 khoảng 03:35–04:06 đề cập khám lần đầu và sổ mang theo khi quay lại. Ghi âm 2 khoảng 00:14–00:42 phân biệt khám và thực hiện thủ thuật. Hai đoạn chưa nêu cách theo dõi người có chỉ định nhưng chưa điều trị. Bộ lọc chung là quyết định của chủ dự án.
- **Đối chiếu hiện trạng**. Đọc tĩnh [liệu trình và lượt](../../src/backend/domain/clinical/intake.ts) và [startStep, finish, confirmCleanup](../../src/backend/domain/clinical/execution.ts) thấy thời điểm bắt đầu và số buổi được cộng là hai dữ kiện độc lập. Chỉ lọc theo tiến độ bằng 0 sẽ lẫn trường hợp điều trị buổi đầu rồi bảo lưu.

| Ca kiểm chứng đề nghị | Kết quả mong đợi |
|---|---|
| Xác nhận chỉ định 15 buổi ngày 01/12, bệnh nhân về trước thủ thuật đầu tiên và chưa điều trị khi tra cứu ngày 12/12 | Bộ lọc Chưa bắt đầu điều trị hiển thị 0/15, ngày xác nhận 01/12, đã 11 ngày kể từ khi xác nhận. Không ghi 11 ngày vào số ngày kể từ lần điều trị gần nhất. |
| Bệnh nhân đã điều trị trong đợt cũ, đợt mới có chỉ định đã xác nhận và chưa bắt đầu | Đợt mới thuộc bộ lọc. Không lấy lần điều trị của đợt cũ làm mốc. |
| Bắt đầu thủ thuật đầu tiên rồi dừng và bảo lưu, tiến độ vẫn 0/15 | Không còn trong bộ lọc Chưa bắt đầu điều trị. Danh sách dùng ngày bắt đầu thực tế theo 60A. |
| Mới có bản nháp, đang chờ xác minh y lệnh ngoài hoặc đợt đã kết thúc | Không xuất hiện trong bộ lọc này. Không tự tạo ngày xác nhận từ ngày tiếp nhận. |
| Tài khoản không có quyền xem theo 61A yêu cầu lọc trực tiếp | Không trả danh sách ngoài quyền. Không phát sinh quyền mới từ việc thêm bộ lọc. |

- **Truy vết**. [INT-02 và INT-03-S3/S6/S7](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md), [POS-01-S2, POS-02 và POS-05](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [mục 1.5, 4.3 và 5.5](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). 62A chưa quyết định việc dùng ngày xác nhận đầu hay ngày xác nhận lại nếu chỉ định bị thay trước buổi đầu. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q63-20261221

**OC-07 · nhóm 1, mục 1.3 và 1.4 · G2 · 63A đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn A của chủ dự án cho câu hỏi “Ai được quyền xác minh chỉ định điều trị từ cơ sở y tế khác?”. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [78A](#arch-review-q75-q82-20261216) và [INT-03-S3/S6/S7](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md) cho phép tiếp nhận y lệnh ngoài và chờ người có thẩm quyền xác minh. [06C](#oc07-q06-20261220) quy định quyền xác nhận chỉ định khi khám tại phòng khám. Chưa chốt ai xác minh y lệnh ngoài khi tách quyền theo vị trí.
- **Sau**. Tiếp nhận nhập thông tin, ghi nguồn chỉ định và chuyển yêu cầu trên đúng lượt. Chỉ bác sĩ có tài khoản được cấp riêng quyền xác minh y lệnh ngoài và được phép xử lý lượt đó mới trực tiếp kiểm tra, xác nhận đủ căn cứ hoặc yêu cầu khám tại phòng khám. Giữ riêng nguồn chỉ định, người nhập, bác sĩ xác minh, thời điểm và kết quả. Không mặc nhiên cấp quyền theo chức danh bác sĩ, quyền quản trị, điều phối, [mở khóa mặt bệnh](#oc07-q33-20261221) hay [rà soát chẩn đoán](#oc07-q48-20261221). Điều phối viên không ghi nhận thay quyết định xác minh này.
- **Luồng xử lý**. Khi chưa xác minh, kể cả lúc chưa có bác sĩ đủ quyền, giữ cùng lượt chờ, không giữ bàn khám hay giường. Khi bác sĩ xác nhận nguồn, chỉ định, gói và tổng buổi, kiểm lại các điều kiện hiện hành trước khi đưa vào hàng chờ điều trị đúng một lần. Không tạo lần khám giả hoặc tự bắt đầu thủ thuật. Nếu bác sĩ xác định thiếu căn cứ thì chuyển chính lượt đó sang chờ khám đầu, chưa giữ giường. Việc thiếu người có quyền không phải là kết luận giấy tờ không đủ căn cứ.
- **Căn cứ**. Ghi âm 1 khoảng 03:35–04:06 đề cập khám và sổ người bệnh mang theo. Ghi âm 2 khoảng 00:14–00:42 mô tả tiếp nhận, khám và thực hiện thủ thuật. Hai đoạn chưa chỉ định người xác minh y lệnh ngoài. 63A là quyết định của chủ dự án.
- **Đối chiếu hiện trạng**. [Ma trận hiện hành](../../src/backend/domain/identity/permissions.ts) cấp `order:verify` cho OWNER, ADMIN và TEAM_LEAD. [Đường xử lý y lệnh ngoài](../../src/backend/presentation/routers/patients.ts) gọi [xác nhận chỉ định](../../src/backend/application/use-cases/treatments/orders.ts) hoặc [yêu cầu khám đầu](../../src/backend/application/use-cases/examinations/initial-exams.ts). Cả hai dùng quyền chung này. Khi sửa hợp đồng cần kiểm riêng quyền xác minh y lệnh ngoài ở máy chủ trên mọi đường xử lý tương đương, không đổi quyền cho các nghiệp vụ khác dùng chung mã.

| Ca kiểm chứng đề nghị | Kết quả mong đợi |
|---|---|
| Tiếp nhận nhập y lệnh ngoài, bác sĩ được cấp quyền xác minh đủ căn cứ và các điều kiện đều đạt | Chuyển đúng lượt vào hàng chờ điều trị một lần, lưu đúng người nhập và bác sĩ xác minh. Không chiếm bàn khám hoặc tự bắt đầu điều trị. |
| Chưa có bác sĩ đủ quyền hoặc tài khoản chỉ có quyền tiếp nhận, điều phối hay quyền bác sĩ thông thường thử xác minh | Giữ lượt chờ xác minh, không giữ bàn hay giường. Từ chối thao tác trái quyền cả khi gọi trực tiếp. |
| Bác sĩ có quyền kết luận thiếu căn cứ, yêu cầu khám đầu, sau đó gửi lại cùng lệnh | Cùng lượt vào hàng chờ khám một lần. Không tạo lượt tiếp nhận thứ hai, không đưa vào hàng chờ giường. |
| Bác sĩ xác minh được nguồn nhưng mặt bệnh đang khóa theo chế độ áp dụng | Không đưa vào hàng chờ điều trị khi chưa đủ điều kiện. Quyền xác minh không tự mở khóa. |
| Bác sĩ đã mở yêu cầu nhưng bị thu hồi quyền trước khi ghi, hoặc trạm khác đã xử lý | Kiểm lại quyền và phiên bản tại máy chủ, không ghi đè quyết định hợp lệ hoặc chuyển lượt lần thứ hai. |

- **Truy vết**. [POS-01, POS-02-S3 và POS-03](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [SEC-02](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md), [mục 1.3, 1.4, 1.8 và 1.10](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Dùng lại danh sách chờ chung của [50A](#oc07-q50-20261221) cho loại yêu cầu này là đề xuất. [55A](#oc07-q55-20261221) chỉ áp dụng cho giấy xác nhận kết thúc liệu trình, chưa quy định cách chuyển phiếu chỉ định ngoài đến bác sĩ. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q64-20261221

**OC-07 · nhóm 1, mục 1.3 và 1.4 · G2 · 64A đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn A của chủ dự án cho câu hỏi “Bác sĩ kiểm tra phiếu chỉ định từ cơ sở khác bằng cách nào?”. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [63A](#oc07-q63-20261221) quy định người xác minh y lệnh ngoài, chưa chốt cách bác sĩ tiếp cận phiếu. [55A](#oc07-q55-20261221) chỉ áp dụng cho giấy xác nhận kết thúc liệu trình.
- **Sau**. Tiếp nhận nhập thông tin và nguồn chỉ định, gửi yêu cầu trên đúng lượt. Bệnh nhân hoặc nhân viên mang phiếu giấy đến bác sĩ. Bác sĩ được cấp quyền xác minh y lệnh ngoài trực tiếp đối chiếu giấy với đúng người bệnh, lượt và nội dung đã nhập, sau đó xác nhận kết quả trên tài khoản cá nhân. ClinicFlow chỉ lưu thông tin chỉ định, nguồn và dấu vết xử lý theo 63A. Không yêu cầu chụp, quét, tải lên hay lưu ảnh hoặc tệp của phiếu này.
- **Giới hạn**. Việc gửi yêu cầu không chứng minh bác sĩ đã xem giấy. Khi phiếu chưa đến tay bác sĩ, giữ lượt chờ xác minh, không giữ bàn hoặc giường. Phân biệt với trường hợp bác sĩ đã xem và kết luận không đủ căn cứ theo [INT-03-S6/S7](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md). 64A không quy định bên giữ phiếu giấy sau đối chiếu và không quyết định cách xử lý ảnh giấy tờ tùy thân.
- **Căn cứ**. Ghi âm 1 khoảng 00:43–01:39 và 03:07–03:32 đề cập giấy tờ tại khâu tiếp nhận. Ghi âm 2 khoảng 01:01–01:32 đề cập nhân viên hỗ trợ hồ sơ. Các đoạn này chưa xác định cách đưa phiếu chỉ định ngoài đến bác sĩ hoặc việc số hóa phiếu. 64A là quyết định của chủ dự án.
- **Đối chiếu hiện trạng**. Đọc tĩnh [đường xác minh y lệnh ngoài](../../src/backend/presentation/routers/patients.ts) và [ConfirmOrder](../../src/backend/application/use-cases/treatments/orders.ts) thấy nhánh xác nhận nhận nguồn và thông tin chỉ định, không yêu cầu tệp phiếu. Chưa có bằng chứng thực thi quy trình đối chiếu giấy giữa các vị trí theo 63A và 64A.

| Ca kiểm chứng đề nghị | Kết quả mong đợi |
|---|---|
| Tiếp nhận gửi yêu cầu, bệnh nhân hoặc nhân viên đưa phiếu đúng lượt đến bác sĩ có quyền | Bác sĩ kiểm tra giấy và xác nhận trên phần mềm mà không phải đính kèm tệp. Lưu riêng người nhập và bác sĩ xác minh. Khi đủ các điều kiện, chỉ chuyển lượt vào hàng chờ điều trị một lần. |
| Bác sĩ thấy thông tin trên máy nhưng chưa nhận được phiếu | Chưa xác nhận đủ căn cứ chỉ từ nội dung nhập tại quầy. Giữ chờ trên cùng lượt, không tự chuyển sang khám đầu. |
| Hai bệnh nhân trùng tên, phiếu mang đến thuộc người khác | Không xác nhận cho lượt đang mở. Đối chiếu lại đúng bệnh nhân và lượt, không chuyển chỉ định giữa hai hồ sơ. |
| Bác sĩ đã kiểm tra phiếu và xác định thiếu căn cứ | Bác sĩ yêu cầu khám đầu trên đúng lượt theo 63A. Không tạo lượt thứ hai hoặc yêu cầu tải ảnh để chuyển khám. |

- **Truy vết**. [POS-01-S2, POS-02-S1/S3 và POS-03](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [mục 1.3, 1.4 và 1.8](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Còn mở việc áp dụng danh sách chung như [50A](#oc07-q50-20261221) hay chỉ chuyển yêu cầu điện tử đến bác sĩ cụ thể khi giao phiếu giấy. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q65-20261221

**OC-07 · nhóm 1, mục 1.3 và 1.4 · G2 · 65A đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn A của chủ dự án cho câu hỏi “Yêu cầu xác minh chỉ định ngoài được chuyển đến bác sĩ nào?”. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [63A](#oc07-q63-20261221) giới hạn người xác minh và [64A](#oc07-q64-20261221) yêu cầu bác sĩ trực tiếp đối chiếu phiếu giấy. [50A](#oc07-q50-20261221) đã chọn danh sách chờ chung cho mở khóa mặt bệnh và rà soát chẩn đoán. Chưa chốt cách chuyển yêu cầu xác minh y lệnh ngoài.
- **Sau**. Tiếp nhận gửi một yêu cầu trên đúng lượt. Yêu cầu tự xuất hiện trong danh sách chờ chung của các bác sĩ có quyền riêng xác minh y lệnh ngoài và được phép xử lý lượt đó. Không cần chọn bác sĩ, không tự phân công riêng hoặc giữ việc cho người mở yêu cầu trước. Bác sĩ nhận phiếu giấy đối chiếu đúng người, lượt và nội dung rồi trực tiếp ghi quyết định bằng tài khoản cá nhân. Việc thấy yêu cầu trên máy không thay thế kiểm tra giấy.
- **Kết quả**. Khi máy chủ ghi nhận quyết định hợp lệ đầu tiên, yêu cầu xác minh đó rời danh sách chờ trên các trạm, giữ lịch sử và các yêu cầu khác còn mở. Nếu đủ căn cứ, chỉ xếp hàng điều trị khi mọi điều kiện đều đạt. Nếu bác sĩ yêu cầu khám đầu, chuyển cùng lượt sang chờ khám đúng một lần. Nếu chưa có bác sĩ đủ quyền hoặc chưa có người đối chiếu phiếu, lượt vẫn chờ xác minh, không giữ bàn hoặc giường.
- **Nhiều máy**. Theo [LAN-03-S2 và LAN-04](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md), khi ghi phải kiểm lại quyền, phạm vi, đúng người, lượt và phiên bản. Không cho quyết định từ dữ liệu cũ ghi đè kết quả đã nhận. Khi mất phản hồi, tra lại kết quả hoặc thử lại đúng lệnh theo cơ chế chống lặp. Sau mất kết nối, tải lại danh sách theo quyền hiện hành.
- **Căn cứ**. Ghi âm 1 khoảng 00:00–00:28 đề cập các máy trong mạng nội bộ. Ghi âm 2 khoảng 02:10–02:35 trao đổi về giảm thao tác. Các đoạn này chưa quy định cách giao yêu cầu xác minh y lệnh ngoài. Dùng danh sách chung là quyết định của chủ dự án.
- **Đối chiếu hiện trạng**. Đọc tĩnh [ma trận quyền](../../src/backend/domain/identity/permissions.ts), [xác nhận chỉ định](../../src/backend/application/use-cases/treatments/orders.ts) và [yêu cầu khám đầu](../../src/backend/application/use-cases/examinations/initial-exams.ts) thấy cả hai nhánh đang dùng `order:verify` của ba vai trò cũ. Chưa có bằng chứng thực thi danh sách chung theo quyền riêng của 63A trên nhiều máy.

| Ca kiểm chứng đề nghị | Kết quả mong đợi |
|---|---|
| Hai bác sĩ đủ quyền cùng thấy yêu cầu. Bác sĩ thứ nhất mở trước, bác sĩ thứ hai nhận và kiểm tra giấy | Bác sĩ thứ hai xác minh được mà không cần chuyển người nhận. Lưu đúng người quyết định. Cả hai máy cập nhật danh sách, không xóa lịch sử. |
| Hai máy gửi kết quả khác nhau cho cùng phiên bản, một máy xác minh đủ căn cứ và máy kia yêu cầu khám đầu | Chỉ quyết định hợp lệ đầu tiên được ghi. Máy còn lại báo đã xử lý và tải trạng thái mới. Một lượt không thể đồng thời chờ khám đầu và chờ điều trị. |
| Bác sĩ bị thu hồi quyền sau khi mở yêu cầu | Phiên cũ không thể ghi. Nếu chưa xử lý, yêu cầu vẫn còn cho bác sĩ khác đủ quyền. Tài khoản chỉ có quyền mở khóa hoặc rà soát không thấy yêu cầu xác minh này. |
| Máy chủ ghi thành công nhưng máy gửi mất phản hồi, sau đó thử lại cùng lệnh | Trả lại kết quả đã ghi. Không tạo thêm quyết định hoặc lượt chờ. |
| Xác minh y lệnh xong nhưng vẫn còn yêu cầu mở khóa mặt bệnh | Chỉ yêu cầu xác minh y lệnh rời danh sách. Giữ yêu cầu mở khóa cho người đủ quyền, chưa đưa vào hàng chờ điều trị. |

- **Truy vết**. [INT-03-S3/S6/S7](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md), [POS-01-S2, POS-02-S3 và POS-06-S1/S3](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [mục 1.3, 1.4, 4.3, 5.5 và 6.8](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). 65A chốt cách chuyển yêu cầu còn mở ở 64A. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q66-20261221

**OC-07 · nhóm 1, mục 1.2–1.4 và phạm vi tiếp nhận tại G2 · 66B đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn B của chủ dự án cho câu hỏi “Phần mềm có cần hỗ trợ đọc căn cước công dân ngay trong đợt triển khai này không?”. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [Yêu cầu thay đổi OC-07](#cr-oc07-20261220) và [đề xuất](../../openspec/changes/enable-multi-workstation-clinic-workflow/proposal.md) để riêng việc đọc căn cước, lưu ảnh và kết nối cổng ngoài. [INT-01](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md) đã có tìm, tạo và cập nhật hồ sơ tại quầy.
- **Sau**. Đưa hỗ trợ **quét mã QR trên căn cước và nhập thủ công** vào yêu cầu tiếp nhận của đợt này. Tiếp nhận có thể dùng dữ liệu đọc được để tìm hồ sơ cũ và điền trước các trường phù hợp. Nhân viên đối chiếu đúng người, kiểm tra thông tin trước khi chọn hồ sơ hoặc lưu. Không tự tạo, gộp, ghi đè hồ sơ hay mở lượt chỉ vì quét mã. Khi không mang căn cước, không đọc được mã hoặc thiết bị gặp sự cố, vẫn tiếp nhận thủ công trên cùng quy trình.
- **Nhận diện bệnh nhân**. Giữ mã bệnh nhân, lịch sử và liệu trình của đúng người theo [BR-002](../requirements/business-rules.md). Nếu kết quả không rõ hoặc mâu thuẫn, yêu cầu nhân viên đối chiếu trước khi ghi. Áp dụng cùng quyền, kiểm tra trùng và bảo vệ lượt đang mở cho cả hai cách nhập theo [POS-01-S2, POS-02-S1](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) và [LAN-04-S1](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md).
- **Giới hạn**. 66B chưa quyết định có lưu số định danh cá nhân, nội dung QR nguyên bản hay ảnh giấy tờ. Chưa chọn loại thiết bị, tích hợp đọc chip hoặc kết nối cổng ngoài. [64A](#oc07-q64-20261221) chỉ liên quan đến phiếu chỉ định điều trị từ cơ sở khác.
- **Căn cứ**. Ghi âm 1 khoảng 00:43–01:39 và 03:07–03:32 đề cập giấy tờ ở khâu tiếp nhận. Ghi âm 2 khoảng 02:10–02:35 trao đổi về giảm thao tác. Các đoạn này chưa xác nhận loại máy đọc, cách kết nối hoặc chính sách lưu dữ liệu. Chọn QR kèm nhập thủ công là quyết định của chủ dự án.
- **Đối chiếu hiện trạng**. [Quy tắc nhận diện](../../src/backend/domain/clinical/intake.ts) và [lưu hồ sơ](../../src/backend/application/use-cases/patients/patients.ts) kiểm tra xung đột mã và trường hợp trùng tên kèm số điện thoại. [Truy vấn tìm kiếm](../../src/backend/infrastructure/repositories/clinical/patients.ts) dùng mã, tên và điện thoại. [Bảng patients](../../src/backend/infrastructure/database/migrations/030_intake_diagnoses.sql) có mã nội bộ và mã tham chiếu phần mềm ngoài. Không suy ra trường mã ngoài dùng cho số căn cước. Chưa thấy luồng đọc QR trong phần tiếp nhận đã rà.

| Ca kiểm chứng đề nghị | Kết quả mong đợi |
|---|---|
| Người mới, quét được QR tương thích | Hiện thông tin dự kiến điền để Tiếp nhận kiểm tra và bổ sung. Trước khi xác nhận, chưa ghi hồ sơ hoặc lượt. |
| Người cũ có liệu trình mở, nhân viên đối chiếu rồi chọn đúng hồ sơ | Dùng lại đúng mã, lịch sử và tiến độ. Không tạo người thứ hai hoặc thay mã tham chiếu ngoài. |
| Nhiều người cùng tên hoặc thông tin quét khác hồ sơ đang chọn | Không tự gộp hay ghi đè. Nhân viên đối chiếu trước khi chọn hoặc cập nhật. |
| Không mang thẻ, thiết bị lỗi hoặc mã không đọc được | Vẫn tìm và nhập thủ công, giữ dữ liệu hợp lệ đã nhập. Không bắt buộc quét lại để tiếp nhận. |
| Hai máy đồng thời tiếp nhận cùng hồ sơ, một bên quét QR, bên kia nhập tay | Chỉ một lượt mở. Máy còn lại báo đã có lượt, chỉ dẫn về đúng lượt nếu được phép. |

- **Truy vết và khả thi**. [Kế hoạch OC-07, mục 1.2–1.4, 1.8 và 4.4](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Khi trình sửa OC-03, bổ sung yêu cầu, ca kiểm và ước lượng cho QR. Cần kiểm tra đầu ra và khả năng điền đúng thông tin trên thiết bị dự kiến dùng tại quầy với dữ liệu giả, kể cả khi quét lỗi. Chưa có bằng chứng tương thích thiết bị hoặc cam kết bàn giao trong 15 ngày. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng và thiết bị **Not Run**.

## OC07-Q67-20261221

**OC-07 · nhóm 1, mục 1.3 và 1.4 · G2 · 67A đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn A của chủ dự án cho câu hỏi “Có lưu số căn cước để nhận diện bệnh nhân khi quay lại không?”. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [66B](#oc07-q66-20261221) chốt hỗ trợ quét QR căn cước và nhập thủ công nhưng chưa quyết định lưu số căn cước. [INT-01](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md) quy định tra cứu, đối chiếu và giữ đúng hồ sơ xuyên liệu trình.
- **Sau**. Lưu số căn cước khi có để hỗ trợ tìm đúng hồ sơ. Giữ mã bệnh nhân nội bộ làm định danh chính theo [BR-002](../requirements/business-rules.md). Số căn cước là thông tin đối chiếu bổ sung, độc lập với mã tham chiếu phần mềm ngoài. Lần đầu, nhân viên kiểm tra trước khi lưu. Lần sau, quét hoặc nhập số để tìm hồ sơ, đối chiếu đúng người rồi mới tiếp nhận. Vẫn tìm và tiếp nhận thủ công khi không có số hoặc không mang thẻ. Không xóa số đã lưu chỉ vì lần sau bệnh nhân không mang thẻ.
- **Phạm vi quyền**. Giới hạn việc xem đầy đủ số căn cước theo nhiệm vụ. Việc tra cứu không mặc nhiên cho phép thay số đã lưu. Chưa chốt danh sách người được xem đầy đủ, quyền bổ sung lần đầu và quyền đính chính. 67A chỉ chốt việc lưu số, chưa chốt lưu ảnh thẻ hay nội dung QR nguyên bản. Cần đối chiếu nhu cầu và căn cứ lưu với phòng khám trước khi sử dụng dữ liệu thật.
- **Giới hạn nghiệp vụ**. Không tìm thấy theo số chưa đủ kết luận đây là người mới vì có hồ sơ cũ chưa có số. Nếu có mâu thuẫn thì giữ nguyên dữ liệu để đối chiếu theo 66B, không tự chuyển số hoặc gộp hồ sơ. Tìm đúng người bằng căn cước không thay xác minh chỉ định khi quên sổ theo [16A](#oc07-q16-20261220).
- **Căn cứ**. Ghi âm 1 khoảng 00:43–01:39 và 03:07–03:32 đề cập giấy tờ ở khâu tiếp nhận. Ghi âm 2 khoảng 02:10–02:35 trao đổi về giảm thao tác. Hai đoạn chưa xác nhận việc lưu số căn cước hay phân quyền sửa. 67A là quyết định của chủ dự án.
- **Đối chiếu hiện trạng**. [Bảng patients](../../src/backend/infrastructure/database/migrations/030_intake_diagnoses.sql) dùng mã nội bộ và mã tham chiếu phần mềm ngoài. [Kiểm tra trùng](../../src/backend/domain/clinical/intake.ts) và [truy vấn hồ sơ](../../src/backend/infrastructure/repositories/clinical/patients.ts) chưa có tiêu chí riêng cho số căn cước. [Luồng lưu hiện tại](../../src/backend/application/use-cases/patients/patients.ts) kiểm quyền `intake:write` cho cả tạo và cập nhật. Chưa có bằng chứng quyền xem hoặc sửa số căn cước đã được triển khai.

| Ca kiểm chứng đề nghị | Kết quả mong đợi |
|---|---|
| Người mới có số căn cước, nhân viên đối chiếu và lưu, lần sau quét lại | Tìm thấy đúng hồ sơ. Giữ mã nội bộ, lịch sử và tiến độ. Không tạo thêm người hoặc tự mở lượt khi quét. |
| Người cũ có liệu trình 6/15, hồ sơ chưa có số căn cước | Vẫn tìm được bằng mã bệnh nhân, tên hoặc điện thoại. Sau khi đối chiếu và bổ sung đúng quyền, giữ 6/15 và mã tham chiếu ngoài nếu có. |
| Không có căn cước hoặc không mang thẻ khi quay lại | Vẫn có thể tiếp nhận thủ công sau khi xác định đúng người. Không điền số giả hoặc xóa số có sẵn. |
| Số vừa quét đã gắn với hồ sơ khác, hoặc hai máy cùng định gắn một số cho hai hồ sơ | Không ghi đè hoặc gắn chồng số. Yêu cầu đối chiếu, không tiết lộ thông tin hồ sơ ngoài phạm vi được phép. |
| Tìm thấy đúng bệnh nhân nhưng quên sổ khám | Giữ cùng lượt chờ bác sĩ xác minh theo 16A, chưa đưa vào hàng chờ điều trị chỉ vì số căn cước khớp. |
| Người được phép tìm hồ sơ nhưng không được xem đầy đủ số | Không trả số đầy đủ ngoài quyền, kể cả khi mở trực tiếp chi tiết hồ sơ. |

- **Truy vết**. [INT-01-S1/S3](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md), [POS-01-S2, POS-02-S1/S3](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [LAN-04](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md), [mục 1.3, 1.4, 1.8, 1.10, 4.4 và 6.8](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Cần tính phần bổ sung dữ liệu, tra cứu, kiểm tra trùng và quyền khi trình sửa OC-03 và OC-06. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng và thiết bị **Not Run**.

## OC07-Q68-20261221

**OC-07 · nhóm 1, mục 1.3 và 1.4 · G2 · 68A đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn A của chủ dự án cho câu hỏi “Ai được quyền bổ sung và sửa số căn cước của bệnh nhân?”. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [66B](#oc07-q66-20261221) cho phép quét QR hoặc nhập tay. [67A](#oc07-q67-20261221) chốt lưu số căn cước khi có để tìm đúng hồ sơ, còn mở quyền bổ sung lần đầu và đính chính.
- **Sau**. Nhân viên có quyền **Tiếp nhận** được bổ sung lần đầu sau khi đối chiếu đúng người nếu hồ sơ chưa có số căn cước. Chỉ tài khoản được cấp riêng **quyền đính chính số căn cước** mới được thay số đã lưu. Mỗi lần đính chính phải có lý do, lưu đúng hồ sơ, tài khoản thao tác và thời điểm. Quyền Tiếp nhận, tra cứu hoặc kiêm nhiệm theo [01A](#oc07-q01-20261220) không tự cấp quyền đính chính.
- **Giới hạn**. Nếu số định lưu đã thuộc hồ sơ khác, dừng ghi để xác minh kể cả khi người thao tác có quyền đính chính. Không tự chuyển số, gộp hồ sơ hoặc đổi mã bệnh nhân và lịch sử. Bỏ trống số khi cập nhật thông tin khác không xóa số đã lưu. 68A không cấp quyền xóa số để nhập lại, chưa chốt ai được xem đầy đủ số đã lưu.
- **Kiểm tra khi ghi**. Áp dụng cùng quy tắc cho quét QR và nhập tay. Máy chủ đối chiếu quyền, phiên bản và số hiện có tại thời điểm ghi. Nếu trạm khác đã bổ sung số trước, không dùng dữ liệu cũ để ghi đè dưới danh nghĩa bổ sung lần đầu. Sau khi đối chiếu lại, chỉ khi thay số mới cần quyền đính chính. Lưu thay đổi và nhật ký cùng giao dịch theo [LAN-03-S2 và LAN-04](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md).
- **Căn cứ**. Ghi âm 1 khoảng 00:43–01:39 và 03:07–03:32 đề cập giấy tờ ở quầy. Ghi âm 2 khoảng 02:10–02:35 đề cập giảm thao tác. Hai đoạn chưa phân quyền đính chính thông tin định danh. 68A là quyết định của chủ dự án.
- **Đối chiếu hiện trạng**. [Luồng lưu hồ sơ](../../src/backend/application/use-cases/patients/patients.ts) dùng `intake:write` cho cả tạo và cập nhật, có kiểm phiên bản và ghi nhật ký. [Kho hồ sơ](../../src/backend/infrastructure/repositories/clinical/patients.ts) kiểm phiên bản khi cập nhật. [Ma trận quyền](../../src/backend/domain/identity/permissions.ts) và phần lưu đã rà chưa tách quyền đính chính số căn cước. Kiểm phiên bản chỉ ngăn dữ liệu cũ ghi đè, chưa giới hạn người được sửa sau khi tải lại.

| Ca kiểm chứng đề nghị | Kết quả mong đợi |
|---|---|
| Hồ sơ 6/15 chưa có số, nhân viên Tiếp nhận đối chiếu đúng người và bổ sung số chưa gắn với hồ sơ nào | Lưu trên chính hồ sơ cũ. Giữ mã nội bộ, tiến độ và lịch sử. Không yêu cầu quyền đính chính. |
| Nhân viên chỉ có quyền Tiếp nhận thử thay số đã lưu qua quét QR, nhập tay hoặc yêu cầu trực tiếp | Từ chối thay số. Giữ nguyên hồ sơ. |
| Người có quyền đính chính nhập số đúng, không trùng | Thiếu lý do thì chưa lưu. Khi đủ lý do, ghi thay đổi một lần và truy được tài khoản, thời điểm, lý do trên đúng hồ sơ. |
| Số mới đã gắn với hồ sơ khác | Dừng ghi để xác minh, giữ nguyên cả hai hồ sơ và không tiết lộ dữ liệu ngoài quyền. |
| Hai trạm cùng mở hồ sơ chưa có số, trạm A lưu trước, trạm B định lưu số khác | Từ chối bản cũ của B. Sau khi tải lại, B không thể thay số của A nếu chỉ có quyền Tiếp nhận. |
| Quyền đính chính bị thu hồi khi đang nhập | Máy chủ không cho ghi bằng quyền cũ. Số đã lưu vẫn giữ nguyên. |

- **Truy vết**. [INT-01 và INT-01-S3](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md), [POS-01-S1/S2, POS-02-S1 và POS-06-S1](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [SEC-02 và SEC-03](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md), [mục 1.3, 1.4, 1.8, 1.10, 4.4, 5.4 và 6.8](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng và thiết bị **Not Run**.

## OC07-Q69-20261221

**OC-07 · nhóm 1, mục 1.3 · G2 · 69A đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là lựa chọn A của chủ dự án cho câu hỏi “Những ai được phép xem đầy đủ số căn cước của bệnh nhân?”. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [66B](#oc07-q66-20261221) cho phép quét QR hoặc nhập tay. [67A](#oc07-q67-20261221) cho lưu số khi có để tra cứu. [68A](#oc07-q68-20261221) tách quyền bổ sung lần đầu và quyền đính chính. Chưa chốt ai được xem đầy đủ số đã lưu.
- **Sau**. Chủ phòng khám hoặc Quản trị viên cấp riêng **quyền xem đầy đủ số căn cước** cho từng tài khoản cá nhân theo công việc. Máy chủ kiểm tra cả quyền và phạm vi được giao. Quyền tra cứu, bổ sung lần đầu hoặc đính chính không tự cho xem đầy đủ số đã lưu. Chiều ngược lại, quyền xem đầy đủ không tự cho phép thay số, mở hồ sơ ngoài phạm vi hoặc xuất số căn cước ra báo cáo.
- **Phân bổ đề xuất ban đầu**. Ưu tiên cấp cho tài khoản Tiếp nhận và Phòng hồ sơ có nhu cầu đối chiếu. Điều phối viên và bác sĩ mặc định xem số đã che khi cần đối chiếu. Người chỉ làm nhiệm vụ kỹ thuật viên không thấy số, kể cả bốn số cuối. Không cấp hàng loạt theo chức danh hoặc máy. Người cần đối chiếu nhưng chưa được cấp quyền xem đầy đủ chỉ thấy bốn số cuối, ví dụ `********1234` với dữ liệu giả.
- **Giới hạn khi đọc**. Nhân viên có quyền tra cứu vẫn có thể dùng số nhập tay hoặc quét QR để tìm đúng người. Dữ liệu do nhân viên vừa cung cấp để tìm kiếm không phải là căn cứ cấp quyền đọc lại số đã lưu. Máy chủ loại bỏ hoặc che số trước khi trả kết quả theo nhiệm vụ, kể cả danh sách và chi tiết. Khi đổi vị trí, đổi người trên máy dùng chung hoặc thu hồi quyền, áp dụng [POS-01-S1/S2](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) và [LAN-03-S1/S2](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md) để phiên sau không thấy dữ liệu ngoài quyền.
- **Căn cứ**. Ghi âm 1 khoảng 00:43–01:39 đề cập giấy tờ ở khâu tiếp nhận. Ghi âm 2 khoảng 01:01–01:32 đề cập nhân viên hỗ trợ hoàn thiện hồ sơ. Hai đoạn chưa quy định vị trí được xem số đầy đủ hoặc cách che số. 69A là quyết định của chủ dự án.
- **Đối chiếu hiện trạng**. [SearchPatient và ReadPatient](../../src/backend/application/use-cases/patients/patients.ts) cùng kiểm `patients:read`. Kết quả tìm kiếm chỉ trả bốn số cuối điện thoại, còn đường đọc chi tiết trả đối tượng bệnh nhân. [Ma trận quyền hiện hành](../../src/backend/domain/identity/permissions.ts) chưa có quyền riêng để xem số căn cước. Khi bổ sung trường này cần kiểm tra cả hai đường đọc để dữ liệu ngoài quyền không đến máy trạm.

| Ca kiểm chứng đề nghị | Kết quả mong đợi |
|---|---|
| Hai nhân viên Tiếp nhận cùng được tra cứu, chỉ người thứ nhất được xem đầy đủ | Cả hai tìm được đúng hồ sơ trong phạm vi. Người thứ nhất được xem đầy đủ. Người thứ hai chỉ thấy bốn số cuối khi cần đối chiếu, kể cả khi mở chi tiết trực tiếp. |
| Nhân viên Phòng hồ sơ có quyền xem đầy đủ nhưng không có quyền đính chính | Đối chiếu được số trong hồ sơ được giao. Không thể thay số đã lưu. |
| Tài khoản xem đầy đủ tại quầy đăng xuất, kỹ thuật viên chỉ có quyền thực hiện bước đăng nhập trên cùng máy | Không còn số của phiên trước. Kỹ thuật viên không thấy cả số đã che trong công việc của mình hoặc khi quay lại trang cũ. |
| Tài khoản được cấp quyền xem đầy đủ đang đăng nhập trên hai máy thì bị thu hồi quyền | Các phiên cũ bị thu hồi. Khi đăng nhập lại, không lấy được số đầy đủ qua danh sách, chi tiết hoặc luồng cập nhật. |
| Người có quyền xem đầy đủ yêu cầu hồ sơ ngoài phạm vi hoặc xuất Excel thực hiện ngày | Từ chối truy cập ngoài phạm vi. Quyền xem không bổ sung cột số căn cước vào Excel. |

- **Truy vết**. [INT-01-S1/S3](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md), [SEC-02, SEC-03 và SEC-04](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md), [mục 1.3, 1.8, 1.10, 4.3, 5.4, 5.5 và 6.8](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). 69A chốt quyền đọc số đã lưu. Việc lưu ảnh căn cước và nội dung QR nguyên bản vẫn chưa chốt. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng và thiết bị **Not Run**.

## OC07-Q70-20261221

**OC-07 · nhóm 1, mục 1.3, 1.4 và phạm vi tiếp nhận tại G2 · 70A đã điều chỉnh theo trả lời của chủ dự án ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Câu hỏi “Có cần lưu hình ảnh căn cước của bệnh nhân trên phần mềm không?”. Chủ dự án trả lời “Chỉ lưu thông tin cần thiết sau khi quét QR, có thể lưu hoặc không lưu hình ảnh.” Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [66B](#oc07-q66-20261221) cho quét QR hoặc nhập tay. [67A](#oc07-q67-20261221) cho lưu số căn cước khi có. [69A](#oc07-q69-20261221) giới hạn việc xem đầy đủ số đã lưu. Đề xuất A ban đầu loại việc lưu ảnh khỏi đợt này. Chủ dự án đã sửa phần đó để phòng khám linh hoạt theo nhu cầu.
- **Sau**. Khi quét QR, chỉ lưu các trường cần thiết đã được nhân viên đối chiếu, không lưu riêng toàn bộ chuỗi QR gốc. **Ảnh căn cước là tùy chọn.** Người thao tác có thể hoàn tất tiếp nhận mà không có ảnh hoặc chủ động đính kèm ảnh khi cần. Quét mã không tự lưu ảnh, không buộc chọn một cách cố định cho mọi bệnh nhân. Thêm ảnh không tự ghi đè thông tin định danh hoặc thay thế quy trình đính chính ở [68A](#oc07-q68-20261221).
- **Đề xuất thao tác**. Mặc định không đính kèm ảnh. Chỉ dùng thao tác “Thêm ảnh căn cước” khi có nhu cầu trên hồ sơ đang xử lý. Không hỏi lại “Có lưu ảnh không?” ở mỗi lượt. Nếu riêng bước lưu ảnh lỗi, báo rõ ảnh chưa được lưu, giữ dữ liệu hợp lệ và cho tiếp tục không kèm ảnh khi các điều kiện khác đạt. Quy tắc mất kết nối máy chủ theo [LAN-04](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md) vẫn áp dụng. Đây là đề xuất cho luồng thao tác, chưa phải thiết kế giao diện đã duyệt.
- **Phạm vi và quyền**. Quyết định này chỉ áp dụng cho ảnh căn cước. Giữ nguyên [55A](#oc07-q55-20261221) về giấy xác nhận kết thúc liệu trình và [64A](#oc07-q64-20261221) về phiếu chỉ định ngoài. Ảnh có thể chứa cả số đầy đủ và mã QR. Khi phân quyền phải tránh việc mở ảnh để đọc thông tin đã bị giới hạn theo 69A. Chưa chốt quyền xem lại, thêm, thay hoặc xóa ảnh. Không tự cấp quyền mới cho tài khoản hiện có.
- **Căn cứ**. Ghi âm 1 khoảng 00:43–01:39 và 03:07–03:32 đề cập giấy tờ tại quầy. Ghi âm 2 khoảng 01:01–01:32 nhắc nhân viên hỗ trợ hồ sơ và 02:10–02:35 trao đổi về giảm thao tác. Chưa có căn cứ từ các đoạn này để ấn định phải lưu ảnh cho mọi hồ sơ hay phân quyền xem ảnh. Lưu ảnh tùy chọn là quyết định của chủ dự án.
- **Đối chiếu hiện trạng**. Đọc tĩnh [dữ liệu tiếp nhận](../../src/backend/presentation/routers/patients.ts), [luồng hồ sơ](../../src/backend/application/use-cases/patients/patients.ts) và [bảng patients](../../src/backend/infrastructure/database/migrations/030_intake_diagnoses.sql) chưa thấy luồng lưu và đọc ảnh căn cước. [Đề xuất OC-07](../../openspec/changes/enable-multi-workstation-clinic-workflow/proposal.md) tách ảnh giấy tờ khỏi ước lượng ban đầu. Cần bổ sung phạm vi lưu trữ, kiểm quyền, sao lưu, phục hồi và ước lượng khi trình sửa các gói liên quan.

| Ca kiểm chứng đề nghị | Kết quả mong đợi |
|---|---|
| Quét QR, kiểm tra và lưu thông tin cần thiết, không thêm ảnh | Hoàn tất tiếp nhận nếu đủ điều kiện. Không phát sinh ảnh hoặc bản lưu riêng của chuỗi QR gốc. |
| Có nhu cầu đối chiếu ảnh ở một hồ sơ, hồ sơ kế tiếp không cần ảnh | Khi được phép, gắn ảnh đúng hồ sơ thứ nhất. Hồ sơ thứ hai không phải đính kèm và không nhận ảnh từ lượt trước. |
| Bệnh nhân trở lại, không mang thẻ hoặc không muốn thêm ảnh mới | Tìm và tiếp nhận thủ công theo 66B. Không yêu cầu chụp lại, không tự xóa ảnh cũ hoặc số đã lưu. |
| Chỉ việc lưu ảnh gặp lỗi trong khi máy chủ vẫn phục vụ tiếp nhận | Đề xuất cho tiếp tục không ảnh, thông báo đúng kết quả và không tạo lại bệnh nhân hoặc lượt khi thử lại. |
| Đổi người dùng trên máy chung hoặc tài khoản không được xem đủ số | Không để lộ ảnh hoặc ảnh thu nhỏ chứa số đầy đủ qua phiên trước, danh sách hoặc đường dẫn tệp trực tiếp. |

- **Truy vết**. [INT-01](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md), [POS-01-S2 và POS-02-S1](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [LAN-03-S1/S2](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md), [SEC-02, SEC-03 và OPS-05](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md), [mục 1.3, 1.4, 1.6, 1.8, 1.10 và 6.8](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). 70A điều chỉnh yêu cầu khảo sát, chưa cam kết bàn giao trong 15 ngày. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng và thiết bị **Not Run**.

## OC07-Q71-20261221

**OC-07 · nhóm 1, mục 1.3 · G2 · câu 71 đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là trả lời trực tiếp của chủ dự án cho câu hỏi “Phân quyền quản lý ảnh căn cước như thế nào?”. Chủ dự án đồng ý cấp quyền linh hoạt theo từng tài khoản như đề xuất. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [70A đã điều chỉnh](#oc07-q70-20261221) cho phép đính kèm ảnh tùy nhu cầu, chưa chốt người được thao tác. [69A](#oc07-q69-20261221) giới hạn quyền xem đầy đủ số căn cước. Ảnh có thể hiển thị cả số và mã QR.
- **Sau**. Chủ phòng khám hoặc Quản trị viên cấp từng quyền cho tài khoản cá nhân theo nhiệm vụ và phạm vi hồ sơ được giao. Một tài khoản có thể được cấp nhiều quyền. Không tự cấp quyền theo máy, chức danh hoặc tài khoản cũ. Việc không có ảnh không cản trở tiếp nhận.

| Thao tác | Điều kiện đã chốt |
|---|---|
| Thêm ảnh lần đầu | Nhân viên Tiếp nhận được cấp quyền thêm ảnh. Không dùng thao tác thêm để ghi đè ảnh đã có. |
| Xem ảnh đã lưu | Cần đồng thời quyền xem ảnh và quyền xem đầy đủ số căn cước theo 69A. Chỉ có một trong hai quyền thì không được xem ảnh. |
| Thay thế ảnh | Cần quyền thay ảnh riêng. Việc thay ảnh không tự đính chính số căn cước theo [68A](#oc07-q68-20261221). |
| Xóa ảnh | Cần quyền xóa riêng và bắt buộc ghi lý do. Xóa ảnh không xóa số căn cước, hồ sơ bệnh nhân hay lịch sử thay đổi. |
| Xem lịch sử thay đổi | Chỉ tài khoản được cấp quyền kiểm tra lịch sử trong phạm vi được giao. Quyền này không tự cho phép mở ảnh hoặc xem đầy đủ số căn cước. |

- **Giới hạn**. Máy chủ kiểm tra quyền và phạm vi trên cả đường mở tệp, ảnh thu nhỏ và chi tiết. Việc được phép thêm, thay hoặc xóa không tự cho phép đọc lại ảnh đã lưu. Lưu vết thao tác thay đổi với đúng hồ sơ, tài khoản, thời điểm và lý do khi xóa. Lịch sử thao tác không đồng nghĩa với lưu bản sao của từng ảnh cũ. Quyết định này chưa quy định thời hạn lưu hoặc cách xử lý bản sao lưu sau khi xóa ảnh.
- **Căn cứ**. Ghi âm 1 khoảng 00:43–01:39 đề cập giấy tờ tại quầy. Ghi âm 2 khoảng 01:01–01:32 đề cập nhân viên hỗ trợ hồ sơ. Hai đoạn chưa phân quyền quản lý ảnh. Năm quyền trên là quyết định của chủ dự án.
- **Đối chiếu hiện trạng**. [Ma trận quyền](../../src/backend/domain/identity/permissions.ts) có `patients:read`, `intake:write` và `audit:read` theo ba vai trò cũ. [Đường xử lý bệnh nhân](../../src/backend/presentation/routers/patients.ts) chưa có các thao tác ảnh căn cước đã chốt. Khi trình sửa OC-06, phân biệt quyền xem lịch sử ảnh với quyền xem nhật ký quản trị toàn hệ thống. Chưa chốt mã quyền kỹ thuật.

| Ca kiểm chứng đề nghị | Kết quả mong đợi |
|---|---|
| Tiếp nhận được thêm lần đầu nhưng chưa được thay hoặc xem ảnh đã lưu | Có thể thêm vào hồ sơ chưa có ảnh. Sau khi lưu, không thể mở lại hoặc dùng lệnh thêm để thay ảnh. |
| Tài khoản có đủ hai quyền xem và đúng phạm vi | Xem được ảnh. Nếu thiếu một quyền hoặc hồ sơ ngoài phạm vi, không nhận ảnh kể cả qua đường dẫn trực tiếp hoặc ảnh thu nhỏ. |
| Hai máy cùng mở hồ sơ chưa có ảnh, một máy lưu trước | Máy thứ hai phải đối chiếu lại hồ sơ. Không ghi đè ảnh đã lưu bằng quyền thêm lần đầu. |
| Tài khoản chỉ có quyền thay ảnh, hoặc có quyền xóa nhưng bỏ trống lý do | Không xóa được. Nếu thay ảnh thất bại thì giữ ảnh cũ. |
| Tài khoản có quyền xóa gửi lý do hợp lệ, sau đó người được phép kiểm tra lịch sử | Ảnh không còn trong hồ sơ đang dùng. Truy được người xóa, thời điểm và lý do. Không trả nội dung ảnh chỉ từ quyền xem lịch sử. |
| Đổi người trên máy chung hoặc thu hồi một trong hai quyền xem khi đang đăng nhập | Không để phiên mới thấy ảnh của người trước. Phiên bị thu hồi không thể tiếp tục lấy ảnh bằng quyền cũ. |

- **Truy vết**. [POS-01-S1/S2 và POS-02-S1](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [LAN-03-S1/S2 và LAN-04](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md), [SEC-02, SEC-03 và SEC-04](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md), [mục 1.3, 1.8, 1.10, 5.4 và 6.8](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Câu 71 chốt yêu cầu phân quyền ảnh còn mở ở 70A. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng và thiết bị **Not Run**.

## OC07-Q72-20261221

**OC-07 · nhóm 1, mục 1.4, 1.5 và phạm vi trao đổi dữ liệu tại G2 · câu 72 đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là câu trả lời của chủ dự án về việc liên kết ClinicFlow với phần mềm bệnh án khác. Chủ dự án xác nhận phòng khám đang dùng phần mềm bệnh án và sẽ khảo sát tại chỗ. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [25A](#oc07-q25-20261220) quy định Phòng hồ sơ kiểm tra dữ liệu sẵn có và đối chiếu giấy tờ. [Đề xuất OC-07](../../openspec/changes/enable-multi-workstation-clinic-workflow/proposal.md) để riêng quyết định kết nối cổng ngoài. [55A–59A](#arch-review-q55-q59-20261216) và [22A](#oc07-q22-20261220) đã cho phép nhập lịch sử đã đối chiếu, kể cả bổ sung sau khi bắt đầu vận hành.
- **Sau**. Trước mắt ClinicFlow **hoạt động độc lập** trong mạng nội bộ như phương án A. Không phụ thuộc kết nối trực tiếp đến phần mềm bệnh án để tiếp nhận và điều trị. Chưa đưa kết nối API hay đồng bộ tự động vào đợt này. Theo phương án B, **xuất Excel từ ClinicFlow** theo biểu mẫu cụ thể khi có mẫu và xác định được các trường cần xuất. Giữ báo cáo thực hiện ngày theo [RPT-02](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md) và quyền xuất hiện hành. Chưa xác nhận báo cáo đó trùng định dạng bên nhận.
- **Chiều nhập đang khảo sát**. Chủ dự án sẽ xem cách lấy dữ liệu từ phần mềm bệnh án vào ClinicFlow trước khi quyết định điều chỉnh. Chưa có tên, phiên bản hệ thống nguồn, tệp mẫu, quy cách mã, tần suất hoặc phạm vi dữ liệu phát sinh cần chuyển. Việc có phần mềm bệnh án không chứng minh phần mềm đó hỗ trợ xuất đủ lịch sử hoặc nhập ngược tệp Excel.
- **Căn cứ**. Ghi âm 1 khoảng 02:41–02:49 và 03:07–03:35 đề cập thông tin bệnh án. Ghi âm 2 khoảng 00:30–00:59 và 01:01–01:32 đề cập người hoàn thiện hồ sơ và việc hỗ trợ nhập liệu. Hai bản ghi chưa xác định giao diện trao đổi dữ liệu. Phạm vi A và B có điều kiện là quyết định của chủ dự án.
- **Đối chiếu hiện trạng**. [CSV hồ sơ cơ bản](../../src/backend/application/use-cases/patients/import-patients.ts), [mẫu Excel lịch sử v1](../requirements/templates/ClinicFlow-History-v1.xlsx) và báo cáo thực hiện ngày có mục đích riêng. [Bộ đọc lịch sử](../../src/backend/domain/clinical/history-import.ts) yêu cầu 16 cột, phân biệt mã buổi, mã lần thực hiện và người tham gia. [Kho nhập lịch sử](../../src/backend/infrastructure/repositories/clinical/history-import.ts) tìm hồ sơ theo mã nội bộ. [Bảng bệnh nhân](../../src/backend/infrastructure/database/migrations/030_intake_diagnoses.sql) có mã tham chiếu ngoài riêng. Nếu hai mã khác nhau, đưa thẳng mã ngoài vào cột mã bệnh nhân của mẫu lịch sử có nguy cơ tạo trùng hoặc nhận nhầm người.

### Đề xuất khảo sát tại phòng khám cho câu 72

1. Theo dõi một lượt từ tiếp nhận đến hoàn thiện hồ sơ. Ghi nhận hệ thống nào tạo mã bệnh nhân, nơi nhập chỉ định, nơi ghi kết quả thực tế và bước nhân viên đang phải nhập lại.
2. Xin bản mẫu xuất danh sách bệnh nhân, lịch sử chi tiết và danh mục mã liên quan, giữ nguyên tiêu đề, kiểu dữ liệu và mã có số 0 đầu. Dùng dữ liệu giả. Nếu bên nhận cần Excel do ClinicFlow xuất, xin riêng mẫu trống và quy tắc kiểm của bên nhận.
3. Kiểm tra mã bệnh nhân có ổn định qua nhiều liệu trình, cách phân biệt hai buổi cùng ngày, nhiều thủ thuật một buổi, hai người cùng làm và buổi bảo lưu. Phân biệt chỉ định với kết quả đã thực hiện. Đối chiếu trạng thái đợt, tổng buổi, thời gian, nhân viên, mã bệnh và căn cứ xác nhận.
4. Đề xuất ghép mã nguồn với mã nội bộ đã đối chiếu trước khi chuyển sang mẫu ClinicFlow. Khi chưa rõ, giữ riêng nhóm cần xác minh, không ghép theo tên hoặc tự dựng các buổi từ số tổng. Dùng [xem trước và xác nhận theo nhóm](../../src/backend/application/use-cases/patients/history-import.ts) của [INT-01 và INT-10](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md) khi đủ dữ kiện. Cách chuyển đổi cụ thể và tần suất nhập còn chờ khảo sát.

| Ca kiểm chứng đề nghị | Kết quả mong đợi |
|---|---|
| Phần mềm bệnh án không kết nối được hoặc chưa có tệp | ClinicFlow vẫn vận hành độc lập với ca đủ điều kiện. Giữ kiểm tra đúng phần lịch sử còn thiếu đã biết theo INT-10-S5/S6. |
| Mã ngoài khác mã nội bộ của cùng người, có đợt đã kết thúc và đợt đang 6/15 | Xem trước trên đúng hồ sơ sau khi đối chiếu mã. Đợt cũ chỉ giữ lịch sử, đợt đang mở giữ 6/15. Không tạo lại người hay công việc hồi tố. |
| Một buổi có nhiều thủ thuật, một lần thực hiện có hai nhân viên. Nhập lại tệp đổi tên | Giữ cả hai người, chỉ tính một lần thực hiện cho thủ thuật đó và một buổi đủ điều kiện. Không tăng tiến độ khi nhập lại. |
| Tệp chỉ có số tổng, thiếu chi tiết buổi hoặc mã không rõ | Giữ lại nhóm chưa đủ căn cứ để đối chiếu, không tạo lịch sử giả. Nhóm khác đủ điều kiện được xử lý độc lập. |
| Có mẫu Excel của bên nhận | Đối chiếu cột, mã, cách tính số dòng và tổng với dữ liệu giả. Kiểm tra bằng phần mềm đích trước khi xác nhận tương thích. |

- **Truy vết**. [Hướng dẫn nhập lịch sử](../requirements/business-review-guide.md), [INT-10-S1/S2/S5–S8/S10/S13 và INT-13](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md), [SEC-02, SEC-03, RPT-02 và RPT-04](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md), [POS-02 và POS-05](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [mục 1.4, 1.5, 1.8 và 1.10](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa duyệt G2, chưa đổi đặc tả hoặc mã ứng dụng. Cần ước lượng riêng khi có mẫu. Chưa nhập, xuất hoặc chuyển dữ liệu thật. Kiểm thử ứng dụng và tương thích tệp nguồn, đích **Not Run**.

## OC07-Q73-20261221

**OC-07 · nhóm 1, mục 1.3–1.5 · G2 · câu 73 đã chốt hỗ trợ hai luồng, quy định của phòng khám chờ xác minh ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là trả lời trực tiếp của chủ dự án về thứ tự tạo hồ sơ bệnh nhân giữa ClinicFlow và phần mềm bệnh án. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [Câu 72](#oc07-q72-20261221) chốt ClinicFlow hoạt động độc lập và hỗ trợ xuất Excel khi có mẫu cụ thể. Đã biết phòng khám dùng phần mềm bệnh án. Chưa xác định hệ thống nào phải tạo hồ sơ trước.
- **Sau**. Chủ dự án chọn hỗ trợ cả hai luồng dưới đây. Chưa lấy mã bệnh nhân của phần mềm bệnh án làm điều kiện bắt buộc cho mọi lượt tiếp nhận trong ClinicFlow. Các buổi điều trị, người thực hiện, thời gian thực tế và phân công phát sinh tại ClinicFlow được ghi nhận trực tiếp trên đúng hồ sơ, lượt và liệu trình.
- **Đã có hồ sơ trên phần mềm bệnh án**. Tiếp nhận sử dụng thông tin đã xuất sau khi dữ liệu được đối chiếu và chuyển về định dạng phù hợp. Tìm đúng hồ sơ ClinicFlow trước khi tạo mới, đối chiếu mã bệnh nhân của hai hệ thống. Giữ cách xử lý đợt đã kết thúc và đợt đang điều trị theo [22A](#oc07-q22-20261220). Có hồ sơ hoặc có tệp chưa đủ để tự mở lượt hay xác nhận chỉ định.
- **Tạo hồ sơ tại ClinicFlow trước**. Khi bệnh nhân đến trực tiếp, Tiếp nhận tìm hồ sơ đã có, đối chiếu và nếu là người mới thì tạo bằng QR hoặc nhập tay theo [66B](#oc07-q66-20261221). Giữ mã bệnh nhân nội bộ và tách số căn cước khỏi mã tham chiếu ngoài theo [67A](#oc07-q67-20261221). Nếu nhận được mã ngoài sau đó, cần đối chiếu với người đã có để tránh nhân đôi hồ sơ và lịch sử.
- **Còn chờ khảo sát**. Chủ dự án sẽ xác minh tại phòng khám việc tạo hồ sơ trên phần mềm bệnh án có bắt buộc trước khi khám hoặc điều trị hay không. Cần phân biệt mã người bệnh ổn định với mã lượt khám hoặc mã đợt. Chưa xác nhận quy định thực tế, khả năng tương thích tệp, quy tắc tự ghép mã hay đồng bộ trực tiếp. Lựa chọn hai luồng là quyết định thiết kế của chủ dự án.
- **Căn cứ**. Ghi âm 1 khoảng 02:41–02:49 và 03:07–03:35 đề cập dữ liệu bệnh án. Ghi âm 2 khoảng 00:30–00:59 đề cập người hoàn thiện hồ sơ trước ra viện. Các đoạn này chưa xác định thứ tự bắt buộc giữa hai phần mềm.
- **Đối chiếu hiện trạng**. [Kho hồ sơ](../../src/backend/infrastructure/repositories/clinical/patients.ts) có thể cập nhật mã tham chiếu ngoài trên hồ sơ đã có. [Luồng nhập CSV](../../src/backend/application/use-cases/patients/import-patients.ts) chỉ tạo mới sau khi kiểm tra trùng, không tự cập nhật hồ sơ cũ. [Kho nhập lịch sử](../../src/backend/infrastructure/repositories/clinical/history-import.ts) tìm bệnh nhân theo mã nội bộ. Khi điều chỉnh nhập tệp, đề xuất đối chiếu mã ngoài với mã nội bộ trước khi chuyển lịch sử. Không tự ghép theo tên hoặc mặc định hai loại mã giống nhau.

| Ca kiểm chứng đề nghị | Kết quả mong đợi |
|---|---|
| Người đã có mã ngoài và hồ sơ ClinicFlow đang điều trị 6/15 | Sau khi đối chiếu, giữ một hồ sơ và đúng tiến độ. Nhập lại cùng lịch sử không cộng thêm buổi. |
| Người mới đến khi chưa có mã ngoài, không mang căn cước | Sau khi kiểm tra trùng, có thể tạo hồ sơ bằng tay và tiếp nhận theo điều kiện hiện hành. Không cần mã giả hoặc tệp rỗng. |
| Tạo hồ sơ ở ClinicFlow trước, đã thực hiện hai buổi rồi mới nhận mã ngoài | Sau khi xác minh đúng người, bổ sung tham chiếu trên hồ sơ đó. Giữ mã nội bộ, hai buổi thực tế, người thực hiện và thời gian cũ. |
| Mã ngoài đã thuộc hồ sơ khác hoặc hai người trùng tên | Dừng ghép ca có mâu thuẫn để đối chiếu, không tự ghi đè, gộp lịch sử hoặc tạo thêm hồ sơ chỉ vì mã khác nhau. |
| Hai trạm cùng tiếp nhận một người đã được đối chiếu, một bên dùng tệp, bên kia nhập tay | Chỉ một lượt hoạt động theo [BR-001–003](../requirements/business-rules.md). Lấy lại đúng lượt theo quyền, không phát sinh lần khám hoặc lần điều trị trùng. |

- **Truy vết**. [INT-01, INT-10-S1/S2/S5/S6/S8/S13](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md), [POS-01-S2 và POS-02-S1/S3](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [LAN-04-S1](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md), [mục 1.3–1.5, 1.8 và 4.4](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Xem [nội dung khảo sát của câu 72](#oc07-q72-20261221). Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Chưa nhập dữ liệu thật. Kiểm thử ứng dụng và tương thích tệp **Not Run**.

## OC07-Q74-20261221

**OC-07 · nhóm 1, mục 1.3 và 1.5 · G2 · câu 74 đã xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là trả lời trực tiếp của chủ dự án về phân quyền nhập dữ liệu hàng loạt từ Excel. Chủ dự án đồng ý cấp quyền linh hoạt theo từng tài khoản như đề xuất. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [55A–59A](#arch-review-q55-q59-20261216), [INT-10](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md) và [SEC-02-S4](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md) quy định nhập lịch sử theo nhóm bệnh nhân trong mô hình ba vai trò cũ. [Câu 72](#oc07-q72-20261221) và [câu 73](#oc07-q73-20261221) chốt hai luồng tiếp nhận và việc khảo sát tệp từ phần mềm bệnh án. Chưa chốt cách giao việc nhập Excel sau khi tách vị trí.
- **Sau**. Trong OC-07, Chủ phòng khám hoặc Quản trị viên cấp quyền theo từng tài khoản cá nhân và phạm vi công việc. Một người có đủ quyền có thể thực hiện nhiều bước trong cùng phiên hợp lệ. Không bắt buộc hai người cùng duyệt mỗi lần nhập. Quyền xác nhận ghi dữ liệu không trao quyền xác minh chuyên môn. Không tự cấp thêm quyền cho tài khoản cũ.

| Công việc | Phân quyền đã chốt |
|---|---|
| Tải tệp Excel mẫu | Đề xuất cấp cho Tiếp nhận và Phòng hồ sơ. |
| Tải tệp lên và xem trước | Đề xuất cấp cho Tiếp nhận và Phòng hồ sơ. Xem trước không ghi hồ sơ, lịch sử hoặc bộ đếm. |
| Kiểm tra và xử lý lỗi | Người có quyền tương ứng xử lý đúng phần được giao. Quyền nhập không thay thế quyền sửa dữ liệu gốc. |
| Xác nhận ghi các nhóm đã đối chiếu | Chỉ tài khoản có quyền xác nhận nhập hàng loạt riêng. |
| Xác minh phần chuyên môn còn thiếu | Bác sĩ đủ thẩm quyền kiểm tra căn cứ. Khi chưa đủ căn cứ, giữ nhóm đó chờ đối chiếu. |
| Xem lịch sử nhập | Tài khoản được cấp quyền kiểm tra lịch sử nhập theo phạm vi. Không mặc nhiên mở nhật ký quản trị toàn hệ thống. |

- **Đơn vị ghi**. Chỉ ghi trọn nhóm bệnh nhân hợp lệ đã được chọn. Một dòng lỗi chưa giải quyết thì giữ lại cả nhóm liên quan, chỉ rõ dòng, trường và nguyên nhân để sửa rồi nhập lại. Giữ lịch sử đã có, không ghi đè dữ liệu tại quầy hoặc cộng trùng. Phân biệt người xác nhận gốc, người xác minh hiện tại và tài khoản xác nhận nhập theo INT-10-S12, kể cả khi một người đủ quyền thực hiện nhiều bước. Giữ [22A](#oc07-q22-20261220) đối với liệu trình cũ.
- **Căn cứ**. Ghi âm 1 khoảng 03:07–03:35 đề cập lấy thông tin và lưu dữ liệu bệnh án. Ghi âm 2 khoảng 00:30–00:59 đề cập người phụ trách hoàn thiện hồ sơ. Các đoạn này chưa quy định ai được xác nhận nhập hàng loạt. Phân quyền và việc không bắt buộc hai người duyệt là quyết định của chủ dự án.
- **Đối chiếu hiện trạng**. [Ma trận quyền](../../src/backend/domain/identity/permissions.ts) cấp các quyền xem trước, xác minh và xác nhận lịch sử cho ba vai trò cũ. [Tải mẫu](../../src/backend/bootstrap/clinical.ts) dùng quyền xem trước. [Luồng nhập lịch sử](../../src/backend/application/use-cases/patients/history-import.ts) kiểm lại quyền, căn cứ, phiên bản và ghi theo nhóm. [Nhập CSV hồ sơ cơ bản](../../src/backend/application/use-cases/patients/import-patients.ts) dùng quyền tiếp nhận và chỉ cho xác nhận khi hết lỗi toàn tệp. Câu 74 chốt luồng Excel, chưa thay đổi quy tắc CSV hoặc xác nhận tương thích với tệp ngoài.

| Ca kiểm chứng đề nghị | Kết quả mong đợi |
|---|---|
| Tiếp nhận được xem trước nhưng chưa được cấp quyền xác nhận nhập | Xem được kết quả trong phạm vi. Lệnh ghi bị từ chối kể cả khi gọi trực tiếp. |
| Một tài khoản có đủ quyền và các căn cứ đã được xác minh hợp lệ | Có thể hoàn tất nhập trong cùng phiên, không đòi tài khoản thứ hai. Truy được người thao tác từng bước. |
| Tệp đọc được gồm 1.000 bệnh nhân, 980 nhóm hợp lệ và 20 nhóm còn lỗi | Cho phép xác nhận 980 nhóm hợp lệ. Giữ danh sách 20 nhóm lỗi, không ghi dở các nhóm này. Số lượng chỉ là ví dụ. |
| Một nhóm thiếu xác nhận chuyên môn, người nhập chỉ có quyền xác nhận ghi | Giữ nhóm này chờ bác sĩ đủ quyền xác minh. Các nhóm khác đủ căn cứ vẫn được ghi độc lập. |
| Sửa 20 nhóm rồi gửi lại cùng các nhóm đã nhập trước đó | Đối chiếu lại, chỉ ghi phần hợp lệ chưa có. Không nhân đôi bệnh nhân, liệu trình, buổi hoặc lần thực hiện thủ thuật. |
| Tệp, lịch sử đích hoặc quyền thay đổi sau khi xem trước | Không ghi bằng kết quả hoặc quyền đã hết hiệu lực. Giữ nguyên những nhóm đã ghi thành công. |

- **Truy vết**. [INT-10-S1/S2/S4/S7/S8/S12/S13 và INT-13](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md), [SEC-02-S4 và SEC-03](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md), [POS-01-S1/S2](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [LAN-03-S2 và LAN-04-S2](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md), [mục 1.3, 1.5, 1.8, 1.10 và 6.8](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Khi trình sửa OC-03 và OC-06, đối chiếu quyền từng bước và giữ điều kiện xác minh chuyên môn. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Không nhập dữ liệu thật. Kiểm thử ứng dụng và tệp của phòng khám **Not Run**.

## OC07-Q75-20261221

**OC-07 · nhóm 1, phạm vi báo cáo tại G2 · câu 75, mức 2 đã được chủ dự án chọn ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là trả lời trực tiếp cho câu hỏi “ClinicFlow cần quản lý doanh thu ở mức độ nào?”. Chủ dự án yêu cầu theo dõi giá trị các thủ thuật thực tế đã thực hiện, chưa quản lý thu tiền của bệnh nhân. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [Đề xuất OC-07](../../openspec/changes/enable-multi-workstation-clinic-workflow/proposal.md) tách đơn giá và doanh thu thành nội dung cần xác minh. [RPT-01 và RPT-02](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md) thống kê hoạt động và xuất dữ liệu theo người thực hiện. Chưa chốt nhu cầu tính giá trị dịch vụ trong đợt này.
- **Sau**. Giữ thống kê bệnh nhân, buổi, thủ thuật và khối lượng công việc. Bổ sung yêu cầu cấu hình đơn giá theo thủ thuật, tổng hợp **giá trị dịch vụ đã thực hiện** và báo cáo theo nhân viên. Căn cứ vào lần thực hiện thực tế, không cộng từ chỉ định, kế hoạch hay phần chưa làm. Mỗi lần thực hiện đủ điều kiện chỉ góp giá trị một lần vào tổng phòng khám, kể cả có nhiều người tham gia, bàn giao, chuyển giường hoặc ghi nhận thay theo [40A](#oc07-q40-20261221).
- **Giới hạn**. Số tiền này không chứng minh bệnh nhân đã thanh toán. Không ghi thành tiền đã thu, không tạo khoản phải thu, nghiệp vụ thu ngân, công nợ, hoàn tiền hoặc chốt quỹ. Không tự suy ra tiền lương, hoa hồng hay thay đổi các cột Excel thực hiện ngày đã chốt. Đơn giá trong ví dụ là dữ liệu giả, không phải bảng giá mặc định.
- **Còn mở**. Cần chốt cách tính khi một buổi có thủ thuật đã hoàn thành và thủ thuật dở dang, kể cả buổi được bảo lưu. [44A](#oc07-q44-20261221) và [45A](#oc07-q45-20261221) đã quy định tiến độ và giới hạn lượt, chưa quyết định giá trị dịch vụ. Còn cần làm rõ cách thể hiện giá trị theo nhân viên khi cùng làm, đơn giá áp dụng khi giá đổi hoặc thiếu giá, quyền cấu hình và xem báo cáo. Chưa mặc định chia đều hoặc ghi toàn bộ giá trị cho từng người.
- **Căn cứ**. Ghi âm 1 khoảng 02:41–02:49 và 03:07–03:35 đề cập thông tin bệnh án. Ghi âm 2 khoảng 01:53–02:10 trao đổi về nhân viên xác nhận phần việc và 04:08–04:34 đề cập phí. Các đoạn này chưa xác định bảng giá, cách tính buổi gián đoạn hay quy tắc phân bổ. Mức 2 là lựa chọn của chủ dự án. Việc xác nhận nghiệp vụ và đơn giá với Chủ phòng khám còn mở theo kế hoạch G2.
- **Đối chiếu hiện trạng**. [Dữ liệu báo cáo ngày](../../src/backend/domain/reporting/daily.ts) và [truy vấn báo cáo](../../src/backend/infrastructure/repositories/clinical/reporting.ts) phân biệt lần thực hiện, nhân viên và kết quả hoàn thành hoặc gián đoạn. [Luồng kết thúc buổi](../../src/backend/domain/clinical/execution.ts) giữ các bước đã xong, đánh dấu bước dở và bước chưa làm riêng. Nhân đơn giá với số dòng nhân viên có thể đếm trùng. Chưa thấy dữ liệu đơn giá trong luồng báo cáo đã rà.

| Ca kiểm chứng đề nghị | Kết quả mong đợi |
|---|---|
| Một buổi hoàn thành điện châm 50.000 đồng và xoa bóp 80.000 đồng | Hai lần thực hiện, tổng giá trị 130.000 đồng. Không sinh giao dịch hoặc trạng thái đã thu. |
| Hai nhân viên cùng thực hiện một lần điện châm 50.000 đồng, Điều phối viên ghi nhận thay | Ghi nhận đúng hai người tham gia, một lần thực hiện và 50.000 đồng trong tổng phòng khám. Người ghi thay không được tính là người thực hiện. |
| Một lần thực hiện có nhiều giai đoạn, bàn giao hoặc đổi giường, lệnh xác nhận được gửi lại | Không nhân giá trị theo số giai đoạn, giường, người hoặc số lần gửi. |
| Chỉ định thêm một thủ thuật nhưng chưa bắt đầu thì bệnh nhân về | Không cộng đơn giá của phần chưa làm. Giữ kết quả thực tế của từng thủ thuật đã bắt đầu để áp dụng quy tắc gián đoạn sau khi chốt. |

- **Truy vết**. [EXE-03, EXE-04 và EXE-05](../../openspec/changes/build-station-dashboard-and-execution-workflow/specs/station-dashboard-and-execution/spec.md), [RPT-02-S1/S3/S4 và RPT-04](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md), [POS-04 và POS-06](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [hàng chờ G2 và các mục 1.8–1.10, 6.8](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Khi trình sửa kế hoạch cần bổ sung phạm vi, kịch bản và ước lượng phần đơn giá và báo cáo. Chưa duyệt G2 hoặc cam kết bàn giao trong 15 ngày. Chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q76-20261221

**OC-07 · nhóm 1, mục 1.5 và phạm vi báo cáo tại G2 · câu 76 đã được chủ dự án xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là trả lời trực tiếp về giá trị dịch vụ khi bệnh nhân dừng điều trị giữa chừng. Chủ dự án đồng ý mặc định chỉ tính giá trị những thủ thuật đã hoàn thành, kể cả khi buổi điều trị được bảo lưu. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [Câu 75](#oc07-q75-20261221) chốt theo dõi giá trị dịch vụ thực tế, mỗi lần thực hiện đủ điều kiện chỉ góp giá trị một lần. Chưa chốt cách tính khi các thủ thuật trong cùng buổi có kết quả khác nhau.
- **Sau**. Mặc định xét kết quả của từng lần thực hiện thủ thuật. Thủ thuật đã hoàn thành được tính một lần theo đơn giá áp dụng, kể cả trong buổi được bảo lưu. Thủ thuật đang làm dở, bị gián đoạn hoặc chưa thực hiện không đóng góp giá trị theo quy tắc này. Giữ nguyên lịch sử, thời gian và người thực hiện thực tế. Hoàn tất một bước hoặc một phần việc của nhân viên chưa đủ để tính giá trị cả thủ thuật.
- **Ba kết quả độc lập**. [44A](#oc07-q44-20261221) và [INT-02](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md) xác định buổi có được cộng vào liệu trình khi chốt vệ sinh hay không. [45A](#oc07-q45-20261221) xác định lượt đã sử dụng trong ngày từ khi bắt đầu điều trị. Câu 76 xác định giá trị theo thủ thuật hoàn thành. Chọn bảo lưu không xóa giá trị phần đã hoàn thành. Chọn tính buổi cũng không biến thủ thuật dở dang thành thủ thuật đã hoàn thành.
- **Giới hạn**. Không suy ra số tiền đã thu, tiền phải thu, lương hoặc hoa hồng. Chưa chốt ngoại lệ tính một phần giá trị, tỷ lệ phân bổ cho nhiều nhân viên hoặc quyền điều chỉnh giá trị bằng tay. Chưa bổ sung công tắc ngoại lệ. Đơn giá minh họa dưới đây là dữ liệu giả.
- **Căn cứ**. Ghi âm 1 khoảng 02:41–02:49 đề cập dữ liệu bệnh án. Ghi âm 2 khoảng 01:53–02:10 đề cập nhân viên xác nhận phần việc và 04:08–04:34 trao đổi về phí. Các đoạn này chưa xác định cách tính khi bảo lưu. Quy tắc mặc định do chủ dự án chọn.
- **Đối chiếu hiện trạng**. Đọc tĩnh [finish](../../src/backend/domain/clinical/execution.ts) thấy khi dừng hẳn, bước đang chạy chuyển sang gián đoạn, bước chưa làm chuyển sang bỏ qua, còn bước đã hoàn thành được giữ. [Truy vấn báo cáo ngày](../../src/backend/infrastructure/repositories/clinical/reporting.ts) xác định kết quả từng lần thực hiện trước khi tách dòng theo nhân viên. [Dữ liệu báo cáo](../../src/backend/domain/reporting/daily.ts) có mã lần thực hiện và trạng thái. Đây là căn cứ để đối chiếu quy tắc, chưa phải bằng chứng ứng dụng đã tính giá trị.

| Ca kiểm chứng đề nghị | Kết quả mong đợi |
|---|---|
| Đang 6/15, điện châm 50.000 đồng hoàn thành, xoa bóp 80.000 đồng dừng giữa chừng, hồng ngoại 30.000 đồng chưa làm. Điều phối viên có quyền chọn bảo lưu | Sau khi chốt vệ sinh cuối buổi, tiến độ vẫn 6/15, đã sử dụng một lượt trong ngày, một thủ thuật hoàn thành, tổng giá trị 50.000 đồng. |
| Cùng dữ kiện nhưng Điều phối viên có quyền chọn tính buổi | Sau khi chốt vệ sinh cuối buổi, tiến độ 7/15, vẫn một lượt trong ngày và 50.000 đồng giá trị dịch vụ. |
| Đã bắt đầu thủ thuật đầu tiên nhưng dừng hẳn trước khi hoàn thành, không có thủ thuật nào khác hoàn tất | Đã dùng một lượt trong ngày. Không cộng giá trị dù một số bước đã hoàn tất. Giữ dấu vết phần việc đã làm. |
| Một thủ thuật hoàn thành qua nhiều giai đoạn, hai nhân viên cùng tham gia và lệnh xác nhận được gửi lại | Giữ cả hai người thực tế tham gia. Tổng phòng khám chỉ tính một lần cho cùng mã lần thực hiện, không cộng theo số dòng nhân viên hoặc số lần gửi. |

- **Truy vết**. [EXE-03-S2/S3 và EXE-04-S4](../../openspec/changes/build-station-dashboard-and-execution-workflow/specs/station-dashboard-and-execution/spec.md), [RPT-02-S1/S3/S6](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md), [POS-04](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [hàng chờ G2 và mục 1.5, 1.9, 1.10](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Còn mở cách thể hiện giá trị theo từng nhân viên khi cùng thực hiện. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q77-20261221

**OC-07 · nhóm 1, phạm vi báo cáo tại G2 · câu 77, chủ dự án chọn A làm mặc định và nêu C để cân nhắc ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là trả lời trực tiếp về phân bổ giá trị khi nhiều nhân viên cùng thực hiện một thủ thuật. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [Câu 75](#oc07-q75-20261221) tính một lần cho mỗi lần thực hiện đủ điều kiện vào tổng phòng khám. [Câu 76](#oc07-q76-20261221) mặc định chỉ tính thủ thuật hoàn thành, kể cả trong buổi được bảo lưu. Chưa chốt phân bổ khi có nhiều nhân viên.
- **Mặc định đã chọn · 77A**. Với từng lần thực hiện thủ thuật đã hoàn thành, chia đều giá trị cho các nhân viên thực tế tham gia lần đó. Đếm mỗi người một lần dù tham gia nhiều giai đoạn, trực tiếp thực hiện hoặc giám sát thực tế. Một người làm toàn bộ thì ghi nhận 100% cho người đó. Người chỉ ghi nhận thay theo [40A](#oc07-q40-20261221), chỉ chuyển máy, chỉ vệ sinh giường hoặc chỉ được phân công mà không tham gia thực tế không được phân bổ.
- **Đối chiếu tổng**. Tổng giá trị phân bổ của từng lần thực hiện phải bằng giá trị của lần đó. Xác định đầy đủ người tham gia trước khi lọc báo cáo theo nhân viên. Không chia lại theo số người đang hiển thị. Giữ nguyên người thực hiện, thời gian và vai trò. Con số phân bổ dùng cho báo cáo giá trị dịch vụ, không quyết định lương, hoa hồng hay tiền đã thu. Chưa chốt cách xử lý phần lẻ khi không chia hết.
- **Phương án C còn mở**. Chủ dự án nêu khả năng ghi nhận 100% cho người phụ trách chính. Chưa chốt đưa C vào đợt này, thay A hoặc bổ sung cấu hình. [INT-13](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md) xác định người chính của buổi lịch sử. Không thể suy ra người đó là người chính của từng thủ thuật. Nếu xét C, đề xuất chỉ phân bổ cho người được xác định là người chính của chính lần thực hiện đó và thuộc nhóm thực tế tham gia. Không tự chọn theo thứ tự dòng, người nhập hoặc người phụ trách chung của buổi.
- **Căn cứ**. Ghi âm 1 khoảng 02:41–02:49 đề cập thông tin bệnh án. Ghi âm 2 khoảng 01:53–02:10 đề cập nhân viên xác nhận phần việc và 04:08–04:34 trao đổi về phí. Các đoạn này chưa xác định cách chia giá trị giữa nhân viên. 77A là lựa chọn mặc định của chủ dự án.
- **Đối chiếu hiện trạng**. [Migration 040](../../src/backend/infrastructure/database/migrations/040_treatment_execution.sql) đặt `primary_employee_id` ở buổi điều trị. Các bước có mã lần thực hiện, người làm, người giám sát và lịch sử tham gia. [Truy vấn báo cáo ngày](../../src/backend/infrastructure/repositories/clinical/reporting.ts) nhóm theo lần thực hiện và nhân viên, có lọc nhân viên trước khi trả dòng. Nếu chỉ dùng những dòng sau lọc để chia giá trị, báo cáo một người có thể nhận sai 100%. Chưa thấy quy tắc phân bổ tiền được triển khai trong luồng này.

| Ca kiểm chứng đề nghị | Kết quả mong đợi theo 77A |
|---|---|
| Một lần điện châm 60.000 đồng đã hoàn thành. An bắt đầu và giám sát, Bình kết thúc, Điều phối viên bấm hộ | An 30.000 đồng, Bình 30.000 đồng. Không tính thêm phần cho An hoặc Điều phối viên. Tổng phòng khám 60.000 đồng. |
| Chỉ lọc báo cáo của An trong ví dụ trên | An vẫn được ghi nhận 30.000 đồng. Không tính lại thành 60.000 đồng. |
| Cùng buổi, An là người chính của buổi nhưng chỉ Bình thực hiện xoa bóp 80.000 đồng | Riêng lần xoa bóp, Bình được ghi nhận 80.000 đồng. Tổng hai thủ thuật 140.000 đồng, An 30.000 đồng, Bình 110.000 đồng. |
| Buổi bảo lưu có một thủ thuật hoàn thành và một thủ thuật bị dừng hẳn giữa chừng | Phân bổ phần đã hoàn thành cho đúng nhóm người tham gia thủ thuật đó. Giữ lịch sử phần gián đoạn, không cộng giá trị của phần dở. |

- **Truy vết**. [RPT-02-S1/S3/S4/S6](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md), [POS-04-S1/S4 và POS-06](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [hàng chờ G2 và mục 1.9, 1.10, 6.8](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Cần làm rõ phạm vi phương án C. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q78-20261221

**OC-07 · nhóm 1, mục 1.3 và phạm vi báo cáo tại G2 · câu 78 đã được chủ dự án xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là trả lời trực tiếp về việc hỗ trợ cả hai chế độ phân bổ giá trị thủ thuật ngay trong đợt triển khai này. Codex ghi nhận trên main `834a93d` cùng các thay đổi chưa commit.

- **Trước**. [Câu 77](#oc07-q77-20261221) chọn chia đều làm mặc định, còn mở việc đưa phương án C vào đợt này. Đề xuất chỉ triển khai A trước được thay thế bằng quyết định dưới đây.
- **Sau**. Đưa **cả A và C** vào phạm vi đợt này. Cấu hình chung của phòng khám mặc định là **A**. Chỉ Chủ phòng khám (OWNER) hoặc Quản trị viên (ADMIN) được chuyển giữa hai chế độ. Nhân viên thực hiện không phải chọn lại chế độ theo từng lượt. Quyền xem báo cáo, điều phối hoặc ghi nhận thay không tự cấp quyền thay đổi cấu hình.
- **A · Chia đều**. Với từng lần thực hiện đủ điều kiện theo [câu 76](#oc07-q76-20261221), chia đều giá trị cho những nhân viên thực tế tham gia lần đó. Một người làm nhiều giai đoạn chỉ tính một lần.
- **C · Người phụ trách chính**. Ghi 100% giá trị của từng lần thực hiện đủ điều kiện cho một người phụ trách chính đã được xác định trong số người thực tế tham gia lần đó. Giữ nguyên tất cả người tham gia, vai trò, thời gian và phần việc. Không tự lấy người chính của buổi, người nhập thay hoặc người chỉ được phân công làm người chính của thủ thuật.
- **Bất biến**. Cùng một tập thủ thuật và đơn giá, đổi cách phân bổ không làm thay đổi tổng giá trị phòng khám theo [câu 75](#oc07-q75-20261221), số buổi, số lần thực hiện hoặc dữ liệu chuyên môn. Không tính thủ thuật dở dang. Không coi số phân bổ là tiền thu, lương hay hoa hồng. Không đổi quy tắc ưu tiên nhân viên cũ khi điều phối.
- **Căn cứ**. Ghi âm 1 khoảng 02:41–02:49 đề cập dữ liệu bệnh án. Ghi âm 2 khoảng 01:53–02:10 trao đổi về nhân viên xác nhận công việc và 04:08–04:34 đề cập phí. Hai đoạn chưa nêu chế độ phân bổ hoặc cách xác định người chính. Phạm vi hai chế độ và quyền cấu hình là lựa chọn của chủ dự án.
- **Đối chiếu hiện trạng**. [Migration 040](../../src/backend/infrastructure/database/migrations/040_treatment_execution.sql) đặt người chính ở buổi, còn từng lần thực hiện có các bước, người được giao và đoạn thực tế. [INT-13](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md) xác định người chính của buổi lịch sử. [Báo cáo ngày](../../src/backend/infrastructure/repositories/clinical/reporting.ts) phân biệt người tham gia từng lần thực hiện. [Ma trận quyền](../../src/backend/domain/identity/permissions.ts) đã phân biệt nhóm quản trị với người đọc báo cáo. Chưa thấy cấu hình A/C hoặc trường xác nhận người chính riêng từng thủ thuật trong các phần đã rà.

| Ca kiểm chứng đề nghị | Kết quả mong đợi |
|---|---|
| Phòng khám chưa đổi cấu hình. An và Bình cùng thực hiện một lần điện châm hoàn thành trị giá 60.000 đồng | Mặc định A, mỗi người 30.000 đồng. Tổng phòng khám 60.000 đồng. |
| OWNER hoặc ADMIN đặt C. Với lần điện châm tương tự áp dụng C, Bình đã được xác định là người chính | Bình được phân bổ 60.000 đồng, An 0 đồng. Vẫn ghi đúng cả hai người cùng thực hiện, tổng 60.000 đồng. |
| An là người chính của buổi, chỉ Bình thực hiện một thủ thuật khác trong buổi đó | Dù A hay C, toàn bộ giá trị của thủ thuật riêng này thuộc Bình. |
| Tài khoản chỉ có quyền điều phối hoặc xem báo cáo thử đổi chế độ trực tiếp | Máy chủ từ chối. Cấu hình đang áp dụng giữ nguyên. |
| ADMIN chuyển lại A, thủ thuật thuộc chế độ A có hai người thực hiện và một người chỉ ghi nhận thay | Chia đều cho hai người thực hiện. Người chỉ ghi thay không được phân bổ. Không phát sinh thêm thủ thuật. |

- **Còn mở**. Cách xác định người chính khi nhiều nhân viên cùng thực hiện hoặc bàn giao, trường hợp thiếu căn cứ lịch sử, thời điểm có hiệu lực khi đổi chế độ và xử lý phần lẻ ở A. Chưa chốt tự động đổi người chính khi bàn giao hoặc tính lại báo cáo cũ.
- **Truy vết**. [EXE-09](../../openspec/changes/build-station-dashboard-and-execution-workflow/specs/station-dashboard-and-execution/spec.md), [SEC-02-S5 và RPT-02-S1/S6](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md), [POS-04-S1/S2/S4](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [hàng chờ G2 và mục 1.3, 1.8–1.10, 6.8](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Khi trình sửa kế hoạch, tính đủ cả hai chế độ, quyền cấu hình và ca kiểm. Phạm vi yêu cầu đã chốt không đồng nghĩa với cam kết bàn giao trong 15 ngày. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử ứng dụng **Not Run**.

## OC07-Q79-20261221

**OC-07 · nhóm 1, mục 1.3, báo cáo tại G2 · 79A đã được chủ dự án chọn ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là trả lời trực tiếp “79A” và yêu cầu xét riêng bàn giao giữa chừng ở câu 80. Ghi nhận trên main `834a93d` cùng thay đổi cục bộ.

- **Trước**. [Câu 78](#oc07-q78-20261221) cho phép chế độ C phân bổ 100% giá trị cho một người thực tế tham gia từng lần thực hiện. Chưa xác định cách chọn khi các công đoạn do những người khác nhau đảm nhiệm.
- **Sau**. Cấu hình công đoạn chính theo từng thủ thuật. Trong chế độ C, khi chỉ một người thực tế thực hiện công đoạn chính, hệ thống tự xác định người đó là người phụ trách chính của lần thực hiện này. Nếu thủ thuật đủ điều kiện theo [câu 76](#oc07-q76-20261221), phân bổ 100% giá trị cho người đó. Giữ các phần việc, người và thời gian thực tế khác. Không lấy tổng thời gian của mọi công đoạn, người nhập thay, người chỉ được phân công hoặc người chính của cả buổi làm căn cứ. Không ấn định công đoạn chính theo tên thủ thuật trong mã. [Chế độ A mặc định](#oc07-q77-20261221) vẫn chia đều theo người thực tế tham gia.
- **Đối chiếu hai bản ghi**. Bản 1 khoảng 02:41–02:54 nói về dữ liệu bệnh án và khả năng cấu hình giới hạn thủ thuật. Bản 2 khoảng 01:53–02:10 đề cập nhân viên xác nhận hoàn thành phần việc, khoảng 04:08–04:22 đề cập đơn giá và tổng hợp theo ngày. Các đoạn này chưa chỉ định công đoạn chính hoặc quy tắc phân bổ khi bàn giao. 79A là lựa chọn của chủ dự án, chưa phải xác nhận của phòng khám.
- **Đối chiếu mã**. [Migration 040](../../src/backend/infrastructure/database/migrations/040_treatment_execution.sql) lưu người chính ở cấp buổi. [Xử lý bàn giao](../../src/backend/application/use-cases/treatments/execution.ts) kết thúc đoạn cũ, mở đoạn mới và cập nhật người đang phụ trách bước. [Báo cáo ngày](../../src/backend/infrastructure/repositories/clinical/reporting.ts) đọc các đoạn thực tế theo người và mã lần thực hiện. Người cuối cùng trên bước chưa đủ căn cứ để xác định người chính khi đã bàn giao.

| Ca kiểm chứng đề nghị | Kết quả theo 79A |
|---|---|
| Ở chế độ C, một thủ thuật hoàn thành trị giá 60.000 đồng. An là người duy nhất làm công đoạn chính. Bình giám sát lâu hơn ở công đoạn khác, Chi kết thúc, quầy ghi thay | An được phân bổ 60.000 đồng. Tổng phòng khám là 60.000 đồng. Giữ đúng tất cả người thực hiện, tách người ghi thay. |
| Cùng dữ kiện ở chế độ A | An, Bình và Chi mỗi người 20.000 đồng. Không phân bổ cho người chỉ ghi thay. |
| An được phân công nhưng chưa thực hiện. Bình thay trước khi bắt đầu và là người duy nhất thực hiện công đoạn chính | Ở chế độ C, khi thủ thuật hoàn thành, Bình được phân bổ 100%. An không được tính theo kế hoạch cũ. |

- **Còn mở**. Câu 80 xét nhiều người thực tế làm cùng công đoạn chính do bàn giao giữa chừng. Chưa chốt cách phân xử, dữ liệu lịch sử thiếu căn cứ hoặc hiệu lực khi đổi cấu hình.
- **Truy vết**. [EXE-09-S5/S6](../../openspec/changes/build-station-dashboard-and-execution-workflow/specs/station-dashboard-and-execution/spec.md), [POS-04-S1/S2/S4](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [RPT-02](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md), [OC-07 mục 1.3 và 1.8–1.10](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử chức năng 79A **Not Run**.

## OC07-Q80-20261221

**OC-07 · nhóm 1, mục 1.3, báo cáo tại G2 · 80A đã được chủ dự án chọn ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là trả lời trực tiếp “80A”. Ghi nhận trên main `834a93d` cùng thay đổi cục bộ. Câu hỏi kèm theo về mức độ chi tiết là yêu cầu đánh giá, chưa thay đổi phạm vi báo cáo.

- **Trước**. [79A](#oc07-q79-20261221) chọn công đoạn chính theo từng thủ thuật. Còn thiếu quy tắc xác định người chính khi nhiều người lần lượt thực hiện chính công đoạn đó.
- **Sau**. Trong [chế độ C](#oc07-q78-20261221), với một lần thực hiện đủ điều kiện theo [câu 76](#oc07-q76-20261221), cộng thời gian thực tế của từng người trong công đoạn chính, kể cả khi một người nhận lại việc. Loại các khoảng tạm dừng, thiếu người và thời gian ở công đoạn khác. Phân bổ 100% giá trị cho người có tổng thời gian lớn nhất. Nếu bằng nhau ở vị trí cao nhất, ưu tiên người thực tế hoàn thành công đoạn chính trong nhóm đồng hạng. Việc bấm thay không tạo thời gian tham gia. Giữ lịch sử của mọi người thực hiện và chỉ tính một lần vào tổng phòng khám. Chế độ A vẫn chia đều theo [câu 77](#oc07-q77-20261221).
- **Đối chiếu ghi âm**. Bản 1 khoảng 02:41–02:54 trao đổi về bệnh án và cấu hình giới hạn thủ thuật. Bản 2 khoảng 01:53–02:10 nhắc nhân viên xác nhận hoàn thành phần việc, khoảng 04:08–04:22 nhắc đơn giá và tổng hợp theo ngày. Các đoạn này chưa quy định cách phân bổ khi bàn giao hay yêu cầu nhân viên kê khai riêng từng phút. Quy tắc 80A là lựa chọn của chủ dự án.
- **Đối chiếu mã**. [Đoạn thực hiện](../../src/backend/domain/clinical/execution.ts) tách giờ thực tế, giờ ghi, người thao tác và người làm. [Lệnh bàn giao](../../src/backend/application/use-cases/treatments/execution.ts) kết thúc đoạn cũ, mở đoạn mới và đổi người phụ trách bước. [Báo cáo ngày](../../src/backend/infrastructure/repositories/clinical/reporting.ts) nhóm theo mã lần thực hiện và người thực hiện, có xét đính chính. Cần xét đủ người trước khi lọc báo cáo từng nhân viên. Người được giao sau cùng không mặc nhiên có thời gian làm dài nhất.

| Ca kiểm chứng đề nghị cho chế độ C | Kết quả theo 80A |
|---|---|
| Thủ thuật hoàn thành trị giá 100.000 đồng. An thực hiện công đoạn chính 20 phút rồi bàn giao Bình làm 10 phút cuối | An được phân bổ 100.000 đồng. Vẫn ghi nhận cả hai người. Lọc riêng Bình không làm thay đổi kết quả. |
| An làm 8 phút, Bình làm 12 phút, An nhận lại làm 6 phút. Chi làm 20 phút ở công đoạn khác | An có 14 phút trong công đoạn chính và được phân bổ 100%. Thời gian của Chi vẫn có trong lịch sử. |
| An và Bình mỗi người làm 15 phút ở công đoạn chính. Bình hoàn thành công đoạn đó, Chi làm bước sau và quầy bấm hộ | Bình được phân bổ 100%. Không chuyển phần này cho Chi hoặc người ghi hộ. |

- **Còn mở**. Khi nguồn lịch sử không cho biết thời gian riêng từng người, không suy ra từ thời lượng chung hoặc người chính của buổi. Câu 81 xem xét cách thể hiện phần chưa đủ căn cứ phân bổ. Trường hợp nhiều người cùng có thời gian cao nhất nhưng người hoàn thành không thuộc nhóm đó cũng chưa có quy tắc phân xử.
- **Truy vết**. [EXE-09-S5/S6](../../openspec/changes/build-station-dashboard-and-execution-workflow/specs/station-dashboard-and-execution/spec.md), [POS-04-S1/S2/S4](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [RPT-02-S1/S4/S6](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md), [INT-13](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md), [OC-07 mục 1.3 và 1.8–1.10](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa duyệt G2, chưa thay đổi đặc tả hoặc mã ứng dụng. Kiểm thử chức năng 80A **Not Run**.

## OC07-Q81-20261221

**OC-07 · báo cáo tại G2 · 81A đã được chủ dự án chọn ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là trả lời trực tiếp “81A” cho tình huống hồ sơ lịch sử thiếu căn cứ xác định người chính của từng lần thực hiện. Ghi nhận trên main `834a93d` cùng thay đổi cục bộ.

- **Trước**. [79A](#oc07-q79-20261221) và [80A](#oc07-q80-20261221) dựa vào công đoạn chính và thời gian thực tế khi bàn giao. Hồ sơ cũ có thể biết những người tham gia nhưng chỉ có thời lượng chung của thủ thuật.
- **Sau**. Trong [chế độ C](#oc07-q78-20261221), nếu thủ thuật lịch sử đã hoàn thành, đủ căn cứ tính giá trị theo [câu 75](#oc07-q75-20261221) và [câu 76](#oc07-q76-20261221) nhưng chưa xác định được người chính, tính một lần vào tổng phòng khám và ghi toàn bộ giá trị đó ở phần **Chưa phân bổ**. Giữ người thực tế tham gia và số lần thực hiện. Không tự chuyển sang chia đều, gán cho người chính của buổi, suy ra số phút từng người hoặc buộc quầy dựng lại lịch sử để tiếp nhận và điều trị. Chế độ A vẫn chia đều khi xác định đủ người tham gia theo [77A](#oc07-q77-20261221).
- **Đối chiếu**. Với cùng tập thủ thuật có giá trị xác định, tổng phòng khám bằng phần đã phân bổ cho nhân viên cộng phần chưa phân bổ. Phần chưa phân bổ nằm trong tổng đó. Việc thiếu đơn giá là vấn đề riêng. Giữ nguyên yêu cầu kiểm người chính của **buổi** khi nhập theo [INT-13](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md). Quyết định này chỉ xử lý thiếu căn cứ phân bổ của **thủ thuật** trong hồ sơ đã nhập hợp lệ.
- **Nguồn và giới hạn**. Bản ghi 1 khoảng 02:41–02:54 nói về bệnh án và giới hạn thủ thuật. Bản ghi 2 khoảng 04:08–04:22 nói về đơn giá và tổng hợp theo ngày. Các đoạn này không nêu cách phân bổ lịch sử thiếu căn cứ. 81A là quyết định của chủ dự án. [Truy vấn báo cáo ngày](../../src/backend/infrastructure/repositories/clinical/reporting.ts) đọc người tham gia lịch sử với mốc chung của bước. [RPT-02-S4/S6](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md) giữ người thực tế và không suy thời gian riêng từ thời lượng chung.

| Ca kiểm chứng đề nghị | Kết quả theo 81A |
|---|---|
| Ở chế độ C, hồ sơ nhập hợp lệ ghi An và Bình cùng thực hiện thủ thuật đã hoàn thành trị giá 100.000 đồng, chỉ biết tổng thời lượng 30 phút và chưa xác định được người chính của thủ thuật | Tổng phòng khám 100.000 đồng, chưa phân bổ 100.000 đồng. Vẫn ghi cả hai người và một lần thực hiện. Không gán tiền riêng cho An hay Bình. |
| Cùng tập báo cáo có thêm một lần đủ căn cứ phân bổ 60.000 đồng cho Chi | Tổng phòng khám 160.000 đồng, đã phân bổ 60.000 đồng và chưa phân bổ 100.000 đồng. Xuất lại hoặc nhập lại cùng dữ liệu không nhân đôi. |
| Một lần thực hiện khác thuộc chế độ A có cùng giá trị 100.000 đồng và xác định đủ hai người tham gia | Mỗi người được phân bổ 50.000 đồng. Không cần số phút riêng để chia đều. |

- **Còn mở**. Câu 82 xét thời điểm áp dụng khi đổi chế độ A/C. [Kế hoạch OC-07 mục 1.8–1.10 và 6.8](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) cần đối chiếu lịch sử và báo cáo khi trình sửa. Chưa duyệt G2, chưa thay đổi đặc tả hoặc mã ứng dụng. Kiểm thử chức năng 81A **Not Run**.

## OC07-Q82-20261221

**OC-07 · báo cáo tại G2 · 82A đã được chủ dự án chọn ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là trả lời trực tiếp “82A” về thời điểm áp dụng khi đổi chế độ phân bổ. Ghi nhận trên main `834a93d` cùng thay đổi cục bộ.

- **Trước**. [Câu 78](#oc07-q78-20261221) cho phép Chủ phòng khám hoặc Quản trị viên đổi giữa chia đều (A) và phân bổ cho người chính (C) nhưng chưa xác định mốc áp dụng.
- **Sau**. Thay đổi có hiệu lực từ **00:00 ngày lịch kế tiếp theo giờ Việt Nam**. Chọn phiên bản theo thời điểm bắt đầu thực tế của từng lần thực hiện thủ thuật. Thủ thuật bắt đầu trước mốc giữ chế độ cũ đến khi kết thúc, kể cả khi bàn giao hoặc tạm dừng rồi tiếp tục. Thủ thuật bắt đầu đúng mốc hoặc sau mốc dùng chế độ mới dù đã được lên lịch từ trước. Lưu phiên bản, người thay đổi và thời điểm hiệu lực. Không tính lại lịch sử chỉ vì đổi chế độ hoặc xuất lại báo cáo. Mốc này chỉ áp dụng cho chế độ phân bổ A/C, chưa quyết định thời điểm áp dụng đơn giá.
- **Đối chiếu hai bản ghi**. Bản 1 khoảng 02:41–02:54 đề cập bệnh án và khả năng cấu hình giới hạn thủ thuật. Bản 2 khoảng 04:08–04:22 đề cập đơn giá và tổng hợp theo ngày. Hai đoạn chưa xác định thời điểm đổi chế độ phân bổ. 82A là lựa chọn của chủ dự án.
- **Đối chiếu mã**. [Truy vấn báo cáo thực hiện ngày](../../src/backend/infrastructure/repositories/clinical/reporting.ts) nhóm theo lần thực hiện và xác định ngày báo cáo theo mốc kết thúc hiệu lực tại Việt Nam. Giữ riêng ngày báo cáo và mốc chọn chế độ theo 82A. Việc áp dụng chế độ mới không thay đổi quy tắc xử lý đính chính có căn cứ tại [SEC-07 và RPT-04](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md).

| Ca kiểm chứng đề nghị khi Admin đổi A sang C lúc 10:00 ngày 21/12 | Kết quả theo 82A |
|---|---|
| Một thủ thuật đã bắt đầu lúc 09:50 và một thủ thuật khác bắt đầu lúc 10:30 cùng ngày | Cả hai giữ A. |
| Một lần thực hiện bắt đầu trước 00:00 ngày 22/12, kết thúc sau mốc đó | Giữ A, ngày báo cáo vẫn theo mốc kết thúc. |
| Một lần thực hiện đã được lên lịch trước mốc nhưng thực tế bắt đầu đúng 00:00 ngày 22/12 hoặc muộn hơn | Dùng C. Các ca sát nửa đêm chỉ kiểm ranh giới thời gian, không mở ca hoặc bỏ kiểm tra lịch. |
| Xuất lại ngày 21/12 sau khi C có hiệu lực, dữ liệu thực hiện không thay đổi | Giữ nguyên giá trị phân bổ của từng người và tổng phòng khám. |

- **Còn mở**. Câu 83 xét phần lẻ khi chia đều theo [77A](#oc07-q77-20261221). [Kế hoạch OC-07 mục 1.3, 1.8–1.10 và 6.8](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) cần kiểm thời điểm hiệu lực, quyền cấu hình và tính nhất quán khi xuất lại. Chưa duyệt G2, chưa thay đổi đặc tả hoặc mã ứng dụng. Kiểm thử chức năng 82A **Not Run**.

## OC07-Q83-20261221

**OC-07 · điều phối tại giường, G2 · 83B đã được chủ dự án chọn ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là mô tả của chủ dự án về một nhân viên thường phục vụ một bệnh nhân tại một giường và trả lời “83B” cho câu hỏi đã điều chỉnh về phân công trong buổi. Ghi nhận trên main `834a93d` cùng thay đổi cục bộ.

- **Phạm vi**. Câu 83 về phân công thay cho câu hỏi dự kiến ở [câu 82](#oc07-q82-20261221). Cách xử lý phần lẻ khi chia đều vẫn chưa chốt. Không diễn giải 83B là cộng phần dư cho người đầu tiên. Các quyết định [77A](#oc07-q77-20261221) đến [82A](#oc07-q82-20261221) về báo cáo vẫn giữ nguyên.
- **Trước**. [Bộ sinh phương án](../../src/backend/domain/scheduling/generate.ts) xét nhân viên theo từng công đoạn. [Bộ xếp hạng](../../src/backend/domain/scheduling/solve.ts) xét lịch sử phục vụ và người chính gần nhất trước tiêu chí giữ cùng người trong buổi ở chế độ ưu tiên người cũ.
- **Sau**. Ưu tiên một nhân viên phụ trách xuyên suốt các thủ thuật của cùng bệnh nhân trong một buổi tại giường. Có thể chuyển sang nhân viên khác giữa các thủ thuật khi cần. Kiểm năng lực, lịch trống, trạng thái làm việc, thời gian đệm và tải giám sát cho từng phần việc. Giữ đúng lượt và người thực tế đã làm. Quyết định này không tự cho phép chuyển việc đang chạy, không yêu cầu giữ độc quyền nhân viên suốt thời gian máy chạy và không thay đổi quy tắc bàn giao hợp lệ.
- **Đối chiếu hai bản ghi**. Bản 1 khoảng 03:33–03:51 nói về chuyển bệnh nhân mới từ máy điều phối sang bàn khám. Bản 2 khoảng 01:52–02:10 nói về nhân viên xác nhận hoàn thành phần việc. Hai đoạn chưa quy định thứ tự ưu tiên giữa người từng phục vụ và người có thể làm trọn buổi. 83B là lựa chọn của chủ dự án.

| Ca kiểm chứng đề nghị | Kết quả theo 83B |
|---|---|
| An đủ điều kiện làm trọn hai thủ thuật liên tiếp. Có thể thay bằng Bình ở thủ thuật thứ hai nhưng các tiêu chí còn lại ngang nhau | Ưu tiên An làm cả hai, không phát sinh đổi người chỉ vì chuyển thủ thuật. |
| Trong ca chỉ An đủ điều kiện làm thủ thuật đầu, chỉ Bình đủ điều kiện làm thủ thuật sau. Lịch và khoảng đệm của cả hai đều đạt | Có thể xếp An rồi Bình cho cùng lượt. Không loại lịch chỉ vì không có một người làm trọn buổi. |
| An và Bình lần lượt thực hiện trọn hai thủ thuật khác nhau trị giá 60.000 và 40.000 đồng, đều hoàn thành | An được ghi nhận 60.000 đồng, Bình 40.000 đồng, tổng 100.000 đồng. Chỉ xét phân bổ cho nhiều người theo [câu 78](#oc07-q78-20261221) khi họ cùng tham gia một lần thực hiện thủ thuật. |

- **Còn mở**. Câu 84 xét thứ tự giữa giữ một người xuyên suốt buổi hiện tại và ưu tiên người từng phục vụ khi hai phương án hợp lệ, ngang nhau về ưu tiên hàng chờ, số lượt kịp và thời gian chờ. [DSP-04, DSP-10, DSP-13 và DSP-18](../../openspec/changes/introduce-configurable-automatic-dispatch/specs/configurable-automatic-dispatch/spec.md), [POS-04](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [OC-07 mục 1.9](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa duyệt G2, chưa thay đổi đặc tả hoặc mã ứng dụng. Kiểm thử chức năng 83B **Not Run**.

## OC07-Q84-20261221

**OC-07 · điều phối tại giường, G2 · thứ tự ưu tiên do chủ dự án xác nhận ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn trực tiếp là “Phải ưu tiên người trống lịch, sau đó mới ưu tiên người đã từng phục vụ.” Đối chiếu trên main `834a93d` cùng thay đổi cục bộ.

- **Trước**. Sau [83B](#oc07-q83-20261221), đề xuất 84A đặt việc giữ một người trọn buổi trước lịch sử phục vụ. Chủ dự án xác nhận thứ tự bằng lời, không chọn mã phương án.
- **Sau**. Lọc trước những người đủ năng lực, đang nhận điều trị và trống lịch cho phần việc cần giao tại thời điểm cần làm. Kiểm cả thời gian đệm, phần kết thúc và tải giám sát tương ứng. Trong nhóm phù hợp, ưu tiên người thực tế đã từng phục vụ đúng bệnh nhân khi các phương án tương đương về thứ tự hàng chờ, thời điểm bắt đầu, số lượt kịp và thời gian chờ. Không giữ bệnh nhân chờ một người quen đang bận khi có người phù hợp rảnh sớm hơn. Không đưa tiêu chí trọn buổi lên trước lịch sử theo đề xuất 84A. Giữ mục tiêu hạn chế đổi người của 83B khi các điều kiện trên ngang nhau.
- **Phạm vi**. Không suy ra quyền tự động bàn giao việc đang chạy hoặc bỏ cấu hình cân bằng tải đã chốt tại [100A](#arch-review-q97-q102-20261217). Câu trả lời chốt thứ tự lọc và ưu tiên. Cần phân biệt lịch trống cho một thủ thuật với lịch trống cho toàn bộ buổi khi chỉ một người có thể nhận trọn buổi.
- **Đối chiếu ghi âm**. Bản 1 khoảng 03:33–03:51 đề cập chuyển người bệnh mới sang bàn khám. Bản 2 khoảng 01:52–02:10 đề cập nhân viên xác nhận hoàn thành phần việc. Các đoạn này chưa quy định thứ tự ưu tiên người rảnh và người từng phục vụ. Căn cứ là quyết định của chủ dự án và [DSP-10-S1 đến S5, DSP-13, DSP-18](../../openspec/changes/introduce-configurable-automatic-dispatch/specs/configurable-automatic-dispatch/spec.md).
- **Đối chiếu mã**. [Điều kiện nhân viên](../../src/backend/domain/scheduling/availability.ts) và [sinh phương án](../../src/backend/domain/scheduling/generate.ts) kiểm theo từng phần việc. [Xếp hạng](../../src/backend/domain/scheduling/solve.ts) trong chế độ ưu tiên người cũ đã xét lịch sử phục vụ trước tiêu chí duy trì cùng người trong buổi. Không dùng lịch sử để bỏ qua điều kiện trống lịch.
- **Kiểm chứng**. Ngày 21/12/2026, Windows, Vitest 4.1.12, chạy `node node_modules/vitest/vitest.mjs run tests/unit/scheduling.test.ts tests/unit/catalog-domain.test.ts` đạt 20/20. [Ca kiểm điều phối](../../tests/unit/scheduling.test.ts) chọn người từng phụ trách gần nhất khi rảnh, người từng phục vụ khác khi người gần nhất bận, rồi người mới khi người kia cũng chờ nghỉ. [Ca kiểm nguồn lực](../../tests/unit/catalog-domain.test.ts) kiểm lịch, trạng thái và sức giám sát. Đây là kiểm thử đơn vị hiện có. Chưa thử liên máy hoặc nghiệm thu OC-07. [Mục 1.9](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) còn mở. Chưa sửa đặc tả hoặc mã ứng dụng.

## OC07-Q85-20261221

**OC-07 · điều phối tại giường, G2 · 85B đã được chủ dự án chọn ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là trả lời trực tiếp “85B” về trường hợp nhân viên từng phục vụ chỉ rảnh từ thủ thuật sau. Ghi nhận trên main `834a93d` cùng các thay đổi cục bộ.

- **Trước**. [83B](#oc07-q83-20261221) ưu tiên giữ cùng người trong buổi và [câu 84](#oc07-q84-20261221) yêu cầu xét trống lịch trước lịch sử phục vụ khi chọn người tiếp nhận. [Bộ xếp hạng hiện tại](../../src/backend/domain/scheduling/solve.ts) tính điểm khi người từng phục vụ có mặt ở bất kỳ phần điều trị nào, kể cả khi tham gia lần đầu từ thủ thuật thứ hai.
- **Sau**. Nếu Bình được chọn tiếp nhận vì An từng phục vụ nhưng đang bận, giữ Bình cho thủ thuật tiếp theo khi Bình vẫn đủ điều kiện và việc đổi người không cải thiện kết quả điều phối. Không lên lịch đổi từ Bình sang An chỉ vì An sẽ rảnh ở bước sau, kể cả khi lập phương án trước buổi. Áp dụng cùng nguyên tắc khi xét lại phần chưa bắt đầu. Giữ các kiểm tra năng lực, lịch và khoảng đệm, tải giám sát, trạng thái nhận việc và quy tắc bàn giao. Không tự chuyển phần việc thực tế đang chạy. Đây là quyết định phân công, không thay đổi cách ghi nhận nhân viên thực tế.
- **Đối chiếu ghi âm**. Bản 1 khoảng 03:33–03:51 nói về chuyển thông tin bệnh nhân mới từ máy điều phối sang bàn khám. Bản 2 khoảng 01:52–02:10 nhắc nhân viên xác nhận hoàn thành, khoảng 02:10–02:28 trao đổi về khả năng giảm thao tác. Các đoạn này chưa quy định khi nào cần thay người giữa hai thủ thuật. 85B là lựa chọn của chủ dự án.
- **Kiểm tra hiện trạng**. Trên Windows, ngày 21/12/2026, dùng `node --experimental-transform-types --input-type=module -e` chạy trong bộ nhớ với [dữ liệu mẫu](../../tests/unit/scheduling-fixture.ts), [solve](../../src/backend/domain/scheduling/solve.ts) và [validateSchedule](../../src/backend/domain/scheduling/validate.ts). Một bệnh nhân, một giường, chế độ gợi ý với CONTINUITY. Cả hai nhân viên đủ kỹ năng. An là người duy nhất từng phục vụ và là người chính buổi trước. Bình rảnh toàn buổi. Hai thủ thuật trực tiếp 08:00–08:15 và 08:16–08:36, có một phút chuyển tiếp và hai phút dọn cuối. Mỗi dòng là một lần gọi độc lập với lịch bận tương ứng của An. Kiểm lại cả lịch bộ giải chọn và bản cùng giờ thay cả hai bước bằng Bình. Tất cả lịch đều hợp lệ về nguồn lực, cùng trả giường dự kiến lúc 08:38.

| Lịch bận của An | Hiện tại chọn theo thứ tự | Đánh giá |
|---|---|---|
| 08:00–08:16 | Bình rồi An | **Chưa đạt 85B**. Cần giữ Bình cho cả hai thủ thuật. |
| 08:16–09:00 | An rồi Bình | Câu 86 cần chốt phạm vi xét lịch khi chọn người đầu tiên. |
| 08:15–09:00 | Bình làm cả hai | An bận trong phút chuyển tiếp của thủ thuật đầu. |
| Không bận | An làm cả hai | Phù hợp với ưu tiên người từng phục vụ khi trống lịch. |
| 08:00–09:00 | Bình làm cả hai | Không để bệnh nhân chờ An. |

- **Truy vết**. [DSP-04, DSP-10, DSP-13, DSP-18](../../openspec/changes/introduce-configurable-automatic-dispatch/specs/configurable-automatic-dispatch/spec.md), [POS-04](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [OC-07 mục 1.9](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Cần bổ sung ca hồi quy 85B khi trình sửa. Kiểm trên bộ giải hiện tại chưa chứng minh hành vi trên máy trạm hoặc khi thực hiện thật. Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm sau sửa **Not Run**.

## OC07-Q86-20261221

**OC-07 · điều phối tại giường, G2 · 86B đã được chủ dự án chọn ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là trả lời trực tiếp “86B” về người từng phục vụ chỉ rảnh ở thủ thuật đầu. Đối chiếu trên main `834a93d` cùng thay đổi cục bộ.

- **Trước**. [Câu 84](#oc07-q84-20261221) yêu cầu lọc lịch trước khi ưu tiên người từng phục vụ, còn để mở phạm vi thời gian xét khi chọn người đầu tiên. [85B](#oc07-q85-20261221) xử lý trường hợp người cũ chỉ rảnh từ thủ thuật sau.
- **Sau**. Khi các phương án bảo vệ như nhau thứ tự hàng chờ, cùng thời điểm bắt đầu, số lượt kịp và thời gian chờ, ưu tiên nhân viên đủ điều kiện nhận trọn các thủ thuật trong buổi. Trong nhóm đó mới ưu tiên người từng phục vụ khi dùng chế độ ưu tiên người cũ. Nếu An chỉ làm được thủ thuật đầu và Bình làm được cả hai thì chọn Bình từ đầu. Quyết định này thay cách hiểu ở câu 84 rằng chỉ cần rảnh thủ thuật đầu là được ưu tiên theo lịch sử. Nếu không có người phù hợp nhận trọn buổi mà vẫn bảo đảm tiến độ, vẫn được xếp nhiều người theo [83B](#oc07-q83-20261221). Không chờ người quen, không bỏ kiểm tra năng lực, trạng thái, đệm hay tải giám sát, không tự đổi người đang thực hiện. Giữ cấu hình cân bằng tải và quy tắc ghi nhận thực tế.
- **Đối chiếu ghi âm**. Bản 1 khoảng 03:33–03:51 mô tả chuyển thông tin bệnh nhân mới từ máy điều phối sang bàn khám. Bản 2 khoảng 01:52–02:10 nói về nhân viên xác nhận hoàn thành, khoảng 02:10–02:28 trao đổi việc giản lược các bước. Các đoạn này chưa xác định thứ tự ưu tiên trong tình huống 86B hay cách tính giám sát máy. Đây là quyết định của chủ dự án.
- **Kiểm tra hiện trạng**. Ngày 21/12/2026 trên Windows, chạy lại năm tình huống giả lập của [85B](#oc07-q85-20261221) bằng `node --experimental-transform-types --input-type=module -e` trong bộ nhớ với [dữ liệu mẫu](../../tests/unit/scheduling-fixture.ts), [solve](../../src/backend/domain/scheduling/solve.ts) và [validateSchedule](../../src/backend/domain/scheduling/validate.ts). Khi An bận từ 08:16, bộ giải vẫn chọn An rồi Bình. Bình làm cả hai hợp lệ, cùng bắt đầu 08:00 và trả giường 08:38. **Chưa đạt 86B**. Khi cả hai rảnh, bộ giải chọn An xuyên suốt, phù hợp với lịch sử. Cần giữ cả hai ca khi kiểm hồi quy.
- **Câu 87 còn mở**. Nếu cùng người làm hai bước trực tiếp nhưng người khác giám sát máy thì có tính là một người phụ trách trọn buổi khi xếp lịch không? Đã thử riêng một thủ thuật có máy với An là người cũ, một lịch giám sát khác trùng 08:05–08:25 và Bình rảnh. Khi trần của An là một, bộ giải chọn An chuẩn bị, Bình giám sát, An kết thúc. Kiểm tra lịch xác nhận Bình làm cả ba cũng hợp lệ, còn An làm cả ba bị từ chối với `EMPLOYEE_UNAVAILABLE`. Khi nâng trần giả lập lên hai, bộ giải chọn An cả ba bước. Đây là quan sát trên dữ liệu giả, chưa phải quyết định nghiệp vụ cho câu 87.
- **Truy vết**. [DSP-01, DSP-04, DSP-10, DSP-13, DSP-18](../../openspec/changes/introduce-configurable-automatic-dispatch/specs/configurable-automatic-dispatch/spec.md), [POS-04](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [OC-07 mục 1.9](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa duyệt G2, chưa sửa đặc tả hay mã ứng dụng. Chưa kiểm trên máy trạm. Kiểm sau sửa **Not Run**.

## OC07-Q87-20261221

**OC-07 · điều phối tại giường, G2 · 87A đã được chủ dự án chọn ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là trả lời trực tiếp “87A” về việc tính cả giám sát máy khi xét một người phụ trách trọn buổi. Ghi nhận trên main `834a93d` cùng các thay đổi cục bộ.

- **Trước**. [86B](#oc07-q86-20261221) ưu tiên người có thể đảm nhận trọn buổi trước khi xét lịch sử phục vụ trong các lịch tương đương. Còn để mở trường hợp người làm các bước trực tiếp cần người khác giám sát máy.
- **Sau**. Với thủ thuật có máy, một người phụ trách trọn buổi phải đủ điều kiện đảm nhận cả chuẩn bị, giám sát và kết thúc. Khi thứ tự hàng chờ, giờ bắt đầu, số lượt kịp và thời gian chờ tương đương, ưu tiên người đảm nhận được cả ba trước phương án tách giám sát để giữ người quen. Kiểm lịch, kỹ năng và đệm từng bước cùng sức giám sát còn lại suốt khoảng máy chạy. Người giám sát vẫn có thể giám sát thêm giường trong giới hạn được duyệt. Nếu không ai đảm nhận được trọn buổi đúng tiến độ, vẫn cho phép chia phần việc hợp lệ theo [83B](#oc07-q83-20261221). Không để bệnh nhân chờ vì ưu tiên này, không tự chuyển việc đang chạy. Giữ quy tắc ghi nhận người thực hiện và phân bổ báo cáo.
- **Đối chiếu ghi âm**. Bản 1 khoảng 03:33–03:48 nói về chuyển thông tin từ máy điều phối tới bàn khám. Bản 2 khoảng 01:52–02:10 nhắc nhân viên xác nhận hoàn thành và 02:10–02:29 bàn việc giản lược thao tác. Các đoạn này chưa quy định cách tính giám sát trong phân công trọn buổi hoặc cách so số lần đổi người khi phải chia việc. 87A do chủ dự án quyết định.
- **Kiểm tra hiện trạng**. Trên Windows ngày 21/12/2026, chạy `node --experimental-transform-types --input-type=module -e` trong bộ nhớ với [dữ liệu giả](../../tests/unit/scheduling-fixture.ts), [solve và score](../../src/backend/domain/scheduling/solve.ts), [validateSchedule](../../src/backend/domain/scheduling/validate.ts), chế độ gợi ý ưu tiên người từng phục vụ. Lặp lại ca có máy ở [câu 86](#oc07-q86-20261221). An từng phục vụ, đã nhận một lịch giám sát 08:05–08:25. Với trần một, bộ giải chọn An → Bình → An dù Bình làm cả ba hợp lệ cùng giờ. **Chưa đạt 87A**, cần đề xuất Bình làm cả ba. Lịch giao toàn bộ cho An bị từ chối đúng giới hạn. Với trần hai, bộ giải chọn An làm cả ba, phù hợp với 87A và lịch sử phục vụ.
- **Câu 88 còn mở**. Khi phải chia người, ưu tiên ít lần đổi người hay người chính buổi trước tiếp nhận ngay từ đầu? Ca giả lập gồm ba thủ thuật trực tiếp theo thứ tự cố định, mỗi thủ thuật 10 phút, đệm giữa một phút, dọn cuối hai phút. An là người chính buổi trước, bận 08:11–08:22. Bình bận 08:22–08:34. Mỗi người làm cả buổi đều bị từ chối vì trùng lịch. Bình → Bình → An và An → Bình → An đều hợp lệ, cùng chiếm giường từ 08:00 tới 08:34, cùng chi phí chờ và tải trực tiếp xếp giảm dần. Cả hai có điểm `cohesion` bằng 1 dù số lần đổi người là một và hai. Bộ giải chọn An → Bình → An vì An tiếp nhận đầu tiên. Tình huống này chỉ xét lập lịch trước buổi.
- **Truy vết**. [DSP-01, DSP-04, DSP-09, DSP-10, DSP-13, DSP-18](../../openspec/changes/introduce-configurable-automatic-dispatch/specs/configurable-automatic-dispatch/spec.md), [POS-04-S1/S2/S4](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [OC-07 mục 1.9](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Cần bổ sung ca hồi quy 87A khi trình sửa. Chưa duyệt G2, chưa thay đổi đặc tả hay mã ứng dụng. Chưa kiểm trên máy trạm. Kiểm sau sửa **Not Run**.

## OC07-Q88-20261221

**OC-07 · điều phối tại giường, G2 · 88A đã được chủ dự án chọn ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là trả lời trực tiếp “88A” về ưu tiên khi buộc phải chia nhiều người thực hiện. Ghi nhận trên main `834a93d` cùng thay đổi cục bộ.

- **Trước**. [86B](#oc07-q86-20261221) và [87A](#oc07-q87-20261221) ưu tiên một người phụ trách trọn buổi, gồm giám sát máy. Nếu phải chia người, [bộ xếp hạng](../../src/backend/domain/scheduling/solve.ts) có thể đánh giá hai lịch dùng cùng số người là liên tục như nhau dù số lần thay người giữa các thủ thuật khác nhau.
- **Sau**. Khi buộc phải chia người và các lịch hợp lệ ngang nhau về thứ tự hàng chờ, giờ bắt đầu, số lượt kịp và thời gian chờ, ưu tiên lịch có ít lần đổi nhân viên giữa các thủ thuật liên tiếp. Trong chế độ ưu tiên người từng phục vụ, xét lịch sử sau số lần đổi người. Không chỉ đếm số nhân viên khác nhau. Không thêm xác nhận tại quầy, không để bệnh nhân chờ để giảm số lần đổi, không cấp quyền tự chuyển việc đang chạy. Giữ các điều kiện năng lực, lịch, đệm, tải giám sát, bàn giao và ghi nhận thực tế. Phép so này không thay đổi quyền cấu hình chế độ cân bằng tải hoặc cách phân bổ giá trị dịch vụ.
- **Đối chiếu ghi âm**. Bản 1 khoảng 03:33–03:49 nói về chuyển thông tin bệnh nhân từ máy điều phối tới bàn khám. Bản 2 khoảng 01:52–02:10 nhắc nhân viên xác nhận hoàn thành phần việc. Các đoạn này chưa chỉ định cách so số lần đổi người với lịch sử phục vụ. 88A là quyết định của chủ dự án.
- **Bằng chứng và ca hồi quy**. Dùng lại [kết quả giả lập trước khi chốt 88A](#oc07-q87-20261221) trên Windows với [dữ liệu mẫu](../../tests/unit/scheduling-fixture.ts) và [kiểm lịch](../../src/backend/domain/scheduling/validate.ts). An là người chính buổi trước, bận thủ thuật thứ hai, Bình bận thủ thuật thứ ba. Hai lịch cùng khả thi từ 08:00 đến 08:34, cùng mức tải và thời gian chờ. Cả hai có điểm `cohesion` bằng 1. Bộ giải chọn An → Bình → An (hai lần đổi). Theo 88A phải chọn Bình → Bình → An (một lần đổi). **Hiện trạng chưa đạt 88A**. Lần chạy lại sau quyết định chưa thực hiện được do hệ thống duyệt lệnh hết hạn mức.
- **Còn mở**. Trở lại điểm đã hoãn tại [câu 82](#oc07-q82-20261221) và [câu 83](#oc07-q83-20261221). Câu 89 chỉ xét phần lẻ khi chia đều theo [77A](#oc07-q77-20261221) và [câu 78](#oc07-q78-20261221). Bản 1 khoảng 02:41–02:55 nói về dữ liệu bệnh án và cấu hình giới hạn thủ thuật. Bản 2 khoảng 04:07–04:26 nói về đơn giá và tổng hợp theo ngày. Các đoạn này chưa nêu cách xử lý đồng lẻ.
- **Truy vết**. [DSP-04, DSP-10, DSP-13, DSP-18](../../openspec/changes/introduce-configurable-automatic-dispatch/specs/configurable-automatic-dispatch/spec.md), [POS-04-S1/S2/S4](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [OC-07 mục 1.9](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm sau sửa **Not Run**.

## OC07-Q89-20261221

**OC-07 · báo cáo tại G2 · 89A đã được chủ dự án chọn ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là câu trả lời trực tiếp “89A — Tự động phân bổ phần dư theo thứ tự tham gia”. Ghi nhận trên main `834a93d` cùng thay đổi cục bộ.

- **Trước**. [77A](#oc07-q77-20261221) và [câu 78](#oc07-q78-20261221) yêu cầu chia đều theo từng lần thực hiện và bảo toàn tổng. Cách xử lý phần lẻ đã hoãn ở [câu 83](#oc07-q83-20261221).
- **Sau**. Chỉ áp dụng cho chế độ A, với từng lần thực hiện đã hoàn thành và đủ căn cứ tính giá trị theo [câu 75](#oc07-q75-20261221) và [76A](#oc07-q76-20261221). Mỗi người thực tế tham gia được tính một lần, theo thời điểm bắt đầu phần việc hợp lệ đầu tiên của người đó. Nếu cùng thời điểm, dùng thứ tự mã định danh cố định của nhân viên để phân xử. Chia lấy phần nguyên theo đồng cho mỗi người. Nếu dư bao nhiêu đồng thì cộng một đồng cho từng người trong số bấy nhiêu người đầu tiên. Không luân phiên qua các lần thực hiện, không cần quầy thao tác. Giữ nguyên chế độ C và mốc chọn chế độ ở [82A](#oc07-q82-20261221).
- **Đối chiếu báo cáo**. Phân bổ trên đầy đủ người tham gia trước khi lọc, phân trang hoặc giới hạn số dòng. Kết quả của từng người phải ổn định khi đổi thứ tự hiển thị hoặc xuất lại với cùng dữ liệu. [Truy vấn ngày hiện tại](../../src/backend/infrastructure/repositories/clinical/reporting.ts) lọc theo nhân viên trong phần `people` trước khi trả dòng. Chỉ dùng các dòng đã lọc để chia sẽ làm sai mẫu số. Quyết định này không đổi cột Excel ngày, cách xếp lịch, lương hoặc tiền đã thu.
- **Đối chiếu ghi âm**. Bản 1 khoảng 02:36–02:55 đề cập gói điều trị, bệnh án và cấu hình giới hạn. Bản 2 khoảng 04:06–04:25 đề cập đơn giá từng thủ thuật và tổng hợp giá trị theo ngày. Hai đoạn chưa quy định cách xử lý phần dư hay mốc chọn đơn giá. 89A là quyết định của chủ dự án.
- **Kiểm tra phép tính**. Ngày 21/12/2026, tính độc lập bằng JavaScript trong bộ nhớ với sáu ví dụ giả, kiểm phần từng người và tổng. Cả sáu khớp. Bảng dưới dùng mã giả NV01, NV02, NV03. Cặp ví dụ đồng thời kiểm thứ tự mã tăng dần khi trùng giờ.

| Dữ liệu giả | Kết quả theo 89A |
|---|---|
| 100.000 đồng, NV01 rồi NV02 rồi NV03, NV01 tham gia lại | 33.334, 33.333 và 33.333 đồng. Lọc riêng NV02 vẫn là 33.333 đồng. |
| 100.001 đồng, cùng ba người theo thứ tự trên | 33.334, 33.334 và 33.333 đồng. |
| 100.000 đồng, NV02 và NV03 bắt đầu cùng lúc trước NV01, thử hai thứ tự dòng ngược nhau | Cả hai lần NV02 nhận 33.334 đồng, mỗi người còn lại nhận 33.333 đồng. |
| 100.000 đồng, chỉ NV01 làm hai đoạn | NV01 nhận 100.000 đồng một lần. |
| 90.000 đồng, ba người | Mỗi người nhận 30.000 đồng. |

- **Truy vết**. [RPT-02-S1/S6 và RPT-04](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md), [POS-04-S1/S4](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [hàng chờ G2 và các mục 1.8–1.10, 6.8](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Mốc chọn đơn giá khi giá thay đổi giữa liệu trình còn mở. Chưa duyệt G2, chưa thay đổi đặc tả hoặc mã ứng dụng. Kiểm thử báo cáo thực tế **Not Run**.

## OC07-Q90-20261221

**OC-07 · báo cáo tại G2 · 90A đã được chủ dự án chọn ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là câu trả lời trực tiếp “90A” về đổi đơn giá giữa liệu trình. Ghi nhận trên main `834a93d` cùng thay đổi cục bộ.

- **Trước**. [Câu 75](#oc07-q75-20261221) yêu cầu tổng hợp giá trị dịch vụ thực hiện. [82A](#oc07-q82-20261221) chốt mốc áp dụng chế độ phân bổ A/C, còn để mở cách chọn đơn giá khi giá thay đổi.
- **Sau**. Với mỗi lần thực hiện thủ thuật, dùng phiên bản đơn giá có hiệu lực tại thời điểm bắt đầu thực tế của lần đó. Một liệu trình có thể có nhiều mức giá. Lần đã bắt đầu trước mốc đổi giá giữ giá cũ dù hoàn thành sau mốc. Lần bắt đầu từ mốc hiệu lực dùng giá mới kể cả khi đã được chỉ định hoặc xếp lịch trước đó. Giữ lịch sử phiên bản để việc đổi giá về sau và xuất lại báo cáo không tự định giá lại các lần đã thực hiện. Không lấy ngày nhập bù hoặc ngày xuất báo cáo làm mốc chọn giá.
- **Phạm vi**. [76A](#oc07-q76-20261221) vẫn yêu cầu hoàn thành mới tính giá trị. Một lần thực hiện chỉ cộng một lần vào tổng phòng khám trước khi áp dụng [quy tắc phân bổ](#oc07-q78-20261221) và [89A](#oc07-q89-20261221). Không đổi ngày báo cáo theo thời điểm kết thúc, cột Excel ngày hoặc phạm vi thu tiền. Chưa quyết định quyền sửa giá quá khứ hay mặc định ngày hiệu lực khi nhập giá.
- **Đối chiếu hai bản ghi**. Bản 1 khoảng 02:35–02:54 trao đổi về thêm thủ thuật, gói và cấu hình. Bản 2 khoảng 04:05–04:24 đề cập đơn giá từng thủ thuật và tổng hợp giá trị trong ngày. Hai đoạn chưa nêu mốc chọn giá khi thay đổi hay cách xử lý thiếu giá. 90A do chủ dự án chốt. Việc xác minh bảng giá thực tế với Chủ phòng khám vẫn ở G2.
- **Kiểm tra**. Đối chiếu số học trên ví dụ giả gồm mười lần hoàn thành trong cùng liệu trình. Bốn lần ở mức 60.000 đồng được 240.000 đồng, sáu lần ở mức 70.000 đồng được 420.000 đồng, cộng 660.000 đồng. Khi trình sửa cần kiểm thêm hai phía mốc hiệu lực, tạm dừng rồi tiếp tục, ghi bù, nhiều nhân viên cùng thực hiện và xuất lại sau lần đổi giá tiếp theo.
- **Hiện trạng và câu 91 còn mở**. [Truy vấn báo cáo ngày](../../src/backend/infrastructure/repositories/clinical/reporting.ts) xác định ngày theo mốc kết thúc và trả dòng theo lần thực hiện cùng nhân viên. [Hợp đồng báo cáo](../../src/backend/application/contracts/reporting.ts) có thời gian tham gia, chưa có thông tin đơn giá. Khi thủ thuật đã hoàn thành nhưng không tìm thấy đơn giá hiệu lực lúc bắt đầu, cần chốt cách thể hiện giá trị trong báo cáo. Phân biệt với [81A](#oc07-q81-20261221) khi đã biết giá trị nhưng chưa xác định được người chính.
- **Truy vết**. [RPT-01, RPT-02-S1/S6 và RPT-04](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md), [POS-04-S1/S4](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [hàng chờ G2 và các mục 1.8–1.10, 6.8](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử báo cáo thực tế **Not Run**.

## OC07-Q91-20261221

**OC-07 · báo cáo tại G2 · 91A đã được chủ dự án chọn ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là câu trả lời trực tiếp “91A” về thủ thuật chưa có đơn giá. Ghi nhận trên main `834a93d` cùng thay đổi cục bộ.

- **Trước**. [Câu 75](#oc07-q75-20261221), [76A](#oc07-q76-20261221) và [90A](#oc07-q90-20261221) xác định phạm vi giá trị dịch vụ, điều kiện hoàn thành và mốc chọn giá. Chưa quy định cách báo cáo nếu thiếu giá hiệu lực khi bắt đầu thực tế.
- **Sau**. Riêng việc thiếu đơn giá không chặn điều trị. Giữ đầy đủ điều kiện chuyên môn và điều phối. Báo cáo đếm đủ các lần hoàn thành, hiển thị **Giá trị dịch vụ đã xác định** cùng số lần đã có giá, số lần còn thiếu và chi tiết cần bổ sung. Khi còn thiếu, cảnh báo rõ tổng chưa đầy đủ. Không tự gán giá 0 hay lấy giá hiện tại thay cho giá thiếu. Giá 0 đồng đã được thiết lập rõ ràng thuộc nhóm có giá. Chỉ cộng và phân bổ phần đã biết giá trị. [81A](#oc07-q81-20261221) xử lý riêng trường hợp đã biết giá trị nhưng thiếu căn cứ xác định người chính.
- **Đối chiếu hai bản ghi**. Bản 1 khoảng 02:35–02:54 đề cập thêm thủ thuật, gói và cấu hình. Bản 2 khoảng 04:06–04:25 đề cập đơn giá thủ thuật và tổng hợp theo ngày. Hai đoạn chưa nêu cách xử lý thiếu giá hay việc bổ sung cho kỳ trước. 91A là lựa chọn của chủ dự án.
- **Kiểm tra**. Đối chiếu số học trên dữ liệu giả. Bảy lần ở mức 60.000 đồng và hai lần ở mức 90.000 đồng cùng một lần chưa có giá cho kết quả 10 lần hoàn thành, 9 lần có giá, 1 lần thiếu, 600.000 đồng đã xác định. Nếu lần thứ mười có giá 0 đồng được khai báo rõ thì 10 lần đều có giá, tổng vẫn là 600.000 đồng. Nếu có hai người tham gia cùng một lần thiếu giá thì chỉ cảnh báo một lần theo mã lần thực hiện. [Truy vấn ngày](../../src/backend/infrastructure/repositories/clinical/reporting.ts) trả dòng theo từng người. Không đếm số dòng nhân viên thành số lần thiếu giá.
- **Câu 92 còn mở**. Khi tìm được bảng giá có căn cứ cho thời gian đã qua, có cho phép bổ sung riêng các lần còn thiếu trong thời gian đó không? Chưa quyết định quyền ghi giá quá khứ. [RPT-04](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md) đang quy định nhắc xuất lại sau đính chính theo SEC-07. Không tự mở rộng sang thay đổi giá hoặc thay đổi tệp Excel thực hiện ngày đã giao.
- **Truy vết**. [RPT-01, RPT-02-S1/S6](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md), [POS-04-S1/S4](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [hàng chờ G2 và các mục 1.8–1.10, 6.8](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử báo cáo thực tế **Not Run**.

## OC07-Q92-20261221

**OC-07 · báo cáo tại G2 · 92A đã được chủ dự án chọn ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là câu trả lời trực tiếp “92A” về bổ sung đơn giá lịch sử có xem trước và xác nhận. Ghi nhận trên main `834a93d` cùng các thay đổi cục bộ.

- **Trước**. [90A](#oc07-q90-20261221) chọn phiên bản đơn giá theo thời điểm bắt đầu thực tế của từng lần thực hiện. [91A](#oc07-q91-20261221) cho phép điều trị dù thiếu giá và cảnh báo trên báo cáo. Còn mở việc bổ sung cho các lần đã hoàn thành trong quá khứ.
- **Sau**. Người có quyền cấu hình đơn giá được nhập mức giá và khoảng hiệu lực có căn cứ cho thủ thuật. Hệ thống tìm những lần đã hoàn thành còn thiếu giá, bắt đầu thực tế trong khoảng đó. Xem trước thủ thuật, đơn giá, thời gian hiệu lực, số lần và tổng giá trị sẽ bổ sung. Chỉ ghi sau khi người thao tác xác nhận chung cho nhóm. Hủy thì giữ nguyên. Giữ mọi mức giá đã xác định, kể cả 0 đồng. Gửi lại cùng thao tác không được tính trùng. Không yêu cầu nhập lý do cho việc điền giá còn thiếu thông thường. Tự lưu người thao tác, thời điểm, mức giá và phạm vi ảnh hưởng.
- **Báo cáo**. Cập nhật giá trị dịch vụ và số lần còn thiếu theo đúng ngày báo cáo của từng lần thực hiện. Mỗi lần chỉ được cộng một lần trước khi phân bổ theo [câu 78](#oc07-q78-20261221), [82A](#oc07-q82-20261221) và [89A](#oc07-q89-20261221). Không làm thay đổi dữ liệu điều trị, số buổi, người thực hiện hay tệp Excel thực hiện ngày đã giao. Giữ cảnh báo cho phần vẫn thiếu giá.
- **Đối chiếu ghi âm**. Bản 1 khoảng 02:35–02:54 đề cập việc thêm thủ thuật, gói và cấu hình. Bản 2 khoảng 04:06–04:25 nói về đơn giá và tổng hợp giá trị theo ngày. Các đoạn này chưa xác định cách bổ sung giá quá khứ hoặc sửa giá đã ghi sai. 92A là quyết định của chủ dự án.
- **Kiểm tra và ca nghiệm thu đề nghị**. Tính trên dữ liệu giả ngày 15–18/12 với 10 + 15 + 12 + 13 = 50 lần thiếu giá. Mức 80.000 đồng cho kết quả 4.000.000 đồng. Xem trước hoặc hủy phải giữ nguyên báo cáo. Xác nhận một lần chỉ cộng 4.000.000 đồng cho các ngày liên quan. Chạy lại không cộng thêm. Các lần ngoài khoảng, có giá 0 đồng hay đã có giá khác đều giữ nguyên. [Truy vấn ngày](../../src/backend/infrastructure/repositories/clinical/reporting.ts) trả dòng theo nhân viên, nên phải đếm theo mã lần thực hiện.
- **Câu 93 còn mở**. Khi giá đã được ghi nhưng nhập nhầm, có cho phép đính chính các lần đã tính giá trị không? [SEC-07 và RPT-04](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md) hiện xử lý đính chính giờ, người thực hiện và nhắc xuất lại liên quan. Không suy ra quyền sửa giá hoặc cấp quyền mới từ 92A.
- **Truy vết**. [RPT-01, RPT-02-S1/S6](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md), [POS-04-S1/S4](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [hàng chờ G2 và các mục 1.8–1.10, 6.8](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử báo cáo thực tế **Not Run**.

## OC07-Q93-20261221

**OC-07 · báo cáo tại G2 · 93A đã được chủ dự án chọn ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là câu trả lời trực tiếp “93A” về đính chính hàng loạt đơn giá đã nhập sai. Ghi nhận trên main `834a93d` cùng thay đổi cục bộ.

- **Trước**. [90A](#oc07-q90-20261221) giữ giá tại thời điểm bắt đầu thực tế khi đổi giá thông thường. [92A](#oc07-q92-20261221) chỉ bổ sung phần còn thiếu, luôn giữ giá đã có, kể cả 0 đồng. Chưa có quyết định về sửa lỗi của phiên bản giá đã được dùng để tính báo cáo.
- **Sau**. Cho phép người có quyền đính chính theo đúng thủ thuật, phiên bản giá sai và khoảng thời gian bị ảnh hưởng, xét theo thời điểm bắt đầu thực tế. Nhập giá đúng, xem trước giá cũ và mới, số lần thực hiện, tổng trước và sau cùng chênh lệch. Yêu cầu lý do và xác nhận chung cho nhóm trước khi ghi. Hủy thì giữ nguyên. Lưu lịch sử trước và sau, phạm vi, người thao tác, thời điểm và lý do. Đổi giá thông thường hoặc bổ sung giá còn thiếu không tự kích hoạt đính chính.
- **Báo cáo**. Cập nhật giá trị dịch vụ theo ngày liên quan và phần phân bổ của nhân viên theo chế độ có hiệu lực khi thực hiện, giữ quy tắc ở [câu 78](#oc07-q78-20261221), [82A](#oc07-q82-20261221) và [89A](#oc07-q89-20261221). Đếm mỗi lần thực hiện một lần. Giữ các phiên bản khác, phần ngoài phạm vi, dữ liệu điều trị và tệp đã xuất. Không thay giá lịch sử chỉ vì đổi bảng giá hoặc xuất lại báo cáo.
- **Đối chiếu hai bản ghi**. Bản 1 khoảng 02:35–02:54 nói về thêm thủ thuật, gói và cấu hình. Bản 2 khoảng 04:05–04:24 đề cập đơn giá và tổng hợp theo ngày. Hai đoạn chưa xác định cách sửa giá đã tính hoặc ai được xác nhận thay đổi. 93A là quyết định của chủ dự án.
- **Kiểm tra và ca nghiệm thu đề nghị**. Đối chiếu số học trên bốn ngày giả có lần lượt 10, 15, 12 và 13 lần hoàn thành thuộc phiên bản sai. Sửa 800.000 thành 80.000 đồng trên 50 lần làm tổng giảm từ 40.000.000 còn 4.000.000 đồng, chênh lệch −36.000.000 đồng. Khi triển khai cần kiểm hủy, thiếu lý do, một lần có nhiều người, bản ghi đổi từ lúc xem trước, lệnh gửi lại và một phiên bản ngoài phạm vi có cùng mức giá cũ.
- **Câu 94 còn mở**. [Quyết định về vai trò quản lý](#desk-roles-20261218) và [câu 78](#oc07-q78-20261221) đặt Chủ phòng khám và Quản trị viên ngang quyền về cấu hình liên quan. [Ma trận hiện hành](../../src/backend/domain/identity/permissions.ts) chưa có quyền đính chính đơn giá. Cần chốt ai có thể xác nhận thay đổi giá đã dùng và có cần người thứ hai hay không. Không suy ra quyền này từ quyền xem báo cáo hoặc sửa giờ và người thực hiện.
- **Truy vết**. [SEC-02, SEC-07, RPT-02 và RPT-04](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md), [POS-01 và POS-04](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [hàng chờ G2 và các mục 1.3, 1.8–1.10, 6.8](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa duyệt G2, chưa sửa đặc tả, cấp quyền hoặc thay đổi mã ứng dụng. Kiểm thử báo cáo thực tế **Not Run**.

## OC07-Q94-20261221

**OC-07 · báo cáo tại G2 · 94A đã được chủ dự án chọn ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là câu trả lời trực tiếp “94A” về quyền đính chính đơn giá đã phát sinh báo cáo. Ghi nhận trên main `834a93d` cùng thay đổi cục bộ.

- **Trước**. [93A](#oc07-q93-20261221) cho phép đính chính giá đã ghi sai theo nhóm, còn để mở ai được xác nhận và có cần người duyệt thứ hai. [SEC-07](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md) chỉ quy định quyền đính chính giờ và người thực hiện.
- **Sau**. Chủ phòng khám (OWNER) và Quản trị viên (ADMIN) mỗi người được tự thực hiện và xác nhận đính chính đơn giá theo 93A, kể cả khi chính người đó đã nhập giá sai. Không cần người thứ hai duyệt. Vẫn phải xem trước phạm vi và chênh lệch, ghi lý do, xác nhận và lưu đầy đủ lịch sử trước/sau, tài khoản, thời điểm. Chủ phòng khám có thể đối chiếu trong nhật ký. Chỉ có quyền điều phối, làm chuyên môn, xem báo cáo, xuất Excel hoặc sửa giờ/người thực hiện không cho phép đính chính giá. Giữ riêng quy trình điền giá còn thiếu theo [92A](#oc07-q92-20261221).
- **Đối chiếu ghi âm**. Bản 1 khoảng 02:35–02:54 trao đổi về thêm thủ thuật, gói và cấu hình. Bản 2 khoảng 04:06–04:25 nói về đơn giá và tổng hợp giá trị dịch vụ theo ngày. Hai đoạn chưa nêu ai được sửa giá hoặc xem số tiền. 94A là quyết định của chủ dự án.
- **Kiểm chứng hiện trạng**. Trên Windows ngày 21/12/2026, Vitest 4.1.12, chạy `node node_modules/vitest/vitest.mjs run tests/unit/identity.test.ts tests/unit/reporting.test.ts` đạt 10/10. [Kiểm thử quyền](../../tests/unit/identity.test.ts) đối chiếu 55 hành động hiện hành. [Kiểm thử báo cáo](../../tests/unit/reporting.test.ts) kiểm quyền đọc và xuất hiện có. Chưa có quyền đính chính đơn giá trong [ma trận](../../src/backend/domain/identity/permissions.ts). Cần kiểm riêng hai vai trò quản lý thực hiện độc lập, từ chối tài khoản chỉ có quyền nghiệp vụ, từ chối nếu mất quyền sau khi xem trước và lưu đúng người thao tác.
- **Câu 95 còn mở**. Phạm vi xem số tiền trong báo cáo giá trị dịch vụ theo [câu 75](#oc07-q75-20261221). Cả ba vai trò hiện tại có quyền đọc báo cáo vận hành và xuất ngày. [Màn hình hiện tại](../../src/frontend/src/features/reports/Tables.tsx) và [dữ liệu Excel ngày](../../src/backend/application/use-cases/reporting/daily-export.ts) chưa có cột đơn giá hay giá trị phân bổ. Không suy ra quyền xem số tiền từ quyền báo cáo hiện có. Giữ nguyên các cột Excel thực hiện ngày đã chốt.
- **Truy vết**. [SEC-02, SEC-03, SEC-07 và RPT-02](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md), [POS-01-S1/S2](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [hàng chờ G2 và các mục 1.3, 1.10, 6.8](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa duyệt G2, chưa thay đổi đặc tả, mã ứng dụng hoặc quyền tài khoản. Kiểm thử chức năng mới 94A **Not Run**.

## OC07-Q95-20261221

**OC-07 · báo cáo tại G2 · 95A đã được chủ dự án chọn ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là câu trả lời trực tiếp “95A” về quyền xem số tiền trong báo cáo giá trị dịch vụ và phần phân bổ theo nhân viên. Ghi nhận trên main `834a93d` cùng thay đổi cục bộ.

- **Trước**. [Câu 75](#oc07-q75-20261221) đã xác định nhu cầu báo cáo giá trị dịch vụ. [94A](#oc07-q94-20261221) chốt người được đính chính đơn giá. Phạm vi đọc số tiền còn mở. [Ma trận hiện hành](../../src/backend/domain/identity/permissions.ts) cấp quyền đọc báo cáo vận hành và xuất Excel thực hiện ngày cho cả ba vai trò tại quầy.
- **Sau**. Chỉ Chủ phòng khám (OWNER) và Quản trị viên (ADMIN) được xem số tiền trong báo cáo giá trị dịch vụ, gồm đơn giá, tổng giá trị và giá trị phân bổ theo từng nhân viên. Tài khoản chỉ làm nhiệm vụ điều phối, tiếp nhận, chuyên môn hay hồ sơ tiếp tục xem số lượng và thông tin vận hành trong phạm vi đã cấp. Không tự cho xem số tiền, kể cả phần phân bổ của chính mình. Không thêm cơ chế cấp riêng quyền đọc tiền cho tài khoản ngoài hai vai trò quản lý theo phương án 95B.
- **Phạm vi kiểm quyền**. Áp dụng [POS-01-S1/S2](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) theo quyền và phạm vi đang sử dụng. Máy chủ phải bảo vệ cả tổng hợp, chi tiết, dữ liệu trả về và tệp xuất. Quyền đọc báo cáo vận hành hoặc tải [Excel thực hiện ngày](../../src/backend/application/use-cases/reporting/daily-export.ts) không tự mở quyền xem tiền. Giữ nguyên cột Excel ngày. 95A không quyết định thêm định dạng xuất mới.
- **Đối chiếu hai bản ghi**. Bản 1 khoảng 03:32–04:08 nói về chuyển người mới sang bàn khám và sổ mang theo khi quay lại. Bản 2 khoảng 04:06–04:34 đề cập đơn giá, tổng hợp theo ngày và tiền công khám. Hai đoạn không nêu ai được xem số tiền. 95A là quyết định của chủ dự án.
- **Kiểm chứng hiện trạng**. Trên Windows ngày 21/12/2026, Vitest 4.1.12, chạy `node node_modules/vitest/vitest.mjs run tests/unit/identity.test.ts tests/unit/reporting.test.ts tests/unit/clinical-intake.test.ts tests/unit/clinical-use-cases.test.ts tests/unit/operational-kpis.test.ts` đạt 44/44. Đây là kiểm thử các luồng hiện có. Khi triển khai cần kiểm hai vai trò quản lý xem được giá trị, tài khoản điều phối chỉ thấy số lượng, không nhận số tiền qua yêu cầu trực tiếp, bộ lọc một người hoặc bản xuất và không còn thấy dữ liệu cũ sau khi đổi phạm vi.
- **Câu 96 còn mở**. Bản 2 khoảng 04:23–04:34 nhắc cụ thể tiền công khám. [POS-02-S2 và POS-03-S1/S2](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) phân biệt khám thực tế, tiếp tục theo sổ và bổ sung vào lần khám cũ. [Bảng khám đầu](../../src/backend/infrastructure/database/migrations/030_intake_diagnoses.sql) và [truy vấn KPI](../../src/backend/infrastructure/repositories/clinical/metrics.ts) có mốc khám riêng. Cần chốt có tính công khám thành khoản riêng trong giá trị dịch vụ ngoài thủ thuật hay không. Chưa suy ra biểu giá hay mở nghiệp vụ thu tiền.
- **Truy vết**. [SEC-02, RPT-01 và RPT-02](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md), [hàng chờ G2 và các mục 1.3, 1.10, 6.8](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa duyệt G2, chưa thay đổi đặc tả, mã ứng dụng hoặc quyền tài khoản. Kiểm thử chức năng mới 95A **Not Run**.

## OC07-Q96-20261221

**OC-07 · báo cáo tại G2 · 96A đã được chủ dự án chọn ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là câu trả lời trực tiếp “96A” về công khám như một dịch vụ riêng. Ghi nhận trên main `834a93d` cùng thay đổi cục bộ.

- **Trước**. [Câu 75](#oc07-q75-20261221) đã xác định giá trị các thủ thuật thực hiện. [Câu 95](#oc07-q95-20261221) còn để mở việc tính giá trị công khám.
- **Sau**. Cho phép Chủ phòng khám hoặc Quản trị viên cấu hình đơn giá công khám. Báo cáo hiển thị riêng công khám và thủ thuật, cộng công khám đủ điều kiện vào tổng giá trị dịch vụ đúng một lần theo lần khám thực tế. Dùng dữ liệu khám đã ghi nhận, không yêu cầu nhập tiền mỗi lượt. Giữ quyền xem tiền theo [95A](#oc07-q95-20261221). Đây là giá trị dịch vụ, không xác nhận bệnh nhân đã thanh toán.
- **Tránh tính trùng**. Chờ khám, giao bàn, lưu nháp, xác minh chỉ định ngoài theo [63A](#oc07-q63-20261221), đối chiếu sổ để tiếp tục chỉ định cũ và bổ sung dữ kiện vào lần khám cũ đều không tự phát sinh công khám. Không cộng riêng lần nữa nếu giá gói đã bao gồm công khám. Không tạo thủ thuật điều trị giả để ghi công khám. Giữ nguyên số buổi và tệp Excel thực hiện ngày.
- **Đối chiếu hai bản ghi**. Bản 1 khoảng 03:32–04:07 đề cập chuyển bệnh nhân mới sang bàn khám và mang sổ khi quay lại. Bản 2 khoảng 00:14–00:51 phân biệt khâu khám, thủ thuật và hoàn thiện hồ sơ trước ra viện, khoảng 04:16–04:35 nhắc đơn giá, tổng hợp theo ngày và tiền công khám. Hai đoạn sau chưa xác định mốc tính khi còn thiếu thông tin chỉ định. Quy tắc 96A do chủ dự án chốt.
- **Kiểm chứng hiện trạng**. Windows ngày 21/12/2026, Vitest 4.1.12, chạy `node node_modules/vitest/vitest.mjs run tests/unit/clinical-intake.test.ts tests/unit/clinical-use-cases.test.ts tests/unit/reporting.test.ts tests/unit/operational-kpis.test.ts` đạt 39/39. Đối chiếu số học trên dữ liệu giả, một lần khám riêng 50.000 đồng cộng ba lần thủ thuật hoàn thành giá 80.000 đồng mỗi lần được 290.000 đồng. Hai lượt quay lại chỉ đối chiếu sổ không cộng thêm công khám. Chưa thấy trường đơn giá công khám trong phần mã đã rà.
- **Câu 97 còn mở**. [Kết thúc khám khi thiếu thông tin chỉ định](../../src/backend/application/use-cases/examinations/initial-exams.ts) và [ghi nhận kết quả khám](../../src/backend/infrastructure/repositories/clinical/desk.ts) cho phép lưu giờ kết thúc khám thực tế và chuyển lượt sang chờ bổ sung. Nếu đã biết đơn giá và công khám tính riêng, cần chốt có cộng giá trị ngay khi bác sĩ xác nhận kết thúc khám hay chờ bổ sung đủ chỉ định. Giữ nguyên điều kiện xếp giường trong cả hai trường hợp.
- **Truy vết**. [INT-03-S8/S9](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md), [POS-02-S2 và POS-03-S1/S2](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [RPT-01 và RPT-02](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md), [hàng chờ G2 và mục 1.8, 1.10, 6.8](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa duyệt G2, chưa sửa đặc tả hoặc mã ứng dụng. Kiểm thử tính công khám **Not Run**.

## OC07-Q97-20261221

**OC-07 · báo cáo tại G2 · 97A đã được chủ dự án chọn ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là câu trả lời trực tiếp “97A” về ghi nhận công khám khi bác sĩ xác nhận kết thúc khám thực tế. Ghi nhận trên main `834a93d` cùng thay đổi cục bộ.

- **Trước**. [96A](#oc07-q96-20261221) tính riêng công khám khi đủ điều kiện và tránh cộng trùng với giá đã bao gồm công khám. Còn để mở thời điểm ghi nhận khi kết thúc khám mà thiếu dữ kiện chỉ định.
- **Sau**. Khi công khám tính riêng và có đơn giá hợp lệ, tự động ghi nhận giá trị đúng một lần cho lần khám thực tế ngay khi bác sĩ có thẩm quyền xác nhận kết thúc và lưu kết quả. Không chờ nhập đủ gói, số buổi, xếp giường hay bắt đầu điều trị. Bệnh nhân không tiếp tục điều trị vẫn được tính công khám đã hoàn thành. Không thêm nút xác nhận tiền. Chờ khám, khám dở, lưu nháp, đối chiếu sổ và chỉ xác minh chỉ định ngoài không phát sinh công khám. Bổ sung vào kết quả cũ hoặc gửi lại xác nhận không sinh thêm lần tính. Giữ quyền xem giá trị theo [95A](#oc07-q95-20261221) và điều kiện xếp giường theo [06C](#oc07-q06-20261220).
- **Đối chiếu hai bản ghi**. Bản 1 khoảng 02:34–02:53 nói về thủ thuật, gói điều trị có sẵn và cấu hình, khoảng 03:32–03:50 nhắc chuyển bệnh nhân mới đến bàn khám. Bản 2 khoảng 04:06–04:34 đề cập đơn giá từng thủ thuật, tổng hợp theo ngày và tiền công khám. Hai nguồn chưa xác định mốc tính khi chỉ định còn thiếu hay cách tính giá theo gói. 97A là quyết định của chủ dự án.
- **Hiện trạng và ca kiểm đề nghị**. [Kết thúc khám](../../src/backend/application/use-cases/examinations/initial-exams.ts) cho phép chuyển lượt sang chờ bổ sung và [ghi giờ kết thúc cùng kết quả](../../src/backend/infrastructure/repositories/clinical/desk.ts). Ví dụ giả, 08:15 bác sĩ xác nhận đã khám xong, còn thiếu tổng buổi. Công khám tính riêng 50.000 đồng được ghi nhận lúc 08:15. Đến 08:30 bổ sung tổng buổi, giá trị công khám vẫn là 50.000 đồng, chỉ xếp giường nếu đủ điều kiện. Nếu chỉ có bản nháp thì chưa ghi nhận.
- **Kiểm chứng**. Windows ngày 21/12/2026, Vitest 4.1.12, chạy `node node_modules/vitest/vitest.mjs run tests/unit/catalog-domain.test.ts tests/unit/clinical-intake.test.ts tests/unit/clinical-use-cases.test.ts tests/unit/reporting.test.ts tests/unit/operational-kpis.test.ts` đạt 47/47 cho luồng hiện có. Chưa có bằng chứng chạy chức năng tính công khám.
- **Câu 98 còn mở**. [Danh mục gói](../../src/backend/infrastructure/database/migrations/010_resources_catalog.sql) lưu phiên bản, số buổi mặc định, các thủ thuật và thứ tự. [Chỉ định](../../src/backend/application/use-cases/treatments/orders.ts) có thể được bổ sung sau khi khám. Cần xác minh gói thực tế chỉ dùng để chọn nhanh thủ thuật hay có quy tắc giá bao gồm công khám. Không tự suy ra đã tính công khám từ việc chọn gói. Giữ nguyên nguyên tắc tránh tính trùng của 96A.
- **Truy vết**. [INT-03-S8/S9](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md), [CAT-04](../../openspec/changes/define-core-clinical-resources-and-catalog/specs/clinical-resources-and-catalog/spec.md), [POS-02-S2 và POS-03-S1/S2](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [hàng chờ G2 và mục 1.8, 1.10, 6.8](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa duyệt G2, chưa thay đổi đặc tả hoặc mã ứng dụng. Kiểm thử chức năng mới 97A **Not Run**.

## OC07-Q98-20261221

**OC-07 · báo cáo tại G2 · 98A đã được chủ dự án chọn ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là trả lời trực tiếp “98A — Gói chỉ dùng để chọn nhanh thủ thuật”. Ghi nhận trên main `834a93d` cùng thay đổi cục bộ.

- **Trước**. [96A](#oc07-q96-20261221) dự liệu tránh cộng trùng nếu có gói đã gồm công khám. [97A](#oc07-q97-20261221) ghi nhận công khám ngay khi bác sĩ xác nhận kết thúc khám thực tế, kể cả khi chưa rõ gói. Câu 98 xác định vai trò của gói trong cách tính giá trị.
- **Sau**. Trong phạm vi tính giá, gói là mẫu chọn nhanh các thủ thuật. Không đặt đơn giá riêng cho gói, không có gói bao gồm công khám. Chọn, bổ sung hoặc đổi gói không phát sinh giá trị, không cộng lại hoặc trừ công khám đã ghi nhận. Điều kiện về gói đã gồm công khám ở 96A không áp dụng trong phạm vi 98A. Tính công khám riêng theo 97A và từng lần thực hiện thủ thuật hoàn thành theo [75](#oc07-q75-20261221), [76A](#oc07-q76-20261221) và [90A](#oc07-q90-20261221). Giữ quy tắc về thiếu giá, phân bổ và quyền xem tiền.
- **Phạm vi**. Giữ số buổi mặc định, thành phần, thứ tự, quy tắc thực hiện đồng thời và phiên bản của [gói điều trị](../../src/backend/infrastructure/database/migrations/010_resources_catalog.sql). Không thay đổi chỉ định, điều kiện xếp lịch hay quyền thay đổi thủ thuật. Không bổ sung nghiệp vụ thu tiền.
- **Đối chiếu ghi âm**. Bản 1 khoảng 02:34–02:53 nói về thủ thuật, gói điều trị có sẵn và cấu hình. Bản 2 khoảng 04:06–04:34 nhắc đơn giá từng thủ thuật, tổng hợp theo ngày và tiền công khám. Các đoạn này chưa nêu giá trọn gói hoặc yêu cầu tệp Excel riêng cho giá trị dịch vụ. 98A là lựa chọn của chủ dự án.
- **Ca nghiệm thu đề nghị**. Ví dụ giả có công khám 50.000 đồng, Điện châm 80.000 đồng, Xoa bóp 70.000 đồng. Bác sĩ xác nhận kết thúc khám rồi mới bổ sung gói, tổng vẫn 50.000 đồng cho đến khi có thủ thuật hoàn thành. Nếu chỉ Điện châm hoàn thành và Xoa bóp dở dang thì tổng là 130.000 đồng. Nếu hoàn thành cả hai thì tổng là 200.000 đồng. Lượt quay lại không khám, hoàn thành cả hai thì tổng riêng của lượt đó là 150.000 đồng.
- **Kiểm chứng hiện trạng**. Windows ngày 21/12/2026, Vitest 4.1.12, chạy `node node_modules/vitest/vitest.mjs run tests/unit/catalog-domain.test.ts tests/unit/clinical-intake.test.ts tests/unit/clinical-use-cases.test.ts tests/unit/reporting.test.ts tests/unit/operational-kpis.test.ts tests/unit/scheduling.test.ts` đạt 59/59. Các số tiền trên được kiểm tra bằng phép tính độc lập. Kiểm thử tính giá trong ứng dụng **Not Run**.
- **Còn mở**. [95A](#oc07-q95-20261221) giới hạn quyền xem tiền cho Chủ phòng khám và Quản trị viên. Câu 99 xét nhu cầu xuất Excel riêng cho báo cáo giá trị dịch vụ. Giữ nguyên cột và quyền hiện hành của [Excel thực hiện ngày](../../src/backend/application/use-cases/reporting/daily-export.ts).
- **Truy vết**. [CAT-04](../../openspec/changes/define-core-clinical-resources-and-catalog/specs/clinical-resources-and-catalog/spec.md), [POS-02 và POS-03](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [RPT-01 và RPT-02](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md), [hàng chờ G2 và mục 1.8, 1.10, 6.8](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa duyệt G2, chưa thay đổi đặc tả hoặc mã ứng dụng.

## OC07-Q99-20261221

**OC-07 · báo cáo tại G2 · 99A đã được chủ dự án chọn ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là trả lời trực tiếp “99A — Dashboard trực quan và xuất Excel riêng”. Ghi nhận trên main `834a93d` cùng thay đổi cục bộ.

- **Trước**. [95A](#oc07-q95-20261221) giới hạn quyền xem tiền. [97A](#oc07-q97-20261221) và [98A](#oc07-q98-20261221) tách công khám và giá trị từng thủ thuật. Cách xem và xuất báo cáo giá trị dịch vụ còn mở.
- **Sau**. Chủ phòng khám và Quản trị viên xem Dashboard trực quan và xuất tệp Excel (.xlsx) riêng cho kỳ đã chọn theo ngày, khoảng ngày, tháng, quý hoặc năm. Giữ nguyên Excel thực hiện ngày và báo cáo KPI vận hành. Áp dụng 95A cả khi xem, gọi API và tải tệp. Không cấp quyền xem tiền chỉ vì có quyền xuất báo cáo ngày.
- **Bảy trang tính**. **Tổng quan** trình bày tổng giá trị đã xác định, công khám, giá trị thủ thuật và số lần thiếu đơn giá. Sáu trang còn lại gồm **Theo ngày**, **Theo thủ thuật**, **Theo nhân viên**, **Chi tiết thực hiện**, **Thiếu đơn giá** và **Lịch sử điều chỉnh**. Hạn chế thông tin nhận diện bệnh nhân ở các trang tổng hợp. Các số tiền phản ánh giá trị dịch vụ thực hiện, không suy ra tiền đã thu hoặc lương.
- **Đối chiếu ghi âm**. Bản 1 khoảng 02:34–02:53 đề cập thủ thuật, gói và cấu hình. Bản 2 khoảng 01:52–02:10 đề cập người thực hiện xác nhận hoàn thành, khoảng 04:06–04:25 nhắc đơn giá thủ thuật và tổng theo ngày. Các đoạn này chưa xác định cấu trúc tệp hay cách tách dòng khi nhiều người cùng thực hiện. 99A là quyết định của chủ dự án.
- **Ca nghiệm thu đề nghị**. Cùng kỳ và cùng dữ liệu, tổng trên Dashboard phải khớp tệp. Theo chế độ chia đều của [câu 78](#oc07-q78-20261221), An và Bình cùng thực hiện Điện châm 80.000 đồng, An thực hiện thêm Xoa bóp 70.000 đồng. Có hai lần thực hiện, An được phân bổ 110.000 đồng, Bình 40.000 đồng, tổng 150.000 đồng. Lặp toàn bộ giá trị Điện châm cho từng người rồi cộng sẽ sai thành 230.000 đồng. Kiểm thêm phần [Chưa phân bổ](#oc07-q81-20261221), phân biệt [thiếu giá](#oc07-q91-20261221) với giá 0 và kiểm từ chối truy cập trực tiếp ngoài quyền.
- **Kiểm chứng hiện trạng**. [Báo cáo ngày](../../src/backend/application/use-cases/reporting/daily-export.ts) đếm riêng số lần thực hiện và số dòng theo người. [Bộ xuất Excel](../../src/backend/infrastructure/excel/daily-workbook.ts) và [quyền hiện hành](../../src/backend/domain/identity/permissions.ts) phục vụ báo cáo vận hành. Windows ngày 21/12/2026, Vitest 4.1.12, chạy `node node_modules/vitest/vitest.mjs run tests/unit/identity.test.ts tests/unit/reporting.test.ts tests/unit/operational-kpis.test.ts` đạt 13/13. Ví dụ trên được tính độc lập. Kiểm thử Dashboard và Excel giá trị dịch vụ **Not Run**.
- **Câu 100 còn mở**. Trong trang Chi tiết thực hiện của tệp mới, chọn một dòng cho mỗi lần thực hiện hay tách dòng theo người tham gia và phần giá trị được phân bổ. Giữ nguyên quy tắc của Excel thực hiện ngày.
- **Truy vết**. [SEC-02, RPT-01 và RPT-02-S1](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md), [POS-01-S2 và POS-04-S1](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [hàng chờ G2 và các mục 1.3, 1.10, 6.8](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa duyệt G2, chưa thay đổi đặc tả hoặc mã ứng dụng.

## OC07-Q100-20261221

**OC-07 · báo cáo tại G2 · 100A đã được chủ dự án chọn ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là trả lời trực tiếp “100A — Một dòng cho mỗi lần thực hiện”. Ghi nhận trên main `834a93d` cùng thay đổi cục bộ.

- **Trước**. [99A](#oc07-q99-20261221) chốt Dashboard và tệp Excel giá trị dịch vụ có bảy trang tính. Cách thể hiện một lần có nhiều người tham gia trong trang Chi tiết thực hiện còn mở.
- **Sau**. Trong **Chi tiết thực hiện** của tệp mới, mỗi lần thực hiện đủ điều kiện có đúng một dòng theo mã lần thực hiện. Liệt kê những người thực tế tham gia trên cùng dòng, mỗi người một lần dù làm nhiều giai đoạn. Ghi giá trị của lần đó một lần. Hai lần riêng biệt của cùng bệnh nhân, cùng thủ thuật vẫn là hai dòng. Giữ [quy tắc hoàn thành](#oc07-q76-20261221), [thiếu đơn giá](#oc07-q91-20261221) và [công khám](#oc07-q97-20261221).
- **Phạm vi**. Trang Theo nhân viên tiếp tục thể hiện phần phân bổ theo [câu 78](#oc07-q78-20261221), [81A](#oc07-q81-20261221) và [89A](#oc07-q89-20261221). Giữ [95A](#oc07-q95-20261221) về quyền xem tiền. Excel vận hành ngày vẫn có một dòng cho mỗi cặp lần thực hiện và nhân viên theo RPT-02-S1.
- **Đối chiếu ghi âm**. Bản 1 khoảng 02:34–02:55 nói về cấu hình thủ thuật và gói. Bản 2 khoảng 04:07–04:27 đề cập đơn giá, số lần và tổng giá trị trong ngày. Hai đoạn chưa quy định cách tách dòng hay cách nhắc xuất lại sau khi sửa giá. 100A là lựa chọn của chủ dự án.
- **Ca nghiệm thu đề nghị**. X1 Điện châm 80.000 đồng do An và Bình thực hiện, An tham gia hai giai đoạn. X2 Xoa bóp 70.000 đồng do An thực hiện. Excel ngày có ba dòng theo người. Chi tiết thực hiện có hai dòng, tổng 150.000 đồng. Nếu có thêm X3 là lần Điện châm khác của cùng bệnh nhân giá 80.000 đồng thì có ba dòng chi tiết, tổng 230.000 đồng.
- **Kiểm chứng hiện trạng**. [Báo cáo ngày](../../src/backend/application/use-cases/reporting/daily-export.ts) đếm mã lần thực hiện riêng với số dòng. [Xác nhận lưu](../../src/backend/application/use-cases/reporting/confirm-save.ts) và RPT-04 xử lý tệp vận hành ngày. Windows ngày 21/12/2026, Vitest 4.1.12, chạy `node node_modules/vitest/vitest.mjs run tests/unit/reporting.test.ts tests/unit/operational-kpis.test.ts tests/unit/identity.test.ts` đạt 13/13. Đã đối chiếu ví dụ bằng phép tính độc lập trên dữ liệu giả. Kiểm thử tệp giá trị dịch vụ mới **Not Run**.
- **Câu 101 còn mở**. Sau [bổ sung giá](#oc07-q92-20261221) hoặc [đính chính giá](#oc07-q93-20261221) làm thay đổi số liệu của kỳ đã xuất, có cần nhắc người có quyền xuất lại báo cáo giá trị dịch vụ không? Giữ nguyên tệp đã giao. Sửa riêng đơn giá không thay đổi dữ liệu của Excel vận hành ngày.
- **Truy vết**. [RPT-02-S1 và RPT-04-S1–S5](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md), [POS-01-S2 và POS-04-S1](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [hàng chờ G2 và các mục 1.8, 1.10, 6.8](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa duyệt G2, chưa thay đổi đặc tả hoặc mã ứng dụng.

## OC07-Q101-20261221

**OC-07 · báo cáo tại G2 · 101A đã được chủ dự án chọn ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là trả lời trực tiếp “101A — Tự động đánh dấu báo cáo cần xuất lại”. Ghi nhận trên main `834a93d` cùng thay đổi cục bộ.

- **Trước**. [92A](#oc07-q92-20261221) và [93A](#oc07-q93-20261221) cho phép bổ sung hoặc đính chính đơn giá. [99A](#oc07-q99-20261221) và [100A](#oc07-q100-20261221) quy định tệp giá trị dịch vụ riêng. RPT-04 hiện theo dõi Excel vận hành ngày sau đính chính giờ hoặc người thực hiện.
- **Sau**. Khi đã xác nhận bổ sung hay đính chính đơn giá làm thay đổi số liệu của kỳ đã xuất, tự đánh dấu kỳ báo cáo giá trị dịch vụ đó cần xuất lại. Theo [95A](#oc07-q95-20261221), chỉ Chủ phòng khám và Quản trị viên thấy nhắc tại trang báo cáo, kèm kỳ, mức chênh lệch, số lần bị ảnh hưởng và thao tác xem thay đổi hoặc xuất lại. Giữ nguyên tệp đã giao. Không hiện hộp thoại làm gián đoạn công việc, ép xuất ngay hoặc yêu cầu thêm lý do khi xuất lại. Giữ quy tắc xác nhận và lý do khi sửa giá theo [94A](#oc07-q94-20261221).
- **Phạm vi và điều kiện gỡ nhắc**. Theo dõi riêng từng kỳ bị ảnh hưởng. Chỉ gỡ nhắc của kỳ tương ứng khi người có quyền đã lưu thành công bản đầy đủ có thay đổi mới nhất. Xem trước, hủy, lưu lỗi, xuất thiếu hoặc xác nhận một bản đã cũ đều giữ nhắc. Sửa riêng giá không làm phát sinh nhắc Excel vận hành ngày. Đổi bảng giá cho tương lai không làm thay đổi các lần đã thực hiện theo [90A](#oc07-q90-20261221).
- **Ca nghiệm thu đề nghị**. Đã lưu báo cáo giá trị ngày 19/11, ngày 20/11 và cả tháng 11. Sửa giá 10 lần thực hiện ngày 20/11 từ 80.000 xuống 70.000 đồng làm giá trị giảm 100.000 đồng. Cả kỳ ngày 20/11 và kỳ tháng 11 đều cần xuất lại. Ngày 19/11 và Excel vận hành ngày 20/11 không bị ảnh hưởng. Lưu lại trọn ngày 20/11 chỉ gỡ nhắc ngày đó, vẫn giữ nhắc tháng 11.
- **Đối chiếu ghi âm**. Bản 1 khoảng 03:32–03:53 mô tả chuyển người bệnh mới sang bàn khám. Bản 2 khoảng 01:06–01:25 đề cập nhân viên hồ sơ và bác sĩ làm việc riêng, khoảng 04:20–04:34 nhắc tổng giá trị theo ngày và tiền công khám. Các đoạn này chưa quy định việc nhắc xuất lại hay cách thể hiện công khám theo bác sĩ. 101A là lựa chọn của chủ dự án.
- **Kiểm chứng hiện trạng**. [Xác nhận lưu báo cáo ngày](../../src/backend/application/use-cases/reporting/confirm-save.ts) kiểm phiên, phạm vi, phiên bản đính chính và xác nhận lưu. [Kiểm thử báo cáo](../../tests/unit/reporting.test.ts) có ca RPT-04 cho bản cũ và xác nhận lặp. Windows ngày 21/12/2026, Vitest 4.1.12, chạy `node node_modules/vitest/vitest.mjs run tests/unit/reporting.test.ts tests/unit/operational-kpis.test.ts tests/unit/identity.test.ts tests/unit/clinical-use-cases.test.ts tests/unit/clinical-intake.test.ts` đạt 44/44. Đã đối chiếu số học và các kỳ giao nhau độc lập trên dữ liệu giả. Kiểm thử ứng dụng cho nhắc xuất lại tệp giá trị dịch vụ theo kỳ **Not Run**.
- **Câu 102 còn mở**. [96A](#oc07-q96-20261221) và [97A](#oc07-q97-20261221) tính công khám một lần vào tổng phòng khám. [Dữ liệu khám](../../src/backend/infrastructure/database/migrations/030_intake_diagnoses.sql) có trường `examiner_employee_id`. Cần chốt trang Theo nhân viên có cộng công khám cho người trực tiếp khám hay để khoản này riêng ở cấp phòng khám. Không suy ra lương hay quyền xem tiền.
- **Truy vết**. [RPT-04-S1–S5](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md), [POS-01-S2 và POS-03-S1–S3](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [hàng chờ G2 và mục 1.10, 6.8](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa duyệt G2, chưa thay đổi đặc tả hoặc mã ứng dụng.

## OC07-Q102-20261221

**OC-07 · báo cáo tại G2 · 102A đã được chủ dự án chọn ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là trả lời trực tiếp “102A — Tính công khám cho bác sĩ trực tiếp khám”. Ghi nhận trên main `834a93d` cùng thay đổi cục bộ.

- **Trước**. [96A](#oc07-q96-20261221) và [97A](#oc07-q97-20261221) quy định công khám được tính riêng một lần vào tổng phòng khám khi đủ điều kiện. [99A](#oc07-q99-20261221) chưa xác định cách thể hiện công khám trong phần Theo nhân viên.
- **Sau**. Khi một bác sĩ trực tiếp khám, tự ghi toàn bộ giá trị công khám đủ điều kiện cho bác sĩ đó trong báo cáo Theo nhân viên trên Dashboard và Excel. Hiển thị riêng Công khám, Thủ thuật và Tổng giá trị. Bác sĩ thực hiện thêm thủ thuật được ghi nhận cả công khám lẫn phần giá trị thủ thuật thuộc về mình theo [câu 78](#oc07-q78-20261221). Không yêu cầu nhập tiền hoặc chọn lại người khám. Phân bổ theo người không làm tăng tổng phòng khám và không tạo thêm dòng lần khám trong [Chi tiết thực hiện](#oc07-q100-20261221).
- **Ranh giới**. Theo [06C](#oc07-q06-20261220) và [07A](#oc07-q07-20261220), ghi riêng người trực tiếp khám, người hỗ trợ nhập và người xác nhận. Chỉ nhập nháp, xác nhận hoặc hoàn thiện hồ sơ không làm phát sinh phần công khám cho người đó. Giữ quyền xem tiền của [95A](#oc07-q95-20261221). Giá trị dịch vụ không xác định tiền lương, hoa hồng hay tiền đã thu.
- **Đối chiếu ghi âm**. Bản 1 khoảng 03:35–03:54 mô tả chuyển lượt khám đầu sang bàn khám. Bản 2 khoảng 01:07–01:27 phân biệt người làm hồ sơ với bác sĩ ở phòng khám, khoảng 04:12–04:34 nhắc đơn giá và công khám. Các đoạn này chưa chỉ định cách phân bổ công khám theo bác sĩ hoặc khi bàn giao. 102A là lựa chọn của chủ dự án.
- **Ca nghiệm thu đề nghị**. Một bác sĩ trực tiếp khám giá 50.000 đồng và tự thực hiện trọn thủ thuật 80.000 đồng. Một kỹ thuật viên thực hiện riêng thủ thuật 70.000 đồng. Nhân viên hồ sơ chỉ hỗ trợ nhập nháp. Báo cáo ghi bác sĩ 130.000 đồng, kỹ thuật viên 70.000 đồng, người nhập nháp không nhận phần công khám. Tổng phòng khám là 200.000 đồng. Gửi lại xác nhận hoặc bổ sung kết quả cũ vẫn giữ một lần công khám.
- **Kiểm chứng hiện trạng**. [Bảng khám](../../src/backend/infrastructure/database/migrations/030_intake_diagnoses.sql) tách `examiner_employee_id` khỏi `confirmed_by_user_id`. [Luồng khám](../../src/backend/application/use-cases/examinations/initial-exams.ts) và [kho dữ liệu](../../src/backend/infrastructure/repositories/clinical/desk.ts) lưu một người khám và tài khoản xác nhận riêng. Windows ngày 21/12/2026, Vitest 4.1.12, chạy `node node_modules/vitest/vitest.mjs run tests/unit/clinical-use-cases.test.ts tests/unit/clinical-intake.test.ts tests/unit/identity.test.ts tests/unit/reporting.test.ts tests/unit/operational-kpis.test.ts` đạt 44/44. Ví dụ tính độc lập trên dữ liệu giả. Kiểm thử ứng dụng cho phân bổ công khám **Not Run**.
- **Câu 103 còn mở**. Hai bác sĩ đều trực tiếp khám cùng một lượt trước và sau bàn giao hợp lệ. POS-03-S3 quy định quyền gửi kết quả sau bàn giao. [80A](#oc07-q80-20261221) chỉ quy định cách chọn người chính trong công đoạn chính của thủ thuật. Cần chốt cách phân bổ một khoản công khám giữa hai bác sĩ. Giữ nguyên một lần khám và lịch sử người thực hiện.
- **Truy vết**. [POS-01-S2 và POS-03-S1–S3](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [INT-03](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md), [hàng chờ G2 và mục 1.3, 1.8, 1.10, 6.8](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa duyệt G2, chưa thay đổi đặc tả hoặc mã ứng dụng.

## OC07-Q103-20261221

**OC-07 · báo cáo tại G2 · 103A đã được chủ dự án chọn ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là trả lời trực tiếp “103A — Tính cho bác sĩ trực tiếp hoàn tất khám”. Ghi nhận trên main `834a93d` cùng thay đổi cục bộ.

- **Trước**. [102A](#oc07-q102-20261221) ghi công khám cho bác sĩ trực tiếp khám. POS-03-S3 từ chối kết quả gửi theo phân công cũ sau bàn giao. Còn thiếu quy tắc phân bổ khi hai bác sĩ đều trực tiếp khám trong cùng một lượt.
- **Sau**. Khi bàn giao hợp lệ giữa chừng, tự ghi 100% giá trị công khám đủ điều kiện cho bác sĩ thực sự tiếp tục và hoàn tất lượt khám. Giữ lịch sử tham gia của các bác sĩ trước đó. Không chia theo người, so thời lượng hay yêu cầu chọn người nhận công khám. [Câu 78](#oc07-q78-20261221) và [80A](#oc07-q80-20261221) vẫn áp dụng riêng cho thủ thuật.
- **Phạm vi**. Giữ điều kiện ghi nhận một lần theo [97A](#oc07-q97-20261221), một dòng theo [100A](#oc07-q100-20261221) và quyền xem tiền theo [95A](#oc07-q95-20261221). Chỉ nhận phân công, nhập hộ, ký hành chính hoặc bổ sung hồ sơ sau khi khám xong không chuyển phần giá trị sang người đó. Phân biệt người khám, người nhập và người xác nhận theo [06C](#oc07-q06-20261220). Quy tắc này không cấp thêm quyền xác nhận chuyên môn.
- **Ca nghiệm thu đề nghị**. Minh khám từ 08:00 đến 08:10, bàn giao hợp lệ cho Lan. Lan trực tiếp khám tiếp và hoàn tất lúc 08:15. Với đơn giá 50.000 đồng, báo cáo ghi Lan 50.000 đồng, Minh 0 đồng cho lượt này, tổng phòng khám 50.000 đồng. Gửi lại kết quả không cộng lần hai. Nếu Minh đã thực sự hoàn tất khám và Lan chỉ bổ sung hồ sơ, giữ công khám của Minh.
- **Đối chiếu ghi âm**. Bản 1 khoảng 03:35–03:55 nói về chuyển người bệnh sang bàn khám. Bản 2 khoảng 04:13–04:34 nhắc đơn giá và công khám. Các đoạn này chưa phân định công khám sau bàn giao. 103A là quyết định của chủ dự án.
- **Kiểm chứng hiện trạng**. [Bảng khám](../../src/backend/infrastructure/database/migrations/030_intake_diagnoses.sql) và [kho dữ liệu](../../src/backend/infrastructure/repositories/clinical/desk.ts) tách người khám lúc bắt đầu khỏi tài khoản xác nhận. [Luồng kết thúc khám](../../src/backend/application/use-cases/examinations/initial-exams.ts) dùng người khám của lượt đang chạy. Riêng chữ ký hay tài khoản xác nhận chưa chứng minh ai đã trực tiếp hoàn tất sau bàn giao. Windows ngày 21/12/2026, Vitest 4.1.12, chạy `node node_modules/vitest/vitest.mjs run tests/unit/clinical-use-cases.test.ts tests/unit/clinical-intake.test.ts tests/unit/identity.test.ts tests/unit/reporting.test.ts tests/unit/operational-kpis.test.ts` đạt 44/44. Kiểm thử ứng dụng cho phân bổ công khám sau bàn giao **Not Run**.
- **Câu 104 còn mở**. [Hàng chờ G2](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) còn nội dung tùy chỉnh quy trình. Bản 1 khoảng 02:34–02:55 đề cập cấu hình thủ thuật, gói và giới hạn. Bản 2 khoảng 02:06–02:46 đề cập bật, tắt bước để thích ứng với phòng khám khác. Cần chốt phạm vi tùy chỉnh các bước hỗ trợ trong OC-07. Chưa duyệt tắt bước cụ thể. Giữ các kiểm tra chuyên môn, phân quyền và xác nhận bắt buộc.
- **Truy vết**. [POS-01-S2 và POS-03-S1–S3](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [INT-03](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md), [mục 1.3, 1.8, 1.10 và 6.8](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa duyệt G2, chưa thay đổi đặc tả hoặc mã ứng dụng.

## OC07-Q104-20261221

**OC-07 · cấu hình quy trình tại G2 · 104A đã được chủ dự án chọn ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là trả lời trực tiếp “104A — Cấu hình bật/tắt từng chức năng được phép”. Ghi nhận trên main `834a93d` cùng thay đổi cục bộ.

- **Trước**. [Câu 103](#oc07-q103-20261221) và [hàng chờ G2](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) để mở phạm vi tùy chỉnh quy trình cho từng phòng khám.
- **Sau**. Chủ phòng khám (OWNER) và Quản trị viên (ADMIN) được bật hoặc tắt từng chức năng hỗ trợ trong danh sách được duyệt cho phòng khám tại phần Cấu hình quy trình. Khi tắt, ẩn các thao tác tương ứng, giữ lịch sử và bảo toàn dữ liệu đang xử lý. Lựa chọn này chưa duyệt danh sách chức năng, trạng thái mặc định hay quan hệ phụ thuộc. Sáu chức năng trong bảng minh họa câu 104 chỉ là ví dụ.
- **Ranh giới**. Bật chức năng không tự cấp quyền cho tài khoản. Giữ kiểm tra quyền, năng lực, trùng lịch, xác nhận chuyên môn và nhật ký. Không dùng cấu hình để vượt kiểm tra bắt buộc. Việc cho phép bỏ một bước chuyên môn cần người phụ trách chuyên môn xác nhận theo G2. Tận dụng quy tắc theo dữ liệu và quyền hiện có khi chúng đã đáp ứng nhu cầu. Giữ riêng [04A](#oc07-q04-20261220) về Điều phối viên bật hoặc tắt nhận việc của từng nhân viên trong ca.
- **Đối chiếu hai bản ghi**. Bản 1 khoảng 02:34–02:55 nói về cấu hình thủ thuật, gói và giới hạn. Bản 2 khoảng 02:06–02:46 đề cập bật, tắt bớt bước để áp dụng cho phòng khám khác. Hai đoạn chưa quy định danh sách được tắt hoặc cách chuyển tiếp việc đang dở. 104A là quyết định của chủ dự án.
- **Ca nghiệm thu đề nghị**. Với chức năng hỗ trợ đã được duyệt và không có việc dở, sau khi tắt, các trạm ẩn thao tác tạo mới và máy chủ bác lệnh tạo mới từ màn hình cũ. Lịch sử vẫn còn. Bật lại không mở quyền cho tài khoản chưa được cấp. Người chỉ có quyền điều phối không thể đổi cấu hình toàn phòng khám.
- **Kiểm chứng hiện trạng**. [Kiểm quyền tài khoản](../../src/backend/domain/identity/permissions.ts) và [luồng nhập lịch sử](../../src/backend/application/use-cases/patients/history-import.ts) đang kiểm quyền theo thao tác. Windows ngày 21/12/2026, Vitest 4.1.12, chạy `node node_modules/vitest/vitest.mjs run tests/unit/identity.test.ts tests/unit/clinical-use-cases.test.ts tests/unit/clinical-intake.test.ts tests/unit/history-import.test.ts` đạt 40/40. Kiểm thử ứng dụng cho cấu hình bật/tắt toàn phòng khám và chuyển tiếp giữa các trạm **Not Run**.
- **Câu 105 còn mở**. Khi có việc dở, chặn tạo việc mới ngay và cho người còn quyền hoàn tất việc đã nhận, hay chỉ cho phép tắt sau khi xử lý hết việc dở? Ví dụ giả định dùng [07A](#oc07-q07-20261220) về hỗ trợ nhập nháp. Giữ [06C](#oc07-q06-20261220) về xác nhận của bác sĩ. Thu hồi quyền tài khoản vẫn có hiệu lực theo LAN-03-S2.
- **Truy vết**. [POS-01-S1/S2, POS-03 và POS-06](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [LAN-03-S2 và LAN-04](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md), [mục 1.3, 1.4, 1.10 và 6.8](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa duyệt G2, chưa thay đổi đặc tả hoặc mã ứng dụng.

## OC07-Q105-20261221

**OC-07 · cấu hình quy trình tại G2 · 105A đã được chủ dự án chọn ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là trả lời trực tiếp “105A — Ngừng tiếp nhận việc mới, hoàn tất việc đang xử lý”. Ghi nhận trên main `834a93d` cùng thay đổi cục bộ.

- **Trước**. [104A](#oc07-q104-20261221) cho phép Chủ phòng khám và Quản trị viên bật hoặc tắt các chức năng hỗ trợ đã được duyệt, giữ lịch sử và dữ liệu đang xử lý. Chưa chốt thời điểm ngừng tiếp nhận khi còn việc dở.
- **Sau**. Khi tắt, hiển thị một xác nhận chung kèm số việc còn dở và tác động. Sau khi xác nhận, ngừng tạo việc mới ngay trên toàn phòng khám. Người còn quyền tiếp tục xử lý các việc cũ đến khi hoàn tất. Chỉ giữ thao tác cần thiết cho việc cũ. Khi hết việc, tự ẩn phần thao tác còn lại, không yêu cầu quản lý tắt lần nữa. Nếu không có việc dở, tắt ngay. Bảo toàn lịch sử và dữ liệu đã ghi. Danh sách chức năng được phép tắt vẫn chờ chốt.
- **Quyền và nghiệp vụ**. Thu hồi quyền vẫn chặn thao tác bằng quyền cũ theo LAN-03-S2. Người có quyền tiếp tục trên đúng việc theo quy tắc bàn giao hiện hành. Không tự cấp quyền, hoàn thành thay, bỏ xác nhận chuyên môn hoặc hủy lượt. Giữ riêng [04A](#oc07-q04-20261220) về nhận việc theo nhân viên.
- **Ca nghiệm thu đề nghị**. Giả sử [hỗ trợ nhập nháp](#oc07-q07-20261220) nằm trong danh sách được tắt. Một yêu cầu đang nhập và một yêu cầu đang chờ bác sĩ xác nhận vẫn được xử lý. Lượt thứ ba chưa gửi yêu cầu thì bác sĩ tự nhập theo [06C](#oc07-q06-20261220). Giữ riêng việc hoàn thiện hồ sơ sau điều trị theo POS-05.
- **Cách kiểm nhiều máy đề nghị theo LAN-04**. Dùng thứ tự máy chủ ghi nhận yêu cầu và thay đổi cấu hình. Yêu cầu đã ghi trước khi tắt nhưng mất phản hồi vẫn là việc cũ. Kiểm quyền rồi đối chiếu kết quả, tránh tạo trùng. Chỉ mở màn hình trước khi tắt chưa tạo việc. Giữ nháp hợp lệ theo POS-06, từ chối tạo việc mới từ màn hình cũ và hiển thị cách tiếp tục phù hợp. Đây là cách kiểm đề nghị, chưa có kết quả chạy nhiều máy.
- **Đối chiếu ghi âm**. Bản 1 khoảng 00:45–01:06 nói về quét căn cước để giảm nhập tay. Bản 2 khoảng 02:06–02:46 nói về bật, tắt bớt bước để áp dụng cho phòng khám khác. Hai đoạn chưa xác định danh sách chức năng hoặc cách xử lý việc dở. 105A là quyết định của chủ dự án.
- **Kiểm chứng hiện trạng**. [Luồng nhập lịch sử](../../src/backend/application/use-cases/patients/history-import.ts) có kiểm quyền và xử lý gửi lại. Windows ngày 21/12/2026, Vitest 4.1.12, chạy `node node_modules/vitest/vitest.mjs run tests/unit/identity.test.ts tests/unit/clinical-use-cases.test.ts tests/unit/clinical-intake.test.ts tests/unit/history-import.test.ts` đạt 40/40. Kiểm thử ứng dụng cho tắt chức năng khi có việc dở trên nhiều trạm **Not Run**.
- **Câu 106 còn mở**. Chọn danh sách chức năng hỗ trợ được bật, tắt toàn phòng khám trong đợt đầu. Phân biệt cấu hình chung với quyền theo tài khoản, giữ phạm vi đã chốt ở [07A](#oc07-q07-20261220), [câu 66](#oc07-q66-20261221), [câu 74](#oc07-q74-20261221), [95A](#oc07-q95-20261221) và [99A](#oc07-q99-20261221).
- **Truy vết**. [POS-01, POS-03, POS-05 và POS-06](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [LAN-03-S2 và LAN-04-S1–S3](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md), [hàng chờ G2 và mục 1.3, 1.10, 4.12, 6.9–6.10](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa duyệt G2, chưa thay đổi đặc tả hoặc mã ứng dụng.

## OC07-Q106-20261221

**OC-07 · cấu hình quy trình tại G2 · 106A đã được chủ dự án chọn ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là trả lời trực tiếp “106A — Cấu hình cả 6 chức năng”. Ghi nhận trên main `834a93d` cùng thay đổi cục bộ.

- **Trước**. [104A](#oc07-q104-20261221) cho phép Chủ phòng khám và Quản trị viên cấu hình từng chức năng hỗ trợ của phòng khám. [105A](#oc07-q105-20261221) ngừng tạo việc mới ngay và cho người còn quyền hoàn tất việc dở. Sáu chức năng khi đó là ví dụ.
- **Sau**. Chốt cả sáu chức năng dưới đây vào danh sách được bật, tắt trong OC-07. Việc có công tắc không quyết định trạng thái mặc định. Giữ 105A, dữ liệu lịch sử, phân quyền cá nhân và các kiểm tra bắt buộc. Bật một chức năng không tự cấp quyền.

| Chức năng được cấu hình | Phạm vi khi tắt |
|---|---|
| Quét QR căn cước | Vẫn tìm hồ sơ, đối chiếu và nhập thủ công theo [câu 66](#oc07-q66-20261221). |
| Hỗ trợ nhập nháp qua Phòng hồ sơ | Ngừng chuyển yêu cầu hỗ trợ mới. Bác sĩ tự nhập và xác nhận theo [06C](#oc07-q06-20261220). Giữ việc hoàn thiện hồ sơ sau điều trị, tách biệt với [07A](#oc07-q07-20261220). |
| Nhập lịch sử hàng loạt bằng Excel | Dừng nhập tệp mới, giữ lịch sử đã ghi, các ràng buộc dựa trên lịch sử và quyền theo [câu 74](#oc07-q74-20261221). |
| Mô phỏng công suất | Dừng chạy mô phỏng mới. Giữ điều phối và dự báo cuối ca theo DSP-11. |
| Báo cáo giá trị dịch vụ | Ẩn báo cáo tiền, ngừng xuất mới tệp giá trị dịch vụ và tự ẩn phần phân bổ theo nhân viên. Giữ dữ liệu lịch sử, KPI vận hành và Excel thực hiện ngày. |
| Phân bổ giá trị theo nhân viên | Khi chỉ tắt mục này, vẫn xem được tổng giá trị phòng khám. Giữ thông tin người thực hiện và thống kê công việc. |

- **Quan hệ giữa hai công tắc báo cáo**. Chỉ cho xem phần phân bổ khi cả báo cáo giá trị dịch vụ và phân bổ đều bật, đúng quyền [95A](#oc07-q95-20261221). Áp dụng giới hạn cho cả giao diện, API và tệp mới theo [99A](#oc07-q99-20261221). Không cấp quyền xem tiền qua báo cáo vận hành. Giữ tệp đã giao và lịch sử phiên bản.
- **Đối chiếu hai bản ghi**. Bản 1 khoảng 02:34–02:55 đề cập cấu hình thủ thuật, gói và giới hạn. Bản 2 khoảng 02:08–02:29 đề cập bật, tắt bước và khoảng 04:08–04:29 nói về đơn giá, tổng theo ngày và công khám. Danh sách sáu mục là quyết định của chủ dự án. Các đoạn này chưa chốt cách tính các lượt phát sinh trong thời gian tắt báo cáo.
- **Ca nghiệm thu đề nghị**. Kiểm cả bốn tổ hợp bật, tắt của hai công tắc báo cáo với tài khoản đủ và thiếu quyền. Tắt nhập Excel vẫn cho phép người đủ quyền nhập bù phiếu giấy qua luồng riêng. Tắt mô phỏng vẫn tính được dự báo. Tắt hỗ trợ nhập nháp giữa lúc đang xử lý phải bảo toàn yêu cầu cũ theo 105A.
- **Kiểm chứng hiện trạng**. [Mô phỏng](../../src/backend/application/use-cases/scheduling/simulate.ts) và [dự báo](../../src/backend/application/use-cases/scheduling/evaluate.ts) kiểm hai quyền riêng. [Nhập lịch sử](../../src/backend/application/use-cases/patients/history-import.ts) có phần dùng chung với nhập bù phiếu giấy, cần phân biệt nguồn khi áp dụng công tắc Excel. Windows ngày 21/12/2026, Vitest 4.1.12, chạy `node node_modules/vitest/vitest.mjs run tests/unit/identity.test.ts tests/unit/clinical-intake.test.ts tests/unit/clinical-use-cases.test.ts tests/unit/history-import.test.ts tests/unit/scheduling-capacity.test.ts tests/unit/reporting.test.ts tests/unit/operational-kpis.test.ts` đạt 57/57. Kiểm thử ứng dụng cho sáu công tắc mới **Not Run**.
- **Câu 107 còn mở**. Khi bật lại báo cáo giá trị dịch vụ, có tính vào báo cáo các lần đủ điều kiện đã thực hiện trong thời gian tắt hay đánh dấu giai đoạn đó nằm ngoài phạm vi tính tiền? Phân biệt với việc bảo toàn lịch sử đã ghi. Đối chiếu [82A](#oc07-q82-20261221), [90A](#oc07-q90-20261221), [91A](#oc07-q91-20261221) và [97A](#oc07-q97-20261221).
- **Truy vết**. [POS-01, POS-03, POS-05 và POS-06](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [INT-10](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md), [DSP-11](../../openspec/changes/introduce-configurable-automatic-dispatch/specs/configurable-automatic-dispatch/spec.md), [RPT-01 và RPT-02](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md), [hàng chờ G2 và mục 1.3, 1.10, 6.8](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa duyệt G2, chưa thay đổi đặc tả hoặc mã ứng dụng.

## OC07-Q107-20261221

**OC-07 · cấu hình báo cáo tại G2 · 107A đã được chủ dự án chọn ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là trả lời trực tiếp “Tắt chức năng xem và xuất báo cáo, vẫn bảo toàn căn cứ tính giá”. Ghi nhận trên main `834a93d` cùng thay đổi cục bộ.

- **Trước**. [106A](#oc07-q106-20261221) giữ lịch sử đã ghi và ẩn phần phân bổ khi tắt báo cáo giá trị dịch vụ. Chưa chốt cách tổng hợp các lần thực hiện phát sinh trong thời gian tắt.
- **Sau**. Khi tắt báo cáo giá trị dịch vụ, ngừng cho xem và xuất mới báo cáo tiền qua giao diện và API. Giữ căn cứ tính giá cho cả những lần phát sinh trong thời gian tắt, không yêu cầu nhân viên nhập thêm tiền. Khi bật lại, người có quyền theo [95A](#oc07-q95-20261221) xem và xuất được cả giai đoạn đó trong kỳ đã chọn. Giữ nguyên KPI vận hành, Excel thực hiện ngày và tệp đã giao. Áp dụng [105A](#oc07-q105-20261221) cho việc đang xử lý.
- **Đối chiếu nghiệp vụ**. Mỗi thủ thuật hoàn thành đủ điều kiện tính một lần theo [76A](#oc07-q76-20261221) và [100A](#oc07-q100-20261221). Dùng đơn giá có hiệu lực lúc bắt đầu thực tế theo [90A](#oc07-q90-20261221), kể cả sau khi đổi giá hoặc bật lại báo cáo. Giữ các đính chính hợp lệ. Thiếu giá thì đếm lần thực hiện, nêu số lần thiếu và cảnh báo tổng chưa đầy đủ theo [91A](#oc07-q91-20261221). Công khám vẫn theo [97A](#oc07-q97-20261221). Bật lại không phát sinh thêm lần thực hiện hay khoản thu.
- **Ca nghiệm thu đề nghị**. Tháng 1, 2 và 3 lần lượt có 100, 120 và 150 lần hoàn thành đủ điều kiện ở mức 80.000 đồng. Tắt báo cáo trong tháng 2. Khi bật lại, tháng 2 có 9.600.000 đồng và quý I có 29.600.000 đồng. Nếu đơn giá tăng lên 90.000 đồng từ tháng 4, xuất lại quý I vẫn giữ tổng cũ. Kiểm thêm trường hợp thiếu đơn giá, từ chối yêu cầu xem và xuất mới khi tắt, kiểm lại quyền sau khi bật.
- **Đối chiếu hai bản ghi**. Bản 1 khoảng 02:34–02:55 nói về cấu hình thủ thuật, gói và giới hạn. Bản 2 khoảng 01:50–02:11 nói về nhân viên xác nhận hoàn thành, 02:10–02:28 nhắc bật, tắt bớt bước và 04:08–04:29 đề cập đơn giá, tổng theo ngày và công khám. Các đoạn này chưa quy định cách tổng hợp sau khi bật lại. 107A là quyết định của chủ dự án.
- **Kiểm chứng hiện trạng**. [Truy vấn ngày](../../src/backend/infrastructure/repositories/clinical/reporting.ts) đọc thời gian thực hiện và người tham gia. [Xuất Excel ngày](../../src/backend/application/use-cases/reporting/daily-export.ts) phân biệt số dòng nhân viên với số lần thực hiện. Windows ngày 21/12/2026, Vitest 4.1.12, chạy `node node_modules/vitest/vitest.mjs run tests/unit/identity.test.ts tests/unit/reporting.test.ts tests/unit/operational-kpis.test.ts tests/unit/execution.test.ts tests/unit/clinical-history.test.ts tests/unit/history-import.test.ts` đạt 29/29. Các tổng ví dụ đã được tính độc lập trên dữ liệu giả. Kiểm thử ứng dụng cho tắt và bật lại báo cáo giá trị dịch vụ **Not Run**.
- **Câu 108 còn mở**. Khi chỉ tắt phân bổ theo nhân viên, sau khi bật lại có hiển thị phần phân bổ của những lần thực hiện trong giai đoạn tắt theo chế độ đã có hiệu lực hay chỉ hiển thị phần phát sinh từ lúc bật lại? Giữ nguyên tổng phòng khám và lịch sử người thực hiện. Đối chiếu [câu 78](#oc07-q78-20261221), [81A](#oc07-q81-20261221), [82A](#oc07-q82-20261221) và [89A](#oc07-q89-20261221).
- **Truy vết**. [POS-01-S2 và POS-04-S1](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [RPT-01 và RPT-02-S1](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md), [hàng chờ G2 và mục 1.10, 6.8](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa duyệt G2, chưa thay đổi đặc tả hoặc mã ứng dụng.

## OC07-Q108-20261221

**OC-07 · cấu hình báo cáo tại G2 · 108A đã được chủ dự án chọn ngày 21/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là trả lời trực tiếp “108A — Bảo toàn căn cứ phân bổ trong toàn bộ thời gian”. Ghi nhận trên main `834a93d` cùng thay đổi cục bộ.

- **Trước**. [106A](#oc07-q106-20261221) cho phép tắt riêng phân bổ theo nhân viên và vẫn xem tổng phòng khám. [107A](#oc07-q107-20261221) bảo toàn căn cứ tính giá khi tắt báo cáo. Còn mở việc hiển thị lại phần đóng góp theo người của giai đoạn tắt.
- **Sau**. Giữ căn cứ phân bổ trong toàn bộ thời gian, kể cả khi tắt riêng phân bổ hoặc tắt cả báo cáo giá trị dịch vụ. Giữ người thực tế tham gia, thời gian, công đoạn, bàn giao, căn cứ xác định người chính, đơn giá và phiên bản chế độ áp dụng. Không yêu cầu nhập bù do tắt chức năng. Khi cả hai công tắc cùng bật, Chủ phòng khám và Quản trị viên có thể xem và xuất phần phân bổ của cả giai đoạn tắt theo [95A](#oc07-q95-20261221) và [99A](#oc07-q99-20261221). Khi tắt phân bổ, không trả phần tiền theo người qua giao diện, API hoặc tệp mới. Tổng giá trị phòng khám không đổi.
- **Quy tắc lịch sử**. Theo [câu 78](#oc07-q78-20261221), [82A](#oc07-q82-20261221) và [90A](#oc07-q90-20261221), mỗi thủ thuật dùng chế độ và giá có hiệu lực lúc bắt đầu thực tế, có tính đến đính chính hợp lệ. Bật lại không áp dụng chế độ hiện tại cho toàn bộ lịch sử. Giữ [89A](#oc07-q89-20261221) về phần dư, [81A](#oc07-q81-20261221) về khoản chưa phân bổ, [91A](#oc07-q91-20261221) về thiếu giá và [102A](#oc07-q102-20261221), [103A](#oc07-q103-20261221) về công khám. Không suy diễn người thực hiện khi thiếu căn cứ.
- **Ca nghiệm thu đề nghị**. Trong thời gian tắt, An và Bình cùng hoàn thành hai lần thực hiện, mỗi lần 80.000 đồng. Lần thứ nhất bắt đầu khi chế độ chia đều còn hiệu lực, mỗi người được 40.000 đồng. Lần thứ hai bắt đầu sau mốc chuyển sang chế độ người phụ trách chính, An là người chính nên được 80.000 đồng. Khi bật lại, báo cáo cả kỳ ghi An 120.000 đồng, Bình 40.000 đồng, tổng 160.000 đồng và hai lần thực hiện. Bật tắt hoặc xuất lại nhiều lần không đổi kết quả.
- **Đối chiếu hai bản ghi**. Bản 1 khoảng 02:34–02:55 nói về cấu hình thủ thuật, gói và giới hạn. Bản 2 khoảng 01:50–02:11 đề cập nhân viên xác nhận hoàn thành, 02:11–02:33 đề cập bật tắt bớt bước và 04:08–04:29 nhắc đơn giá, tổng theo ngày và công khám. Các đoạn này chưa quy định phân bổ sau khi bật lại hoặc trạng thái mặc định lúc cài mới. 108A là lựa chọn của chủ dự án.
- **Kiểm chứng hiện trạng**. [Truy vấn báo cáo ngày](../../src/backend/infrastructure/repositories/clinical/reporting.ts) đọc thời gian, các đoạn thực hiện và người tham gia. [Excel ngày](../../src/backend/application/use-cases/reporting/daily-export.ts) đếm riêng mã lần thực hiện. Windows ngày 21/12/2026, Vitest 4.1.12, chạy `node node_modules/vitest/vitest.mjs run tests/unit/identity.test.ts tests/unit/reporting.test.ts tests/unit/operational-kpis.test.ts tests/unit/execution.test.ts tests/unit/clinical-history.test.ts tests/unit/history-import.test.ts` đạt 29/29. Đã kiểm số học độc lập trên ví dụ giả. Kiểm thử ứng dụng cho phân bổ qua giai đoạn tắt và bật lại **Not Run**.
- **Câu 109 còn mở**. Chọn trạng thái mặc định của sáu công tắc ở 106A khi khởi tạo một phòng khám mới. Tách khỏi chế độ chia đều mặc định ở câu 78 và quyền của từng tài khoản. Phạm vi câu hỏi không bao gồm cài thêm máy trạm, nâng cấp hay khôi phục cơ sở đã có cấu hình.
- **Truy vết**. [POS-01-S2 và POS-04-S1](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [EXE-09](../../openspec/changes/build-station-dashboard-and-execution-workflow/specs/station-dashboard-and-execution/spec.md), [RPT-02-S1](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md), [hàng chờ G2 và mục 1.10, 6.8](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa duyệt G2, chưa thay đổi đặc tả hoặc mã ứng dụng.

## OC07-Q109-20261222

**OC-07 · cấu hình quy trình tại G2 · 109A đã được chủ dự án chọn ngày 22/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là trả lời trực tiếp “109A — Bật mặc định cả 6 chức năng”. Ghi nhận trên main `834a93d` cùng thay đổi cục bộ.

- **Trước**. [106A](#oc07-q106-20261221) chốt sáu chức năng có thể bật, tắt. [Câu 108](#oc07-q108-20261221) còn để mở trạng thái ban đầu khi tạo phòng khám mới.
- **Sau**. Khi khởi tạo phòng khám mới, bật mặc định cả sáu chức năng gồm quét QR căn cước, hỗ trợ nhập nháp qua Phòng hồ sơ, nhập lịch sử hàng loạt bằng Excel, mô phỏng công suất, báo cáo giá trị dịch vụ và phân bổ giá trị theo nhân viên. Chủ phòng khám và Quản trị viên có thể tắt từng chức năng theo [104A](#oc07-q104-20261221) và [105A](#oc07-q105-20261221). Giữ quan hệ giữa hai công tắc báo cáo và quy tắc giữ lịch sử theo [107A](#oc07-q107-20261221) và [108A](#oc07-q108-20261221).
- **Phạm vi**. Chỉ áp dụng mặc định một lần khi tạo mới phòng khám. Cài thêm máy trạm, cài lại, nâng cấp hoặc khôi phục cơ sở đã có cấu hình phải giữ các lựa chọn đã lưu, kể cả mục đang tắt. Bật chức năng không tự cấp quyền. Chỉ Chủ phòng khám và Quản trị viên được xem tiền theo [95A](#oc07-q95-20261221). Giữ chế độ chia đều mặc định theo [câu 78](#oc07-q78-20261221). Thiếu đơn giá không cản trở tiếp nhận hay điều trị, báo cáo nêu rõ phần thiếu theo [91A](#oc07-q91-20261221).
- **Ca nghiệm thu đề nghị**. Tạo phòng khám mới và kiểm cả sáu mục đều bật. Dùng tài khoản chỉ có quyền tiếp nhận để xác minh không xem hoặc xuất được số tiền. Quản trị viên tắt mô phỏng, sau đó cài thêm máy trạm. Cả hai máy đều phải thấy mô phỏng đã tắt và dự báo cuối ca vẫn hoạt động. Kiểm lại sau cài lại, nâng cấp và phục hồi từ bản sao đã lưu cấu hình đó.
- **Đối chiếu hai bản ghi**. Bản 1 khoảng 02:34–02:55 nói về cấu hình thủ thuật và gói, khoảng 03:33–03:54 nói về chuyển người đến khám. Bản 2 khoảng 01:50–02:11 đề cập nhân viên xác nhận hoàn thành và khoảng 02:11–02:33 đề cập bật, tắt bớt bước. Các đoạn này chưa quy định mặc định khi khởi tạo hoặc cách chọn chỉ số lượt trên trang tổng quan. 109A là quyết định của chủ dự án.
- **Kiểm chứng hiện trạng**. [Migration 010](../../src/backend/infrastructure/database/migrations/010_resources_catalog.sql) lưu định danh bộ dữ liệu và bảo vệ liên kết. [LAN-05-S1](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md) yêu cầu giữ định danh và lịch sử khi nâng cấp. Windows ngày 22/12/2026, Vitest 4.1.12, chạy `node node_modules/vitest/vitest.mjs run tests/unit/startup.test.ts tests/unit/recovery.test.ts tests/unit/identity.test.ts tests/unit/clinical-use-cases.test.ts tests/unit/kpis.test.ts tests/unit/operational-kpis.test.ts` đạt 46/46. Kiểm thử cài đặt, nâng cấp và khôi phục thực tế với sáu công tắc mới **Not Run**.
- **Câu 110 còn mở**. [Rà soát quầy ngày 20/12](#desk-workflow-review-20261220) xác định bốn ưu tiên của trang tổng quan báo cáo. [37B](#oc07-q37-20261221) cho phép cùng người tiếp nhận nhiều buổi trong ngày. Cần chốt con số nổi bật cho mục số lượt giữa lượt tiếp nhận, người bệnh riêng biệt và buổi điều trị hoàn tất. Giữ nguyên định nghĩa [BKPI-01](../requirements/verification-contracts.md) và [cách đếm buổi hoàn tất](../../src/backend/domain/reporting/kpis.ts).
- **Truy vết**. [POS-01 và POS-02](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [LAN-03 và LAN-05](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md), [RPT-01](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md), [hàng chờ G2 và mục 1.10, 5.3, 6.8, 8.3](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa duyệt G2, chưa thay đổi đặc tả hoặc mã ứng dụng.

## OC07-Q110-20261222

**OC-07 · tổng quan báo cáo tại G2 · 110A đã được chủ dự án chọn ngày 22/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là trả lời trực tiếp “110A — Hiển thị cả ba chỉ số, ưu tiên lượt tiếp nhận”. Ghi nhận trên main `834a93d` cùng thay đổi cục bộ.

- **Trước**. [Rà soát quầy ngày 20/12](#desk-workflow-review-20261220) ưu tiên số lượt, số đang chờ, thời gian chờ và công suất giường. [Câu 109](#oc07-q109-20261222) còn để mở cách trình bày số lượt khi một người quay lại trong ngày theo [37B](#oc07-q37-20261221).
- **Sau**. Trên tổng quan báo cáo, hiển thị đồng thời **Lượt tiếp nhận** là số chính, **Bệnh nhân riêng biệt** và **Buổi điều trị hoàn tất** là hai số bổ sung. Trong cùng kỳ, mỗi lượt thực sự tiếp nhận tính một lần theo mã lượt, mỗi bệnh nhân đã tiếp nhận tính một lần theo mã bệnh nhân. Hai lần tiếp nhận hợp lệ trong ngày của cùng người là hai lượt và một bệnh nhân. Chuyển bước, nhiều thủ thuật, nhiều nhân viên hay gửi lại cùng lệnh không làm tăng số lượt.
- **Ranh giới**. Giữ [BKPI-01](../requirements/verification-contracts.md) cho buổi đủ công đoạn, hoàn tất bình thường và có thời điểm kết thúc điều trị thực tế trong kỳ. Tách buổi gián đoạn, nhập bù và mô phỏng. Không cộng tiến độ liệu trình hay dùng lượt trong giới hạn ngày chỉ vì đã tiếp nhận theo [45A](#oc07-q45-20261221). Ba chỉ số có thể khác nhau do mốc tiếp nhận và kết thúc điều trị khác nhau.
- **Ca nghiệm thu đề nghị**. Trong ngày có 50 bệnh nhân, 5 người được tiếp nhận lần hai sau khi hoàn tất buổi trước. Đã có 45 buổi hoàn tất bình thường. Kết quả là 55 lượt tiếp nhận, 50 bệnh nhân riêng biệt và 45 buổi điều trị hoàn tất. Gửi lại cùng lệnh đã thành công không đổi các số trên.
- **Đối chiếu hai bản ghi**. Bản 1 khoảng 03:33–03:55 mô tả chuyển người bệnh đến bàn khám. Bản 2 khoảng 00:14–00:36 phân biệt tiếp nhận, khám, thủ thuật và hồ sơ, khoảng 01:50–02:11 nhắc nhân viên xác nhận hoàn thành. Các đoạn này chưa nêu cách ưu tiên ba chỉ số hay phạm vi tổng đang chờ. 110A là quyết định của chủ dự án.
- **Kiểm chứng hiện trạng**. [Bộ tính KPI](../../src/backend/domain/reporting/kpis.ts) đếm buổi hoàn tất theo mã buổi. [Nguồn dữ liệu KPI](../../src/backend/infrastructure/repositories/clinical/metrics.ts) lấy các lượt phục vụ đo thời gian chờ, chưa đủ để đếm người riêng biệt theo ngày đến. Windows ngày 22/12/2026, Vitest 4.1.12, chạy `node node_modules/vitest/vitest.mjs run tests/unit/clinical-intake.test.ts tests/unit/clinical-use-cases.test.ts tests/unit/kpis.test.ts tests/unit/operational-kpis.test.ts tests/unit/reporting.test.ts` đạt 44/44. Đã kiểm đếm độc lập trên dữ liệu giả có bản ghi lặp. Kiểm thử ứng dụng cho ba chỉ số trên tổng quan mới **Not Run**.
- **Câu 111 còn mở**. [Chỉ số Đang chờ hiện hành](../../src/frontend/src/features/reports/Kpis.tsx) dùng số lượt chờ giường chưa bắt đầu. Cần chọn phạm vi con số chính cho tổng quan tại thời điểm xem. Đối chiếu [02A](#oc07-q02-20261220), [11B](#oc07-q11-20261220) và [câu 65](#oc07-q65-20261221). Giữ cách đo thời gian chờ giường theo BKPI-06.
- **Truy vết**. [POS-02 và POS-03](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [LAN-04-S1/S2](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md), [RPT-01-S1/S3/S4](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md), [hàng chờ G2 và mục 4.4, 6.4, 6.8](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa duyệt G2, chưa thay đổi đặc tả hoặc mã ứng dụng.

## OC07-Q111-20261222

**OC-07 · tổng quan báo cáo tại G2 · 111A đã được chủ dự án chọn ngày 22/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là trả lời trực tiếp “111A — Tổng hợp toàn bộ bệnh nhân có mặt đang chờ”. Ghi nhận trên main `834a93d` cùng thay đổi cục bộ.

- **Trước**. [Câu 110](#oc07-q110-20261222) để mở phạm vi Đang chờ. [Đề xuất ngày 20/12](../process/evidence/clinicflow-ux-review-2026-12-20.md) dự kiến tổng chờ khám và chờ giường, tách riêng chờ đối chiếu, tạm vắng và đã giữ giường. 111A thay cách cộng trên trang tổng quan.
- **Sau**. Tại cùng thời điểm cập nhật, tổng Đang chờ gồm toàn bộ bệnh nhân có mặt đang chờ. Hiển thị chi tiết theo năm nhóm gồm chờ khám, chờ xác minh chỉ định, chờ đo huyết áp, đủ điều kiện chờ phân giường và đã phân giường chờ bắt đầu điều trị. Mỗi lượt chỉ tính một lần theo bước đang chờ, kể cả khi có nhiều yêu cầu cho cùng lượt. Người đang khám hoặc đang điều trị không thuộc tổng này. Hiển thị tạm vắng riêng, giữ mốc chờ gốc theo INT-09.
- **Ranh giới**. Theo [02A](#oc07-q02-20261220), giao bàn chưa đồng nghĩa đã bắt đầu khám. Theo [11B](#oc07-q11-20261220), chờ đo đã ở trong hàng nhưng chưa đủ điều kiện phân giường. [Yêu cầu xác minh](#oc07-q65-20261221) có thể hiện cho nhiều bác sĩ, vẫn chỉ là một lượt. Tách tổng đang chờ khỏi số sẵn sàng phân giường và dự báo cuối ca. Không thay công thức chờ giường BKPI-06.
- **Ca nghiệm thu đề nghị**. Có 2 chờ khám, 1 chờ xác minh, 2 chờ đo, 4 đủ điều kiện chờ phân giường và 1 đã phân giường chờ bắt đầu. Tổng là 10, trong đó 4 sẵn sàng phân giường. Một người tạm vắng và 8 đang điều trị ở ngoài tổng. Khi một người chờ đo được xác nhận đủ điều kiện, tổng vẫn là 10 và số sẵn sàng tăng thành 5. Chỉ chuyển nhóm trên cùng lượt.
- **Đối chiếu hai bản ghi**. Bản 1 khoảng 03:33–03:54 nhắc chuyển người bệnh qua bàn khám. Bản 2 khoảng 00:14–00:36 phân biệt tiếp nhận, đang khám, thủ thuật và hồ sơ. Cách cộng các nhóm chờ do chủ dự án chốt tại 111A.
- **Kiểm chứng hiện trạng**. [KPI trên giao diện](../../src/frontend/src/features/reports/Kpis.tsx) dùng số mẫu chờ giường chưa bắt đầu trong [bộ tính KPI](../../src/backend/domain/reporting/kpis.ts). Chỉ số này chưa bao quát năm nhóm trên. Windows ngày 22/12/2026, Vitest 4.1.12, chạy `node node_modules/vitest/vitest.mjs run tests/unit/clinical-intake.test.ts tests/unit/clinical-use-cases.test.ts tests/unit/kpis.test.ts tests/unit/operational-kpis.test.ts tests/unit/reporting.test.ts` đạt 44/44. Kiểm đếm độc lập trên dữ liệu giả có bản ghi lặp cho kết quả 10 và 4. Kiểm thử ứng dụng cho tổng quan 111A **Not Run**.
- **Còn đề xuất**. Trong bốn ưu tiên ở [rà soát quầy](#desk-workflow-review-20261220), 110A và 111A đã chốt hai mục đầu. Đề nghị gộp cách trình bày thời gian chờ và mức sử dụng giường vào câu 112, giữ [BKPI-06 và BKPI-04](../requirements/verification-contracts.md). Đây là đề xuất kết thúc phần hỏi về Dashboard, chưa phải quyết định của chủ dự án hay mốc duyệt G2.
- **Truy vết**. [POS-02 và POS-03](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [INT-09](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md), [DSP-11](../../openspec/changes/introduce-configurable-automatic-dispatch/specs/configurable-automatic-dispatch/spec.md), [RPT-01-S3/S4](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md), [hàng chờ G2 và mục 1.4, 1.5, 6.8](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Chưa duyệt G2, chưa thay đổi đặc tả hoặc mã ứng dụng.

## OC07-Q112-20261222

**OC-07 · tổng quan báo cáo tại G2 · 112A đã được chủ dự án chọn ngày 22/12/2026 (Asia/Ho_Chi_Minh).** Nguồn là trả lời trực tiếp “112A — Hiển thị đầy đủ chỉ số thực tế và tức thời”. Ghi nhận trên main `834a93d` cùng thay đổi cục bộ.

- **Trước**. [110A](#oc07-q110-20261222) chốt cách hiển thị số lượt và [111A](#oc07-q111-20261222) chốt tổng bệnh nhân có mặt đang chờ. Hai nội dung còn lại trong [rà soát quầy](#desk-workflow-review-20261220) là thời gian chờ và công suất giường.
- **Sau · thời gian chờ giường**. Hiển thị thời gian chờ trung bình trong ngày kèm số lượt làm căn cứ và thời gian chờ lâu nhất của người có mặt còn chờ giường tại thời điểm cập nhật. Giữ BKPI-06, tính trung bình từ lúc vào hàng chờ giường đến lúc thực sự bắt đầu điều trị cho các lượt bắt đầu trong ngày có đủ hai mốc. Giữ mốc gốc khi quay lại sau tạm vắng theo INT-09. Tách thời gian chờ khám và các lượt chưa bắt đầu khỏi trung bình. Chỉ xét những lượt đã vào hàng chờ giường khi tìm thời gian dài nhất, kể cả đã được phân giường nhưng chưa bắt đầu. Tổng đang chờ theo 111A có phạm vi rộng hơn.
- **Sau · giường**. Hiển thị tỷ lệ sử dụng thực tế trong ngày theo BKPI-04. Cộng các khoảng điều trị thực không trùng trên từng giường đến thời điểm cập nhật, chia cho tổng số phút giường khả dụng cùng kỳ. Loại thời gian giữ chỗ trước khi bắt đầu, chuyển và vệ sinh khỏi tử số. Cùng thời điểm cập nhật, hiển thị số giường đang điều trị trên tổng giường hoạt động, số sẵn sàng và số đang vệ sinh theo trạng thái thực. Giường đã giữ có thể chưa bắt đầu điều trị, nên phép trừ từ tổng giường có thể làm tăng sai số sẵn sàng.
- **Ca nghiệm thu đề nghị**. 45 lượt đã bắt đầu với tổng 675 phút chờ cho trung bình 15 phút. Người có mặt còn chờ giường lâu nhất đã chờ 38 phút, số mẫu vẫn là 45. Có 1.476 phút điều trị trên 1.800 phút giường khả dụng trong ngày cho kết quả 82%. Tại thời điểm xem có 7/9 giường đang điều trị, 1 sẵn sàng và 1 đang vệ sinh. Nếu giường sẵn sàng vừa được giữ thì số sẵn sàng về 0 và vẫn có 7/9 giường đang điều trị. Khi chưa có mẫu hợp lệ hoặc thiếu mẫu số khả dụng, báo chưa đủ dữ liệu cho chỉ số tương ứng.
- **Đối chiếu hai bản ghi**. Bản 1 khoảng 03:33–03:54 mô tả việc chuyển lượt khám đầu sang bàn khám. Bản 2 khoảng 00:14–00:36 phân biệt tiếp nhận, đang khám, thủ thuật và hồ sơ. Hai đoạn này giúp phân biệt các giai đoạn. Chủ dự án chọn bộ chỉ số tại 112A, công thức theo [BKPI-04 và BKPI-06](../requirements/verification-contracts.md).
- **Kiểm chứng hiện trạng**. [Giao diện KPI](../../src/frontend/src/features/reports/Kpis.tsx) đã có tỷ lệ sử dụng, trung bình và số mẫu. [Danh sách thời lượng chờ](../../src/backend/domain/reporting/kpis.ts) thiếu thông tin có mặt để tự xác định người đang chờ lâu nhất. [Truy vấn KPI](../../src/backend/application/use-cases/reporting/operational-kpis.ts) để trống trạng thái sẵn sàng. Windows ngày 22/12/2026, Vitest 4.1.12, chạy `node node_modules/vitest/vitest.mjs run tests/unit/kpis.test.ts tests/unit/operational-kpis.test.ts tests/unit/reporting.test.ts tests/unit/execution-board.test.ts tests/unit/scheduling-capacity.test.ts` đạt 23/23. Đối chiếu số học riêng trên dữ liệu giả cho kết quả 15 phút và 82%. Kiểm thử ứng dụng cho tổng quan 112A **Not Run**.
- **Phạm vi và truy vết**. Kết thúc đợt hỏi đáp 01–112 với chủ dự án. G2 còn chờ đối chiếu tại phòng khám. Chưa thay đổi đặc tả hoặc mã ứng dụng. Xem [INT-09](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md), [RPT-01](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md), [POS-01 và POS-06](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) và [hàng chờ G2 của OC-07](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md).

## CR-OC07-REVIEW-20261222

**T01/T04 · OC-07 v0.2 · 22/12/2026 · Asia/Ho_Chi_Minh · In Review.** Chủ dự án yêu cầu tổng hợp 112 mục, nghe lại hai bản ghi, đánh giá OC-01–06 và cập nhật hồ sơ trước triển khai. Codex đối chiếu trên Windows, Node.js 24.21.0, OpenSpec 2.0.0, main `834a93d9c45b12795e3bc5b769adba7155fb3cb7` cùng thay đổi cục bộ. Phạm vi chỉ gồm tài liệu, OpenSpec và kiểm tra tài liệu.

- **Trước**. [CR ngày 20/12](#cr-oc07-20261220) có 12 yêu cầu, 37 tình huống, 100 việc. Dự thảo gộp quầy, giả định hồ sơ từng lượt, chưa bao gồm các quyết định sau khảo sát về chu kỳ, nhận diện, báo cáo và cấu hình.
- **Sau**. [Review và mốc nghe](../requirements/oc07-review.md), [112 mục có nguồn, mã ca và việc](../requirements/oc07-decisions.md). Q05A giải thích Q05. Ghi nhận riêng hai bổ sung về vị trí và nội dung bị ngắt. Q86–88 làm rõ Q84, Q98 làm rõ Q96, Q106–109 xác định danh sách và mặc định. Q17 và Q19 theo hướng đề nghị cần đối chiếu cùng người chịu trách nhiệm. Giữ nguyên các bản ghi lịch sử và phân biệt ý kiến với xác nhận của cơ sở.
- **Lựa chọn và tác động**. So với duy trì bản đơn hoặc làm mọi màn hình cùng lúc, khuyến nghị chứng minh trước nhận diện, chuyển lượt và chống ghi lặp trên hai máy sau khi đủ quyền. [Thiết kế](../../openspec/changes/enable-multi-workstation-clinic-workflow/design.md) giữ ba module, tách tiến trình chủ, năm vị trí và quyền hẹp, đề xuất thay đổi dữ liệu và báo cáo theo lần. [Năm ADR](../../openspec/changes/enable-multi-workstation-clinic-workflow/adr-index.md) ở trạng thái Proposed. Giữ 26 bảng nguồn, chưa duyệt số bảng đích. Dự báo 282–394,8 giờ theo giả định cũ, chưa gồm chi phí thiết bị và thời gian chờ. Mốc 15 ngày dùng để đánh giá lại.
- **Đối chiếu**. [Proposal](../../openspec/changes/enable-multi-workstation-clinic-workflow/proposal.md), [LAN-01–06](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md), [POS-01–24](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) và [0/188 việc](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Kiểm tra chéo tại chỗ bằng cách so số câu và anchor với nhật ký, mã ca trong hai spec và từng dòng task theo hai chiều. 112 mục, 30 yêu cầu, 116 ca có đủ Given/When/Then, 188 việc chưa đánh dấu. Giữ 351/356 việc OC-01–06, chưa thay hiệu lực bản đơn.
- **Bằng chứng và giới hạn**. Kiểm `openspec validate --all --strict --json --no-interactive`, `openspec schema validate intent-driven --json`, `openspec doctor --json`, `git diff --check` và `node scripts/check-process.mjs --report Docs/process/evidence/oc07-review-2026-12-22.json`. Xem [báo cáo kiểm tra kèm định danh đầu vào](../process/evidence/oc07-review-2026-12-22.json). Rà soát này không thay quyết định tại G1–G4. Chủ dự án và đại diện từng vị trí còn đối chiếu mục 5 trong review. Kiểm chứng ứng dụng OC-07, NFR, LAN, bộ cài, khôi phục và UAT **Not Run**. Cloudinary thật vẫn hoãn. Chưa cấp quyền Apply, Git, triển khai hoặc archive.

## CR-OC07-WEB-20261222

**T01/T04 · OC-07 v0.3 · 22/12/2026 · In Review**. Nguồn là chủ dự án yêu cầu chuyển website, thêm loại và mẫu, đính chính hai mốc, bổ sung bản tổng hợp năm nhóm và yêu cầu tách từng tệp. [Tám bản trích theo thời gian](../requirements/oc07-trao-doi-2026-12-22.md) là diễn giải đã loại thông tin cá nhân. Không suy thứ tự họp từ số tệp và không gán lời demo cho khách khi chưa rõ người nói. Không có tệp số 4 trong thư mục lúc kiểm tra.

- **Trước**. [Review 0.2](#cr-oc07-review-20261222) đề xuất trạm Electron, năm vị trí và chu kỳ khóa mã. Giữ [112 lựa chọn có nguồn](../requirements/oc07-decisions.md) để truy vết. OC-01–06 vẫn là mốc thực thi.
- **Sau**. [Bản tổng hợp và chọn phương án](../requirements/oc07-web-review.md) và [proposal](../../openspec/changes/enable-multi-workstation-clinic-workflow/proposal.md) đưa website vào phạm vi. [LAN-01-S3, LAN-03-S5/S6](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md) kiểm trình duyệt. [POS-09, 11–12 và 25–31](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) gồm đo mọi lượt, mẫu theo loại, mã kèm, kỳ xuất 7 ngày độc lập với cảnh báo loại ngày 21, tra theo ngày, hướng dẫn, lấp lịch, chồng pha, trách nhiệm cuối đợt và giá máy. Sửa kỳ không sinh lượt, không tự đổi mã hoặc thay chỉ định. Cảnh báo không tự đóng đợt. Áp dụng đính chính cho khách này trước ví dụ 7 ngày trong bản tổng hợp.
- **Phạm vi còn mở**. Chủ dự án cùng cơ sở đối chiếu W1–W9. Website trong LAN với trình duyệt được duyệt và các lựa chọn A là phương án so sánh trong [thiết kế](../../openspec/changes/enable-multi-workstation-clinic-workflow/design.md), [ADR](../../openspec/changes/enable-multi-workstation-clinic-workflow/adr-index.md) còn Proposed. Quy tắc ký, mẫu nhập ngoài, giới hạn thiết bị, chi phí và phê duyệt chuyên môn cần bằng chứng tương ứng. Không tự cấp thêm quyền cho tài khoản cũ.
- **Kiểm tài liệu**. Windows, múi giờ Asia/Ho_Chi_Minh, main `834a93d9c45b12795e3bc5b769adba7155fb3cb7` cùng thay đổi cục bộ. [Kế hoạch](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) có 37 yêu cầu, 135 kịch bản, 0/217 việc. Đối chiếu ID yêu cầu, ca, việc và 112 dòng nguồn. Kiểm `openspec validate --all --strict --json --no-interactive`, `openspec schema validate intent-driven --json`, `openspec doctor --json`, `git diff --check`, `node scripts/check-process.mjs --report Docs/process/evidence/oc07-web-2026-12-22.json` theo [báo cáo kiểm tra](../process/evidence/oc07-web-2026-12-22.json). G2–G4, code, Stitch và phát hành chưa mở. Chạy ứng dụng, kiểm liên thông, khôi phục, NFR và UAT **Not Run**. Cloudinary thật tiếp tục hoãn.

## CR-OC07-REMOTE-20261222

**T01/T04 · OC-07 v0.4 · 22/12/2026 · Asia/Ho_Chi_Minh**. Chủ dự án đề nghị triển khai, trả lời W1–W9 rồi dự kiến một tên miền, một VPS đáp ứng 5–10 năm và cron 00:00 giữ hai bản gần nhất. [Quyết định](../requirements/oc07-web-review.md#quyết-định-w1w9) thay các giả định [v0.3](#cr-oc07-web-20261222). Giữ mốc một máy riêng cho OC-01–06.

- **Trước và sau**. W1B chọn web từ xa. W2 có lịch nghỉ lễ và cách đếm kỳ cấu hình. W3A theo ngày lịch từ ngày xác nhận loại chính. W4B bắt buộc xác nhận đã đo, số không bắt buộc. W5A bác sĩ có quyền kiêm Hồ sơ. W6B thay phần độc quyền ghi thay ở Q40, giữ căn cứ theo Q41. W7A kiểm cặp pha, chỉ định và nguồn lực. W8A tính khám thật và máy riêng nếu chưa gồm trong giá. W9 thay Excel trung gian bằng sao chép sang hệ thống cũ không hỗ trợ import. Giữ nhập lịch sử vào ClinicFlow độc lập.
- **Phạm vi đích**. Đối chiếu [LAN-01, 04–06](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md), [POS-09, 11, 14, 18, 26 và 28–31](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md), [thiết kế](../../openspec/changes/enable-multi-workstation-clinic-workflow/design.md) và [kế hoạch](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Giữ mã LAN để truy vết. [Đề xuất VPS](../architecture/08-web-vps.md) diễn giải hai bản định kỳ đã kiểm tại VPS, bảo toàn lịch sử điều trị và tách kho độc lập. Linux, dung lượng và tốc độ tăng chỉ là giả định thử. Chưa cấp quyền mua, triển khai thật hoặc tải dữ liệu. Cloudinary thật giữ hoãn.
- **Kiểm chứng**. [Kiểm kê 1.1, revision và 311 bài nền](../process/evidence/oc07-web-readiness-2026-12-22.md). Đối chiếu `openspec validate --all --strict --json --no-interactive`, `openspec schema validate intent-driven --json`, `openspec doctor --json`, `git diff --check` và `node scripts/check-process.mjs --report Docs/process/evidence/oc07-remote-2026-12-22.json` trong [bằng chứng tài liệu](../process/evidence/oc07-remote-2026-12-22.json). Chưa dùng kết quả bản một máy để xác nhận website hoặc phục hồi.

## OC07-LOCAL-BACKEND-20261222

**Nguồn và phạm vi.** Sau khi xem kế hoạch v0.4, chủ dự án chốt một commit cục bộ trên main cho tài liệu và OpenSpec OC-07, sau đó bắt đầu backend và kiểm thử cục bộ. Trước đó hồ sơ chưa có revision trên main. Loại mã ứng dụng, việc cũ ngoài OC-07, video và âm thanh gốc khỏi mốc này. Không push, triển khai máy chủ, chuyển dữ liệu thật hay thay quyền của phiên bản tại quầy.

**Phần đầu được giao.** Theo [kiểm kê và ca kiểm](../process/evidence/oc07-web-readiness-2026-12-22.md) và [nhóm 2](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md), ưu tiên kiểm cách ly ma trận quầy, lịch nghỉ và kỳ xuất, mốc rà loại và xác nhận đã đo. Giữ các điều kiện ngoài phạm vi này ở trạng thái chờ kiểm riêng. Việc chốt triển khai cục bộ không xác nhận UAT, cấu hình hạ tầng thật hay kết quả kiểm thử trước khi chạy.

**Kết quả 22/12**. Mốc tài liệu `053ded3` trên main gồm 64 tệp. 12/12 tệp change khớp trước Apply. [Bằng chứng backend](../process/evidence/oc07-backend-2026-12-22.md) nêu chênh lệch kiểm quy trình ở bản commit với thư mục làm việc, các ca POS-01, 09, 11, 26, 28, 30 và giới hạn kiểm. Tám việc nhóm 2 đã kiểm, tổng 9/229 cùng kiểm kê. 330 bài unit, HTTP và frontend cùng 117 bài PostgreSQL đạt. API lịch dùng lại giao dịch và phiên bản có sẵn. Giữ các phần chưa kiểm trên đường ghi thật và xác minh từ xa ở trạng thái mở. Mã thử chưa commit.

## OC07-WEB-LOCAL-20261222

**Nguồn, phạm vi và trạng thái.** Chủ dự án yêu cầu chuyển luồng chạy thử sang web và bố trí lại lệnh, đường dẫn. Trước đó lệnh demo mở Electron, Vite riêng và API nền chưa cho thao tác trọn quầy. Nay dùng [một lệnh web](../../README.md) và cùng nguồn Express trên loopback, PostgreSQL thử tách riêng, không cần chạy Electron. Các lệnh Windows cũ được đặt tên tường minh. Đã kiểm trên máy phát triển, chưa đưa lên VPS.

**Giới hạn.** Tái sử dụng màn hình đã có, giữ riêng tài khoản ba vai trò của bản quầy với dữ liệu giả. Tách [API vị trí có xác thực máy](../../src/backend/bootstrap/web-access.ts) theo LAN-02, LAN-03, LAN-05 và POS-01. Bộ chạy cục bộ chỉ nhằm kiểm thao tác. HTTP tại máy không áp dụng cho máy chủ OC-07. Giữ yêu cầu HTTPS, cấp quyền rõ ràng, nguồn ghi duy nhất và quy trình Stitch cho giao diện mới. Xem [bằng chứng](../process/evidence/oc07-web-local-2026-12-22.md) và [checklist 19/229](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Các bước 6.1, 6.11 và 6.19 còn mở cho bản đích.

## OC07-BRD-POSITIONS-20261222

**Nguồn và trạng thái.** Chủ dự án yêu cầu đánh giá [hai tài liệu BRD](../requirements/oc07-brd-review.md) trước khi tiếp tục backend sáu vị trí trên main `053ded3`. Ghi nhận 10 câu trả lời trực tiếp sau W1–W9 và yêu cầu tiếp theo tạm dừng tính công, vật tư y tế. Ưu tiên luồng chính. Giữ nguyên 112 mục gốc và lịch sử nguồn. Chưa xác nhận thay đại diện cơ sở hoặc mở triển khai thật.

- D01. Giờ làm cá nhân do nhân viên tự đặt, tăng ca do Điều phối chỉnh. Mốc ngừng nhận mặc định trước cuối ca 20 phút, 11:40 tương ứng 11:20. Mục tiêu 30 phút liên tục đủ nguồn lực là ưu tiên mềm cho người đến thật. Chỉ dồn việc chưa bắt đầu. Sau khám sáng mà không đủ thời gian, chuyển nguyên phần điều trị chưa bắt đầu sang chiều, giữ kết quả, xác nhận lại có mặt, không ghi thêm lần khám. Không suy từ lịch dự kiến ra hồ sơ thực hiện.
- D10 bổ sung W4. Quyền Đo riêng và liên kết y tế, Tiếp nhận trong hàng chờ ca hiện hành, Hướng dẫn và bác sĩ theo lượt được giao. D11. Điều phối giao đích danh, người nhận bắt đầu và hoàn tất, không kèm quyền ghi thay.
- D07 cập nhật cách hiểu gộp ở 17C/19A. Hàng Hồ sơ chuyển từ chung sang đích danh, lưu vết bàn giao. Bác sĩ kiêm nhiệm vẫn theo W5. Hoàn thiện không tự cấp quyền ra viện. Ghi ra viện phải có quyền riêng, căn cứ trên quyết định chuyên môn có trước. Dừng tính công và vật tư, giữ người làm và mốc việc thật. Ràng buộc giá đã kiểm trước chỉ đạo giữ nguyên.
- Q86–88. Đã tái hiện lịch thiên về người từng làm khi có người khác đủ cả buổi. Sau khi xét khả thi, bảo vệ hàng chờ, số lượt kịp và thời gian chờ, xét trọn buổi rồi số lần đổi giữa các thủ thuật liền kề, tiếp theo mới xét lịch sử hoặc tải.

**Truy vết.** [POS-05/09/15/19/28/29](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) · [ADR-0002 và ADR-0003](../../openspec/changes/enable-multi-workstation-clinic-workflow/adr-index.md) · [Kiểm chứng và phần còn mở](../process/evidence/oc07-web-positions-2026-12-22.md) · [Checklist](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Phạm vi chỉ gồm dữ liệu giả cục bộ, không phát hành hoặc cấp vị trí tự động cho người dùng cũ.

## OC07-CLINICAL-FLOW-20261222

**Luồng lâm sàng web cục bộ qua sáu vị trí.**

**Nguồn và trạng thái.** Chủ dự án yêu cầu tiếp tục backend theo OpenSpec, ưu tiên đi hết luồng sáu vị trí. Giữ quyết định D01, D07, D10, D11 theo [đối chiếu BRD](../requirements/oc07-brd-review.md). Tính công, phân bổ tiền công và vật tư y tế tạm hoãn. Triển khai trên main `053ded3` cộng thay đổi cục bộ, dùng dữ liệu giả. Chưa duyệt nghiệm thu, phát hành hay chuyển cơ sở dữ liệu thật.

**Trước và sau.** Trước đợt này hai trạm đọc việc mẫu, đo, giao hướng dẫn, bàn giao hồ sơ và chỉnh giờ. Nay Tiếp nhận có thể tạo, tra và nhận đúng một lượt. Bác sĩ chỉ bắt đầu sau khi nhận việc, có thể chốt kết quả trước và bổ sung sau. Khi chuyển buổi, quầy xác nhận lại có mặt và đối chiếu sổ theo phiên bản. Điều phối duyệt phương án còn hợp lệ. Kỹ thuật viên thao tác đúng pha. Bác sĩ kết thúc liệu trình có căn cứ và chuyển đúng người phụ trách. Hồ sơ trả bổ sung phần căn cứ kết thúc cho người ký, kiểm lại, hoàn thiện và ghi nhận ra viện bằng quyền riêng.

**Giới hạn.** Quyết định chuyên môn do người có quyền thực hiện. Đến hạn, thay ca hay báo cáo không tự tạo chẩn đoán, lượt khám hoặc kết quả điều trị. Theo W6 và POS-14, người có quyền ghi thay riêng tại Điều phối hoặc Hướng dẫn được ghi nhận hoàn tất pha thực tế với lý do, nguồn và giờ thực. Hướng dẫn còn phải được giao đúng lượt. Giữ người thực hiện theo pha và người nhập theo phiên. Chưa bật đính chính sau ra viện hay tạo UI khi chưa có Stitch tương ứng. Không triển khai tính công, vật tư hoặc Cloudinary.

**Truy vết.** [LAN-04](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md) · [POS-02/03/04/05/07/09/14/15/28](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) · [ADR-0002/0003](../../openspec/changes/enable-multi-workstation-clinic-workflow/adr-index.md) · [Kết quả và cách chạy](../process/evidence/oc07-clinical-flow-2026-12-22.md) · [Checklist](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md).

## OC07-TREATMENT-EXCEPTIONS-20261222

**Nguồn và phạm vi.** Chủ dự án giao tiếp tục backend OC-07, ưu tiên ngoại lệ, điều trị nhiều pha và mục tiêu khoảng trống liên tục 30 phút. Áp dụng D01, D10, W7A và [đối chiếu BRD](../requirements/oc07-brd-review.md). Thực hiện cục bộ trên main `053ded3` cùng thay đổi đang làm. Tiếp tục hoãn tính công và vật tư y tế.

**Thay đổi.** Trước đây đã có luồng cơ bản, chặn sau lần bắt đầu đầu tiên trong ngày và chưa có lệnh web xử lý các ngoại lệ này. Nay tách phê duyệt tổng suất theo bệnh nhân và ngày Việt Nam khỏi xác nhận vượt số buổi theo lượt. Bác sĩ ký chỉ định xác nhận tổng trong ngày khi hết suất. Điều phối phải được cấp riêng quyền vượt hoặc dừng hẳn. Ghi người thực hiện theo từng đoạn bàn giao, không cộng buổi khi chỉ dùng giường hoặc khi bảo lưu. Ghi nhận tiếp xúc trước điều trị là tùy tình huống. Nếu bắt đầu trực tiếp thì hệ thống vẫn ghi tiếp xúc cùng lúc.

**Giới hạn.** Cho phép đúng cặp chạy máy với làm trực tiếp khi có căn cứ ở gói, chính sách và chỉ định bác sĩ cho lượt đó. Mặc định tuần tự. So sánh khoảng trống sau các ưu tiên đã chốt. Chưa dùng khoảng dự kiến để giữ nguồn lực, thêm bệnh nhân, thay đổi giờ thực hoặc hứa chắc khả năng tiếp nhận. Chưa mở đổi giường theo chỉ định bổ sung giữa lượt qua web. Không tự cấp quyền tài khoản cũ, triển khai lên VPS hoặc nghiệm thu thay phòng khám.

**Truy vết.** [POS-09/13/14/29](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) · [Checklist](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) · [Kiểm thử và giới hạn](../process/evidence/oc07-treatment-exceptions-2026-12-22.md).

## OC07-NAVIGATION-20261222

**Nguồn và trạng thái.** Ngày 22/12/2026, chủ dự án chốt bảy module nghiệp vụ web theo đề xuất và giao phân tích riêng Điều phối trước Stitch. Đã chốt cách nhóm chức năng. Các phương án chi tiết ĐP01–ĐP08 còn chờ trả lời, không suy thành phê duyệt của khách hàng.

**Trước và sau.** Trước đây brief W01–W70 nhóm theo vị trí và màn hình dùng chung. Nay dùng bảy nhóm Điều phối, Bệnh nhân, Khám và điều trị, Hồ sơ, Báo cáo, Danh mục và Hệ thống. Điều phối có Bảng điều phối, Lịch nguồn lực, Phòng thủ thuật và Ca làm việc. Hướng dẫn và Thực hiện thủ thuật thuộc Khám và điều trị. Thông tin bệnh nhân tách khỏi hàng xử lý Hồ sơ. Danh mục quản lý bảng giá, Báo cáo xem giá trị theo quyền. Giữ hoãn tính công và vật tư y tế.

**Phạm vi.** Bảy nhóm cho điều hướng không thay sáu vị trí làm việc, hai vai trò quản lý, ba miền nghiệp vụ bên trong backend hoặc cấu trúc năm tầng. Giữ giới hạn dữ liệu và hành động theo vị trí, quyền riêng và đối tượng. Không mở thêm quyền, thay OpenSpec, tạo giao diện hay đánh dấu hoàn thành đầu việc.

**Truy vết.** [Phân tích, phương án và giới hạn bằng chứng](../requirements/oc07-dispatch-review.md) · [POS-01/06/07/09/13/14/19/23/28/29/30](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) · [LAN-04/05](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md) · [D01, D10, D11](../requirements/oc07-brd-review.md) · [Kết quả cục bộ trước đây](../process/evidence/oc07-treatment-exceptions-2026-12-22.md).

## OC07-DISPATCH-20261223

**Nguồn và trạng thái.** Ngày 23/12/2026, tiếp nối [bảy module](#oc07-navigation-20261222), chủ dự án chọn 1A, 2A, 3A, 4B, 5A, 6B, 7A, 8B. Hai lần làm rõ sau đó chốt loại bệnh chính, ưu tiên cùng người có điều kiện và bác sĩ đủ năng lực trực tiếp làm bước Kéo. Đây là quyết định nghiệp vụ của chủ dự án, không thay kết luận chuyên môn hay phê duyệt triển khai.

**Trước và sau.** Tám lựa chọn Điều phối trước Stitch đã có kết luận. ĐP01A mặc định Chờ phân giường và thấy tổng cả năm nhóm. ĐP02A duyệt nguyên nhóm tức thời sau xem trước. ĐP03A hoàn tất hướng dẫn nếu đã giao trước phân giường, độc lập với đã đo. ĐP04B quyền đổi chế độ chung tách khỏi duyệt nhóm. ĐP05A lịch theo giường từng phòng. ĐP06B chỉ ra cả khoảng ngắn đủ phương án. ĐP07A dùng chung sơ đồ với góc nhìn phòng. ĐP08B không tự kéo dài giờ nhân viên, việc mới vượt mốc gốc cần giờ cá nhân đủ cả đệm.

**Bổ sung W7A.** Từ điều kiện cặp pha và chỉ định chung sang cấu hình có phiên bản của loại bệnh chính trên lượt. Không suy phép từ loại kèm. Đủ căn cứ và đủ nguồn lực mới xét chèn trong lúc máy chạy. Khi hiệu quả tương đương, ưu tiên người đủ năng lực kiêm nhiệm cùng người bệnh và giường nếu quy trình vẫn bảo đảm giám sát. Nếu chỉ thiếu điều kiện kiêm nhiệm, tìm người thứ hai rồi tuần tự hợp lệ. Kéo yêu cầu bác sĩ trực tiếp theo cấu hình, dùng cùng lịch với khám. Một người một giường và thời lượng 5/20 phút là bối cảnh và ví dụ. Không ghi cứng, không cho phép mặc định.

**Kiểm chứng.** Chủ dự án yêu cầu kiểm liên kết các luồng dữ liệu. [Báo cáo 23/12](../process/evidence/oc07-data-flow-2026-12-23.md) và [33 bảng](../process/evidence/oc07-table-links-2026-12-23.md) ghi các phép thử trên main 053ded3 cùng thay đổi cục bộ. Phát hiện ĐP03A và ĐP08B chưa đạt qua API. Giữ mở tám việc bổ sung 2.30, 3.10, 4.45, 5.27, 6.23, 7.50, 7.51 và 8.25. Giữ 51 việc đã đánh dấu. Bổ sung nghiệp vụ không xác nhận các bước phát triển, UI, nghiệm thu hoặc phát hành.

**Truy vết.** [Điều phối](../requirements/oc07-dispatch-review.md) · [Quy tắc theo loại](../requirements/configurable-dispatch.md#kết-hợp-theo-loại-bệnh-chính) · [POS-01-S4, 06-S4, 19-S5, 23-S5, 25-S3…S5, 28-S3…S5, 29-S6…S13](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) · [LAN-04-S6/S7](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md) · [Kế hoạch](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). [Bệnh nhân BN01–BN08](../requirements/oc07-patient-review.md) mới ở bước lấy ý kiến. Tiếp tục hoãn tính công và vật tư y tế.
