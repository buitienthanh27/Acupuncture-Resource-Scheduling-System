# Bộ yêu cầu MVP ClinicFlow để review

| Thuộc tính | Giá trị |
| --- | --- |
| ID / phiên bản | REQ-PACK-001 / 1.0 (Scope Locked) |
| Ngày ghi | 27/11/2026, Asia/Ho_Chi_Minh (cập nhật từ v0.3 ngày 13/11/2026) |
| Owner | Chủ dự án; cập nhật đồng bộ sau kiểm toán Production Readiness và phiên `grill-me` |
| Trạng thái | **MVP Scope Locked (`DEC-PRODUCT-022..034`, `DEC-TECH-002`)** — Sẵn sàng cho HLD/LLD & Implementation (`0%` code tại thời điểm khóa) |
| Mục tiêu | Khóa chính thức phạm vi MVP gọn, an toàn, không overengineering; đọc **[MVP Scope Baseline v1.0](mvp-scope-baseline-v1.md)** làm mốc hiện hành cao nhất |

> **QUAN TRỌNG (Cập nhật v1.0 ngày 27/11/2026):** Toàn bộ các câu hỏi mở `REQ-Q01..09` và `D-*` của v0.3 đã được chủ dự án chốt dứt điểm qua phiên `grill-me` (`DEC-PRODUCT-022..034` và `DEC-TECH-002` trong [records.md](../process/records.md)). Tài liệu **[MVP Scope Baseline v1.0](mvp-scope-baseline-v1.md)** là bản quy chiếu phạm vi hiệu lực cao nhất để thiết kế HLD/LLD và lập trình; các phần dưới giữ nguyên lịch sử đối chiếu v0.1–v0.3.

Đây là điểm đọc chính cho bước chuẩn bị yêu cầu. Bộ này chọn Product Backlog có cấu trúc thay cho việc lập thêm BRD và SRS chứa cùng nội dung. [Discovery v0.7](../discovery/overview.md) giữ nguồn phân tích và các quyết định cũ; các file bên dưới tổ chức yêu cầu và tiêu chí review mới. Không sửa DOCX/PDF/Excel gốc. **Đọc [đối chiếu phạm vi v0.3](dispatch-scope-reconciliation.md) trước:** nguồn chuyển chat bổ sung tự điều phối, 9 giường ban đầu, ca và khám đầu liệu trình. Chỗ còn mô tả manual-only ở lịch sử v0.2 không là hướng hiện hành.

Backend baseline được đổi ngày 16/11/2026 theo DEC-TECH-001: Node.js 24 LTS + NestJS + strict TypeScript; giữ PostgreSQL và React/Vite. [ADR nền tảng](../../openspec/changes/establish-clinicflow-local-foundation/adr/0001-adopt-nodejs-nestjs.md) ghi rationale/impact; các evidence .NET trước đây là lịch sử, không là prerequisite hiện hành.

## 1. Thứ tự đọc

| Thứ tự | Tài liệu | Kết quả cần review |
| --- | --- | --- |
| 1 | [Đối chiếu phạm vi v0.3](dispatch-scope-reconciliation.md), rồi [xử lý review BA/PM](review-resolution.md) | Hướng nào đã đổi, dữ kiện và đề xuất nào còn chờ xác nhận; không giả 18 issue gốc chưa được cung cấp |
| 2 | [Product Backlog](product-backlog.md) | 35 stories trong inventory: 30 cũ và 5 bổ sung; review lại priority/dependency/estimate cho scope tự điều phối |
| 3 | [Business Rules và mô hình nghiệp vụ](business-rules-and-model.md) | 32 rules, quyền, workflow và ownership ứng viên |
| 4 | [Luồng tiếp nhận, board và thông báo](operational-workflows.md) | Tra/tạo tham chiếu, trạng thái đa chiều, độ mới, trigger/recipient và acknowledge |
| 5 | [Data/state contracts](data-and-state-contracts.md) | Trường/cardinality/transition và câu hỏi transaction trước G3 |
| 6 | [Report Catalog](report-catalog.md) | Báo cáo cơ bản và phần đối soát/xuất Candidate theo lựa chọn người dùng |
| 7 | [Acceptance Criteria](acceptance-criteria.md), [DSP](../../openspec/changes/introduce-configurable-automatic-dispatch/specs/configurable-automatic-dispatch/spec.md), [SIM](../../openspec/changes/introduce-configurable-automatic-dispatch/specs/dispatch-simulation-evaluation/spec.md) | Giữ 83 ví dụ cũ và 28 scenario OpenSpec bổ sung; manual là fallback, mọi scenario Not Run |
| 8 | [NFR](nonfunctional-requirements.md) | 15 NFR, gồm freshness/notice và export Candidate; chưa chốt ngưỡng mới |
| 9 | Mục 4–5 của trang này | Điểm còn mở, phạm vi cần quyết định và điều kiện chuyển bước |

## 2. Nguồn và cách hiểu trạng thái

Nguồn gốc: [inventory/hash](../discovery/source-inventory.json), [DOCX v2](../ClinicFlow_Phan_tich_nghiep_vu_va_Thiet_ke_he_thong_v2.docx), [PDF v2](../ClinicFlow_Phan_tich_nghiep_vu_v2.pdf), [workbook 19 sheet](../ClinicFlow_EPICS_Phase123_MoRong_v2.xlsx). Locator sheet/cell hoặc mục DOCX ở backlog cho phép đối chiếu; tham chiếu DISC-Rxx dẫn tới [registry discovery](../discovery/overview.md#7-registry-yêu-cầu-sơ-bộ-có-nguồn). EP01–EP13 là epic của nguồn, US-* và BR-* ở bộ này là ID mới; không đồng nhất US/BR cùng số ở sheet cũ.

Nguồn phản hồi bổ sung là [review BA/PM do người dùng cung cấp](reviews/2026-11-12-ba-pm-review-source.txt), phạm vi 10 Markdown v0.1, và [hỏi đáp điều phối chuyển chat](../discovery/sources/2026-11-13-dispatch-interview-source.txt). Chưa nhận file riêng REV-01–REV-18. DEC-PRODUCT-011 vẫn giữ xuất đối soát là Candidate. DEC-012–018 ghi hướng/dữ kiện từ nguồn mới, trong đó DEC-012 thay hướng manual-only của DEC-001; DEC-019 ghi cách diễn đạt đệm đề xuất theo phản hồi trực tiếp, chưa tự phê duyệt policy.

- **Confirmed direction:** dùng DEC-PRODUCT-001–018 đúng phạm vi và quan hệ thay thế trong đối chiếu v0.3. Không hỏi lại mục tiêu tự chọn việc, 9 giường cấu hình, hai kênh intake hoặc kiêm nhiệm; chi tiết objective/auto permission còn phải review. Continuity lịch sử giữ nguyên, không tự cho thuật toán giữ lượt chờ người cũ.
- **Proposed detail:** stories, rules, AC, ma trận quyền và ngưỡng NFR mới là đề xuất diễn đạt để review. SHALL/MUST trong bản nháp mô tả hợp đồng được đề xuất, không là lời xác nhận đã được khách hàng ký.
- **Unknown:** dữ kiện chưa có; ghi owner theo vai trò cần xác nhận, task bị ảnh hưởng và điều kiện giải quyết. Chưa có người phía cơ sở nhận trách nhiệm chỉ từ việc ghi tên vai trò.
- **Not Run:** chưa có implementation hoặc thực thi test; mọi AC/NFR ở bộ này hiện ở trạng thái đó.

Các ví dụ dùng người, mã và trị số giả chỉ để kiểm tra phần mềm nội bộ. Không đưa trị số giám sát, công đoạn hoặc buffer giả vào cấu hình áp dụng tại phòng khám. Tài liệu này không xác minh hiệu lực pháp lý/chuyên môn của nguồn tham khảo và không dùng chúng để tự tạo chỉ định.

## 3. Phạm vi kế hoạch

Giữ intake nhập tay và Excel, quyền/config, actual và báo cáo cơ bản. Tự chọn/giao công việc tiếp theo và tính lại phần chưa chạy nay nằm trong phạm vi đang đặc tả; không còn đẩy toàn bộ tự điều phối sang Phase 2. Optimizer toàn cục/top-k, tổ hợp ngoài rule đã hỗ trợ, phân tích sâu và HIS hai chiều chưa tự được thêm. Sửa lịch thủ công có kiểm tra, stop/override theo quyền và bảo toàn running là kiểm soát đi kèm.

V0.2 bổ sung chi tiết Proposed cho intake trước phân công, board và nhắc việc trong ứng dụng. Report Catalog được soạn để review; US-RPT-04/05 và NFR-15 vẫn Candidate theo DEC-PRODUCT-011. Cơ quan quản lý kiểm tra/biểu mẫu pháp lý và việc xuất PDF không được tự đưa vào scope đã chốt. [ROM](product-backlog.md#thứ-tự-và-ước-lượng-sơ-bộ-để-review) 186–310 giờ công có độ tin cậy thấp, chưa là cam kết trong một tháng; re-estimate theo actual, không tự cắt epic để làm đẹp hạn.

Đề xuất triển khai mới: foundation -> contracts/quyền/cấu hình/intake -> engine và validator với fixture -> authoritative auto/manual commit và actual -> board/mô phỏng/báo cáo. Xem [change tự điều phối](../../openspec/changes/introduce-configurable-automatic-dispatch/proposal.md) để review spec/design/ADR/tasks theo lát cắt. ROM 186–310 giờ ở v0.2 là ước lượng lịch sử của scope cũ, cần lập lại, không là estimate cho scope mới. Không cần thiết kế mọi module trước phần độc lập; tài liệu không tự chốt **Quality Gate**.

Foundation [proposal/spec/design/tasks](../../openspec/changes/establish-clinicflow-local-foundation/proposal.md) là hợp đồng kỹ thuật riêng, 8 requirements và 21 tasks, vẫn 0/21. Change tự điều phối chứa 14 requirements/28 scenarios sau DEC-021, design và ADR Proposed, tasks chưa làm. Mô phỏng đầu ưu tiên số lượt hoàn tất trong ca trước, thời gian chờ sau; chi tiết metrics/budget còn review. DEC-021 xác định ca là tham chiếu, ghi nhận nghỉ/ngừng nhận nếu có; không bắt chốt cutoff/overtime để tiếp tục và không tự chặn khi chưa có dữ kiện này. Đủ artifact không có nghĩa đạt DoR hoặc gate; không mở rộng foundation để chứa use case sản phẩm.

## 4. Danh sách điểm cần chốt

| ID | Nội dung cần review / đề xuất hiện có | Owner xác nhận dự kiến | Chặn phần nào / có thể tiếp tục gì |
| --- | --- | --- | --- |
| REQ-Q01 | Loại công đoạn, điều kiện bắt buộc, phạm vi config và giới hạn cấu hình ban đầu theo mô hình; chưa xây ngôn ngữ rule tùy ý | Chủ dự án; Medical Lead cho SOP thật | Chặn design/code catalog và validator tương ứng; foundation độc lập |
| REQ-Q02 | Cơ chế đăng nhập, cấp quyền đầu tiên/thu hồi và ma trận quyền mở rộng ở mô hình | Chủ dự án; Owner cơ sở cho phân công thật | Chặn IAM và use case ghi dữ liệu; không hỏi lại quyết định tách quyền/kiêm nhiệm |
| REQ-Q03 | Namespace/mã nội bộ, mẫu Excel, trường tối thiểu, xác minh y lệnh và xử lý xung đột mã theo backlog; luồng tìm/chọn/tạo PatientRef đã bổ sung, không tạo master patient HIS | Chủ dự án; người intake/Vendor khi có dữ liệu thật | Chặn intake production; có thể review contract/mẫu và dữ liệu giả |
| REQ-Q04 | SOP/trị số monitor, closeout/vệ sinh, buffer, thứ tự/kết hợp; bộ config mô phỏng đủ trường cho nội bộ | Chủ dự án cho bộ giả; Medical Lead/Lead cho áp dụng thật | Chặn xác nhận lịch/thực hiện thật; không chặn chuẩn bị dữ liệu giả và cơ chế báo thiếu cấu hình |
| REQ-Q05 | Vòng đời, hủy/sửa, actual/overrun/handover; board và workflow nhắc việc đã mô tả, còn trigger/recipient/escalation và transition ngoại lệ | Chủ dự án; Lead/Medical Lead theo thao tác thực tế | Chặn scheduling/execution tương ứng; không mặc định optimizer hoặc notification tự xử lý |
| REQ-Q06 | Công thức KPI, cutoff/coverage/quyền và catalog đã soạn; phần đối soát/xuất vẫn Candidate, cần format/field/retention nếu chọn thực hiện | Chủ dự án; Owner/IT | Chặn báo cáo tương ứng; chưa thêm doanh thu hoặc export vào Must-MVP |
| REQ-Q07 | Profile tải/thiết bị, latency/recovery/session và freshness/delivery ngưỡng đề xuất trong NFR; export limits chỉ áp dụng Candidate khi được chọn | Chủ dự án; Owner/IT cho mục tiêu vận hành | Chặn baseline NFR và quyết định nghiệm thu dựa trên các ngưỡng này; không tự coi là SLA |
| REQ-Q08 | Ownership intake, actual, reservation, audit và identity; cơ chế nhất quán khi duyệt qua context | Chủ dự án trong review thiết kế | Chặn tạo module/schema và use case liên quan; sơ đồ hiện là ứng viên |
| REQ-Q09 | Chấp nhận nội bộ cho đúng scope/version; estimate/capacity và các điều kiện G1–G4 liên quan | Chủ dự án | Chặn ghi Ready/Approved thiếu căn cứ; kế hoạch một tháng đã biết nhưng chưa là estimate chắc chắn |

Các mục được giải quyết theo lát cắt phụ thuộc, không bắt đóng tất cả trước mọi công việc. [D-BUF/AUTO/MON/END/OBJ/DATA/BOUND](dispatch-scope-reconciliation.md#6-các-câu-hỏi-còn-chặn-phần-phụ-thuộc) cụ thể hóa Q01–09 theo nguồn mới; phần scope đệm đã có cách diễn đạt đề xuất, không hỏi lại như chưa nhận phản hồi. Câu trả lời mới bổ sung record có nguồn/version, không tự gán trạng thái Confirmed cho chi tiết thuật toán.

## 5. Checklist chuyển bước

| Bước | Bằng chứng cần có | Tình trạng tại v0.3 |
| --- | --- | --- |
| Tài liệu tối thiểu | Backlog + stories/AC + rules/model + NFR có ID/nguồn/điểm mở | Đã soạn để review; chưa là nghiệm thu nội dung |
| G1 liên quan | Charter/scope, nguồn lực/estimate có giả định, risks và quyết định đúng phạm vi | Discovery mục 11–12 có Draft; chưa tự ghi Approved |
| G2 của lát cắt | Danh sách story/BR/AC/NFR xác định, các câu hỏi chặn được xử lý và quyết định gắn version/hash | Pending review |
| G3 của lát cắt | Ownership, invariant/transaction, API/UI/data/quyền và ADR đáng kể nếu có | Mô hình ứng viên; chưa là thiết kế chi tiết được duyệt |
| G4 của task | **Definition of Ready**, tool/dependency, cách kiểm tra, năng lực và rủi ro | Xét riêng từng task sau khi scope được chốt |
| Sau implementation | Revision/diff, checks actual, self-review và verify | Not Run; không đổi checkbox bằng việc soạn tài liệu |

Khung foundation được tạo để chứng minh build/chạy; không dùng kết quả build của chính foundation như điều kiện vòng tròn trước khi được phép tạo nó. Preflight xác định prerequisite và scope có thể làm; kết quả build/provider là đầu ra bắt buộc trước khi đóng change. Thiếu SDK/database giữ Failed/Not Run đúng thực tế, không retarget hoặc tự miễn kiểm tra.

Trước apply cần kiểm tra lại baseline planning trên `main` theo [Git discipline](../../.agents/skills/openspec-git-discipline/SKILL.md). Mọi sửa yêu cầu/design làm thay đổi planning input phải được xử lý trước phần phụ thuộc; task-progress được cập nhật theo kết quả thực hiện. Không tự commit/push/archive hoặc cấp quyền triển khai từ bộ tài liệu này.

## 6. Hiện trạng được quan sát khi soạn

Repo `main` tại `142388abe1abb97d69060fb0da39604dd92e3a46`, working tree sạch trước authoring. Planning foundation và HTML demo đã được Git theo dõi; các ghi chú cũ về chưa có checkpoint/HTML untracked trong discovery và records mô tả thời điểm trước đó. Không cần lặp lại commit checkpoint cũ. Chưa có source app, chưa cài SDK/database và chưa có tests sản phẩm; foundation vẫn 0/21 task được đánh dấu hoàn thành.

Chủ dự án đã yêu cầu tiếp tục chuẩn bị bộ tài liệu trong cuộc trao đổi sau khi dừng preflight implementation. Phạm vi hiện tại là tài liệu local. Việc người dùng trước đó cho apply không được dùng để bỏ qua lượt review yêu cầu đang được yêu cầu bổ sung.

## 7. Lịch sử

| Phiên bản | Nội dung |
| --- | --- |
| 0.1 | Tổ chức bộ yêu cầu tối thiểu từ discovery/nguồn đã đọc; thêm chi tiết đề xuất, câu hỏi và tiêu chí review; chưa ghi phê duyệt |
| 0.2 | Xử lý review nhìn thấy trong bản dán, thêm board/notice/intake flow, Report Catalog Candidate, data/state và ROM; giữ blocker thực tế/G3 mở và chưa code |
| 0.3 | Đồng bộ nguồn chuyển chat: tự điều phối, nguồn lực 9 giường có thể mở rộng, ca/khám đầu/đệm đề xuất, change DSP/SIM và fixture matrix; rebaseline scope/ROM còn chờ review |
| 1.0 | Khóa chính thức phạm vi MVP sau kiểm toán Production Readiness và 14 quyết định `grill-me` (`DEC-PRODUCT-022..034`, `DEC-TECH-002`) tại [mvp-scope-baseline-v1.md](mvp-scope-baseline-v1.md) |
