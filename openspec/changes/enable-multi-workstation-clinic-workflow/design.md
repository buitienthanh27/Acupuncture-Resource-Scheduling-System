# OC-07 · Thiết kế website dùng chung tại phòng khám

### 29/12 · Kiểm trước ca giả
- POS-24-S6. Lệnh giấy đi qua phiên trạm và quyền riêng, độc lập công tắc Excel. Dùng lại quy tắc OPS-01, đường nhập bù theo phiếu và giao dịch của chủ dữ liệu. Dữ liệu thật chỉ nhập lại sau khi nối mạng và đối chiếu. Hợp đồng cũ của quầy không được dùng làm đường vòng trên trạm.
- LAN-03-S4 dùng mã rút gọn từ khóa ngẫu nhiên để nhìn lại, không thêm hồ sơ vào bộ nhớ trình duyệt. LAN-05-S3 kiểm chữ ký đối chiếu theo cấu hình tài khoản thật tại đích phục hồi. POS-28-S8 phân biệt cả nhóm với lượt ưu tiên trên giao diện.

**Duyệt chuyển tiếp OC-01–06 và ADR-0001–0003 · 28/12/2026** · [Quyết định A và giới hạn G4 local](../../../Docs/process/oc07-gates-local.md) · [Phạm vi](proposal.md) · [Máy và phiên](specs/clinic-lan-runtime/spec.md) · [Công việc theo vị trí](specs/position-based-visit-workflow/spec.md) · [Quyết định](adr-index.md) · [Kế hoạch](tasks.md)

## Context

**v0.4 · 22/12/2026**. [W1–W9](../../../Docs/requirements/oc07-web-review.md) thay các giả định của v0.3. Một website trên máy chủ ngoài phục vụ một cơ sở. Giữ mã LAN để tra cứu. Cách vận hành máy chủ và thiết bị còn cần kiểm chứng trước phát hành.

Hiện `src/desktop/main.ts`, `lifecycle.ts`, `window.ts` và `scripts/windows/host.mjs` gắn vòng đời host với Electron tại máy đơn. `src/backend/presentation/routers/identity.ts` và cơ chế `X-ClinicFlow-Launch` có giả định cục bộ. `020_identity_audit.sql` ràng buộc ba mã vai trò. Trong `src/backend/domain/identity/permissions.ts` nhiều quyền dùng chung danh sách `roles`. Chỉ mở cổng mạng và nối thêm mã vai trò sẽ làm sai ranh giới tin cậy và có thể cấp cả quyền quầy cho kỹ thuật viên.

## Goals / Non-Goals

**Goals**

- Một lượt, một nguồn ghi. Quầy chuyển đúng người, bác sĩ và kỹ thuật viên xác nhận việc được giao, hồ sơ nhận kết quả đủ căn cứ. Đổi máy hay gửi lại lệnh vẫn truy ra từng người thực hiện.
- Có thể đóng một trạm mà công việc tại trạm khác vẫn tiếp tục. Khi không biết lệnh đã thành công hay chưa, người dùng đối chiếu được trước khi làm tiếp.
- Đo bằng các kịch bản LAN-01–06 và POS-01–31 trên máy tách biệt. Bảo toàn các điều kiện cứng, lịch sử, Excel vận hành, sao lưu và phục hồi. Kiểm tiêu chí so lịch theo POS-19.

**Non-Goals**

Loại trừ ghi ngoại tuyến, đồng bộ nhiều CSDL, API truyền hồ sơ sang phần mềm cũ, lưu QR thô, tự ký, thu phí và lương. Trình duyệt điện thoại có phạm vi theo quyền.

## Decisions

### POS-15-S3 · Giao kiểm giữa đợt theo phương án A

Điều phối được cấp riêng `ASSIGN_RECORD_CHECK` tra theo mã, chọn lượt đã kết thúc có chỉ định ký và giường đã vệ sinh. Khi đợt còn mở, chọn người có quyền kiểm theo D07 và W5. Không sinh việc cho mọi lượt. Bác sĩ kiêm nhiệm cần liên kết đang hoạt động, quyền hoàn thiện và đọc chi tiết. Quyền yêu cầu bổ sung cấp riêng. Chỉ bác sĩ đã ký có quyền gửi lại nội dung nguồn. Các vị trí không cộng quyền.

Dùng bản giao `RECORDS` còn mở trong `visit_work_assignments`, lưu từng cặp hỏi đáp trong `course_record_queries`. Khóa người bệnh, đợt, lượt và phân công, kiểm lại phiên bản và người nhận trước ghi. Giữ một việc kiểm đang mở trên đợt, phù hợp ràng buộc một câu chưa trả lời. Bàn giao hủy bản giao cũ và giữ chuỗi trao đổi. Chỉ sau khi đã đối chiếu xong mới kết thúc việc kiểm. Không đưa câu trả lời đã xử lý vào yêu cầu mới. Không mở lại giường, không đổi chỉ định, thời gian thực hay bộ đếm. Không dùng thao tác kiểm để sửa dữ liệu nguồn.

| Trạng thái hiện tại | Thao tác và điều kiện | Trạng thái sau |
| --- | --- | --- |
| Đợt mở, có sai lệch | Điều phối chọn đúng lượt và người kiểm | Đã giao kiểm |
| Đã giao hoặc đã bổ sung | Người nhận chọn mục và nêu lý do | Chờ bác sĩ đã ký |
| Đang chờ | Bác sĩ gửi nội dung bổ sung | Đã bổ sung, vẫn chờ người kiểm |
| Đã đối chiếu, không còn câu chờ | Người được giao xác nhận đã kiểm | Xong việc kiểm, đợt vẫn mở |
| Đợt kết thúc đúng thẩm quyền | Người được giao đủ căn cứ hoàn thiện | Chờ ghi ra viện hoặc ghi gộp nếu có cả hai quyền và đã xác nhận |
| Đã hoàn thiện hoặc đã ra viện | Sửa giấy hoặc đính chính thực hiện theo đúng quyền | Cần kiểm lại. Giữ mốc cũ, kiểm từng thay đổi trước khi ghi ra viện nếu chưa ghi |

[Kiểm chứng theo trạng thái](../../../Docs/process/evidence/oc07-mid-record-check.md). Chốt tình huống thực tế tại cơ sở theo 1.5.

### POS-27-S9 · Patient Summary Panel · phương án B

Từ Tiếp nhận, mở hồ sơ có lượt hoặc chi tiết lượt. Tại năm vị trí còn lại, dùng ngay trong ngữ cảnh của việc được chọn. Đọc theo khóa công việc, đối chiếu ID lượt và vị trí. Backend kiểm READ_DETAIL và lọc lại theo cùng truy vấn danh sách việc trong một câu SQL. Chỉ truy vấn khi xem một việc, không tải tóm tắt cả hàng chờ. Không thay payload danh sách, không cache bền. Thay người hoặc vị trí phải hủy yêu cầu cũ. Tận dụng sự kiện và lần tải lại hiện có.

Chỉ hiển thị mốc có căn cứ trên lượt. Hướng dẫn không có giờ bắt đầu riêng, chỉ hiện giờ hoàn tất nếu đã ghi. Thời điểm phân giường là lúc tạo phiên hợp lệ, không phải giờ bắt đầu điều trị. Gắn hoàn thiện và ra viện của đợt với lượt có việc Hồ sơ tương ứng. Giữ nút tác nghiệp và đồng hồ ở vị trí cũ. Lượt chưa có mã nghiệp vụ riêng dùng ngày và giờ đến kèm mã rút gọn chỉ để nhận diện.

**G3 · 01/01/2027 · [1.17A và 5.14A](../../../Docs/process/oc07-gates-local.md).** Chấp nhận [ADR-0005](adr/0005-service-valuation.md) cho giá trị nội bộ. Tải đích và đối soát thực tế vẫn phải nghiệm thu. Đợt đầu chỉ nhận thông tin định danh đã đối chiếu qua QR hoặc nhập tay. Mọi quyền ảnh thật đều tắt, kể cả sau khi khôi phục. Chỉ kiểm ảnh giả trong môi trường thử cô lập.

**Ưu tiên sau khi chốt 1.6A trên máy thử ngày 31/12/2026.** Mở lại các nhóm từng hoãn trong [đối chiếu BRD](../../../Docs/requirements/oc07-brd-review.md). Làm trước giá dịch vụ và phân bổ giá trị nội bộ theo POS-20–22, POS-24, POS-31 và W8. Giữ tách quyền, báo cáo hoạt động và căn cứ gốc. QR, ảnh căn cước và vật tư cần kiểm riêng đầu vào, phạm vi và quyền. Chỉ triển khai local bằng dữ liệu giả. [Tiến độ và giới hạn](../../../Docs/process/evidence/oc07-service-values.md).

- D01. Giờ cá nhân do chính nhân viên khai báo. Điều phối chỉnh tăng ca có phiên bản, người và thời điểm. Tính lại giờ ngừng nhận dựa trên cuối ca, kiểm cả nhân lực, giường, máy, đệm và mốc chờ. Tìm một khoảng khả thi liên tục mục tiêu 30 phút sau khi bảo vệ các lượt trước. Chỉ dồn phần chưa thực hiện. Chuyển nguyên điều trị chưa bắt đầu sang chiều cần xác nhận có mặt mới và liên kết kết quả khám sáng, không nhân đôi lượt khám. Không lấy lịch dự kiến làm hồ sơ thực tế. Lưu mốc kết thúc trước lần tăng đầu tiên của ca. Theo ĐP08B, giờ khai riêng cần bao phủ phần người đó phải làm trong thời gian tăng thêm, kể cả giám sát và đệm. Không có giờ riêng thì giới hạn về mốc ban đầu cho việc mới. Không cộng dồn mặc định sau hai lần tăng. Dùng cùng điều kiện cho ghép bàn, hướng dẫn, phân giường, xem trước, đặt tay, Auto và dự báo.
- D10. `POST /visits/:id/measurement` yêu cầu `MEASURE`, liên kết y tế, xác nhận tường minh, phiên bản lượt và cấu hình, kỳ phục hồi và khóa chống lặp. Khóa ca và lượt. Kiểm hàng chờ ca hiện hành cho Tiếp nhận, khóa phân công đúng người cho Hướng dẫn hoặc bác sĩ. Kiểm phạm vi trước khi trả kết quả cũ. Nhật ký ghi trạm, tài khoản, nhân viên, vị trí và mốc ghi. Không đưa trị số vào hàng chờ hay sự kiện.
- D11 và D07. Điều phối giao Hướng dẫn đích danh. Phân công Hướng dẫn và Hồ sơ có tối đa một người nhận hiện hành từng loại ở từng lượt. Đổi người phải kết thúc phân công trước và ghi mới trong cùng giao dịch, giữ lịch sử. Kiểm lại người nhận khi đọc danh sách, chi tiết và ghi. Theo ĐP03A, giao được khi có chỉ định phù hợp nhưng còn chờ đo. Tách trạng thái đo và hướng dẫn. Khi cần hướng dẫn, khóa và đọc lại đúng nhiệm vụ hiện hành đã xong trước phân giường. Không coi bàn giao hoặc mất nhiệm vụ là đã xong. Không bắt tạo nhiệm vụ khi lượt không cần hướng dẫn.

### 1. Ranh giới triển khai và kết nối · LAN-01–03

C4 mức container, theo quy ước [HLD](../../../Docs/architecture/01-system-hld.md). Mỗi vị trí là một ngữ cảnh làm việc trên ứng dụng chung. Một máy có thể đổi người, một người có thể đổi vị trí đã được cấp.

```mermaid
flowchart LR
  staff["Quầy · Bác sĩ · Hướng dẫn · Kỹ thuật viên · Hồ sơ"]
  owner["Chủ phòng khám và kỹ thuật viên cài đặt"]
  subgraph clients["Trình duyệt trên máy tính hoặc điện thoại được duyệt"]
    app["Website React 19 / Vite 8<br/>Hiển thị công việc theo phiên"]
  end
  subgraph server["Một VPS ngoài phòng khám"]
    local["Quản trị và phục hồi tách biệt"]
    api["Dịch vụ ClinicFlow<br/>Node 24 / Express / REST và SSE<br/>Điều phối và nhắc việc"]
    db[("PostgreSQL 18 riêng")]
    job["Cron 00:00 giờ Việt Nam, hai bản tốt và WAL"]
  end
  cloud["OneDrive Microsoft 365 của tổ chức · kho bản sao ngoài máy"]
  staff -->|Tài khoản cá nhân| app
  app <-->|HTTPS từ xa, xác minh thiết bị| api
  owner -->|Kênh quản trị riêng| local
  local -->|Kênh cục bộ giới hạn| api
  api -->|pg qua loopback| db
  db -->|Bản vật lý và WAL| job
  job -->|Bản nền và WAL mã hóa, tải lại kiểm SHA-256| cloud
```

- [ADR-0001](adr/0001-clinic-server.md) chốt dịch vụ độc lập trình duyệt trên máy chủ ngoài. Một tiến trình giữ khóa theo dataset qua kết nối PostgreSQL riêng cho AutoLoop và ReminderLoop. Mất khóa thì dừng vòng, kiểm lại trước ghi. UI và API cùng origin HTTPS. PostgreSQL chỉ nhận kết nối riêng tại máy chủ. Không công khai cổng DB, bootstrap, công cụ quản trị, sao lưu hoặc phục hồi.
- [ADR-0004](adr/0004-workstation-trust.md) được phép thử chứng thư riêng từng thiết bị, kết hợp tài khoản cá nhân. Cần chứng minh cấp, thu hồi, xoay, hết hạn trên máy tính và điện thoại. Xác minh danh tính thiết bị tại điểm kết thúc TLS. Không tin header do trình duyệt tự khai. Chưa chọn nhà cung cấp, hệ điều hành máy chủ hoặc tên miền.
- Giữ riêng luồng cục bộ có kiểm tra nguồn gọi cho bàn giao ban đầu, Owner recovery, quản trị đăng ký máy và phục hồi. Không dùng địa chỉ IP, mã khởi chạy của máy đơn hoặc header do trạm gửi làm căn cứ xác thực LAN. Không cung cấp bí mật, truy cập tệp tùy ý, SQL hoặc lệnh hệ điều hành qua trình duyệt. Kiểm origin và chống giả mạo yêu cầu khi dùng cookie, giới hạn thử đăng nhập theo SEC-01/05.
- Kết nối ban đầu chỉ hiển thị kết quả tối thiểu về chứng thư, cơ sở, phiên bản và sẵn sàng. Giữ health riêng với `GET /api/v1/system/startup` và giới hạn kiểm PostgreSQL của FND-12 tại host. Kiểm đúng liên kết máy chủ, `dataset_id`, phiên bản giao thức và kỳ phục hồi trước hoạt động. Sai đích, sai phiên bản hay chưa đối chiếu thì khóa chức năng tương ứng, không tự tạo dataset thay thế.
- Phiên gắn với máy đã xác thực, người, vai trò được chọn, phiên bản quyền và kỳ phục hồi. Giữ hạn 30 phút không thao tác và 10 giờ tuyệt đối ở máy chủ. Không kéo dài vì SSE. Thu hồi máy chặn mọi phiên của máy. Đổi quyền hoặc khóa người dùng thu hồi trên mọi máy. Cắt luồng khi mất quyền, kiểm cả trước phát sự kiện kế tiếp. Không ghi nháp hay hồ sơ xuống đĩa trạm. Xóa cache, lịch sử màn hình và nháp khi đổi người, vai trò, hết hạn hoặc thu hồi.

**Trình duyệt**. Phục vụ tài nguyên giao diện từ host, không phụ thuộc CDN. Phiên máy chủ qua cookie Secure, HttpOnly, SameSite cùng kiểm origin và CSRF cho lệnh ghi. Không đưa token, số căn cước hay tên người vào URL. Màn hình nhạy cảm phải kiểm lại khi khôi phục trang, tab nền hoặc chuyển người. API, file và HTML chứa dữ liệu dùng no-store. Không hứa xóa file người dùng đã tải. Báo kết quả tạo, phát file và người dùng xác nhận lưu riêng. In qua trình duyệt, nhận QR bằng đầu đọc hoặc nhập tay, không dùng IPC hoặc đường dẫn ổ đĩa trạm. Nhắc việc lưu phía máy chủ, hiển thị lại khi mở web. Chưa cam kết hiện thông báo khi đã đóng mọi tab.

**Hệ thống · LAN-03-S7–S9, POS-01-S5–S6**. Trình duyệt → Express cùng nguồn → phiên PostgreSQL → kiểm quyền và công việc được giao. Một cổng thử chỉ nghe loopback, Host và Origin chính xác. Chỉ thử cục bộ được dùng HTTP. Máy chủ HTTPS kiểm trạm như LAN-02. JWT qua jsonwebtoken, hạn 15 phút, khóa riêng máy chủ, cố định thuật toán, issuer, audience, subject và mã phiên. Giữ refresh ngẫu nhiên, lưu dấu băm, khóa và đổi một lần trong giao dịch. Hủy cả chuỗi khi dùng lại. Hai cookie HttpOnly, SameSite Strict và Secure trên HTTPS. CSRF cả khi đổi token. Xóa cookie khi kết thúc. Kiểm quyền thật kể cả JWT chưa hết hạn. Luồng sự kiện phải dừng khi mất quyền.

Miền identity-audit-reporting sở hữu mẫu theo vị trí, phiên bản, liên kết người dùng và dấu vết xoay token. Chỉ người có quyền quản trị mới được quản lý mẫu. Quyền hữu hiệu giới hạn theo vị trí đang chọn, mẫu, quyền riêng và điều kiện chuyên môn. Không gộp nhiều vị trí. Khóa, kiểm phiên bản, sửa liên kết và thu hồi phiên cùng nhật ký trong một giao dịch. Không ghi token vào log. Giữ vai trò quản trị tách biệt. Rà UX theo ARC-09, gồm trạng thái thu hồi giữa thao tác.

### 2. Ai được làm gì · POS-01–18 và POS-20–31

Đã duyệt [ADR-0002](adr/0002-position-scope.md). Sáu vị trí nghiệp vụ, hai vai trò quản lý và các quyền hẹp. Tên kỹ thuật dưới đây là đề xuất. Một tài khoản có thể kiêm nhiệm. Người hỗ trợ dùng cùng biểu mẫu khám trên lượt được chuyển. Mọi dòng còn chịu giới hạn hành động và đối tượng, kể cả OWNER/ADMIN.

| Vai trò hoặc vị trí | Danh sách được thấy và lệnh được phép | Giới hạn và chứng cứ |
|---|---|---|
| OWNER | Quyền quầy, quản trị hiện có, duyệt thiết bị qua kênh quản trị riêng | Độc quyền khôi phục Owner và giữ khóa. Không tự thành bác sĩ hoặc người duyệt hồ sơ |
| ADMIN | Quầy, danh mục, tham số, tài khoản và gán quyền trong mức SEC-02 | Không cấp hoặc đặt lại Owner, không duyệt máy, không giữ khóa |
| Tiếp nhận | Tìm, tạo, đối chiếu, bổ sung số lần đầu, chuyển khám, xác minh qua bác sĩ hoặc vào hàng khi đủ điều kiện | Không đổi phân công, sửa số đã có hay tự xác nhận chuyên môn |
| Điều phối | Hàng chờ, nhiệm vụ nhận việc, can thiệp ghép bàn và phân giường | TEAM_LEAD là mã cũ, không mặc định ánh xạ thêm quyền khi nâng cấp. Đổi chế độ, ghi thay, tính/bảo lưu, vượt buổi, đóng theo giấy, đính chính giấy là các quyền riêng. Không tự cấp Tiếp nhận |
| DOCTOR | Bước trực tiếp yêu cầu bác sĩ được giao, lượt khám được giao hoặc yêu cầu chung đúng quyền, thông tin cần để khám, bắt đầu, lưu kết quả, bổ sung và xác nhận trong thẩm quyền | Bắt buộc liên kết nhân viên phù hợp. Không nhận lượt của người khác, sửa lịch sử hay xuất toàn phòng |
| Hướng dẫn | Nhận người đúng lượt, xem phần cần hướng dẫn, cập nhật và bàn giao | W6B cho ghi thay khi được cấp riêng, có căn cứ và đúng nhiệm vụ. Lưu riêng người làm và người ghi. Không nhận công vì ghi thay. |
| TECHNICIAN | Đúng bước, người bệnh và tài nguyên được giao, bắt đầu, xác nhận thực hiện, báo tình huống cho Điều phối bằng REPORT_ISSUE và nhận nhắc việc | Liên kết nhân viên, có năng lực tại từng pha. Không tự gán, xác nhận thay, duyệt tiếp tục chuyên môn hay chỉnh thời gian đã chốt |
| RECORDS | Nháp được bác sĩ chuyển, yêu cầu bổ sung đích danh và rà cuối đợt theo POS-15 | Không sửa chỉ định đã ký hoặc kết quả, trả tài nguyên, duyệt vượt hay tính tiền. Quyền ghi ra viện cấp riêng theo D07 |

**FIND-001A · LAN-03-S2/S3/S7 và ADR-0002.** Chủ phòng khám và Quản trị đăng nhập cùng trang HTTPS trên trạm đã duyệt. Phiên MANAGEMENT tách khỏi sáu vị trí nghiệp vụ, gắn trạm, kỳ phục hồi và phiên bản quyền. Chỉ mở Hệ thống, Danh mục, Nguồn lực và Báo cáo theo quyền hiện hành. Đổi người, gỡ quyền hay thu hồi trạm làm hết hiệu lực phiên cũ. Không cộng quyền chuyên môn. Giữ khởi tạo và khôi phục Owner, cấp trạm, khóa và công cụ vận hành trên kênh riêng.

**Q74 · nhập lịch sử trên web.** Dùng sáu quyền độc lập của tài khoản trong user_positions theo Tiếp nhận, Hồ sơ hoặc Bác sĩ. Nếu có mẫu thì lấy giao với mẫu đang hoạt động. Không sao chép quyền lịch sử khi nhân mẫu. Không tự cấp khi nâng cấp, không kế thừa từ vai trò quầy. Tải mẫu riêng. Một yêu cầu có tệp cần tải lên và xem trước, sau đó kiểm thêm quyền theo hành động ghi, xác minh hoặc tải lỗi. Chỉ bác sĩ liên kết còn hiệu lực và đủ năng lực khám được xác minh với chính mã nhân viên của mình. Một tài khoản đủ quyền có thể xác minh rồi ghi, không thêm người duyệt. Đổi vị trí, thu hồi và tắt tính năng đều phải kiểm ở máy chủ. Xem [Đối chiếu và quyền Excel Q74](../../../Docs/process/evidence/oc07-workbook-access.md).

Tách tập ba vai trò quầy khỏi tập mọi vai trò trước khi mở rộng mã. Rà từng dòng [56 quyền hành động, gồm quyền đọc giá máy](../../../Docs/architecture/03-backend-lld.md#5-ma-tran-quyen-hanh-dong) trên API, UI, danh sách, chi tiết, báo cáo, tệp tải và SSE. Bổ sung quyền hẹp theo hành động trong bảng. Mặc định từ chối cả khi biết ID. Vai trò chọn cho phiên phải thuộc tài khoản. Đổi vị trí cấp lại phiên, không cộng dồn quyền. Các quyền cùng ngữ cảnh được cấp tường minh có thể dùng trong một phiên như POS-18. Phân hệ tài khoản không được sửa liên kết để nhận việc thay. Đổi liên kết qua quản trị có kiểm tra và thu hồi phiên. Giữ kiểm tra năng lực, trạng thái đi làm và bàn giao riêng với đăng nhập.

**Quyền chi tiết đề nghị**. Dùng mã tách riêng cho các hành động sau tại máy chủ. G3 cần duyệt ánh xạ từng quyền hiện hành và danh sách tài khoản ngoại lệ trước nâng cấp. Quyền nghiệp vụ hẹp lấy theo giao giữa vị trí hiện tại, hành động được cấp, đối tượng và điều kiện. Từ chối khi thiếu dữ kiện. Không gán hàng loạt từ vai trò quầy cũ. Dấu phẩy tách quyền. UI chỉ phản ánh quyền đã kiểm. Không dùng quyền đọc danh sách để suy quyền xuất hoặc mở nội dung ẩn.

| Phạm vi | Lệnh tách riêng và điều kiện |
|---|---|
| Bác sĩ | Trực tiếp làm bước được giao có yêu cầu bác sĩ khi đủ năng lực. Kiểm cùng lịch với khám. Xác nhận kết quả, xác minh ngoài, đánh giá loại, rà chuỗi, duyệt chạy tiếp, kết thúc đợt. Kiểm nhân viên thật, việc hiện hành hoặc loại yêu cầu được phép. Duyệt chạy tiếp loại chính người thực hiện. Một lần bấm hai quyết định kiểm cả hai hoặc chỉ gửi riêng mục đã chọn |
| Y tế và Hồ sơ | Đo, hỗ trợ nháp, gửi yêu cầu bổ sung, kiểm lại, hoàn thiện và ghi ra viện. Không biến quyền đo thành quyền phân giường. Yêu cầu giới hạn theo người nhận hiện hành, loại, đợt và cơ sở, không mở toàn bộ bệnh án |
| Tiếp nhận và Điều phối | Theo dõi đợt mở, kết thúc lượt không điều trị, ghi thay, tính/bảo lưu, vượt tổng, ghi kết thúc theo giấy và sửa sai theo giấy. Căn cứ giấy ở bước đóng đợt do Điều phối ghi, ở bước ra viện do Hồ sơ ghi |
| Định danh và lịch sử | Đính chính số, xem đủ số, thêm ảnh, xem ảnh kèm xem đủ số, thay, xóa, xem lịch sử. Tải mẫu, xem trước, xử lý lỗi trong quyền nguồn, ghi nhóm nhập, xác minh chuyên môn độc lập. Kiểm cả tệp và hình thu nhỏ |
| Quản lý | Chỉ OWNER/ADMIN cấu hình, cấp quyền nghiệp vụ theo SEC-02, xem và xuất tiền khi bật. Không lộ giá, phần chia hoặc chênh lệch qua SSE, lỗi, báo cáo thường hoặc nhật ký ngoài quyền. Bảo vệ Owner như cũ |

| Quyền cũ cần tách khi chuyển đổi | Kiểm tra hồi quy tối thiểu |
|---|---|
| `exam:start`, `exam:complete`, `order:verify`, `diagnosis:review` | Chặn tài khoản chỉ có quyền quầy tự ký. Bác sĩ đang khám vẫn cần quyền riêng cho phiếu ngoài, rà chuỗi hoặc mở lại |
| `execution:any`, `execution:approve-resume`, `course:close`, `course:ack-overrun` | Kiểm thao tác cá nhân, ghi thay, người duyệt khác người làm, nguồn kết thúc và vượt tổng độc lập. OWNER/ADMIN không tự có thẩm quyền chuyên môn |
| `history:preview`, `history:confirm`, `history:verify`, `reports:read`, `reports:daily-execution:export` | Tách nhập và xác minh. Chặn đọc giá và ảnh qua các quyền này. Kiểm cả tải lại tệp khi đổi vai trò |
| `reports:service-values:read` | Chỉ Chủ và Quản trị khi bật xem giá trị dịch vụ. Kiểm trước khi đọc chứng cứ và giá. Không cấp qua vị trí Hướng dẫn |
| `employees:duty`, `dispatch:commit`, `dispatch:preferences` | Tách thay nhận việc khỏi sửa năng lực, tham số và thứ tự ưu tiên. Tiếp nhận không mặc nhiên được sửa nhiệm vụ |

### 3. Bàn giao một lượt và truy vết

```mermaid
sequenceDiagram
    actor Q as Quầy
    actor D as Bác sĩ
    participant S as Máy chủ ClinicFlow
    actor P as Điều phối
    actor G as Hướng dẫn
    actor T as Kỹ thuật viên
    actor H as Hồ sơ
    actor Y as Nhân viên y tế có quyền
    Q->>S: Tìm hoặc quét, chọn đúng người sau đối chiếu
    S-->>Q: Lượt đang mở, đợt và căn cứ theo quyền
    break Đã có lượt hoạt động
      S-->>Q: Mở đúng lượt, giữ mốc chờ
    end
    alt Khách mới có mặt
      Q->>S: Tạo và tiếp nhận theo căn cứ thực tế
      S->>S: Lưu hồ sơ sau đối chiếu
    else Khách cũ có sổ ký khớp chỉ định hiện hành
      Q->>S: Tiếp nhận theo sổ sau khi xác nhận có mặt và sổ khớp
    else Khách cũ cần khám hoặc xác minh
      Q->>S: Xác nhận có mặt và chọn đúng nguồn
    end
    S->>S: Kiểm ca, quyền, lượt mở và phiên bản trước khi nhận
    break Chưa thể nhận hoặc chưa rõ kết quả
      S-->>Q: Đối chiếu từng bước theo quyền trước khi thử tiếp
    end
    alt Cần khám tại phòng khám
      S-->>Q: Đã nhận, chờ khám
      S->>S: Tự ghép bàn sẵn sàng và bác sĩ đủ điều kiện trống lịch
      opt Cần can thiệp
        S-->>P: Lượt chờ và điều kiện còn thiếu
        P->>S: Điều chỉnh trong phạm vi được phép
      end
      break Chưa ghép được
        S-->>Q: Giữ chờ, nêu nguyên nhân, chưa tính giờ khám
      end
      S->>S: Kiểm lại và ghi phân công
      S-->>D: Việc được giao sau commit
      D->>S: Bắt đầu khi khám thật
      opt Cần trợ giúp
        D->>S: Chuyển đúng lượt
        H->>S: Nháp theo sổ ký
        D->>S: Kiểm chênh lệch và ký phiên bản hiện hành
      end
      D->>S: Kết thúc và lưu kết quả, bổ sung nếu thiếu
    else Sổ ký khớp chỉ định hiện hành
      S->>S: Ghi căn cứ đúng phiên bản trên lượt mới
    else Thiếu căn cứ hoặc sổ khác
      S-->>Q: Chờ xác minh đúng nguồn trên lượt đã nhận
    end
    S-->>Q: Đúng lượt và bước tiếp theo, kể cả khi còn chờ đo
    opt Lượt có căn cứ cần hướng dẫn
      P->>S: Giao đích danh, có thể còn chờ đo
      S-->>G: Việc hiện hành
      G->>S: Nhận hướng dẫn
    end
    opt Lượt mới hoặc quay lại chưa đo
      Y->>S: Xác nhận đã đo đúng lượt, hai số tùy chọn trước phân giường
    end
    opt Đã giao hướng dẫn
      G->>S: Hoàn tất đúng lượt trước phân giường
    end
    opt Chế độ Gợi ý
      S-->>P: Nhóm có thể phân ngay và phiên bản
      P->>S: Duyệt cả nhóm
    end
    Note over P,S: Mọi chế độ kiểm lại đo, hướng dẫn, chỉ định và tài nguyên khi ghi
    opt Đủ điều kiện và đã phân công
      alt Bước yêu cầu bác sĩ trực tiếp
        S-->>D: Bước được giao, kiểm năng lực và lịch khám
        D->>S: Ghi nhận thực hiện
      else Bước giao kỹ thuật viên
        S-->>T: Phần việc được giao
        T->>S: Xác nhận từng phần thực tế
      end
      S-->>Q: Giữ tài nguyên đến khi trả và vệ sinh đúng quy tắc
      S-->>H: Chuyển sai lệch để yêu cầu bổ sung nếu có
    end
    opt Đã kết thúc liệu trình đúng thẩm quyền
      alt Phòng hồ sơ được giao
        H->>S: Rà đợt và hoàn thiện theo quyền
      else Bác sĩ kiêm nhiệm có quyền và được giao
        D->>S: Rà đợt và hoàn thiện theo quyền
      end
      Note over S,H: Người có quyền riêng ghi ra viện theo quyết định đã đối chiếu
      S-->>Q: Kết quả hoặc mục còn thiếu
    end
```

1. **Quầy** chọn đúng người theo mã và dữ kiện đối chiếu, tra liệu trình và lượt đang mở. Trùng tên không gộp. Chuyển sang bước kế trên đúng lượt. Với sổ ký khớp cùng liệu trình, tạo căn cứ riêng cho lượt mới theo phiên bản đã đối chiếu, kiểm gói, thủ thuật, mã bệnh, tổng, lần vượt, giới hạn và phê duyệt hiện hành. Khác gói thì gợi ý bản gần nhất làm nháp để chỉnh và kiểm lại, giữ bản cũ. Không dùng tiến độ hoặc mô tả gói làm phê duyệt.
2. **Khám** tách giao việc và thực sự bắt đầu. Đề xuất dùng `initial_examinations.examiner_employee_id` cho người được giao khi chờ, giữ vết bàn giao và người thực hiện thực tế. Chỉ bắt đầu sau khi kiểm lại bàn và người. Hết khám nhưng thiếu thông tin thì giải phóng đúng đệm và chờ bổ sung trên kết quả đó. Không tạo lượt khám khác để sửa.
3. **Điều phối và thực hiện** giữ hàng chờ, ưu tiên, ràng buộc năng lực và thời gian. Auto chỉ gán. Bắt đầu cần người xác nhận. Lấy người làm từ liên kết tài khoản trong lệnh cá nhân. Phân biệt người thao tác, người thực hiện theo đoạn, người xác nhận chuyên môn, nguồn, thời gian thực và thời điểm ghi. Xử lý theo EXE-05/11 khi ghi thay hoặc đính chính. Không đếm hai lần một thủ thuật nhiều người.
4. **Hồ sơ** theo [ADR-0003](adr/0003-record-completion.md). Kiểm các mục thiếu tự động, bỏ cảnh báo khi dữ liệu đã hợp lệ. Sai lệch chủ động qua yêu cầu trên đợt có thể chỉ đến lượt, theo vòng yêu cầu → bổ sung → kiểm lại → giải quyết hoặc trả tiếp. Chỉ người có quyền nguồn sửa. Người đang được giao Hồ sơ kiểm và giữ mốc ra viện ban đầu nếu sửa sau chốt. Không tạo một lượt duyệt cho mỗi buổi, không tác động ACTUAL, tiến độ hay tính giá. Đợt nhập đã đóng chỉ lưu lịch sử.

### 4. Lớp, dữ liệu và giao dịch

**Phương án B · POS-25-S9.** Giới hạn Drizzle ORM ở ba danh mục của `PgConditions`. Ánh xạ cột có kiểu hỗ trợ kiểm lỗi khi biên dịch nhưng cần kiểm đồng bộ với migration 065–066. Đọc hai cột của beds để đếm trạm trong cùng truy vấn phòng. Giữ SQL cho mẫu, quy tắc, khóa và điều phối. Dùng client hiện tại của PgUnitOfWork, không thêm pool, giao dịch lồng, migration hay đường ghi song song. Giữ cổng Conditions, so sánh dữ liệu, số câu lệnh, p50/p95 và kiểm rollback với bản SQL trước khi cân nhắc mở rộng. Có thể phục hồi repository SQL mà không đổi schema.

Giữ ba module trong một ứng dụng. `domain` chứa quy tắc theo nghiệp vụ. `application/use-cases` có một class cho mỗi lệnh, ports riêng trong `application/ports` và hợp đồng TS thuần tại `application/contracts`. `infrastructure` triển khai pg, quản lý chứng thư và adapter. `presentation` kiểm Express/Zod, ánh xạ DTO, quyền và SSE. `bootstrap/container.ts` truyền phụ thuộc qua constructor, nối host, phiên, điều phối, nhắc việc và các use case. Đối chiếu nhóm mới với `scripts/architecture.mjs` và `tests/unit/architecture.test.mjs`. Không nhân bản cây tầng hoặc chia dịch vụ theo vị trí.

Đề xuất cho G3, tên quan hệ minh họa để kiểm trách nhiệm. Giữ dữ kiện trên bảng gốc nếu có cùng vòng đời. Tách dữ liệu có nhiều phiên bản, phạm vi đọc khác hoặc phải khóa độc lập. Số bảng mới chỉ kết luận sau khi duyệt DDL.

| Chủ ghi | Mô hình và ràng buộc cần chứng minh | Cổng dùng chung dự kiến |
|---|---|---|
| resources-catalog | employees lưu hai lựa chọn nhận việc tách trạng thái, không thay chứng chỉ. Chính sách phiên bản có mode, số ngày kỳ xuất và ngày rà loại riêng, ngưỡng thủ thuật, khoảng thay thế, ngưỡng rà và phiên bản sáu tùy chọn. procedure_versions chỉ rõ công đoạn chính hợp lệ | EmployeeDutyPort, ResourceCommitPort, IntakeDeskPort, DiagnosisCatalogPort và cổng đọc phiên bản chính sách |
| resources-catalog | service_prices có loại khám, máy tính riêng theo W8 hoặc ID thủ thuật logic, phiên bản, khoảng hiệu lực nửa mở không chồng trong cùng loại và đối tượng, VND nguyên không âm, lý do khi sửa. Phân biệt không có bản và giá 0 | PriceVersionPort đọc đúng thời điểm và khóa khi ghi nhóm |
| identity-audit-reporting | workstations có dấu vân tay duy nhất, hạn và thu hồi. user_sessions gắn máy, vị trí và kỳ phục hồi. user_roles tách khỏi quyền riêng theo tài khoản, tránh cấp mặc định. Duy trì một Owner, ràng buộc liên kết nhân viên. Audit thêm ngữ cảnh máy và người | WorkstationAccessPort kiểm phiên, quyền, phạm vi trước đọc và trong giao dịch. AuditWriterPort, IdempotencyStorePort dùng chung theo lệnh |
| clinical-operations | patients giữ ID ổn định, mã hiển thị riêng, mã ngoài kèm nguồn, căn cước nếu có và mức chính xác ngày sinh. Không tự gộp khi trùng. Trong bài thử 5.14A, ảnh giả tách đường đọc riêng theo patient_id và version, đề xuất lưu nội bộ PostgreSQL có giới hạn dung lượng và loại tệp đã kiểm. Không lưu QR thô trong log, key, sự kiện hay bản xem trước. Nhật ký xóa chỉ giữ thông tin thao tác | PatientIdentityPort giới hạn trường. Đánh giá thời hạn, xóa, khôi phục, quyền ảnh và chi phí WAL trước chốt cách lưu |
| clinical-operations | visits giữ giờ, người xác nhận đo, hai số nullable. Chỉ định theo đợt có phiên bản và phạm vi, tạo snapshot đúng lượt trong treatment_orders. Hạn ngày có khóa bệnh nhân + ngày, phê duyệt và tổng dương. Suy số đã dùng từ lần bắt đầu thật duy nhất trên mỗi buổi, kể cả bảo lưu | OrderEligibilityPort kiểm lại trước nhận, phân công và bắt đầu. Không đếm từ số thủ thuật hay trừ từ tiến độ đợt |
| clinical-operations | Một mốc có căn cứ theo người + đợt + loại chính. Lưu nguồn và ngày gốc, phiên bản chính sách, các lần đánh giá, hiệu lực mới. Một mã chính, nhiều mã kèm theo bản ký. Tách chỉ định, nháp và quyết định chuyên môn theo lượt + loại yêu cầu + phiên bản nguồn | ClinicalReviewPort kiểm đúng mốc loại và lịch sử mã riêng. Xung đột yêu cầu cùng phiên bản chỉ một người được chốt |
| clinical-operations | Hồ sơ cuối đợt ở treatment_courses, mốc bác sĩ ký, nguồn, người ghi và thời điểm. Yêu cầu bổ sung có ID, course_id, visit_id nếu có, FK đúng đợt, mục, lý do, nơi xử lý, trạng thái, version, lịch sử. Đính chính sau ra viện giữ mốc gốc | CourseRecordPort kiểm các mục mở và phiên bản trong cùng giao dịch. Không dùng một cờ duyệt cho mỗi lượt |
| clinical-operations → identity-audit-reporting | clinical giữ đoạn thực hiện, lần khám thật, người khám cuối, phiên bản cấu hình áp dụng. reporting giữ căn cứ giá theo loại + ID lần thực hiện và phiên bản, phân bổ theo nhân viên, lịch sử sửa và kỳ xuất theo loại + từ ngày + đến ngày + revision | ServiceFactsPort chỉ đọc từ clinical, ServiceValuePort ghi qua chủ báo cáo, PriceVersionPort từ catalog. Không lấy dòng Excel sau lọc làm nguồn tính |

**3.9 · Hợp đồng đọc theo phiên bản.** `TreatmentTemplatePort` tra đúng nhóm, ID và phiên bản kể cả khi mẫu đã thu hồi. Ký mới chỉ chọn từ danh mục còn dùng được. Sự kiện `periodCorrection` trong nhật ký `EXECUTION_CORRECT` cùng giao dịch giữ epoch, revision, người, đợt, lượt, phiên điều trị, phiên bản phiên và ID lần thực hiện. Hai ngày hoàn tất cũ và mới của cả thủ thuật giữ nguyên thứ tự. Khi đối chiếu chỉ lấy kỳ cùng epoch, người, đợt và có revision cũ hơn. `ServiceFactsPort` tách lần dùng máy có chứng cứ khỏi các dòng nhân viên. `PriceVersionPort` đối chiếu ID giá, phiên bản, máy và thời điểm bắt đầu thực tế. [Bằng chứng và phạm vi còn lại](../../../Docs/process/evidence/oc07-versioned-ports.md).

**Điểm chặn dữ liệu cần xử lý trước G3**. Migration 030 có `ux_course_effective_initial_exam` giữ một khám đầu cho đợt, `ux_current_patient_diagnosis` giữ một chẩn đoán hiện hành mỗi người, `treatment_orders.visit_id` duy nhất. Giữ các bất biến này cho khám đầu, chẩn đoán hiện tại và snapshot lượt. Không dùng chúng làm lịch sử độc lập nhiều mã, bản nháp hay chu kỳ. Nếu có khám mới thật cho mã thứ hai trong cùng đợt phải duyệt cách ghi sự kiện khám có nguồn riêng và phạm vi công khám, không chèn khám đầu giả. Migration 040 nhóm các pha theo `procedure_execution_id`. Không dùng `primary_employee_id` của buổi để phân bổ theo thủ thuật.

**[Rà liên kết ngày 23/12](../../../Docs/process/evidence/oc07-data-flow-2026-12-23.md).** Schema thử 001–062 có 33 bảng. Khóa ngoại nguồn chuyển ca hiện chỉ bảo đảm cùng người. Kiểm thêm cùng đợt và điều kiện chuyển tại lệnh nhận. Đối chiếu cặp tài khoản và nhân viên tại lúc ghi, không suy lịch sử từ liên kết hiện tại. Đối chiếu ID tài nguyên theo loại và từng mục JSON với phiên bản. Cấm trùng PLANNED và ACTUAL không xét chủ có thể chặn chuyển trạng thái của chính lượt. Kiểm xung đột khác chủ khi giữ khóa và tải giám sát riêng từ bước chạy máy.

**Điểm chưa khớp với đích.** Điều kiện đợt đang chạy phải có gói ở 030 cần đối chiếu với Q98 khi dùng danh sách riêng. Bước cần nối được với mục có thật trên phiên bản đã ký. Không dùng một chẩn đoán hiện hành thay dữ liệu loại chính theo lượt. Phạm vi bác sĩ trực tiếp, kiêm Hồ sơ, quyền chế độ và hướng dẫn chưa được bao phủ bởi các API cũ. Chưa quyết định DDL mới.

**Triển khai 3.5 và 5.23.** Q98 cho phép ký danh sách riêng với gói trống. Chỉ định lưu nguồn mẫu khi dùng và giữ lại bản đã ký qua vòng đời mẫu. Migration 085 giữ yêu cầu tổng buổi và lưu phiên bản chỉ định cho công đoạn mới sau khi kiểm mục, thủ thuật và phiên bản thủ thuật theo phiên điều trị. Các dòng cũ chưa có liên kết xác minh giữ phiên bản trống. [Bằng chứng](../../../Docs/process/evidence/oc07-clinical-decisions-and-template-history.md).

**Triển khai 2.25 và 4.36.** Migration 086 thêm giới hạn tùy chọn cho số mục thủ thuật theo phiên bản chính sách. Tách giới hạn số mục khỏi số lần thực hiện và số buổi. Chỉ định lưu riêng nguồn mẫu và snapshot mã kèm. Khi ký phạm vi lượt, giữ bản đứng trước làm nguồn để đối chiếu lần kế. Khi ký đến hết đợt, bản ký mới trở thành nguồn cho phần còn lại. [Bằng chứng](../../../Docs/process/evidence/oc07-template-publishing-and-signing.md).

**Rà UX 2.25 và 4.36.** Bàn khám đối chiếu kết quả và liệu trình song song khi đủ rộng. Hộp thoại xác nhận trình bày đúng người bệnh, mã chính/kèm, số buổi, thứ tự thủ thuật, thời lượng dự kiến, chế độ thực hiện và hệ quả của phạm vi được ký. Hiện phạm vi cạnh nút ký. Chặn thêm từng mục khi đủ giới hạn, cho thay thủ thuật tại cùng vị trí và giữ nguyên toàn bộ nội dung nếu mẫu vượt giới hạn để bác sĩ tự đối chiếu. Kiểm phía máy chủ vẫn có hiệu lực. So sánh mẫu từ các phiên bản thực lưu. Mô tả đệm chuyển thủ thuật và vệ sinh cuối lượt theo cách bộ lập lịch đang tính.

**Thứ tự migration**. Sau 001 → 010 → 020 → 030 → 031 → 040 đã có 060_workstations → 061_web_configuration → 062_visit_assignments → 063_browser_access → 064_system_admin. Bỏ đề xuất cũ gán lại 062 và 063. Bản thử 5.3 nối tiếp 065–092, kết thúc tại 092_record_period_files. [Manifest dùng chung](../../../scripts/web-migrations.mjs) kiểm tên, thứ tự và nội dung của 39 tệp. Cài mới kiểm điều kiện 001 và khởi tạo 010 qua initializeCatalog. Nâng cấp từ 040 chỉ áp dụng 060–092 trong một giao dịch. Đích thử có 54 bảng. [Kiểm hoàn tác và phục hồi](../../../Docs/process/evidence/oc07-53-upgrade-restore.md) trên dữ liệu giả trước khi duyệt G3. Không phụ thuộc seed 050. Giữ 26 bảng làm mốc so trước nâng cấp. Dự kiến 28 bảng ở v0.1 đã hết hiệu lực. Kiểm trên bản sao cả đường mới và nâng cấp, số dòng, FK, phiên bản, dữ liệu thiếu nguồn, quyền SQL, manifest cài và phục hồi. Hủy phiên cũ, không chạy lại thu hẹp vai trò 020. Không tự cấp quyền hoặc tự bật định mức mới cho dữ liệu cũ chưa đối chiếu.

**Phạm vi API đã nối cục bộ ngày 22/12/2026.** [Kịch bản và hợp đồng đã kiểm](../../../Docs/process/evidence/oc07-clinical-flow-2026-12-22.md) dùng đường dẫn theo lượt và liệu trình bên dưới, kèm `GET /flow`, `GET /flow/:visitId` và `POST /flow` cho các thao tác chưa có đường dẫn riêng. Mọi lệnh ghi đi qua phiên máy chủ, khóa chống lặp và cùng giao dịch. Giao việc chưa bắt đầu khám. Trả căn cứ kết thúc chỉ mở việc cho bác sĩ ký, không mở lại điều trị. Phần 062 thêm `course_record_queries` do clinical-operations ghi, khóa ngoại cặp lượt và liệu trình. Bàn giao Hồ sơ thay người nhận, giữ nguyên yêu cầu và câu trả lời. Khi có yêu cầu đã trả lời, xác nhận hồ sơ dùng đúng mã yêu cầu và phiên bản phân công. Khi không có yêu cầu, dùng `POST /courses/:id/complete-record`. POS-15-S4 cho phép chọn xác nhận gộp nếu người được giao có cả hai quyền. Sau khi chỉ hoàn thiện, dùng lệnh ra viện riêng. Các đường dẫn còn lại trong bảng vẫn là đích thiết kế cho tới khi có bằng chứng.

**Ngoại lệ và pha điều trị qua web · 22/12/2026.** [Bằng chứng POS-09/13/14/29](../../../Docs/process/evidence/oc07-treatment-exceptions-2026-12-22.md). Bảng `patient_day_limits` của clinical-operations ở 062 ghi xác nhận tăng tổng trong ngày, gồm lần đầu. Khóa ngoại cặp bệnh nhân và lượt. Lưu tài khoản ký, nhân viên liên kết, giờ, ngày Việt Nam và lý do. Runtime chỉ đọc và thêm. Mỗi lượt làm căn cứ tăng tổng một lần. Khóa bệnh nhân trước khi xác nhận hoặc bắt đầu. Đếm lượt phân biệt có `actual_started_at` trong ngày, gồm lượt dừng hẳn. Chốt tiến độ đợt theo quyết định tính hoặc bảo lưu sau vệ sinh. Xác nhận vượt phải còn khớp lượt, đợt, phiên bản, số đã làm và tổng duyệt.

| Lệnh đã nối cục bộ | Phạm vi |
|---|---|
| `APPROVE_DAY` | Bác sĩ ký chỉ định còn đủ điều kiện, ngày hiện tại và lượt đang chờ. Không cấp suất theo mã bệnh. |
| `ACK_OVERRUN`, `INTERRUPT` | Hai quyền độc lập tại Điều phối trong 060. Cần lý do. Không suy từ quyền ghi thay. |
| `BED_CONTACT`, `HANDOFF` | Người chính ghi nhận tiếp xúc sớm nếu có. Điều phối chỉ bàn giao pha đang thực hiện cho người đủ điều kiện. Giữ các đoạn thực tế. |
| `SIGN_ORDER` với `runWithDirect` | Hai mục đúng chiều, một DIRECT nằm trong MACHINE_RUN. Đối chiếu loại chính và phiên bản quy tắc, gói, chính sách. Máy chủ quyết định có thể kiêm nhiệm. Xem [2.30](../../../Docs/requirements/oc07-catalog.md#chồng-thủ-thuật). Việc cần bác sĩ trực tiếp có kiểm riêng ở POS-19-S5. |
| `GET /flow` ở Điều phối | Phân biệt đang chờ hướng dẫn (`guiding`) và đã hoàn tất (`guidanceDone`) trên lượt để tránh giao lại. Trả khoảng liên tục dự kiến theo gói khả thi và mốc nhận, phút tối thiểu còn thiếu đối với trường hợp quá dài. So mục tiêu mềm sau ưu tiên hàng chờ và nhân sự. Không ghi lịch thử hoặc dùng kết quả này thay kiểm lúc phân công. |

**Hồ sơ · 7.17 và 7.19.** Trên `/worklist`, trang MedicalRecords ghép danh sách được giao với CourseRecord. Trước khi hiện nút hoàn thiện hoặc ghi ra viện, kiểm cùng điều kiện việc mở như khi ghi. Bản xem trước không giữ khóa. Máy chủ khóa lại và kiểm phiên bản, người nhận, quyền và các việc đang mở trong giao dịch. Tách quyền đọc chi tiết, hoàn thiện và ghi ra viện.

Migration 081 sau 080 lưu từng lần sửa EXE-11 sau hoàn thiện trong `course_execution_reviews` của clinical-operations. Nối lượt nguồn và lượt giữ việc Hồ sơ bằng cùng mã đợt. Nếu đợt đã ra viện, chỉ giao lại việc kiểm cho người phụ trách cuối. Tăng phiên bản khi có thêm thay đổi. Giữ nguyên quyết định, mốc hoàn thiện, ra viện, tài nguyên và số buổi. Lệnh cũ vẫn đánh dấu ngày đã xuất cần xuất lại trong cùng giao dịch.

`GET /flow/:visitId` bổ sung `workOpen` và `recordHistory` cho người được giao Hồ sơ. Từng thay đổi có căn cứ, thời điểm, người sửa, giờ và nhân viên trước/sau. `POST /courses/:id/review-execution` dùng `REVIEW_EXECUTION` kèm mã và phiên bản lượt, mã đợt, mã và phiên bản phân công, mã thay đổi, xác nhận rõ, thông tin phiên và khóa chống lặp hiện hành. Xác nhận cần quyền xem và hoàn thiện. Giấy và thực hiện được kiểm độc lập. Đợt đã ra viện chỉ rời hàng chờ khi đã kiểm hết cả hai. Ghi nhật ký trong giao dịch, phát SSE sau commit. Xem [bằng chứng và giới hạn G2](../../../Docs/process/evidence/oc07-record-recheck.md).

**Kết thúc sớm và giấy kết thúc · 7.34.** Bác sĩ phụ trách đóng đợt đã hết việc trực tiếp. Điều phối phải được chọn riêng quyền `CLOSE_WITH_PAPER` hoặc `CORRECT_CLOSURE_PAPER` trong mẫu, kèm `READ_DETAIL`. Tra theo đúng mã bệnh nhân, xem số đợt và ngày bắt đầu trước khi chọn. Migration 080 ghi nguồn, hình thức, lý do, bác sĩ, ngày ký, người nhập, giờ nhập và nơi chuyển tùy chọn. Giấy đã lưu có phiên bản và căn cứ đính chính. Hồ sơ được giao có thể yêu cầu sửa và kiểm phần sửa. Chờ sửa hoặc chờ kiểm chặn hoàn thiện và ra viện. Sửa sau ra viện giao lại việc kiểm cho người phụ trách cuối, giữ các mốc và người ghi ban đầu. Hồ sơ cũ chưa có bản giấy có cấu trúc tiếp tục đọc từ căn cứ đã lưu. [Bằng chứng 7.34](../../../Docs/process/evidence/oc07-closure-paper.md)

**Hợp đồng dự kiến** theo [Backend LLD](../../../Docs/architecture/03-backend-lld.md). Dùng lại API hiện có cho đăng nhập, tiếp nhận, khám, điều phối, thực hiện, đính chính, báo cáo. Dưới `/api/v1` bổ sung nếu còn thiếu sau đối chiếu OpenAPI tại G3.

| Đường dẫn đề xuất | Điều kiện và kết quả quan sát |
|---|---|
| `POST /auth/active-role` | Chỉ vai trò đã cấp, cấp phiên mới, vô hiệu phiên cũ và đóng stream cũ |
| `POST /flow/completion-exit`, `GET /flow/completion-exit/:id`, `POST /flow/completion-exit/:id/confirm` | POS-14-S1 và LAN-03-S4. Trên sáu vị trí, tên người trực mở menu tài khoản và Đăng xuất là nút riêng duy nhất ở đầu trang. Chỉ KTV có bước hợp lệ của lượt đang chọn mới có thêm lựa chọn xác nhận trong hộp thoại rời máy. Chỉ đăng xuất không gọi API hoàn tất. Chuẩn bị lệnh hoàn tất đúng công đoạn và khóa riêng phiên đang rời máy. Khi xác nhận, ghi công đoạn, biên nhận và thu hồi phiên trong cùng giao dịch. Sau khi đăng nhập lại, người ban đầu xem trạng thái tối thiểu và chỉ gửi lại nội dung đã lưu bằng đúng khóa khi chưa ghi. |
| `GET /flow/:visitId`, `POST /flow` với `PROXY_COMPLETE` | POS-14-S2. Tại Bảng điều phối, quyền ghi thay mở chi tiết công đoạn với người thực hiện, phiên bản và mốc thời gian hiện hành. Lệnh ghi kiểm quyền, người được giao, thời gian và trạng thái dưới khóa. Giờ thực tế, người thao tác, nguồn và lý do được lưu cùng biên nhận. |
| `GET /worklist` | Máy chủ tự xác định phạm vi theo phiên. Trả các ID được phép, nhãn đối chiếu, trạng thái, version, bước tiếp theo và lý do đang chờ |
| `GET /shift/current`, `POST /shift/current` | Giờ ca và giờ cá nhân. MY_HOURS theo nhân viên liên kết. OVERTIME chỉ Điều phối và riêng ca hiện hành. Lưu mốc cũ và mới, giữ cổng tạm dừng. Bảng employee_work_windows thuộc resources-catalog trong 061, một khoảng cho mỗi nhân viên và ca, chống chồng, không sửa trạng thái đi làm |
| `GET /referrals`, `POST /visits/:id/referrals` | Điều phối xem tải và giao Hướng dẫn. Người nhận bắt đầu, hoàn tất. Hồ sơ có quyền hoàn thiện chỉ bàn giao việc của mình cho người đủ quyền. Bảng visit_work_assignments thuộc clinical-operations trong 062, giữ phân công trước, chỉ một người nhận còn hiệu lực theo lượt và vị trí |
| `POST /visits/:id/assign-examiner`, `POST /visits/:id/confirm-order` | Máy chủ tự ghép khi chuyển khám, can thiệp phân công cần quyền Điều phối. Bác sĩ ký bản hiện hành, Tiếp nhận chỉ đối chiếu bản còn hiệu lực. Trả đúng ID lượt và trạng thái kế tiếp |
| `POST /courses/:id/issues`, `.../issues/:issueId/resubmit`, `.../issues/:issueId/verify` | Người kiểm hồ sơ trả hoặc duyệt. Người có quyền với nghiệp vụ nguồn bổ sung rồi gửi lại. Trả trạng thái và version mới |
| `POST /courses/:id/complete-record` hoặc `POST /courses/:id/issues/:queryId/verify` | Người được giao có COMPLETE_RECORD xác nhận hồ sơ đủ điều kiện. Chỉ gửi `discharge: true` khi người dùng chọn xác nhận gộp và có thêm RECORD_DISCHARGE. Hai mốc cùng người nhập và cùng thời điểm, lưu cùng trạng thái đóng phân công, nhật ký và biên nhận chống lặp. |
| `POST /courses/:id/discharge` | Người được giao có RECORD_DISCHARGE ghi theo quyết định chuyên môn đã đối chiếu sau khi hoàn thiện và đóng đợt. Chặn khi hồ sơ chưa hoàn thiện, còn việc, sai phiên bản hoặc sai người được giao. |
| `POST /visits/:id/measurement`, `.../drafts`, `.../reviews/:requestId/decide` | Người đo, hỗ trợ nháp hoặc bác sĩ đúng quyền. Trả nhóm chờ và điều kiện chưa đạt, kiểm cùng lượt, căn cứ và phiên bản |
| `POST /patients/lookup`, `/patients/duplicate-review` | Tìm và đối chiếu, kiểm quyền quầy và phiên bản khi quét, không gửi QR thô hoặc tự mở lượt. Nhóm `/patient-images/*` chỉ được ghép trong thử nghiệm cô lập với ảnh giả. |
| `GET /courses/follow-up`, `POST /courses/:id/close` | Tách quyền xem danh sách khỏi kết thúc theo bác sĩ hoặc ghi nhận giấy. Trả trạng thái theo đợt |
| `POST /settings/workflow`, `/prices/preview`, `/prices/confirm` | Chỉ quản lý, phiên bản và phạm vi xem trước phải còn khớp khi ghi. Tách điền giá và đính chính |
| `GET /reports/overview`, `/reports/services`, `POST /reports/services/export`, `.../saved` | Một snapshot kèm giờ chốt. Xác minh quyền cả khi tải và xác nhận lưu theo kỳ và revision. Không lẫn với luồng Excel vận hành |
| SSE hiện có | Chỉ báo cần cập nhật cho phiên được phép, không kèm dữ liệu bệnh nhân. Tải lại danh sách và chi tiết theo quyền, đồng bộ toàn phần sau đứt luồng, không phụ thuộc đã nhận đủ mọi sự kiện |

- Use case của module ghi sở hữu một `PgUnitOfWork.run`. Truyền cùng `TransactionContext` qua các port, mỗi kho có `RepositoryScope<T>` riêng. Xác minh máy, phiên và quyền hiện tại, khóa và kiểm lại liên kết người với công việc, kỳ phục hồi và phiên bản. Tuân thủ thứ tự khóa của LLD. Cùng khóa liệu trình trước khi sửa hồ sơ hoặc ghi ra viện để ngăn cạnh tranh giữa trả và duyệt. Kiểm tải monitor trên dòng nhân viên, chống chồng bằng EXCLUDE tại `resource_reservations`. Ghi nghiệp vụ, audit và kết quả chống lặp cùng giao dịch, phát thay đổi sau commit.
- Ghi nghiệp vụ dùng `Idempotency-Key`, `expectedRecoveryEpoch`, `expectedVersion` và `configVersion` khi áp dụng. Cùng kỳ, người, key, endpoint và nội dung thì trả kết quả cũ sau khi kiểm lại phạm vi, kể cả khi phiên bản đối tượng đã tăng vì chính lệnh đó. Cấm lộ kết quả sau bàn giao. Khác nội dung trả 409. Tranh chấp dùng khóa duy nhất và đọc lại sau rollback. Giữ quy tắc retry toàn giao dịch ở LLD. Đổi người, login, mật khẩu và bí mật không lưu vào kho chống lặp.
- 401 yêu cầu đăng nhập lại, 403 xóa dữ liệu ngoài quyền, 409 hiển thị bản mới và phần cần đối chiếu, 422 chỉ rõ trường sai, 503 khóa ghi và cho thử kết nối. Khi mất Internet, che nội dung và giữ nháp trong bộ nhớ cho đúng phiên. Kết nối lại kiểm danh tính và kỳ, tải lại lượt rồi mới cho thao tác. Nếu chưa rõ kết quả thì đối chiếu trên máy chủ, chỉ người có quyền mới được gửi lại đúng mã cũ. Không xếp lệnh ngoại tuyến. Khi mất cả nháp, đối chiếu lịch sử trước khi lập lệnh khác.

**Bốn luồng cần thử cạnh tranh**

- Ghép bàn dùng cùng cơ chế giữ chỗ hữu hạn cho bàn và nhân viên. Rà lại quyền nhận khám, lịch và đệm trước khi chuyển sang ACTUAL. Không có cặp thì giữ chờ. Khi phân giường, kiểm cả lượt đang chờ đo và trạng thái hiện tại tại commit. Đổi chính sách làm mất hiệu lực kế hoạch cũ. Tại bước đầu khóa theo bệnh nhân và ngày địa phương để hai ca hoặc mã khác nhau không cùng tiêu suất cuối.
- Khóa phiên bản yêu cầu khi bác sĩ quyết định. Với một lần gửi hai kết quả, kiểm từng quyền và ghi nguyên tử. Một quyền chỉ gửi riêng phần cho phép. Bác sĩ xử lý đồng thời phải tải lại sau xung đột. Khóa chung đợt khi sửa, trả và xác nhận ra viện. Kỹ thuật viên xác nhận kèm đăng xuất chỉ thu hồi phiên gửi thành công trong giao dịch ghi công đoạn. Ngay khi bắt đầu, trình duyệt che nội dung, xóa nháp và yêu cầu đăng nhập cho phiên tiếp theo. Phiên đã chuẩn bị chỉ được xác nhận đúng mã hoặc đăng xuất. Trình duyệt giữ mã ngẫu nhiên để đối chiếu. Máy chủ gắn bản chuẩn bị với tài khoản, mã nhân viên và kỳ phục hồi, bỏ nội dung sau ghi thành công và từ chối dùng sau hạn 24 giờ.
- Khi hoàn tất, use case lâm sàng chuyển dữ kiện duy nhất qua cổng báo cáo trong cùng giao dịch. Thiếu giá ghi trạng thái thiếu, không cản điều trị. Cấu hình chọn theo giờ bắt đầu thật, kỳ báo cáo thủ thuật theo hoàn thành. Giá trị dùng số nguyên đồng, chia trước lọc. Khi điền hoặc sửa giá, so lại tập ID, phiên bản và số tiền với bản xem trước, khác trả 409. Ghi lịch sử và tăng revision từng kỳ giao nhau có thay đổi trong cùng lệnh, không sửa tệp đã giao. Xem [quy tắc tính](specs/position-based-visit-workflow/spec.md).
- Khi tắt tính năng, kiểm trên máy chủ lúc nhận công việc mới và trước trả dữ liệu. Chỉ cho hoàn tất đối tượng có bằng chứng đã mở trước mốc tắt và còn quyền. Giữ căn cứ toàn thời gian. Thu hồi quyền ưu tiên hơn hoàn tất việc cũ. Phiên chỉ mở màn hình chưa tạo việc. Lệnh đã commit trước khi tắt vẫn được đối chiếu khi mất phản hồi. Theo 1.16A, tắt chức năng khi tệp thuộc chức năng đó đang sinh thì hủy giao, giữ nhắc hiện có và không đánh dấu đã lưu. Không áp công tắc giá trị cho báo cáo vận hành.

**Mở rộng theo luồng web · POS-25–31**

- resources-catalog quản lý mã loại bền, một bản mẫu đang dùng theo loại, tham chiếu mã, gói, pha được phép, giới hạn số kỹ thuật, cấu hình phân việc cuối đợt. clinical-operations chụp lại nội dung bác sĩ ký, ngày gốc và kết quả đánh giá từng mốc. Không suy mã sang loại bằng so khớp tên. Dữ liệu cũ thiếu ánh xạ phải được đối chiếu. Không sửa migration đã chạy.
- [Danh mục OC-07](../../../Docs/requirements/oc07-catalog.md) do resources-catalog ghi sau 064. Khóa ngoại từ bệnh chi tiết tới nhóm, từ từng phiên bản mẫu tới nhóm và danh mục được chọn. Phòng có mã bền liên kết với beds.room_zone hiện hữu. Giữ mã cũ khi nâng cấp. Thao tác quản lý chỉ cấp cho OWNER và ADMIN theo quyền hiện hành. Người chỉ xem không được ghi qua URL. Kiểm phiên và phiên bản, nhật ký và chống lặp cùng giao dịch, sự kiện sau commit. Xóa dữ liệu thử kiểm cả môi trường máy chủ và khóa ngoại. Phần thử không mở quyền xóa ở môi trường thật.
- W2. resources-catalog quản lý lịch làm việc theo tuần và ngoại lệ ngày nghỉ, lễ, mở bù theo ngày Việt Nam. Ngày đóng không nhận kế hoạch mới, không hủy việc thật. Xem trước ảnh hưởng, kiểm phiên bản và quyền khi lưu. clinical-operations giữ chính sách từng kỳ theo đợt. Chọn ngày lịch liên tiếp hoặc ngày có điều trị thực riêng biệt, khởi tạo 7. Xử lý phần lẻ khi đóng sớm, chạy bù khi mất mạng. Ngày vắng không tạo dịch vụ. Phân biệt giờ máy chủ với ngày nghiệp vụ Asia/Ho_Chi_Minh.
- POS-26-S4–S5 · 4.43. Migration 087 lưu riêng phiên bản lịch và chính sách kỳ trong giao dịch cập nhật cấu hình. Đợt dùng chính sách tại giờ bắt đầu. Kỳ tiếp nối dùng chính sách tại 00:00 ngày đầu kỳ theo giờ Việt Nam. Giữ ranh giới kỳ đã xuất, kể cả khi chạy bù. Thiếu bằng chứng phiên bản cũ thì dừng tính kỳ liên quan. [Kiểm thử và giới hạn nâng cấp](../../../Docs/process/evidence/oc07-calendar-period-versions.md).
- W3A. Tính ngày hiện tại trừ ngày xác nhận loại chính cộng một. Nhắc vào ngày 21 kể cả lễ, độc lập với kỳ. Dùng khóa duy nhất cho đợt, loại và mốc. Không suy đổi mã hoặc dừng việc thật. Bàn khám đọc mốc sớm nhất của loại chính có xác nhận trực tiếp trong cùng đợt. Cấu hình `categoryReviewDay` nằm trên phiên bản chính sách. 076 khởi tạo giá trị 21. Đọc lịch sử thiếu chứng cứ trả trạng thái cần đối chiếu.
- POS-11-S3. Phiên bản chính sách lưu `clinicalLimitMode` với ba giá trị `CATEGORY`, `PROCEDURE` và `BOTH`. Migration 077 khởi tạo `BOTH` theo cách áp dụng trước đó. Kiểm ở bước ký, gợi ý, phân giường và trước lần thực hiện mới. Nhắc rà nhóm theo ngày có căn cứ. Giới hạn số lần thủ thuật và thời gian dùng lại áp dụng trong chế độ thủ thuật hoặc kết hợp. INT-06 và kiểm thiếu lịch sử áp dụng ở cả ba chế độ.
- POS-10. 078 ghi một yêu cầu mở trên lượt trong `visit_order_verifications`, phân biệt quên sổ với phiếu ngoài. Tiếp nhận nhập nguồn và gửi. Bác sĩ có quyền xác minh có thể cùng mở yêu cầu. Chỉ kết quả đúng phiên bản được ghi. Quên sổ dùng lại đúng bản còn hiệu lực sau khi đọc lại điều kiện. Xác nhận theo phiếu ngoài cần đã đối chiếu phiếu gốc và có quyền ký. Chuyển khám giữ nguyên lượt và lịch sử khám đầu, xếp bàn và ghi thời gian qua luồng khám thực tế. Phiếu chỉ lưu căn cứ bằng văn bản.
- POS-16. Chỉ mẫu Tiếp nhận được chọn thủ công `TRACK_OPEN_COURSES` và đã gán cho tài khoản mới được đọc. Tái dùng thu hồi JWT, refresh token và SSE khi sửa mẫu. Danh sách lấy đợt đang mở, tính mốc theo ngày Việt Nam. Đợt đã làm dùng giờ bắt đầu buổi thật gần nhất, kể cả bảo lưu và dữ liệu nhập bù. Đợt chưa làm dùng mốc ký chỉ định đầu tiên có căn cứ của chính đợt. Lọc theo ngày mốc tính cả hai đầu, phân trang theo ngày và ID đợt từ cũ đến mới.
- POS-11-S2 và POS-12. Bác sĩ phụ trách có thể ký chung nếu đủ quyền hoặc gửi bản chỉ định cần duyệt. 077 lưu mỗi lần gửi trong `visit_clinical_reviews` với lượt, người gửi, nội dung, dấu phiên bản lịch sử và hai phần quyết định. Quyền, căn cứ, lý do và người duyệt kiểm riêng cho từng phần. Hàng duyệt chỉ chiếu phần đang chờ mà người xem có quyền. Cùng phiên bản chỉ một lệnh được ghi. Trả hoặc từ chối tạm dừng yêu cầu. Gửi lại cần căn cứ mới và giữ phần đã đạt nếu bản đã thẩm định còn khớp. Bác sĩ phụ trách ký bản đầy đủ đã duyệt, chuyển lượt sang chờ phân giường trong cùng giao dịch. Với kết quả từ chối, bộ phận có quyền ghi nhận ra về sau khi khám đã kết thúc và người bệnh thực sự rời quầy.
- W4B. Lưu riêng xác nhận đã đo, người, thời gian và hai trị số có thể trống. W6B kiểm quyền ghi thay, liên kết và bằng chứng tại commit, chống ghi hai lần khi nhân viên thật đồng thời xác nhận.
- W9. Trả các trường nguồn theo quyền, ID người, lượt, ngày và revision cho quầy. Chỉ ghi clipboard khi người dùng bấm, dự phòng chọn văn bản thủ công. Tách lệnh xác nhận đã nhập sau đối chiếu, kiểm phiên bản và lưu người, giờ, ID. Không ghi nội dung đã chép vào log hoặc gửi trực tiếp sang hệ thống khác. Đính chính tạo nhắc đối chiếu lại.
- 4.44. Nhận diện từng mục theo người bệnh, đợt, lượt, ngày, ID lần phát sinh và trường. Tăng phiên bản riêng mục bị sửa, kể cả khi xóa giá trị. Đọc lại quyền, liên kết và phiên bản trước khi trả biên nhận gửi lặp. Kiểm người Hướng dẫn trên lần giao gần nhất và đối chiếu giờ theo đoạn làm việc của người thực hiện sau bàn giao. Ghi thay không tạo xác nhận W9. [Phạm vi và kiểm thử](../../../Docs/process/evidence/oc07-legacy-entry.md).
- W9 và POS-26-S3. Dùng chính sách web mặc định trong composeWebAccess. Không cấp tự động. Mỗi trường kiểm quyền theo tài khoản ở vị trí Hồ sơ đang hoạt động và giới hạn mẫu, khớp duy nhất một phân công Hồ sơ còn hiệu lực của người bệnh và đợt. Khóa khi ghi, đọc lại khi phát tệp. Xem kỳ không tải nội dung tệp. Phát Excel nội bộ theo phiên bản, tải lại bằng mã tệp trong cùng phiên và kiểm SHA-256. Chưa có đầu nhận nên từ chối xác nhận lưu từ trình duyệt. [Quyền W9, tệp kỳ và đo báo cáo](../../../Docs/process/evidence/oc07-w9-delivery.md).
- POS-26-S3. Tách bản mới nhất và bản có biên nhận của kỳ khỏi bản có thể tải lại của chính phiên. Chỉ đọc siêu dữ liệu theo phiên nếu có quyền tải. Kiểm lại người bệnh, đợt, phân công, người dùng, phiên, mốc phục hồi và phiên bản kỳ trước khi cấp tệp.
- POS-18-S4 và POS-26-S2/S3. Khi đang đối chiếu lại sau thay đổi, không dùng trường hoặc tệp của bản đọc cũ. Web từ chối phát trùng cùng nội dung trong một phiên ở cả bước mở và bước giữ khóa. Giữ đường gửi lại cùng khóa. Nếu đã có bản hiện hành thì trả thêm mã bản khác nội dung liền trước của cùng phiên, người, đợt, kỳ và mốc phục hồi cho người được phép tải. Tải qua lệnh cũ, không lấy nội dung Excel khi liệt kê.
- POS-02-S3, POS-10-S1 và POS-13-S5. Kiểm chung căn cứ dùng lại khi so sổ, mở lượt và bác sĩ xác minh. Quyền yêu cầu xác minh không mở nội dung chỉ định cũ. Xác nhận vượt tổng là điều kiện riêng của lượt. Khi ghi vẫn khóa và kiểm lại dữ liệu hiện hành. [Hồi quy liên trạm](../../../Docs/process/evidence/oc07-seven-modules-review.md).
- 5.26. Dùng chung nguồn lần thực hiện của Báo cáo ngày và đính chính có hiệu lực. Lưu biên nhận W9 ở `legacy_entry_receipts` cùng giao dịch với nhật ký và chống lặp. Bổ sung dịch vụ thật vào kỳ đã lưu không tự dịch ranh giới. Chuyển ngày chỉ nhắc các trường đã xác nhận ở ngày cũ, ngày mới đối chiếu riêng. [Migration 089 và kiểm PostgreSQL](../../../Docs/process/evidence/oc07-period-reconciliation.md).
- 6.22. Hai lệnh POST `/api/v1/legacy-entry/fields` và `/api/v1/legacy-entry/confirm` tách đọc khỏi xác nhận. Định danh trong thân yêu cầu. Dùng phiên tại trạm, kiểm quyền đối tượng và trường trên máy chủ, mặc định từ chối. Ghi bắt buộc khóa chống lặp, đã đối chiếu và đúng phiên bản. Phát thông báo sau khi giao dịch thành công. [Phạm vi thử và điều kiện mở dùng](../../../Docs/process/evidence/oc07-field-api.md).
- clinical-operations quản lý lịch sử ngày, lượt hướng dẫn và trạng thái, đợt, điều kiện xuất. identity-audit-reporting lập phiên bản xuất theo đợt + từ ngày + đến ngày + phiên bản dữ liệu qua port đọc phạm vi được phép. Kiểm quyền khi tạo và khi tải. Sửa nguồn đánh dấu cả kỳ cũ và mới, xác nhận bản cũ không được xóa nhắc. Phân biệt kỳ này với Excel giá trị và Excel thực hiện. Không ghi trạng thái nhận ngoài nếu chỉ có tệp.
- POS-26-S1–S3 · 4.37. Đọc theo người bệnh và đợt đến mốc đối chiếu, giữ ranh giới kỳ đã xuất. Nhận diện phiên bản từ dữ liệu kỳ và lần đính chính gần nhất có ảnh hưởng trong cùng lần phục hồi. Tạo tệp và xác nhận lưu là hai thao tác riêng. Kiểm lại quyền, phiên, nội dung và bằng chứng lưu trước khi chốt. Tải lại không thay đổi trạng thái. [Kiểm thử và ranh giới tích hợp](../../../Docs/process/evidence/oc07-record-period-exports.md).
- POS-26-S2/S3 · Thử 5.24 và 6.21. Miền báo cáo quản lý hai bảng chỉ ghi thêm của migration 092. Tách phiên bản tệp theo người bệnh, đợt, kỳ phục hồi, mốc bắt đầu và chính sách khỏi biên nhận theo tệp. Các thao tác POST `/api/v1/record-periods/{list,issue,download,confirm}` kiểm trạm, phiên, CSRF, vị trí, quyền riêng và đợt. Lúc tạo kiểm cả quyền tải, khi ghi kiểm lại trong giao dịch. Nếu máy chủ chưa có chính sách cấp quyền, từ chối. Không dùng thao tác tải để tự xác nhận đã lưu. [Kết quả và giới hạn](../../../Docs/process/evidence/oc07-period-persistence.md).
- Lệnh dự kiến gồm cập nhật mẫu, ghi đánh giá, giao và hoàn thành hướng dẫn, xem khoảng trống, tạo và xác nhận bản xuất. Dùng hợp đồng lệnh, quyền, kiểm tra phiên bản và chống ghi lặp ở trên. Đổi phòng riêng kiểm người thay đủ quyền, giao việc còn mở cùng giao dịch. Việc nhìn thấy một hồ sơ không cấp quyền ký.
- Với W7A chỉ cho phép kết hợp khi cấu hình đúng cặp pha và bác sĩ cho phép theo chỉ định. Mặc định tuần tự. Một khoảng giữ giường cho mỗi đoạn chiếm liên tục của cùng lượt, từng pha giữ người và máy thật. Không nới EXCLUDE. Nếu đổi giường, kiểm đủ chuyển giao và vệ sinh trên giường cũ. Lưu giờ thực riêng, không dịch chuyển khi dồn lịch. Kiểm bảng giá máy theo lần dùng thật. Bản đã gồm giá máy không cộng lần hai. Làm rõ quyền nhận phân bổ máy ở G2 trước khi tính.
- POS-29-S3 dùng quyền ký, phân công và xác nhận sạch theo đúng vị trí. Sau bổ sung, chờ công đoạn thật và các pha còn lại của cùng lần thực hiện. Kiểm lại giờ cá nhân, máy, giường, đệm và phiên bản chỉ định trước khi giao. Giữ đoạn chiếm giường cũ tới khi xác nhận sạch. Chỉ đóng và đếm một lần ở giường cuối.
- POS-32 · Hiệu năng. Chọn phiên có giờ kết thúc gốc hoặc đính chính nằm trong ngày Việt Nam, rồi gom đủ pha trước khi lọc theo giờ cuối và nhân viên. Phân trang đợt trước khi tra chẩn đoán và người ghi. Giữ nguyên mốc ngày và thứ tự có mã đợt để phân biệt cùng giờ. [Quyền W9, tệp kỳ và đo báo cáo](../../../Docs/process/evidence/oc07-w9-delivery.md).
- POS-32 dùng chung nguồn tham gia đã đính chính, gộp theo phiên và lần thực hiện trước phân trang. Lọc nhân viên để chọn lần làm, giữ các đoạn giờ từng người. Báo cáo ra viện dùng một dòng mỗi đợt đã hoàn thiện, lấy ngày ra viện nếu có, nếu chưa có thì lấy ngày hoàn thiện. Mở chi tiết theo đúng mã đợt. Cùng quyền báo cáo ngày, kiểm lại phiên và quyền ngay trước phát tệp, giữ nhật ký và dấu kiểm tệp.

#### Bổ sung Điều phối và W7A sau BRD

- **Phạm vi.** [Quyết định của chủ dự án](../../../Docs/process/records.md#oc07-dispatch-20261223) và [bảng truy vết](../../../Docs/requirements/oc07-dispatch-review.md). Hàng chờ dùng snapshot nhất quán, năm nhóm không giao nhau, trạng thái hướng dẫn kèm theo. Xếp ngay là tập con của chờ phân. Dữ liệu dự kiến không xuất hiện trong danh sách đã giữ.
- **ĐP02A.** Máy chủ dựng lại nhóm tức thời từ phiên bản danh sách, lượt, lịch, cấu hình, nhiệm vụ hướng dẫn và chỉ định. Ràng buộc mã phương án với đúng thành viên, vị trí và người theo pha. Khi ghi, khóa cùng thứ tự, tính lại toàn nhóm và kiểm quyền, giờ, xác nhận đo, giường, máy, tải và căn cứ kết hợp. Nếu lệch thì từ chối cả nhóm, tải phương án mới và người trực duyệt lại. Ghi thành công một lần cùng nhật ký, chống lặp, thông báo sau commit. Không cho trình duyệt bỏ riêng một thành viên.
- **ĐP04B.** Chỉ vị trí Điều phối có quyền đổi chế độ riêng mới được đổi Gợi ý/Tự động toàn cơ sở. Phân biệt với quyền duyệt phương án, thẩm quyền tiếp tục Auto sau sự cố và đối chiếu sau phục hồi. Kiểm lại khi ghi, chống hai trạm ghi đè cùng phiên bản, lưu trước/sau và báo các phiên còn quyền. Không suy quyền từ tài khoản cũ.
  - `DISPATCH_MODE` và `RESUME_AUTO` là hai quyền cá nhân ở vị trí Điều phối, còn `ALLOCATE` cho phép duyệt cả nhóm hoặc duyệt riêng lượt đầu đủ điều kiện trong nhóm ngay bằng `singleVisit`. Máy chủ đối chiếu phiên bản và dấu của cả nhóm dưới khóa, tự lấy phân công, kiểm ưu tiên, lưu đúng lượt. Không có trường này thì duyệt cả nhóm như cũ. Khi kín giường, `releaseForecast` chỉ phục vụ bảng đọc, tính trên bản sao mốc trả, pha và tài nguyên đến hết ca. Không đưa vào dấu phương án, khe, giữ giường, tự động hoặc phân tay. `POST /api/v1/flow/manual-preview` chỉ tính thử, không giữ giường. Lệnh `MANUAL` ràng buộc lựa chọn, phiên bản, mã phương án và lý do. Kiểm người, giường, máy, ưu tiên, đo và hướng dẫn lần nữa dưới khóa. Mọi trường hợp chỉ phân phần bắt đầu được ngay.
  - Máy chủ web local giữ một khóa PostgreSQL theo bộ dữ liệu cho Auto và nhắc việc. Đóng trình duyệt không dừng hai tác vụ. Thay đổi đã ghi mới đánh thức bộ xếp lịch. Thông báo đến hạn chỉ yêu cầu đọc lại theo quyền. Mất khóa dừng tác vụ, giữ việc thật và yêu cầu đối chiếu. Tắt bình thường chờ giao dịch đã bắt đầu ghi kết thúc. [Kiểm thử](../../../Docs/process/evidence/oc07-dispatch-actions.md).
- **ĐP06B.** Đánh giá từng khoảng giao nhau đủ tài nguyên, cùng điều kiện với xếp thật, gồm cả khe ngắn có thể phục vụ. Phân biệt đủ phương án, đạt mục tiêu, chưa đủ dữ liệu và còn nhận mới. Không lấy một khoảng lớn nhất làm bằng chứng đã xét hết. Chỉ so mục tiêu mềm sau POS-19. Khi chồng, tính hợp khoảng giường và kiểm riêng từng khoảng của người, máy, đệm. Không rút ngắn giờ thật hoặc dùng dự báo để giữ chỗ.
- **POS-25 và POS-29.** resources-catalog sở hữu phiên bản cấu hình theo ID loại bệnh, cặp có hướng (thủ thuật nền + pha máy, thủ thuật chèn + pha trực tiếp), trạng thái cho phép, thời gian hiệu lực và người duyệt. Một cặp cùng phạm vi không được có hai bản hiệu lực chồng nhau. Dùng quyền quản lý và duyệt phù hợp, không thêm công tắc toàn cơ sở thứ bảy. Không tự cấp quyền theo tên chức danh. Không sửa migration đã chạy. Dữ liệu cũ thiếu ánh xạ chỉ được xét tuần tự khi chỉ định cho phép.
- **Hợp đồng giữa các miền.** clinical-operations đọc phiên bản qua cổng danh mục, lưu ID loại bệnh chính được xác nhận trên lượt, không hợp quyền từ loại kèm, cặp ID mục chỉ định, căn cứ bác sĩ và phiên bản đã duyệt theo lượt. Xét giao với chính sách và giới hạn gói hiện hành khi áp dụng. Dùng gói để chọn nhanh không tự cấp quyền chồng pha. Không dựa vào tên hoặc mã kèm. Kiểm tại ký, tính lịch, chốt và ngay trước khi thực hiện. Tắt hoặc thay phiên bản thì giữ lịch sử, đánh giá lại phần chưa bắt đầu. Chỉ cho chèn khi đã vào pha máy thực, đủ thời gian còn lại cho toàn pha và đệm, không xung đột việc trực tiếp, giám sát hoặc thu máy. Nếu không còn phù hợp thì báo lý do, giữ phần đang làm và xét lịch tuần tự hợp lệ hoặc chờ bác sĩ. Không tự ký hay tự ghi hoàn tất.
- **Phân người.** Cổng danh mục trả quy tắc giám sát khi kiêm nhiệm và yêu cầu bác sĩ trực tiếp theo pha. Với cùng lượt, người bệnh và giường, chỉ xét cùng người nếu quy trình cho phép, đủ năng lực cả hai, không nhận trực tiếp việc khác, vẫn theo dõi máy suốt khoảng và thu máy đúng lúc. Giữ tải giám sát, giữ riêng `STAFF_DIRECT` cho pha chèn, không nhân đôi khoảng giường. Nếu chỉ vướng kiêm nhiệm thì tìm người thứ hai rồi xét tuần tự. Nếu vướng quyền kết hợp, thêm người không mở được cặp. Không xếp được thì nêu lý do. Không ưu tiên người quen trước lịch trống hoặc đánh đổi thứ tự phục vụ.
- **Bước cần bác sĩ.** Cấu hình Kéo yêu cầu bác sĩ đủ năng lực thực hiện trực tiếp. Dùng ID nhân viên chung với khám để kiểm giờ, khóa và kiểm lại lịch trước khi giao hoặc bắt đầu. Phân quyền đọc và ghi đúng phần bác sĩ được giao, không mở toàn bộ hàng KTV. Ghi riêng người ký, người làm và người nhập, không tạo lượt khám. Không suy từ tên thủ thuật hoặc tài khoản.
- **Sơ đồ giường.** Bảng điều phối và Phòng thủ thuật dùng chung hình giường, máy và nhãn trạng thái với Danh mục. Hiển thị hình lớn ở giường trống, hình nhỏ bên cạnh mã giường khi có thông tin lượt. Ghi rõ máy bảo trì, giữ nhãn đề xuất, tên người bệnh và thời gian. Xem sơ đồ không thay đổi phân công.
- **Bác sĩ trực tiếp.** Lưu yêu cầu trên bước trực tiếp theo phiên bản thủ thuật. Kiểm bác sĩ đủ năng lực và không bận khám khi xếp, phân, thực hiện và bàn giao. Người kiêm nhiệm chọn vị trí Thực hiện thủ thuật để làm bước được giao. Không cộng quyền giữa các vị trí.
- **Lịch dùng chung · 3.2, 3.10, 5.18, 5.27.** Cả giữ dự kiến và thực tế gắn `EXAM_DESK` với bàn và `STAFF_DIRECT` với bác sĩ. Khoảng khám của cùng người loại cả giám sát máy. Dự báo dùng người nhận khám riêng, chỉ xếp điều trị cho người nhận điều trị có vị trí và năng lực tương ứng. Giờ nhận bàn giao lấy từ đoạn giám sát hiện hành. Hạn máy vẫn tính từ lúc bắt đầu. Migration 069 bổ sung khóa cùng đợt và tham chiếu tài nguyên theo loại cho bản ghi đang giữ. Chỉ sửa cặp đang chờ có đủ bằng chứng, ghi nhật ký và hoàn tác nếu phát hiện xung đột. [Bằng chứng](../../../Docs/process/evidence/oc07-shared-calendar.md).
- **Kiểm chứng.** [Cấu hình và ví dụ](../../../Docs/requirements/configurable-dispatch.md#kết-hợp-theo-loại-bệnh-chính). [2.30](../../../Docs/process/evidence/oc07-overlap.md) kiểm lịch và thực hiện cùng người, hai người, tuần tự và lịch cũ mất điều kiện. [7.51](../../../Docs/process/evidence/oc07-dispatch-751.md) kiểm POS-19-S5, tranh chấp hai trạm và trải nghiệm Điều phối.

#### Tổng quan vận hành và giải thích phân công · POS-19, POS-23

- GET `/api/v1/reports/kpis` đọc kỳ đã chọn và trạng thái hiện tại trong cùng giao dịch chỉ đọc có mức cô lập REPEATABLE READ. `generatedAt`, `window.asOf` và `live.asOf` cùng mốc máy chủ. Báo cáo và Excel dùng chung kết quả tổng hợp. Quyền đọc báo cáo và kiểm tra lại trước khi tải tệp vẫn áp dụng.
- `arrivals` đếm mã lượt có giờ tiếp nhận trong kỳ, `patients` đếm người riêng biệt, `actual.normal` đếm buổi hoàn tất bình thường theo giờ kết thúc. Tách nhập bù và gián đoạn. `live.waiting` dùng phạm vi ca của Bảng điều phối, kể cả giường còn giữ. Mỗi lượt có mặt vào đúng một nhóm. Tạm vắng không tham gia tổng và cực đại chờ giường. `live.beds` lấy trạng thái thực từng giường, tách bàn khám và số đã giữ. BKPI-04/06 trong kỳ không suy từ trạng thái hiện tại.
- Bản `queue-first/2` dùng cùng cách giải thích cho xếp lịch, dự báo và mô phỏng. `preference` là tiêu chí phụ khi các ưu tiên trước ngang nhau. `assignments` cho biết nhận trọn lượt, số lần đổi nhân viên giữa các thủ thuật và trường hợp chồng pha. So sánh trên cùng dữ liệu, phạm vi thời gian và điều kiện nguồn lực. [Bằng chứng](../../../Docs/process/evidence/oc07-operational-overview.md).

### 5. React và bàn giao từng chức năng · POS-06

#### Bệnh nhân · BN01A–BN08A

- **Tra cứu hồ sơ lớn trên bản thử.** 071 tách dữ liệu định danh khỏi kết quả thường, giữ ba mức ngày sinh. Truy vấn qua `pg`, dùng cùng giao dịch với việc kiểm quyền và ghi nhật ký. 072 bổ sung chỉ mục tìm mã, cặp ký tự, năm và ngày sinh, lịch sử theo ngày đến tại Việt Nam và lượt gần nhất của đợt. Tái dùng chỉ mục tên, điện thoại và các khóa duy nhất. Ưu tiên `nextCode` để nối trang, lấy trang trước khi đọc ba ngày gần nhất. Kiểm chi phí đọc, ghi và dung lượng theo [đo đạc cục bộ](../../../Docs/process/evidence/oc07-patient-directory.md). Chưa áp dụng trên dữ liệu vận hành.

- **Đọc trước khi ghi.** Tiếp nhận mở ô tìm hoặc quét trên toàn kho được phép, lượt còn việc bên dưới. Giới hạn trường trả về theo quyền cả khi kết quả chỉ có một người. Xem trước đúng người, lượt và phiên bản đợt. Đọc và quét không mở lượt. Danh sách bệnh nhân cho lưu riêng, mở ba ngày có hoạt động gần nhất trên cùng dòng theo ngày Việt Nam, mở rộng theo khoảng. Lượt hôm nay đếm theo lượt, mặc định chưa xong, chuyển sang đã xong, đã rời hoặc tất cả. Tạm vắng không tăng số đang có mặt.
- **Định danh.** Giữ ID nội bộ và mọi mã cũ. Đề xuất dùng bộ sinh số của PostgreSQL cùng ràng buộc duy nhất cho mã mới dạng BN-000123, kiểm va chạm với mã cũ trước nâng cấp. Không dùng MAX+1, không đặt lại theo năm, không cam kết lấp số trống sau hoàn tác. Phân biệt ngày đủ, chỉ năm, chưa rõ cần bổ sung. Tên, năm sinh hoặc điện thoại chỉ gợi ý đối chiếu. Cho xác nhận hai người khác nhau khi đủ dữ kiện. Kiểm lại khi ghi, chặn xung đột định danh duy nhất và tình huống chưa phân biệt được.
- **Một lần xác nhận tại quầy.** “Tạo và tiếp nhận” phân biệt đã lưu người với đã mở lượt. Từ dòng tìm ở Tiếp nhận hoặc từ hồ sơ, “Đối chiếu sổ” mới tải tóm tắt. “Tiếp nhận theo sổ” là lần xác nhận có mặt và khớp sổ ngay trong hộp đó. Máy chủ kiểm lại hiện diện, quyền, ca, lượt mở và phiên bản chỉ định. Nếu sổ đổi, không tự áp dụng bản mới. Khi đã mở lượt, trả đúng lượt để tiếp tục kiểm tra. Không mang phê duyệt riêng từng lượt, kết quả đo hoặc thời điểm khám cũ sang lượt mới.
- **Giao hướng dẫn lần đầu.** Từ lượt được chọn, mở danh sách đủ điều kiện, xem tải, chọn một người và xác nhận ngay trong ngăn. Giữ đường vào từ chi tiết. Bàn giao cho người khác phải xác nhận riêng việc thu hồi quyền của người cũ.
- **Tranh chấp và mất phản hồi.** Mỗi bước ghi độc lập có phạm vi chống lặp, khóa và kiểm lại đúng người, đợt và lượt liên quan. Ghi kết quả, nhật ký và chống lặp cùng giao dịch từng bước, phát sự kiện sau commit. Nếu ca đóng sau khi tạo, trả mã người và nguyên nhân chưa nhận. Nếu chưa rõ kết quả, đối chiếu từng bước theo LAN-04 trước khi cho tiếp tục. Hai trạm không mở hai lượt hoạt động. Thu quyền chặn cả đọc lại kết quả. Chưa chốt giao diện API mới.
- [BN09A–BN16A](../../../Docs/requirements/oc07-patient-review.md#7-tám-quyết-định-tiếp-theo) chốt trả focus sau khi xong, chuyển nháp sang lưu riêng khi hết giờ, nhắc nhẹ khi thiếu năm sinh và thống kê theo ngày thực đến. Tách lượt hẹn khỏi lượt có mặt. Sai lệch căn cước, kết luận sau đo và nhận nhầm dùng đúng người có quyền và giữ vết.
- Đối chiếu người nghi trùng theo trang 50 hồ sơ. Sau trang cuối, yêu cầu xác nhận rõ và gửi mã ngắn của chuỗi ID và phiên bản đã xem. Máy chủ dựng lại chuỗi trong giao dịch ghi và kiểm dữ kiện phân biệt. Hồ sơ mới hoặc đã sửa làm mã cũ mất hiệu lực.
- BN10A cho phép đính chính số bằng thao tác riêng sau đối chiếu giấy tờ, với quyền chọn rõ trong mẫu Tiếp nhận. 075 kiểm khóa hồ sơ và phiên bản, ràng buộc duy nhất rồi ghi audit cùng giao dịch. Giữ quyền bổ sung lần đầu và quyền đọc số đầy đủ độc lập.
- Quầy mở lịch sử từ từng ngày ở dòng bệnh nhân. Khi chỉ định đổi sau bước xem trước, giữ lượt đã mở ở Chờ chỉ định và cho đối chiếu bản hiện hành ngay trong chi tiết lượt. Điều kiện chờ đo và hướng dẫn áp dụng trên lượt mới.
- Khi hồ sơ có lượt đang mở, hiển thị trạng thái và thao tác mở đúng lượt theo quyền đọc chi tiết. Lượt hôm nay đếm riêng số lượt, số người và lượt đang có mặt. Nháp tạo hồ sơ giữ trong bộ nhớ của phiên khi mất kết nối. Sau khi kiểm lại đúng phiên, khôi phục nội dung đã nhập và đối chiếu lại. Số căn cước và mã đối chiếu không được giữ cùng nháp.

#### Quy tắc giao diện dùng chung

POS-33 áp dụng cho cả bảy module, kể cả màn hình đã có. Dùng chung bộ chọn tìm không dấu từ danh sách có quyền và trường ngày theo [chuẩn nhập nhanh](../../../Docs/design/frontend.md#nhập-nhanh-và-đối-chiếu). Giữ nguyên phạm vi tra mã, ID, ISO, quyền, thứ tự, phiên bản, xác nhận và API. Tên người ký trên chứng từ và người nhập là hai vai trò khác nhau.

Mục tiêu duyệt tại quầy là nhận diện bệnh nhân và giường trong 2 giây, biết bước tiếp trong 3 giây, bắt đầu khi đủ điều kiện trong 1 lần nhấn, hoàn tất thông thường trong 1–2 lần và mở lịch sử trong 1 lần. Đo trên công việc đang mở với nhân viên phòng khám. Kiểm riêng trường hợp ngoại lệ có bước xác nhận. Trên điện thoại mục tiêu vùng chạm chính từ 44 × 44 px, luồng chính không cuộn ngang, có lý do gần nút khóa. Không suy thời gian thao tác thực tế từ ảnh.

Theo [Frontend LLD](../../../Docs/architecture/04-frontend-lld.md), [chuẩn web](../../../Docs/design/frontend.md) và UI-09/10. Dùng [Stitch](../../../Docs/design/stitch/README.md) làm tham khảo khi có. Rà mục tiêu, quyền, nháp, lỗi, bàn phím và trạng thái trước khi hiện thực từng chức năng được giao.

Giữ shell, biến màu và thời gian dùng chung, một vùng toast, một cơ chế xác nhận, ngăn chi tiết có bảo vệ nháp. Tách mã nghiệp vụ khỏi component dùng chung. Kiểm React Bits bản TypeScript + CSS trước khi tự viết hiệu ứng, chỉ tích hợp sau khi kiểm điều kiện sử dụng và tương tác. Giữ nền đặc cho dữ liệu. Không lặp phản hồi khi SSE phát cùng thay đổi. Không trì hoãn thu hồi bằng animation.

| Nhóm màn hình React | Bước chính và trạng thái phải kiểm tra |
|---|---|
| Mở web, đăng nhập và tài khoản | Nhận diện cơ sở, chứng thư sai, cập nhật, thu hồi, chọn công việc, liên kết sai, đổi người |
| Tiếp nhận | Tìm hoặc quét, trùng và thiếu số, hai quầy cùng nhận, sổ khớp hoặc khác, tạo và nhận, lưu thành công một phần |
| Khám | Nhận, bắt đầu, hoàn tất hoặc bổ sung sau trả bàn, bàn giao khi đang nhập |
| Kỹ thuật viên | Việc kế tiếp, đúng giường và bước, nhân sự đổi, đang dừng, trễ, xác nhận thành công hoặc mất phản hồi |
| Hồ sơ | Chờ, trả có lý do, gửi lại, xác nhận, thiếu điều kiện ra viện và đính chính |
| Danh sách bệnh nhân | Đối chiếu song song thông tin đã nhập và được phép xem, xác minh giấy tờ trước khi chọn kết quả trùng số có sai lệch. Thu gọn khoảng ngày theo dõi, đếm theo trang và giữ nghĩa mốc bắt đầu điều trị. Lưu riêng, ảnh bị hạn chế, xác nhận thay hoặc xóa, nhập lịch sử theo nhóm, mở ba ngày tại dòng và theo dõi chưa bắt đầu |
| Lượt hôm nay | Mặc định chưa xong, đếm theo lượt, đổi bộ lọc, một người hai lượt, tạm vắng và chuyển chiều |
| Bác sĩ và Hồ sơ | So sánh nháp với sổ, phạm vi chỉ định, duyệt kép hoặc từng phần, trả bổ sung, căn cứ giấy và sau ra viện |
| Điều phối và nhân viên y tế | Hai lựa chọn nhận việc, chờ đo, vượt tổng, cảnh báo theo loại, xác nhận thay, tiếp tục sau dừng và bảo lưu |
| Điều phối · Bảng, Lịch, Phòng, Ca | ĐP01–08. Hàng mặc định, nhóm xếp ngay, giao và hoàn tất hướng dẫn, đổi chế độ theo quyền, lịch theo giường, khe ngắn phù hợp, cùng sơ đồ theo phòng và tăng ca thiếu giờ riêng |
| Danh mục, Bác sĩ, Điều phối và KTV | Cấu hình cặp đúng loại theo phiên bản, chỉ định cụ thể, lịch tuần tự hoặc lồng pha, không đủ nguồn lực, tắt cặp giữa lượt và đối chiếu phần thực làm |
| Báo cáo và quản lý | Số liệu kỳ và tức thời, thiếu giá, xem trước chênh lệch, xuất lại nhiều kỳ, mất quyền, sáu công tắc và việc còn dở |
| Dùng chung | Danh sách trống, tải chậm, cảnh báo, hết quyền, mất kết nối, đối chiếu nháp, hộp xác nhận và ngăn chi tiết |

Thử riêng luồng hướng dẫn và kỹ thuật viên ở 360×800 và 390×844 theo thiết bị được duyệt, mạng mất khi bấm, đổi tab và khóa máy. Giữ CSS Modules và tokens, một hành động chính theo trạng thái. Khóa đích theo ID và version khi danh sách đổi. Dùng `Confirmation`, Escape và nhấp ngoài chỉ đóng lớp trên, trả focus, giữ nháp đúng quyền, chặn đóng và gửi hai lần khi đang ghi. Kiểm 1024×768 và 1440×900, bàn phím, nhận diện đúng người và trạm, thông báo không chỉ dựa vào màu. Tách bằng chứng component, browser, bản cài thật.

### 6. Phạm vi cần cập nhật ở sáu change

[Bảng review gốc v0.2](../../../Docs/requirements/oc07-review.md) và chú thích trong sáu gói phân định bản đang chạy với phần sẽ thay. Giữ nguyên lịch sử, đối chiếu bản sửa này tại G2–G4. Không mang phê duyệt một máy sang LAN.

**28/12/2026 · Đã duyệt chuyển tiếp theo 1.7A–1.10A.** Chạy ca thử đầu bằng Gợi ý. Ưu tiên đối chiếu đợt mở. Thử Auto riêng sau đối chiếu. Giữ một nguồn ghi, giấy dự phòng và ngắt quyền trạm cũ sau phục hồi. Điều kiện kiểm đích ở nhóm 8 còn mở.

| Change hiện có | Giữ và tái sử dụng | Cần đổi và chứng minh |
|---|---|---|
| [OC-01](../establish-clinicflow-local-foundation/tasks.md) | FND-04/06/11, pg và kiến trúc | FND-02/03/05/08/12/13 tách host, startup, trust và Electron. Thử đóng trạm, sai đích, máy chủ dừng |
| [OC-02](../define-core-clinical-resources-and-catalog/tasks.md) | CAT-03/04/06/08, năng lực, đi làm, phiên bản | Tách hai lựa chọn nhận việc, chính sách, công đoạn và giá. Đổi ca, nghỉ, mất năng lực giữa hai yêu cầu phải kiểm lại |
| [OC-03](../implement-course-intake-and-initial-exam/tasks.md) | INT-01–16 gồm giới hạn, nhập sử, thời điểm, một lượt mở | Chế độ POS-11 thay áp dụng INT-05 vô điều kiện. Bàn giao trực tiếp, sổ ký, giao khám, bổ sung, hồ sơ độc lập với INT-16. Kiểm tranh chấp và đếm một lần |
| [OC-04](../introduce-configurable-automatic-dispatch/tasks.md) | DSP-01–12, SIM, ưu tiên, khóa, Auto và Recommend | Một chủ vòng điều phối, thay thứ tự so ở DSP-10/18 và SIM-05 theo POS-19. Đổi gán, quá giờ, khởi động lại không gán trùng, không giải phóng ACTUAL theo đồng hồ |
| [OC-05](../build-station-dashboard-and-execution-workflow/tasks.md) | EXE-05/11, đoạn thực hiện, đệm và vệ sinh | Tách tự xác nhận và ghi thay, giới hạn SSE, đính chính kích hoạt kiểm hồ sơ và xuất lại |
| [OC-06](../harden-security-rbac-reporting-and-ops/tasks.md) | SEC-01–07, RPT-01–04, OPS-01–10 còn áp dụng | Bảo vệ giá trị dịch vụ và xuất theo kỳ, rà ADR-0012/0013, thay phần một máy của OPS-07, thiết bị, phiên, phân quyền, cài hai loại, restore và bổ sung các ca LAN vào 5 việc còn mở |

**Một tên miền và một VPS**. [Cấu hình dự kiến và kịch bản 5–10 năm](../../../Docs/architecture/08-web-vps.md). Cron phía máy chủ độc lập với phiên người dùng, ngày nghỉ và lịch khám. Khóa một tác vụ, kiểm dung lượng, tạo bản tạm, kiểm toàn vẹn và khả năng giải mã, công bố nguyên tử rồi mới luân phiên hai bản định kỳ. Rà ngày bỏ lỡ khi khởi động. OC-06 chạy Windows Task Scheduler chỉ làm căn cứ so sánh. Không chạy hai bộ lập lịch cho cùng tập dữ liệu. Mất VPS cần nguồn phục hồi độc lập.

## Risks / Trade-offs

| Rủi ro → biện pháp | Chủ trì và tín hiệu dừng |
|---|---|
| Máy chủ hoặc Internet hỏng → dừng ghi, quy trình thủ công được thống nhất trước, đối chiếu khi phục hồi | Kỹ thuật và quầy. Có hai nguồn ghi hoặc không đối chiếu được thì dừng |
| Trạm dùng chung, vai trò gộp hoặc chứng thư bị thay → kiểm máy và người riêng, khóa theo việc, thu hồi trực tiếp | Chủ dự án. Lộ dữ liệu, xem sai việc hoặc vượt quyền thì dừng |
| Hồ sơ được hiểu khác nhau → diễn lại ca thường, ca trả và sửa sau chốt trước khi duyệt G2 | Phụ trách hồ sơ và đại diện chuyên môn. Chưa rõ người ký thì chưa mở chức năng |
| Chưa có máy đích, đích sao lưu hoặc lịch UAT → ghi phụ thuộc và đổi dự báo theo giờ còn lại | Chủ dự án. Thiếu bằng chứng bắt buộc thì giữ G6 mở |

### POS-30 · Nơi nhận hồ sơ và đối chiếu cuối ngày

Migration 090 mặc định giữ phòng riêng. Cấu hình này độc lập với nháp và quyền ra viện. GET `/api/v1/system/record-desk` dành cho quản lý cấu hình trả mã người bệnh, mã việc, lượt, phiên bản và người có thể nhận. POST cùng đường dẫn dùng CSRF, khóa chống lặp, phiên phục hồi, phiên bản cấu hình và tập việc được xác nhận. Khóa cấu hình trước việc mở, kiểm lại quyền tại vị trí đích rồi cùng ghi phân công, nhật ký và cấu hình. Nếu giữ nguyên vị trí, chỉ cho giao lại toàn bộ phần không còn người nhận hợp lệ. Bản cũ không ghi được. SSE sau commit.

Loại việc trong CSDL vẫn là RECORDS. Kiểm vị trí đang mở, người nhận, quyền và liên kết nhân viên khi đọc và ghi. Không dùng quyền ký hoặc quản trị thay quyền hoàn thiện. Danh sách công việc dùng trường tùy chọn `pending` cho kỹ thuật đến hạn chưa xác nhận, đối chiếu hồ sơ, kiểm đính chính hoặc chờ ghi ra viện. Đánh dấu đã đọc cảnh báo không xác nhận kết quả. Đồng hồ tại trình duyệt chỉ làm mới dấu nhắc.

## Migration Plan

1. Xác minh bản nguồn, đối chiếu manifest, thời điểm dừng, máy trạm, chủ sở hữu và đường quay lui. Diễn tập dữ liệu giả trên môi trường tách biệt. Giữ bản cài cũ, bản sao đã kiểm và WAL. Chỉ cắt chuyển theo quyền riêng cho đúng cơ sở.
2. Ngừng ghi và vòng cũ, giữ an toàn công việc thật, kiểm đếm trước và sau migration, bảo toàn dataset, tài khoản và lịch sử. Lập danh sách hồ sơ cũ cần xử lý theo quyết định G2. Cài dịch vụ, xác minh chỉ một nguồn ghi rồi duyệt từng máy, kiểm giao thức và tài khoản trước mở ca.
3. Khởi động bất thường giữ ca, mode và tài nguyên, chặn Auto tới khi người có `dispatch:mode` xác nhận và kiểm lại. Restore cần cô lập nguồn cũ, Owner mở khóa, đổi kỳ phục hồi, loại phiên và đăng ký không còn tin cậy. Đối chiếu OPS-05 trên toàn cơ sở trước mở ghi. Thử lúc 00:00 giờ Việt Nam khi chưa đăng nhập, hai thế hệ tốt tại máy, kho riêng, WAL/PITR và thử lại sau mất Internet. Mục tiêu RPO ≤15 phút và RTO ≤30 phút tính đến sẵn sàng an toàn còn **Not Run** cho web từ xa.
4. Dừng khi sai dữ liệu, quyền, đồng bộ hoặc không bảo vệ được bản sao. Trước ghi mới có thể phục hồi bản cũ đồng bộ ứng dụng và CSDL đã thử. Sau khi có ghi mới, khóa toàn bộ trạm, bảo toàn nguồn và WAL, đối chiếu từng chênh lệch, ưu tiên sửa tiến trên bản tương thích. Không hạ lược đồ hoặc phục hồi mù làm mất lượt. Chỉ mở lại sau xác nhận một nguồn ghi và bàn giao. Quay về một máy là xử lý sự cố, không đạt yêu cầu ra mắt.

## Open Questions

- **1.2A, 1.6A và 1.12A.** Kiểm một ca đủ sáu vị trí và một ca kiêm nhiệm. Dự toán 120 lượt/ngày, thử 20 phiên. Phân biệt lần đầu, lặp, tải hỗn hợp và khi sao lưu. Ghi số mẫu, lỗi, p50, p95, bộ nhớ và kiểm dữ liệu gốc. Đo API, SSE, che dữ liệu và thao tác người dùng riêng. Duyệt ngưỡng sau đo thăm dò trên thiết bị đích và trước chạy nghiệm thu độc lập theo LAN-06-S3. [Bằng chứng theo nhóm](../../../Docs/process/evidence/oc07-gates-checks.md).
- **G1–G2**. Đối chiếu [các ca chưa đủ bằng chứng](../../../Docs/requirements/oc07-review.md) với đại diện từng vị trí. Không hỏi lại lựa chọn đã được thay thế. Mốc nguồn ngoài, ảnh, quyền ngoại lệ và các tình huống chưa có quy tắc phải có kết luận trước khi áp dụng phần liên quan.
- **G2–G3**. Xác định máy thực, số phiên đồng thời cực đại, đường truyền, quản trị chứng thư, SLA hiển thị thay đổi, phát hiện mất kết nối và thu hồi. Dùng [hợp đồng kiểm chứng](../../../Docs/requirements/verification-contracts.md) làm gốc. Đo thêm độ trễ từ commit tới màn hình theo vị trí, chốt ngưỡng và tải trước thử, không suy từ máy phát triển.
- **G4–G7**. Xác nhận năng lực thực, lịch kiểm tra UX, quyền thử trên máy tách biệt, kho riêng, người nghiệm thu và thời điểm bảo trì. Không đặt lịch triển khai khi còn chờ các điều kiện phát hành.

## Hệ thống web local sau đối chiếu Stitch · 23/12/2026

[Review SYS](../../../Docs/design/stitch/oc07-system-review.md) và [kiểm thử](../../../Docs/process/evidence/oc07-system-ui.md). LAN-03, POS-01, POS-24 và POS-26 dùng chung đăng nhập. Hệ thống có `/users`, `/role-templates`, `/settings`, `/audit` và `/sessions`. Chỉ Chủ xem và thu hồi phiên khác. Không cấp máy, bàn giao hoặc khôi phục Chủ từ các trang này.

- Trên cổng thử cùng nguồn, `/api/v1/system/accounts` kiểm người thao tác, phiên bản tài khoản, mẫu, liên kết nhân viên và quyền riêng. Lưu quyền và nhật ký trong giao dịch. Lệnh khóa theo ID và phiên bản độc lập với điều kiện kích hoạt. Đóng luồng phiên bị ảnh hưởng sau commit. Tài khoản quầy và vị trí nghiệp vụ có phạm vi riêng.
- Migration `064_system_admin.sql` đi sau 063 trong bộ thử. Miền danh tính ghi liên kết vị trí qua hàm thay quyền bị giới hạn. Miền nguồn lực lưu độ dài, cơ sở tính và phiên bản chính sách kỳ trong trạng thái vận hành. Ghi cấu hình kiểm phiên bản và kỳ phục hồi. Lịch dùng hợp đồng hiện hành. Giữ dữ liệu thật và các kỳ đã mở. Việc lưu tham số chưa bao hàm xuất hồ sơ.
- `/system/features` trả cờ hiển thị cho quầy. Máy chủ kiểm lại mô phỏng và nhập lịch sử. Giữ phần đang soạn khi thay cờ. Trình duyệt chặn gửi lặp, trường hợp chưa biết kết quả phải đọc lại trước lần gửi tiếp. Nhật ký chỉ đọc trả các trường trong danh sách cho phép.

### Kết nối, nháp và bố cục Hệ thống

- Trước đăng nhập, đối chiếu nguồn, mã cơ sở và phiên bản qua `GET /api/v1/system/client`. Chỉ cổng thử độc lập dùng localhost. Trên host HTTPS kiểm chứng thư và quyền của thiết bị ở máy chủ. Metadata của trang dùng phát hiện sai đích, không cấp quyền. Không tự đăng ký máy từ giao diện đăng nhập.
- Khi phát hiện mất mạng, gỡ nội dung khỏi DOM. Chỉ giữ giá trị biểu mẫu được chọn trong RAM của tab. Không lưu mật khẩu hoặc mã tạm. Trước khi hiện lại, kiểm tài khoản, dấu phiên, vị trí, quyền và thời hạn, đọc bản hiện hành và chặn ghi khi xung đột. Không tự gửi nháp. SSE cập nhật quyền thấy chức năng và yêu cầu kiểm lại phiên khi luồng đóng. Thông báo thành công chỉ phát từ kết quả lệnh.
- Trình duyệt hẹp dùng menu phủ đến 920 px và các dòng có nhãn riêng đến 760 px. Nút điều khiển ngăn tách khỏi vùng cuộn. [Kịch bản và bằng chứng](../../../Docs/process/evidence/oc07-system-responsive.md).

### Chuẩn bị 9.4 · LAN-06-S1 · Tự động hóa trên main

[Phạm vi phát hành đầu](../../../Docs/process/oc07-first-release.md) tách theo nghĩa vụ cần thử. Với mỗi mã hỗn hợp, kiểm phần áp dụng và giữ mở phần hoãn. Đối chiếu bằng `npm run review:scope`. Chỉ dùng đo tải HTTP, giao diện và biên bản G5 sạch làm bằng chứng local theo LAN-06-S1/S3. Quyết định G6 vẫn thuộc người duyệt.

CI chạy kiểm thử và đóng gói từ cùng một bản nguồn. Chỉ chuyển gói đúng SHA và dấu kiểm tới môi trường UAT được bật riêng, khóa theo máy và dừng khi môi trường, phiên bản dữ liệu hoặc kiểm tra trạm không khớp. Không thay quyết định G6 hay tự động hóa 9.5. [Hướng dẫn](../../../deploy/uat/README.md) · [Ca tại cơ sở](../../../Docs/process/evidence/oc07-94-vps.md).

8.12 và 9.4 dùng ngân sách thử 4 GiB RAM và 50 GB SSD. Khảo sát chỉ đọc trước trên VPS miễn phí 16 GB đang có hai dự án. Máy này chỉ dùng cho UAT với dữ liệu giả. Chọn mua VPS riêng cho khách hàng sau khi đo và kiểm lại trên hạ tầng đích trước G6. Tách cụm PostgreSQL, mount, nhóm systemd và khóa bot. Dùng loopback cùng đường hầm SSH cho lần đầu. Mẫu thử chọn 18444 vì 18443 đã có dịch vụ. Cấu hình có cổng tường minh giữ đúng cổng đã duyệt và chặn khi bị chiếm. Tài khoản khảo sát không nhận quyền triển khai. Không chiếm 80/443, không thay dịch vụ sẵn có. Đo nền và đo tăng thêm, chốt ngưỡng rồi đo lại trước khi kết luận. Thiếu cách ly thì dừng trước cài đặt.

Sau khảo sát, chủ dự án cho phép thử từ xa với dữ liệu giả trên tên miền phụ và cổng riêng. Trên máy dùng chung, giữ nguyên TLS đến ứng dụng bằng bộ chuyển tiếp TCP riêng ở địa chỉ ngoài, tách cổng website hiện hữu. Giữ nguyên vhost các dự án khác. Bí danh www được ghim riêng theo đúng origin HTTPS trên cổng 18444 khi cấu hình thử yêu cầu. Chỉ chuyển `/phong-kham` về `/login` trên dịch vụ riêng sau khi xác minh trạm. Chỉ dùng mount RAM giới hạn cho ca tạm, không coi đây là bằng chứng lưu trữ bền, phục hồi hoặc phê duyệt CD.

### 7.56–7.59 · Bốn thao tác tại vị trí làm việc

Dùng chung luồng flow, quyền từng lệnh, phiên bản và phát sự kiện sau giao dịch. KTV ghi tiếp xúc qua Thêm thao tác. Điều phối đổi trạng thái nhận theo ca. Bàn khám đọc đúng lượt đã ký để xác nhận tổng trong ngày hoặc bổ sung. Ngăn giường chỉ lấy phương án khi cần phân lại, đối chiếu mã đề xuất trước khi ghi. Tách giường đang điều trị và lượt vệ sinh cũ theo mã giữ chỗ. Không thay thuật toán, lược đồ, vai trò hay quy tắc tính buổi.

Mọi trang web dùng chung `LoadingSkeleton` cho vùng chờ dữ liệu hoặc mã trang, tách khỏi trạng thái rỗng, lỗi và mất quyền. Không trì hoãn thao tác tức thì hay thay toàn màn hình khi cập nhật nền. Trên điện thoại, thông báo thành công có nền đậm, căn giữa, tránh nút thao tác kế tiếp. Xem [chuẩn frontend](../../../Docs/design/frontend.md).

### 7.60 · POS-29-S3 · Giữ nguồn lực chuyển giường

- Lưu `transferHoldMinutes` tùy chọn trong lịch vận hành của phòng khám theo phiên bản và quyền sửa lịch. Không đặt giá trị cho cài đặt cũ. Giá trị nhập là phút nguyên dương. Phiên bản mới chỉ áp dụng cho lần giữ mới.
- Dùng lệnh `ASSIGN_REMAINDER` của Điều phối theo quyền phân công. Cùng giường giữ đường ghi hiện tại. Khác giường phải có `HOLD`, sau đó `BEGIN`, rồi mới xác nhận đã đến. Từ chối xác nhận thẳng từ đề xuất. Không tự thực hiện thay người dùng.
- Ghi cùng giao dịch với phiên bản buổi và biên nhận. Phạm vi giữ nằm trong `resource_reservations` loại PLANNED, gắn đúng các mã giữ trong `execution.remainderHold`. Đọc hạn theo giờ máy chủ. Trước khi bắt đầu, hết khoảng [lúc giữ, hạn) thì các hàng tự mất hiệu lực trong truy vấn lịch, kể cả khi trình duyệt đã đóng. Hủy sớm bằng CANCEL. Khi bắt đầu, thay bằng khoảng giữ đến cuối miền ngày hữu hạn của ứng dụng vì cơ sở dữ liệu yêu cầu PLANNED có đầu mút hữu hạn. Không suy ra thời lượng điều trị từ mốc này.
- Khi đối chiếu xác nhận vẫn ở giường cũ, RECONCILE trả giữ tạm. Khi đối chiếu đã đến, kiểm lại các pha, người, giường, máy và đệm trước khi đổi từ giữ sang phân thật, đồng thời bắt đầu vệ sinh giường cũ. Nếu không còn đủ điều kiện thì giữ để đối chiếu, không tự giải phóng, chuyển sang giường thứ ba hoặc tạo buổi mới.
- Bảng cập nhật trạng thái và tính lại đề xuất qua luồng dữ liệu hiện có. Thẻ nguồn chỉ rõ đã giữ hoặc đang chuyển, thẻ đích tách khỏi số giường trống. Không cấp thêm quyền, không sửa lược đồ, không ghi điều trị theo đồng hồ.
