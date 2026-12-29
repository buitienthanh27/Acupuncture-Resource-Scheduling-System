# OC-07 · 7.55 · Kiểm trước ca giả ngày 29/12/2026

Kiểm web local, trạm HTTPS thử, Chrome 159 và PostgreSQL 18 bằng dữ liệu tổng hợp theo [POS-24-S6, POS-28-S8 và POS-14-S2](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) và [LAN-03-S4, LAN-05-S3](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md).

## Quy trình tại trạm

| Vị trí | Cách thử | Kết quả kiểm |
|---|---|---|
| Quản trị | Cấu hình quyền từng vị trí trên tài khoản. Nếu có mẫu, chọn đúng quyền trong mẫu. | Migration 093 chỉ thay ràng buộc. Tài khoản cũ, người quản lý, người chỉ có mẫu và vị trí khác không tự được cấp quyền. |
| Tiếp nhận, Hồ sơ, Bác sĩ | Menu tài khoản → In phiếu dự phòng trước sự cố. | PAPER_PRINT. PDF A4 dọc một trang, 6 dòng trống, không sinh lượt. Chưa thử máy in vật lý. Mất mạng dùng phiếu đã in. |
| Cùng ba vị trí | Khi nối lại, chọn Nhập bù phiếu giấy, tìm người, chọn đợt, nhập chứng từ, giờ thực tế và người thực hiện. | PAPER_PREVIEW. Đối chiếu từng phiếu với nguồn gốc. Trên trạm khác, nhập lại đúng dữ liệu từ bản giấy. Không lưu nháp xuyên tài khoản. |
| Bác sĩ | Đối chiếu với giấy gốc rồi xác minh. | Cần PAPER_PREVIEW và PAPER_VERIFY, đúng nhân viên liên kết đang hoạt động có năng lực khám. Không nhận mã người khác. Xác minh không ghi buổi. |
| Cùng ba vị trí | Đối chiếu lại rồi xác nhận nhập bù. | Cần PAPER_PREVIEW và PAPER_CONFIRM, bằng chứng khớp, đúng phiên bản và lý do. P-019 mất phản hồi sau commit, đối chiếu thấy đã có, nút sửa và ghi được ẩn. Gửi lại cùng khóa chỉ có một lượt và một PAPER_IMPORTED. P-020 trùng giờ bị phát hiện. Khi dùng giờ khác trên dữ liệu thử và xác minh, thu hồi quyền trước ghi chặn phiếu thứ hai. Không tăng số giữ chỗ. |
| Chủ, Quản trị có quyền đọc | Nhật ký → Nhập bù phiếu giấy | Phân biệt tài khoản ghi, vị trí, thời điểm, người xác minh, mã đối chiếu và kết quả. Chi tiết này không lộ tên, mã người bệnh hay nội dung chứng từ. |

Dùng menu của vị trí đang hoạt động tại `/worklist?paper=print` và `/worklist?paper=backfill`. Kiểm quyền qua `/api/v1/intake/paper/`. Web local chặn cả hai API giấy cũ ở `/ops`. Tắt Excel vẫn dùng được phiếu giấy. Kiểm lại quyền trước khi ghi, kiểm lặp, lưu nhật ký trong giao dịch.

## Tái hiện và kết quả

Dựng bằng `npm run web:build`. Dùng clinicflow_test theo [README](../../../README.md), chạy bằng `node --env-file=.env scripts/<tệp> <tham số>`. Thêm `--headed` để xem trực tiếp. Đặt CLINICFLOW_SHOTS ngoài kho. Ba ca đầu từng lỗi đều đã qua lại trong Chrome.

| Bài kiểm | Điểm đối chiếu |
|---|---|
| oc07-team-smoke.mjs --single | Trường giường ngoài hợp đồng trả 422 INVALID_DATA. Mở Sơ đồ trên màn nhỏ. Chỉ lượt ưu tiên được giữ. Nhóm cũ trả 409 STALE_REVISION, cả khi gửi lại. Nút ghi rõ phạm vi và giờ dự kiến. Thông báo nằm trong header tại cỡ kiểm. |
| oc07-team-smoke.mjs --dispatch | Kiểm vùng nhìn khi đổi tab và đo sau chuyển động bằng sự kiện. Cả hai chế độ chuyển động. 10 lượt, khe 22 phút, tăng ca, Kéo cần bác sĩ. |
| oc07-clinical-smoke.mjs --proxy-completion | Mở Sơ đồ sau khi ghi. Hai giờ, đúng KTV, đúng người nhập, một nhật ký, chờ vệ sinh. Đã kiểm cả báo cáo KTV và quan sát trực tiếp. |
| oc07-clinical-smoke.mjs --shared-exit | Đối chiếu mã ngắn cùng lệnh sau đăng nhập. Chặn người kế tiếp. Mất mạng trước gửi, sau commit và lỗi thu hồi phiên có chủ ý, không tự gửi lại. |
| oc07-clinical-smoke.mjs --category-review --split-review --review-race | Hai bác sĩ cùng quyết định, một lệnh được ghi, bản cũ bị chặn, một nhật ký. Hàng rỗng chỉ còn một kết quả. |
| oc07-clinical-smoke.mjs --category-review --policy-mode=... | Lần lượt CATEGORY, PROCEDURE, BOTH. Kiểm ngày 20/21 và khi ký. Giữ cấu hình phòng khám. |
| oc07-history-smoke.mjs | Q74 Excel. 95 nhóm ghi một lần, 5 lỗi, thu hồi, sai nguồn và nối đợt dở. |
| oc07-paper-smoke.mjs | In, xem trước, xác minh, ghi và đọc nhật ký. Màn 1440, 1024, 390 và 320 px. Kiểm hai phiếu và mất phản hồi khi Excel tắt. |
| oc07-schema-check.mjs | 40 migration, đối chiếu lại 26 bảng cũ. |
| node scripts/oc07-restore-drill.mjs | Cụm thử tách biệt, 3 bản giữ 2, hai lần phục hồi 54 bảng, bản hỏng bị loại. Chủ đối chiếu nhân viên, vị trí và quyền. Đổi quyền, liên kết hoặc nội dung mẫu làm cũ kết quả đối chiếu. |
| node scripts/oc07-restore-drill.mjs --rollback | 26 → 54 → 26 bảng trước khi nhận ghi mới, từ chối quay lui theo bản đã đổi. |

## Hồi quy cục bộ

- Đạt 592/592 kiểm thử unit, HTTP và giao diện trong 86 tệp. Đạt 181/181 kiểm thử tích hợp PostgreSQL trong 57 tệp. Lint, ranh giới import, typecheck, web:build và git diff --check đạt. Bản dựng còn cảnh báo chỉ thị use client của thư viện.
- Chrome kiểm 320, 390, 1024 và 1440 px cho trạng thái đã ghi và chưa ghi khi rời máy. Mã đối chiếu nằm dưới dòng kết quả. Hai phản hồi 503 được tạo có chủ ý để thử hoàn tác.
- Hai lần phục hồi cục bộ của 8.24 mất 12,793 và 13,440 giây với 10 người bệnh giả, mỗi lần đối chiếu 54 bảng. Chưa đo thời gian khôi phục toàn bộ dịch vụ khi mất máy chủ.

## Giới hạn cần duyệt trước vận hành

- [Bản trích 2, 00:00–00:55](../../requirements/oc07-2026-12-22/2.md) và [bản trích 9, 00:00–01:12, 04:20–11:35](../../requirements/oc07-2026-12-22/9.md) mô tả luồng, dữ liệu cũ, phân người và vai trò bác sĩ. W3, W7, W9 và Q74 giữ nguyên. Quyền phiếu giấy dựa trên quyết định riêng đợt này.
- Đối chiếu bảo mật và sử dụng hồ sơ theo [Luật Khám bệnh, chữa bệnh, Điều 10 và 69](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/12/214-vbhn-vpqh.signed.pdf) và [tài liệu kỹ thuật Bộ Y tế](https://ydct.moh.gov.vn/static/files/uploads/d01f9a27a150dd744baf023670052fe32fd2a04e7d657198c6fd790605154dfb.pdf#page=1). Mẫu nội bộ không xác lập quyền hành nghề, sự phù hợp thanh toán hay thay thế hồ sơ chuyên môn.
- PA-01 cần cơ sở xác nhận chế độ. PA-02 tệp 16 cột thiếu ngày ký riêng, đã nhắc đối chiếu chứng từ. Không lấy ngày đầu thực hiện hay ngày kiểm thay thế. Tách đợt dở chưa đối chiếu khỏi đợt thử đầu.
- PM-03 cần nguồn sao lưu tách máy và đo phục hồi đầu cuối. PM-04 cần người dùng sáu vị trí, trưởng ca, quản trị, thiết bị và tải thật được duyệt. 9.4 giữ mở. Chưa phát hành.
