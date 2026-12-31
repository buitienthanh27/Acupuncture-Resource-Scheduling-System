# ClinicFlow Web · Kiểm tra lại ảnh và render ngày 31/12/2026

Đợt kiểm tra sau [bản sửa giao diện](oc07-ux-web-fixes-2026-12-31.md) và [lần rà đầu](oc07-ux-web-2026-12-31.md). Phạm vi gồm giao diện, phản hồi thao tác và số lượt đọc dữ liệu. Giữ nguyên mã ứng dụng, phân quyền, dữ liệu nghiệp vụ và OpenSpec.

**Kết luận**. Chưa tái hiện lỗi bấm lại Chưa xong làm hiện skeleton. Ngày đến và nút Mở hồ sơ thẳng cột trên các cỡ đã đo. Vẫn còn lỗi thao tác ở quầy trên điện thoại, khung bị cắt, đọc trùng và việc thay danh sách bằng skeleton khi lọc. Ưu tiên đưa đúng hồ sơ đang mở vào tầm nhìn trước khi tối ưu các phần ít ảnh hưởng hơn.

## Bằng chứng và phạm vi

Mở tệp cục bộ `ClinicFlow-Interaction-Review.html` gửi cùng báo cáo bằng Chrome hoặc Edge. Tệp chứa ảnh giao diện chạy thật trên dữ liệu giả và bảng đo. Chọn nhóm, màn hình, chiều rộng và loại ảnh. Mở ảnh gốc để xem chi tiết. Trong bảng đo, chọn loại thao tác và mở ô cuối của mỗi dòng để xem component, focus và thứ tự API. Mã như `6·015` là số đợt và thứ tự ghi nhận. Ảnh thao tác có số liệu mẫu khác nhau vì từng đợt tạo dữ liệu riêng.

- Đối chiếu 321 ảnh sau sửa trên 92 màn hình và trạng thái. Xem theo nhóm ảnh ở cùng tỷ lệ, phóng to vùng nghi vấn và đo lại trên trình duyệt. 301 ảnh chưa thấy vỡ trong phần chụp, 6 ảnh có phần bị cắt thuộc hai nhóm lỗi, 14 ảnh cần xem độ rõ hoặc vị trí thao tác. Kết quả tĩnh không bao gồm các vấn đề chỉ lộ khi cuộn, nhập hoặc chờ API.
- Số ảnh theo chiều rộng gồm 78 ở 320 px, 86 ở 390 px, 8 ở 768 px, 67 ở 1024 px, 80 ở 1440 px, 1 ở 1536 px và 1 ở 1920 px. Có thêm 103 ảnh thao tác chọn lọc trong báo cáo. Chỉ số lần đo theo trang và trạng thái khác nhau.
- Chromium 159 qua Playwright, PostgreSQL 18 cô lập. Bản dựng web production giữ tên component. Đo theo các sự kiện bấm, chạm giả lập, gõ, đổi lựa chọn, cuộn, mở, đóng, xác nhận trên dữ liệu thử và phản hồi có chủ ý làm chậm. Có 359 khoảng đo thao tác, 40 khoảng để yên trên 21 đường dẫn web, gồm cả tham số tab và vị trí làm việc khác nhau trên cùng đường dẫn. Không cộng bước nhập thông tin đăng nhập trong ba kịch bản chuyên biệt. Một khoảng đo có thể gồm nhiều phím hoặc ba lần bấm.
- Đếm commit ở gốc React, lượt thực thi component có cờ `PerformedWork`, thêm/gỡ phần tử DOM, chèn `data-skeleton`, yêu cầu mạng và phần tử có focus. Đếm hàng gồm `tr`, `li` và `role=row`, kể cả tiêu đề. Thành phần có thể chạy mà DOM vẫn được giữ. Một số commit trùng thời điểm đồng hồ hoặc xác minh phiên. Các con số là mẫu kỹ thuật cục bộ, chưa đo thời gian CPU, độ trễ cảm nhận hay mức đạt quy tắc 3 giây.
- Số API trong cột tổng bỏ nhóm `auth/`. Chi tiết có cả luồng sự kiện và các yêu cầu đã khởi tạo nhưng có thể bị hủy. Đã đối chiếu phương thức, URL đầy đủ và nội dung yêu cầu trong bộ nhớ ở phép thử tải lại các trạm. Báo cáo dùng đường dẫn rút gọn, bỏ tham số, mã đối tượng dài và thông tin phiên.

| Nhóm | Màn hình và trạng thái | Ảnh sau sửa | Lượt thao tác | Để yên |
| --- | ---: | ---: | ---: | ---: |
| Quầy và Tiếp nhận quản lý | 10 | 43 | 44 | 8 |
| Các vị trí lâm sàng, Hồ sơ | 6 | 24 | 27 | 6 |
| Điều phối | 10 | 22 | 25 | 4 |
| Báo cáo | 9 | 32 | 30 | 5 |
| Đăng nhập và Hệ thống | 12 | 46 | 46 | 6 |
| Nguồn lực | 8 | 29 | 23 | 4 |
| Danh mục | 8 | 32 | 26 | 6 |
| Mô phỏng | 6 | 21 | 10 | 1 |
| Phiếu giấy | 9 | 36 | 62 | 0 |
| Nhập lịch sử | 10 | 20 | 47 | 0 |
| Theo dõi điều trị | 4 | 16 | 19 | 0 |
| **Tổng** | **92** | **321** | **359** | **40** |

## Những điểm cần sửa trước

Mức ưu tiên dưới đây là đề xuất kỹ thuật. P1 gây khó khăn trực tiếp khi xử lý công việc, P2 làm giảm độ rõ hoặc tốn lượt cập nhật, P3 là cải thiện mật độ.

| Mức | Cách tái hiện và kết quả | Đề xuất và điều kiện kiểm lại |
| --- | --- | --- |
| P1 | Tại quầy, mở Danh sách bệnh nhân, cuộn tới BN-005, chọn Mở hồ sơ. Dòng đổi màu nhưng cả khung nằm trên vùng nhìn. Đáy khung tại y = −896 px ở 320 px và −834 px ở 390 px. Focus vẫn ở nút mở. Ngay cả BN-001 ở 390 px có tiêu đề và nút đóng ngoài tầm nhìn. Xem `6·012`, `7·017`, `8·003`. | Trong bố cục xếp dọc, sau lựa chọn chủ động, đưa tiêu đề hồ sơ và nút đóng vào tầm nhìn dưới thanh ghim. Khi đóng, trả focus và vị trí cuộn về dòng gốc. Không tự cuộn lại khi SSE cập nhật. Thử dòng đầu, giữa, cuối và 768 px. |
| P1 | Tìm ở Danh sách bệnh nhân khi đang có dữ liệu. Gõ CF7-0 với khoảng 75 ms gỡ 26 hàng, chèn 1 skeleton và 1 truy vấn. Gõ cách nhau 450 ms có 5 truy vấn, 5 lần chèn skeleton, 10 commit và 70 lượt gỡ hàng cộng dồn. Xóa từ khóa cũng có skeleton. Ô tìm tại Tiếp nhận có biểu hiện tương tự. Xem `2·002`, `6·015`. | Tách trạng thái đang tìm khỏi tải lần đầu, giữ tiêu đề, chiều cao và focus. Nếu giữ kết quả trước, phải ghi rõ trạng thái chờ và tránh thao tác nhầm trên kết quả cũ. Hủy yêu cầu bị thay thế, bỏ phản hồi muộn, xóa dữ liệu khi mất quyền hoặc đổi phiên. |
| P1 | Vị trí Hồ sơ có quyền ra viện, 320 px. Khung chính rộng 332,36 px, nút cập nhật kết thúc ở x = 324,36 px và mất một phần viền. Rộng 324, 328 và 332 px vẫn có phần khung vượt mép. Từ 336 px trong các mẫu đã đo không còn vượt mép. | Cho cột co theo vùng nhìn, xử lý tên vị trí dài, giữ vùng chạm ít nhất 44 × 44 px. Kiểm cả phần tử con bị lớp ngoài cắt dù chiều rộng tài liệu vẫn đúng. |
| P2 | Lịch tài nguyên 320 và 390 px. Cột Giường che một phần giờ đầu. Mốc 5 phút có đoạn thanh cam thiếu nhãn trong vùng nhìn, 15 phút rút gọn, 30 phút chỉ có dấu chấm than. Cột ghim vẫn có cảnh báo và mã, focus hiện mô tả. | Tính phần chiều rộng còn lại sau cột ghim khi căn giờ. Hiện trọn mốc đầu hoặc ẩn mốc cắt dở. Đặt nhãn trong phần thanh đang thấy, kiểm tra bằng chạm và bàn phím. |
| P2 | Cập nhật một lần ở Bàn khám sau khi mở chi tiết. Hai lần GET cho mỗi phần `clinical-reviews`, `flow` và cùng `flow/{id}`, cả sáu HTTP 200. Cộng thêm mở luồng sự kiện và tải worklist thành 8 yêu cầu. Hồ sơ được giao lặp cả danh sách và chi tiết. Hướng dẫn và Thực hiện lặp danh sách. Hồ sơ có quyền ra viện khởi tạo 2 lượt nhưng chỉ 1 phản hồi quan sát được. Xem `6·001–003`, `6·008–009`. | Gom kích hoạt làm mới thủ công và đọc sau sự kiện ready. Giữ đồng bộ SSE, xử lý rớt kết nối và phản hồi cũ. Mỗi phần đang mở chỉ đọc một lần nếu phiên, đối tượng và phiên bản không đổi. |
| P2 | Ở Điều phối, chọn Chờ khám và gõ CF7-01. Cả hai mẫu đều chạy Dispatch 6 lần, DispatchBed và Equipment mỗi loại 54 lượt cho 9 giường. Không gọi API và không gỡ hàng. Tiếp nhận quản lý có 50 hồ sơ, gõ WEB-LA chạy Icon 858 và 963 lượt trong hai mẫu, mỗi mẫu đọc danh sách 1 lần. Xem `2·022`, `6·011`, `1·028`, `8·006`. | Đặt trạng thái gõ gần vùng lọc, giữ tham chiếu dữ liệu ổn định và đo lại phần hàng, sơ đồ. Tách bộ đếm khỏi vùng tĩnh. Kiểm tra thời gian xử lý bằng profiler trước khi tối ưu sâu hơn. |
| P2 | Tương tác đầu tiên tại 12 cấu hình trang gồm 2 Tiếp nhận, 4 Nguồn lực và 6 Danh mục có hai POST `auth/activity`. Tại Tiếp nhận một tab trình duyệt, lần đầu có 2 phản hồi 200, lần tiếp theo không gọi. | Dùng chung cơ chế báo hoạt động và giới hạn tần suất, giữ kiểm tra hết phiên, chuyển quyền và hết hạn do không thao tác. Chưa kết luận hai body giống nhau. |

## Những trang và luồng còn lại

| Màn hình | Kết quả và hướng xử lý |
| --- | --- |
| Quầy · tiêu đề và ngày | BN-001 đến BN-005 có cùng tọa độ nút ngày và cùng tọa độ nút Mở hồ sơ ở 768, 900, 901, 960, 1024, 1280, 1440 và 1920 px, ngay cả khi BN-005 thiếu nút Mở lượt. Có tiêu đề Bệnh nhân, Ngày đến gần đây, Lượt hiện tại và Thao tác ở bố cục rộng. Bố cục hẹp đưa trạng thái và nhãn cần thiết về từng dòng. |
| Lượt hôm nay | Bấm lại Chưa xong 3 lần ở 1440 và 320 px, bấm lại Hoàn tất 3 lần ở 1440 px đều có 0 commit, 0 truy vấn và 0 skeleton. Chuyển Hoàn tất có 2 commit, 1 truy vấn, 0 skeleton. Mạng chậm thêm 630 ms, bấm Hoàn tất 3 lần trong lúc chuyển nhóm chỉ gửi 1 truy vấn. Đổi liên tục qua 4 nhóm gửi 4 truy vấn, không chèn skeleton, kết quả cuối đúng Chưa xong. Tải đầu và mở chi tiết mới vẫn có thể hiện skeleton. P3 cần giữ thông tin người đang xem gần bộ lọc khi cuộn trên điện thoại. |
| Bảng điều phối quản lý | Để yên 22,5 giây có 28 commit toàn gốc gồm đồng hồ, 4 lượt BoardContent, một lần đọc bảng, không chèn skeleton. Khi bấm Tải lại có một lần chèn cục bộ, thẻ giường vẫn còn. P3 tránh ngắt mã CF7-04 sau dấu gạch ở 1024 px. Trạm điều phối thu gọn tên kỹ thuật viên sát đồng hồ tại 1024 px. |
| Hệ thống | Đã thử trợ giúp đăng nhập, chọn vị trí, hiện và ẩn trường đổi mật khẩu, tìm tài khoản, xem chi tiết, tạo mẫu rồi đóng, chuyển các mục cấu hình. P2 tại Phiên đăng nhập, Cập nhật thay cả thanh lọc và nút bằng skeleton, focus về BODY. Nhật ký khi Lọc hoặc Đặt lại gỡ và chèn lại 25 hàng trong mẫu đầu, tải lại cả danh sách người dùng. Giữ thanh lọc, focus và phân biệt đang tải với rỗng. |
| Nguồn lực | Thử tìm giường, chuyển bảng, sửa máy, phòng, mở thêm nhân viên, thêm ca và sửa khung giờ. Không thấy skeleton lặp ở các thao tác cục bộ đã đo. Kiểm tra lại tín hiệu hoạt động chung. |
| Danh mục | Thử lọc và mở biểu mẫu thủ thuật, gói, mã bệnh, lịch sử chính sách, đổi tùy chọn chưa lưu, chuyển Bệnh chi tiết, Mẫu liệu trình, Quy tắc kết hợp. Lịch sử chính sách tải dữ liệu mới. P3 ở 320 px vùng nhóm bệnh thấp, cần cuộn lồng nhau. |
| Báo cáo | P2 tại Báo cáo ngày, Bệnh nhân ra viện, Liệu trình vượt số buổi và KPI khi đổi ngày, đổi nhóm hoặc áp dụng bộ lọc có thay vùng kết quả bằng skeleton. Bấm lại Chờ ra viện 3 lần có 0 commit và 0 truy vấn. Chuyển mục KPI tại chỗ không chèn skeleton. Đã thử đường từ Ngày cần xuất lại về báo cáo ngày. Giữ cấu trúc kết quả và khóa xuất khi đang chờ dữ liệu mới. |
| KPI trên điện thoại | P2 ở 320 px, bảng rộng 294 px, cột ghim khoảng 174 px, còn 120 px cho cột căn cứ rộng khoảng 178 px. Khi mở mới vẫn đọc được tên và giá trị. Khi cuộn tới cuối, cột kế bên bị che một phần. Nên cho mở căn cứ và nguồn theo từng chỉ số trên màn hình hẹp. |
| Mô phỏng | Chạy và chạy lại từng lần phát sinh 1 lệnh tính. Chuyển giữa kết quả, so sánh, giới hạn, thông tin lần chạy không chèn skeleton. |
| Phiếu giấy và đường dẫn cũ | Đã kiểm in A4 một trang, nhập bù, đối chiếu, xác minh, ghi thử, mất phản hồi, tra lại nhật ký và đường về từ hai liên kết cũ. Có tải ban đầu và khi chọn hồ sơ mới. Chưa thấy lỗi ghi lặp ở kịch bản thử. |
| Nhập lịch sử | P2 cần kiểm soát cụm đọc worklist sau sự kiện. Trong cửa sổ 362 ms của phép thử mất phản hồi `4·040` có 1 POST xác nhận và 6 GET worklist. Chưa quy toàn bộ lượt đọc cho một nguyên nhân. Gửi lại cùng khóa và nội dung cho 95 nhóm ghi đúng một lần, còn 5 nhóm lỗi. Khi gom lượt đọc phải giữ sự kiện mới nhất và xử lý thu hồi ngay. |
| Theo dõi điều trị | Đổi 7 ngày gỡ 15 hàng, thêm 14 hàng và 1 skeleton. Áp dụng hai mốc, lọc Chưa bắt đầu và chuyển rỗng đều có tải mới. P2 giữ khung, nhãn bộ lọc đã áp dụng và focus. Đã thử khoảng sai, quyền giữa phiên và chặn mở trực tiếp. |

## Căn cứ kiểm tra và kiểm lại

- Trong 29 phép thử bấm lại 3 lần trên lựa chọn hiện hành, không có yêu cầu nghiệp vụ ngoài nhóm xác thực, không chèn skeleton và không gỡ hàng. 32/40 khoảng để yên có 0 commit. Các khoảng còn lại có đồng hồ, đối chiếu phiên hoặc cập nhật bảng. Không có skeleton tự chèn trong 40 mẫu. Đa số mẫu để yên dài 5,3 giây. Mẫu bổ sung ở hàng chờ 2 giây, lịch 11,2 giây và bảng quản lý 22,5 giây. Chưa loại trừ lỗi ở chu kỳ dài hơn hoặc tải đồng thời cao.
- Điểm kiểm tra mã gồm [WebDesk](../../../src/frontend/src/features/intake/WebDesk.tsx) tại `searchFor`, `select` và `closePerson`, [CourseTracking](../../../src/frontend/src/features/intake/CourseTracking.tsx) tại `current`, [Clinical](../../../src/frontend/src/features/clinical/Clinical.tsx) tại `refreshAll`, [Worklist](../../../src/frontend/src/features/account/Worklist.tsx) tại `events.onmessage` và [useClinicalRead](../../../src/frontend/src/hooks/useClinicalRead.ts) tại `revision` và `tick`. Đối chiếu [Session](../../../src/frontend/src/features/account/Session.tsx), [useDesk](../../../src/frontend/src/features/intake/useDesk.ts), [useResources](../../../src/frontend/src/features/resources/useResources.ts) và [useAdministration](../../../src/frontend/src/features/resources/useAdministration.ts) tại các bộ lắng nghe hoạt động.
- Đã chạy bản có gắn bộ đo của [phiếu giấy](../../../scripts/oc07-paper-smoke.mjs), [nhập lịch sử](../../../scripts/oc07-history-smoke.mjs) và [theo dõi điều trị](../../../scripts/oc07-clinical-smoke.mjs) với `--course-tracking` cho kịch bản thứ ba. Cả ba kết thúc đạt. Ảnh và bảng đo giữ riêng trên máy cục bộ. Tệp HTML mở độc lập, đã kiểm giải mã 424 ảnh, lọc, phóng to và bố cục 320, 390, 768, 1024, 1440 px.
- Đối chiếu [chuẩn frontend](../../design/frontend.md), [BN07A và BN08A](../../requirements/oc07-patient-review.md), [7.m4a từ 05:00 đến 06:35](../../requirements/oc07-2026-12-22/7.md) và [POS-27-S2, POS-27-S7, 7.52](../../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) theo bằng chứng đợt sửa. Giữ nguyên giới hạn thông tin theo [Điều 10 và 69 Luật Khám bệnh, chữa bệnh](https://xaydungchinhsach.chinhphu.vn/toan-van-luat-15-2023-qh15-kham-benh-chua-benh-119231127164453959.htm). Các mức ưu tiên là đề xuất giao diện của dự án.
- Chưa chạy lại toàn bộ unit test, thử thiết bị vật lý, mọi tổ hợp quyền, thiết bị đọc màn hình, tải phát hành hay UAT với nhân viên. Các bước tiếp theo cần kiểm lại P1 với bàn phím, chạm, mất quyền, SSE, trả focus và phản hồi về sai thứ tự, sau đó đo lại P2 theo cùng dữ liệu.
