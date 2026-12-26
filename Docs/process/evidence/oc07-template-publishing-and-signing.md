# OC-07 · 2.25 và 4.36 · Mẫu và phạm vi ký

## Căn cứ

- Mẫu là dữ liệu gợi ý theo nhóm bệnh. Bác sĩ đối chiếu người bệnh và tự chọn mã, số buổi và danh sách thủ thuật trước khi ký. [Bản trích 6, 08:50–10:55](../../requirements/oc07-2026-12-22/6.md) · [POS-25-S1/S2](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) · [Q98](../../requirements/oc07-decisions.md)
- Giữ vai trò của mã chính và mã kèm riêng trong bản ký. Việc thêm mã kèm không tạo đợt, không đổi nhóm chính hay căn cứ chồng pha. [Luật Khám bệnh, chữa bệnh 15/2023/QH15, Điều 69](https://vanban.chinhphu.vn/?docid=207396&pageid=27160) · [Quyết định 486/QĐ-BYT, quy trình Điện châm mục 5–7](https://bvyhctpy.yte.daklak.gov.vn/wp-content/uploads/2026/07/Quyet-dinh-486.2026-cua-BYT-dien-cham.pdf)

## Thao tác kiểm trên Chrome

| Ảnh | Cách mở và thao tác | Kết quả |
| --- | --- | --- |
| 01–02 | Tài khoản có quyền danh mục mở Chính sách điều trị để soạn và áp dụng giới hạn. Mở Bệnh và mẫu, vào Lịch sử mẫu sau khi sửa và ngừng mẫu. | Lưu giới hạn trên bản chính sách mới. Mẫu vượt số mục bị từ chối. Lịch sử vẫn có đủ hai bản mẫu, cả hai giữ nội dung ban đầu. |
| 03–04 | Bác sĩ phụ trách mở Bàn khám, áp dụng mẫu v2, mở Điều chỉnh liệu trình và thêm mục thứ tư. | Hiện 4 mục trên giới hạn mẫu thử là 3. Không thể ký khi vượt. Gửi thẳng lệnh ký cũng bị từ chối. Bỏ một mục để còn ba thủ thuật. |
| 05–07 | Chọn Mã bệnh kèm, chọn Chỉ buổi này hoặc Từ buổi này đến hết đợt, xem xác nhận rồi ký. | Lưu ba mục bác sĩ chọn, mã chính, mã kèm và nguồn mẫu v2 riêng. Sau khi hoàn tất lượt, truy vấn nguồn lượt sau trả A với Chỉ buổi này và B với Từ buổi này đến hết đợt. Bản A không bị sửa. |

Ảnh sử dụng dữ liệu giả trên Chrome tại 1440 × 900, 1024 × 768, 390 × 844 và 320 × 680. Khi thay nội dung lấy từ gói, tóm tắt dùng số mục thực tế để tránh giữ tên gói như thể danh sách còn nguyên.

## Ràng buộc dữ liệu

- Migration 086 thêm số mục thủ thuật tối đa theo phiên bản chính sách. Mặc định để trống vì phòng khám chưa đặt ngưỡng. Khi có giá trị, đếm các mục thủ thuật trong danh sách, mỗi mục có thể có nhiều pha. Quy tắc tách khỏi ngưỡng số lần thực hiện từng thủ thuật và số buổi.
- Kiểm giới hạn trước khi phát hành mẫu, gửi duyệt và ký. Kiểm lại khi bổ sung mục vào chỉ định hoặc sử dụng lại một bản đã ký cho lượt mới. Việc thay mẫu, ngừng mẫu và đặt giới hạn không viết đè danh sách đã ký.
- Mã kèm lưu snapshot ID, mã, tên và phiên bản trong bản ký. Từ chối mã cũ, mã trùng và mã chính được gửi lại trong danh sách kèm. Khi dùng lại chỉ định, giữ đúng snapshot mã kèm từ bản đã ký. Phạm vi áp dụng sử dụng cặp ID và phiên bản đã được đối chiếu.
- Chỉ thêm cột nullable trên danh mục chính sách. Không thêm bảng hoặc chỉ mục và không nạp lại bệnh án. Các lần đọc danh mục dùng truy vấn sẵn có. Bản mã kèm được kiểm trên cùng danh mục hiệu lực đã đọc trong giao dịch ký.

## Kết quả và giới hạn

- Lint, ranh giới năm tầng, typecheck và build. 469/469 bài unit, HTTP và frontend. 166/166 bài PostgreSQL 18.7 cô lập.
- Chrome kiểm hai phạm vi ký và hồi quy Bàn khám, Danh mục, nhập nháp từ sổ, xác minh chỉ định và hàng chờ duyệt chuyên môn. Hai ca phạm vi dùng dữ liệu giả để mô phỏng lượt hoàn tất trước khi kiểm truy vấn nguồn lượt tiếp theo. [Kịch bản hai phạm vi](../../../scripts/demo/template-scopes.mjs) · [Kiểm thử tích hợp](../../../tests/integration/oc07-web-access.test.ts)
- Khi phát hành, chạy migration 086 trước khi cấu hình giới hạn trong bản web mới. Kiểm ở môi trường cục bộ. Bước tiếp theo theo kế hoạch là 3.9, trong phạm vi cổng mẫu, sự kiện sửa kỳ và giá máy cần đối chiếu riêng theo ưu tiên hiện hành.

## Rà lại UX theo góp ý của chủ dự án

| Màn hình | Cách xem | Kết quả cần duyệt |
| --- | --- | --- |
| Bàn khám | Bác sĩ được giao lượt mở kết quả khám và chọn mẫu đã công bố. | Hai cột từ 1024 px, một cột ở cỡ hẹp. Hàng được chọn chỉ đổi nền. Ở 320–390 px, làm mới cùng hàng tiêu đề, đăng xuất trong menu tài khoản. |
| Bàn khám · Điều chỉnh liệu trình | Mở mẫu cũ có bốn mục khi chính sách tối đa ba. Bỏ Cứu, thử thay Xoa bóp bằng mục khác rồi chọn lại. | Cảnh báo 4/3. Khóa thêm khi đủ ba, mở thêm ở 2/3. Thay ngay đúng vị trí. Nút Xong nằm ở cuối ngăn và mở khi hết lỗi giới hạn, số buổi hợp lệ. Gửi thẳng lệnh vượt giới hạn nhận 409. |
| Bàn khám · Ký | Kiểm tên và mã người bệnh, mã chính/kèm, số buổi, chế độ và danh sách có thời lượng dự kiến. Chọn từng phạm vi rồi mở xác nhận. | Phạm vi hiện cạnh nút ký và bằng chữ trong hộp thoại. Khu vực này dùng nền trung tính và không có vạch nhấn bên trái. Hai nút xác nhận nêu rõ phạm vi. Escape trả về nút mở và chưa ghi chỉ định. Sau khi mô phỏng hoàn tất lượt, nguồn buổi kế lần lượt là bản trước hoặc bản mới theo phạm vi. |
| Danh mục · Lịch sử mẫu | Tài khoản có quyền đọc danh mục mở mẫu. Mở bản v2 để đối chiếu v1. | Hiện hiệu lực, mức tăng 10 → 12 buổi và các khác biệt từ dữ liệu đã lưu. Hiển thị “Đã hết hiệu lực” cho bản cũ khi danh mục chưa có căn cứ xác định cách kết thúc hiệu lực. Người tạo và lý do từ nhật ký chưa nằm trong màn hình này. |
| Danh mục · Chính sách | Người có quyền sửa và áp dụng mở chính sách. So sánh hai trường tại Định mức thời gian. | Trong kế hoạch tuần tự, đệm tính giữa hai thủ thuật cùng lượt; vệ sinh tính sau thủ thuật cuối cho đến khi có thể dùng lại giường. Kiểm ba nút nằm cùng hàng ở 320 px. [Bộ lập lịch](../../../src/backend/domain/scheduling/generate.ts). |

Đối chiếu [bản trích 6, 08:50–10:55](../../requirements/oc07-2026-12-22/6.md) về mẫu và [bản trích 9, 08:20–11:35](../../requirements/oc07-2026-12-22/9.md) về điều kiện kết hợp và quyết định của bác sĩ. [Văn bản hợp nhất Luật Khám bệnh, chữa bệnh](https://vanban.chinhphu.vn/?classid=0&docid=220829&pageid=27160) và [hướng dẫn quy trình kỹ thuật YHCT của Bộ Y tế](https://ydct.moh.gov.vn/static/files/uploads/d01f9a27a150dd744baf023670052fe32fd2a04e7d657198c6fd790605154dfb.pdf) là căn cứ phân biệt hồ sơ và quyết định chuyên môn. Đệm và giới hạn số mục là cấu hình của phòng khám. Phần chỉnh UX sử dụng hợp đồng và quyền ký hiện có.

Đã chạy lại 469 bài unit/HTTP/frontend và 166 bài PostgreSQL cô lập. Chrome đạt hai phạm vi ký, nháp theo sổ, xác minh, rà nhóm và mã, hai bác sĩ chia quyền và Danh mục. Bộ ảnh Chrome gồm tám tình huống ở 1440 × 900, 1024 × 768, 390 × 844 và 320 × 680. Kiểm bàn phím, quay focus sau Escape, giảm chuyển động và không tràn ngang trong các kịch bản đã chụp. Kiểm kích thước mobile trong Chrome, chưa đo trên thiết bị thật. OpenSpec đạt 12/12 mục và kiểm quy trình đạt 9/9.
