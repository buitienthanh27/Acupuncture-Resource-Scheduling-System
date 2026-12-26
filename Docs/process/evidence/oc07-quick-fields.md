# OC-07 · 7.24 · Nhập nhanh và đối chiếu trên web

Bản duyệt ngày 26/12/2026. Ảnh kèm theo trong ClinicFlow-OC07-724-ux.html là ảnh Chrome dùng dữ liệu giả, 31 tình huống ở 1440×900 và 390×844. Số giường và giờ có thể khác nhau giữa các lượt thử độc lập. Chọn 390 × 844 để xem ảnh điện thoại ở kích thước gốc khi đủ chỗ.

## Cách duyệt

Các mục 01–18 giữ thứ tự trong [hướng dẫn 7.24](oc07-interruption-exit-paper.md). Bảng sau bổ sung cách kiểm tại quầy. Các lệnh ghi vẫn phải qua kiểm quyền, phiên bản và điều kiện của máy chủ.

| Ảnh | Màn hình và người dùng | Cách thử và kết quả quan sát |
| --- | --- | --- |
| 01–02 | Điều phối có quyền dừng | Mở giường đang làm, chọn Dừng cả lượt. Chưa chọn cách tính và chưa ghi lý do thì chưa thể xác nhận. Chọn Bảo lưu, xem ảnh hưởng, Escape giữ nháp. Sau khi ghi mà mất phản hồi, đọc lại đúng lượt thấy giường vẫn chưa sẵn sàng. Chi tiết thực hiện mở riêng. |
| 03–04 | KTV được giao | Mở công việc chờ trả. Đồng hồ cạnh nút khóa hiển thị đệm còn lại, sau đó là thời gian vệ sinh. Ghi người bệnh đã rời giường và xác nhận sạch là hai lần xác nhận khác nhau. Hết giờ chỉ mở nút khi đủ quyền. |
| 05–06 | KTV trên máy dùng chung | Xác nhận và đăng xuất. Đổi công việc ở trạm khác làm mất hiệu lực nút xác nhận cũ. Chọn Xem dữ liệu mới để về công việc hiện tại. |
| 07–09 | Rời máy và đối chiếu | Khi mất phản hồi, đăng nhập lại đúng tài khoản. Trạng thái chưa ghi cần chủ động xác nhận lại. Đã ghi chỉ còn Đã xem. Khi chưa đọc được kết quả do mạng, chỉ có Kiểm tra lại. Không hiện thông tin bệnh nhân trong biên nhận. |
| 10–12, 19 | Giấy kết thúc đợt | Người có quyền tra đúng mã, chọn đợt, chọn người ký và người nhận. Gõ không dấu, Enter hoặc chạm để chọn. Ngày theo dd/MM/yyyy. Vẫn phải đối chiếu giấy. Hoàn thiện và ra viện kiểm riêng từng quyền. |
| 13–18 | Nhân viên Hồ sơ được giao | Yêu cầu sửa cần lý do. Kiểm tra bản đã lưu sau khi mất phản hồi. Xem trước và sau theo từng trường trên điện thoại, theo cột trên desktop. Xác nhận bản sửa qua hộp thoại. Bàn giao ở menu khi có hành động chính khác. Mở Lịch sử hồ sơ để rà từng lần kiểm. Không đổi người hoặc giờ ra viện. |
| 20–21 | Ghi thay và bảng điều phối | Chọn căn cứ, đối chiếu người làm thật và giờ thực tế trước khi xác nhận. Kiểm tra giờ trên màn hình và thời điểm gửi, người ghi, người thực hiện, nhật ký và giường trong CSDL. Kiểm cả phân công tay và tự động. |
| 22–23 | Bàn khám và KTV | Chọn nhóm bệnh, mã bệnh, gói và thủ thuật. Giữ nhận định theo bác sĩ. Các pha đang làm vẫn có đồng hồ riêng. |
| 24–26 | Bệnh nhân | Tìm và mở đúng hồ sơ được phép. Tạo và tiếp nhận cho nhập ngày sinh bằng số hoặc chọn lịch, giữ lựa chọn chỉ biết năm. Kiểm lịch sử, chuyển trang, nháp, thoát phiên và quyền xem. |
| 27 | Danh mục, phòng và giường | Thêm trạm → Phòng. Tìm theo tên không dấu, Escape chỉ đóng danh sách. Mở lại, chọn mã P01 bằng Enter. Thử ràng buộc phòng có trạm và kiểm quyền CRUD. |
| 28–30 | Báo cáo | Đổi ngày và phạm vi KPI. Xem nhân viên, thủ thuật, ra viện và Excel theo quyền. Một thủ thuật có bàn giao vẫn hiện một dòng với từng đoạn giờ. |
| 31 | Hệ thống | Thêm tài khoản, chọn vị trí cần nhân viên. Tìm nhân viên liên kết, thử kết quả rỗng, Escape giữ nháp. Thông báo thiếu nhân viên nằm cạnh trường, tách khỏi tên bộ chọn. |

## Giới hạn được giữ

- Rà các trường JSX hiện tại. Có 69 vị trí dùng SearchSelect và 20 trường dùng LocalDateField, tính theo vị trí khai báo trong mã nguồn. Không có nghĩa đã thử thủ công từng trường ở mọi tổ hợp quyền. Dùng lại select thật, giá trị ID, mục bị khóa, thư viện và token sẵn có. Lọc không phân biệt dấu ở bộ chọn chung. Các danh sách ngắn như trạng thái hoặc hướng quyết định giữ cách chọn trực tiếp.
- Gợi ý mở cho mã bệnh nhân đã có trong danh sách được cấp, tên trên phiếu nhập bù và nơi cất máy. Vẫn tra giấy kết thúc bằng đúng mã. Không tải toàn bộ hồ sơ, không tự chọn người ký, không suy quyền chuyên môn từ tên có trong danh sách. Giữ gõ tay khi không có nguồn đúng nghĩa, gồm nhận định, lý do và căn cứ gốc.
- Đối chiếu [trao đổi 5, 33:15–36:35](../../requirements/oc07-2026-12-22/5.md), [6, 10:55–12:20](../../requirements/oc07-2026-12-22/6.md) và [7, 01:15–02:30](../../requirements/oc07-2026-12-22/7.md) về giảm nhập lại, tìm người bệnh và chọn bệnh. Bảo toàn thời gian, người ghi theo [Điều 52 Thông tư 32/2023/TT-BYT](https://soytequangninh.gov.vn/upload/1002610/20240105/Thong_tu_32_2023_TT-BYT_Quy_dinh_chi_tiet_mot_so_dieu_cua_Luat_Kham_benh_chua_benh_df434dafab.pdf#page=41). Bộ chọn tham khảo [W3C APG](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/). Đây là điều chỉnh thao tác. Phạm vi hồ sơ chính thức và phân công chuyên môn giữ theo [đối chiếu nghiệp vụ](../yhct-vietnam.md).
- Mục tiêu nhận diện trong 2 giây, hiểu bước tiếp trong 3 giây, giảm 30–40% chữ và hiệu quả một tay cần người dùng thật kiểm. Chưa đo trên điện thoại vật lý, trình đọc màn hình, Safari hoặc bàn phím mềm của từng hãng. Không coi ảnh là kết quả kiểm các mục tiêu đó.

## Bằng chứng kiểm thử

- Đạt 452/452 kiểm thử unit, HTTP và frontend trên 66 tệp, 165/165 kiểm thử tích hợp PostgreSQL trên 57 tệp. Typecheck, lint, kiểm kiến trúc và build web đạt. Build còn cảnh báo chỉ thị `use client` của thư viện. OpenSpec strict 12/12, schema intent-driven hợp lệ, doctor healthy, kiểm quy trình 9/9 và git diff --check đạt.
- Dùng web build local, Chrome 159 và PostgreSQL thử độc lập. Dữ liệu giả. Chrome có cửa sổ ở các luồng dừng, rời máy, ghi thay và giấy ký. Kiểm các cỡ 1440×900, 1024×768, 390×844, 320×680 tùy luồng, báo cáo thêm 768×1024. Tự động mở và giải mã đủ 62 ảnh. Ở khung desktop đủ rộng, ảnh điện thoại hiển thị 390×844 pixel CSS.
- Chrome đạt các script system-smoke, catalog-smoke, web-access-smoke, oc07-team-smoke với overview, handoff, manual, automatic và oc07-clinical-smoke với interrupt-workspace, shared-exit, paper-closure, proxy-completion, record-recheck, combined-discharge, workspace-ux, workspace-readiness, course-tracking. Dùng đối chiếu danh sách 1.200 bệnh nhân ở web-access-smoke.
- Trong lần chạy đầu, test ghi thay còn so chuỗi hiển thị với ISO. Đã tách kiểm định dạng địa phương và so thời điểm đến giây, giữ kiểm nội dung lệnh và dữ liệu thật trong CSDL thử. Kiểm bổ sung Hệ thống phát hiện tên bộ chọn dính lỗi thiếu liên kết, đã tách và thử lại. Phản hồi 503 cố ý trong shared-exit dùng để kiểm hoàn tác.
- Tiếp theo là 7.25 về định danh, theo dõi và lịch sử. Tiếp tục hoãn QR và lưu ảnh căn cước.
