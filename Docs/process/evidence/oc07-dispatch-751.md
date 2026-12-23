# OC-07 · Điều phối 7.51

Ngày 23/12/2026, nhánh `main`, mốc trước thay đổi `b94a9a8`. Chạy trên Windows, Node.js 24.21.0, PostgreSQL 18 và Chromium 159 bằng dữ liệu giả riêng từng lần. [Cách thử mười lượt](../../../README.md#thử-điều-phối-10-lượt) · [Kịch bản OC-07](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md).

## Kết quả theo tình huống

| Mã | Thao tác và kết quả |
|---|---|
| POS-23-S5 | Năm nhóm có mặt lần lượt 2 chờ khám, 1 chờ xác minh, 2 chờ đo, 4 chờ phân giường và 1 đã phân. Mở đúng 4/10, chỉ 06 và 07 xếp được ngay. 08 thiếu máy, 09 chờ hướng dẫn. CF7-13 tạm vắng và cảnh báo CF7-04 ở G01 hiển thị riêng. |
| POS-06-S4, POS-23-S6 | Chọn CF7-06 và phòng, đổi trục máy, nhân viên, giường với tỷ lệ 5, 30, 15 phút. Quay lại Phòng thủ thuật và Bảng vẫn đúng phòng, lượt và chưa phát sinh giữ chỗ. Hai màn hình dùng lại hình giường và máy của Danh mục. Kiểm đủ 9 hình trên Bảng, hình nhỏ hơn ở ô có lượt, máy M08 báo bảo trì, đề xuất phân biệt với giường đã giữ. |
| POS-23-S7, POS-29-S11 | G01 qua giờ vẫn bận. Luồng khám, ký kết hợp và thực hiện trên cùng giường kiểm một người giữ giám sát và thao tác, tách giờ thực với kế hoạch, chặn kết thúc máy sớm. Xác nhận rời giường và đủ thời gian vệ sinh mới trả. Xem thêm [kiểm pha máy](oc07-overlap.md) và [giao diện lâm sàng](oc07-clinical-ui.md). |
| POS-28-S5, POS-28-S6 | Hai phiên cùng duyệt ba lượt, một lần thành công và một lần nhận 409. Gửi lại cùng khóa không nhân đôi. Hai lượt sau chưa giữ chỗ. Thử bàn giao A sang B, giữ giường và mốc thật, A mất quyền, B hoàn tất. [Chi tiết](oc07-team-review.md). |
| POS-29-S6 | Lọc Cứu tại khe liên tục 22 phút, cần 17 phút gồm đệm, báo chưa đạt mục tiêu 30. Loại phương án cần 24 phút. Kiểm riêng việc không cộng hai khe rời. Không tự nhận thêm lượt. |
| POS-29-S7 | Kiểm ca gốc 11:30 → 11:35 → 11:40, ngừng nhận 11:20. Việc 11:15–11:35 chỉ xét C khai đủ giờ, loại A chưa khai và B kết thúc 11:30, kể cả ca chỉ vượt do đệm. Quầy tạm ngừng vẫn đóng. Trên web tăng hai lần 5 phút từ giờ mẫu, giữ việc đang chạy, từ chối phương án cũ và chỉ có khe tăng ca sau khi KTV B khai đủ giờ. |
| POS-19-S5 | Cấu hình theo phiên bản bước trực tiếp. Kiểm bộ xếp gợi ý, tự động, phân tay, tìm khe và kiểm lại phương án ở tầng nghiệp vụ. Trên web kiểm bác sĩ đang khám làm mất gợi ý Kéo, từ chối cả phương án cũ. Khi bác sĩ rảnh, phân và thực hiện với đúng nhân viên có quyền, lưu mốc thực, không sinh lần khám. KTV khác không xem được lượt và không nhận thay qua bàn giao. |

## Cách kiểm lại

- `npm.cmd run typecheck`, `npm.cmd run lint` đạt, kiểm kiến trúc 5 tầng.
- `npm.cmd test` đạt 392/392 trong 57 tệp. `npm.cmd run test:pg` đạt 144/144 trong 54 tệp. Ba kiểm thử mới nằm trong [oc07-dispatch-limits.test.ts](../../../tests/unit/oc07-dispatch-limits.test.ts).
- `npm.cmd run test:web-dispatch` đạt cả hai nhánh trên bản build web. [Kịch bản Chromium](../../../scripts/oc07-team-smoke.mjs) kiểm thao tác chính ở 1440×900 và 1024×768, kiểm tràn ngang ở 768×1024, 390×844 và 320×680. Phiên thực hiện trên 390×844 mô phỏng cảm ứng và giảm chuyển động.
- Chạy các nhánh của `scripts/oc07-team-smoke.mjs` (bàn giao và hai phiên), `scripts/oc07-clinical-smoke.mjs` (tuần tự, phục hồi và kết hợp), `scripts/web-access-smoke.mjs` và `scripts/web-smoke.mjs` trên bản web đã build. Đã kiểm đổi vị trí, tải lại, thu hồi quyền, SSE và đăng xuất.
- OpenSpec kiểm nghiêm ngặt toàn bộ thay đổi và đặc tả, kiểm schema `intent-driven`, `doctor`, `node scripts/check-process.mjs` và `git diff --check`.

## Vấn đề phát hiện trong lúc kiểm

Đã sửa mốc giờ mặc định khi tăng ca, điều kiện người thực hiện và thao tác đổi vị trí cùng URL. Khi SSE cập nhật, bài kiểm chờ đúng phiên bản phương án trên màn hình trước khi duyệt. Một lần kiểm trên di động hết thời gian ở nút **Đã đo**. Bài kiểm hiện chờ dữ liệu phân công, đối chiếu mã lượt trong hộp thoại và xác minh phản hồi ghi trước khi khám. Nhánh này qua bốn lần liên tiếp và qua lại trong bộ kiểm web. Khi kiểm luồng kết hợp, có lần thao tác bắt đầu khám không mở được form. Trước đây việc tải lại tổng quan trạm có thể vô hiệu nút của một lượt đã cập nhật. Đã tách trạng thái chờ của trạm khỏi chi tiết lượt và bổ sung kiểm thử trì hoãn phản hồi tổng quan trong khi bác sĩ mở lượt khám. Một lần tải lại trùng lúc build lại tài nguyên, đã chạy lại riêng thành công.

## Giới hạn

Đây là kiểm cục bộ bằng trình duyệt tự động. Chưa nghiệm thu tại phòng khám, chưa kiểm điện thoại vật lý. Luồng bác sĩ cần liên kết nhân viên đúng năng lực và chọn đúng vị trí. Kiểm phân tay và tự động ở tầng nghiệp vụ không thay thế nghiệm thu hai giao diện đó. Bộ mẫu dùng thời gian tương đối, tăng ca chỉ trong ngày. Không bao gồm tính công hoặc vật tư.
