# Kỷ luật kiến trúc, OpenSpec và phát triển

## Purpose

Giữ quy trình solo P0 (DEC-SDP-SOLO-001). [Bổ sung ngày 16/12/2026](../../../Docs/process/records.md#precode-review-20261216) áp dụng kỷ luật thay đổi, ranh giới Windows và review UI của ClinicFlow.

## Requirements

### Requirement: ARC-01 Giữ ranh giới modular monolith và Clean Architecture

Hướng dẫn dự án SHALL giữ một backend triển khai chung, module theo **Bounded Context** được xác định từ nghiệp vụ và dependency đi vào trong. Domain/Application MUST không phụ thuộc API, Infrastructure, NestJS hoặc thư viện persistence; giao tiếp giữa context SHALL qua hợp đồng nội bộ rõ thay vì truy cập internals hoặc dữ liệu của nhau.

#### Scenario: Xem xét một module nghiệp vụ mới
- **GIVEN** một bounded context đã có căn cứ nghiệp vụ
- **WHEN** review thiết kế module
- **THEN** ownership mô hình/dữ liệu, hợp đồng nội bộ và dependency theo layer được chỉ rõ
- **AND** thiết kế không tự tách module thành microservice

#### Scenario: Phát hiện tham chiếu sai tầng
- **GIVEN** một thay đổi để Application tham chiếu database client hoặc NestJS
- **WHEN** review hoặc kiểm tra dependency thay đổi đó
- **THEN** có finding vi phạm ranh giới và thay đổi chưa đáp ứng G5 trước khi xử lý finding hoặc quyết định ngoại lệ hợp lệ

### Requirement: ARC-02 Hoàn thành artifact không áp dụng có kết luận rõ

Workflow SHALL có artifact tổng kết ADR với trạng thái có quyết định đáng kể hoặc không áp dụng và lý do. Khi có ADR thật, bản tổng kết SHALL liên kết đến các quyết định đó. Khi không có, workflow MUST không yêu cầu tạo ADR giả, cũng không dùng một glossary reference hoặc README bất kỳ để chứng minh ADR hoàn thành.

#### Scenario: Change không cần ADR
- **GIVEN** review xác định không có quyết định kiến trúc đáng kể
- **WHEN** tạo bản tổng kết ADR với kết luận và lý do đó
- **THEN** dependency ADR của tasks có thể được nhận diện hoàn thành mà không tạo một ADR kiến trúc giả

#### Scenario: Chỉ tồn tại tài liệu phụ
- **GIVEN** không có artifact tổng kết ADR nhưng có glossary reference trong thư mục ADR
- **WHEN** kiểm tra trạng thái workflow đã điều chỉnh
- **THEN** artifact ADR vẫn chưa hoàn thành và tasks không được mở khóa chỉ bởi tài liệu phụ

### Requirement: ARC-03 Skills phù hợp công cụ hiện có

Hướng dẫn dùng cho Codex SHALL được kiểm kê tham chiếu tool/path/runtime. Tool hoặc named agent không có SHALL được thay bằng cách thực hiện tương đương có sẵn hoặc ghi rõ không hỗ trợ. Workflow MUST không tự giả lập việc đã gọi một tool; dùng sub-agent chỉ khi được yêu cầu hoặc có workflow áp dụng cho phép.

#### Scenario: Hướng dẫn gọi tool riêng của Claude
- **GIVEN** một skill đang yêu cầu Task tool không có trong phiên Codex
- **WHEN** chuẩn hóa skill đó
- **THEN** hướng dẫn dùng thao tác tương đương phù hợp Codex hoặc nêu rõ giới hạn, không ghi tool cũ là đã được gọi

#### Scenario: Chưa có runtime cho bulk apply
- **GIVEN** skill bulk apply đòi runtime chưa được cấu hình
- **WHEN** kiểm kê khả năng sử dụng
- **THEN** skill được ghi không sẵn sàng và không được tự động đưa vào luồng mặc định solo

### Requirement: ARC-04 Planning local và hành động Git có phạm vi riêng

Quy trình SHALL cho tiếp tục planning local trong phạm vi đã giao mà không bắt tạo commit giữa từng tài liệu. Trước apply, chính sách hiện tại về proposal được commit trên main SHALL được kiểm tra; nếu chưa đạt, phải báo rõ điều kiện thiếu. Commit, branch, merge, push và deploy MUST chỉ thực hiện khi được người dùng cho phép; việc liên kết origin không tự cho phép push.

#### Scenario: Tiếp tục bộ tài liệu đã được giao
- **GIVEN** chủ dự án đã yêu cầu tạo specs, design và tasks local
- **WHEN** chuyển từ specs sang design trong cùng phạm vi
- **THEN** việc soạn tài liệu tiếp tục và chưa tạo commit thay người dùng

#### Scenario: Planning đầy đủ nhưng chưa có commit
- **GIVEN** đủ planning artifacts và chưa có commit trên main
- **WHEN** xét điều kiện bắt đầu apply theo Git policy hiện tại
- **THEN** trạng thái báo thiếu checkpoint Git, không tự commit và không báo đã sẵn sàng thực thi mọi điều kiện

### Requirement: ARC-05 Review và kiểm tra dựa trên kết quả thật

Thay đổi triển khai SHALL có **Self-review** ở lượt riêng, findings và kết quả xử lý, cùng build/tests/lint/typecheck/scan phù hợp scope. Dữ liệu kiểm tra SHALL gắn revision, môi trường, lệnh hoặc bước thực hiện, actual result và bằng chứng; Not Run MUST không được coi là Passed. Secrets MUST không được lưu trong source hoặc evidence.

#### Scenario: Check không chạy được
- **GIVEN** môi trường thiếu dependency để chạy một check bắt buộc
- **WHEN** tổng hợp kết quả kiểm tra
- **THEN** check được ghi Not Run với lý do và tác động thay vì Passed

#### Scenario: Self-review tìm thấy lỗi
- **GIVEN** lượt review riêng phát hiện nhánh lỗi chưa xử lý
- **WHEN** chuẩn bị G5
- **THEN** finding được liên kết đến task sửa và retest hoặc quyết định ngoại lệ phù hợp trước khi đóng review

### Requirement: ARC-06 Phân tích và kiểm chứng theo phạm vi

Mỗi thay đổi SHALL nêu yêu cầu đã chốt, giả định ảnh hưởng đến hành vi, phạm vi sửa và cách kiểm chứng. Khi chưa được quyết định, đề xuất MUST được ghi riêng. Chỉ tạo thành phần phục vụ yêu cầu cụ thể. Dùng lại quyết định hợp lệ và báo rõ kết quả chưa kiểm.

#### Scenario: ARC-06-S1 Rà đề xuất chưa được duyệt
- **GIVEN** một ý tưởng có hai cách hiểu dẫn tới thay đổi dữ liệu khác nhau
- **WHEN** rà lại yêu cầu trước khi viết code
- **THEN** trình bày khác biệt, tác động và điểm cần chủ dự án quyết định, giữ cả hai ở mức đề xuất đến khi được chốt

#### Scenario: ARC-06-S2 Sửa đúng phạm vi và kiểm lại
- **GIVEN** một lỗi có thể tái hiện trên phiên bản được chỉ định
- **WHEN** xử lý và tự review thay đổi
- **THEN** ghi bằng chứng trước và sau, liên kết phần sửa với yêu cầu, giữ nguyên phần không liên quan và chỉ đánh dấu đủ sau kiểm chứng

### Requirement: ARC-07 Quyền ghi và ranh giới ứng dụng tại quầy

Một Use Case SHALL điều phối thay đổi qua các cổng công khai trên cùng TransactionContext. Mỗi module chỉ ghi bảng mình sở hữu. React MUST gọi nghiệp vụ qua Express có kiểm quyền. Electron chỉ cung cấp tích hợp máy qua giao diện hẹp đã kiểm nguồn gọi. Thông báo thay đổi chỉ phát sau commit.

#### Scenario: ARC-07-S1 Lệnh phân bổ lỗi ở phần ghi lịch sử
- **GIVEN** đã ghi giữ chỗ và đổi trạng thái giường trong giao dịch nhưng ghi audit thất bại
- **WHEN** giao dịch kết thúc với lỗi
- **THEN** không còn thay đổi dở, không tăng revision, không có kết quả thành công để phát lại và không gửi SSE cho lần thất bại

#### Scenario: ARC-07-S2 Không mở đường ghi từ cửa sổ
- **GIVEN** một cửa sổ không được phép hoặc nội dung điều hướng ngoài ứng dụng
- **WHEN** yêu cầu thao tác tệp qua preload hoặc thực hiện lệnh nghiệp vụ
- **THEN** bị từ chối, không có truy cập CSDL, tệp tùy ý hoặc lệnh hệ điều hành từ renderer

### Requirement: ARC-08 Kiểm tra giao diện vận hành tại quầy

Màn hình thao tác SHALL có thứ tự đọc và focus rõ, giữ đích thao tác khi dữ liệu đổi, có trạng thái lỗi và cách phục hồi. Review MUST ghi kết quả riêng theo vai trò, kích thước và môi trường. Trạng thái quan trọng phải đọc được bằng chữ, kể cả khi tắt âm thanh.

#### Scenario: ARC-08-S1 Dữ liệu đổi trong lúc xác nhận
- **GIVEN** người trực dùng bàn phím mở xác nhận cho lượt A, bảng nhận revision mới và lượt B đổi vị trí
- **WHEN** người trực xác nhận
- **THEN** không gửi cho B, nếu phiên bản của A đã đổi thì yêu cầu xem lại dữ liệu trước khi ghi

#### Scenario: ARC-08-S2 Thiếu bằng chứng trên bản cài
- **GIVEN** đã chạy kiểm thử component trên dữ liệu giả, chưa chạy Electron đóng gói
- **WHEN** tổng hợp kết quả UI tại quầy
- **THEN** ghi kết quả component riêng, giữ kiểm tra bản cài ở trạng thái Not Run và chỉ rõ thao tác chưa kiểm

### Requirement: ARC-09 Thiết kế và kiểm tra tương tác web

Frontend SHALL rà tác vụ, quyền và trạng thái theo [chuẩn ClinicFlow Web](../../../Docs/design/frontend.md). Stitch là tham khảo tùy chọn. Người thực hiện MUST kiểm component dùng chung, ưu tiên React Bits phù hợp trước khi tự viết hiệu ứng, ghi nguồn hoặc lý do chọn giải pháp khác. Cùng hành động SHALL dùng cùng màu, phản hồi và chuyển động. Mọi giao diện MUST dùng được khi giảm chuyển động hoặc tắt hiệu ứng kính.

#### Scenario: ARC-09-S1 Chưa có thiết kế Stitch
- **GIVEN** đã được giao triển khai giao diện và đã xác định người dùng, hành động, quyền và trạng thái
- **WHEN** chưa có hình tham khảo và chủ dự án không yêu cầu chờ cho màn hình đó
- **THEN** tiếp tục theo component chung, ghi cách kiểm tra UX, không phát sinh yêu cầu gửi hình mới hay tự mở rộng phạm vi

#### Scenario: ARC-09-S2 Thiết kế chỉ bao phủ một phần
- **GIVEN** bản mẫu chỉ có danh sách tài khoản, thiếu lỗi và xác nhận khóa
- **WHEN** rà chức năng khóa tài khoản đã được giao
- **THEN** bổ sung trường hợp thiếu quyền, nháp, xung đột và modal chung nêu rõ tài khoản cùng tác động, ghi khác biệt và giữ nguyên ràng buộc nghiệp vụ

#### Scenario: ARC-09-S3 Đúng loại phản hồi và không báo lặp
- **GIVEN** một lệnh lưu mẫu quyền kết thúc thành công và cùng thay đổi xuất hiện qua SSE
- **WHEN** giao diện nhận cả hai phản hồi
- **THEN** hiển thị một thông báo thành công, không lấy focus, không mở modal, không chạy lại chuyển động cả trang
- **AND** nếu mất phản hồi và chưa xác định kết quả thì giữ hướng đối chiếu tại vùng thao tác, không tự báo thành công hoặc gửi thêm lệnh

#### Scenario: ARC-09-S4 Giảm chuyển động và nền đặc
- **GIVEN** người dùng bật giảm chuyển động và trình duyệt không hỗ trợ nền kính
- **WHEN** dùng bàn phím mở ngăn chỉnh sửa, nhập sai, sửa lại rồi hủy bỏ nháp
- **THEN** lỗi nằm cạnh trường, lớp nổi có nền đặc, xác nhận dùng được ngay, không trượt hoặc phóng và focus trở lại đúng nguồn sau đóng

#### Scenario: ARC-09-S5 Đổi quyền khi lớp nổi đang mở
- **GIVEN** một tài khoản đang xem ngăn chi tiết có nháp và thông báo
- **WHEN** phiên bị thu hồi trong lúc chuyển trạng thái
- **THEN** dữ liệu, nháp và thông báo cũ bị loại khỏi giao diện ngay, không chờ hiệu ứng đóng, người sau không thấy hoặc phát lại lệnh trước
