# ClinicFlow Web · Quy tắc thiết kế và triển khai frontend

Áp dụng cho bảy module, bắt đầu từ Hệ thống. Đây là chuẩn cho phần việc UI được giao. Tham chiếu [quyết định hiện hành](../process/current.md#oc07-frontend) và [Frontend LLD](../architecture/04-frontend-lld.md). Các thông số dưới đây là mặc định thiết kế của ClinicFlow. Đo trên trình duyệt khi áp dụng.

## 1. Từ thao tác đến giao diện

**Thử trong 3 giây.** Mở trang với dữ liệu thử, yêu cầu người trực nói đúng tên hoặc mã người bệnh, trạng thái và việc tiếp theo. Trang quản trị thay người bệnh bằng bản ghi hoặc cấu hình đang chọn. Khi có đính chính, đưa trường khác biệt lên trước lịch sử. Tại bước xác nhận, nêu hệ quả và phạm vi hiệu lực trước nút quyết định. Kiểm thử Chrome xác minh nội dung và hành vi. Thời gian nhận biết cần thử riêng với người trực.

Trước khi dựng luồng, áp dụng [quy tắc đối chiếu YHCT và báo cáo từng màn hình](../process/yhct-vietnam.md). Lấy công việc thực tế của khách làm điểm xuất phát cho thao tác, cách gọi và thứ tự xử lý trong giới hạn đã xác minh. Sau mỗi đợt thiết kế và mỗi phần đã triển khai, gửi ảnh hoặc bản xem được, hướng dẫn từng chức năng, quyền, kết quả, ngoại lệ và điểm cần chủ dự án duyệt. Dán nhãn rõ bản thiết kế, ảnh kiểm thử và nội dung chưa chạy.

Với phần giao diện mới hoặc đang chỉnh, áp dụng cách tổ chức của `E:\DuThanhDuoc\ReactJs-Super\Shopee\ShopeeClone`. Trang nằm ở `src/frontend/src/pages/<TênTrang>` với `index.ts` và `components/<TênComponent>` cho thành phần chỉ dùng tại trang. Thành phần dùng chung nằm ở `src/frontend/src/components`. Tách hook vào `hooks`, hợp đồng kiểu vào `types/*.type.ts`, lời gọi theo miền vào `apis/*.api.ts` và dùng một client HTTP tại `utils/http.ts`. Xem [MedicalRecords](../../src/frontend/src/pages/MedicalRecords/MedicalRecords.tsx). Tái sử dụng khung điều hướng, phiên, quyền, SSE và các primitive giao diện ClinicFlow đang có.

- Xác định ai làm, đối tượng nào, mục tiêu, thao tác thường gặp, kết quả và đường phục hồi. Giữ người dùng ở ngữ cảnh hiện tại khi có thể. Một hành động chính cho mỗi vùng làm việc. Không yêu cầu lý do hoặc xác nhận lặp nếu nghiệp vụ không cần.
- [Stitch](stitch/README.md) là tham khảo tùy chọn. Chủ động sửa màn hình mẫu nếu tiêu đề lặp, danh sách cụt, nhầm người, sai quyền, mất nháp hoặc thiếu trạng thái. Ghi ngắn điều chỉnh có tác động. Chỉ thay đổi nghiệp vụ, quyền hoặc phạm vi khi được chốt.
- Dùng Impeccable để rà độ rõ và phản hồi, UI UX Pro Max để rà bàn phím, cảm ứng, tương phản và đáp ứng, Taste để tinh chỉnh bố cục, chất liệu và chuyển động, SAP Fiori để rà thứ bậc và mật độ dữ liệu. Loại gợi ý trang quảng bá, thẻ thống kê trang trí, hiệu ứng lặp và chữ hướng dẫn dài.
- Dùng tiếng Việt tự nhiên. Nút gọi đúng hành động như “Gán mẫu”, “Khóa tài khoản”, “Tiếp tục nhập”. Hiển thị đối tượng trong vùng thao tác được phép. Khi có lựa chọn nguy hiểm, diễn đạt hệ quả cụ thể.

## 2. Màu, chất liệu và bố cục

Dùng một bộ biến CSS theo vai trò cho cả ứng dụng và các lớp mở qua portal. Ánh xạ biến cũ khi chuyển từng phần. Không định nghĩa lại màu thương hiệu theo trang.

| Vai trò | Mặc định |
|---|---|
| Nền / bề mặt đọc | `#F8F7F2` / `#FFFFFF` |
| Chữ chính / phụ | `#153936` / `#496460` |
| Sidebar A / chữ | `#0B3D36` / trắng |
| Mục được chọn / chữ | `#BDEBD9` / `#093D34` |
| Nút chính, rê chuột, nhấn | `#096553`, `#075344`, `#054438` với chữ trắng |
| Thành công / cảnh báo / nguy hiểm | `#18794E` / `#A15C07` / `#B42318` trên trắng, kèm chữ hoặc biểu tượng |
| Viền điều khiển / focus trên nền sáng | `#758C84` / `#2563A5`. Trên nền tối dùng vòng sáng tương phản |

- **Liquid Glass có chọn lọc**. Dành một lớp kính mỏng cho điều hướng nổi, thanh thao tác hoặc menu. Mặc định nền sáng đục 90%, blur 12px, viền sáng 1px, bóng nhẹ. Giữ Sidebar A xanh ngọc ổn định. Tránh kính chồng kính, hiệu ứng theo con trỏ và khúc xạ làm méo chữ.
- Bảng, hồ sơ, biểu mẫu, cảnh báo, thân modal và ngăn chi tiết có nền đặc. Khi không hỗ trợ blur, giảm trong suốt, tương phản cao hoặc hiệu năng kém, dùng nền đặc ngay từ đầu. Che thông tin khi mất quyền bằng cách gỡ nội dung, tuyệt đối không dựa vào blur.
- Hàng được chọn dùng nền `--cf-selection-surface` và trạng thái ngữ nghĩa phù hợp. Dành vòng focus cho điều hướng bàn phím. Ưu tiên phân cấp bằng chữ và khoảng cách; bỏ vạch nhấn bên trái của hàng chọn và phần tóm tắt quyết định như phạm vi ký.
- Dùng Be Vietnam Pro, Segoe UI dự phòng. Nội dung 14px, tiêu đề trang 24px, số thời gian thẳng cột. Lưới khoảng cách 4/8px, vùng thao tác cảm ứng tối thiểu 44×44px. Nút chính, phụ, dạng chữ và nguy hiểm dùng cùng chiều cao 40px trên desktop, bo 8px, cùng hành vi focus, nhấn và chờ.
- Khung bảng lấp đầy phần còn lại, cuộn trong thân, giữ tiêu đề và chân trang. Thử 0, 3 và nhiều dòng. Không bịa dòng, giữ nền trắng khi ít bản ghi. Đổi trang giữ shell và sidebar, chỉ cập nhật vùng cần đổi. Giữ bộ lọc, vị trí cuộn và mục chọn khi còn đúng người và quyền.

### Nhập nhanh và đối chiếu

- Với danh sách tra cứu, dùng [navigateResults](../../src/frontend/src/utils/navigateResults.ts) trong đúng vùng tìm. Đánh dấu ô tìm bằng `data-lookup`, chỉ gắn `data-open-result` lên nút xem hoặc chọn. ↑ ↓ di chuyển tiêu điểm. Enter trong ô tìm chỉ mở khi có từ khóa và đúng một kết quả trên toàn phạm vi đã lọc. Không dùng cho lệnh ghi, chọn thay người dùng khi có nhiều kết quả, hay khi danh sách còn thiếu trang.
- Dùng [ResetFilters](../../src/frontend/src/components/ResetFilters) khi cần xóa nhiều bộ lọc cùng lúc. Khôi phục tiêu điểm ô tìm khi thao tác bằng bàn phím. Giữ bàn phím ảo đóng sau khi chạm. Nếu màn hình có trạng thái mặc định riêng, dùng nhãn **Đặt lại** và khôi phục đúng mặc định đó.

Áp dụng khi rà lại màn hình cũ và khi phát triển mới cho cả bảy module. Hệ thống kiểm điều kiện, người dùng nhìn thấy đúng đối tượng, việc tiếp theo và điều cần chú ý.

- Dữ liệu tham chiếu dùng [SearchSelect](../../src/frontend/src/components/SearchSelect). Lọc tại chỗ theo tên hoặc mã được phép hiển thị, có hoặc không dấu. Tôn trọng nhóm, mục khóa, phiên bản và ID. Đổi quyền, hết phiên hoặc nguồn thay đổi phải hủy lựa chọn cũ. Không dùng dòng đầu thay quyết định của người dùng. Các trạng thái ngắn và quyết định cần so sánh được chọn trực tiếp. Trường mở có thể gợi ý giá trị từng dùng khi đúng nghĩa và phạm vi.
- Bàn phím theo [W3C APG](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/). Khi focus ở trường, gõ hoặc nhấn Enter để mở, ↑ ↓ để tìm, Enter chọn và Escape hủy rồi trả focus. Không chiếm phím toàn cục hay xác nhận khi đang gõ tiếng Việt. Trên điện thoại, chạm để mở danh sách phía dưới, chạm mục để chọn, chỉ mở bàn phím khi cần tìm. Vùng chạm chính tối thiểu 44 × 44 px.
- Dùng [LocalDateField](../../src/frontend/src/components/LocalDateField) để nhập ngày/tháng/năm, giờ 24 h, có lịch. Ví dụ 05/06/2026 là ngày 5 tháng 6. Hợp đồng giữ ISO và mốc Việt Nam. Nhật ký chi tiết dùng HH:mm:ss khi cần đối chiếu, đếm ngược dùng mm:ss.
- Ưu tiên một nút chính đúng quyền. Giữ nhận diện và các đồng hồ đang chạy, đặt thời gian chờ ngay cạnh nút khóa. Lịch sử mở theo nhu cầu, so sánh theo từng trường trên màn hình hẹp. Trạng thái đã ghi, chưa ghi, chưa rõ phải khác nhau bằng chữ, biểu tượng và hành động. Khi chưa rõ, đọc lại đúng đối tượng và phiên bản. Không tự ghi lại hay ngầm xác nhận.
- Kiểm cả dữ liệu trống, trùng tên, chọn bằng chạm, hủy, lưu nháp, mất quyền và mạng. Không dùng thao tác điền thẳng của automation thay cho kiểm tương tác bộ chọn. Mục tiêu thời gian nhận diện cần đo với nhân viên thật.

## 3. Quy tắc phản hồi

- Sáu vị trí ở /worklist dùng chung [WorkstationHeader](../../src/frontend/src/components/WorkstationHeader). Tên người dùng mở menu, chuyển vị trí chỉ liệt kê quyền hiện có. Đăng xuất luôn ở đầu trang. Không lặp ở menu hay thanh công việc. Nếu cần quyết định khi rời máy, gộp trong cùng một hộp thoại. Không biến thao tác đăng xuất riêng thành xác nhận chuyên môn.

| Tình huống | Đặt phản hồi ở đâu | Ví dụ |
|---|---|---|
| Ghi thường đã thành công | Một toast nhẹ, không lấy focus | Đã lưu mẫu phân quyền. |
| Dữ liệu nhập sai | Cạnh trường, liên kết lỗi với trường, đưa focus về lỗi đầu khi gửi | Tên mẫu đã tồn tại trong vị trí này. |
| Đang chờ ghi | Ngay nút gửi, giữ kích thước, chặn gửi lặp | Đang lưu… |
| Mất đồng bộ, chưa rõ đã ghi hay chưa | Trạng thái bền tại vùng thao tác, giữ nháp còn hợp lệ, cho đối chiếu trước khi thử lại | Chưa xác định kết quả. Kiểm tra lại. |
| Nhắc việc cần xử lý | Gắn vào đúng dòng và vùng nhắc của người có quyền, tồn tại tới khi xử lý | Đến hạn xác nhận. |
| Quyết định có hậu quả, bỏ nháp | Modal chung, nêu đối tượng, tác động và hành động cụ thể | Khóa tài khoản? Các phiên của tài khoản này sẽ kết thúc. |
| Hết phiên, đổi người, mất quyền | Ẩn dữ liệu ngay, dừng luồng cũ, dọn thông báo và lớp nổi, chuyển sang trạng thái an toàn | Cần đăng nhập lại. |

**Khung tải.** Mọi trang dùng chung [LoadingSkeleton](../../src/frontend/src/components/LoadingSkeleton/LoadingSkeleton.tsx) cho vùng chưa có dữ liệu và khi chờ tải mã trang. Chọn `list` cho danh sách, `detail` cho chi tiết, `form` cho biểu mẫu và `compact` cho một dòng. Truyền `label` ngắn và `rows` từ 1 đến 10 nếu cần. Một vùng thông báo, không nhận focus. Giảm chuyển động thì hiển thị tĩnh. Chế độ tương phản cưỡng bức hiện chữ. Tách chờ, rỗng, lỗi và từ chối quyền. Chỉ hiện khi có chờ thật, không thêm thời gian chờ vào tương tác tức thì. Khi ghi hoặc cập nhật nền, giữ nút bận, nháp, đồng hồ và nội dung còn hợp lệ. Khi đổi người, đổi phạm vi hoặc mất quyền thì ẩn dữ liệu cũ ngay.

**Toast.** Một vùng thông báo dùng chung. Desktop ở góc trên phải dưới thanh công cụ, cách biên 16px. Trên điện thoại căn giữa theo chiều ngang, chừa vùng an toàn và bàn phím. Ở màn thực hiện, đặt cách thanh thao tác 12px khi hỗ trợ định vị theo nút. Dùng nền đặc xanh đậm, chữ trắng, dấu kiểm bạc hà và nút đóng tối thiểu 44 × 44px. Không che nút, dòng đang chọn hay focus. Khi modal đang mở, phản hồi liên quan ở trong modal, tin khác chờ. Tối đa hai toast desktop, một trên mobile. Gộp theo sự kiện, không phát lại do F5, đổi trang hay SSE. Tin thường tự ẩn sau 3 giây, tạm dừng khi hover hoặc focus, có nút đóng. Việc bắt buộc xử lý luôn còn ở màn hình. Dùng `role="status"` cho tin thường, `role="alert"` chỉ khi thật sự khẩn. Không đọc lặp, không hiện tên bệnh nhân, mã định danh hoặc bí mật trong toast.

**Modal và drawer.** Tái sử dụng [Confirmation](../../src/frontend/src/features/Confirmation.tsx) với [useConfirmation và useDrawer](../../src/frontend/src/hooks/useConfirmation.tsx). Form dài mở trong drawer, phần đầu và nút lưu cố định. Modal xác nhận nằm giữa, focus ban đầu ở lựa chọn an toàn, Tab trong lớp trên cùng, trả focus về nguồn khi đóng. Escape và nhấp ngoài chỉ hủy lớp trên, không xác nhận thay. Không đóng vì kéo chuột từ trong ra ngoài. Có nháp thì hỏi bỏ nháp. Đang ghi thì chặn đóng và gửi lại. Mất quyền ưu tiên che dữ liệu tức thời, kể cả đang chạy hiệu ứng.

## 4. Chuyển động dùng chung

Mỗi thao tác có phản hồi bằng trạng thái, màu, chữ hoặc chuyển động phục vụ đúng mục đích. Bắt đầu phản hồi ngay khi thao tác. Trạng thái thành công chỉ xuất hiện sau khi xác minh kết quả.

| Token thời gian | Cách dùng |
|---|---|
| `--motion-press` 90ms | Nhấn nút, đổi sắc độ, có thể thu nhẹ tới 0,99. Vùng bấm và bố cục giữ nguyên. |
| `--motion-fast` 140ms | Hover, đổi biểu tượng và dấu chọn. Vòng focus xuất hiện ngay. |
| `--motion-base` 180ms | Nút gạt, menu và toast. Dịch tối đa 8px. |
| `--motion-tab` 200ms | Chỉ báo tab và nội dung đang chọn. Giữ cố định tiêu đề và danh sách. |
| `--motion-dialog` 220ms | Mở hộp thoại xác nhận, phóng từ 0,98 tới 1. |
| `--motion-panel` 240ms | Mở ngăn chi tiết từ cạnh. Không đẩy bảng hoặc sidebar. |

- Mở dùng `cubic-bezier(.2,0,0,1)`, đóng dùng `cubic-bezier(.4,0,1,1)`. Ưu tiên opacity và transform, chỉ đổi màu trên vùng nhỏ. Không dùng `transition: all`, không chuyển động blur liên tục. Cho phép đảo hướng giữa chừng. Không buộc người dùng đợi hết animation để bấm tiếp.
- Cập nhật SSE giữ khóa theo ID, không chạy lại hiệu ứng vào trang, không làm nhảy hàng đang chọn hoặc đếm số từ đầu. Không dùng thứ tự dòng làm đích lệnh. Khi dữ liệu cũ, yêu cầu đối chiếu đúng bản ghi và phiên bản.
- Với `prefers-reduced-motion: reduce`, bỏ trượt, phóng, nảy, lấp lánh, chuyển cảnh và cuộn tự động. Hiện trạng thái cuối ngay. Không phụ thuộc vào sự kiện kết thúc animation để mở khóa, chuyển focus hoặc gửi lệnh.

### Chuyển trang và đổi vùng làm việc

- [useSurfaceTransition](../../src/frontend/src/hooks/useSurfaceTransition.ts) làm hiện phần nội dung mới trong 180 ms sau khi trang đăng ký với khung dùng chung. Thanh bên giữ nguyên. Khi chuyển giữa bảng, lịch và phòng, nội dung dịch theo hướng của tab tối đa 5 px trong 200 ms. Lọc hàng chờ chỉ đổi độ hiện trong 140 ms. Không gắn lại toàn trang theo URL, giữ bản chụp màn hình cũ hoặc trì hoãn lệnh ghi để đợi hiệu ứng.
- Chỉ chạy theo lựa chọn điều hướng. Dữ liệu mới, đồng hồ, mất quyền, đăng xuất và cảnh báo không chờ chuyển cảnh. Hủy hiệu ứng cũ khi đổi nhanh hoặc người dùng bật giảm chuyển động. Dùng lớp hiện hành cho ngăn, hộp thoại và menu.
- Keyframe dùng chung tham chiếu qua biến `--key-cf-*` từ tokens.css để CSS Modules giữ đúng tên khi dựng web. API Web Animations dùng mili giây, cần quy đổi cả giá trị CSS viết bằng giây sau khi tối ưu. Kiểm thời lượng và sự kiện mở trên bản dựng thật, không chỉ đọc CSS hoặc xem ảnh tĩnh.
- Tham khảo [transitions.dev](https://github.com/Jakubantalik/transitions.dev) về bộ token và giảm chuyển động, [Motion](https://github.com/motiondivision/motion) về điều khiển hoạt cảnh theo trạng thái và [transition.css](https://github.com/argyleink/transition.css) về chọn một chuyển cảnh cho mỗi vùng. Dùng CSS và Web Animations sẵn có, không sao chép mã hay thêm gói.

## 5. Tái sử dụng trước khi viết mới

1. Tìm component trong dự án. Nếu đã có cùng hành vi, dùng lại hoặc bổ sung biến thể. Trước khi tự viết hiệu ứng, kiểm [React Bits](https://reactbits.dev/get-started/introduction) và ưu tiên bản TypeScript + CSS phù hợp React 19, Vite và CSS Modules.
2. Đánh giá [Glass Surface](https://reactbits.dev/components/glass-surface) cho thanh nổi, [Swipe Toast](https://reactbits.dev/micro/swipe-toast) cho thông báo, [Squish Switch](https://reactbits.dev/micro/squish-switch) cho công tắc, [Rubber Segment](https://reactbits.dev/micro/rubber-segment) cho nhóm lựa chọn. Giảm độ nảy theo bảng thời gian. Luôn có thao tác bàn phím và nút thay cho vuốt. Đây là ứng viên để review.
3. Kiểm nguồn, phiên bản hoặc commit, [giấy phép và thông báo đi kèm](https://github.com/DavidHDev/react-bits/blob/main/LICENSE.md), phụ thuộc, kích thước tải, thao tác cảm ứng, focus và giảm chuyển động. Ghi lý do chọn hoặc loại trong review. Nếu không phù hợp, ưu tiên điều khiển HTML chuẩn hoặc thư viện truy cập được đã có, bổ sung CSS tối thiểu. Không nhập cả thư viện hiệu ứng cho một nút.
4. Tổ chức trong `src/frontend/src` theo trách nhiệm. Chỉ tạo tệp khi có nhu cầu thật.

| Vị trí đích | Trách nhiệm |
|---|---|
| `app/` | Shell, điều hướng, phiên và nơi gắn vùng toast một lần. |
| `shared/styles/` | Biến màu, khoảng cách, chữ, độ nổi, chuyển động và chế độ hỗ trợ dùng chung. |
| `shared/ui/` | Button, Field, Modal, Drawer, Toast, Table, trạng thái rỗng và các biến thể. Bọc component ngoài tại đây. Không gọi API nghiệp vụ. |
| `features/<nghiệp vụ>/` | Dữ liệu, quyền, lệnh, nội dung cụ thể và thành phần chỉ dùng trong tính năng. Không nhập trực tiếp UI nội bộ của tính năng khác. |

Dùng lại `features/Confirmation.tsx` khi chưa tách. Khi chuyển vị trí, chuyển người dùng cũ sang cùng một triển khai có kiểm thử. Không duy trì hai bộ modal. Màu hiện có ở [App](../../src/frontend/src/app/App.module.css) và [Nguồn lực](../../src/frontend/src/features/resources/Resources.module.css) còn khác nhau. Hợp nhất theo từng phần được giao, kể cả portal.

### Khung chọn component

Dùng một bộ giao diện ClinicFlow. Đối chiếu mẫu theo nhu cầu dưới đây trước khi viết mới. Khi có nhiều thư viện trùng chức năng, chọn một cách tương tác phù hợp và triển khai trong component chung. Không đưa dữ liệu khám vào dịch vụ trực tuyến. Giữ bản chạy độc lập với CDN giao diện.

| Nhu cầu | Nguồn tham khảo | Giới hạn áp dụng |
|---|---|---|
| Phản hồi ngay tại nút | [beUI](https://beui.dev/micro-interactions/copy-button), [Arc UI](https://uiarc.dev/components/copy-button) | `CopyField` chuyển biểu tượng và nhãn sau khi chép thành công. Nếu bị chặn, chọn sẵn văn bản. Giữ xác nhận nghiệp vụ riêng. |
| Chuyển động ngắn | [Bencho](https://bencho.dev/about), [Kobra](https://kobra.systems/), [Transitions.dev](https://transitions.dev/terms.html) | Dùng token chung, không âm thanh tự phát. Hỗ trợ giảm chuyển động, không làm chậm ghi nhận. |
| Bố cục, bảng và bộ lọc | [BoardUI](https://www.boardui.com/license) | Duy trì phân cấp tiêu đề, hàng dữ liệu và một hành động chính. Hàng chọn dùng nền nhẹ, giữ focus bàn phím. |
| Biểu đồ | [EvilCharts](https://evilcharts.com/docs/recharts/installation) | Chỉ dùng cho số liệu có căn cứ, giữ số và nhãn đọc được, kiểm chi phí phụ thuộc trước khi nhập. |
| Lớp nổi và hình ảnh | [Liquid Glass UI](https://liquidglass.onemorethink.dev/docs), [HorizonX](https://horizonx.so/) | Kính nhẹ cho lớp nổi. Form, bảng, dữ liệu đối chiếu và cảnh báo giữ nền đặc. Không dùng hiệu ứng nền trang trí trong luồng khám. |

Các liên kết được đối chiếu từ tên trên ảnh, cần xác minh đúng dự án và giấy phép của từng thành phần trước khi sao chép mã hoặc tài nguyên. 7.49 áp dụng cách tương tác của hai nút Copy trên bằng React và CSS Modules sẵn có. Không nhập mã nhà cung cấp, không thêm gói, font, âm thanh hoặc khóa dịch vụ. Không suy ra quyền dùng bản Pro từ nhãn miễn phí.

## 6. Kiểm trước khi nghiệm thu UI

- Chạy `npm run lint` để kiểm chiều import bằng [TypeScript AST](../../scripts/architecture.mjs). Các thư mục `apis`, `types`, `shared`, `utils` không nhập từ `pages` hoặc `features`. Các hook và component dùng chung không nhập từ trang. Mỗi trang chỉ nhập phần riêng của chính trang đó. Khi tách hợp đồng hoặc component cũ, bỏ đúng ngoại lệ tương ứng trong `priorWebEdges` và chạy lại [kiểm thử kiến trúc](../../tests/unit/architecture.test.mjs).
- Đối chiếu cùng tác vụ trên hai trang dùng chung. Kiểm 1440×900, 1024×768 và 390×844 khi có di động. Thử bàn phím, chuột, cảm ứng, focus, zoom 200%, giảm chuyển động và nền đặc. Đo tương phản trên nền thực tế, tối thiểu 4,5:1 cho chữ thường và 3:1 cho dấu hiệu nhận diện điều khiển thiết yếu.
- Thử lưu thành công, nhấn đôi, lỗi cạnh trường, hủy có nháp, mất phản hồi, thu hồi quyền, đổi người và SSE khi đang chọn. Quan sát thanh điều hướng có bị dựng lại, vị trí nhảy, toast lặp hoặc thông báo lộ dữ liệu. Đo bằng React Profiler và Performance khi thay đổi shell hoặc danh sách lớn.
- Ghi màn hình, vai trò, trạng thái, component dùng lại, nguồn ngoài nếu có và kết quả kiểm. Ảnh tĩnh chỉ chứng minh bố cục. Kiểm tương tác và chuyển động trên trình duyệt, ghi riêng phần chưa chạy.

Tham khảo [Apple · Meet Liquid Glass](https://developer.apple.com/videos/play/wwdc2025/219/), [Apple · Motion](https://developer.apple.com/design/human-interface-guidelines/motion), [W3C · Modal](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/), [Status Messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html), [Motion](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html), [Contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) và [Non-text Contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html).
