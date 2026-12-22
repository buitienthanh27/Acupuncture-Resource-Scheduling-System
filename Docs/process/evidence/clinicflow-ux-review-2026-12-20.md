# ClinicFlow · Rà soát thao tác tại quầy ngày 20/12/2026

**Kết luận cho chủ phòng khám** — Điểm cần sửa đầu tiên là việc quầy phải tìm lại chính bệnh nhân vừa tiếp nhận. Trong hai luồng đã đo, sau khi chọn đúng người vẫn cần **15 hoặc 16 thao tác** mới vào hàng chờ giường. Thêm một ô tìm kiếm nữa sẽ không giải quyết được đoạn này. Giữ đúng lượt đang xử lý và dùng lại dữ liệu đã đối chiếu là hai thay đổi có tác dụng lớn nhất.

**Đã thay đổi trong bản phát triển** — Chỉ phần tạo nhân viên được bỏ trống lý do. Vẫn ghi nhật ký và giữ kiểm tra khi chuyển Nghỉ. [Kết quả kiểm](#kiem-thu).

**Phần rà soát** — Năm nhu cầu đã được [chủ dự án xác nhận](../records.md#desk-workflow-review-20261220). Các luồng đơn giản hơn, tên nút, cách tính bốn chỉ số và mục tiêu số thao tác dưới đây là đề xuất. Chưa thay đổi chức năng tiếp nhận và báo cáo.

## 1. Cách xử lý ngay trên bản hiện tại

### Có người chờ khám nhưng không chọn được bàn

| Kiểm tra | Cách làm |
|---|---|
| Tạo bàn | Chủ phòng khám hoặc Quản trị viên vào **Nguồn lực → Giường và máy → Giường và bàn khám → Thêm trạm → Bàn khám**. Điền mã trạm, tên trạm và khu vực. Kiểm tra bàn đang hoạt động, sẵn sàng và không bị giữ. |
| Người khám | Tại **Nguồn lực → Nhân viên**, kiểm tra hồ sơ còn hoạt động, có **Có thể khám**, đang **Đi làm**, không chờ nghỉ và rảnh đúng thời gian. Đừng tạo tài khoản đăng nhập riêng cho người khám. |
| Chính sách | Trong ảnh có thông báo **Chưa có chính sách khám được duyệt**. Chủ phòng khám hoặc Quản trị viên vào **Danh mục → Chính sách**, kiểm tra bản áp dụng. Nếu chưa có, tạo hoặc mở bản nháp, kiểm tra **Khám đầu (phút)** và các tham số theo quy định của phòng khám. Sau khi có phê duyệt thực tế, dùng **Lưu và áp dụng** hoặc **Phê duyệt và công bố**. Lưu nháp chưa đủ. |
| Bắt đầu | Mở lại đúng lượt tại **Tiếp nhận → Lượt đang hoạt động → Chờ khám → Bắt đầu khám**. Chọn bàn, người trực tiếp khám và xác nhận lúc bắt đầu thực tế. Trạng thái “Chọn bàn” trong ô đang đóng chưa chứng minh danh sách bàn rỗng. |

Khi khám xong và có đủ dữ liệu, dùng **Kết thúc khám và lập chỉ định**. Khi thiếu thông tin, dùng **Kết thúc khám** để ghi kết quả và trả tài nguyên sau khoảng đệm. Bổ sung chỉ định cho cùng lượt sau đó.

Đối chiếu [danh sách trạm](../../../src/frontend/src/features/resources/ResourcesPage.tsx), [loại trạm](../../../src/frontend/src/features/resources/Editor.tsx), [điều kiện tại quầy](../../../src/backend/application/use-cases/patients/read-desk.ts), [ngăn lượt](../../../src/frontend/src/features/intake/VisitPanel.tsx) và [kiểm khi bắt đầu khám](../../../src/backend/application/use-cases/examinations/initial-exams.ts).

### Đã có sổ ký thì “xác minh y lệnh” nghĩa là gì?

Trong ClinicFlow, **y lệnh** ở đây là chỉ định điều trị đã được người có chuyên môn xác nhận. Người trực đối chiếu sổ với đúng bệnh nhân và đúng lượt, ghi nhận nội dung đã ký. Tài khoản nhập, người xác nhận chuyên môn và nhân viên thực hiện là ba thông tin riêng. Người trực không tự quyết định phương pháp hoặc ký thay.

- Nếu thật sự là chỉ định từ ngoài, chọn **Có y lệnh ngoài → Xác nhận có mặt**, mở **Lượt đang hoạt động → Xem lượt → Xác minh y lệnh ngoài**. Trong lúc chưa xác minh, hệ thống chưa giữ bàn hoặc giường.
- Nếu quay lại cùng liệu trình, chọn **Tái khám cùng liệu trình**, sau đó mở lượt và **Bổ sung chỉ định**. Dù không đổi, quầy hiện vẫn phải chọn lại gói và xác nhận các trường cho lượt này.
- Chọn **Gói đã duyệt** sẽ hiện các thủ thuật, thứ tự, thời lượng và số buổi. Đối chiếu với sổ. Bấm **Xác nhận chỉ định** khi đã khớp sẽ đưa lượt vào hàng chờ giường. Không cần tạo thêm lượt hoặc nhập lại từng thủ thuật thuộc gói. Việc vào hàng chờ chưa cộng buổi và chưa khởi động điều trị.
- Sổ do chính phòng khám ký không mặc nhiên là “y lệnh ngoài”. Hiện thiếu đường đi rõ cho sổ nội bộ đã ký trước khi đến quầy. Nếu gói khác sổ, màn hình xác nhận ban đầu chưa cho chỉnh riêng danh sách. Tránh xác nhận gói gần đúng để sửa sau vì chế độ Tự động có thể đã xếp giường. Giữ lượt chờ bổ sung và đối chiếu lại.

Đối chiếu [tiếp nhận](../../../src/frontend/src/features/intake/IntakePanel.tsx), [lập chỉ định](../../../src/frontend/src/features/intake/OrderPanel.tsx), [kiểm gói khi lưu](../../../src/backend/application/use-cases/treatments/orders.ts) và [rà soát sau khi đã có chỉ định](../../../src/frontend/src/features/intake/ReviewPanel.tsx).

## 2. Đo thao tác từ khi thấy đúng hồ sơ

Chrome, HTTPS nội bộ, PostgreSQL 18.7 cách ly, dữ liệu giả, cùng một gói hai thủ thuật đã duyệt, mặc định 10 buổi. Mỗi lần bấm, chọn một giá trị, điền một trường hoặc đánh dấu một ô tính một thao tác. Không tính tìm kiếm trước khi chọn hồ sơ, số phím gõ, cuộn, thời gian chờ hoặc mở ứng dụng. Cả hai lần đều kiểm thông báo chứa đúng mã của lượt và “Đã vào hàng chờ giường”.

| Đoạn đã chạy | Liệu trình đang mở, đã tính 3/10, 1024×768 | Hồ sơ có chỉ định ngoài, chưa có liệu trình, 1440×900 |
|---|---:|---:|
| Xem hồ sơ, tiếp nhận, đổi hướng nếu cần, đánh dấu có mặt, xác nhận | 4 | 5 |
| Mở tab lượt đang hoạt động, tìm và mở đúng lượt, chọn bổ sung hoặc xác minh | 3 | 3 |
| Chọn gói, sang bước mã bệnh | 2 | 2 |
| Chọn mã, người xác nhận, nhập nguồn và căn cứ, đánh dấu đã đối chiếu, xác nhận | 6 | 6 |
| **Tổng** | **15** | **16** |

Đây là số thao tác trong hai đường đi có thể lặp lại, không phải số tối thiểu của mọi cách dùng. Lượt 3/10 được dựng trực tiếp trong dữ liệu thử, chưa chứng minh có chỉ định trước đủ điều kiện dùng lại. Trường hợp sai gói, thiếu thông tin, đổi số buổi hoặc vượt ngưỡng sẽ cần xử lý thêm. Chưa đo thời gian làm việc của người trực ngoài thực tế.

[Sau khi ghi, quầy đóng ngăn và tải lại](../../../src/frontend/src/features/intake/useDesk.ts). [Trang danh sách](../../../src/frontend/src/features/intake/Intake.tsx) không dẫn thẳng đến bước tiếp theo của lượt vừa tạo. Chỉ riêng việc mở lại đúng lượt đã gây thêm rủi ro chọn nhầm khi hai bệnh nhân trùng tên.

## 3. Đề xuất cho một lần tiếp nhận

Giữ mã bệnh nhân, tên, năm sinh, số cuối điện thoại, tiến độ liệu trình và lượt hiện tại trong cùng ngăn. Điều phối và Tiếp nhận mở cùng ngăn theo mã định danh của lượt. Khi quay lại vẫn giữ bộ lọc và vị trí trong hàng chờ. Nếu có lượt mở, ưu tiên **Tiếp tục lượt này**.

| Tình huống | Việc quầy làm | Kết quả và điều kiện |
|---|---|---|
| Chưa có hồ sơ | Tìm trước, kiểm người trùng, chọn **Lưu và tiếp nhận**. Vẫn có **Chỉ lưu hồ sơ**. | Dùng đúng hồ sơ vừa lưu. Nếu hết giờ nhận, giữ hồ sơ và chỉ rõ bước chưa xong. |
| Có sổ ký, khớp gói | Chọn **Đã có sổ ký**, chọn đúng gói, đối chiếu thủ thuật, mã bệnh, số buổi và người ký, nguồn. | Không cần ghi một cuộc khám giả. Phân biệt nguồn sổ tại phòng khám và nguồn ngoài. Nếu thiếu người ký hoặc căn cứ, giữ chờ bổ sung, không tự điền người trực. |
| Quay lại, chỉ định còn hiệu lực và không đổi | Hiện bản đang áp dụng của đúng liệu trình, người ký, ngày, mã bệnh, thủ thuật và buổi dự kiến. Đối chiếu sổ, xác nhận có mặt và **Đưa vào chờ điều trị**. | Mục tiêu **3 thao tác** sau khi thấy hồ sơ gồm mở, đánh dấu đã đối chiếu, xác nhận. Không chọn lại gói hoặc gõ lại dữ liệu không đổi. Đây là mục tiêu kiểm thử cho luồng mới. |
| Sổ khác gói | Chọn gói gần nhất làm điểm bắt đầu, thêm, bỏ hoặc đổi thứ tự theo sổ. Hiện chênh lệch trước khi lưu. | Chỉ lưu bản của lượt này. Giữ gói gốc, các lượt cũ và chỉ định nền. Tính lại thời gian, năng lực, máy và giới hạn theo danh sách thực. Không mang ngoại lệ sang buổi sau. |
| Thực sự chờ khám tại chỗ | Chọn **Cần khám tại đây**. Nếu chỉ có đúng một bàn và một người hợp lệ, đề xuất sẵn để người trực kiểm lại. | Chỉ giữ bàn và ghi giờ khi thực sự bắt đầu. Nếu thiếu cấu hình, nêu rõ thiếu gì. Người có quyền có đường dẫn sửa và quay lại đúng lượt, Điều phối viên thấy ai có thể xử lý. |
| Thiếu dữ liệu, hết hạn hoặc có ngoại lệ | Chỉ hỏi thông tin còn thiếu. Hiện nguyên nhân cụ thể tại chỗ và cho tiếp tục sau. | Chưa đủ điều kiện thì chưa đưa vào hàng chờ giường. Không tự thay mã bệnh hoặc tự tăng số buổi duyệt. |

**Quy tắc giữ khi rút bước**

1. Chỉ dùng lại khi xác định được đúng bản chỉ định, nguồn, người xác nhận và hiệu lực cho cùng liệu trình. Tiến độ 3/10 hoặc lần điều trị gần nhất không đủ chứng minh hiệu lực. Nếu sổ chỉ có danh sách và chưa có gói phù hợp, cần đường nhập từ danh mục đã duyệt. Không bắt quầy tạo một gói dùng chung cho một bệnh nhân.
2. Trước khi ghi, máy chủ kiểm lại quyền, ca nhận, lượt đang mở, phiên bản, lịch sử, giới hạn từng thủ thuật, điều kiện quay lại, ngưỡng mã bệnh và số buổi. Các ngưỡng dùng cấu hình hiện hành. Giữ yêu cầu xác nhận riêng cho lượt vượt hoặc cần rà soát.
3. Gửi lại sau mất phản hồi không tạo trùng hồ sơ, lượt hoặc nhật ký. Nếu đã ghi có mặt nhưng chưa hoàn tất chỉ định, mở lại đúng lượt, giữ mốc đã ghi và nêu bước còn thiếu. Chỉ chuyển hàng chờ giường một lần khi đủ điều kiện. Bắt đầu thực tế luôn là thao tác riêng.
4. Kiểm cả ba vai trò, hai kích thước, bàn phím, nhấp ngoài và Escape. Khi bản ghi đổi lúc đang nhập, bảo toàn nháp và hiển thị khác biệt để đối chiếu. Không đưa thông tin bệnh nhân vào URL, nhật ký kiểm thử hoặc dữ liệu mẫu.

## 4. Khi nào cần gõ lý do?

Nhật ký trả lời được **ai, làm gì, lúc nào và dữ liệu nào thay đổi** từ phiên đăng nhập và lệnh thực hiện. Chỉ hỏi thêm người trực khi cần biết một sự kiện ngoài hệ thống hoặc lý do của quyết định ảnh hưởng đến người bệnh, thứ tự, tài nguyên hay lịch sử.

| Thao tác | Kết quả đối chiếu và đề xuất |
|---|---|
| Tạo nhân viên | **Đã sửa.** Lý do tùy chọn. Nếu để trống, nhật ký ghi “Tạo hồ sơ nhân viên”. Hồ sơ mặc định Nghỉ để chưa nhận việc. |
| Chuyển Nghỉ | **Giữ bắt buộc.** Có thể cho chọn nhanh “Hết ca”, “Nghỉ theo lịch”, “Nghỉ đột xuất” hoặc tự nhập “Khác”. Không chọn trước. Khi còn việc, giữ quy tắc bàn giao. |
| Đi làm, lưu bản nháp, sửa lỗi chính tả | Hiện nhiều thao tác dùng chung ô bắt buộc. Đề xuất tự ghi tên hành động và thay đổi trước/sau đối với thao tác thông thường. Các thay đổi năng lực, lịch áp dụng và chính sách cần tách riêng. |
| Tạm vắng hoặc trở lại trước khi có giường | [Điều phối](../../../src/frontend/src/features/dispatch/Board.tsx) tự ghi tên thao tác sau xác nhận. [Tiếp nhận](../../../src/frontend/src/features/intake/VisitPanel.tsx) yêu cầu nhập tay. Nên dùng cùng cách tự ghi cho hai nơi. Trả một giường đã giữ cần xác minh chưa dùng và ghi lý do riêng. |
| Ghi thực hiện đúng giờ, đúng người | [Thực hiện](../../../src/frontend/src/features/dispatch/Care.tsx) đã có thể tự ghi nhãn hành động, nhưng ô lý do luôn hiện. Nên chỉ hiện khi chọn ngoại lệ hoặc nhập giờ khác. Giữ nút xác nhận rõ đúng người, giường, thủ thuật và thời điểm. |
| Đặt chờ có hạn, thay đổi thứ tự, gia hạn nhận, rời hàng, hẹn lại | Giữ lý do vì làm thay đổi quyền ưu tiên, mốc hoặc trạng thái. Dùng lựa chọn ngắn đúng ngữ cảnh, tự nhập nếu chọn “Khác”. |
| Thay người, sự cố, dừng buổi, chỉnh dữ liệu đã chốt, vượt số buổi, mở lại sau phục hồi | Giữ lý do, người xác nhận và bằng chứng theo trường hợp. Hiển thị hậu quả trước khi ghi. Không tự điền lý do thay cho quyết định của người trực. |
| Nguồn chỉ định, người ký và căn cứ chuyên môn | Dùng dữ liệu từ sổ hoặc bản còn hiệu lực đã xác minh. Tránh buộc gõ lại cùng thông tin vào nhiều ô. Khi thiếu, không đặt một câu mẫu làm bằng chứng. |

Ngoài tạo nhân viên, bảng trên là phân loại để sửa theo từng hành động. Không bỏ kiểm tra lý do dùng chung trên toàn API.

## 5. Báo cáo mà chủ phòng khám xem đầu tiên

[Trang Báo cáo](../../../src/frontend/src/features/reports/Reports.tsx) ưu tiên chi tiết thực hiện và Excel. [KPI vận hành](../../../src/frontend/src/features/reports/Kpis.tsx) có bốn số về hoàn tất, gián đoạn và nhập bù, bảng chỉ số và thanh mức sử dụng khi có tỷ lệ. Trong mẫu 1024×768, nhiều dòng đầu báo chưa đủ dữ liệu. Người đọc chưa thấy ngay quầy có đang ùn hay giường có đang quá tải.

Đề xuất mở ở **Hôm nay**, hiện ca và thời điểm cập nhật. Mỗi chỉ số dẫn về danh sách giải thích được con số đó. Giữ xuất Excel và ba báo cáo chi tiết trong cùng nhóm. Bốn chỉ số được ưu tiên theo chủ dự án. Định nghĩa dưới đây là phương án tính để đối chiếu trước khi triển khai.

| Câu hỏi | Chỉ số đầu trang | Dữ liệu và cách đọc |
|---|---|---|
| Hôm nay đã đón bao nhiêu lượt? | **Lượt đã tiếp nhận** | Đếm mã lượt có mặt duy nhất trong ngày tại phòng khám. Hiện phụ số đã hoàn tất. Một lượt hai người phục vụ có thể tạo hai dòng Excel nhưng vẫn là một lượt. Cần tổng hợp ở nguồn lượt, không đếm dòng báo cáo ngày. |
| Bây giờ còn bao nhiêu người chờ? | **Đang chờ** | Đếm lượt còn chờ khám và chờ giường, tách rõ hai nhóm. Hiện riêng chờ đối chiếu, tạm vắng và đã giữ giường. Đối chiếu với bảng điều phối tại cùng thời điểm, không dùng số mẫu chờ của báo cáo lịch sử. |
| Người đã vào điều trị phải chờ bao lâu? | **Chờ giường trung bình** | Từ lúc vào hàng chờ giường đến khi bắt đầu thực tế. Hiện số mẫu và người đang chờ lâu nhất ở dòng riêng. Chỉ số đang có gồm cả thời gian tạm vắng và có thống kê phút vắng riêng. Muốn đo từ lúc tới quầy cần chỉ số khác. |
| Có dùng hết giường chưa? | **Mức sử dụng giường** | Phút sử dụng thực tế chia cho số phút giường hoạt động trong cùng khoảng đủ dữ liệu. Hiện thêm số giường đang dùng trên tổng số hoạt động hiện tại. Tỷ lệ theo thời gian và ảnh chụp lúc này có ý nghĩa khác nhau. |

**Biểu đồ nên có** — Cột số lượt đến và lượt bắt đầu điều trị theo giờ giúp tìm giờ dồn khách. Đường thời gian chờ theo giờ bắt đầu kèm số mẫu giúp tìm giờ phục vụ chậm. Thanh sử dụng giường theo ca cho thấy thời điểm thiếu giường. Tại 1024×768 ưu tiên bốn số và một biểu đồ, cho chọn biểu đồ khác. Giá trị và đơn vị phải đọc được không phụ thuộc màu hoặc rê chuột.

**Kiểm dữ liệu** — Ghi rõ “Hiện tại” cho hàng chờ và giường đang dùng. Khi xem ngày cũ, không ghép số hiện tại vào ngày đó. Nếu không thể tái dựng lịch sử, báo thiếu mốc và cách bổ sung. Không hiện 0 phút chờ khi chưa có mẫu hay 0% khi thiếu mẫu số. Tách dữ liệu nhập bù và mô phỏng. Khi giường ngừng giữa ca, dùng lịch sử thời gian hiệu lực. Không lấy số giường hiện có nhân với toàn bộ ca.

Đối chiếu [công thức KPI](../../../src/backend/domain/reporting/kpis.ts), [lịch sử công suất](../../../src/backend/application/use-cases/reporting/operational-kpis.ts) và [kiểm thử báo cáo](../../../tests/desktop/accounts-reports.test.ts).

## 6. Rà soát các nhóm màn hình

Thứ tự đề xuất theo tác động tại quầy. **P0** là thao tác đang cản tiếp nhận hoặc dễ chọn sai lượt. **P1** là thao tác lặp trong ngày hoặc ảnh hưởng quyết định của chủ phòng khám. **P2** là luồng hỗ trợ, ít dùng. Đây là rà soát theo nhóm chức năng, không phải biên bản nghiệm thu từng biến thể Stitch.

| Nhóm | Chức năng và vấn đề cần giải quyết | Dấu hiệu đạt khi kiểm lại |
|---|---|---|
| 01–05 · P2 | Khởi động, kết nối, mất kết nối, thử lại. Tách lỗi dịch vụ khỏi sai bộ dữ liệu. | Mỗi trạng thái chỉ rõ có thể thử lại hay phải liên hệ quản trị. Chưa an toàn thì chưa ghi. |
| 06–31 · P0 | Giường, bàn, máy, bảo trì. “Thêm trạm” che mất lựa chọn bàn khám. | Đổi nhãn thành “Thêm giường hoặc bàn khám”. Từ tình trạng thiếu bàn xác định ngay được thiếu cấu hình hay bàn đang bận. |
| 06–31 · P1 | Nhân viên, trực, kỹ năng, giám sát, bàn giao. Tạo hồ sơ và phân việc dễ bị hiểu là một. | Tạo không cần lý do đã kiểm. Tiếp theo nên hiện “Chưa nhận việc” kèm bước còn thiếu. Một lần chọn được lý do nghỉ thông dụng. |
| 06–31 · P1 | Lịch làm việc, mở ca, ngừng nhận, gia hạn. Cần phân biệt lịch mẫu và ca đã mở. | Thấy giờ ngừng nhận thực tế và ca nào chịu ảnh hưởng trước khi lưu. |
| 06–31 · P0 | Thủ thuật, gói, mã bệnh, chính sách, ưu tiên điều phối. Bản nháp không dùng được khi tiếp nhận. | Khi thiếu dữ liệu, chỉ đúng mục chưa áp dụng. Chủ và Quản trị viên đi tới đúng bản cần xem. Điều phối viên chỉ xem. |
| 32–43 · P0 | Tìm, thêm, chống trùng, tiếp nhận, gặp lại lượt mở. | Không phải tìm lại người vừa lưu. Hai người trùng tên vẫn đối chiếu được định danh. |
| 32–43 · P0 | Sổ ký, khám tại chỗ, chỉ định, mã bệnh, liệu trình, giới hạn, hẹn lại. | Hai đường đi rõ ràng. Lượt không đổi đạt mục tiêu ba thao tác. Lượt khác gói chỉ thay đổi đúng phiên bản của lượt này. |
| 32–43 · P1 | Nhập CSV hồ sơ, Excel lịch sử và xử lý lỗi. | Đặt dưới nhóm nhập dữ liệu, nói rõ tệp nào tạo hồ sơ, tệp nào thêm lịch sử. Cho sửa nhóm lỗi mà không nhập trùng nhóm đã xong. |
| 44–45 · P0 | Hàng chờ, gợi ý nhiều giường, phân công tay, xung đột. | Liên kết mở đúng lượt đang chọn. Khi không xếp được, hiện điều kiện vướng đầu tiên và việc có thể làm. |
| 46–48 · P1 | Đặt chờ, vắng, thay người, chế độ tự động, dự báo và hạn nhận. | Giữ mốc chờ, thời hạn và lý do ngoại lệ. Phân biệt “ước tính nhận thêm 0” với “đã ngừng nhận”. |
| 49 · P2 | Mô phỏng, so sánh phương án và giới hạn nguồn lực. | Nhãn giả lập luôn rõ. So sánh cùng khoảng thời gian, chỉ ra đầu vào thay đổi. Không nhập kết quả vào số thực tế. |
| 50–57 · P1 | Tiếp xúc giường, bắt đầu và kết thúc bước, máy, bàn giao, sự cố, vệ sinh, sửa sau chốt. | Hành động kế tiếp nổi bật, ngoại lệ mở khi cần. Không tự đánh dấu đã làm hoặc đã vệ sinh khi hết giờ. Sửa sau chốt vẫn lưu bản cũ. |
| 58–61 · P2 | Đăng nhập, khôi phục Chủ, mật khẩu tạm, tài khoản, hết phiên. | Ẩn dữ liệu khi mất phiên. Tách quyền đăng nhập và nhân viên thực hiện. Không lộ mã dùng một lần sau khi đóng. |
| 62–65 · P1 | Ngày, xuất lại, vượt liệu trình, KPI và Excel. | Bốn số quản lý hiện trước bảng. Mỗi số truy ngược được. Ngày cần xuất lại chỉ hết nhắc khi lưu đủ dữ liệu hiện hành. |
| 66 · P1 | Nhật ký, trước/sau, người thao tác. | Tìm theo ngày, đối tượng và hành động. Phân biệt tạo hồ sơ mặc định Nghỉ với nghỉ thực sự và lý do do người trực ghi. |
| 67–68 · P2 | In dự phòng và nhập bù phiếu. | Nhìn rõ “Nhập bù”, kiểm trùng trước khi xác nhận. Không tạo lượt trực tiếp hoặc chiếm nguồn lực đang dùng. |
| 69–71 · P2 | Cảnh báo, sao lưu, dung lượng, đối chiếu sau phục hồi. | Phân biệt đã nhận cảnh báo với đã hết lỗi. Hiển thị mục còn thiếu trước khi mở lại. |
| 72 · P1 | Khay, thoát, quay lại và nháp. | Mở lại đúng ngữ cảnh khi còn phiên. Hết quyền thì che dữ liệu. Giữ xác nhận khi thật sự thoát. |
| 73–75 · P2 | Cài, nâng cấp, gỡ, chọn nguồn khôi phục. | Hiện rõ nguồn, đích, dữ liệu giữ lại và bước cuối an toàn trước thao tác có ảnh hưởng. |

**Thứ tự thực hiện khuyến nghị** — Giải quyết đoạn tìm lại lượt và giải thích điều kiện thiếu trước. Tiếp theo là dùng lại chỉ định hợp lệ và chỉnh riêng theo sổ vì các thay đổi này tác động dữ liệu xếp lịch. Song song có thể thống nhất cách tính báo cáo theo ví dụ một lượt có hai người phục vụ. Sau đó chuẩn hóa lý do theo từng hành động và đo lại trên cùng hai kịch bản.

## Kiểm thử

Ngày 20/12/2026, Windows, nhánh main, nền Git `834a93d` cùng thay đổi cục bộ chưa commit. Bản build phát triển, Chrome 159, Electron, PostgreSQL 18.7 tạm trên loopback, hồ sơ giả. Các lệnh `tmp/` là công cụ cục bộ tạo môi trường chạy riêng, không thuộc bộ cài. Các tệp kiểm thử chính được liên kết bên dưới.

| Bước | Bằng chứng |
|---|---|
| Trước sửa | `node node_modules/vitest/vitest.mjs run tests/frontend/office.test.tsx tests/http/catalog.test.ts -t CAT-03-S8` tái hiện cả hai lỗi. Form bắt nhập lý do. API trả 422 trước khi tới kiểm quyền nếu thiếu lý do. |
| Hồi quy | `npm.cmd test` đạt 311/311 trong 39 tệp. [Form](../../../tests/frontend/office.test.tsx) và [HTTP](../../../tests/http/catalog.test.ts) kiểm quyền, lý do thiếu, rỗng, toàn khoảng trắng, tự nhập, sai kiểu, quá dài và từ chối Nghỉ thiếu lý do. |
| Giao dịch thực | `node tmp/clinicflow-ux-check.mjs --identity` chạy [identity.test.ts](../../../tests/integration/identity.test.ts), đạt 14/14. Kiểm trong audit_logs đúng một EMPLOYEE_CHANGED cho hồ sơ vừa tạo khi gửi lại cùng khóa, người tạo trùng phiên và thời điểm nằm trong khoảng thực thi. Nghỉ với khoảng trắng trả 422, vẫn Đi làm và giữ phiên bản. Nghỉ có lý do hợp lệ trả 200. |
| Chrome | `node tmp/clinicflow-ux-check.mjs --screens` đạt 4/4 kịch bản [Nguồn lực](../../../tests/desktop/resources.test.ts), [Tiếp nhận](../../../tests/desktop/intake.test.ts), [Điều phối](../../../tests/desktop/dispatch.test.ts), [Tài khoản và Báo cáo](../../../tests/desktop/accounts-reports.test.ts) ở 1440×900 và 1024×768. Kiểm tạo nhân viên trên desktop và chặn Nghỉ thiếu lý do ở cỡ gọn. |
| Đo bổ sung | Một bài đo tạm trên cùng dữ liệu nền và cách khởi động của intake.test.ts, chạy riêng qua Vitest và Playwright, đạt cả hai luồng ở mục 2. Đếm sau mỗi thao tác thành công. Kết quả 15 và 16. Đã dọn hai tệp đo tạm. Không dùng con số hiện tại làm điều kiện buộc giao diện sau này phải giữ nhiều bước. |
| Electron | `node tmp/clinicflow-remediation-desktop.mjs --desktop` đạt điều hướng 23 tuyến, cỡ gọn, ba vai trò, lưu Excel ngày và KPI, giữ nháp từ khay và ẩn khi mất quyền. Kiểm điều hướng không đồng nghĩa đã ghi dữ liệu ở mọi tuyến. |
| Công cụ độc lập | `npm.cmd run test:desktop` đạt kết nối, cô lập renderer, lỗi khởi động, mở lần hai, thu nhỏ và thoát. `npm.cmd run test:windows` đạt hiển thị 73–75 ở cả hai kích thước, chỉ đọc, ngoại tuyến. |
| Kiến trúc và build | `npm.cmd run lint` đạt. `npm.cmd run build` với NODE_ENV=production đạt, còn cảnh báo Vite về dung lượng gói và chỉ thị use client. |

**Giới hạn** — Chưa thay bản cài tại quầy. Không dùng dữ liệu thực tế. Chưa chạy cài, gỡ, khôi phục hoặc Cloudinary thật trong lượt này. Chưa kiểm thử người dùng với chủ phòng khám. Các chỉ tiêu cho luồng đề xuất chưa triển khai và chưa đo.
