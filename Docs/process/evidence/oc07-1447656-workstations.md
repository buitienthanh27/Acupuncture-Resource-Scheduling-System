# OC-07 · Va chạm dữ liệu giữa các trạm

02/01/2027 · Bản local phát triển từ [1447656](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/1447656398862a9c54f04021488ae4445f1ed52e). Bổ sung cho [đối chiếu bảy module](oc07-1447656-fields.md). Dùng Chrome 159, các phiên tách biệt trên một PC và PostgreSQL 18 tạm. Mỗi ca khởi tạo dữ liệu giả riêng. Không dùng VPS, tài khoản thật, máy chủ Transport hoặc dữ liệu phòng khám.

## Kết quả theo màn hình

| Tình huống và cách thử | Kết quả cần có | Đối chiếu thực tế |
| --- | --- | --- |
| Hệ thống → Mẫu phân quyền. Chủ phòng khám và Quản trị viên cùng mở mẫu Hướng dẫn v1. Một bên chọn Nhận hướng dẫn, bên kia chọn Hoàn tất hướng dẫn. | Không tự gộp hai bộ quyền hoặc dùng lần ghi cuối để ghi đè. | Hai PATCH cùng v1 được giữ tới khi cả hai sẵn sàng. Một 200, một 409 STALE_REVISION. Nháp bị từ chối còn nguyên lựa chọn. Cả hai đọc cùng v2. Đúng một ROLE_TEMPLATE_UPDATED theo ID mẫu và người ghi. |
| Lặp ca mẫu bằng hai tài khoản khác nhau chỉ có ADMIN. | Cùng quy tắc dù hai bên ngang quyền. | Đạt. Kiểm vai trò và hai ID khác nhau, tập quyền v2 khớp chính xác yêu cầu được chấp nhận. Không cố định ai thắng. |
| Điều phối → CF7-06 → Phân thủ công → G03 → Bác sĩ mẫu B → Xem lại phân công. Ở vị trí Thực hiện, mở Giờ của tôi, rút giờ kết thúc một phút. Tính lại và mở xác nhận ở Điều phối, rồi rút thêm một phút. | Cả hai lần phải đóng xác nhận, giữ lý do, giường và người còn hợp lệ. Chỉ cho phân sau khi tính lại. | Đạt. Hai nhật ký MY_HOURS, hai phiên bản phương án mới. Chưa phát lệnh phân từ UI. Gửi thử lệnh đầu bị 409 STALE_REVISION. Sau tính lại lần hai, đúng một dòng điều trị giữ G03, chưa có giờ bắt đầu thực. |
| Bàn khám → Nhờ Hồ sơ nhập → CF7-01. Trạm Hồ sơ thứ nhất thay Cứu bằng Xoa bóp, đã mở xác nhận gửi. Bác sĩ thu hồi và giao lại cho tài khoản Hồ sơ thứ hai. | Trạm thứ nhất không còn thấy CF7-01, trạm thứ hai nhận đúng yêu cầu của bác sĩ và tự đối chiếu. | Đạt. Hộp xác nhận cũ tự đóng, không có POST gửi nháp. Yêu cầu đọc cũ trả 404. Người nhận mới thấy Điện châm và Cứu, chưa tích đối chiếu. |
| Lặp ca giao lại, lần này giữ lệnh gửi thật của trạm cũ trên đường truyền cho đến sau khi trạm mới nhận việc. | Máy chủ từ chối lệnh cũ, không ghi đè hoặc ký thay. | Đạt. HTTP 404 WORK_NOT_FOUND. Trạm cũ không còn hiển thị CF7-01. Trạm mới tự đối chiếu và gửi thành công. |

Trong cả hai ca nháp, truy vấn theo đúng lượt trả về bốn phiên bản theo thứ tự REQUESTED → RECALLED → REQUESTED → SUBMITTED. Chỉ v4 đang có hiệu lực, đúng tài khoản nhận mới gửi. Chưa có dòng trong treatment_orders cho lượt thử. Đây là quy trình bác sĩ thu hồi rồi giao lại, không bổ sung quyền tự chuyển nháp cho nhân viên Hồ sơ.

## Tái hiện

Cả năm lệnh dưới đây đã chạy lại thành công từ mã dự án sau khi tích hợp. Không cần sửa thêm mã ứng dụng cho ba nhóm này. [Kiểm mẫu và giờ làm](../../../scripts/oc07-workstation-races.mjs) dùng phiên đăng nhập riêng. [Kiểm bàn giao](../../../scripts/demo/book-reassignment.mjs) dùng lại luồng nhập sổ của bài Bàn khám.

Dùng [môi trường kiểm thử cục bộ](../../../README.md) với CSDL thử biệt lập và bản web đã dựng. Đặt biến `CLINICFLOW_SHOTS` vào một thư mục riêng cho từng ca nếu cần chụp. Chạy từng dòng sau từ gốc dự án.

```powershell
node --env-file=.env scripts/oc07-workstation-races.mjs --headed
node --env-file=.env scripts/oc07-workstation-races.mjs --two-admins --headed
node --env-file=.env scripts/oc07-workstation-races.mjs --shift --headed
node --env-file=.env scripts/oc07-clinical-smoke.mjs --book-draft --book-reassign --headed
node --env-file=.env scripts/oc07-clinical-smoke.mjs --book-draft --book-reassign --late-draft --headed
```

Hai bộ cũ `scripts/system-smoke.mjs` và `scripts/system-reconnect-smoke.mjs` cũng đạt. Kiểm sửa lịch chung từ hai trạm, thay mẫu đã gán, giữ nháp đúng phiên sau mất mạng, thu hồi và đăng nhập bằng tài khoản khác. Bộ ảnh gửi riêng có 34 ảnh, 25 mục, hỗ trợ xem 1∶1. Đã mở và giải mã toàn bộ ảnh trong Chrome ở khung xem 1440, 1024, 390 và 320 px. Không phải mọi bước cùng được chụp trên mọi kích thước.

## Hồi quy G5

Đã chạy `npm run verify:local` trên CSDL thử riêng. Đạt 28/28 bước theo thứ tự của [bộ kiểm hiện hành](../../../scripts/web/local-checks.mjs). Mất 25 phút 32 giây, gồm các khoảng chờ vận hành thật của bài thử. 725/725 bài ứng dụng trong 96 tệp, 188/188 bài PostgreSQL trong 58 tệp và 41/41 bài kiểm gói. Các nhóm này đã nằm trong 28 bước.

- Hai trạm xác nhận trên cùng phiên bản chỉ ghi một quyết định. Bài một giường, đổi quyền, máy dùng chung và đối chiếu qua nửa đêm đạt. Mã 403 của bài W9 xuất hiện khi chủ động thu hồi quyền xác nhận.
- Ba kỳ gồm 4 lượt, 7 công đoạn và 5 lần thực hiện. Sau đính chính, 80.000 đồng giá trị nội bộ chuyển từ kỳ 2 sang kỳ 1, kỳ 3 không đổi. Tổng 410.000 đồng giữ nguyên. Chỉ hai kỳ liên quan cần xuất lại, cả ba tệp gốc còn nguyên.
- Bản thử có thay đổi local trên nền 1447656. G5 chạy trước khi đưa các kịch bản bổ sung từ thư mục tạm vào thư mục scripts. Sau đó đã đối chiếu lại toàn bộ 417 tệp của bản dựng. Không thay đổi mã ứng dụng sau G5. Giữ nguyên danh sách 28 bước và tách kết quả thử bổ sung. Không dùng chứng cứ này cho phát hành từ commit sạch.
- Biên bản máy tại `tmp/oc07-check-EDwuba/checks.json`, SHA-256 `2dc2761cde5b7669d1cb896714088e899a908a8025014de0a1950dfd9e81b140`. SHA-256 gói kiểm tra `713f4abdac5bf41f3cb2e1b95faed945633232aeacf0b9c1cb925e922f78ac07`.

## Căn cứ

- [OpenSpec theo vị trí](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) POS-01-S5/S6, POS-08-S1/S2, POS-29-S4/S7. [Quy tắc nhiều trạm](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md) LAN-04-S5/S6/S7. Các thử nghiệm bổ sung không thay thế nghiệm thu trên thiết bị thật.
- [Trao đổi 22/12, tệp 5](../../requirements/oc07-2026-12-22/5.md) tại 07:40–10:00, 39:35–40:00, 46:45–48:10 và 59:00–60:40. Đối chiếu người thực sự đi làm, chuyển chỉ định, nhiều màn cùng nguồn và tách kế hoạch khỏi giờ thực.
- [Điều 52 Thông tư 32/2023/TT-BYT](https://soytequangninh.gov.vn/upload/1002610/20240105/Thong_tu_32_2023_TT-BYT_Quy_dinh_chi_tiet_mot_so_dieu_cua_Luat_Kham_benh_chua_benh_df434dafab.pdf#page=41) là căn cứ tham chiếu cho tính chính xác khi ghi chép. Cơ chế giữ phiên bản, phân quyền và từ chối lệnh cũ là lựa chọn triển khai OC-07. Không suy ra quyền chuyên môn từ tên tài khoản.
