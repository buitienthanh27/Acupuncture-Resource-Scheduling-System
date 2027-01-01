# ClinicFlow Web · Báo cáo chức năng và đối chiếu ghi âm OC-07

**Mốc đối chiếu:** nhánh `main` ở `f54319b` và phần thay đổi tại máy đến nghiệm thu 7.33. Báo cáo dùng tám bản trích đã biên tập của cuộc trao đổi 22/12/2026, bảng đối chiếu 112 quyết định, các quyết định web về sau, OpenSpec, mã nguồn liên quan và kết quả kiểm thử đã lưu. Các ví dụ dùng để bàn phương án trong ghi âm chỉ thành quy tắc khi có quyết định xác nhận. [Biên bản ghi âm](../requirements/oc07-trao-doi-2026-12-22.md) · [Đối chiếu 112 quyết định](../requirements/oc07-web-review.md) · [Quyết định hiện hành](current.md) · [OpenSpec OC-07](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md)

## 1. Tình trạng tổng thể

Luồng chính có thể diễn tập trên website local với sáu vị trí. Người bệnh được tìm hoặc tạo tại quầy, xác nhận đã đo huyết áp, khám hoặc đối chiếu chỉ định còn hiệu lực, được hướng dẫn khi cần, phân phòng/giường/nhân viên, thực hiện theo pha, hoàn thiện hồ sơ rồi ghi ra viện. Báo cáo sử dụng sự kiện đã thực hiện và các mốc nghiệp vụ đã ghi. Các nhánh ngoại lệ có mức xác minh riêng ở từng mục bên dưới.

**137/253 đầu việc OpenSpec đã đánh dấu hoàn thành, 116 mục còn mở.** Checklist đếm cả điều kiện nghiệm thu, kỹ thuật và phát hành. Một chức năng đã chạy ở local vẫn có thể còn mục đối chiếu tại cơ sở hoặc tình huống chưa bao phủ. [Checklist OpenSpec](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md)

| Nhóm trong OpenSpec | Đã đánh dấu | Còn mở |
| --- | ---: | ---: |
| Hệ thống | 5/5 | 0 |
| Danh mục | 5/5 | 0 |
| Căn cứ, G1–G4 và hợp đồng | 1/20 | 19 |
| Config, common và domain | 24/30 | 6 |
| Ports và giao dịch | 6/10 | 4 |
| Application | 30/47 | 17 |
| Infrastructure, migration và PostgreSQL | 17/28 | 11 |
| HTTP và kết nối | 16/24 | 8 |
| Website React và UX | 33/53 | 20 |
| Triển khai và kiểm chứng tại cơ sở | 0/25 | 25 |
| Điều kiện phát hành, quyết định và bàn giao | 0/6 | 6 |

## 2. Luồng thao tác tại phòng khám

| Trạm | Thao tác của người dùng | Điều kiện hoặc kết quả cần thấy |
| --- | --- | --- |
| **Tiếp nhận** | Tìm bằng dữ liệu nhận diện đang có → đối chiếu → mở lượt cũ hoặc nhận lượt mới. Người có quyền ghi nhận đã đo huyết áp trong phạm vi được giao. | Hồ sơ và lượt đến là hai bản ghi riêng. Người chưa xác nhận có mặt ở ca mới nằm trong Hẹn quay lại. Thiếu xác nhận đo vẫn có việc phải xử lý trước khi bắt đầu nghiệp vụ yêu cầu đã đo. |
| **Điều phối** | Mở hàng chờ → giao bác sĩ/bàn khám hoặc Hướng dẫn khi cần → chọn phòng và xem đề xuất → phân tay hoặc duyệt phương án. | Chỉ lượt đủ điều kiện mới được giữ nguồn lực. Có thể thấy ngay lý do chưa xếp được. Kế hoạch, giữ chỗ và đang thực hiện có trạng thái riêng. |
| **Bác sĩ** | Nhận đúng lượt → đối chiếu kết quả đo → khám và ghi nhận → chọn bệnh, mẫu hoặc thủ thuật → ký. Với lượt quay lại, mở chỉ định còn hiệu lực để đối chiếu. | Chỉ bản đã ký, đúng phiên bản và đủ quyền mới có hiệu lực. Hai quyết định rà nhóm bệnh và rà chuỗi mã có thể cần hai người khác nhau. |
| **Hướng dẫn** | Nhận việc đích danh → **Đón người bệnh** → hoàn tất hướng dẫn. Nếu Điều phối bàn giao, người mới nhận lại việc trong phiên của mình. | Tải đang hướng dẫn thuộc đúng người. Lượt bắt buộc qua Hướng dẫn chỉ đủ điều kiện phân khi bước này hoàn tất. |
| **Kỹ thuật viên** | Mở công việc của mình → bắt đầu pha khả dụng → theo dõi đồng hồ → xác nhận từng pha → trả giường và xác nhận sạch theo quy trình. | Giờ thực lấy từ máy chủ hoặc nguồn ghi được cho phép. Hết giờ dự kiến phát nhắc. Sự cố, từ chối hay yêu cầu bàn giao được chuyển cho Điều phối xử lý. |
| **Hồ sơ** | Mở đợt được giao → kiểm căn cứ → gửi trả để bổ sung nếu thiếu → hoàn thiện → ghi ra viện nếu có quyền. | Hoàn thiện và ra viện có hai quyền và mốc riêng. Người được giao có cả hai quyền có thể chọn ghi gộp trong một giao dịch. |
| **Chủ phòng khám hoặc người có quyền báo cáo** | Mở Tổng quan vận hành, Báo cáo ngày hoặc Bệnh nhân ra viện → chọn kỳ/lọc → mở chi tiết hoặc lưu Excel. | Xem đúng đơn vị lượt, người, buổi hoặc lần thực hiện. Khi đợt chuyển từ chờ sang đã ra viện, bộ lọc dùng mốc ra viện. |

Phòng khám có thể đưa một lượt có sổ hoặc phiếu sang đường đối chiếu đã có, thay vì lặp lại toàn bộ luồng khám. Việc dùng lại chỉ định phụ thuộc nguồn, hiệu lực, phạm vi người và đợt, cùng kết quả rà sai lệch của người có quyền. [Các kịch bản nghiệp vụ](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) · [Hướng dẫn dùng local](../../README.md)

## 3. Từng module và quy tắc đã kiểm

### 3.1 Hệ thống

- **Đăng nhập và quyền.** Một địa chỉ `localhost:5173`. Access Token và Refresh Token dùng JWT qua cookie HttpOnly. Refresh được xoay vòng, lệnh ghi kiểm CSRF. Quản trị được tạo và gán mẫu ở sáu vị trí theo quyền quản lý của mình. Quyền thực tế phụ thuộc hành động, vị trí đang dùng, trạng thái phiên và đối tượng đang được giao. Tài khoản quản trị, hồ sơ nhân viên và trạng thái đi làm được quản lý riêng. Nhân viên kiêm nhiều vị trí phải chọn vị trí cho việc đang xử lý. [Hệ thống web](evidence/oc07-system-web-2026-12-23.md)
- **Phiên, mất quyền và nhật ký.** Phiên hết hạn sau 30 phút không hoạt động hoặc tối đa 10 giờ. Đổi quyền hoặc thu hồi phiên cập nhật cả API, refresh và kênh thông báo SSE. Website che dữ liệu khi mất phiên, đối chiếu lại dữ liệu và ngữ cảnh nháp trước khi cho tiếp tục. Biểu mẫu dùng xác nhận chung cho thao tác có hậu quả, chống gửi lặp và giữ đúng đích thao tác. [Quyết định Hệ thống](current.md#oc07-system) · [Kiểm giao diện Hệ thống](evidence/oc07-system-ui.md)
- **Công cụ quản trị.** Có các màn Tài khoản, Mẫu phân quyền, Lịch và cấu hình, Nhật ký, Phiên đăng nhập. Chủ phòng khám xem và thu hồi phiên theo quyền. Trạng thái cơ sở và cấu hình được kiểm tại đăng nhập. OpenSpec đã chốt sáu công tắc riêng cho QR, nháp qua Hồ sơ, nhập lịch sử Excel, mô phỏng, báo cáo giá trị và phân bổ. Danh sách này là đích cấu hình. Nghiệm thu đầy đủ khi tắt giữa quy trình, bảo toàn việc đang chạy và giữ quyền hiện hành còn mở ở 7.40. [Kiểm giao diện Hệ thống](evidence/oc07-system-ui.md) · [POS-24](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md)
- **Xác nhận và đăng xuất trên máy dùng chung, mục 4.22.** Khi chọn hành động gộp, công đoạn và thu hồi đúng phiên được ghi trong cùng giao dịch. Nếu mất phản hồi, dữ liệu người bệnh bị ẩn, người kế tiếp đăng nhập độc lập. Khi tài khoản gốc trở lại đúng ngữ cảnh, hệ thống kiểm biên nhận của cùng lệnh trước khi cho thử lại. Lỗi khi thu hồi hoàn tác phần xác nhận và lệnh gửi lại đúng mã chỉ tạo một kết quả. [Kiểm máy dùng chung](evidence/oc07-shared-exit.md)

### 3.2 Bệnh nhân và Tiếp nhận

- **Tra cứu, nhận nhanh và chống trùng.** Tìm từ toàn bộ kho theo quyền, xem mã, họ tên, thông tin ngày/năm sinh và số điện thoại được che phù hợp. Người có quyền có thể đối chiếu số căn cước nhập tay. Trùng tên hoặc cùng đuôi điện thoại đưa ra danh sách đối chiếu theo trang. Căn cước trùng hoặc nhận diện chưa rõ cần xử lý theo hồ sơ gốc. Luồng đã xử lý tình huống có hơn 50 ứng viên, gồm đối chiếu qua nhiều trang và kiểm lại phiên bản trước khi lưu. [Danh sách bệnh nhân](evidence/oc07-patient-directory.md) · [Kiểm dữ liệu lớn](evidence/oc07-web-patient-workspace.md)
- **Tạo hồ sơ và nhận lượt.** Dùng nhận ngay khi đã đủ điều kiện. Chọn chỉ lưu hồ sơ khi ca ngừng nhận, giữ nháp đã nhập để xác nhận theo luồng tương ứng. Nếu đã có lượt mở, mở lượt hiện có. Khi mất phản hồi, biên nhận cho biết đã lưu người hay đã nhận lượt. Khi không còn bước quầy phải làm, con trỏ quay về ô tìm, vẫn có nút mở lượt vừa nhận. Chọn Hẹn quay lại để lọc riêng người chưa xác nhận có mặt. Nhận nhầm chỉ sửa được theo quyền trên lượt do chính mình vừa tạo, trước khi phát sinh nghiệp vụ, phân công hoặc giữ chỗ, có lý do và nhật ký. [BN01–BN16](../requirements/oc07-patient-review.md) · [Biên nhận và phục hồi](evidence/oc07-intake-receipts.md)
- **Huyết áp và lịch sử.** Lượt mới và lượt quay lại đều cần xác nhận đã đo. Hai số đo là tùy chọn theo W4. Quyền đo riêng được kiểm theo liên kết nhân viên y tế và phạm vi. Tiếp nhận thao tác với lượt đang chờ tại quầy hiện hành. Hướng dẫn và Bác sĩ thao tác trên lượt được giao. Khi cần quyết định chuyên môn, bác sĩ trực tiếp phụ trách xác nhận xử lý. Danh sách hiển thị ba ngày có mặt gần nhất, gồm ngày chỉ khám hoặc đã đến rồi hẹn lại, có thể mở rộng theo khoảng. [Luồng Bệnh nhân](evidence/oc07-web-patient-workspace.md) · [Quyết định BRD](../requirements/oc07-brd-review.md)
- **Theo dõi đợt mở, POS-16.** Trong **Hệ thống → Mẫu phân quyền**, chọn thủ công quyền **Theo dõi đợt mở** cho mẫu Tiếp nhận được phép. Tab chỉ đọc tách đợt đã bắt đầu theo mốc điều trị thật và đợt chưa bắt đầu theo mốc ký chỉ định đủ căn cứ. Mẫu mới và mẫu sao chép mặc định bỏ chọn quyền. Đã kiểm thu hồi bằng API, cookie, refresh, SSE và giao diện. [Kiểm POS-16](evidence/oc07-course-tracking.md)
- **Còn mở.** Đầu đọc QR cần thử ở cơ sở. [5.14A](evidence/oc07-g3-values-identity.md) giữ nhập tay và QR có đối chiếu, tắt ảnh thật trong đợt đầu. Điều chỉnh nhập lịch sử theo nhóm, liên kết với đợt còn dở và xác minh nguồn từ phần mềm cũ còn các mục 4.28, 7.35, 7.36. [Checklist OC-07](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md)

### 3.3 Danh mục

- **Bệnh và mẫu liệu trình.** Vào **Danh mục → Bệnh và mẫu** để quản lý **Nhóm bệnh → Bệnh chi tiết**. Ví dụ Cổ là nhóm, Đau cổ và Mỏi cổ là bệnh chi tiết thuộc nhóm. Vai trò bệnh chính hay bệnh kèm thuộc dữ liệu của lần khám, độc lập với quan hệ danh mục. Mã bệnh là danh mục riêng. Chọn mẫu hoặc gói để điền nhanh danh sách thủ thuật vào biểu mẫu bác sĩ. Bác sĩ đối chiếu, chỉnh phần được phép và ký. Phiên bản mới giữ lịch sử của mẫu đã dùng. Xóa có xác nhận và điều kiện tham chiếu. [Phạm vi danh mục](../requirements/oc07-catalog.md) · [Kiểm giao diện](evidence/oc07-catalog-workspace.md)
- **Nguồn lực và lịch.** Dùng Nguồn lực để quản lý phòng, bàn khám, giường, máy, nhân viên và lịch. Cấu hình loại trạm, máy gắn hoặc máy phù hợp, năng lực, giới hạn tải, giờ nhận việc và giãn cách dùng cho điều phối. Hồ sơ nhân viên mới mặc định Nghỉ, tạo hồ sơ không bắt buộc lý do, nhật ký ghi người tạo và thời điểm. Chuyển sang Nghỉ cần lý do. Nghỉ hoặc rút nguồn lực loại phần việc mới, việc đang chạy tiếp tục theo quy trình hoàn tất hoặc bàn giao. [Danh mục và năng lực](evidence/oc07-catalog.md) · [Lịch chung](evidence/oc07-shared-calendar.md)
- **Quy tắc kết hợp và giá.** Quy tắc kết hợp cấu hình theo nhóm chính, đúng cặp pha có hướng và đúng phiên bản. Lịch sử cấu hình giá có nền ràng buộc phiên bản, kiểm không chồng thời hạn hiệu lực. Báo cáo giá trị, chia công và vật tư vẫn là phần hoãn. [Kiểm 2.30](evidence/oc07-overlap.md) · [OpenSpec 5.13](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md)

### 3.4 Điều phối, lịch tài nguyên và phòng thủ thuật

- **Bảng Điều phối.** Năm nhóm gồm **Chờ khám**, **Chờ xác minh**, **Chờ đo**, **Chờ phân giường** và **Đã phân**. Mở chi tiết lượt để xem việc còn thiếu, giờ đã chờ và phương án. Sơ đồ phân biệt giường trống, đề xuất, đã giữ, đang điều trị, quá dự kiến, vệ sinh và tạm khóa. Mở giường để xem người bệnh, KTV, giờ kế hoạch, giờ thực tế, công đoạn và nhật ký. Nhãn đề xuất chỉ là lịch tính thử. [Kiểm 7.51](evidence/oc07-dispatch-751.md) · [Kiểm sơ đồ và ngăn chi tiết](evidence/oc07-coordination-workspace.md)
- **Phân thủ công, gợi ý và tự động.** Phân tay đúng lượt bằng giường, nhân sự và thời gian hợp lệ, ghi lý do theo luồng. Gợi ý cho phép duyệt nhiều lượt. Chế độ tự động đòi hỏi quyền và bật theo quy trình. Máy chủ khóa nguồn lực, kiểm lại phiên bản, ca, giường, máy, kỹ năng, thứ tự pha, huyết áp, hướng dẫn và chỉ định trước khi ghi. Nếu phương án nhóm đã cũ hoặc một lượt không còn đủ điều kiện, cả phương án bị từ chối để tính lại. Phân công chỉ giữ nguồn lực. KTV xác nhận bắt đầu khi thực sự làm. [Kiểm ba chế độ](evidence/oc07-dispatch-actions.md)
- **Thứ tự chọn người.** Lọc người **trống lịch trong khoảng cần làm**, có mặt theo lịch, nhận được việc, đủ năng lực và còn tải trước. Trong các phương án khả thi, ưu tiên người làm trọn các pha cần người, rồi giảm số lần đổi người. Khi tương đương, mặc định ưu tiên người từng phục vụ bệnh nhân hoặc dùng cân bằng tải theo cấu hình. Người quen đang bận bị loại khỏi khoảng đang xét. Một KTV đủ điều kiện là phương án ưu tiên trên cùng bệnh nhân, cùng giường. [Tiêu chí và phép thử](evidence/oc07-operational-overview.md)
- **Ca, khe ngắn và tăng ca.** Người có quyền mở nhận từng ca. Giờ ca có thể chỉnh. Mốc ngừng nhận mặc định trước kết thúc ca 20 phút, ví dụ 11:40 thành 11:20. Gia hạn nhận theo quyền, thời hạn và căn cứ, vẫn kiểm đủ giờ để làm trọn lượt và đệm. Điều phối chỉnh tăng ca, chỉ xét người khai khả dụng đủ đến giờ mới. Dồn phần việc chưa bắt đầu để tạo khe liên tục đủ giường, máy, người và đệm. 30 phút là mục tiêu mềm. Khe 22 phút vẫn dùng được cho công việc cần 17 phút. Khi đã khám sáng nhưng chưa điều trị và không kịp, giữ kết quả khám, chuyển cả phần điều trị sang chiều và xác nhận có mặt lại. [Khoảng trống và tăng ca](evidence/oc07-dispatch-751.md) · [Lịch chung](evidence/oc07-shared-calendar.md)
- **Dự báo cuối ca.** Xem riêng số đang chờ, số kịp, số không kịp hay chưa đủ dữ kiện và khả năng nhận thêm theo giả định gói/tỷ lệ khám. Dự báo bằng 0 là cảnh báo. Quyết định nhận và xếp vẫn dựa trên ca và điều kiện thật. Đã kiểm cách chọn người nhất quán trên cùng đầu vào giả giữa xếp thật, mô phỏng và dự báo. Phạm vi toàn bộ tình huống dự báo và kiểm trên ca thật vẫn còn mục mở. [Tổng quan và phép so](evidence/oc07-operational-overview.md) · [Quyết định Điều phối](../requirements/oc07-dispatch-review.md)

### 3.5 Khám và điều trị

- **Bàn khám và chỉ định.** Điều phối giao bàn và người khám theo lịch chung. Bác sĩ nhận đúng lượt, ghi khám, chọn bệnh và thủ thuật hoặc mẫu, rồi ký. Có đường xác minh khi quên sổ hoặc có phiếu ngoài. Bàn khám được trả theo trạng thái quy định để dùng cho người khác khi công việc còn chờ bổ sung. Đã thử đổi bác sĩ trước khám. Tình huống đổi người khi chờ bổ sung đã được mô phỏng với dữ liệu thử. Chuyển bác sĩ ngay giữa lần khám đang diễn ra chưa có thao tác vận hành được nghiệm thu. [Bàn khám và Hồ sơ](evidence/oc07-record-workspace.md) · [Xác minh sổ và phiếu](evidence/oc07-clinical-ui.md)
- **Rà loại bệnh và rà chuỗi mã.** Mặc định ngày lịch thứ 21 kể từ ngày xác nhận nhóm chính là mốc nhắc bác sĩ rà. Chỉ đổi nhóm hoặc mã khi có căn cứ lâm sàng và đúng quyền. Giữ nguyên nhóm thì giữ mốc gốc. Nếu thiếu căn cứ ngày, giao diện đưa ra yêu cầu đối chiếu. Ba chế độ chính sách theo nhóm, theo thủ thuật hoặc kết hợp đã kiểm. Hàng chờ chia hai quyền cho hai bác sĩ, mỗi người chỉ xác nhận phần được cấp. Hệ thống lưu cả hai kết quả và kiểm phiên bản trước khi ký lại. Không tự đổi bệnh, buộc thay thủ thuật hay đóng đợt khi đến hạn. [Nhắc ngày 21 và hàng duyệt](evidence/oc07-clinical-ui.md)
- **Hướng dẫn và bàn giao.** Điều phối giao đích danh, người được giao đón và hoàn tất trên phiên của mình. Khi đổi người, việc và tải theo người nhận mới. Đã kiểm trên giao diện di động giả lập. Quyền ghi thay nếu được cấp là quyền riêng và cần căn cứ. Nghiệm thu chuỗi ghi hộ, xác nhận nhập bên ngoài và đối chiếu sau sửa vẫn mở. [Hướng dẫn và phân công](evidence/oc07-coordination-workspace.md) · [Các mục 4.44, 6.22, 7.49](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md)
- **Chồng thủ thuật, mục 2.30.** Ví dụ Điện châm gồm thiết lập, chạy máy, thu máy. Cứu chỉ được chèn vào pha chạy khi nhóm bệnh chính cho phép cặp pha tương ứng, bác sĩ ký cho lượt đó, đúng người bệnh và giường, có máy, đủ giám sát, thời gian và đệm. Ưu tiên một KTV đủ năng lực làm phần trực tiếp và duy trì giám sát nếu được phép, sau đó mới xét người thứ hai hoặc xếp tuần tự. Hai việc trực tiếp của cùng người không được trùng. Nếu pha chạy dừng, quyền kết hợp thay đổi hoặc mất giám sát, hệ thống kiểm lại trước pha tiếp theo. Thủ thuật Kéo yêu cầu bác sĩ đủ năng lực **trực tiếp** thực hiện khi cấu hình như vậy. [Kiểm chồng pha](evidence/oc07-overlap.md) · [Kiểm riêng thủ thuật Kéo](evidence/oc07-dispatch-751.md)
- **KTV, đồng hồ và ngoại lệ.** Giao diện ưu tiên việc hiện tại, bệnh nhân, giường, nút thao tác và từng đồng hồ. Mốc bắt đầu trên máy chủ để tải lại vẫn tái tạo được đồng hồ của các pha chạy đồng thời. Đến giờ dự kiến chỉ nhắc kiểm tra. KTV có thể báo sự cố máy, người bệnh không đồng ý hoặc cần bàn giao. Điều phối nhận báo và xử lý riêng. **Đã đọc** và **đã xử lý** là hai trạng thái. Báo sự cố chưa tự đổi người, dừng điều trị hay nhả giường. Bàn giao lưu người cũ, người mới và mốc thực, người cũ mất quyền trên công đoạn bàn giao. [Bốn giao diện vận hành](evidence/oc07-four-workspaces.md) · [Kiểm bàn giao](evidence/oc07-team-review.md)
- **Bổ sung chỉ định và đổi giường.** Đã kiểm luồng giới hạn khi bác sĩ bổ sung có căn cứ giữa lượt và Điều phối tính lại phần chưa chạy. Giữ dữ liệu pha đã bắt đầu và bản chỉ định trước. Qua giường khác cần đối chiếu hai trạm, vẫn giữ quy trình trả và vệ sinh tại giường cũ. Đây là phạm vi đã diễn tập của các trường hợp riêng, chưa khép toàn bộ ma trận cạnh tranh nhiều trạm và dữ liệu nâng cấp. [Bổ sung và chuyển giường](evidence/oc07-remaining-treatment.md)
- **Tính buổi và vượt số đã duyệt.** Tách suất điều trị ngày khỏi tiến độ đợt. Một buổi làm nhiều thủ thuật vẫn chỉ cộng một buổi khi hoàn tất đủ điều kiện. Dừng sau khi đã bắt đầu và chọn bảo lưu có lý do thì vẫn dùng suất ngày, chưa cộng tiến độ và giữ lịch sử các thủ thuật đã thực hiện. Đã đưa người vào giường nhưng chưa bắt đầu vẫn phải xử lý vệ sinh, chưa tiêu suất. Đợt đã đủ 10/10 thì khi chuẩn bị buổi 11 phải cảnh báo. Người có quyền xác nhận và ghi lý do đúng lượt, đúng phiên bản. Nếu việc xảy ra và đủ điều kiện thì tiến độ hiển thị 11/10. Thay đổi phiên bản hoặc số buổi làm xác nhận cũ mất hiệu lực. [POS-13](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) · [Kiểm POS-13-S5](evidence/oc07-clinical-ui.md#xác-nhận-vượt-số-buổi-trên-web)
- **Điều phối ghi thay, mục 7.33.** Từ **Bảng điều phối → Chi tiết giường → Công đoạn → Ghi thay**, chọn căn cứ KTV báo trực tiếp hoặc Điều phối đã xác minh. Nhập giờ hoàn tất thực tế và lý do. Người thực hiện lấy từ công đoạn được giao và chỉ đọc. Máy chủ kiểm người, phiên bản, giờ hợp lệ và quyền rồi ghi riêng người nhập, KTV, căn cứ, giờ thực hiện và giờ nhập. Gửi lại đúng khóa trả biên nhận cũ. Hoàn tất công đoạn cuối vẫn phải qua trả giường và vệ sinh. [Kiểm Chrome và PostgreSQL 7.33](evidence/oc07-proxy-completion.md)

### 3.6 Quản lý hồ sơ và ra viện

- **Hoàn thiện đợt.** Sau khi có quyết định chuyên môn và đủ điều kiện, đợt được giao đích danh. Người phụ trách xem dữ liệu, yêu cầu người ký bổ sung nếu có sai lệch, rồi xác nhận hoàn thiện. Yêu cầu bổ sung chưa xử lý chặn hoàn thiện. Bàn giao hồ sơ lưu nguyên người ký, lý do, trả lời và lịch sử. Người đã bàn giao mất quyền trên việc đó. [Kiểm bàn giao và bổ sung](evidence/oc07-record-workspace.md)
- **Ghi ra viện, mục 6.14.** Quyền hoàn thiện và quyền ghi ra viện là riêng. Có quyết định chuyên môn hợp lệ làm căn cứ. Người được giao có đủ cả hai quyền có thể chọn **Hoàn thiện hồ sơ và ghi ra viện** cùng một lần xác nhận, hoặc dùng hai bước. Kiểm giao dịch hoàn tác, gửi lặp, thu quyền và giữ số buổi. Khả năng bác sĩ kiêm nhiệm theo W5 có mô hình quyền và đã kiểm chuyển vị trí. Kiểm toàn bộ chế độ không có phòng hồ sơ riêng, giao lại trách nhiệm và nhắc cuối ngày vẫn mở. [Kiểm POS-15-S4](evidence/oc07-clinical-ui.md#hoàn-thiện-hồ-sơ-và-ghi-ra-viện) · [Checklist 4.41 và 7.40](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md)
- **Kỳ xuất hồ sơ và phần mềm cũ.** Có lịch tuần, ngày nghỉ, ngày mở bù và xem trước kỳ. Giá trị khởi tạo 7 ngày, cấu hình theo ngày lịch hoặc ngày thực điều trị. Khi dùng ngày thực điều trị, nhiều lần trong một ngày vẫn là một ngày. Kỳ xuất, ngày rà bệnh và mốc ra viện độc lập. Hoàn thiện danh sách xuất, xử lý kỳ lẻ/xuất lại và xác nhận đã chép từng trường sang phần mềm cũ còn mở. Phần mềm cũ được mô tả không có import. Mục tiêu là giảm nhập hai lần từ Excel bằng thao tác sao chép có đối chiếu. [Kiểm lịch và kỳ](evidence/oc07-shared-calendar.md) · [W2 và W9](../requirements/oc07-web-review.md) · [Checklist 4.37 và 7.49](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md)
- **Phần tiếp theo, mục 7.34.** Kiểm riêng kết thúc sớm hoặc chuyển viện có căn cứ, đính chính trước và sau ghi ra viện, giữ người và mốc gốc, phần thực đã ghi và xác định báo cáo nào cần xem lại. Luồng hoàn thiện và ghi ra viện thông thường đã có. Mẫu hồ sơ thực đã ẩn thông tin vẫn chưa có để đối chiếu các nhánh đặc biệt. [POS-15-S1/S5 và 7.34](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md)

### 3.7 Báo cáo

| Màn hình | Thao tác và cách đọc |
| --- | --- |
| **Tổng quan vận hành** | Chọn kỳ để xem lượt tiếp nhận, bệnh nhân duy nhất, buổi hoàn tất, thời gian chờ và công suất giường. Hàng chờ và số giường đang điều trị có mốc tức thời riêng. Người tạm vắng tách khỏi số có mặt. Công suất theo kỳ dùng thời gian sử dụng trên thời gian giường khả dụng, gộp các khoảng trùng. Khi thiếu lịch sử hiển thị chưa xác định. |
| **Báo cáo ngày** | Chọn ngày thực hiện theo giờ Việt Nam, lọc thủ thuật hoặc nhân viên, xem chi tiết và lưu Excel theo quyền. Một dòng cho mỗi lần thực hiện. Nếu có bàn giao, giữ một dòng có đầy đủ KTV và khung giờ của từng người. Lọc một KTV vẫn giữ phần tham gia của đồng nghiệp trên cùng dòng. Phần trực tiếp và giám sát tách riêng. Giữ tệp đã lưu và cơ chế nhắc xuất lại của báo cáo ngày hiện có. |
| **Bệnh nhân ra viện** | Một dòng mỗi đợt, gồm hoàn thiện chờ ra viện và đã ra viện. Lọc theo ngày hoàn thiện nếu còn chờ hoặc ngày ra viện nếu đã ghi và hiện rõ mốc đó. Hiện mã, tên, năm sinh, ngày vào/ra, bệnh có dữ liệu, tiến độ, bác sĩ và người xác nhận theo trạng thái. Mở từng đợt để xem ngày, thủ thuật, giờ và KTV. Excel có trang tính tổng hợp và chi tiết liên kết bằng mã đợt. Bệnh kèm có thể hiện khi đã có nguồn. Luồng nhập bệnh kèm mới chưa hoàn thành. |
| **Báo cáo giá trị dịch vụ** | Đã chốt cách tính cho từng lần khám thực và chỉ cộng giá máy nếu có giá riêng ngoài thủ thuật. Có nền lịch sử giá. Phần tổng hợp giá trị, phân bổ công, vật tư và xuất báo cáo tương ứng đang hoãn. |

Báo cáo dữ liệu người bệnh giới hạn theo quyền xem/xuất. Đã thử quyền trực tiếp với dữ liệu giả và đối chiếu nội dung tệp. Hai báo cáo chi tiết hiện là biểu nội bộ theo các cột đã chốt. Mẫu biểu từ phòng khám, hồ sơ chính thức hoặc tích hợp cổng ngoài vẫn nằm ngoài phạm vi đã nghiệm thu. [Tổng quan](evidence/oc07-operational-overview.md) · [Báo cáo ngày và ra viện](evidence/oc07-internal-reports.md)

### Màn hình bổ trợ vẫn có trên web

| Màn hình | Phạm vi trong OC-07 |
| --- | --- |
| **Mô phỏng** | Thử phương án bằng dữ liệu mô phỏng, xem công suất và so sánh. Tách khỏi điều phối thật. Đã kiểm tiêu chí xếp trên cùng đầu vào thử. [Mô phỏng và Tổng quan](evidence/oc07-operational-overview.md) |
| **Nhập lịch sử Excel** | Có màn nhập từ tệp theo quyền. Phần nối vào đợt mở đang điều trị và nghiệm thu các nhóm sai lệch vẫn theo 4.28 và 7.35. |
| **Phiếu dự phòng và Nhập bù** | Website có màn lấy phiếu để in và màn nhập bù từ phiếu giấy. Đây là đường vận hành dự phòng. Việc nối đủ các kịch bản mới của OC-07 và đối chiếu phần mềm ngoài tiếp tục theo checklist. |

[Đường dẫn giao diện hiện có](../../src/frontend/src/main.tsx) · [OpenSpec OC-07](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md)

## 4. Truy vết tám bản trích và quyết định W1–W9

Tổng thời lượng tài liệu nguồn đã lập chỉ mục **1 giờ 56 phút 34,25 giây**, các tệp mang số **1, 2, 3, 5, 6, 7, 8, 9**. Danh mục nguồn ghi chưa có căn cứ xác định tệp 4. Bảng dưới nối từng nguồn với phần đã hoặc chưa đưa vào vận hành. [Danh mục bản trích](../requirements/oc07-trao-doi-2026-12-22.md)

| Bản trích | Nhu cầu khách hàng và tình trạng đối chiếu |
| --- | --- |
| **1** | Căn cước, kết nối web, thư viện dữ liệu. Nhập và tra cứu căn cước bằng tay theo quyền đã kiểm. QR/ảnh chờ giai đoạn tiếp theo. [Bản trích 1](../requirements/oc07-2026-12-22/1.md) |
| **2** | Chuyển qua khám, phòng thủ thuật, Hồ sơ và ra viện. Luồng thường, quyền theo vị trí, người nhận đích danh và ghi gộp đã kiểm. Kiêm nhiệm đầy đủ, đóng hồ sơ đặc biệt và tính tiền còn mở. [Bản trích 2](../requirements/oc07-2026-12-22/2.md) |
| **3** | Dồn lịch để tận dụng thời gian. Đã có khe liên tục, giờ theo tài nguyên và đệm, tăng ca, giữ nguyên phần việc đã thực hiện. [Bản trích 3](../requirements/oc07-2026-12-22/3.md) |
| **5** | Khe trống, mốc bệnh và kỳ hồ sơ, thay Excel, nhân viên quên bấm, chốt trạng thái. Đã có cảnh báo riêng, lịch và xem trước kỳ, báo cáo nội bộ, nhắc theo pha và ghi thay có căn cứ. Sao chép vào hệ cũ, chốt/xuất lại theo kỳ và giá còn mở. [Bản trích 5](../requirements/oc07-2026-12-22/5.md) |
| **6** | Giường chuyên dụng, thay đổi chỉ định, ký nhận, mẫu, ngày nghỉ. Đã có danh mục, lịch và ngoại lệ ngày nghỉ, bổ sung và chuyển giường đã diễn tập trong phạm vi riêng. [Bản trích 6](../requirements/oc07-2026-12-22/6.md) |
| **7** | Định danh, lịch sử, huyết áp, phòng và trợ lý. Đã có tra cứu đa trường, ngày hoạt động, xác nhận đo, phòng/giường và phân Hướng dẫn. [Bản trích 7](../requirements/oc07-2026-12-22/7.md) |
| **8** | Hướng dẫn căn cứ chỉ định và phạm vi được giao, thao tác mở dữ liệu. Đã kiểm danh sách đúng người và trao đổi trạng thái; phần trao đổi file/hệ cũ chưa khép. [Bản trích 8](../requirements/oc07-2026-12-22/8.md) |
| **9** | Khởi tạo, tải Hướng dẫn, máy, pha song song, mẫu và ghi chú. Đã có mẫu chọn nhanh, tải theo phân công, điều kiện chồng pha cùng giường và thời gian độc lập. [Bản trích 9](../requirements/oc07-2026-12-22/9.md) |

| Quyết định | Đối chiếu |
| --- | --- |
| **W1** | Một website truy cập từ xa. Đã kiểm web local. Một tên miền, một VPS và HTTPS đã có phương án. Chưa nghiệm thu ngoài cơ sở. |
| **W2** | Chu kỳ 7 ngày là giá trị khởi tạo, cấu hình được cùng lịch tuần, nghỉ lễ và mở bù. Có xem trước. Chốt kỳ và xuất lại còn mở. |
| **W3** | Mốc ngày lịch thứ 21 để bác sĩ rà lại bệnh chính. Đã kiểm ngày 20 và 21, trường hợp chưa có mốc và quyền xác nhận. |
| **W4** | Bắt buộc xác nhận đã đo huyết áp ở lượt mới và cũ, hai chỉ số tùy chọn, kiểm phạm vi người đo và người xử lý chuyên môn. |
| **W5** | Bác sĩ có thể kiêm Hồ sơ khi được cấp và được giao. Kiểm đủ tổ hợp cơ sở dùng bác sĩ kiêm nhiệm và không có phòng riêng còn mở. |
| **W6** | Hướng dẫn nhận và hoàn tất việc đích danh, có thể cấp riêng quyền ghi thay có căn cứ. Luồng giao và hoàn tất đã kiểm, kịch bản ghi thay mở rộng và liên kết xác nhận hệ cũ còn mở. |
| **W7** | Chồng pha theo nhóm chính, phiên bản cặp pha và chỉ định đã ký. Đã kiểm ưu tiên một KTV, đủ tải, giám sát, đệm, và phương án tuần tự. |
| **W8** | Tính mỗi khám thực một lần, máy chỉ tính thêm nếu có giá riêng ngoài thủ thuật. Tính công, giá trị và vật tư đang hoãn. |
| **W9** | Website thay Excel làm nguồn vận hành. Người dùng đưa dữ liệu đã đối chiếu sang hệ cũ bằng sao chép. Báo cáo nội bộ đã có, màn sao chép và xác nhận hoàn thành từng trường còn mở. |

Các quyết định chi tiết ban đầu được truy theo nhóm chức năng trong đối chiếu Q01–Q112. Quyền và ngoại lệ mới theo W1–W9, D01–D12, ĐP01–ĐP08, BN01–BN16 và OpenSpec hiện hành. [Đối chiếu quyết định](../requirements/oc07-web-review.md) · [BRD](../requirements/oc07-brd-review.md) · [Điều phối](../requirements/oc07-dispatch-review.md) · [Bệnh nhân](../requirements/oc07-patient-review.md)

## 5. Các mối liên hệ cần kiểm khi demo

| Dữ liệu | Gắn với và kiểm điều gì |
| --- | --- |
| **Hồ sơ người bệnh → lượt đến → đợt** | Một người có nhiều lượt và lịch sử. Lượt là sự kiện đến/quay lại của đúng người, đợt giữ tiến độ và chỉ định. Lưu hồ sơ riêng, hẹn lại, kết thúc lượt và đóng đợt là các sự kiện khác nhau. |
| **Đợt → chỉ định có phiên bản → buổi → lần thực hiện → pha** | Chỉ định là căn cứ chuyên môn. Buổi có thể chứa nhiều lần thực hiện, từng lần có nhiều pha. Sửa phần chưa bắt đầu theo quy trình giữ mốc, người và pha đã thực hiện. Tham chiếu đúng phiên bản ngăn duyệt hoặc thực hiện từ bản cũ. |
| **Lần thực hiện → phân công và nguồn lực** | Giữ giường, máy, bàn khám và nhân viên theo khoảng, có quy tắc pha trực tiếp và giám sát. Bàn giao giữ các đoạn thời gian theo người. Nguồn lực chỉ đổi trạng thái theo tác vụ có quyền và mốc thật. |
| **Đợt → hồ sơ đã hoàn thiện → ra viện** | Giữ quyết định chuyên môn, người được giao, mốc hoàn thiện, mốc ra viện và các trao đổi. Ghi ra viện có căn cứ và quyền riêng. |
| **Sự kiện → báo cáo và nhật ký** | Báo cáo ngày lấy lần thực hiện thật. Báo cáo ra viện lấy đợt và mốc theo trạng thái. Nhật ký giữ tài khoản nhập, người làm, phiên bản và căn cứ ở các thao tác cần lưu vết. Giao dịch nghiệp vụ gồm kiểm quyền, khóa nguồn lực, chống ghi lặp và nhật ký. Thông báo phát sau khi giao dịch thành công. |

[Bảng liên kết OC-07](evidence/oc07-table-links-2026-12-23.md) · [Luồng dữ liệu từng vị trí](evidence/oc07-data-flow-2026-12-23.md)

## 6. Kiểm thử, kịch bản demo và phần còn mở

**Bằng chứng hồi quy mới nhất được lưu ở mốc 7.33.** Có 437 ca unit, HTTP và frontend, 165 ca PostgreSQL, bốn kịch bản Clinical hiện có, bộ sáu vị trí và các ca POS-13-S5, POS-14-S1, LAN-03-S4, POS-14-S3, POS-15-S4 và POS-16 đạt. Đã mở Chrome có cửa sổ trên Windows với dữ liệu giả cho hai căn cứ ghi thay. Bài KPI có một lượt quá giờ khi nhiều bộ chạy đồng thời, lần chạy riêng và lần chạy lại toàn bộ PostgreSQL đạt. Báo cáo này đối chiếu bằng chứng đã lưu, chưa chạy lại bộ ứng dụng hoặc phát lại âm thanh gốc. [Hồi quy 7.33](evidence/oc07-proxy-completion.md)

**Quy mô đã thử.** Browser kiểm hồ sơ giả từ bộ 1.200 người, tìm và đối chiếu nhiều trang. Đo PostgreSQL riêng trên 51.001 hồ sơ và 254.999 lượt giả đối chiếu chỉ mục và tác động ghi. Từng màn được thử ở các cỡ quầy và điện thoại ghi trong bằng chứng, có kiểm bàn phím, focus và giảm chuyển động. Số liệu này thuộc môi trường local, phép đo nhiều người đồng thời trên VPS và thiết bị thật vẫn mở. [Bệnh nhân và phép đo PostgreSQL](evidence/oc07-web-patient-workspace.md) · [Trải nghiệm Hệ thống](evidence/oc07-system-responsive.md)

**Thứ tự demo đề xuất trên dữ liệu giả.**

1. Dùng `npm.cmd run web` và mở [localhost:5173/login](http://localhost:5173/login). Dùng các tài khoản thử từ README và mật khẩu in ở terminal. Mở hồ sơ trình duyệt độc lập để quan sát giao việc giữa các vai trò. [Cách chạy](../../README.md)
2. Tiếp nhận tìm người cũ, đối chiếu có lượt mở, thử tạo và nhận người mới, rồi thử chỉ lưu khi ca ngừng nhận. Chuyển vai trò thực hiện xác nhận đo trong phạm vi cấp quyền. Dùng `npm.cmd run web -- --patients` để thử danh sách dài và lịch sử.
3. Dùng `npm.cmd run web:dispatch` để thử bộ 10 lượt, phân 2 lượt, khe Cứu 22 phút, Kéo khi bác sĩ bận và tăng ca. Mở thêm phiên Hướng dẫn để đón người và phiên KTV để xem pha, báo sự cố hoặc yêu cầu bàn giao. [Dữ liệu demo Điều phối](../../README.md#thử-điều-phối-10-lượt)
4. Thử ghi thay một công đoạn, xác nhận và đăng xuất khi mất phản hồi, rồi hoàn thiện và ghi ra viện với hai tài khoản có quyền khác nhau. Mở báo cáo ngày và ra viện, đối chiếu người, giờ, tiến độ và bản Excel. [Kiểm máy dùng chung](evidence/oc07-shared-exit.md) · [Kiểm ghi thay](evidence/oc07-proxy-completion.md) · [Kiểm hai báo cáo](evidence/oc07-internal-reports.md)

| Nhóm còn mở | Điểm chốt tiếp theo |
| --- | --- |
| **Hồ sơ** | **7.34**, kết thúc sớm và đính chính trước/sau ghi ra viện. Sau đó đối chiếu 4.41 và 7.40 cho chế độ kiêm nhiệm, cấu hình bước, việc đang mở và nhắc cuối ngày. |
| **Kỳ xuất và phần mềm cũ** | 4.37, 4.44, 6.22 và 7.49 cho chốt/xuất lại kỳ, đối chiếu thay đổi và thao tác sao chép theo quyền. Bổ sung mẫu khách hàng đã ẩn thông tin khi có. |
| **Định danh và nguồn dữ liệu cũ** | Dùng nhập tay hiện tại. QR và ảnh để sau, cần mẫu giả và thông tin đầu đọc cùng quy định ảnh. Nghiệm thu nhập lịch sử theo nhóm và nguồn xác minh riêng. |
| **Giá trị, tính công và vật tư** | Giữ phạm vi hoãn đã chốt. Mở lại theo quyết định riêng. |
| **Đưa lên VPS và nghiệm thu tại phòng khám** | Theo phương án một tên miền, một VPS, tác vụ cron 00:00 và giữ hai bản sao lưu thành công gần nhất. Chưa có bằng chứng triển khai ngoài, diễn tập phục hồi, xác nhận RPO/RTO, tải thật hay UAT. Cloudinary vẫn để sau. |

[Checklist phần còn mở](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) · [Phương án VPS và sao lưu](../architecture/08-web-vps.md)
