# Hướng dẫn review nghiệp vụ ClinicFlow

| Thuộc tính | Nội dung |
| --- | --- |
| Mã / phiên bản | BUSINESS-REVIEW-001 / v1.5, ngày 17/12/2026, Asia/Bangkok |
| Mục đích | Nắm luồng vận hành, dữ liệu đi qua từng bước và các chức năng cần thiết kế |
| Trạng thái | [Chốt luồng ban đầu](../process/records.md#business-confirm-20261202) ngày 02/12, bổ sung giờ nhận và dự báo ngày 03/12, [điều phối câu 35–42](business-rules.md) ngày 16/12. Chưa nghiệm thu ứng dụng. |
| Phạm vi | Nghiệp vụ MVP đã đặc tả và các bổ sung Đi làm/Nghỉ, ưu tiên người từng phục vụ, Excel ngày, thủ thuật và mã bệnh |
| Nguồn chuẩn | [MVP Baseline v1.11](mvp-scope-baseline-v1.md), các spec trong mục 11 và [thuật ngữ nghiệp vụ](../../glossary/business.md) |

**17/12/2026 · [Cấu hình và điều phối](configurable-dispatch.md)** trình bày luồng vượt tổng được duyệt, thêm thủ thuật, điều chỉnh giường và nhân viên, ưu tiên lịch sử hoặc cân bằng tải. Các mức 21/7/42, thời lượng và số nguồn lực trong các ví dụ bên dưới là cấu hình khởi tạo.

ClinicFlow quản lý hành trình bệnh nhân đã có mặt tại phòng khám: tiếp nhận, xác định liệu trình, khám và chỉ định khi cần, chờ nguồn lực, điều trị, vệ sinh và ghi nhận kết quả. Dữ liệu thực hiện sau đó cung cấp lịch sử phục vụ, điều kiện cho lần điều trị tiếp theo và báo cáo.

**Bản Windows dùng tại một máy Windows 11 x64.** [Cài đặt, vận hành và sao lưu](../architecture/05-windows-standalone.md) theo Smart Weighbridge. Quầy vẫn làm việc khi mất Internet. Mỗi 00:00 sao lưu tại máy, giữ tối thiểu hai phiên bản thành công và tự chuyển bản mã hóa lên S3. Cảnh báo tại máy, tùy chọn gửi email khi có mạng.

**Đổi người trực**. Khi vào Windows, ClinicFlow mở đến đăng nhập. Mỗi người dùng tài khoản riêng. X lúc đang điều trị thu nhỏ xuống khay, vẫn nhắc việc và giữ phiên còn hạn. Đổi người thì đăng xuất. Mở lại sau 30 phút không hoạt động hoặc 10 giờ từ đăng nhập cần xác thực lại. Thoát hẳn cần xác nhận.

**Ví dụ câu 52**. Người trực bật Auto rồi đăng xuất. Nếu ứng dụng vẫn chạy và có giường phù hợp trong ca đã mở, hệ thống gán cho khách hợp lệ đang chờ và ghi rõ nguồn SYSTEM. Ca điều trị chỉ bắt đầu khi người có quyền xác nhận. Có thể chuyển sang Gợi ý để từng lượt đều chờ duyệt.

**Ví dụ câu 66B và 67A.** Máy mất điện lúc 09:35. Lúc 09:40 mở lại vẫn thấy ca, chế độ Auto và các lượt đã ghi. Khi chưa có xác nhận tiếp tục, hệ thống không tự gán bệnh nhân mới. Owner, Admin hoặc Leader kiểm tra tình hình, xác nhận rồi hệ thống tính lại. Không phải nhập lại dữ liệu. Nếu đã phục hồi từ bản sao, thực hiện đối chiếu phục hồi trước.

**Ví dụ 68A–69A.** Lan được phép thiết lập máy nhưng chưa được duyệt giám sát. Minh có quyền giám sát đến 10:00. Với bước chạy máy 09:50–10:15, cả hai đều không đủ điều kiện giám sát trọn bước nếu Minh chưa có kỳ kế tiếp. Từng phục vụ bệnh nhân không làm thay đổi kết quả.

**Ví dụ 70A–72A.** Trong lúc soạn gói V2, quầy vẫn dùng V1. Nếu ngừng một thủ thuật trong V1, phần liên quan chưa bắt đầu cần được xử lý trước khi làm. Sửa một mục độc lập giữ xác nhận của mục kia. Nếu hai mục đã được duyệt làm đồng thời thì phải kiểm lại cả quyết định phối hợp. Giữ nguyên quá trình đang diễn ra và lịch sử. Đổi tên mã bệnh giữ cùng mã logic khi xét chuỗi 42 lượt.

Đọc mục 1–4 để hiểu toàn bộ hành trình và dữ liệu; mục 5–7 để đối chiếu quy tắc, ngoại lệ và báo cáo; mục 8–10 để xem chức năng cần thiết kế và kết quả chốt nghiệp vụ. Các bảng dưới đây diễn giải nguồn hiện hành; thay đổi nghiệp vụ về sau cần được cập nhật lại baseline/spec tương ứng.

## 1. Ai dùng hệ thống và được làm gì

Một người có thể kiêm nhiều vai trò. Tài khoản đăng nhập, hồ sơ nhân viên, năng lực chuyên môn và trạng thái Đi làm/Nghỉ là các thông tin riêng.

| Vai trò | Công việc chính trong nghiệp vụ | Điều kiện cần giữ khi thiết kế |
| --- | --- | --- |
| Chủ phòng khám — OWNER | Xem vận hành/báo cáo, điều phối, quản lý tài khoản và nguồn lực, tự đặt mật khẩu đầu tiên, giữ riêng mã khôi phục một lần và khóa bản sao | Phê duyệt chuyên môn cần kiêm vai trò MEDICAL_LEAD |
| Quản trị — ADMIN | Quản lý tài khoản, giường/máy/nhân sự; vận hành và xem báo cáo | Không đặt lại mật khẩu Owner. Quyền quản trị không tự tạo quyền khám hay phê duyệt chuyên môn |
| Điều phối — TEAM_LEAD | Đi làm/Nghỉ, gợi ý/tự động gán, tiến độ mọi trạm, vệ sinh, xác nhận tạm vắng/trở lại, rà soát vượt lượt, bàn giao và chuyển giường sau phê duyệt | Điều phối thủ công vẫn phải đáp ứng kỹ năng, lịch trống và tải giám sát |
| Lễ tân — FRONT_DESK | Tìm/tạo bệnh nhân, tiếp nhận, mở/ngưng nhận khách, hủy lượt còn chờ, nhập bù theo quyền, chuẩn bị và xem lỗi Excel lịch sử | Được đọc danh mục đang dùng để tiếp nhận; quyền này không gồm sửa/phê duyệt chuyên môn hoặc xuất Excel có tên |
| Người khám — EXAMINER | Khám ban đầu, xác nhận chỉ định và mã bệnh theo bệnh nhân, xác nhận kết thúc liệu trình | Nhân viên thực hiện phải có năng lực khám, đang đủ điều kiện và trống lịch |
| Phụ trách chuyên môn — MEDICAL_LEAD | Khám, xác nhận chuyên môn và kết thúc liệu trình, duyệt thủ thuật, mã bệnh, kỹ năng và chính sách; duyệt trần giám sát riêng, xác nhận Scenario B và chuyển giường do sự cố | Lưu người xác nhận, thời điểm, lý do/nguồn khi nghiệp vụ yêu cầu |
| Kỹ thuật viên (nhân viên thực hiện) | Làm công việc được phân, thông báo tiến độ để người có quyền xác nhận tại quầy | Không có tài khoản KTV riêng trong bản Windows. Vẫn ghi đúng người thực hiện trong dữ liệu và Excel |
| Người phụ trách kỹ thuật máy tính | Giao bản cập nhật thủ công ngoài giờ, hỗ trợ phục hồi máy khác bằng công cụ riêng | Không phải vai trò điều trị. Owner trực tiếp mở khóa, phòng khám sở hữu và trả phí kho S3 |

**[103A–107A, 108B](../process/records.md#arch-review-q103-q108-20261217).** Owner, Admin hoặc Leader xác nhận từng lượt dự kiến vượt cùng lý do và thay tiêu chí phụ có lưu vết trong ca. Chuyên môn kết thúc đợt sau khi chốt hết việc. Quyền được kiểm theo từng hành động khi một người kiêm nhiều vai trò. Phòng khám cấu hình số GB trống để cảnh báo lưu bản sao, vẫn báo nếu bản kế không đủ chỗ.

Nguồn: SEC-02, EXE-01/05 và [ma trận quyền hiện hành, mục 5](../architecture/03-backend-lld.md#5-ma-tran-quyen-hanh-dong). Liên kết này dùng để đối chiếu quyền nghiệp vụ; phần diễn giải trên giữ nguyên phạm vi của ma trận.

## 2. Luồng bệnh nhân từ tiếp nhận đến báo cáo

```mermaid
flowchart TD
    A["Bệnh nhân đã có mặt"] --> B["Tìm hoặc tạo hồ sơ; xác định liệu trình"]
    B --> C{"Có cần khám đầu?"}
    C -- "Có y lệnh ngoài chưa xác minh" --> X["Chờ chuyên môn xác minh, không giữ tài nguyên"]
    X -- "Đủ căn cứ" --> E
    X -- "Cần khám" --> D
    C -- "Có" --> D["Khám và xác nhận kết thúc, trả bàn và người sau đệm"]
    D -- "Thiếu gói hoặc tổng buổi" --> Y["Chờ bổ sung vào kết quả cũ"]
    Y -- "Đủ thông tin" --> E
    C -- "Không hoặc y lệnh ngoài đã được xác nhận" --> E["Kiểm tra chỉ định, mã bệnh và giới hạn thủ thuật"]
    D -- "Đủ dữ kiện" --> E
    E -- "Thiếu điều kiện" --> F["Hiện lý do; chờ xử lý hoặc rà soát chuyên môn"]
    F --> E
    E -- "Đủ điều kiện" --> G["Hàng đợi giường"]
    G -- "Dự kiến vượt số buổi" --> Q["Cảnh báo, chờ xác nhận riêng và lý do, không giữ tài nguyên"]
    Q -- "Đã xác nhận, kiểm lại mọi điều kiện" --> E
    G -- "Không vượt hoặc đã xác nhận đúng lượt" --> H["Xét người chờ lâu nhất có thể phục vụ, tìm giường, máy và người trống lịch"]
    H -- "Chưa có phương án hợp lệ" --> G
    G -- "Quầy xác minh hoãn khác ca" --> S["Đóng lượt có lý do, không tăng buổi"]
    S -- "Có mặt ở ca khác, kiểm lại giờ nhận" --> A
    H -- "Có phương án hợp lệ" --> I["Gán nguồn lực và gọi khách"]
    I -- "Leader xác nhận vắng trước khi dùng giường" --> R["Nhả giữ chỗ, giữ mốc chờ"]
    R -- "Xác nhận có mặt lại trong ca" --> G
    I -- "Ghi tiếp xúc sớm hoặc cùng lúc bắt đầu" --> T["Đã dùng giường"]
    T -- "Đủ điều kiện bắt đầu" --> J["Thực hiện, giám sát, xác nhận từng công đoạn"]
    T -- "Rời trước thủ thuật, bảo lưu" --> V["Xác nhận người thực sự dọn và vệ sinh"]
    V --> O
    J --> K{"Kết quả điều trị"}
    K -- "Đủ công đoạn bắt buộc" --> L["Kết thúc điều trị bình thường"]
    K -- "Dừng ngang" --> M["Ghi lý do; chọn tính buổi hoặc bảo lưu"]
    L --> N["Nhân viên vừa phục vụ dọn trong đệm cuối, điều phối xác nhận"]
    M --> N
    N --> O["Chốt kết quả, chỉ cộng buổi đủ điều kiện và mở lại giường đã sẵn sàng"]
    J --> P["Lưu người thực hiện, phương pháp và giờ thực tế"]
    P --> Q["Lịch sử phục vụ, bộ đếm và báo cáo"]
```

Mở nhận khách và Đi làm/Nghỉ là hai điều khiển độc lập. Mở thủ công từng ca; ngừng nhận20 phút trước hết ca (11:10 sáng, 16:40 chiều theo lịch hiện tại). PAUSED chặn mới; người đã chờ chỉ xếp kế hoạch kịp cả điều trị/vệ sinh trong ca. Owner/Admin/Leader được gia hạn nhận có lý do/hạn không quá giờ kết thúc ca; công việc đã bắt đầu tiếp tục an toàn, không tự cho nhân viên nghỉ. Xem [giờ nhận và dự báo cuối ca](shift-intake-and-capacity-forecast.md).

Mỗi bệnh nhân chỉ có một liệu trình mở. Ví dụ, nếu đang ở 3/10 buổi thì tiếp tục buổi thứ 4 khi đủ điều kiện. Không tự tạo liệu trình mới hoặc tự đóng liệu trình cũ. Khách buổi đầu có y lệnh ngoài chờ xác minh không chiếm bàn, giường. Nếu chưa đủ căn cứ thì chuyển khám đầu. Khi khám xong còn thiếu gói hoặc tổng số buổi, lưu kết quả, trả bàn và người sau đệm, để người có quyền bổ sung. Chưa đủ điều kiện thì chưa xếp giường. Không bắt khám lại chỉ vì thiếu dữ liệu.

**97A–99A, 103A–104A.** Gói gợi ý số buổi. Chuyên môn chốt tổng riêng và lưu phiên bản. Với 10/10, trước buổi 11 phải báo vượt 1, giữ vị trí chờ và cần Owner/Admin/Leader xác nhận đã thấy có lý do. Sau khi thực hiện đủ điều kiện, ghi 11/10. Buổi 12 cần xác nhận mới. Không tự nâng tổng hay gỡ chặn của từng thủ thuật. Khi đợt đã xong và không còn việc mở, người khám hoặc phụ trách chuyên môn xác nhận kết thúc, kể cả khi chưa đủ tổng.

Thời điểm kết thúc điều trị khác thời điểm xác nhận vệ sinh. Báo cáo lấy mốc thực tế tương ứng của buổi/thủ thuật; cộng buổi liệu trình được chốt đúng một lần khi hoàn tất vệ sinh theo kết quả đã lưu.

Đối chiếu INT-01..16, DSP-02/05/07/13..18, EXE-02..04/07/09..12 và BKPI-01/RPT-02.

## 3. Dữ liệu nghiệp vụ và quan hệ cần hiểu

```mermaid
flowchart LR
    P["Bệnh nhân"] --> C["Các liệu trình"]
    P --> D["Lịch sử mã bệnh đã được xác nhận"]
    C --> V["Các lượt đến"]
    V --> E["Khám ban đầu nếu cần"]
    V --> O["Chỉ định cho lượt đến"]
    V --> S["Buổi điều trị nếu được phục vụ"]
    O --> S
    S --> X["Các lần thực hiện thủ thuật"]
    X --> T["Công đoạn và người thực hiện hoặc giám sát"]
    X --> U["Lịch sử sử dụng thủ thuật"]
    T --> R["Dòng Excel theo lần thực hiện và nhân viên"]
    D --> V
```

Sơ đồ thể hiện quan hệ nghiệp vụ. Một lượt rời hàng đợi có thể chưa phát sinh buổi điều trị; một buổi có thể gồm nhiều thủ thuật; một thủ thuật có nhiều công đoạn và có thể do nhiều người tham gia.

| Dữ liệu | Thông tin cần nắm | Được tạo/cập nhật ở đâu; dùng tiếp vào việc gì |
| --- | --- | --- |
| **Người bệnh tham chiếu** | Mã và tên; thông tin tìm kiếm tối thiểu như năm sinh/giới tính/SĐT nếu có | Tiếp nhận; nối lịch sử qua các liệu trình, tìm người từng phục vụ và kiểm tra giới hạn theo đúng bệnh nhân |
| **Liệu trình điều trị** | Bệnh nhân, tổng số buổi dự kiến, số đã được tính, gói mặc định và trạng thái khám đầu | Mở/chọn khi tiếp nhận; hoàn thiện sau khám; cập nhật tiến độ sau chốt kết quả và vệ sinh |
| **Lượt đến** | Bệnh nhân, liệu trình, giờ đến và mốc chờ gốc, thời gian tạm vắng, số lần và lý do bị vượt, trạng thái, kết quả tính hoặc bảo lưu | Tạo khi tiếp nhận, dùng lại khi quay lại sau tạm vắng, phục vụ hàng đợi, thời gian chờ, rời chờ và truy vết báo cáo |
| **Khám ban đầu** | Người khám, bàn khám, giờ bắt đầu/kết thúc, kết quả xác nhận | Buổi đầu khi cần; làm cơ sở xác nhận gói/số buổi và chỉ định trước khi xếp giường |
| **Y lệnh tham chiếu / chỉ định** | Gói, từng thủ thuật/phiên bản, thứ tự cố định và phạm vi được phép đảo nếu có, cho phép Scenario B khi đã được duyệt | Khám/xác nhận chuyên môn; tạo đầu vào để xếp lịch và thực hiện đúng thủ thuật |
| **Mã bệnh theo bệnh nhân** | Mã đã duyệt, người xác nhận, nguồn/lý do, thời điểm hiệu lực và lịch sử thay đổi | Xác nhận chuyên môn; lượt thực hiện giữ bản sao mã bệnh đã dùng, phục vụ rà soát và Excel |
| **Thủ thuật và gói dịch vụ** | Danh mục, công đoạn, thời lượng, yêu cầu kỹ năng/thiết bị, phiên bản và tình trạng sử dụng | Quản lý danh mục; cấp dữ liệu cho chỉ định, điều phối và nhãn lịch sử |
| **Trạm điều trị** | Giường, máy gắn trạm hoặc lưu động, trạng thái sẵn sàng/đang dùng/vệ sinh và lịch sử đổi máy, chuyển giường, nhân viên dọn, thời gian dọn, người xác nhận | Quản lý nguồn lực và vận hành trạm; xác định có thể phục vụ lượt kế tiếp hay chưa |
| **Nhân viên và trạng thái đi làm** | Năng lực khám/điều trị, kỹ năng theo thủ thuật, trần giám sát cá nhân và người duyệt, Đi làm/Tạm nghỉ/Nghỉ, việc và trách nhiệm giám sát còn mở | Quản lý nhân sự và điều phối; lọc đủ điều kiện nhận việc, bàn giao và tính báo cáo theo lịch sử |
| **Lượt điều trị / buổi điều trị** | Lượt đến, giường, chỉ định, người phụ trách, kế hoạch, thời gian thực tế và kết quả | Chốt gán nguồn lực; theo dõi điều trị, dừng ngang, vệ sinh và số buổi của liệu trình |
| **Lần thực hiện phương pháp** | Một lần của một thủ thuật, gồm các công đoạn và người tham gia; có kết quả hoàn tất/gián đoạn | Ghi trong thực hiện; đếm giới hạn 21 và số lần thủ thuật, dù nhiều người cùng tham gia |
| **Công đoạn và lịch sử thực hiện** | Bước đặt kim/chạy máy/rút kim/thao tác trực tiếp; người làm, người giám sát, người bấm xác nhận và giờ thực tế | Xác nhận tiến độ hoặc bàn giao; dựng dòng Excel, tải nhân viên và lịch sử trách nhiệm |

Ba cách đếm phải tách rõ:

| Cách đếm | Đơn vị | Ví dụ |
| --- | --- | --- |
| Tiến độ liệu trình | Một buổi được tính theo kết quả đã chốt, cộng một lần sau vệ sinh | Bệnh nhân từ 2/10 thành 3/10; bảo lưu giữ 2/10 |
| Giới hạn/số lần thủ thuật | Một lần thực hiện phương pháp đã hoàn tất, không nhân theo công đoạn hoặc nhân viên | Một lần Điện châm có đặt kim/chạy máy/rút kim vẫn là một lần Điện châm |
| Excel thực hiện ngày | Một lần thực hiện phương pháp + một nhân viên thực sự tham gia | A đặt kim/giám sát, B rút kim: hai dòng cùng một lần Điện châm |

Ngưỡng rà soát (khởi tạo 42) dùng số lượt đã hoàn tất liên tiếp cùng mã bệnh chính theo INT-06; không lấy số dòng Excel hoặc số công đoạn để tính. Các chi tiết dữ liệu đang được review theo đặc tả hiện hành, chưa là kết quả chạy phần mềm.

## 4. Mỗi bước nhận gì và tạo ra gì

| Bước | Người thao tác | Đầu vào | Kết quả cần lưu hoặc hiển thị |
| --- | --- | --- | --- |
| Chuẩn bị vận hành | Owner/Admin; người chuyên môn duyệt phần thuộc quyền | Danh mục, giường/máy, nhân sự/kỹ năng, cấu hình đang dùng | Danh sách nguồn lực/danh mục có hiệu lực; trạng thái thực tế và người cập nhật |
| Tiếp nhận | Lễ tân hoặc người có quyền tiếp nhận | Bệnh nhân đã có mặt, hồ sơ tìm được/tạo mới, liệu trình | Lượt đến, giờ đến, tiến độ liệu trình và hàng đợi phù hợp; dữ liệu CSV được xem lỗi/trùng trước khi ghi |
| Khám/xác nhận | Người khám hoặc Medical Lead có năng lực phù hợp | Lượt cần khám hoặc y lệnh ngoài, mã bệnh, gói/thủ thuật | Người/giờ xác nhận, chỉ định hợp lệ, tổng số buổi, lịch sử mã bệnh |
| Kiểm tra điều kiện | Hệ thống; người chuyên môn xử lý phần cần rà soát | Lịch sử phương pháp, mã bệnh và chỉ định hiện tại | Thủ thuật được chọn/tạm khóa, số đã thực hiện, lý do và mốc được quay lại nếu có |
| Đề xuất/gán | Tự động hoặc Owner/Admin/Leader theo chế độ | Hàng đợi, giường/máy sẵn sàng, nhân viên và lịch việc | Phương án hợp lệ, thời gian, phân công công đoạn/giám sát, lý do chọn và nguồn tự động/gợi ý/thủ công |
| Thực hiện | Leader/Admin/Owner xác nhận theo quyền tại quầy | Buổi đã gán, thủ thuật/công đoạn hiện tại | Người thực sự phục vụ, người bấm hộ nếu có, giờ bắt đầu/kết thúc, tiến độ và cảnh báo |
| Xử lý ngoại lệ | Người điều hành; chuyên môn xác nhận phần thuộc quyền | Máy hỏng, người nghỉ, thêm thủ thuật hợp lệ hoặc bệnh nhân dừng | Lý do, lịch sử trước/sau, trách nhiệm người thay, kết quả tính buổi/bảo lưu |
| Vệ sinh/chốt buổi | Nhân viên vừa làm dọn, Owner/Admin/Leader xác nhận | Người dọn, giường, thời điểm, kết quả điều trị và người xác nhận | Xác nhận đủ thời gian, mở lại giường đủ điều kiện, chỉ chốt số buổi ở lần dọn cuối phiên |
| Báo cáo/nhập bù | Theo quyền báo cáo hoặc nhập bù | Lịch sử thực tế, ngày/bộ lọc; chứng từ vận hành khi nhập bù | KPI/Excel có nguồn và nhãn nhập bù; giữ người/lý do nhập, không làm thay đổi nguồn lực đang vận hành |

### Nhập lịch sử khi chuyển sang ClinicFlow

**Không có lịch sử cũ** — Bắt đầu mới ngay. Sau khi đăng nhập và mở ca, tạo hồ sơ và tiếp nhận bình thường. Không cần nộp tệp trắng hoặc xác nhận từng bệnh nhân chưa có lịch sử. Có thể bổ sung sau.

**Có lịch sử cũ** — Dùng [mẫu Excel .xlsx v1](templates/ClinicFlow-History-v1.xlsx) để nhập toàn bộ lịch sử đối chiếu được của tất cả bệnh nhân, kể cả liệu trình đã kết thúc. Có thể chia tệp theo bệnh nhân. Nếu chỉ một số người có lịch sử thì chỉ nạp những người đó. Khi có dữ liệu tại quầy, đối chiếu cả phần đã ghi để tránh trùng.

Nhập trên trang **Lịch sử** từ dòng 7. Trang **Hướng dẫn** có ví dụ bằng mã giả. CSV cơ bản của INT-01, phiếu giấy sau sự cố và báo cáo Excel ngày có mục đích riêng.

| Bước | Người thao tác nhìn thấy gì | Điều kiện chuyển bước |
|---|---|---|
| 1. Tải và điền mẫu | Mã nguồn bệnh nhân, liệu trình, tổng buổi, mã buổi và kết quả, mã lần thực hiện, thủ thuật, nhân viên, giờ thực, mã bệnh và nguồn xác nhận | Giữ mã nguồn ổn định. Hai nhân viên cùng làm dùng chung mã lần thực hiện, mỗi người một dòng. |
| 2. Xem trước | Hồ sơ mới, hồ sơ khớp, dòng trùng, thiếu mã hoặc sai thời gian, danh mục chưa khớp. Hiển thị số dòng và nguyên nhân | Không ghi khi xem trước. Không tự gộp người trùng tên, tạo nhân viên hay suy diễn mã bệnh. |
| 3. Đối chiếu | So số buổi, số lần từng thủ thuật, lần đổi gần nhất, chuỗi mã bệnh và chênh lệch với dữ liệu hiện tại. Buổi nhiều người phải đối chiếu người chính | Lễ tân được chuẩn bị và xem lỗi. Chỉ Owner, Admin hoặc Leader xác nhận ghi nhóm đã khớp. Khác biệt chuyên môn cần người có quyền xác nhận. Giữ riêng nhóm chưa rõ để sửa. |
| 4. Ghi và kiểm lại | Số người đã nhập, bỏ qua do trùng, cần xử lý. Tra lại lịch sử theo nguồn | Ghi trọn từng bệnh nhân, không tạo lịch bận. Người đã biết còn thiếu lịch sử cần đối chiếu trước khi xếp. Nhập lại cùng sự kiện không tăng số lần. |

**Tệp có 100 bệnh nhân**. Nếu 95 người đã khớp và 5 người có lỗi, xác nhận 95 người trước. Lưu danh sách lỗi theo người, dòng, trường và lý do. Sửa và nạp lại 5 người sau. Xem trước, hủy hoặc bỏ qua không tự tạo dấu thiếu lịch sử, không xóa hồ sơ và không khóa cả quầy. Khi đã biết có mâu thuẫn cần đối chiếu, chỉ xử lý người liên quan. Nếu mất dữ liệu đã lưu do sự cố, áp dụng quy trình phục hồi.

**Ví dụ**. P1 có 3/10 buổi. Ở buổi thứ ba, A và B cùng làm một lần Điện châm và đã đối chiếu B phụ trách chính. Sau nhập, lượt tiếp theo là 4/10. Lần Điện châm đó tính một lần cho giới hạn và hai dòng nhân viên khi xuất Excel lịch sử. Nếu đã đủ 21 lần trên các liệu trình, kiểm điều kiện quay lại sau thủ thuật khác và đủ 7 ngày. Đủ 42 buổi liên tiếp cùng mã bệnh thì chuyển rà soát chuyên môn, giữ đúng mã thực tế.

**Đối chiếu ngay khi nhập (82A).** Nếu mã đã ngừng hoặc người xác nhận gốc đã nghỉ, chuyên môn đối chiếu bằng chứng trong luồng nhập. Phân biệt người cũ, người kiểm tra hiện tại và người duyệt ghi. Không kích hoạt lại mã hay tạo tài khoản giả. Nếu chưa khớp hoặc có nhiều liệu trình mở sau ghép thì báo lỗi đúng nhóm, giữ các nhóm khác. Nếu chỉ vượt tổng và có đủ căn cứ thì cảnh báo và ghi số thật. Nếu lịch sử mới thay đổi điều kiện, xét lại phần chưa bắt đầu và báo người phụ trách việc đang làm.

**Buổi nhiều nhân viên (87B).** Một buổi có Lan và Minh thì cần căn cứ cho biết ai phụ trách chính trước khi xác nhận ghi. Đối chiếu ở bước 3, giữ mẫu Excel v1. Không lấy người ở dòng đầu, người bấm hoặc người giám sát làm mặc định. Thiếu căn cứ thì giữ lỗi đúng nhóm, kèm mã buổi. Khi đủ, vẫn giữ cả Lan và Minh trên những lần thực tế đã tham gia. Một nhân viên xuất hiện nhiều dòng vẫn là một người.

## 5. Các quy tắc cần kiểm tra kỹ

### 5.1. Danh mục và nguồn lực

Số giường, bàn khám, máy và nhân viên thay đổi được. Khởi tạo 9 giường điều trị và 1 bàn khám riêng; 3 thủ thuật/7 gói cơ bản là dữ liệu ban đầu, danh mục có thể mở rộng. Máy có loại gắn trạm và lưu động; cùng thời điểm không gắn một máy cho hai giường.

Thủ thuật, gói và mã bệnh có bước soạn nháp, phê duyệt và ngừng dùng theo quyền. Bản đã dùng phải truy vết được; đổi thời lượng/tên hoặc ngừng dùng không ghi lại lịch sử cũ và không xóa số lần bệnh nhân đã thực hiện. Giường đang phục vụ khi yêu cầu ngừng dùng chuyển sang trạng thái chờ ngừng, tiếp tục việc hiện có và ngăn nhận mới.

Nguồn: CAT-01..05/07, DSP-01, DEC-PRODUCT-022..024.

### 5.2. Thời lượng, đệm và giám sát

| Thành phần | Mặc định hiện hành | Điều cần thấy trong thiết kế nghiệp vụ |
| --- | --- | --- |
| Khám ban đầu | 5 phút, bàn khám riêng | Người khám kiêm điều trị có chung lịch công việc, không làm hai thao tác trực tiếp cùng lúc |
| Điện châm | Đặt kim 5 phút → máy chạy 20 phút → tắt máy/rút kim 2 phút | Tách người làm trực tiếp và người chịu trách nhiệm giám sát; rút kim là công việc bắt buộc |
| Cứu / Xoa bóp | Cứu 15 phút; Xoa bóp 20 phút | Thời lượng theo phiên bản danh mục áp dụng cho buổi |
| Giữa hai thủ thuật tuần tự | 1 phút | Giữ giường và nhân viên vừa làm để dọn |
| Chuyển việc trực tiếp | 1 phút | Phần trùng giờ dọn chỉ tính một lần |
| Vệ sinh giữa hai bệnh nhân | Mẫu 2 phút kể từ khi bắt đầu dọn và xác nhận đã xong | Giữ giường và người thực sự dọn, mặc định người vừa phục vụ. Cuối buổi không cộng thêm 1 phút chuyển thủ thuật |
| Chuyển máy lưu động sang giường khác | 1 phút | Giữ đồng thời máy và người thực sự chuyển. Không xếp người đang dọn để chuyển. Không tự tính là người phục vụ |
| Giám sát máy | Phụ trách chuyên môn duyệt riêng từng người | Chưa duyệt hoặc đã đủ tải thì không giao giám sát mới. Khi giảm trần, giữ việc thực tế và báo nếu vượt |

Các thời lượng trên là cấu hình ban đầu có phiên bản. Điện châm rồi Cứu liên tục từ 08:00 cần 27 + 1 + 15 + 2 = **45 phút**. Người vừa làm dọn trong khoảng đệm. Nếu đến 08:47 mới dọn xong và xác nhận thì chưa thể nhận người tiếp theo lúc 08:45.

Giữ **FIXED** theo thứ tự chỉ định. Chỉ dùng **FLEXIBLE** nếu y lệnh cho phép rõ ràng trong phạm vi gói và chính sách. Scenario A tuần tự là mặc định. Cho đảo thứ tự không cho phép làm đồng thời. Scenario B cho làm Cứu trong pha máy Điện châm cần Medical Lead duyệt cả chính sách và ca. Khi chưa có cách bố trí đệm được duyệt cho trường hợp chồng pha, chỉ xét lịch tuần tự.

Đối chiếu DEC-PRODUCT-043/044/048/049, CAT-03..05 và DSP-03/04/09.

### 5.3. Đi làm, nghỉ và bàn giao

Đi làm (ON_DUTY) mới được xét nhận mới, đồng thời hồ sơ nhân viên phải còn hiệu lực, đủ kỹ năng và trống lịch. Tạm nghỉ (ON_BREAK), Nghỉ (OFF_DUTY) hoặc đang yêu cầu nghỉ đều không nhận việc mới.

Nếu còn thao tác/giám sát, yêu cầu nghỉ hiện “Đang bàn giao”: chặn việc mới ngay nhưng giữ trách nhiệm hiện có. Chỉ xác nhận nghỉ sau khi hoàn tất hoặc bàn giao đủ việc cho người đang đủ điều kiện. Không có người thay hợp lệ thì hiển thị lý do để Leader xử lý. Đăng nhập/đăng xuất, sang ngày hay qua giờ ca không tự đổi trạng thái đi làm.

Nguồn: CAT-03/06, DSP-08/09, EXE-04.

### 5.4. Thứ tự phục vụ người đang chờ giường

1. Xét người đang có mặt theo mốc vào hàng chờ giường sau khi đủ điều kiện. Ai chờ lâu nhất và có thể phục vụ thì xếp trước. Không bỏ gói dài để xếp được nhiều gói ngắn.
2. Nếu người trước chưa thể phục vụ, chẳng hạn thiếu máy, có thể xếp người sau và lưu nguyên nhân. Ngoại lệ khác cần Leader xác nhận có lý do. Người bị vượt giữ mốc chờ. Khi có thể phục vụ song song thì không tính vượt.
3. Mặc định nhắc Leader khi **bị vượt 2 lượt hoặc chờ 30 phút**, tùy điều kiện nào đến trước. Xem lý do của từng lượt và đánh giá lại. Không ép gán hoặc tự đổi y lệnh.
4. Nếu gọi khách tạm vắng, Leader xác minh chưa dùng giường rồi trả giữ chỗ. Tạm ẩn khỏi nhóm có thể xếp. Khi trở lại trong cùng ca, dùng cùng lượt, cùng giờ vào hàng và số lượt bị vượt, xét lại mà không thu hồi giường đã giao.
5. Nếu không kịp ca, quầy xác minh rồi đóng lượt với lý do hoãn. Khách sáng trở lại buổi chiều phải có mặt và ca mới còn nhận. Tạo lượt mới liên kết lượt cũ, tính lại giờ chờ và số lần bị vượt từ đầu. Không tự xếp người còn tên trên danh sách buổi sáng.
6. Ghi giờ nằm khi khách lên giường sớm hoặc cùng lúc bắt đầu nếu trùng giờ. Chưa biết đã dùng hay chưa thì phải xác minh. Đã nằm rồi rời trước khi thực hiện vẫn phải dọn, không cộng buổi.

### 5.5. Trống lịch trước, ưu tiên người từng phục vụ sau

Thứ tự xét:

1. Lọc nhân viên đang có hiệu lực, Đi làm, không chờ nghỉ và đủ kỹ năng.
2. Kiểm tra trống lịch cho từng phần việc nhận, cả đặt kim/rút kim, khoảng đệm và sức chứa giám sát.
3. Xét các giường cùng lúc và giữ mốc bắt đầu sớm nhất của người chờ trước. So số người phục vụ kịp rồi thời gian chờ. Theo chế độ mặc định, trong các lịch tương đương, ưu tiên người đã thực tế phục vụ ở lần hoàn tất, kể cả khác liệu trình.
4. Sau đó ưu tiên người phụ trách chính của buổi hoàn tất gần nhất, giữ cùng người trong buổi nếu hợp lệ, rồi xét tải và quy tắc phân định ổn định. Khi chọn cân bằng tải, so số phút bận sau phân công trước nhóm lịch sử. Chỉ thay vị trí hai tiêu chí này.

Ví dụ: A từng phục vụ nhưng bận đến 09:20, B đủ kỹ năng và rảnh từ 09:00 → xét B ngay. Theo mặc định, nếu A và B cùng rảnh, đủ điều kiện và các lịch tương đương, A có ưu tiên theo lịch sử. Nếu primary gần nhất bận nhưng người phục vụ ở buổi trước xa hơn đang rảnh, người đó vẫn có ưu tiên trước người chưa từng phục vụ.

**Hai giường lúc 11:13 (83A).** Hai khách có mặt từ trước 11:10 và cần hai loại công việc khác nhau, giả sử mỗi lượt gồm dọn mất 17 phút. P1 đến trước có thể chọn Lan hoặc Minh, Lan từng phục vụ P1. P2 chỉ có thể chọn Lan. Ghép Minh với P1 và Lan với P2 để cả hai bắt đầu ngay, không tính vượt. Chỉ một khách P1 thì ưu tiên Lan nếu các điều kiện khác tương đương.

**Nghỉ đột xuất (84A).** Nếu Lan nghỉ sau khi Auto gán mà khách chưa dùng giường và đã xác minh điều đó, Auto có thể thay Minh nếu đủ điều kiện, giữ khách, giường, chỉ định và giờ. Báo người trực và lưu lý do. Đã nằm, chưa rõ, đổi chế độ, không đủ người hoặc cần dời giờ thì chuyển điều phối xử lý. Không tự thay người cho việc đang chạy.

**Chọn chờ (85A).** Chỉ Leader ghi lý do và giờ xét lại còn trong ca. Chờ từ 08:00, hẹn xét lại 08:35 thì hệ thống vẫn nhắc lúc 08:30, hoặc sớm hơn nếu đã bị vượt hai lượt. Tới 08:35 xét lại theo chế độ hiện hành. Không giữ giường, máy hay người. Muốn cho người sau vượt vẫn phải áp dụng DSP-13.

**Hết thời gian tìm lịch (88A+B).** Nếu có lịch đã kiểm xong, đủ bằng chứng về thứ tự, Auto kiểm lại trước khi gán, Gợi ý chờ người duyệt. Nếu chưa kiểm đủ, báo cần xét lại. Không dùng hết thời gian làm lý do vượt hoặc báo tối ưu.

Nguồn: DEC-PRODUCT-037, DSP-04/05/10, SIM-05.

### 5.6. Giới hạn thủ thuật 21 lần và quay lại sau 7 ngày

Theo 101A, dùng L lần và D ngày từ bản đã duyệt. Ví dụ sau dùng giá trị khởi tạo 21 lần và 7 ngày. Đếm từng thủ thuật theo đúng bệnh nhân qua các liệu trình. Lần hoàn tất thứ 21 được tính; lần tiếp theo của cùng thủ thuật bị chặn. Để quay lại, bệnh nhân phải hoàn tất một thủ thuật khác sau lần thứ 21, rồi đủ ít nhất 7 × 24 giờ kể từ lần hoàn tất thay thế đầu tiên đó. Lần quay lại hợp lệ bắt đầu bộ đếm mới, giữ nguyên lịch sử.

Ví dụ minh họa theo FIX-METHOD-01: Điện châm lần thứ 21 kết thúc 01/12/2026 09:00; Xoa bóp kết thúc cùng ngày 10:00. Điện châm được quay lại từ 08/12/2026 10:00 theo giờ Việt Nam; 09:59:59 vẫn bị chặn. Chỉ chờ 7 ngày khi chưa thực hiện thủ thuật khác, đổi chỉ định chưa làm, đổi người/phiên bản/tên hoặc mở liệu trình mới đều chưa đáp ứng điều kiện.

Mỗi thủ thuật cần hiển thị: số lần đã hoàn tất/giới hạn đang áp dụng, được chọn hay tạm khóa, lý do, thủ thuật thay thế đã hoàn tất và mốc đủ điều kiện quay lại. Một thủ thuật bị gián đoạn chưa hoàn tất không tăng bộ đếm; thủ thuật đã hoàn tất vẫn được tính dù buổi có lựa chọn bảo lưu.

Nguồn: DEC-PRODUCT-040, INT-05, DSP-02, EXE-04 và [verification mục 4](verification-contracts.md#4-giới-hạn-sử-dụng-thủ-thuật-và-clinical-diagnosis).

**Kiểm cả chỉ định (80A).** Đã hoàn tất 20 lần E, chỉ định có thêm hai lần E độc lập thì báo vượt 21 ngay khi duyệt. Yêu cầu sửa trước khi xếp. Không tự cắt một mục. Nhiều công đoạn và nhiều nhân viên cùng một lần E vẫn chỉ là một lần.

### 5.7. Mã bệnh và mốc rà soát 42 lượt

Danh mục mã bệnh được người có quyền chuyên môn duyệt trước khi dùng. Hồ sơ bệnh nhân giữ lịch sử mã bệnh, nguồn/lý do, người xác nhận và thời điểm hiệu lực; lượt đã thực hiện giữ bản sao mã bệnh đã dùng.

Khi đạt ngưỡng cấu hình (mặc định 42) tính theo lượt hoàn tất liên tiếp cùng mã bệnh chính, mỗi lượt tiếp theo khi chuỗi vẫn đủ ngưỡng đều phải rà soát riêng. Xác nhận ở lượt 43 không áp dụng cho lượt 44. Người có thẩm quyền xác nhận tình trạng thật và quyết định chăm sóc; nếu vẫn cùng chẩn đoán thì lưu quyết định/lý do/nguồn tương ứng. Hệ thống không tự đảo mã hoặc buộc ghi mã sai thực tế. Ngưỡng 21/7/42 là yêu cầu dự án, chưa được xác minh thành quy định chi trả bảo hiểm.

Nguồn: DEC-PRODUCT-039, CAT-07, INT-06 và verification mục 4.

### 5.8. Giờ nhận và khả năng nhận thêm cuối ca

Đồng hồ ngừng nhận theo ca đã mở, không tự mở ca sau. Quầy thấy hạn mặc định/hạn gia hạn, người duyệt và thời gian còn lại; mở lại OPEN không bỏ qua cutoff. Bệnh nhân đến trước hạn vẫn cần phương án đủ điều trị, rút kim, đệm và vệ sinh trước hết ca. Người chưa kịp được điều phối xác minh và đóng lượt chờ có lý do để hẹn lại, không tự cộng buổi.

Dashboard tách **đang chờ / có phương án kịp ca / chưa có phương án kịp / nhận mới thêm**, kèm nhóm thiếu dữ liệu khi có. Điều phối chọn gói/cơ cấu gói và tỷ lệ cần khám ban đầu; kết quả ghi giả định và thời điểm tính. Ví dụ10:30 còn một giường và một người đủ điều kiện, chỉ làm Cứu15 phút + vệ sinh2 phút tới11:30: phục vụ được3 lượt; có1 người đã chờ thì nhận thêm2 theo profile này. Dự báo0 trước cutoff chỉ cảnh báo, không tự ngừng nhận. Dự báo không tạo giữ chỗ hay thay chỉ định thật.

**Dự báo thiếu một phần dữ liệu (89A).** 10 người chờ, 3 chưa đủ chỉ định, trong 7 người còn lại có 6 kịp ca và 1 chưa xếp được. Nếu ước tính nhận thêm 2 người theo gói đã chọn, nêu rõ “Ước tính nhận thêm 2 trên phần đã rõ, chưa tính 3 khách”. Không đánh đồng 3 người chưa rõ với người không kịp. Tổng chờ vẫn là 10.

Nguồn: DEC-PRODUCT-041/042; CAT-08, INT-07/08, DSP-11/12 và [SHIFT-CAPACITY-001](shift-intake-and-capacity-forecast.md).

## 6. Trạng thái và ngoại lệ trong vận hành

### 6.1. Các trạng thái phải phân biệt trên giao diện

| Đối tượng | Diễn tiến hoặc phân biệt chính | Tác động |
| --- | --- | --- |
| Phòng khám | Mở nhận khách / Ngưng nhận mới | Ngưng nhận mới vẫn phục vụ những lượt đang có |
| Nhân viên | Đi làm / Tạm nghỉ / Nghỉ; yêu cầu nghỉ là trạng thái chờ bàn giao | Trạng thái đi làm độc lập lịch bận; Đi làm không mặc nhiên là đang rảnh |
| Liệu trình | Chờ khám đầu → đang thực hiện → hoàn tất; hủy theo nghiệp vụ | Chưa khám có thể chưa biết tổng số buổi; liệu trình có hiệu lực phải có số buổi hợp lệ, cho phép vượt sau xác nhận và không tự đóng khi chạm tổng |
| Lượt đến | Chờ xác minh hoặc khám nếu cần → bổ sung nếu thiếu → chờ giường → đã gán → đang điều trị → hoàn tất/gián đoạn; tạm vắng rồi trở lại khác với rời chờ | Giữ các mốc giờ và lý do; khách rời chờ không bị tính một buổi |
| Giường | Sẵn sàng → đã gán → đang điều trị → đang vệ sinh → sẵn sàng | Ngừng dùng/bảo trì/chờ ngừng là nhãn quản lý riêng, không giả thành sẵn sàng |
| Buổi điều trị | Đã gán → đang làm → chờ vệ sinh → kết thúc theo kết quả | Kết quả bình thường, gián đoạn tính buổi hoặc gián đoạn bảo lưu phải giữ xuyên vệ sinh |
| Công đoạn/thủ thuật | Dự kiến → đang làm → đã hoàn tất hoặc gián đoạn/bỏ qua theo trạng thái hợp lệ | Đồng hồ hết giờ chỉ cảnh báo; bỏ qua/gián đoạn không giả thành hoàn tất thủ thuật |

Màn hình trung tâm có ba nhóm giường Đang điều trị (gồm đã gán), Sẵn sàng và Đang vệ sinh; hiển thị nhãn riêng cho các giường không nhận mới.

### 6.2. Các ngoại lệ đã có đặc tả

| Tình huống | Cách xử lý và dữ liệu phải giữ | Nguồn |
| --- | --- | --- |
| Khách rời khi còn chờ | Ghi trạng thái/lý do và thời điểm; không tăng số buổi | INT-02-S1, BKPI-09 |
| Tạm vắng sau khi gọi | Trước tiếp xúc có thể nhả giữ chỗ và giữ mốc chờ. Đã dùng giường thì phải vệ sinh kể cả chưa bấm bắt đầu | INT-09 |
| Máy hỏng giữa buổi | Đổi máy phù hợp nếu còn nguồn lực; giữ lịch sử máy cũ/mới và thời điểm đổi | CAT-02, EXE-04-S1 |
| Thiếu máy thay, giường hỏng hoặc mất giám sát | Báo ngay Leader và phụ trách chuyên môn, ghi nhận tình trạng thực. Chuyển vì sự cố cần xác nhận chuyên môn, nguồn lực hợp lệ và bàn giao. Giữ lịch sử, dọn giường cũ, không tính thêm buổi | EXE-07 |
| Nhân viên xin nghỉ có bàn giao | Chặn nhận mới, tìm người đủ kỹ năng/rảnh/còn tải giám sát, giữ trách nhiệm cho tới bàn giao hợp lệ | CAT-06, EXE-04-S2 |
| Người đặt kim bận lúc rút kim | Chọn người đủ kỹ năng đang rảnh cho công đoạn rút kim và đủ đệm | DSP-04-S1 |
| Quá giờ chạy máy chưa xác nhận rút kim | Cảnh báo quá hạn, tiếp tục coi giường/máy đang bận; điều chỉnh phần việc chưa bắt đầu phía sau | DSP-07, EXE-02 |
| Thêm thủ thuật trong buổi | Chỉ định/thẩm quyền và điều kiện thủ thuật vẫn phải hợp lệ; giữ lịch sử thay đổi | EXE-04-S3 |
| Dừng ngang, chọn bảo lưu | Lưu lý do/kết quả, hủy kế hoạch chưa làm, vệ sinh rồi trả giường; số buổi không tăng | EXE-03-S2, EXE-04-S4 |
| Dừng ngang, chọn tính buổi | Giữ nhãn gián đoạn; sau vệ sinh tăng đúng một buổi, không thành hoàn tất bình thường trong KPI | EXE-03-S3, BKPI-01 |
| Hai người cùng bấm xác nhận | Một thay đổi trạng thái có hiệu lực; tải lại kết quả hiện hành, không tạo thêm buổi/lần thực hiện | DSP-06, EXE-02-S2, INT-02-S2 |
| Mất kết nối hoặc trạng thái đã thay đổi | Hiển thị dữ liệu cần cập nhật; lấy lại trạng thái hiện hành trước thao tác phụ thuộc nguồn lực | EXE-06 |
| Nhập bù từ giấy sau sự cố | Có quyền, nguồn/lý do và nhãn nhập bù; giữ giờ thực tế lịch sử, không chiếm giường hoặc đổi duty hiện tại | OPS-01 |

## 7. Báo cáo và Excel lấy dữ liệu thế nào

**Danh sách liệu trình vượt tổng.** Tìm theo bệnh nhân, liệu trình hoặc tình trạng. Chỉ đợt thực tế đã tính vượt mới xuất hiện. Ví dụ một người có đợt đã đóng 11/10 và đợt đang mở 8/8 thì thấy một dòng, vượt 1. Khi đợt mới thành 9/8 thì thấy hai dòng. Giữ nguyên 11 chỉ số và các cột Excel ngày.

**Đính chính sau xuất.** Sửa người trong cùng ngày thì nhắc một lần cho ngày đó. Đổi giờ kết thúc từ 23:58 sang 00:02 hôm sau thì nhắc cả hai ngày. Lưu đủ dữ liệu mới nhất của từng ngày mới gỡ nhắc tương ứng. Ngày không còn lượt vẫn xuất tiêu đề và thông tin tệp. Người sửa và người xuất có thể khác nhau.

### 7.1. Excel thực hiện trong ngày

Một dòng = **một lần thực hiện phương pháp + một nhân viên thực sự tham gia**. Cùng người qua nhiều công đoạn của cùng một lần thực hiện thì gộp dòng; nhiều người tham gia thì tách dòng. Người bấm hộ được ghi riêng, không tự trở thành người thực hiện. Dọn giường hoặc chuyển trạm không tự phát sinh dòng mới.

Ví dụ minh họa XLSX-D01:

| Bệnh nhân | Thủ thuật | Lần thực hiện | Nhân viên thực sự phục vụ | Vai trò |
| --- | --- | --- | --- | --- |
| P1 | Điện châm | X1 | A | Đặt kim và giám sát |
| P1 | Điện châm | X1 | B | Rút kim |
| P1 | Xoa bóp | X2 | A | Thao tác trực tiếp |

Kết quả là 3 dòng Excel, 2 lần thực hiện thủ thuật hoàn tất; bộ đếm của Điện châm tăng 1, của Xoa bóp tăng 1. Leader L bấm xác nhận hộ không tạo dòng người phục vụ L. Đây là dữ liệu minh họa, chưa có workbook thực tế từ ứng dụng.

Nhóm cột cần review:

| Nhóm | Nội dung |
| --- | --- |
| Ngày và người | Ngày báo cáo, mã/tên bệnh nhân, mã/tên nhân viên |
| Chuyên môn | Mã/tên thủ thuật, mã/tên bệnh đã dùng ở lần thực hiện |
| Thời gian thực tế | Bắt đầu/kết thúc, vai trò tham gia, tổng phút làm trực tiếp |
| Đối chiếu | Mã buổi/lần thực hiện, trạng thái và nhãn nhập bù |
| Thông tin file | Ngày/bộ lọc, múi giờ, thời điểm xuất và tổng dòng ở sheet Metadata |

Ngày xuất dựa trên thời điểm thủ thuật kết thúc theo giờ Việt Nam; thủ thuật gián đoạn có giờ kết thúc được xuất đúng nhãn, không tăng số lần hoàn tất. Đang làm chưa có giờ kết thúc hiển thị riêng ở preview. Nếu một người tham gia các khoảng không liền nhau, giờ đầu/cuối là khoảng bao; tổng phút trực tiếp thể hiện riêng.

Mã/tên thủ thuật và mã bệnh giữ bản sao lúc thực hiện; nhãn tên bệnh nhân/nhân viên lấy ở thời điểm chụp dữ liệu xuất, vẫn giữ mã định danh để đối chiếu. File rỗng vẫn có tiêu đề; vượt giới hạn cấu hình (khởi tạo 50.000 dòng) phải báo và cho thu hẹp bộ lọc. Quyền xuất ngày có tên tách khỏi đọc báo cáo tổng hợp; dữ liệu xuất không gồm SĐT, năm sinh hoặc ghi chú bệnh án.

**90A–96A.** Nhập muộn tách giờ thực và giờ ghi. Tách thời gian ngừng máy, chỉ tiếp tục sau xác nhận chuyên môn. Bàn giao trong bước ghi cả hai người và cùng mã lần. Chờ dọn chưa tính là đang dọn. Leader giao người thay khi có ngoại lệ. Owner/Admin/Leader đính chính giờ hoặc người sau chốt có bằng chứng và lý do. Xuất lại theo bản hiệu lực, giữ vết bản gốc. Nhắc đã quá hạn theo nhóm đến khi đã thấy hoặc đã xử lý, mặc định mỗi hai phút.

Nguồn: RPT-02 và [verification mục 3](verification-contracts.md#3-excel-thực-hiện-hằng-ngày), nơi quy định đầy đủ tên cột và ví dụ.

### 7.2. Mười một KPI

| ID | Người vận hành cần xem | Dữ liệu cần giữ để giải thích kết quả |
| --- | --- | --- |
| BKPI-01 | Số buổi hoàn tất thực tế, tách gián đoạn và nhập bù | Kết quả buổi, đủ công đoạn và giờ kết thúc điều trị |
| BKPI-02 | Cận trên công suất theo giường | Thời gian giường khả dụng, cơ cấu gói và định mức; đây là ước tính có giả định |
| BKPI-03 | Cận trên công suất theo nhân viên | Lịch Đi làm/kỹ năng, nhu cầu thao tác và phần thời gian khám |
| BKPI-04 | Mức sử dụng giường | Khoảng điều trị thực tế so với giường khả dụng; tách vệ sinh |
| BKPI-05 | Mức sử dụng nhân viên trực tiếp | Các khoảng làm trực tiếp/khám, trạng thái đi làm và kỹ năng theo lịch sử; tách giám sát |
| BKPI-06 | Thời gian chờ giường trung bình | Giờ vào hàng đợi và bắt đầu điều trị; báo riêng người còn chờ |
| BKPI-07 | Phút giường trống và phút vệ sinh | Lịch sử trạng thái giường và xác nhận vệ sinh |
| BKPI-08 | Buổi trễ và yêu cầu xung đột | Kế hoạch, giờ thực tế, ngưỡng trễ và các yêu cầu bị từ chối; hai số riêng |
| BKPI-09 | Khách rời hàng đợi | Trạng thái/lý do/thời điểm rời chờ, tách trước/sau khám |
| BKPI-10 | Số buổi theo gói và số lần theo thủ thuật | Gói/thủ thuật đã dùng, kết quả và định danh lần thực hiện; không đếm dòng nhân viên |
| BKPI-11 | Thêm một giường/máy/người có thể cải thiện bao nhiêu trong mô phỏng | Hai lần mô phỏng cùng đầu vào, chỉ đổi một nguồn lực; giữ giả định và trạng thái lịch có hợp lệ hay không |

Công thức đầy đủ ở [verification mục 2](verification-contracts.md#2-bkpi-0111). Báo cáo giữ lịch sử Đi làm/Nghỉ, không dùng công tắc hiện tại để đo công suất của ngày trước. Thiếu dữ liệu/mẫu số bằng 0 thì hiển thị N/A. Dữ liệu thực tế, nhập bù và mô phỏng được phân biệt rõ; công suất mô phỏng/ước tính không là cam kết số bệnh nhân phục vụ được.

## 8. Các màn hình và chức năng cần thiết kế

Bảng này gom chức năng đã có trong phạm vi MVP để review. Một nhóm có thể nằm trên trang riêng hoặc panel trong workspace trung tâm; cách bố trí được chốt trong lượt thiết kế giao diện.

| Nhóm chức năng | Nội dung cần thấy/nhập/thao tác | Nguồn nghiệp vụ |
| --- | --- | --- |
| Hồ sơ và lịch sử bệnh nhân | Tìm/tạo/cập nhật thông tin tối thiểu; liệu trình, lượt đến, lịch sử phục vụ, phương pháp và mã bệnh | INT-01/03/05/06 |
| Tiếp nhận và hai hàng đợi | Mở thủ công ca, cutoff/gia hạn theo quyền, check-in, tạm vắng và trở lại, chờ khám/chờ giường, xử lý không kịp ca, CSV preview | INT-01..04/07/08/09/12 |
| Khám và xác nhận chỉ định | Người/bàn khám, gói/tổng buổi, dự kiến vượt và lý do xác nhận, danh sách thủ thuật, mã bệnh, nguồn y lệnh kết quả rà soát và kết thúc đợt theo quyền | INT-03/05/06/14/15/16, DSP-02/03 |
| Nguồn lực và Đi làm/Nghỉ | Giường/bàn khám, máy gắn trạm/lưu động, nhân viên/kỹ năng/trần riêng, công tắc và việc cần bàn giao | CAT-01..03/06 |
| Danh mục chuyên môn | CRUD thủ thuật/gói/mã bệnh, phiên bản, nháp/duyệt/ngừng dùng, số buổi gợi ý, định mức và chính sách theo quyền | CAT-04/05/07/09 |
| Dashboard điều phối | Ba nhóm giường, hàng chờ, lượt vượt, cảnh báo, tạm vắng, mốc xét lại, ưu tiên người cũ hoặc cân bằng tải, thay người trước tiếp xúc, kết quả Auto/Gợi ý khi hết thời gian, giờ nhận và dự báo kèm giả định cùng số chưa xét | DSP-01..18, EXE-01 |
| Chi tiết trạm và ngoại lệ | Tiến độ/giờ thực tế, người thực hiện/giám sát, cảnh báo rút kim, sự cố, chuyển giường, đổi máy, người chuyển máy, bàn giao, thêm thủ thuật, dừng ngang và vệ sinh | DSP-04, EXE-02..04/07/09..12 |
| Xác nhận thay tại quầy | Tách người trực tiếp phục vụ, người giám sát và tài khoản ghi nhận. Không có màn hình cá nhân | EXE-05 |
| Báo cáo và Excel ngày | 11 KPI, ngày/bộ lọc, preview từng lần thực hiện/người, xuất Excel, danh sách liệu trình đã vượt, ngày cần xuất lại, lý do lỗi/rỗng/vượt giới hạn | SEC-07, RPT-01..04, verification mục 2–3 |
| So sánh công suất mô phỏng | Nguồn lực/cơ cấu gói/khung phân tích và giả định; so trước/sau khi thêm nguồn lực, tách dữ liệu thực | SIM-01..05, BKPI-11 |
| Nhập bù và in vận hành | Dữ liệu thực từ giấy, thời điểm/lý do/người nhập, nhãn nhập bù và mẫu in vận hành dự phòng | OPS-01 |
| Nhập lịch sử Excel tùy chọn | Bỏ qua để dùng mới hoặc tải mẫu, xem lỗi từng dòng, đối chiếu người chính theo buổi, so số buổi và lần thực hiện, xác nhận theo người, xem kết quả nhập lại | INT-10/13, OPS-01 |
| Tài khoản, quyền và lịch sử thao tác | Đăng nhập, cấp hoặc thu hồi quyền, chuyển người vận hành và xem lịch sử theo quyền | SEC-01..07, EXE-05/08 |
| Tình trạng sao lưu | Dung lượng trống trên ổ đích, ngưỡng GB đã thiết lập, cảnh báo thiếu chỗ và tình trạng gửi S3 | OPS-04/09/10 |

Mọi chức năng ở màn hình trung tâm theo quyền. Khi đổi người vận hành phải đăng nhập đúng tài khoản. Không dùng chung danh tính để xác nhận nghiệp vụ chuyên môn.

## 9. Sáu tình huống dùng để tự kiểm tra toàn bộ luồng

| Tình huống minh họa | Kết quả mong đợi theo đặc tả | Nơi đối chiếu |
| --- | --- | --- |
| P1 tới lần đầu, chưa biết gói/số buổi | Có hồ sơ/lượt đến, liệu trình chờ khám chưa điền tổng giả; khám/xác nhận xong và đủ điều kiện mới vào hàng đợi giường | INT-03-S1..S3 |
| P1 đang 2/10, người cũ A bận, B rảnh/đủ kỹ năng | Đề xuất B; sau hoàn tất và vệ sinh, liệu trình thành 3/10 đúng một lần | DSP-10-S1, INT-02-S2 |
| Điện châm X1 do A đặt kim/giám sát, B rút kim; Xoa bóp X2 do A | Lưu đúng người và công đoạn; Excel có 3 dòng, số lần thủ thuật là 2, không lấy Leader bấm hộ làm người phục vụ | RPT-02-S1, XLSX-D01 |
| P1 đạt Điện châm 21 lần, sau đó hoàn tất Xoa bóp lúc 10:00 ngày 01/12/2026 | Điện châm bị khóa đến 10:00 ngày 08/12/2026; trước mốc còn lý do chặn, đúng mốc được quay lại với bộ đếm mới | INT-05-S1..S4, FIX-METHOD-01 |
| A đang giám sát xin nghỉ; người thay đã đầy tải | A chưa được xác nhận nghỉ, không nhận mới; giữ trách nhiệm cũ và nêu lý do bàn giao chưa hợp lệ | CAT-06-S3/S4, EXE-04-S2 |
| P1 đang buổi 3/10 dừng ngang và chọn bảo lưu | Lưu gián đoạn/lý do, giường cần vệ sinh, số buổi vẫn 2/10 sau vệ sinh; thủ thuật đã thực sự hoàn tất vẫn có lịch sử riêng | EXE-03-S2, EXE-04-S4, INT-05 |

Các tình huống này là ví dụ đọc/review tài liệu, chưa là kết quả kiểm thử ứng dụng.

## 10. Kết quả review nghiệp vụ

Chủ dự án xác nhận “oke chốt như vậy nhé” cho bản BUSINESS-REVIEW-001 v1.0 vừa được trình bày. BIZ-REV-01..13 được ghi nhận **Đã chốt theo đặc tả** ngày 02/12/2026; nguồn quyết định và định danh bản xem xét ở [BUSINESS-CONFIRM-20261202](../process/records.md#business-confirm-20261202). Khi có thay đổi về sau, ghi mã dòng, tình huống thực tế và kết quả mong muốn để cập nhật nguồn tương ứng.

| Mã góp ý | Nội dung đã chốt | Trạng thái |
| --- | --- | --- |
| BIZ-REV-01 | Phân biệt đúng bệnh nhân / liệu trình / lượt đến / buổi / lần thực hiện thủ thuật | Đã chốt theo đặc tả |
| BIZ-REV-02 | Vai trò, quyền kiêm nhiệm và các việc phải có người chuyên môn xác nhận | Đã chốt theo đặc tả |
| BIZ-REV-03 | Danh mục động, nháp/duyệt/ngừng dùng và bảo toàn lịch sử | Đã chốt theo đặc tả |
| BIZ-REV-04 | Tiếp nhận khách mới/tái khám, khám đầu, gói/số buổi, OPEN/PAUSED | Đã chốt theo đặc tả |
| BIZ-REV-05 | Đi làm/Tạm nghỉ/Nghỉ và trách nhiệm trong lúc chờ bàn giao | Đã chốt theo đặc tả |
| BIZ-REV-06 | Lọc kỹ năng/lịch trống/tải giám sát trước ưu tiên người từng phục vụ | Đã chốt theo đặc tả |
| BIZ-REV-07 | FIXED/FLEXIBLE, Scenario A/B, thời lượng rút kim và khoảng đệm | Đã chốt theo đặc tả |
| BIZ-REV-08 | Cách đếm 21, thủ thuật thay thế và đúng mốc 7 ngày để quay lại | Đã chốt theo đặc tả |
| BIZ-REV-09 | CRUD mã bệnh, xác nhận theo bệnh nhân và rà soát sau 42 lượt | Đã chốt theo đặc tả |
| BIZ-REV-10 | Thực hiện từng bước, dừng ngang tính/bảo lưu, vệ sinh và cộng buổi một lần | Đã chốt theo đặc tả |
| BIZ-REV-11 | Excel theo người thực sự phục vụ, ngày giờ và 11 KPI | Đã chốt theo đặc tả |
| BIZ-REV-12 | Thao tác trên màn hình trung tâm tại máy Windows | Cập nhật 16/12, bỏ kênh cá nhân từ bản 1.0 |
| BIZ-REV-13 | Quy trình đổi máy/nghỉ đột xuất/mất kết nối và nhập bù phù hợp thực tế | Đã chốt theo đặc tả |
| BIZ-REV-14 | Mở từng ca, cutoff end−20m, gia hạn có quyền/lý do/hạn, kế hoạch kịp vệ sinh và việc thực tế không auto-stop | Hành vi chốt03/12, câu21/25/26; thiết kế chi tiết tiếp tục review |
| BIZ-REV-15 | Bốn số dự báo theo gói và tỷ lệ khám, nêu rõ số người chưa xét. Khi còn mở nhận, dự báo 0 chỉ cảnh báo, không giữ chỗ hoặc đổi y lệnh. | Câu 22–24 và 89A. Chưa kiểm chứng bộ lập lịch hoặc hiệu năng. |
| BIZ-REV-16 | Định mức, trần cá nhân và thứ tự chỉ định | 35A, 36B, 41A. Cần đo và nhập mức được duyệt |
| BIZ-REV-17 | Chờ lâu nhất khả thi, rà soát và tạm vắng | 37C, 38C, 39A. Kiểm ví dụ trong [danh mục quy tắc](business-rules.md) |
| BIZ-REV-18 | Dọn trong đệm và sự cố phải bàn giao | 40A, 42A. Cần đối chiếu vận hành thực tế |
| BIZ-REV-19 | Mở ứng dụng, tài khoản riêng, thu nhỏ, khôi phục Owner, nâng cấp và thay máy | 43A–50A, 51B, 53A. Kiểm trên máy thật |
| BIZ-REV-20 | Giữ Auto hoặc Gợi ý khi đổi người trực | Câu 52 đã chốt ngày 16/12/2026 |
| BIZ-REV-21 | Nhập Excel lịch sử tùy chọn cho mọi bệnh nhân, xem trước, đối chiếu, phân quyền và xử lý riêng nhóm lỗi | 54B, 55A–59A và bổ sung bắt đầu mới. Dùng mẫu v1 để kiểm trường dữ liệu |
| BIZ-REV-22 | Khởi động lại sau sự cố và xác nhận tiếp tục Auto | [66B đã chốt](../process/records.md#arch-review-q60-q66-20261216) |
| BIZ-REV-23 | Quyền tiếp tục Auto và năng lực từng bước suốt thời gian làm | [67A–69A](../process/records.md#arch-review-q67-q74-20261216) |
| BIZ-REV-24 | Giữ phiên bản danh mục và duyệt lại theo phạm vi thay đổi | [70A–72A](../process/records.md#arch-review-q67-q74-20261216) · [INT-11](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md) |
| BIZ-REV-25 | Đóng lượt khi hẹn lại, xác minh tiếp xúc, một liệu trình mở và hai trạng thái chờ | [75A–79A](../process/records.md#arch-review-q75-q82-20261216) |
| BIZ-REV-26 | Kiểm cả chỉ định, xác nhận từng lượt sau 42 và đối chiếu nguồn cũ | [80A–82A](../process/records.md#arch-review-q75-q82-20261216) |
| BIZ-REV-27 | Ghép đồng thời nhiều giường, thay người trước tiếp xúc, hẹn xét lại và chuyển máy | [83A–86A](../process/records.md#arch-review-q83-q89-20261216) |
| BIZ-REV-28 | Người phụ trách buổi cũ, giới hạn tìm lịch và dự báo trên phần đủ dữ kiện | [87B, 88A+B, 89A](../process/records.md#arch-review-q83-q89-20261216) |
| BIZ-REV-29 | Ghi giờ, gián đoạn, bàn giao, dọn, đính chính và nhắc việc | [90A–96A](../process/records.md#arch-review-q90-q96-20261217) |
| BIZ-REV-30 | Cảnh báo vượt tổng, mặc định gói và phiên bản chỉ định | [97A–99A](configurable-dispatch.md) |
| BIZ-REV-31 | Cân bằng tải, cấu hình ngưỡng cả hai chiều và thay đổi nguồn lực | [100A–102A](../process/records.md#arch-review-q97-q102-20261217) |

Khi chuẩn bị dữ liệu phòng khám, cần danh sách nhân viên/kỹ năng, giường/máy, gói/thủ thuật/thời lượng và danh mục mã bệnh được chuyên môn xác nhận. Đây là dữ liệu cấu hình thực tế cần bổ sung, không suy từ ví dụ P1/A/B hoặc dữ liệu khởi tạo minh họa.

## 11. Tài liệu nguồn để đọc sâu và ghi thay đổi

| Chủ đề | Nguồn và mã yêu cầu |
| --- | --- |
| Phạm vi/quyết định | [MVP Baseline](mvp-scope-baseline-v1.md), DEC-PRODUCT-022..040; [records](../process/records.md) giữ nguồn quyết định |
| Thuật ngữ | [Business glossary](../../glossary/business.md) |
| Danh mục, nguồn lực, Đi làm/Nghỉ | [OC-02 spec](../../openspec/changes/define-core-clinical-resources-and-catalog/specs/clinical-resources-and-catalog/spec.md), CAT-01..09 |
| Tiếp nhận, liệu trình và các giới hạn | [OC-03 spec](../../openspec/changes/implement-course-intake-and-initial-exam/specs/course-intake-and-initial-exam/spec.md), INT-01..16 |
| Điều phối | [OC-04 dispatch spec](../../openspec/changes/introduce-configurable-automatic-dispatch/specs/configurable-automatic-dispatch/spec.md), DSP-01..18 |
| Mô phỏng công suất | [OC-04 simulation spec](../../openspec/changes/introduce-configurable-automatic-dispatch/specs/dispatch-simulation-evaluation/spec.md), SIM-01..05 |
| Dashboard và thực hiện tại quầy | [OC-05 spec](../../openspec/changes/build-station-dashboard-and-execution-workflow/specs/station-dashboard-and-execution/spec.md), EXE-01..12 |
| Quyền, báo cáo và nhập bù | [OC-06 spec](../../openspec/changes/harden-security-rbac-reporting-and-ops/specs/security-rbac-reporting-and-ops/spec.md), SEC-01..07, RPT-01..04, OPS-01..10 |
| Công thức/cột dữ liệu/ví dụ | [Verification contracts](verification-contracts.md), mục 2–4 |

Góp ý làm đổi hành vi cần cập nhật nguồn tương ứng và các ví dụ liên quan, rồi đồng bộ lại hướng dẫn này. Phê duyệt hướng dẫn đọc không tự đổi trạng thái ADR hoặc cho phép triển khai; các quyết định kiến trúc/triển khai vẫn theo hồ sơ hiện hành.
