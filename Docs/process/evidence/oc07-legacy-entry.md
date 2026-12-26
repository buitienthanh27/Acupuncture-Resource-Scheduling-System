# OC-07 · 4.44 · Đối chiếu nhập liệu và ghi thay

26/12/2026 · Mốc gốc `c8090df` · [POS-18-S5 và POS-14-S5](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) · Node 24.21.0, PostgreSQL 18 thử cô lập, Chrome 159.0.8154.113. Toàn bộ dữ liệu thử là giả.

## Căn cứ và phạm vi

- [Tệp 5 ngày 22/12](../../requirements/oc07-2026-12-22/5.md) tại 12:25–15:00 tách giờ thực tế và giờ nhập. Tại 26:40–28:15 và 56:10–57:30, khách cần sao chép sang phần mềm cũ, kiểm tra rồi đánh dấu. Tại 55:00–56:10 và 57:30–59:00, người thực hiện có thể quên bấm hoặc ghi muộn. Áp dụng [W6B, W9](../../requirements/oc07-web-review.md), [D08, D11](../../requirements/oc07-brd-review.md) và [Q41A](../../requirements/oc07-decisions.md).
- [Thông tư 32/2023/TT-BYT, phần ghi chép hồ sơ](https://trungtamytekhanhson.khanhhoa.gov.vn/wp-content/uploads/2024/01/Th%C3%B4ng-t%C6%B0-32-2023-TT-BYT.pdf#page=45) yêu cầu thể hiện thời gian và người ghi. [Quy trình Điện châm trong Quyết định 486/QĐ-BYT](https://bvyhctpy.yte.daklak.gov.vn/wp-content/uploads/2026/07/Quyet-dinh-486.2026-cua-BYT-dien-cham.pdf#page=5) nhấn mạnh hồ sơ đầy đủ và chỉ định rõ. W6B và W9 là quy trình vận hành riêng của khách. Ghi thay không cấp quyền chuyên môn, không ký thay bệnh án. Xác nhận nội bộ không chứng minh phần mềm bên ngoài đã nhận dữ liệu.
- 4.44 triển khai tầng ứng dụng. W9 có hợp đồng nguồn, quyền, giao dịch, lưu và nhật ký được kiểm bằng đối tượng thử trong bộ nhớ. Chưa có bộ lưu PostgreSQL W9, API, danh sách trường đích hay màn hình đối chiếu dùng thật. Các ảnh là màn Điều phối hiện có. Không tự gán quyền W9 cho vai trò nào. Quyền Excel lịch sử, ghi thay, chốt hồ sơ và ghi ra viện vẫn độc lập.

## Cách review màn Điều phối

Mở báo cáo cục bộ `ClinicFlow-OC07-444-review.html`. Chọn tình huống bên trái và kích thước phía trên. Đã kiểm giải mã 32 PNG với 8 tình huống ở 1440×900, 1024×768, 390×844 và 320×680, có kiểm giảm chuyển động ở 320. Ảnh điện thoại mở ở kích thước gốc. Hai căn cứ ghi thay được chạy ở hai lượt thử độc lập nên thời điểm trong ảnh khác nhau.

| Ảnh | Cách thực hiện | Mong đợi và kết quả trên Chrome |
| --- | --- | --- |
| 1–2 | Điều phối → giường G01 → công đoạn đang chạy, lần lượt đăng nhập tài khoản thiếu và đủ quyền | Thiếu quyền không có nút, gửi trực tiếp trả 403. Có quyền hiện đúng công đoạn và KTV. Đạt. |
| 3 | Chọn ghi thay, nhập giờ trước phần việc đang phụ trách | Báo lỗi cạnh ô giờ, khóa nút ghi. Máy chủ cũng chặn giờ tương lai, sai người, sai công đoạn, lý do trống và nguồn sai. Đạt. |
| 4–5 | Chọn nhân viên trực tiếp báo, nhập giờ thực tế và lý do, mở xác nhận rồi Escape | Giữ giờ và lý do, trả focus về nút ghi, chưa thay dữ liệu. Đối chiếu người bệnh, KTV, giờ rồi xác nhận. Đạt. |
| 6 | Xem lại giường sau ghi | Giữ đúng giờ thực tế và người làm. Người nhập, giờ nhập, nguồn và lý do nằm trong nhật ký. Giường vẫn chờ trả. Gửi lại không nhân đôi. Đạt. |
| 7–8 | Làm lại bằng căn cứ trực tiếp chứng kiến | Cùng kiểm tra quyền và giờ. Đúng nguồn, một lần hoàn tất và một nhật ký. Đạt. |

Điểm cần xem khi duyệt là tên căn cứ, cách nhận diện đúng KTV và mốc giờ ở màn hình nhỏ. Nhánh Hướng dẫn cấp lại quyền được kiểm qua API và PostgreSQL. Ảnh Điều phối không đại diện cho giao diện Hướng dẫn.

## Kiểm nghiệp vụ

| Trường hợp | Kết quả |
| --- | --- |
| Đọc dữ liệu rồi bị chặn ghi clipboard | Chrome trả `NotAllowedError` trên trang kiểm thử chặn ghi và đọc. Chọn được văn bản bằng bàn phím. Không tự xác nhận, không gửi dữ liệu ra ngoài. Hai lần xác nhận chủ động dùng lớp ứng dụng đã biên dịch. |
| Sửa sau xác nhận | Chỉ đánh dấu `RECHECK` với mục đã đổi phiên bản. Giữ lần xác nhận trước, phân biệt cùng thủ thuật nhiều lần, kể cả khi giá trị bị xóa. Bản cũ bị chặn trước khi trả kết quả gửi lặp. |
| Sai người, đợt, lượt, ngày, trường, phiên làm việc, quyền hoặc phiên bản | Chặn xác nhận. Chỉ trả trường được xem. Không ghi giá trị trường hoặc clipboard vào biên nhận hay nhật ký. Thử lỗi nhật ký thì hoàn tác, mất phản hồi sau khi lưu thì gửi lại an toàn. |
| Hướng dẫn được giao | Thiếu quyền bị chặn. Cấp quyền riêng làm mất hiệu lực phiên cũ. Đăng nhập lại, chỉ người được giao mới nhất được ghi. Người đã từng làm xong lượt này không lấy được chi tiết hoặc kết quả lệnh cũ khi đã đổi người. |
| KTV và Điều phối gửi cùng lúc từ hai trạm | Một phản hồi 200, một 409, một nhật ký hoàn tất. Gửi lại lệnh thắng nhận đúng biên nhận. Kiểm riêng giờ bắt đầu đoạn sau bàn giao, tự ghi thay cho mình và không kết thúc máy khi công đoạn trực tiếp còn chạy. |

## Cơ sở dữ liệu

Migration `088_guide_proxy_scope` thêm chỉ mục riêng cho lượt Hướng dẫn theo lượt khám, thời gian giao và ID giảm dần. Hai chỉ mục công việc mở không bao phủ việc đã xong. Chỉ mục Hồ sơ chỉ bao phủ vị trí Hồ sơ. Lấy và khóa hàng mới nhất trước khi kiểm người nhận và trạng thái, kể cả khi hàng mới nhất đã hủy.

`node --env-file=.env scripts/bench-record-review.mjs --guide` với 30.000 lượt giả. Kiểm kết quả giống nhau trước và sau bằng EXPLAIN ANALYZE, BUFFERS và WAL trong schema thử. Chỉ mục chiếm 1.794.048 byte.

| Mẫu | Trước | Sau |
| --- | --- | --- |
| Đọc có khóa | 493 khối trúng bộ đệm, 0 đọc, 1,931 ms | 5 khối trúng, 0 đọc, 0,030 ms |
| Thêm 1.000 dòng | 3.037 khối trúng, 0 đọc, 231.000 byte WAL, 29,424 ms | 5.824 khối trúng, 213 đọc, 330.656 byte WAL, 26,394 ms |

Một lần đo cục bộ không đủ để kết luận ghi nhanh hơn. Lượng WAL tăng. Cần đánh giá thời gian tạo chỉ mục và khóa ghi khi nâng cấp bảng thật trước phát hành.

## Kiểm thử lại

- `npm run test` đạt 495/495 trong 74 tệp. `npm run test:pg` đạt 168/168 trong 57 tệp.
- Chạy thêm bài `OC07 six positions` trong `tests/integration/oc07-web-access.test.ts` với `CLINICFLOW_WAIT_CLEAN=1` và lần khác với `CLINICFLOW_PROXY_RACE=1`. Cả hai đạt. Nhánh mở rộng đụng giới hạn 50 lần đăng nhập trong phút do thay phiên liên tục. Chỉ cấu hình máy chủ thử cho bài sáu vị trí lên 60, giữ nguyên giới hạn ứng dụng.
- `npm run typecheck`, `npm run lint` kèm kiểm kiến trúc và `npm run web:build` đạt. Vite còn cảnh báo chỉ thị use client ở thư viện phụ thuộc.
- OpenSpec strict đạt 7 thay đổi và 5 đặc tả. Schema intent-driven hợp lệ, doctor không báo lỗi, kiểm quy trình đạt 9/9. OC-07 đã xong 161/253 việc.
- Chrome có cửa sổ qua `node --env-file=.env scripts/oc07-clinical-smoke.mjs --proxy-completion --headed` và lần thứ hai thêm `--observed`. Đặt `CLINICFLOW_SHOTS` vào hai thư mục riêng khi muốn lưu PNG. Sau khi biên dịch backend, chạy `node scripts/oc07-legacy-entry-smoke.mjs --headed` để thử quyền clipboard với trang thử cô lập.
- Tiếp theo là 5.26 về lưu và đối chiếu sau bổ sung ngày hoặc đính chính, sau đó 6.22 về API và 7.49 về hành vi trình duyệt trên giao diện thật. Cần đối chiếu mẫu trường đích và quyền từng trường trước khi mở dùng thực tế.
