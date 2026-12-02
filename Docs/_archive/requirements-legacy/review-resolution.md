# Xử lý review BA và PM ngày 12 tháng 11 năm 2026

Cập nhật 13/11/2026 theo [đối chiếu phạm vi v0.3](dispatch-scope-reconciliation.md): hướng tự điều phối thay manual-only; các chi tiết mới vẫn Draft, chưa G2/G3. Khi có khác biệt, đọc DSP/SIM và bảng impact trước mô tả v0.2 bên dưới. RR và ROM v0.2 là lịch sử của vòng review trước; review lại scope/estimate theo nguồn mới, không đóng blocker bằng việc thêm tài liệu.

| Thuộc tính | Giá trị |
| --- | --- |
| ID / phiên bản | REQ-REVIEW-002 / 0.2 |
| Nguồn | [Bản dán review được cung cấp](reviews/2026-11-12-ba-pm-review-source.txt), giữ nguyên nội dung |
| Người review | Bản nguồn tự ghi BA/PM Review; chưa có danh tính/thẩm quyền khách hàng được xác nhận |
| Người xử lý / ngày ghi | Codex hỗ trợ chủ dự án / 12/11/2026, Asia/Bangkok |
| Kết luận hiện hành | Needs Revision là đề xuất của reviewer; chưa có phê duyệt G2 toàn MVP hoặc G3, không chuyển sang code trong vòng này |

## 1. Phạm vi và cách xử lý

Review đánh giá 10 Markdown v0.1; các điểm 8/10 và 4/10 là ý kiến reviewer trong phạm vi đó, không phải phép đo của bộ checker. Reviewer nêu giới hạn chưa có discovery/DEC/glossary/nguồn gốc; trong workspace các tài liệu này có sẵn và đã được dùng để đối chiếu phần sửa. Không thể từ đó suy ra đã có xác nhận khách hàng về SOP/quyền dữ liệu.

Bản dán nhắc một file riêng chứa REV-01–REV-18 và bốn AC mẫu, nhưng không chứa nội dung file hoặc các ID/AC đó. RR-01–RR-12 bên dưới là nhóm xử lý mới từ nội dung nhìn thấy trong bản dán, không được trình bày là bản sao 18 issue gốc. Nếu nhận được file riêng sau này, phải đối chiếu và bổ sung mapping, không đánh dấu đã review phần chưa nhận.

Trạng thái `Addressed in Draft` nghĩa đã bổ sung nội dung cụ thể để xem xét, chưa là reviewer recheck/Closed, G2/G3 Approved hoặc test Passed. `Open — external` cần dữ kiện/thẩm quyền ngoài authoring. `Open — G3` cần quyết định thiết kế và bằng chứng tương ứng; không tự đóng chỉ vì thêm bảng mô tả.

## 2. Register xử lý

| ID mới / mức theo review | Nhận xét nguồn / đánh giá đối chiếu | Thay đổi và bằng chứng nội dung | Trạng thái / owner tiếp / điều kiện đóng |
| --- | --- | --- | --- |
| RR-01 / Blocker | SOP công đoạn, monitor, closeout/kết hợp chưa được xác nhận; tài liệu đã ghi đúng Unknown | Giữ DEC-004/005/006 và Q01/Q04/Q05, thêm transition guards ở [data/state](data-and-state-contracts.md); không điền trị số thật từ ví dụ | Open — external; Medical Lead/Lead thực tế. Đóng khi có SOP/trị số/hiệu lực/phạm vi và nguồn xác nhận, hoặc chỉ duyệt bộ giả cho nội bộ rõ nhãn |
| RR-02 / Blocker | Ranh giới HIS/ClinicFlow và định danh còn thiếu; hướng không tạo EMR đã có trong discovery/DEC-003 | [Luồng tìm/chọn/tạo tham chiếu](operational-workflows.md#1-tìm-hoặc-tạo-tham-chiếu-trước-khi-đặt-tài-nguyên), BR-29, INT-05; không đưa master patient/HIS API vào MVP | Addressed in Draft về mô tả; mapping/quyền/nguồn còn Open Q02/Q03. Chủ dự án/đầu mối intake xác nhận contract và mẫu giả, Vendor khi áp dụng nguồn thật |
| RR-03 / Blocker | Booking/reservation/actual còn cần transaction owner và consistency protocol | [Data/state mục 4](data-and-state-contracts.md#4-chủ-giao-dịch-và-nhất-quán-cần-quyết-định-ở-g3) nêu chủ ứng viên, race paths và bằng chứng phải có | Open — G3, chủ dự án. Đóng sau design/ADR khi cần, constraints/protocol và PostgreSQL test plan đủ rõ; tests runtime sau implementation |
| RR-04 / Blocker | Quyền và xử lý dữ liệu bệnh nhân thật chưa được chấp thuận | Giữ ma trận quyền/NFR-04/05; bổ sung quyền board/notice/report/download và nguyên tắc tối thiểu. Không coi trích dẫn luật trong review là kết luận áp dụng | Open — external/G3 Q02/Q06; Owner/IT/người có thẩm quyền xác nhận scope dữ liệu, căn cứ/quyền/retention và thiết kế kiểm soát trước dữ liệu thật |
| RR-05 / High | Board thiếu trạng thái/độ mới/nguồn lực liên quan | [Board spec](operational-workflows.md#2-bàn-trực-ban-của-lead), BR-30, US-SCH-05, AC-SCH-05A–D, NFR-13 | Addressed in Draft; chủ dự án/Lead review trường và stale policy. Đóng tài liệu sau recheck, chưa có UI/tests |
| RR-06 / High | Nhắc hết giờ/quá giờ/vệ sinh chưa đủ workflow | [Notice workflow](operational-workflows.md#4-thông-báo-vận-hành-tối-thiểu), BR-31, US-EXE-05, AC-EXE-05A–D, NFR-14 | Addressed in Draft; Q04/Q05/Q07 chốt trigger/recipient/escalation. Không bảo đảm giao offline hoặc thay SOP |
| RR-07 / High | Báo cáo cần catalog, cutoff, quyền xuất/audit/đối soát | [Report Catalog](report-catalog.md), BR-32, US-RPT-04/05, AC-RPT-04A/B và 05A–C, NFR-15 | Addressed in Draft; **Candidate** theo câu trả lời chủ dự án, chưa Must-MVP. Cần quyết định scope/format/quyền/retention, reviewer recheck trước đóng |
| RR-08 / High | Tất cả stories Must, thiếu thứ tự/estimate | [ROM và checkpoint](product-backlog.md#thứ-tự-và-ước-lượng-sơ-bộ-để-review): nhóm F0–F5, 186–310 giờ đề xuất, C1 12–24 giờ riêng; 28 Proposed Must và 2 Candidate | Addressed in Draft; chủ dự án chốt capacity/assumptions Q09, re-estimate sau actual. Đây không phải cam kết một tháng hoặc estimate có velocity |
| RR-09 / High | Data dictionary/cardinality/transition chưa đủ chi tiết | [Logical contracts](data-and-state-contracts.md), bảng trường/bắt buộc/ownership, cardinalities và actor/guard/failure/retry | Partially addressed in Draft; Q01–05/Q08 còn mở, ERD vật lý/API/aggregate/schema và transition ngoại lệ cần G3 theo lát cắt |
| RR-10 / Giới hạn nguồn | Reviewer chưa có discovery/DEC/glossary gốc để kiểm chứng | README giữ link nguồn/hash; DEC-001–010 vẫn được tái sử dụng, không sửa DOCX/Excel hoặc tạo biên bản phỏng vấn | Giới hạn reviewer được ghi nhận; không tự tuyên bố đã xác nhận nguồn chuyên môn. Có thể gửi source links cho lượt review sau |
| RR-11 / Nguyên tắc cần giữ | Monitoring khác rảnh, atomic approve và continuity được đánh giá tốt | BR-06–11/20–24 và AC cũ giữ nguyên ID; bổ sung board/notice không thay nguyên tắc | Preserved; xác nhận bằng diff/mapping authoring, chưa kiểm chứng backend |
| RR-12 / Quyết định và lộ trình | Không viết lại từ đầu; chưa duyệt G2 toàn MVP, có thể chuẩn bị foundation/thiết kế độc lập | Cập nhật bộ v0.2 và [checklist review](README.md#5-checklist-chuyển-bước); foundation vẫn 0/21; chỉ tài liệu local trong vòng này | Pending owner/reviewer review; không tự biến gợi ý “có thể” thành phê duyệt code/deploy |

## 3. Quyết định mới có nguồn

Chủ dự án trả lời câu hỏi phạm vi xuất báo cáo: “Đề xuất để review, chưa thêm vào Must-MVP”. Chỉ chốt vị trí Candidate của phần đối soát/xuất mới; không ghi người dùng đã duyệt format, luật áp dụng hoặc toàn bộ catalog. Nguồn là câu trả lời trong cuộc trao đổi sau khi nhận review; ngày ghi 12/11/2026, không suy đoán thời điểm gửi.

Board, thông báo và luồng tham chiếu là chi tiết Proposed của các luồng đã có, chưa là yêu cầu mới được khách hàng ký. Không đặt REQ-Q01/Q04 về Closed khi chỉ biết “cấu hình linh hoạt”; cơ chế config không thay SOP/giá trị cần xác nhận.

## 4. Hành động tiếp theo theo dependency

1. Chủ dự án review chi tiết nội bộ và tập dữ liệu/SOP giả; giữ phân biệt điều kiện dùng thật cần Medical Lead/cơ sở xác nhận.
2. Chốt Q02/Q03 cho quyền và intake; review board/notice fields, trigger và profile freshness theo Q05/Q07.
3. Chọn lát cắt đủ rõ để lập baseline yêu cầu; Candidate export được giữ riêng, không cần quyết định đưa vào MVP ngay.
4. Thiết kế G3 ownership/transaction/API/ERD/state cụ thể cho lát cắt, ADR khi đáng kể; chưa scaffold module theo entity.
5. Trước implementation xét DoR/Git/toolchain đúng scope; sau code mới chạy AC/NFR và lưu actual. Không gọi authoring checks là application tests.
