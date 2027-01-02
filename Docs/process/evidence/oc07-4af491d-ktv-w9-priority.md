# OC-07 · KTV, đối chiếu W9 và điều phối

**Bản làm việc sau 4af491d · 02/01/2027.** Kiểm cục bộ với dữ liệu giả. Bổ sung cho [lần đối chiếu đầu](oc07-4af491d-audit-followup.md) và [22 nhận xét gốc](../../audit/full-project-review-2027-01-02/12-FINDINGS-AND-BUG-BACKLOG.md). Các thay đổi áp dụng quy tắc hiện hành của [OC-07](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md).

## Màn hình và thao tác đã kiểm

| Màn hình | Thao tác | Kết quả thực tế |
|---|---|---|
| Thực hiện · 7.15, POS-04-S6/S7 | Tại CF7-01, bắt đầu thiết lập rồi bấm hoàn tất trước hạn. Chọn lý do đúng thực tế, đọc lại rồi xác nhận. | Ban đầu trống và chưa cho gửi. Ví dụ thử mất ba lần chạm từ nút Hoàn tất, không cần gõ. Có thể sửa nội dung. Không tự chạy bước sau. Khi đã đến hạn, chờ người thực hiện xác nhận và không gửi lý do sớm. |
| Máy chung · 4.22 | Mở Đăng xuất trên header, kiểm tiêu điểm khi hủy. Thử đổi phiên bản từ trạm khác, lỗi thu hồi, mất kết nối trước khi gửi và sau khi ghi. | Lệnh cũ bị khóa. Lỗi thu hồi giả lập hoàn tác cả bước lẫn biên nhận. Khi mất phản hồi sau ghi, chỉ có một lần hoàn tất. Người dùng tiếp theo không thấy dữ liệu cũ. |
| Hồ sơ · 4.44, 5.26, 6.22, 7.47, 7.49 | Chuyển tài khoản kiêm nhiệm sang Hồ sơ. Mở Đối chiếu theo ngày. Chọn ngày thực hiện, tìm theo tên không dấu hoặc mã. Cùng ngày có nhiều lượt thì xem số lượt. | Chỉ ghép với việc đang được giao. Có thể sang Lượt sau khi có lượt tiếp theo trong bộ lọc. Vẫn mở riêng từ từng hồ sơ được. Ngày theo mốc hoàn tất thực tế, kèm ngày cũ cần kiểm nếu có sửa qua ngày. |
| Hồ sơ · W9 | POS15-SEPARATE có quyền đọc Thủ thuật, đọc và xác nhận Thời gian. Chọn Chép và kiểm, hủy một lần rồi thử lại và xác nhận. | Mục chờ nhập trong danh sách ngày được xác nhận tại dòng, không mở thêm hộp thoại. Chép không ghi biên nhận. Khi clipboard bị chặn có đường chép thủ công. Tải lại vẫn 1/2. Mã nhân viên ngoài quyền không hiện. Sau bàn giao, mở lại trả 404. |
| Điều phối · 1.7 | Mở Gợi ý, kiểm CF7-01 trước khi phân. Đo riêng hai lượt giả có một người đa năng và một người chỉ làm được lượt đầu. | Gợi ý không tự giữ giường. Bộ tìm lịch thử người chuyên biệt trước nếu làm được ngay. Giao tay, người đã phục vụ, điều kiện máy, năng lực, đệm và thứ tự ưu tiên vẫn được kiểm riêng. |

Lý do gợi ý chỉ dành cho thiết lập, thao tác trực tiếp và thu máy. Không chọn sẵn, không ghi đè nội dung đã gõ, không gợi ý rút ngắn thời gian chạy máy. Cần cơ sở duyệt lại câu chữ và thao tác thực tế. Không suy ra phạm vi hành nghề từ tài khoản mẫu.

## Phép đo và giới hạn

- **FIND-003.** So với gõ tự do, trường hợp khớp một lý do có thể chạm chọn thay cho nhập chữ. Chưa chứng minh cả ca kết hợp đạt tối đa năm lần chạm. Không bỏ xác nhận từng bước, tự điền kết quả hoặc tạo đăng nhập PIN.
- **FIND-006.** Danh sách ngày chỉ lấy khóa hồ sơ, người bệnh, đợt, lượt và ngày. Mở trường và ghi vẫn qua hai kiểm tra quyền cũ. Không cấp quyền theo vai trò quản trị. Giữ đối chiếu riêng với đính chính và mục chuyển ngày. Chưa có mẫu phần mềm đích, chưa thể xác nhận đủ trường XML3 hoặc thay đối chiếu từng trường bằng một lần xác nhận cả lượt. Bài thử chỉ kiểm biên nhận ClinicFlow.
- **Lỗi 503 khi mở lại.** Tái hiện bằng hai kết nối, một giao dịch cập nhật thời gian hoạt động trong lúc lượt đọc chờ khóa phiên. Trước sửa trả 503. Sau sửa PostgreSQL trả lỗi 40001 thì hủy giao dịch đọc, tạo ảnh chụp dữ liệu mới và kiểm lại phiên, quyền, phân công đúng một lần. Kiểm lại trả 200 với đúng danh sách. Không thử lại lệnh ghi hoặc khi bị từ chối quyền.
- **Tải W9.** `scripts/bench-entry-days.mjs` dùng schema thử của dự án, 5.000 đợt × 3 lượt. Chọn 100 đợt, trả đúng 300 dòng trên ba ngày, 66.301 byte. Trong schema còn một lượt mẫu được giao chưa phát sinh trường. Ba truy vấn lần lượt chọn 301 lượt, đọc 300 lần thực hiện, tìm 0 đính chính. `EXPLAIN (ANALYZE, BUFFERS)` ghi 5,519 / 11,886 / 0,103 ms và 2.240 / 3.477 / 1 khối đã có trong bộ nhớ, 0 khối đọc đĩa. Đây là lần đo SQL trên máy thử. Dùng lại open_recipient_work, single_visit_recipient, ux_one_non_cancelled_session_per_visit và idx_audit_logs_entity. Không thêm chỉ mục hay đường ghi. Hoàn tác toàn bộ dữ liệu đo.
- **FIND-019.** Chạy lại cùng tình huống OPT-4, so sánh khi bật và tắt riêng thứ tự thử nhân viên. Khi cả hai đều rảnh, giới hạn 8 phương án cho 1 → 2 lượt bắt đầu ngay, giới hạn 12 cũng cho 1 → 2, giới hạn 4 vẫn chỉ 1. Ở 10.000 phương án cả hai cùng đạt 2. Khi người chuyên biệt bận thêm hai phút, lịch hợp lệ vẫn là 0 và 6 phút. Lịch 2 và 0 phút bị bộ kiểm độc lập trả QUEUE_PRIORITY do làm người đầu chờ. Chưa đổi [quy tắc 1.7](../../requirements/oc07-dispatch-review.md). 21 tình huống không vi phạm ràng buộc, S16, S18, S19, S20 còn lần lượt 6, 2, 5, 10 lượt chưa xếp. Không kết luận đã đạt ngưỡng thời gian mọi ca.

## Kiểm lại

**Kết quả ngày 02/01/2027.** 704/704 ca unit, HTTP và frontend trong 94 tệp. 66/66 ca tích hợp PostgreSQL 18 trong 5 tệp, chạy tuần tự 313,24 giây. Bản dựng, TypeScript, lint, kiểm kiến trúc, định dạng tệp đã sửa và kiểm khoảng trắng đều đạt. Bản dựng còn cảnh báo chỉ thị `use client` của thư viện. Ba kịch bản Chrome 159 đều đạt. Chrome đọc đủ 24 ảnh trong trang review ở cả bố cục máy tính và điện thoại, không tràn chiều ngang. Hai phản hồi 503 ở ca đăng xuất là lỗi chủ động mô phỏng để kiểm hoàn tác và khác lỗi đọc W9 đã sửa. Chưa chạy toàn bộ G5 hay kiểm tại phòng khám.

- Chạy `npm run build`, `npm run typecheck`, `npm run lint` và `npm test`. Kiểm định dạng TypeScript và CSS trong phạm vi thay đổi, kiểm kiến trúc và hợp đồng giữa các tầng.
- Trên PostgreSQL 18 thử cô lập chạy `oc07-web-access`, `scheduling-contention`, `execution-midnight`, `discharges`, `daily-executions` trong `tests/integration`. Đo danh sách ngày bằng `node scripts/bench-entry-days.mjs` với cấu hình CSDL thử như các script đo khác.
- Chạy `node scripts/oc07-clinical-smoke.mjs` trong môi trường thử với từng bộ cờ `--early-reason --headed`, `--shared-exit --headed`, `--record-recheck --midnight --delivery-grants --dual-delivery --headed`. Đặt `CLINICFLOW_SHOTS` để lưu ảnh. Đã chụp Chrome ở 1440×900, 1024×768, 390×844 và 320×680. Điện thoại là kích thước trình duyệt giả lập.
- Chạy [bài đo điều phối](../../audit/full-project-review-2027-01-02/evidence/scheduling-audit-benchmark.mjs) sau khi dựng web. Ca giới hạn 8 và kiểm lịch đổi ưu tiên nằm ở [scheduling-parallel.test.ts](../../../tests/unit/scheduling-parallel.test.ts).

## Căn cứ

[Bản trích tệp 5 ngày 22/12](../../requirements/oc07-2026-12-22/5.md) nêu tải khách và trùng nguồn lực 02:30–05:00, trở ngại kết nối 26:40–28:15, tránh gõ dài 40:00–41:15 và giảm thao tác cuối ca 53:50–55:00. Đối chiếu [Điều 52 Thông tư 32/2023/TT-BYT](https://trungtamgiamdinhykhoa.khanhhoa.gov.vn/wp-content/uploads/2024/05/Th%C3%B4ng-t%C6%B0-32-2023-li%C3%AAn-quan-ksk.pdf#page=41) về tính chính xác, thời gian và người ghi. Cách chọn lý do, quyền theo trường và ưu tiên hàng chờ là quyết định sản phẩm. Xem [giới hạn đã rà](../yhct-vietnam.md) trước khi đưa vào cơ sở.
