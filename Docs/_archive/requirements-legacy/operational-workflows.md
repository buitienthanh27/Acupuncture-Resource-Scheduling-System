# Luồng tiếp nhận, bàn trực ban và thông báo

Cập nhật 13/11/2026 theo [đối chiếu phạm vi v0.3](dispatch-scope-reconciliation.md): hướng tự điều phối thay manual-only; các chi tiết mới vẫn Draft, chưa G2/G3. Khi có khác biệt, đọc DSP/SIM và bảng impact trước mô tả v0.2 bên dưới.

| Thuộc tính | Giá trị |
| --- | --- |
| ID / phiên bản | OPS-REQ-001 / 0.2 |
| Trạng thái | Proposed detail cho MVP; chưa G2/G3 hoặc SOP thực tế |
| Ngày / owner | 12/11/2026, Asia/Bangkok / Chủ dự án |
| Nguồn | [Review mục 5A–B](reviews/2026-11-12-ba-pm-review-source.txt), discovery mục 14–18; US-INT-01–05, US-SCH-01–05, US-EXE-01–05; [BR-12–16/29–31](business-rules-and-model.md) |

Tài liệu bổ sung trải nghiệm vận hành còn thiếu trong v0.1, cập nhật sang tự điều phối theo DEC-012 cùng manual fallback, giữ hai kênh intake và không tự tạo y lệnh. Toàn bộ tên trạng thái/trường/mốc nhắc mới là đề xuất để review theo REQ-Q02–05/Q07/Q08.

## 1. Tìm hoặc tạo tham chiếu trước khi đặt tài nguyên

1. Người có quyền intake tìm bằng mã nguồn + namespace hoặc mã tham chiếu nội bộ. Tìm theo thông tin nhận diện khác chỉ khi quyền trường dữ liệu cho phép; không gộp hoặc chọn người chỉ dựa trên trùng tên.
2. Có một kết quả đáng tin cậy: hiển thị những trường tối thiểu được phép, nguồn/định danh, thời điểm đối chiếu và trạng thái xác minh. Người dùng xác nhận đúng tham chiếu trước chọn/tạo lượt. Nhiều kết quả hoặc mã xung đột: yêu cầu đối chiếu, không tự chọn kết quả đầu.
3. Chưa có: người có quyền tạo PatientRef nội bộ từ nguồn được phép và ghi provenance, hoặc giữ draft cần đối chiếu. Đây không phải tạo bệnh án hoặc master patient trong HIS. Không sinh mã HIS giả; không tự gọi HIS API chưa được khảo sát/cấp quyền.
4. Chọn/tạo lượt đến; nhập tay hoặc Excel theo cùng mapping/validation. Liên kết y lệnh tham chiếu, trạng thái xác minh, các dòng chỉ định và phiên bản cấu hình liên quan. Thiếu điều kiện thì giữ draft, không bật trạng thái đủ điều kiện duyệt.
5. Xem lịch sử người phụ trách chính và đánh giá khả dụng riêng. Không có lịch sử vẫn được tiếp nhận nếu các đầu vào khác hợp lệ; không đọc được lịch sử phải hiện khác không có lịch sử.
6. Bộ điều phối xét cả công việc tiếp của người đang nằm giường và nhận người mới; chỉ giao tự động khi policy/quyền cho phép. **Team Lead** xử lý manual/ngoại lệ qua cùng validator, không phải duyệt từng assignment auto. Ghi vẫn kiểm trạng thái/revision hiện hành theo BR-16/20–22; board không là bằng chứng cuối. Attendance và điều kiện khám đầu liệu trình từ US-INT-06/DSP-02 phải đủ trước nhận giường.

```mermaid
flowchart TD
  Search["Tra mã nguồn hoặc mã tham chiếu theo quyền"] --> Match{"Kết quả định danh"}
  Match -->|"Một kết quả đáng tin"| Confirm["Đối chiếu và chọn PatientRef"]
  Match -->|"Nhiều / xung đột"| Reconcile["Giữ cần đối chiếu"]
  Match -->|"Chưa có"| Ref["Tạo tham chiếu nội bộ theo quyền / giữ draft"]
  Ref --> Confirm
  Confirm --> Visit["Chọn hoặc tạo lượt và y lệnh tham chiếu"]
  Visit --> Eligible{"Đủ xác minh / cấu hình?"}
  Eligible -->|"Thiếu"| Reconcile
  Eligible -->|"Đủ"| Lead["Dispatch xét việc tiếp; Lead xử lý ngoại lệ"]
  Lead --> Approve["Kiểm hiện hành và commit toàn bộ theo quyền"]
```

- Đây là luồng đề xuất, không khẳng định HIS có API hoặc đã tự điền từ hệ thống nguồn.
- Trong MVP, tự điền chỉ từ tham chiếu đã tiếp nhận/đối chiếu và được phép xem; import giữ sheet/row/batch nhưng không lộ toàn hồ sơ trong lỗi.
- Quyền tạo PatientRef, xác minh nguồn và xử lý mã trùng cần REQ-Q02/Q03. Quyền tạo master patient ngoài ClinicFlow chưa được cấp bởi tài liệu này.
- Mã/nguồn không rõ chỉ chặn phần phụ thuộc định danh, không tạo một patient trống để vượt điều kiện đặt giường.

## 2. Bàn trực ban của Lead

Một dòng nhân viên có thể đồng thời có direct task, duty giám sát và kế hoạch tiếp theo. Không dùng một enum “Rảnh/Đang làm/Giám sát” loại trừ nhau để che nghĩa vụ. Cột “không có thao tác trực tiếp” không đồng nghĩa đủ điều kiện nhận ca mới.

| Nhóm thông tin | Nội dung tối thiểu / quy tắc |
| --- | --- |
| Phạm vi | Cơ sở/ngày/ca, bộ lọc nhân viên/giường/máy; hiển thị timezone và phần dữ liệu không được xem theo quyền |
| Nhân viên | Ca tham chiếu và ghi nhận khả dụng/nghỉ/vắng thực tế, direct task/duties đang mở, số theo dõi so với limit nếu biết. Hết giờ ca không tự đổi thành nghỉ; không có dữ kiện cutoff/nghỉ thì không phát sinh ràng buộc đó (DEC-021) |
| Người bệnh và việc | Mã giả danh/mã tham chiếu theo quyền, phiên/công đoạn, người phụ trách hiện tại, chỉ định tham chiếu đủ điều kiện hay cần review; không mặc định hiển thị tên/chẩn đoán trên màn hình chung |
| Giường/máy | Tài nguyên đang giữ chỗ/chiếm dụng, chưa closeout/chưa vệ sinh/đang buffer, bảo trì/khóa; mỗi khoảng có mục đích và nguồn trạng thái |
| Thời gian | Planned start/end và actual start/end khác nhau; giờ dự kiến kết thúc chỉ là dự kiến, có nhãn quá giờ/chưa xác nhận |
| Nghĩa vụ và nhắc việc | Duty có người chịu trách nhiệm, nhắc đến hạn/quá giờ, vệ sinh cần làm, bàn giao chưa nhận; mở chi tiết theo quyền |
| Độ mới dữ liệu | LastSuccessfulRefresh, snapshot/cursor/version nguồn khi có, “đang cập nhật”, “mất kết nối”, “dữ liệu cũ/không xác định”; không đổi timestamp thành mới chỉ do giao diện render lại |
| Thao tác | Xem/lọc, mở phiên, sửa lịch chưa chạy, kiểm tra lại; start/complete/xác nhận chỉ khi có quyền riêng và đủ điều kiện |

Ví dụ giả tại 09:10: A không có direct task nhưng đang theo dõi 2/2 bệnh nhân -> không được gợi ý là có thể nhận thêm duty; B có direct task xoa bóp tại B02 -> bận direct; C đang nghỉ -> không nhận phân công. Đây là kiểm tra trạng thái phần mềm, không định mức giám sát thực tế.

## 3. Snapshot, stale và cập nhật

- Đề xuất profile nội bộ theo NFR-13: refresh khi mở/đổi filter và định kỳ không quá 5 giây; trạng thái stale nếu hơn 15 giây không nhận snapshot nguồn hợp lệ, hoặc kết nối/đồng bộ nguồn bị báo lỗi. Các số này chờ Q07, không là thời gian phản ứng lâm sàng.
- Dữ liệu trả về gắn `DataAsOf`, phạm vi và revision/cursor. Phần nguồn chưa cập nhật phải hiện unknown/stale tương ứng, không lấy giờ tải response làm giờ nguồn đã được xác nhận.
- Không nhận snapshot cũ hơn ghi đè snapshot mới; phát hiện gap/version không so sánh được thì tải lại và giữ nhãn chưa đồng bộ. Event từ tương lai hoặc lệch đồng hồ cần kiểm tra chất lượng thời gian.
- Lỗi refresh giữ dữ liệu lần cuối với nhãn cũ và mốc thật, cho thử lại; không biến mất dòng thành “tất cả đang rảnh”. Không tự tạo phân công từ dữ liệu cũ. Lệnh ghi vẫn phải kiểm tra nguồn authoritative; nếu không xác định được điều kiện hiện hành thì từ chối/giữ cần kiểm tra.
- Hình thức polling/SSE/SignalR chưa được chọn. Hợp đồng độ mới và tính đúng cần review trước lựa chọn kỹ thuật; chưa bổ sung broker hoặc service mới.

## 4. Thông báo vận hành tối thiểu

Đề xuất MVP chỉ thông báo trong ứng dụng cho người có quyền; email/SMS/Zalo/push ngoài app, trực 24/7 hoặc thiết bị báo động chuyên dụng chưa nằm trong scope. Cơ chế này hỗ trợ điều phối, không thay nhân viên giám sát/SOP hoặc bảo đảm an toàn điều trị.

| Loại | Trigger đề xuất / người nhận | Hành động và điều kiện kết thúc |
| --- | --- | --- |
| Sắp đến hạn công đoạn/máy | ExpectedEnd − LeadTime theo config đã xác nhận; người được giao và Lead trong scope | Mở task/chuẩn bị theo quyền; không complete. Thiếu ngưỡng/expected end phải hiện thiếu config, không mặc định 0 phút |
| Đã đến hạn/quá giờ | ExpectedEnd đã qua, actual task/duty vẫn mở; người đang chịu trách nhiệm và Lead | Xác nhận thao tác/gián đoạn hoặc điều chỉnh hợp lệ; vẫn mở sau khi đọc thông báo nếu nghiệp vụ chưa xử lý |
| Vệ sinh chưa xác nhận | Treatment closeout làm phát sinh điều kiện vệ sinh của tài nguyên | Người được giao vệ sinh và Lead; chỉ resolve khi đủ xác nhận và điều kiện release, không do hết timer |
| Bàn giao chưa nhận | Có yêu cầu handover đang pending | Người gửi, người nhận đủ quyền và Lead; resolve sau nhận hợp lệ hoặc hủy yêu cầu có lý do, không xóa duty đang tồn tại |
| Tài nguyên/nguồn thay đổi | Máy bị khóa, actual overrun, y lệnh/config đổi ảnh hưởng lịch | Lead/người phụ trách liên quan; mở danh sách ảnh hưởng và sửa phần được phép. Tự xét lại phần chưa chạy theo DSP-07; giữ running/actual và không tự đổi chỉ định |

Các loại trigger/recipient ở đây là Proposed detail của US-EXE-05; Q04/Q05 xác nhận điều kiện chuyên môn thực tế và người nhận.

## 5. Vòng đời thông báo và ngoại lệ

Định danh nhắc việc theo đối tượng, loại, revision trigger và người nhận/scope. Refresh/phát lại cùng trigger không nhân bản một nghĩa vụ thành nhiều cảnh báo. Revision làm trigger không còn đúng phải đánh dấu superseded/resolved có nguồn, không tiếp tục báo cho phân công cũ. Khi đổi người phụ trách, cập nhật người nhận theo quyền hiện hành; không giữ tên người bệnh nhạy cảm trong preview trái quyền.

Vòng đời đề xuất: ACTIVE -> ACKNOWLEDGED -> RESOLVED; hoặc ACTIVE/ACKNOWLEDGED -> SUPERSEDED khi nguồn đổi. ACKNOWLEDGED chỉ là đã nhận biết, không hoàn tất task/closeout/vệ sinh hoặc bàn giao. Lưu người/thời gian acknowledge và nguồn giải quyết, kiểm tra quyền tại từng thao tác.

Thiếu nhận biết/hết hạn phản hồi: chỉ escalate khi có policy người nhận/thời gian đã được chốt. Không tự invent một SLA phản ứng hoặc nhịp theo dõi. Mất kết nối phải hiện giới hạn nhận nhắc; khi nối lại, đồng bộ nghĩa vụ còn mở, không dùng “đã đọc” để xóa công việc quá hạn.

## 6. Truy vết và trạng thái

US-INT-05 / AC-INT-05A–C kiểm luồng tham chiếu; US-SCH-05 / AC-SCH-05A–D kiểm board; US-EXE-05 / AC-EXE-05A–D kiểm nhắc việc. BR-29/30/31 và NFR-13/14 là chi tiết mới Proposed. Chưa có component/API/schema hoặc implementation để ghi Passed; context owner và delivery/reconnect design thuộc Q08/G3.
