# OC-07 · 4.11 · Hoàn thiện hồ sơ, ghi ra viện và kiểm lại thủ thuật

27/12/2026 · POS-05-S2, POS-05-S4. Mốc trước thay đổi là `7cbff90` (4.41). Thử trên các schema PostgreSQL 18 riêng và dữ liệu giả. [Kịch bản](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md#requirement-pos-05-phòng-hồ-sơ-và-điều-kiện-ra-viện).

## Căn cứ và giới hạn

- [Điều 69 Luật Khám bệnh, chữa bệnh](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/12/214-vbhn-vpqh.signed.pdf#page=42) về cập nhật và bảo mật hồ sơ. [Điều 52 Thông tư 32/2023/TT-BYT](https://trungtamytekhanhson.khanhhoa.gov.vn/wp-content/uploads/2024/01/Th%C3%B4ng-t%C6%B0-32-2023-TT-BYT.pdf#page=45) về ghi chính xác, rõ thời gian và người ghi. Mốc hiển thị là thời điểm ghi nhận trong ClinicFlow, không thay cho quyết định chuyên môn hay giấy ra viện.
- [Bản trích 2, 00:00–02:30](../../requirements/oc07-2026-12-22/2.md) mô tả bác sĩ kiêm nhiệm. [Bản trích 5, 56:10–57:30](../../requirements/oc07-2026-12-22/5.md) cần đối chiếu danh sách, đánh dấu hoàn tất và xem ngày ra viện. [W5A](../../requirements/oc07-web-review.md), [D07](../../requirements/oc07-brd-review.md) và POS-15-S4 chốt phân công và quyền riêng. Đây là lựa chọn của phòng khám.
- Giữ các API, mốc lọc ngày, tệp Excel và phân quyền cũ. Phản hồi báo cáo bổ sung `checkedBy`, `checkedTime`, `dischargedTime` theo giờ Việt Nam. Quầy là tài khoản có quyền báo cáo ngày. Người chỉ có quyền làm hồ sơ không được xem báo cáo toàn phòng khám. Chỉ người nhận đúng việc thấy nội dung cần kiểm.
- Nhật ký liên kết người ghi, lượt, đợt, phiên bản đợt trước ghi, nguồn và phiên bản quyết định hoặc ID phiếu kiểm. Không sao chép lời quyết định. Hồ sơ cũ có quyết định trên đợt được giữ nếu chưa có văn bản phiên bản. Nếu đã có, phải khớp lượt và bản mới nhất. Không tự sửa chỉ định, số buổi, thời điểm kết thúc hay sinh dịch vụ.

## Thao tác cần duyệt

| Nơi mở | Cách kiểm | Kết quả mong đợi và đã thấy |
| --- | --- | --- |
| Hồ sơ được giao tại `/worklist` | Chọn hồ sơ đã kết thúc và đối chiếu quyết định. Thử tài khoản chỉ có quyền hoàn thiện | Chỉ hoàn thiện. Nếu còn yêu cầu mở, quyết định sai phiên bản, sai người hoặc đợt đang hoạt động, chặn ghi |
| Hồ sơ có cả hai quyền | Chọn chỉ hoàn thiện hoặc hoàn thiện và ghi ra viện. Thử Escape rồi xác nhận | Hủy trả con trỏ về nút. Ghi riêng để lại việc chờ. Ghi gộp chỉ tạo một kết quả, cùng người và cùng thời điểm |
| Hồ sơ bàn giao | Hoàn thiện rồi chuyển cho người khác có quyền ghi ra viện. Kiểm căn cứ và xác nhận | Người cũ mất quyền xử lý. Hai người ghi được phân biệt. Việc ra viện không cộng buổi hay lấy lại giường |
| Hồ sơ cần kiểm lại | Lọc Cần kiểm lại thủ thuật. So sánh người thực hiện, giờ, lý do, căn cứ và kiểm từng phiếu | Còn phiếu thì chưa ghi ra viện. Sau ra viện chỉ mở việc kiểm, giữ lịch sử xác nhận, số buổi, người, giờ và nhắc xuất lại |
| Báo cáo → Bệnh nhân ra viện tại `/reports/discharges` | Lọc ngày rồi mở đúng người và số đợt bằng Enter hoặc chạm. Escape để đóng | Đợt chờ lọc theo ngày hoàn thiện, đợt đã ra lọc theo ngày ghi ra viện. Ngăn chi tiết tách hai mốc tới giây và tên người ghi. Chưa ghi thì để chờ. Đóng trả focus về đúng dòng |

## Kiểm thử và dữ liệu

- `npm test` đạt 515/515 trên 77 tệp. `npm run test:pg` đạt 175/175 trên 57 tệp. Đã kiểm lệch lượt trong cùng đợt, phân quyền, thu hồi, cạnh tranh, rollback sau cập nhật đợt, gửi lặp, hai đợt cùng người bệnh và qua nửa đêm Việt Nam. Phép thử ban đầu phát hiện bộ lọc nhật ký bỏ thông tin liên kết. Đã sửa, kiểm lại trên bản ghi lưu thật.
- `npm run typecheck`, `npm run lint` gồm ranh giới kiến trúc, `npm run web:build` đạt. Vẫn có cảnh báo đóng gói chỉ thị `use client` và gói JS chính 699,63 kB trước gzip. Không thêm thư viện.
- [Đối chiếu tại quầy](../../../scripts/demo/discharge-desk.mjs) kiểm đúng ID, ngày giờ và tên theo PostgreSQL. [Tái kiểm](../../../scripts/demo/record-recheck.mjs) kiểm từng ID phiếu trong nhật ký, giữ nhắc xuất lại. Với `--record-race`, đính chính tới trước chặn lệnh ra viện cũ bằng 409. Thêm `--discharge-first` ghi ra viện trước trả 200 rồi phát sinh phiếu mới. Mỗi thứ tự chỉ ghi ra viện một lần.
- Chrome 159 trên máy thật, viewport 1440×900, 1024×768, 390×844 và 320×680. Báo cáo tổng quan có thêm 768×1024. Chạy `scripts/oc07-clinical-smoke.mjs` theo từng lựa chọn `--combined-discharge`, `--record-recheck`, `--record-recheck --midnight`, hai thứ tự đồng thời ở trên, `--paper-closure` và `--discharge-desk`. Chạy lại `oc07-team-smoke.mjs --overview`, `oc07-record-desk-smoke.mjs` và `web-smoke.mjs` (21 trang). Bài bàn giao 4.41 đã đổi sang chờ phản hồi thành công và ngăn thực sự đóng trước khi kiểm tên nơi nhận để tránh khớp đồng thời tiêu đề và dòng trạng thái.
- Đối chiếu SQL với `7cbff90` bằng `EXPLAIN (ANALYZE, BUFFERS)` sau ANALYZE, 100.010 đợt, 5 lần mỗi truy vấn, bộ nhớ đệm nóng. Lọc một ngày, 51 dòng bao gồm dòng thăm dò trang kế. Toàn bộ trường cũ và thứ tự trùng khớp. Trung vị danh sách 34,103 → 35,828 ms (2.731 → 2.633 khối trúng bộ đệm), chi tiết 0,114 → 0,117 ms (10 → 11 khối), đều 0 khối đọc ngoài bộ đệm. Ghi 100.000 đợt thử mất 3,125 giây, chỉ mục đợt 15.687.680 byte. Phép nối người ghi dùng PK. Kiểm phiên bản văn bản dùng khóa có sẵn (đợt, phiên bản). Không thêm chỉ mục hay migration. Danh sách vẫn quét bảng đợt theo mốc thời gian, cần đo lại với quy mô và phân bố thật trước triển khai lớn.

## Ảnh và điểm duyệt

- Đã mở `ClinicFlow-OC07-411.html` ngoài repo. Chrome giải mã và kiểm tra kích thước 68 ảnh PNG thật của 17 tình huống, mỗi tình huống bốn kích thước. Nhấn ảnh để xem 100%. Có thể tạo lại từng nhóm qua `CLINICFLOW_SHOTS` trỏ tới thư mục riêng khi chạy các lệnh Chrome ở trên. Chỉ thêm `--headed` khi cần quan sát.
- Ảnh 01 là đợt CF7-01 đi từ Bàn khám qua Điều phối, KTV và vệ sinh, đến giao, bổ sung hai lần, bàn giao và ghi ra viện. Trên bản chạy này, hai mốc là 11:30:16 và 11:30:19, hai người ghi, 1/10 buổi và hai thủ thuật. Ảnh 02–11 là điều kiện và thao tác của từng người. Ảnh 12–14 là đối chiếu trước và sau ra viện. Ảnh 15–17 dùng bộ thử quyền riêng có số buổi trên đợt nhưng không tạo dòng thủ thuật giả.
- Cần duyệt cách phân biệt hai mốc, căn cứ và phiếu cần kiểm trên màn hình hẹp. Đã giả lập cảm ứng, chưa đo trên điện thoại vật lý, chưa nghiệm thu G2 ở phòng khám, chưa chạy trên VPS hay dữ liệu thực. Giữ mở 7.17. Bước tiếp theo là 4.23 về nguồn quyết định kết thúc và chuyển viện.
