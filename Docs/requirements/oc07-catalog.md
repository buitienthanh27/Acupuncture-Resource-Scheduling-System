# OC-07 · Danh mục trước luồng nghiệp vụ

**23/12/2026.** Chủ dự án chọn mỗi bệnh chi tiết thuộc một nhóm, cho xóa và tạo lại dữ liệu thử. [Trích đoạn số 7](oc07-2026-12-22/7.md) phút 01:15–02:30 nói về một bệnh chính và các bệnh kèm trên lượt. Phút 06:35–07:55 nói về cấu hình phòng. Cấu trúc cha con và ví dụ bên dưới do chủ dự án cung cấp. Chưa có danh mục chuyên môn chuẩn để tự nạp cho cơ sở.

**24/12/2026 · POS-25-S9.** [Thử nghiệm lưu trữ](../../openspec/changes/enable-multi-workstation-clinic-workflow/adr/0006-catalog-drizzle.md) chỉ áp dụng cho ba danh mục. Tiếp tục kiểm thứ tự, phiên bản, nhóm cha, số trạm, quyền và giới hạn xóa thử như trước. [Bằng chứng đối chiếu](../process/evidence/oc07-drizzle-pilot.md).

| Đối tượng | Đối chiếu tại e9f2b2c | Phạm vi kiểm lần này |
| --- | --- | --- |
| Nhóm bệnh | Thiếu | Mã bền, tên, ghi chú. Ví dụ Cổ, Vai gáy, Lưng. Quản trị tạo và chỉnh, xem số bệnh con |
| Bệnh chi tiết | Thiếu | Mã, tên, đúng một nhóm, ghi chú. Tìm Đau cổ hoặc Mỏi cổ trong Cổ. Chặn mã trùng, tên trùng trong nhóm và thiếu nhóm |
| Mẫu theo nhóm | Thiếu | Một bản hiện hành mỗi nhóm, thay đổi tạo phiên bản mới. Tham chiếu đúng danh mục có hiệu lực. Chưa xác nhận chỉ định |
| Mã bệnh, thủ thuật, gói | Đã có danh sách, phiên bản, tạo, chỉnh nháp, công bố và ngừng dùng | Giữ mã bệnh độc lập. Không dùng tên chi tiết làm mã. Không tự sửa các phiên bản đã công bố |
| Phòng | Chỉ có mã khu vực dạng chữ | Tách tên và mã phòng, lấy các khu vực hiện hữu, chọn phòng khi lập trạm. Chặn xóa nếu còn trạm |
| Giường và bàn khám | Chung bảng trạm, đã có tạo, xem, đổi thông tin, ngừng | Bảo toàn loại và mã trạm. Đổi tên phòng không đổi chủ giường |
| Máy | API có cập nhật, UI chỉ thêm và bảo trì | Thêm sửa và ngừng dùng trên web. Không thay loại hoặc ngừng máy đang gắn, đang bận |
| Nhân viên, năng lực, lịch, chính sách | Có hồ sơ, trạng thái, duyệt năng lực, chỉnh lịch và phiên bản chính sách | Chỉnh kỹ năng, hạn hoặc thu hồi theo nhân viên và thủ thuật. Giữ khoảng đã dùng. Có thể thay hoặc hủy khoảng tương lai |
| Cặp chồng pha | Chưa có cấu hình theo loại chính | Thêm, xem, duyệt bản mới và ngừng theo nhóm. Kiểm cả chiều máy → trực tiếp, quyền, gói và chính sách |
| Tài khoản, mẫu phân quyền | Đã có module Hệ thống | Giữ quyền quản trị hiện hành. Không chuyển quyền quản lý danh mục cho người thực hiện |
| Hồ sơ người bệnh, đợt, lượt, y lệnh | Là dữ liệu nghiệp vụ | Giữ [BN01–BN08](oc07-patient-review.md). 2.30 bổ sung căn cứ chồng pha cho chỉ định. Giữ nguyên bảo hiểm, hoãn tính công và vật tư |

**Quy tắc xóa.** Với các mục mới, chỉ cho xóa thật khi máy chủ đang chạy bộ dữ liệu thử cô lập, người dùng có quyền, đã xác nhận, đúng phiên bản và không còn tham chiếu ngăn xóa. Cho tạo lại mã với ID mới. Không tự gỡ liên kết, xóa hồ sơ, xóa nhật ký hoặc áp dụng ngược lên bảng đã bảo vệ. Trên các danh mục có lịch sử đã duyệt vẫn dùng cơ chế ngừng dùng. Không thao tác dữ liệu thật.

## Chồng thủ thuật

1. Trong **Danh mục**, kiểm hai thủ thuật đang áp dụng. Thủ thuật nền có ba pha thiết lập, chạy máy, kết thúc. Thủ thuật chèn chỉ có một pha trực tiếp. Khai báo cùng chiều trong gói và chính sách.
2. Vào **Danh mục → Bệnh và mẫu** (`/catalog/conditions`), chọn nhóm rồi **Thêm cặp chồng pha**. Chỉ bật **Cho phép người giám sát thực hiện cả thủ thuật chèn** nếu quy trình chuyên môn cho phép. Duyệt phiên bản. Đổi phiên bản thủ thuật cần duyệt lại cặp tương ứng.
3. Vào **Nhân viên → Năng lực chuyên môn**. Kiểm các kỹ năng, khoảng hiệu lực, trạng thái Đi làm và tải giám sát. Chỉnh hoặc thu hồi không thay người đã thực hiện trong quá khứ.
4. Tại [Bàn khám](../../src/frontend/src/features/clinical/Doctor.tsx), bác sĩ chọn nhóm bệnh **chính** và duyệt cặp cho từng lượt. Đổi nhóm, gói hoặc danh sách thủ thuật sẽ bỏ dấu duyệt. API kiểm lại phiên bản, cặp, chính sách và người được giao. Chỉ có gói hoặc bệnh kèm không đủ căn cứ cho chồng pha. Xem [cách thử](../../README.md#thử-chỉ-định-kết-hợp).
5. Khi lịch tương đương, ưu tiên cùng nhân viên đủ điều kiện. Nếu không thể kiêm thì xét người khác, sau đó mới xét tuần tự. Chỉ chèn trên cùng lượt và giường, khi máy thực sự chạy và còn đủ thời gian cùng đệm. Dừng máy, đổi người hoặc mất giám sát thì không dùng lịch cũ để bắt đầu phần chèn.

Ví dụ kiểm thử với đệm chuyển việc và đệm giữa thủ thuật đều một phút. Thiết lập phút 0–5, máy chạy 5–25, cùng người làm trực tiếp 6–21, hết đệm phút 22. Thu máy 25–27, dọn xong phút 29. Một lần giữ giường, hai lần thực hiện. Thời lượng lấy từ danh mục và chính sách.

**Kiểm tra.** [Đặc tả POS-25](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) · [Kế hoạch 0.6–0.9 và 2.30](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md). Kiểm trên bản thử mới, dữ liệu trùng, sửa từ hai cửa sổ, tài khoản chỉ xem, bàn phím, màn hình nhỏ và lệnh gửi lại. Không coi kiểm tài liệu là đã triển khai.
