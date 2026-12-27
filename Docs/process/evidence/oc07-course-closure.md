# OC-07 · 4.23 · Kết thúc đợt và chuyển viện

Ngày 27/12/2026. Phạm vi [POS-15-S1 và S2](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md#requirement-pos-15-kết-thúc-đợt-và-xử-lý-ngoại-lệ-hồ-sơ). Kiểm trên web chạy thật ở máy phát triển với dữ liệu giả, đối chiếu mốc Git `f5752da`.

## Yêu cầu và giới hạn

- [Bản trích 5](../../requirements/oc07-2026-12-22/5.md) ở 12:25–17:20 nói về thời điểm ghi, đợt còn treo và kết thúc sớm. 20:00–21:35 đề cập xem lại điều trị và chuyển tuyến. Phòng khám chốt POS-15, [W5A](../../requirements/oc07-web-review.md) và [D07](../../requirements/oc07-brd-review.md) để tách người ký, người nhập, người nhận và người có quyền ghi ra viện. Không tự suy diễn quyết định từ số buổi.
- [Điều 52 Thông tư 32/2023/TT-BYT](https://trungtamytekhanhson.khanhhoa.gov.vn/wp-content/uploads/2024/01/Th%C3%B4ng-t%C6%B0-32-2023-TT-BYT.pdf#page=45) yêu cầu thông tin có người ghi và thời gian rõ ràng. [Điều 69, 76–78 Luật Khám bệnh, chữa bệnh](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/12/214-vbhn-vpqh.signed.pdf#page=46) phân biệt chế độ điều trị, hồ sơ và phạm vi chuyển cơ sở. Không áp mặc định quy trình nội trú cho mọi lượt ngoại trú. Chọn chuyển viện ở đây ghi nhận quyết định nội bộ, không phát hành giấy chuyển, không xác nhận BHYT và không thay thế chứng từ. Nơi đến tùy chọn theo POS-15 trên màn hình này.
- Không thêm quyền hay bảng. Giữ tương thích lệnh bác sĩ cũ bỏ trống hình thức. Web mới yêu cầu chọn rõ. Quyền nhân viên Hồ sơ không bao gồm tự ra quyết định chuyên môn.

## Thao tác và kết quả Chrome

Ảnh trong `ClinicFlow-OC07-423.html` là 22 trạng thái × 4 khổ 1440×900, 1024×768, 390×844 và 320×680. Dùng mũi tên để chuyển, bấm ảnh xem kích thước gốc. Ảnh, log và CSDL thử lưu ngoài lịch sử Git.

| Màn hình | Thao tác cần rà | Mong đợi và kết quả quan sát |
| --- | --- | --- |
| Bàn khám, ảnh 01–03 | Bác sĩ gắn nhân viên, phụ trách đợt và có quyền kết thúc. Chọn lượt đã xong, chọn kết thúc sớm hoặc chuyển viện, căn cứ và người nhận. | Đạt. Không chọn thay. 6/15 không cho chọn hoàn tất. Chuyển viện mới hiện nơi đến. Số buổi thực giữ nguyên, ngày ký theo ngày Việt Nam. |
| Điều phối, ảnh 04–05 | Vào Giấy kết thúc đợt, tìm theo mã, chọn đợt 15/15 đang vướng. Kiểm tra lại sau xử lý. | Đạt. Hiện đúng chờ vệ sinh hoặc chờ tính buổi, ẩn form. Cả hai đường ghi bị chặn khi chưa chốt buổi. |
| Điều phối, ảnh 06–08 | Có quyền ghi giấy, tìm bác sĩ ký, nhập ngày ký, căn cứ, chọn người nhận, đối chiếu bản gốc và xác nhận. | Đạt. Giấy ký ngày trước giữ nguyên ngày ký. Người nhập khác người ký, thời điểm biên nhận khớp PostgreSQL đến mili giây. Không tải ảnh, không tự ra viện. Ngày tương lai bị từ chối. |
| Hồ sơ, ảnh 09–16 | Người nhận lọc đúng việc, chỉ hoàn thiện, trả giấy khi sai và đối chiếu bản sửa trước hoặc sau ra viện. | Đạt. Người khác không xem được. Không ghi ra viện lúc đang chờ kiểm. Ba phiên bản giữ lịch sử. Tái kiểm giữ mốc gốc. Gửi lặp không nhân bản. |
| Luồng liên trạm, ảnh 17–22 | Rời giường, vệ sinh, quyết định, trả bổ sung hai lần, bàn giao và ghi ra viện riêng. | Đạt. Giường sẵn sàng sau xác nhận sạch. Không có quyết định thì chưa thể hoàn thiện. Người bàn giao mất quyền. Đã thử bàn phím, cảm ứng giả lập, giảm chuyển động và cập nhật SSE. |

## Bằng chứng kỹ thuật

- `tests/unit/oc07-course-closure.test.ts` kiểm mốc nửa đêm Việt Nam, chữ ký, phân quyền, căn cứ, nơi đến và năm nhóm việc mở. `tests/integration/intake.test.ts` kiểm còn điều trị, vệ sinh, giữ giường và tranh chấp tiếp nhận. Cùng truy vấn phân loại cho xem trước và sau khóa khi ghi.
- `node --env-file=.env scripts/oc07-clinical-smoke.mjs --paper-closure --headed` kiểm hai nguồn, trường hợp 6/15 và 15/15, quyền, lỗi ngày, mất phản hồi và sửa giấy. Lần kiểm tăng cường cùng cờ nghiệp vụ trong Chrome ẩn kiểm việc mới phát sinh sau xem trước trả 409, chuyển viện thiếu nơi đến vẫn hợp lệ sau xử lý, gửi lại cùng khóa chỉ một quyết định. Đối chiếu từng dòng nhật ký theo người ghi, vị trí, nguồn, phiên bản và thời gian.
- Cùng lệnh lần lượt thay cờ bằng `--discharge-desk`, `--combined-discharge`, `--record-recheck`. Chạy thêm `oc07-record-desk-smoke.mjs`, `web-smoke.mjs` và `oc07-team-smoke.mjs --overview` trên cùng môi trường. Đạt cả luồng trực tiếp và hồi quy, bao gồm hai tài khoản, 21 trang, hai báo cáo và phân quyền.
- PostgreSQL 18 thử cô lập. Thêm 50.000 người, mỗi người một đợt và một lượt, chạy ANALYZE. So `EXPLAIN (ANALYZE, BUFFERS)` cho bốn mã với SQL tại mốc trên, trung vị bảy lần. Cùng kết quả có hoặc không còn việc. Cùng dùng `visits_course_latest`. Trước 0,041–0,059 ms, sau 0,046–0,074 ms, mỗi lần trúng 6–8 khối đệm và đọc đĩa 0 khối. Tổng chỉ mục visits 24.002.560 byte, ghi lô lượt khoảng 2,56 giây. Không thêm chỉ mục. Đây là truy vấn đơn trên bộ đệm nóng, số phiên điều trị con nhỏ, chưa phải phép đo tải VPS hay độ trễ chờ khóa.
- Chạy `npm test` đạt 524/524, `npm run test:pg` đạt 176/176, `npm run lint`, `npm run typecheck`, `npm run web:build` đạt. Bundler cảnh báo chỉ thị `use client`. Chrome mở và giải mã đúng kích thước cả 88 ảnh.
- Cần chủ dự án kiểm lại nhãn và cách giải thích lý do chặn. Chưa thử điện thoại vật lý, chưa đo quy tắc ba giây tại cơ sở, chưa nghiệm thu G2 hoặc công bố sản xuất. Không dùng dữ liệu thật.
