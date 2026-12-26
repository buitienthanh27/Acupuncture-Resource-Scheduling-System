# OC-07 · 7.25 · Định danh, theo dõi đợt mở và nhập lịch sử

Bản duyệt ngày 26/12/2026 trên nền Git `f9c7b96`. Mục 7.25 kiểm trải nghiệm của module Bệnh nhân trên website. Bộ ảnh `ClinicFlow-OC07-725.html` có 18 tình huống, mỗi tình huống có ảnh 1440×900 và 390×844. Toàn bộ là dữ liệu giả. Chọn kích thước phía trên ảnh hoặc dùng mũi tên trái và phải để chuyển tình huống.

## Duyệt từng thao tác

| Ảnh | Màn hình | Cách dùng và kết quả |
| --- | --- | --- |
| 01 | Tiếp nhận hoặc Danh sách bệnh nhân | Khi tạo hồ sơ, nhập thông tin đã đối chiếu rồi chọn **Kiểm tra và lưu**. Nếu trùng số căn cước, phần mềm khóa tạo mới. So sánh năm sinh, ngày sinh nếu được xem, mã nội bộ và đuôi điện thoại nếu có. Chọn **Sửa thông tin** để quay lại nháp. Sau khi sửa phải đối chiếu lại. |
| 02 | Chọn hồ sơ | **Chọn hồ sơ** rồi xác nhận bỏ nháp. Mở dòng theo mã để kiểm tra hồ sơ cũ. Việc tra cứu không tự mở lượt, gộp hay sửa số. Nút đính chính chỉ có khi được cấp quyền. |
| 03 | Nhiều người cùng tên | Đối chiếu từng trang 50 hồ sơ, chọn **Xem trang tiếp** ở chân ngăn. Nếu là người khác, tới cuối danh sách mới xác nhận tạo riêng. Trùng số căn cước vẫn bị khóa. |
| 04–06 | Bệnh nhân → Theo dõi đợt mở | Chỉ Tiếp nhận có quyền được cấp thủ công. Nhập ngày hoặc dùng lịch, bấm **Áp dụng** hay Enter. Ngày mốc đang lọc và ngày tính số ngày chờ hiển thị riêng. Ngày mới chưa áp dụng có nhắc. **Chưa bắt đầu** dùng ngày xác nhận chỉ định của chính đợt này. **Đã bắt đầu** dùng lần bắt đầu điều trị gần nhất kể cả dừng bảo lưu. Danh sách chỉ đọc. |
| 07–08 | Nhập lịch sử | Tài khoản đủ quyền mở `/intake/history-import`, tải mẫu nếu cần, chọn tệp Excel và xem trước. Có thể bỏ qua khi không có lịch sử. Lọc theo trạng thái, tìm tên không dấu hoặc mã. Kết quả rỗng không giữ chi tiết cũ. Bật **Đối chiếu chuyên môn** khi được phép, kiểm gói, người thực hiện và chứng từ. Chỉ dùng lựa chọn chung khi đúng cùng gói, trạng thái và đủ điều kiện. |
| 09 | Xác nhận ghi | Sau xác minh, bỏ chọn chế độ chuyên môn và xem trước lại cùng tệp. Chọn nhóm hợp lệ trong danh sách đang lọc. Kiểm mã, lý do và chứng từ trước khi xác nhận. Đổi từ khóa hoặc bộ lọc sẽ hủy lựa chọn và xác nhận cũ. Esc hủy hộp thoại trước khi ghi. |
| 10 | Mất phản hồi | Trong cùng màn hình, **Gửi lại cùng lệnh** gửi nguyên nội dung và khóa của lần vừa xác nhận. Các trường sửa bị khóa trong khi chưa rõ kết quả. Không tự gửi lại. Khóa và nội dung chỉ ở bộ nhớ phiên màn hình. Sau khi tải lại hay đổi phiên phải mở tệp và đối chiếu lại. |
| 11–12 | Cần sửa | Khi ghi xong, bộ lọc **Cần sửa** đưa về năm nhóm còn lỗi. Ví dụ nhóm XL725-097 thiếu mã lần thực hiện ở dòng 103. Các giá trị ở chi tiết này chỉ dùng xem trước. Tải CSV lỗi theo mã, dòng, trường và lý do, sửa tệp gốc rồi đối chiếu lại. |
| 13 | Đã xử lý | Mở lại cùng tệp để kiểm các buổi **Đã có**. Không chọn ghi lại các nhóm đã nhập. |
| 14–18 | Rà các thao tác sẵn có | Tìm tại quầy, tạo và tiếp nhận, danh sách, lịch sử theo khoảng ngày và lượt hôm nay. Kiểm phân biệt hồ sơ với lượt, lượt hẹn quay lại với người có mặt. |

## Căn cứ và ranh giới

- [Trao đổi 5](../../requirements/oc07-2026-12-22/5.md) đoạn 33:15–36:35 và 50:00–52:35, [trao đổi 6](../../requirements/oc07-2026-12-22/6.md) đoạn 10:55–12:20 và [trao đổi 9](../../requirements/oc07-2026-12-22/9.md) đoạn 00:00–01:12. Quầy cần tìm nhanh, phân biệt người trùng tên, giữ một mã nội bộ, nhập lịch sử khi có nguồn để đối chiếu.
- Tham chiếu bối cảnh hồ sơ và bảo vệ dữ liệu theo [Luật Khám bệnh, chữa bệnh](https://vanban.chinhphu.vn/?docid=207396&pageid=27160), [Luật Bảo vệ dữ liệu cá nhân](https://vanban.chinhphu.vn/?classid=1&docid=214590&pageid=27160) và [Thông tư 32/2023/TT-BYT, Điều 52](https://soytequangninh.gov.vn/upload/1002610/20240105/Thong_tu_32_2023_TT-BYT_Quy_dinh_chi_tiet_mot_so_dieu_cua_Luat_Kham_benh_chua_benh_df434dafab.pdf#page=41). Các thao tác và mốc tính ở đây theo quyết định của khách và [OpenSpec POS-16–18](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md). Không thay đổi quy trình chuyên môn, tự chẩn đoán hay xác nhận tuân thủ pháp lý.
- POS-17-S3 chỉ kiểm ẩn ảnh, ảnh nhỏ và đường thao tác ảnh trên giao diện hiện hành. Chưa có quyền lưu và thời hạn giữ ảnh được duyệt. Chưa kiểm truy cập ảnh thật với tổ hợp hai quyền. QR và ảnh vẫn hoãn ở 4.27, 5.14, phần ảnh của 6.15 và 7.36.
- POS-18-S3 dùng một tài khoản thử `leader` có đủ quyền sẵn có, không cấp thêm quyền. Không suy ra các tài khoản Tiếp nhận được xác minh hay ghi. 4.28, 6.15 và 7.35 còn phần riêng về nối đợt dở và phân quyền từng bước nhập. Không đổi API, schema, RBAC hay điều kiện đủ để ghi.

## Bằng chứng kiểm thử

CSDL thử cục bộ `clinicflow_test`, PostgreSQL 18.7, schema tách theo lần chạy. Chrome 159 có cửa sổ, dùng Playwright. Điện thoại và tablet mô phỏng theo kích thước trình duyệt. Chưa thử trên thiết bị vật lý.

| Hạng mục | Kết quả |
| --- | --- |
| Build, typecheck, lint và kiến trúc | Đạt. Trang [HistoryImport](../../../src/frontend/src/pages/HistoryImport/HistoryImport.tsx) dùng hook, type, API qua HTTP chung. Chi tiết nhập lịch sử dùng chung với Nhập bù. Vite có cảnh báo chỉ thị `use client` của thư viện. |
| `npm test` | 456/456 trong 67 tệp. Bốn ca mới kiểm CSV lỗi, phản hồi thiếu nhóm, sai tài khoản hoặc mất quyền, hủy khi rời trang. |
| `npm run test:pg` | 165/165 trong 57 tệp, gồm bộ nhập lịch sử và gửi lại của INT-10/13/14. |
| [Định danh và phân quyền](../../../scripts/web-access-smoke.mjs) | Đạt 1.200 hồ sơ qua 24 trang, trùng số khác năm, quay lại sửa năm, mở một hồ sơ, không hiện ảnh hay số đầy đủ ở kết quả. Kiểm thu quyền và mất kết nối. |
| [Theo dõi](../../../scripts/demo/course-tracking.mjs) | Đạt hai mốc cùng cách ngày tra cứu 2 ngày, loại đợt cũ, nháp và chờ xác minh, thử khoảng ngược, rỗng, phân trang, thu quyền, đóng SSE và từ chối API. |
| [Nhập lịch sử](../../../scripts/oc07-history-smoke.mjs) | Đạt quy trình từ tệp Excel tới CSDL. Ngắt phản hồi sau khi máy chủ ghi, so sánh hai lần gửi cùng khóa và nội dung. Cả trước và sau thử lại đều có đúng 95 bệnh nhân, 95 đợt, 95 lượt của tệp. Không thêm giữ chỗ, phân công, quyết định kết thúc, hoàn thiện hay ra viện. CSV còn đúng 5 mã. |
| [Web hiện hành](../../../scripts/web-smoke.mjs) | Đạt kiểm tra 21 trang, ba tài khoản, tải lại, Excel, SSE và đăng xuất. |
| Kích thước và báo cáo | Theo dõi và Nhập lịch sử kiểm tràn ở 1440×900, 1024×768, 390×844 và 320×680. Có thao tác bàn phím, chạm, giảm chuyển động. Bộ duyệt kiểm giải mã 36 ảnh và kích thước gốc ảnh điện thoại. |

Để chạy lại trên bộ thử cô lập đã cấu hình, build web trước rồi chạy `node --env-file=.env scripts/web-access-smoke.mjs --headed`, `node --env-file=.env scripts/oc07-clinical-smoke.mjs --course-tracking --headed` và `node --env-file=.env scripts/oc07-history-smoke.mjs --headed`. Đặt `CLINICFLOW_SHOTS` tới thư mục ảnh thử có sẵn khi cần chụp.
