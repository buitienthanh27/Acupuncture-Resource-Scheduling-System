# ClinicFlow Web · Kiểm tra sau sửa giao diện ngày 31/12/2026

Đã triển khai cục bộ 4 nhóm P1, 12 nhóm P2 và 3 nhóm P3 trong [bản rà từng trang](oc07-ux-web-2026-12-31.md). Phạm vi gồm giao diện, điều hướng web và cách cập nhật dữ liệu đã được cấp quyền. Giữ nguyên nghiệp vụ, API, SQL, phân quyền và thứ tự xử lý. Chưa phát hành.

**Bộ ảnh bàn giao** nằm trong tệp ngoại tuyến `ClinicFlow-UI-UX-After.html` gửi kèm tại máy của chủ dự án. Chọn mã ở danh mục, màn hình, chiều rộng rồi bấm **So sánh** hoặc bấm ảnh để xem kích thước gốc. Có 321 ảnh ứng dụng chạy thật sau sửa, 298 ảnh lúc rà và 92 màn hình hoặc trạng thái. Đã mở và giải mã cả 619 ảnh bằng Chrome, kiểm đúng chiều rộng. Tất cả dùng dữ liệu giả. Hai lần chạy có thể khác mã lượt và giờ. Ảnh Lượt hôm nay lúc rà đã có bản sửa đầu tiên cho lỗi chọn lại.

## Cách kiểm tại quầy

Vào vị trí Tiếp nhận trên `/worklist`. Các bước xem ngày và lượt cần quyền tra cứu và đọc chi tiết. Sử dụng các mã mẫu do kịch bản kiểm thử tạo. Người đang xem và người trong kết quả có thể khác nhau.

| Thao tác | Kết quả cần thấy và đã quan sát |
|---|---|
| Mở Danh sách bệnh nhân. So BN-001 có lượt với BN-005 chỉ có nút Mở hồ sơ. | Dùng chung bốn tiêu đề Bệnh nhân, Ngày đến gần đây, Lượt hiện tại và Thao tác. Với màn 1440 px, vị trí bắt đầu ngày từng lệch 51 px, nay cùng x = 454. Khi mở hồ sơ, từng lệch 50 px, nay cùng x = 291. |
| Mở bằng Enter, đóng bằng Enter. Đổi kích thước và cuộn. | Focus trở lại nút của đúng dòng. Khi nút đã rời giao diện, ưu tiên ô tìm rồi tới tab còn chọn. Ở 1024 px ngày cùng x = 258 hoặc 183 khi mở hồ sơ. Ở 1920 px cùng x = 679. |
| Thu hẹp khung danh sách. Thử ô tìm. | Trạng thái lượt chuyển xuống dưới mã. Trên điện thoại, ngày có nhãn riêng. Tên, ngày và nút xuống hàng theo chiều rộng khả dụng. Giữ chiều cao cuộn và khoảng trống cho các lượt tiếp theo. Gợi ý tìm ngắn, tiêu chí khác hiện dưới ô. |
| Giữ BN-001 đang mở rồi chuyển Lượt hôm nay → Hoàn tất. | Hồ sơ có tên, mã và thông báo ngoài trang kết quả khi có căn cứ. Không tự đổi hồ sơ. Lượt hôm nay và Theo dõi điều trị có tiêu đề khi đủ chỗ. |
| Bấm lặp Chưa xong bằng chuột, Enter hoặc chạm. Đổi nhóm liên tục lúc phản hồi chậm. | Không phát thêm yêu cầu khi bấm lại, không mất trang và số đếm. Giữ dòng cũ, tạm khóa tương tác đến khi nhóm mới sẵn sàng. Phản hồi đã hủy không thay thế nhóm mới. Skeleton chỉ xuất hiện khi chưa có dữ liệu. |
| Ngắt yêu cầu, bấm Cập nhật rồi giả lập 403. | Hiện lỗi tại chỗ. Cập nhật đọc lại danh sách một lần qua bản cập nhật công việc, dùng lại kết nối SSE đang hoạt động. Khi bị từ chối, danh sách và số đếm bị xóa. Nếu kết nối lỗi vẫn có đường kết nối lại. |

Những bước này bao phủ P1-1, P2-1, P2-6 và P3-2. Dữ liệu ngày và lượt ẩn theo quyền đọc. Trạng thái lấy từ lượt hiện tại đã có sẵn. Không lấy bệnh án, số liên lạc đầy đủ hoặc thêm dữ liệu để lấp chỗ trống.

## Kết quả những màn còn lại

| Mã | Đường mở và thao tác theo quyền | Kết quả |
|---|---|---|
| P1-2, P2-10 | Quản lý → Tiếp nhận, chuyển giữa Hồ sơ bệnh nhân và Lượt đang hoạt động. Bấm lại ba lần. | Trên màn hẹp, bảng chuyển thành các dòng có nhãn. Nút CSV, trạng thái ca, ô tìm và bộ lọc đủ chỗ. Lịch sử trình duyệt tăng 0 mục, trước đó tăng 3. |
| P1-3 | Mô phỏng công suất → Chạy mô phỏng → Kết quả, So sánh, Giới hạn, Thông tin lần chạy. | Khung hẹp xếp một cột, cuộn trong vùng làm việc đến kết quả. 320 px đọc được cả A và B. Đã thử 320, 390 và 768 px sau khi chạy. Không ghi vào lịch thật. |
| P1-4, P2-3 | Nguồn lực → Lịch làm việc → cuộn xuống AM, PM. | Giờ ở nguyên cụm kèm nhãn. Khóa mẫu thiếu phần mã hiện “Ca đang vận hành” cùng giờ đã biết. Giữ nguyên kiểm tra khóa khi sửa. |
| P2-2, P2-9 | Vị trí Điều phối → Chờ khám → nhập CF7-01 → chọn lại. Mở Lịch tài nguyên theo giường, chọn 5, 15 và 30 phút. | Từ khóa giữ nguyên. Mã và cảnh báo ở cột ghim, thông tin đầy đủ khi focus thanh lịch. Trên bảng quản lý, mã ở G01 được phép xuống dòng. Thanh thời gian dài có thể cắt nội dung theo vùng cuộn. |
| P2-4 | Mở `/intake/print-sheet` và `/intake/backfill` khi đã đăng nhập. Kiểm tra thêm đường dẫn phiếu hiện hành. | Trang cũ giải thích bằng tiếng Việt và có đường quay về. Chỉ gợi ý mở chức năng giấy theo quyền của vị trí. Kiểm hai đường cũ với quản lý và luồng phiếu thực tế bằng bộ kiểm riêng. |
| P2-5, P2-7 | Đăng nhập, Hệ thống, Nhật ký, Máy và Bảng điều phối. Thử chạm và mở bộ lọc. | Điều chỉnh mục tiêu chạm chính lên ít nhất 44 × 44 px trong các trường hợp đã nêu. Bộ lọc nhật ký tách nhãn và ngày. Kiểm thêm thao tác xoay màn, focus và đóng ngăn. |
| P2-8, P3-1 | Nguồn lực → Giường và máy → cuối sơ đồ, bảng và dòng chọn. Thử lại khi mở lịch sử. | Ở 320 px mã EXAM-01 và trạng thái còn nguyên, tên nằm bên dưới. Dòng chọn dùng nền, đường bao hoặc trạng thái nút. Giữ chỉ báo focus. |
| P2-11 | Quản lý mở `/intake/history-import`. Kiểm luồng nhập tại vị trí được cấp quyền. | Lời nhắc chuyển vị trí không còn tải quầy. Luồng có quyền vẫn kiểm trùng, cho xem trước, xử lý dòng lỗi và đối chiếu khi mất phản hồi. |
| P2-12 | Quản lý → Bảng điều phối → chờ tự tải, giữ chậm phản hồi dự báo. | Khi cùng phiên bản còn hợp lệ, giữ số và hiện “Đang cập nhật…”. Có kiểm thử dữ liệu cũ, sự kiện đổi phiên bản và mất đồng bộ. Đồng hồ và đếm ngược dùng chung mốc máy chủ. |
| P3-3 | KPI → Hiệu suất → focus Bảng chỉ số rồi dùng phím mũi tên. | Có chỉ dẫn cuộn và cột tên ghim lại. Các cột căn cứ, nguồn và cách tính vẫn cuộn trong bảng để đọc trên điện thoại. |

## Số đo thăm dò

Đo khi để yên khoảng 34,8 giây sau khi trang sẵn sàng. Dùng hai bản Vite web giữ tên hàm, theo dõi thành phần React trong các lần cập nhật, thay đổi DOM và yêu cầu mạng bằng Playwright. Đếm theo thành phần, không cộng số lần chạy đồng hồ vào số lần chạy toàn trang. Mốc phút, lượt đến hạn và thời điểm đồng bộ có thể làm thay đổi số lần giữa hai mẫu.

| Thành phần hoặc sự kiện | Lúc rà | Sau sửa |
|---|---:|---:|
| Trang Tiếp nhận, 50 hồ sơ | 35 | 2 |
| Biểu tượng trên trang Tiếp nhận | 3.693 | 228 |
| Nội dung Bảng điều phối | 39 | 4 |
| Dòng hàng chờ trên bảng quản lý | 39 | 4 |
| Lần chèn skeleton trên bảng sau khi sẵn sàng | 1 | 0 |
| Đọc dữ liệu quầy tại trang hướng dẫn nhập lịch sử | 1 | 0 |
| Nút đóng mở nhận và phần nội dung thẻ giường đang chạy ở trạm Điều phối | 34 lần mỗi phần | 0 lần mỗi phần |

Lần đo khác trong 62,5 giây ghi nhận 3 lần đọc bảng, 13 lần cập nhật nội dung bảng, 2 lần đọc quầy trên trang Tiếp nhận và 4 lần chạy trang này. Không chèn lại skeleton trên bảng. Tại trạm Điều phối, bộ đếm công đoạn vẫn chạy 62 lần. Lượt hôm nay khi để yên không chạy lại trong mẫu này. Xác minh phiên vẫn hoạt động. Đây là phép đo cục bộ, không phải ngưỡng nghiệm thu tải hoặc tốc độ người dùng.

## Kiểm thử và giới hạn bàn giao

- Web build, TypeScript, ESLint, ranh giới nhập mã và 1.057 kiểm thử frontend cùng kiến trúc đạt. Kiểm lại 221 trường hợp lâm sàng và điều phối sau chỉnh kích thước vùng chạm. Vite có cảnh báo chỉ thị `use client` của thư viện.
- Chrome qua Playwright trên PostgreSQL 18 tạm. [Kiểm quầy và phân quyền](../../../scripts/web-access-smoke.mjs) có 1.200 hồ sơ, hai phiên, bàn phím, chạm, mất mạng, thu hồi và SSE. [Kiểm web](../../../scripts/web-smoke.mjs) qua 21 trang, đăng nhập, tải lại, đường dẫn, Excel và đăng xuất. [Kiểm Hệ thống](../../../scripts/system-layout-smoke.mjs) qua 18 trạng thái × 21 kích thước.
- [Theo dõi điều trị](../../../scripts/oc07-clinical-smoke.mjs) với `--course-tracking`, [nhập lịch sử](../../../scripts/oc07-history-smoke.mjs) và [phiếu giấy](../../../scripts/oc07-paper-smoke.mjs) đạt trên dữ liệu giả. Bộ ảnh gồm các chiều rộng 320, 390, 768, 1024, 1440, 1536 và 1920 px tùy màn. Chưa thấy tràn ngang cấp trang trong 248 mẫu đo bố cục chính và bổ sung. Lịch và KPI giữ cuộn ngang nội bộ.
- Thử giảm chuyển động, focus với màu cưỡng bức trên lịch, thao tác chạm giả lập và kiểm hình học. Chưa thử thiết bị cảm ứng vật lý, trình đọc màn hình hoặc mọi tổ hợp quyền và dữ liệu. Chưa nghiệm thu WCAG hay đo quy tắc 3 giây với nhân viên. Chưa kiểm tải phát hành.
- Đề nghị duyệt trực quan mật độ bốn cột, dòng nhắc hồ sơ ngoài kết quả và cách xem lịch trên điện thoại. Bước tiếp theo là thử trên thiết bị thật tại quầy và đo thời gian nhận ra đúng người, trạng thái, hành động kế tiếp.

**Căn cứ phạm vi** theo [7.m4a, 05:00–06:35](../../requirements/oc07-2026-12-22/7.md), [BN07A và BN08A](../../requirements/oc07-patient-review.md), [POS-27-S2, POS-27-S7 và 7.52](../../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) và [chuẩn frontend](../../design/frontend.md). Giữ giới hạn bảo mật thông tin theo [Điều 10 và 69 Luật Khám bệnh, chữa bệnh](https://xaydungchinhsach.chinhphu.vn/toan-van-luat-15-2023-qh15-kham-benh-chua-benh-119231127164453959.htm). Bố cục và kích thước vùng chạm là lựa chọn thiết kế của dự án.
