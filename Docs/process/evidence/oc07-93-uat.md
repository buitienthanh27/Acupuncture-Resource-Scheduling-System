# OC-07 · 9.3 · Phiếu kiểm bốn ngoại lệ

**Nghiệm thu của phòng khám · Chưa chạy (0/4).** Ngày chuẩn bị 28/12/2026. Mốc nguồn `80c5e6d` trên `main` cộng các thay đổi local sau 9.1. [Dấu kiểm và kết quả tự động](oc07-93-local.md). Khi đổi bản phải ghi lại bản thực sự diễn tập. Ảnh Chrome và kết quả kỹ thuật chỉ dùng để đối chiếu.

## Chuẩn bị buổi thử

- Chủ dự án chọn bản thử và phân người thực sự phụ trách. Mỗi vị trí dùng một phiên riêng, đúng quyền được giao. Dùng người bệnh giả, ghi mã ca thử. Người ghi thay và người làm thật trong kịch bản cần hai tài khoản khác nhau.
- [Cách chạy web local](../../../README.md) và [bốn tình huống nguồn](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md). Vào `/worklist` sau khi chọn đúng vị trí. Bộ thử tự động dùng dữ liệu, cổng và phiên tách biệt rồi tự thu dọn. Các mã mẫu dưới đây giúp đọc ảnh, có thể khác trên bản diễn tập.
- Với mỗi ca, ghi quan sát từ cả hai phía trước khi đối chiếu với ảnh. So mã bệnh nhân, đợt, lượt, lần khám hoặc bước, phiên bản, người thực hiện, người ghi và giờ. Tải lại và đối chiếu ở vị trí thứ hai. Đổi quyền hoặc việc đã bàn giao phải được kiểm lại ở máy chủ.
- Chỉ người thử ghi kết quả, phạm vi, ngày giờ và xác nhận phần mình đã làm. Nếu gặp lỗi, lưu mã lỗi và bước tái hiện bằng dữ liệu giả, ghi người xử lý và kết quả kiểm lại riêng. Không dán thông tin thật, cookie hay thông tin đăng nhập. Không đủ quyền, dữ liệu hoặc người đối chiếu thì ghi rõ vướng mắc, giữ mở.

## 01 · Tiếp nhận và bác sĩ · POS-02-S3

**Chuẩn bị.** Người quay lại cùng đợt, tiến độ 3/10. Sổ thiếu căn cứ, nội dung khác chỉ định hoặc bản đã được thay thế. Cần quầy có quyền tiếp nhận và người có quyền xem xét chỉ định.

1. Tìm người bệnh, mở **Đối chiếu sổ**. Nếu nội dung khác, dừng tại bước đối chiếu. Không xác nhận khớp thay người dùng.
2. Thử riêng ca hai trạm. Khi quầy đã mở bản còn khớp, trạm có quyền cập nhật nguồn trước khi quầy bấm **Tiếp nhận theo sổ**. Kiểm tra cảnh báo và yêu cầu xác minh lại.
3. Xem **Lượt hôm nay** và kiểm bảng Điều phối. Chỉ sau khi có đủ căn cứ mới dùng lại chỉ định theo sổ. So mã lượt trước và sau, kể cả sau F5.

**Cần thấy.** Trường hợp bản đổi vẫn giữ một lượt chờ chỉ định, không tự áp dụng bản cũ hay mới. Chưa giữ giường. Đối chiếu lại dùng đúng lượt, vẫn phải xác nhận đo nếu chưa đo. Không cộng buổi từ số 3/10.

**Đã diễn tập bằng máy.** BROWSER-01 dùng số tổng hợp 3/10 giả lập. Tăng phiên bản nguồn sau khi xem, nhận `NOT_APPLIED / RECHECK_REQUIRED`. Kiểm tại CSDL không có chỉ định hay phiên điều trị cho lượt vừa mở. Đối chiếu lại vẫn một mã lượt. Cần nhân viên đối chiếu tình huống sổ giấy thiếu căn cứ và sổ khác nội dung tại quầy.

## 02 · Bác sĩ và Điều phối · POS-03-S2

**Chuẩn bị.** Bác sĩ đã nhận và bắt đầu khám trên lượt có mặt, đủ điều kiện khám. Đã có nhận định nhưng thiếu tổng buổi.

1. Ở **Bàn khám**, nhập nhận định, để trống tổng buổi. Chọn **Lưu kết quả và trả bàn**. Kiểm hậu quả trước khi xác nhận **Trả bàn**.
2. Điều phối kiểm bàn, người, đệm và giường. Bác sĩ mở lại đúng lượt tại **Bổ sung chỉ định**, bổ sung phần thiếu khi đã có căn cứ rồi ký theo quyền.

**Cần thấy.** Lưu nhận định và chờ bổ sung. Không mặc định lưu nháp chỉ định chưa ký. Bàn và người có đệm sau giờ kết thúc, chưa giữ giường. Sau khi bổ sung vẫn đúng lần khám cũ, có một chỉ định.

**Đã diễn tập bằng máy.** CF7-01 chuyển `PENDING_ORDER_DETAILS`. Một lần khám đã kết thúc, cả hai khoảng giữ thực tế có đệm dương, giường trống trên lượt. Một chỉ định nối cùng mã lần khám sau khi bổ sung. Cần bác sĩ rà nội dung trên giấy và Điều phối kiểm mốc có thể dùng lại bàn theo cấu hình tại cơ sở.

## 03 · Điều phối và KTV · POS-04-S4

**Chuẩn bị.** Bước đã thực hiện thực tế, chưa được xác nhận trên hệ thống. Có KTV được giao, một tài khoản Điều phối có quyền ghi thay riêng và một tài khoản không có quyền đó.

1. Mở chi tiết giường. Kiểm tài khoản thiếu quyền không có lệnh ghi thay. Với tài khoản đủ quyền chọn **Ghi thay** ở đúng bước. Đối chiếu KTV, căn cứ, giờ hoàn tất thực tế và lý do.
2. Thử sai người, giờ ngoài công đoạn hoặc để trống lý do. Sau đó dùng dữ kiện hợp lệ, rà hộp xác nhận rồi ghi một lần. KTV thử xác nhận lại từ dữ liệu cũ.
3. So nhật ký và màn hình giường trước khi trả giường. Kiểm hai thời điểm thực hiện và ghi nhận. Phân biệt báo của người làm với trường hợp Điều phối đã trực tiếp xác minh.

**Cần thấy.** Chặn thiếu quyền hoặc dữ kiện. Một lần hoàn tất, một nhật ký đúng người ghi, đúng KTV, lý do và căn cứ. Giữ giường đến khi có thao tác trả hợp lệ. Không sinh lần làm thứ hai.

**Đã diễn tập bằng máy.** CF7-04 trên G01. Lệnh thiếu quyền bị từ chối, thử lại cùng khóa trả cùng biên nhận, đổi nội dung cùng khóa và lệnh KTV trên bản cũ trả 409. Kiểm riêng ID, căn cứ, thời điểm, lý do và số nhật ký. Cần KTV và Điều phối xác nhận cách nhận biết người thật, giờ thật ở ca đông.

## 04 · Hồ sơ và người có quyền đính chính · POS-05-S4

**Chuẩn bị.** Hồ sơ đã hoàn thiện, có lịch sử kiểm và ngày đã xuất. Người được giao Hồ sơ chỉ kiểm phần được phân quyền. Người có thẩm quyền sửa dữ kiện thực hiện qua luồng đính chính riêng.

1. Đối chiếu bản đã hoàn thiện rồi thử sửa người thực hiện và giờ của buổi cũ. Mở **Hồ sơ → Cần kiểm lại thủ thuật**. So hai phiên bản, căn cứ và lịch sử cũ.
2. Thử ra viện khi còn mục chưa kiểm. Đối chiếu từng mục. Thử người ngoài phân công, gửi lại lệnh và mở phiên bản cũ.
3. Kiểm thêm trường hợp đã ghi ra viện rồi mới có đính chính. Đối chiếu mốc ra viện, người ghi, số buổi, tài nguyên và ngày còn nhắc xuất lại.

**Cần thấy.** Còn việc thì yêu cầu rà lại. Việc kiểm không sửa thay nội dung chuyên môn. Không ghi ra viện hai lần, mở lại giường hoặc xóa lịch sử cũ. Nhắc xuất lại vẫn nằm trên đúng ngày đến khi xuất lại hợp lệ.

**Đã diễn tập bằng máy.** Đã thử hai thứ tự đính chính và ra viện. Cả hai giữ đúng một lần ra viện và nhắc xuất lại.

**Phần người phụ trách kiểm.** Đối chiếu lịch sử, bản giấy, thời gian thực tế, tài khoản được giao và quy trình xuất lại của cơ sở. Kết quả kỹ thuật riêng ở [bảng kiểm local](oc07-93-local.md).

## Biên bản của người thử

Ghi tên bản và dấu kiểm, môi trường, trạm, ngày giờ và múi giờ, người điều hành. Sao chép dòng nếu có nhiều người thử hoặc phải thử lại. Mỗi người xác nhận riêng. Cột ký để trống đến khi người đó thực sự kiểm.

| Mã | Vị trí đối chiếu | Quan sát thực tế và mã bằng chứng | Kết quả | Lỗi, người xử lý và lần thử lại | Người thử, giờ và xác nhận |
| --- | --- | --- | --- | --- | --- |
| 01 | Tiếp nhận | | Chưa chạy | | |
| 01 | Bác sĩ | | Chưa chạy | | |
| 02 | Bác sĩ | | Chưa chạy | | |
| 02 | Điều phối | | Chưa chạy | | |
| 03 | Điều phối | | Chưa chạy | | |
| 03 | KTV | | Chưa chạy | | |
| 04 | Hồ sơ | | Chưa chạy | | |
| 04 | Người được quyền đính chính | | Chưa chạy | | |

Đây là cách chia việc diễn tập. Không cấp quyền mới cho các vị trí. Phần đi xuyên sáu vị trí, gồm cả Hướng dẫn, được quản lý riêng ở 8.14. G6 vẫn cần bản phát hành cụ thể, thử ngoài máy local và các bằng chứng còn thiếu theo LAN-06-S1.

## Căn cứ áp dụng

- [6.m4a, 10:55–12:20](../../requirements/oc07-2026-12-22/6.md) về sổ và chỉ định, [5.m4a, 39:35–40:00 và 41:15–43:00](../../requirements/oc07-2026-12-22/5.md) về chỉ định và hồ sơ dở, [7.m4a, 07:55–11:40](../../requirements/oc07-2026-12-22/7.md) về giường thật và người thật. Cách xử lý ngoại lệ theo POS-02/03/04/05, W6, D07, POS-14, EXE-05/11 và RPT-04.
- [Thông tư 32/2023/TT-BYT, Điều 52 khoản 2](https://soytequangninh.gov.vn/upload/1002610/20240105/Thong_tu_32_2023_TT-BYT_Quy_dinh_chi_tiet_mot_so_dieu_cua_Luat_Kham_benh_chua_benh_df434dafab.pdf#page=41) là căn cứ đối chiếu yêu cầu nhận diện người ghi và thời gian trong bệnh án. Đã rà [Điều 2 Thông tư 25/2026/TT-BYT](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/7/25-byt.signed.pdf#page=2) về phần sửa đổi. Các quyền ghi thay, đệm, cách giữ lịch sử và nhắc xuất lại là lựa chọn của ClinicFlow. Kết quả thử chưa xác nhận phần mềm thay thế hồ sơ bệnh án chính thức.
