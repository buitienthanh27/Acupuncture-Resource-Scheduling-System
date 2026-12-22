# ClinicFlow · Thiết kế và kiểm tra giao diện tại quầy

> **OC-07 · đề xuất 22/12/2026**. [Kịch bản vị trí và quyền](../requirements/oc07-web-review.md) bổ sung kiểm hai trạm đang xem cùng lượt, thay hàng đợi khi focus, thao tác nhanh không mất nháp, thu hồi khi đang xuất và nhầm tài khoản trên máy dùng chung. Trên cả hai cỡ màn hình cần kiểm số bước từ tra cứu đến hàng chờ, phân biệt số liệu tức thời, thiếu giá và số 0. Dùng Confirmation chung và giữ UI-09/10. Với website, kiểm trình duyệt được duyệt, mở lại tab, tập trung vào việc đang giao trên điện thoại và tránh lộ dữ liệu giữa phiên.

**Đối tượng** — Người trực một máy Windows 11 x64. Mục tiêu là nhận đúng người, chọn đúng lượt, biết việc sắp đến hạn và phục hồi được khi thao tác gián đoạn. [Frontend LLD](04-frontend-lld.md) quy định màn hình. [Backend LLD](03-backend-lld.md#5-ma-tran-quyen-hanh-dong) quy định quyền. [NFR-08](../requirements/verification-contracts.md) quy định kích thước kiểm tra. Trạng thái kiểm thử ứng dụng hiện là **Not Run**.

**Trước từng màn hình hoặc chức năng UI**. Theo [quy trình Stitch](../design/stitch/README.md), cung cấp prompt, hướng phong cách và mẫu cho chủ dự án thiết kế trước. Chờ nhận bản của chủ dự án. Bản mẫu không thay thiết kế đã chọn. Ưu tiên hướng B đã chốt cho Dashboard, sau đó mới dùng gợi ý chung từ skill.

## 1. Cách dùng bộ tham chiếu

| Nguồn trong Smart Weighbridge | Áp dụng tại ClinicFlow |
|---|---|
| `AGENTS.md` mục 6, [UI UX Pro Max](../../.agents/skills/ui-ux-pro-max/SKILL.md) và [tham chiếu SAP](../../.agents/skills/ui-ux-pro-max/references/sap/DESIGN.md) | Phân cấp thanh công cụ, bề mặt làm việc, bảng và phần chi tiết. Hành động chính dễ nhận biết, lỗi sát trường, trạng thái có chữ. |
| `apps/scale-agent/foundation-ui/src/style.css` và `inventory/inventory.css` | Dùng font cục bộ hỗ trợ tiếng Việt, cột số có độ rộng ổn định, focus nhìn thấy trên nền sáng hoặc đậm. |
| `management/ManagementPage.tsx` và `inventory/StockControls.tsx` dưới cùng thư mục | Trả focus về đúng nơi sau thao tác, thông báo kết quả lọc cho công cụ hỗ trợ. Thời gian đếm ngược không phát thông báo mỗi giây. |
| [Taste v1](../../.agents/skills/design-taste-frontend-v1/SKILL.md) | Rà thứ tự đọc, độ rõ nút, khoảng cách và chuyển động. Giữ phong cách ứng dụng nghiệp vụ, CSS Modules và token dùng chung. Không mặc định thêm Tailwind, Next.js hoặc thư viện hiệu ứng. |
| OpenSpec P72-01..06, P75 và W4 | Kiểm nhãn, phím, đích thao tác, quyền trên kết quả trả về và bằng chứng đúng phiên bản. Dùng dữ liệu tổng hợp ở máy thử. |

Tra cứu cục bộ từ gốc dự án, dùng Python 3. Đây là công cụ thiết kế cho nhóm phát triển, không phải thành phần cài cho khách.

```powershell
python -B -X utf8 .agents/skills/ui-ux-pro-max/scripts/search.py "clinic scheduling healthcare operations dashboard" --design-system -p ClinicFlow
python -B -X utf8 .agents/skills/ui-ux-pro-max/scripts/search.py "keyboard focus async state feedback" --domain ux -n 3
```

Kết quả tìm kiếm gợi ý khung điều hướng, tìm kiếm và lọc, dải trạng thái, bảng và vùng chi tiết. Có thể dùng cho hàng chờ và danh mục. Bảng giường vẫn phân biệt ba nhóm theo EXE-01 qua chú giải, bộ lọc và nhãn chữ. Mỗi giường giữ vị trí ổn định trên sơ đồ khi cập nhật. Không chọn kiểu nút nổi chìm dựa vào bóng mờ vì khó phân biệt khi đang bận, mất quyền hoặc hết hạn.

## 2. Bố cục và kiểu hiển thị đề xuất

Các giá trị thiết kế dưới đây là điểm bắt đầu để xem trên máy thật. Nút thao tác tối thiểu 48 px và hai kích thước kiểm tra giữ theo NFR-08. Không xem bảng màu là quyết định phê duyệt giao diện.

| Vùng | Nội dung và ưu tiên |
|---|---|
| Thanh trên | Ca và giờ ngừng nhận, trạng thái nhận khách, Auto hay Gợi ý, đồng bộ dữ liệu tại máy, tài khoản hiện hành. Tách lỗi gửi Cloudinary khỏi lỗi kết nối Express. |
| Dải điều phối | Đang chờ, kịp ca, không kịp, nhận thêm. Luôn thấy giả định và thời điểm ước tính. “Chưa đủ dữ liệu” khác số 0. |
| Hàng chờ | Tách chờ khám, chờ giường và tạm vắng. Nhãn nhận diện tối thiểu, giờ gốc, phút chờ và số lượt bị vượt. Nêu lý do và người cần xử lý. |
| Trạm | Ba nhóm Đang điều trị, Sẵn sàng và Vệ sinh. Trong nhóm đầu, “Đã giữ giường” phân biệt với “Đang thực hiện”. Hiện mã giường, lượt, thủ thuật, người trực tiếp, người giám sát, thời gian và bước hợp lệ tiếp theo. |
| Chi tiết | Giữ nguyên ngữ cảnh khi mở, thấy người bệnh và giường trước khi xác nhận. Đặt lệnh ít dùng hoặc dễ nhầm như gián đoạn, đổi giường và ngoại lệ trong vùng riêng. |
| 1024×768 | Ưu tiên thông tin ca, cảnh báo, đích đang chọn và hành động. Thu gọn điều hướng và mở chi tiết thay thế một vùng khi cần. Không làm nhỏ nút để ép chín giường vào một hàng. |
| 1440×900 | Có thể đặt hàng chờ và bảng trạm cạnh nhau; vùng chi tiết giữ chỗ rõ ràng, không đẩy nút đang thao tác sang bệnh nhân khác. |

- Dùng Segoe UI và sans-serif tại máy, chữ nội dung khởi điểm 16 px, giãn dòng 1,5. Số phút, giờ và tải giám sát dùng `tabular-nums`. Khoảng cách cơ bản 4, 8, 12, 16 và 24 px.
- Gợi ý token theo vai trò hiển thị. Dashboard dùng nền trắng ấm `#F8F7F2`, vùng thao tác `#FFFFFF`, chữ `#183936`, chữ phụ `#49625F`, nút chính `#074D48` chữ trắng. Chọn xanh ngọc nhạt cho vùng chọn, màu cát cho vệ sinh. Giữ khoảng thở quanh từng cụm thông tin và dùng màu đỏ tiết chế cho việc quá giờ. Nhãn thành công `#146C43`, cảnh báo `#854A0E`, lỗi `#B42318` trên nền trắng. Kiểm từng cặp chữ thường đạt tỷ lệ 4,5:1. Không truyền trạng thái chỉ bằng màu, âm thanh hoặc hiệu ứng.
- Dùng điều khiển có nhãn, vai trò và trạng thái phù hợp. Tới được hành động chính bằng bàn phím, có focus rõ, đóng hộp thoại trả focus đúng nơi. Không phụ thuộc rê chuột. Tôn trọng giảm chuyển động và không chuyển focus chỉ do SSE.
- Không cần kết nối mạng để tải font, biểu tượng hoặc trợ giúp tại quầy. Kiểm dependency, giấy phép và nguồn trước khi tái sử dụng component.

## 3. Quy ước tương tác

1. **Chọn đúng đích.** Ràng buộc thao tác với ID lượt, phiên, bước và phiên bản phù hợp. Nếu danh sách đổi thứ tự, không dùng chỉ số dòng để gửi lệnh. Khi dữ liệu đích thay đổi, yêu cầu xem lại trước khi xác nhận. Không phát lại lệnh ghi tự động sau phục hồi.
2. **Biết lệnh đã ghi hay chưa.** Phân biệt đang gửi, thành công, sai quyền, xung đột và chưa rõ kết quả. Chặn thao tác lặp trong khi gửi. Khi mất phản hồi, đối chiếu mã lệnh và trạng thái ở máy trước khi cho thử lại.
3. **Nhìn rõ công việc đang chạy.** Đếm ngược về 0 chỉ nhắc việc. Không tự nhả tài nguyên. Nghỉ có việc đang giữ phải hiện “Đang bàn giao”. Thiếu máy hoặc người trực phải có lối ghi nhận sự cố. Không gán cho người bận chỉ vì đã phục vụ trước đó.
4. **Đổi người trực.** Sau đăng xuất, xóa dữ liệu cũ kể cả vùng xem trước Excel. Khi đang điều trị, X thu nhỏ tiếp tục nhắc việc chung. Hết phiên yêu cầu đăng nhập lại. Theo [câu 52](../process/records.md#arch-review-q52-confirmed-20261216), Auto và Gợi ý giữ chế độ đã chọn, chỉ Auto có thể gán dưới SYSTEM. Khi quay lại đọc trạng thái mới. Sau dừng bất thường, kiểm [66B](../process/records.md#arch-review-q60-q66-20261216) riêng, không tự xác nhận qua đăng nhập.
5. **Tiếp nhận và lịch sử.** Cho dùng mới ngay. Cả ba vai trò có thể tải [mẫu](../requirements/templates/ClinicFlow-History-v1.xlsx), xem lỗi và xác nhận nhóm đã đối chiếu. Không dùng việc ẩn nút thay cho kiểm quyền API. Khi 95 nhóm được ghi và 5 nhóm lỗi, chỉ rõ nhóm cần sửa và cách nhập lại.

### Hộp thoại xác nhận dùng chung

[Yêu cầu sau khi dùng thử ngày 18/12/2026](../process/records.md#ux-confirm-20261218) · Đã áp dụng cho các ngăn OC-02–04, xem [kiểm thử tại quầy](../process/evidence/desk-three-roles-2026-12-18.md). Áp dụng cho mọi màn hình ClinicFlow khi người dùng cần xác nhận một quyết định, kể cả thao tác từ ngăn chi tiết. Dùng một mẫu hộp thoại modal chung, đặt giữa cửa sổ, nêu rõ đối tượng, hệ quả và tên hành động. Tạm khóa tương tác với phần phía sau. Chỉ mở một xác nhận tại một thời điểm. Thay câu hỏi đang chèn trong trang hoặc biểu mẫu, tránh hỏi lại lần hai cho cùng quyết định. Lỗi nhập liệu vẫn ở cạnh trường, trạng thái và thông báo chỉ để đọc vẫn ở đúng ngữ cảnh.

Ưu tiên ngăn **Thêm bệnh nhân**. Khi có thay đổi chưa lưu, chọn Đóng, dấu × của ngăn hoặc Escape sẽ hỏi **Bỏ thay đổi chưa lưu?**. Đặt focus ban đầu vào **Tiếp tục nhập**. Chọn nút này hoặc nhấn Escape trong hộp thoại chỉ đóng xác nhận, giữ dữ liệu, vị trí cuộn và trả focus về biểu mẫu. Chỉ **Bỏ thay đổi** mới hủy phần nhập và đóng ngăn. Nếu chưa sửa gì, đóng trực tiếp.

### Nhấp bên ngoài để đóng màn hình con

[Phản hồi khi xem giường G07](../process/records.md#ux-dismiss-20261218) · Đã áp dụng cho các ngăn OC-02–04, xem [kiểm thử tại quầy](../process/evidence/desk-three-roles-2026-12-18.md). Với ngăn chi tiết và hộp thoại trong ứng dụng, một lần nhấp bên ngoài thực hiện thao tác đóng của lớp trên cùng. Dùng cùng quy tắc với nút Đóng, dấu × và Escape.

- Ngăn chỉ xem hoặc biểu mẫu chưa thay đổi đóng ngay. Trả focus về nơi đã mở ngăn. Nhấp vùng nền bên cạnh G07 chỉ đóng chi tiết G07, không kích hoạt giường hoặc nút nằm dưới con trỏ.
- Có dữ liệu chưa lưu thì mở [hộp thoại xác nhận dùng chung](#hộp-thoại-xác-nhận-dùng-chung). Nhấp ngoài hộp thoại xác nhận tương đương hủy quyết định, giữ nguyên ngăn và dữ liệu bên dưới. Tuyệt đối không tự đồng ý, ghi hoặc bỏ dữ liệu.
- Khi đang gửi lệnh ghi, giữ nguyên trạng thái khóa đóng. Chỉ tính là nhấp ngoài nếu nhấn và thả đều ở ngoài. Kéo chọn chữ trong ngăn rồi thả chuột ra ngoài không đóng ngăn.

## 4. Bảng kiểm trước khi bàn giao

| Mã | Thực hành trên dữ liệu giả | Điều phải quan sát | Liên kết |
|---|---|---|---|
| UI-01 | Dùng Tab, Shift+Tab, Enter và Escape khi bộ lọc đổi, hộp thoại mở và SSE đến | Không mất focus, không ghi nhầm đích, không phát lệnh hai lần | ARC-08, EXE-01-S4 |
| UI-02 | Hai bệnh nhân trùng tên, một người vắng, một người đã dùng giường | Thấy mã phân biệt, không nhả nhầm giường, không đảo thứ tự ngoài quy tắc | INT-09, DSP-13 |
| UI-03 | Hết giờ máy, mất âm thanh, hết ca khi còn đang làm | Có chữ, thời gian không làm nhảy nút, không tự chốt hay nhả giường | DSP-07, EXE-02/03 |
| UI-04 | Tắt Internet rồi làm gián đoạn API nội bộ trong môi trường thử | Lỗi Cloudinary không ngăn thao tác tại máy. Khi mất dữ liệu mới, không cho xác nhận dựa vào màn hình cũ | EXE-06, OPS-01/09 |
| UI-05 | Đổi người, khóa, hết phiên, thu nhỏ, thoát | Không hiện dữ liệu người trước. Nhắc chung không có tên bệnh nhân. Auto và Gợi ý hành xử đúng theo ca. Dừng bất thường thì Auto chờ xác nhận sau khi mở lại | SEC-01/04, EXE-08, DSP-05 |
| UI-06 | Bắt đầu mới, tệp trống, tệp lỗi, xác nhận sai quyền và nhập lại | Không khóa vận hành vì thiếu tệp. Tổng buổi và lần sử dụng giữ đúng. Nêu dòng và lỗi có thể sửa | INT-10, SEC-02-S4 |
| UI-07 | Đổi nhân viên, đổi giường do sự cố rồi xuất Excel | Phân biệt người xác nhận và người thực hiện, không tăng buổi do chuyển giường | EXE-07, RPT-02 |
| UI-08 | Thử cả ba vai trò và một tài khoản kiêm nhiệm | Đối chiếu menu, đường dẫn trực tiếp, dữ liệu trả về, stream, tệp và lệnh bị từ chối | SEC-02/03/04 |
| UI-09 | Tại 1024×768 và 1440×900, thử đóng ngăn nguyên vẹn và đã sửa, dùng Tab, Shift+Tab, Escape, Enter, nhấp nền và bấm lặp | Focus ở trong hộp thoại, không làm dịch biểu mẫu. Hủy giữ nguyên dữ liệu. Chỉ bỏ khi chọn rõ ràng. Không gửi lệnh hai lần hoặc xác nhận nhầm đích khi có cập nhật | [UX-CONFIRM](../process/records.md#ux-confirm-20261218), UI-01, INT-01 |
| UI-10 | Ở cả hai cỡ quầy, nhấp ngoài chi tiết G07, ngăn nhập đã sửa, hộp thoại xác nhận và ngăn đang ghi. Thử kéo chọn chữ qua mép ngăn | Mỗi lần nhấp chỉ xử lý lớp trên cùng. Không kích hoạt nền, không mất dữ liệu, không đóng khi đang ghi hay kéo chọn. Kiểm lại focus sau đóng | [UX-DISMISS](../process/records.md#ux-dismiss-20261218), UI-01, UI-09 |

Khi chạy, ghi revision, bản cài, độ phân giải, tỷ lệ hiển thị Windows, vai trò, dữ liệu thử, bước làm, kết quả thực, lỗi và ảnh đã loại thông tin nhận diện. Tách kết quả component, browser và Electron. Đo hiệu năng riêng theo [34C](../requirements/verification-contracts.md#54-đo-hiệu-năng-trên-máy-đích).
