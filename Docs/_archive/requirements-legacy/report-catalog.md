# Report Catalog và đối soát nội bộ

Cập nhật 13/11/2026 theo [đối chiếu phạm vi v0.3](dispatch-scope-reconciliation.md): hướng tự điều phối thay manual-only; các chi tiết mới vẫn Draft, chưa G2/G3. Khi có khác biệt, đọc DSP/SIM và bảng impact trước mô tả v0.2 bên dưới. RC-04/05 và xuất báo cáo tiếp tục Candidate theo DEC-011; metrics mô phỏng không trộn với actual/report vận hành.

| Thuộc tính | Giá trị |
| --- | --- |
| ID / phiên bản | RPT-CAT-001 / 0.2 |
| Trạng thái | Draft; catalog được soạn để review, không là biểu mẫu báo cáo cơ quan quản lý |
| Owner / ngày | Chủ dự án / 12/11/2026, Asia/Bangkok |
| Cơ sở | [Review mục 5C](reviews/2026-11-12-ba-pm-review-source.txt), US-RPT-01–05, BR-27/28/32; Q02/Q06/Q07 |

Chủ dự án trả lời trong cuộc trao đổi: “Đề xuất để review, chưa thêm vào Must-MVP” cho xuất báo cáo đối soát. Vì vậy US-RPT-04/05 và khả năng tạo gói đối soát/xuất dưới đây là Candidate, không tự đưa vào phạm vi bắt buộc EP08. Báo cáo cơ bản US-RPT-01–03 vẫn giữ hướng MVP cũ; không tự thêm doanh thu hoặc hồ sơ bệnh án.

## 1. Danh mục đề xuất

| Report ID / tên | Nguồn / hạt dữ liệu | Bộ lọc / thời điểm tính | Quyền xem và dữ liệu | Xuất / đối soát |
| --- | --- | --- | --- | --- |
| RC-01 Lượt hoàn tất và chờ | Session actual + ReadyAt; một session/quan sát chờ, công thức ở AC-RPT-01 | Cơ sở/ngày/ca, kỳ [from,to), timezone; DataAsOf và metric version | Owner có aggregate permission; Lead theo scope. Count phiên và người bệnh riêng, coverage mốc thời gian | UI thuộc RPT-01; xuất Candidate. Đối chiếu danh sách session hợp lệ, excluded reason và count |
| RC-02 Nguồn lực | Actual direct/occupied intervals, shift, nghỉ/vắng và downtime; một tài nguyên/kỳ | Loại/mã nguồn lực, ngày/ca; snapshot cùng cutoff, công thức version | Aggregate theo quyền; không suy khả dụng hiện tại từ utilization; monitoring/turnover riêng | UI thuộc RPT-02; xuất Candidate. Tái tính union intervals/mẫu số/coverage trên dữ liệu giả độc lập |
| RC-03 Continuity | Completed session, historical primary và eligibility snapshot lúc duyệt; một repeat session đủ điều kiện | Kỳ hoàn tất/cơ sở; history cutoff và metric version | Aggregate theo quyền, hiển thị số included/excluded và missing eligibility | UI thuộc RPT-03; xuất Candidate. Reconcile tử/mẫu với session IDs giả danh đúng snapshot |
| RC-04 Bảng kê điều phối đối soát | Plan revision/assignment, reservation, actual task/release; một session và chi tiết công đoạn có khóa liên kết | Cơ sở/kỳ/trạng thái/nguồn lực, IncludedAsOf; planned/actual tách | Quyền xem chi tiết riêng; mã giả danh mặc định, trường nhận diện cần quyền riêng | Candidate RPT-04/05. So planned/actual, source status, revision và lý do sai lệch; không thay y lệnh/bệnh án |
| RC-05 Nhật ký thay đổi và lần xuất | Audit hành động và export job/manifest; một thao tác/lần xuất | Kỳ, actor theo quyền, object/correlation; cutoff xác định | Audit/report-audit permission riêng; không tự mở cho mọi Admin/Owner | View/xuất Candidate theo RPT-04/05; đối chiếu request -> kết quả -> manifest -> người nhận do operator khai theo policy |

Không tự gọi RC-04/05 là “hồ sơ pháp lý” hoặc “báo cáo chuẩn Bộ Y tế”. Phạm vi/biểu mẫu/căn cứ xử lý dữ liệu thực tế cần chủ thể có thẩm quyền xác nhận; các viện dẫn trong review chưa được bộ catalog này dùng để kết luận tuân thủ.

## 2. Hợp đồng một lần xem hoặc xuất

Các trường đề xuất: ReportId, DefinitionVersion, ReportRunId, RequestedBy, Scope/Filters, Timezone, PeriodFrom/To, DataAsOf, DataRevisionOrWatermark, GeneratedAt, Included/ExcludedCounts và Reasons, FieldProfile, OutputFormat, Status. Lần xuất thêm ExportId, quyền xuất, số dòng, file checksum, người yêu cầu/mục đích theo policy và audit correlation. Không nhúng toàn bộ dữ liệu nhận diện vào audit.

Cutoff xác định “dữ liệu đã biết ở lúc chốt”, không chỉ điều kiện ngày nghiệp vụ. Sự kiện actual được bổ sung muộn sau cutoff không sửa âm thầm bản đã xuất; lần chạy lại phải có ReportRunId/watermark mới, chỉ ra điều chỉnh nếu so với lần trước. Nếu nguồn/read model chưa đủ đến cutoff, báo incomplete/stale hoặc từ chối tạo gói đối soát hoàn chỉnh, không ghi “đã chốt đủ”.

Người dùng chọn report, kỳ và field profile được phép -> hệ thống kiểm quyền và dữ liệu -> xem preview/count/coverage -> yêu cầu xuất nếu story Candidate được chấp thuận -> tạo manifest và kết quả. Tạo file và tải file đều kiểm quyền còn hiệu lực; link/tên file không là quyền truy cập. File nhạy cảm tạm lưu và thời hạn tải phải được chốt trong design, chưa mặc định lưu công khai hoặc vô hạn.

## 3. Quy tắc xuất đề xuất

- CSV UTF-8 là định dạng dữ liệu Candidate ban đầu; bản in/PDF là Candidate riêng chưa tự đưa vào estimate MVP. Chốt định dạng chính xác trước code RPT-05. Hiển thị schema/đơn vị/thời gian rõ, giữ mã như text và có phương án import không mất số 0 đầu.
- Không thực thi công thức; giá trị text có thể bị spreadsheet hiểu là công thức khi mở phải được xuất dưới dạng an toàn theo format đã chọn và được thử trong engine đích. Truy vết giá trị gốc/cách biểu diễn, không thay mã để tránh nguy cơ rồi dùng mã đã đổi làm khóa đối soát.
- Không xuất chẩn đoán/y lệnh chi tiết, secret hoặc trường ngoài quyền. Phạm vi xem aggregate không tự cho xuất danh sách nhận diện. Kiểm filter/scope trên server, kể cả request trực tiếp và lúc tải lại.
- Gói vượt giới hạn phải báo giới hạn hoặc tạo theo partition có manifest tổng; không tự cắt dòng mà báo đã xuất đủ. File hỏng/timeout/failed không được audit như đã giao thành công; một lần tạo thành công không chứng minh người nhận đã nhận hoặc cơ quan quản lý đã chấp thuận.
- Phải phân biệt requested/generated/downloaded/failed/expired; lưu actor/time/result tương ứng. Quyền bị thu hồi trước download chặn tải, không xóa dấu vết request cũ. Audit retention và xóa file tạm chờ Q06/G3.

## 4. Kịch bản đối soát đề xuất

1. Chọn một kỳ và snapshot giả có định danh; liệt kê dữ liệu đầu vào hợp lệ, loại trừ và version công thức.
2. Đếm/recompute độc lập RC-01–03 theo cùng tập nguồn và cutoff; tách lỗi thiếu actual khỏi quan sát 0.
3. So RC-04 theo SessionId/PlanRevisionId/TaskId/ResourceId; ghi các dòng không khớp và nguyên nhân, không sửa nguồn chỉ để khớp báo cáo.
4. Đối chiếu số dòng với manifest và checksum file; nếu có event đến muộn, tạo bản mới và so delta, giữ bản cũ.
5. Kiểm scope/field của tài khoản có/không có quyền, thất bại giữa tạo/tải, download sau thu hồi và mở CSV trong engine đích nếu định dạng được chọn.

## 5. Điều kiện chuyển sang implementation

Phải có quyết định scope cho US-RPT-04/05, RC nào được thực hiện, format, trường, quyền, cutoff/read model consistency, giới hạn/thời hạn file và estimate riêng. Hiện mới có AC-RPT-04A/B và AC-RPT-05A–C Proposed / Not Run; không dùng tài liệu này như phê duyệt export hoặc release.
