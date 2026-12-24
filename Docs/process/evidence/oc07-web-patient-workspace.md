# OC-07 · Bệnh nhân trên web

## Luồng đã nối

- Màn `/worklist` khi chọn vị trí Tiếp nhận có ba vùng Tiếp nhận, Danh sách bệnh nhân và Lượt hôm nay. Dùng lại tab, xác nhận, phản hồi lưu và token của Hệ thống. Danh sách dùng truy vấn theo trang. Chi tiết lịch sử giữ cùng người và khoảng ngày được chọn.
- Tạo hồ sơ độc lập hoặc tạo rồi tiếp nhận. Nếu mất phản hồi, đối chiếu theo khóa ban đầu. Sau khi mở được lượt, quầy có thể dùng nút mở lượt vừa nhận. Nếu còn bước đo ở quầy, giữ chi tiết lượt để thao tác.
- Đối chiếu theo trang 50 hồ sơ. Mã xác nhận được gắn với nháp, tài khoản, trạm và tập ID, phiên bản đã xem. Chỉ cấp mã sử dụng khi tới cuối. Khi ghi, giao dịch đọc và khóa lại các hồ sơ nghi trùng, kiểm mã, kiểm dữ kiện phân biệt và ràng buộc định danh duy nhất. Dữ liệu bị sửa hoặc có ứng viên mới thì đối chiếu lại. Giữ API cũ `distinctFrom` cho khách cũ. Việc khởi động lại máy chủ làm hết hiệu lực mã xác nhận chưa dùng.
- Quyền đánh dấu nhận nhầm chỉ liệt kê trong phần tùy chọn của mẫu Tiếp nhận. Ghi lý do, tài khoản, lượt và phiên bản theo nhật ký. Kiểm đúng người tạo và ca hiện tại, chưa có dữ liệu nghiệp vụ hoặc phân công. Hồ sơ gốc và lượt vẫn truy vết được.
- Khi cần bác sĩ xem lại sau đo, hệ thống giữ lượt ngoài tập đủ điều kiện phân giường. Bác sĩ được giao khám hoặc đã ký chỉ định thấy trạng thái và xác nhận đã xử lý. Lượt đủ điều kiện quay về quy trình điều phối hiện tại.
- Lượt hẹn có nhóm Hẹn quay lại. Khi người bệnh được tiếp nhận sang ca sau hoặc có lượt mới hơn của cùng đợt, lượt hẹn cũ rời nhóm này. Lượt tạm vắng còn trong Chưa xong và được trừ khỏi số có mặt.

## Phạm vi còn mở

Phòng khám hiện nhập hồ sơ bằng tay và có một máy quét QR căn cước. Chưa có mẫu thử hoặc thông tin kết nối của đầu đọc. Chủ dự án xác nhận làm lưu ảnh sau khi chốt quyền giữ và thời hạn lưu. Kiểm thiết bị, ảnh và quyền xem chi tiết ảnh còn mở theo 1.14, 4.27, 5.14, 6.15 và 7.36. Luồng nhập tay hỗ trợ tìm theo số, bổ sung và đính chính theo quyền. Chưa thực hiện UAT tại phòng khám hoặc migration trên dữ liệu vận hành.

## Kiểm thử cục bộ

| Lệnh | Kết quả |
|---|---|
| `npm run test:pg` | 162/162 ca trên 57 tệp. Đối chiếu 1.001 người qua 21 trang, chặn mã khác nháp hoặc khác trạm, thay đổi phiên bản dòng, thêm ứng viên mới, cho lưu với đủ dữ kiện. Kiểm quyền nhận nhầm, giữ lượt chờ bác sĩ và xác nhận đúng người. |
| `npm test`, `npm run typecheck`, `npm run lint` | 428/428 ca unit, HTTP và frontend. TypeScript, lint và kiến trúc 5 tầng đạt. |
| `npm run test:roles` | Chromium 159, 6 vị trí. Tìm hồ sơ, mở lịch sử, đổi bộ lọc, chuyển focus bằng bàn phím, chế độ giảm chuyển động. Khung rộng 1.440, 1.024, 390 và 320 px. Lưu riêng không mở lượt. Đối chiếu lệnh khi ngắt phản hồi sau commit và kiểm chỉ một lượt được mở. |

Giữ mở nghiệm thu 7.52 cho kiểm đủ tổ hợp zoom 200%, cảm ứng trên thiết bị thực, thay quyền giữa lúc sửa nháp và mất kết nối trên toàn bộ ba màn hình. Các ca kiểm quyền đã chạy qua API và phiên Chromium cục bộ.

## Đo trên dữ liệu lớn

`npm run bench:patients` tạo 51.001 hồ sơ và 254.999 lượt giả trong schema thử, gồm 1.001 người trùng cả tên chuẩn hóa và số liên hệ. Dùng cùng SQL trước và sau 072–073, kiểm kết quả giống nhau. Thời gian là trung vị 5 lần từ PostgreSQL, tính cả khối trúng bộ đệm và khối phải đọc.

| Truy vấn | Trước (ms) | Sau (ms) | Khối trước → sau |
|---|---:|---:|---:|
| Lượt hôm nay, đếm theo trạng thái và lấy 50 lượt | 41,126 | 0,953 | 4.942 → 339 |
| Trang đầu đối chiếu ứng viên | 7,926 | 7,847 | 2.552 → 2.553 |
| Đọc và khóa lại 1.001 ứng viên khi lưu | 9,181 | 9,562 | 2.476 → 2.476 |

PostgreSQL chọn chỉ mục 073 cho Lượt hôm nay. Chỉ mục này chiếm 1,96 MiB trên bộ thử. Đối chiếu dùng các khóa và chỉ mục có sẵn. Tính lại mã và kiểm quyền diễn ra ở backend, ngoài thời gian SQL trong bảng. Lô thêm 1.000 lượt mất 89,72 ms trước và 97,39 ms sau toàn bộ 072–073. Chưa đo độ trễ dưới tải nhiều người trên VPS.

## Bổ sung tại quầy

- **POS-17-S2.** Cấp rõ `CORRECT_PATIENT_NUMBER` cùng `LOOKUP` và `READ_DETAIL` để Tiếp nhận đính chính. Nhập 12 chữ số từ giấy tờ, xác nhận đã đối chiếu và chọn lý do. Giao diện chỉ trả trạng thái đã có số. 075 dùng khóa hiện có. Kiểm tra phiên bản và khóa duy nhất, trường hợp gửi lại cùng khóa, quyền đã thu hồi, và audit chỉ giữ loại lý do cùng phiên bản. Vai trò chạy ứng dụng bị từ chối nếu cập nhật trực tiếp bảng số.
- **POS-02-S2/S3/S7.** Chromium mở bản xem trước, giữ căn cứ đã ký và tiếp nhận. Đổi phiên bản nguồn ngay sau lúc xem trước, kiểm quầy giữ đúng lượt đã mở và chọn dùng chỉ định sau khi đối chiếu lại. Lượt mới còn chờ xác nhận đo.
- **POS-27-S2.** Chromium thử 1.200 hồ sơ giả, 25 hồ sơ mỗi trang. Dòng ở trang hai hiện ba ngày, mở rộng khoảng để xem ngày thứ tư, đóng bằng Escape rồi trở về đúng nút, trang và từ khóa đang dùng. Các ca chọn mẫu, rà ngày 21 và toàn bộ nghiệm thu 7.43, 7.52 vẫn theo danh sách kiểm riêng.

Kiểm lại sau 075 bằng `npm run test:pg` đạt 163/163, `npm test` đạt 429/429, `npm run test:roles` đạt sáu vị trí. TypeScript, lint và kiểm kiến trúc đạt. OpenSpec strict đạt 12/12, schema và doctor đạt, kiểm quy trình đạt 9/9. Tiến độ OC-07 đạt 119/253 sau 4.26 và 7.10.

## Nghiệm thu bổ sung phần nhập tay

- Khi tìm đúng người có lượt mở, hồ sơ hiển thị trạng thái và nút mở lượt. Nếu ca ngừng nhận trong khi nhập, chuyển sang chỉ lưu, giữ nội dung và chỉ tạo hồ sơ. Có thể xác nhận hẹn sang ca khác từ chi tiết lượt theo quyền hiện hành. Lượt hẹn không tăng số đang có mặt. Thông báo khôi phục sau mất phản hồi dùng tên, mã theo lệnh gốc.
- Lượt hôm nay phân biệt tổng lượt, số bệnh nhân khác nhau và lượt đang có mặt. Bộ thử có một người đến hai lần, một người tạm vắng và một lượt hẹn quay lại. Lọc theo lượt và giữ bộ lọc khi đổi tab.
- Kiểm trên Chromium với 1.200 ứng viên cùng tên chuẩn hóa qua 24 trang, một hồ sơ có bốn ngày hoạt động và tìm kiếm rỗng. Lưu người riêng sau khi đối chiếu đủ và có khác biệt đã xác minh. Kiểm bàn phím, focus, chế độ giảm chuyển động, viewport 1.440, 1.024, 390, 320 px, mô phỏng cảm ứng và phóng to 200% bằng CSS trong Chromium.
- Khi mất mạng, màn hình ẩn dữ liệu. Phiên cũ còn hiệu lực khôi phục được nháp nhập tay từ bộ nhớ và yêu cầu đối chiếu lại. Căn cước và mã đối chiếu không được phục hồi. Khi thu hồi quyền, nháp được ẩn và phiên mới không nhận lại dữ liệu nháp.
- Các bước xem lịch sử của 7.43 đã kiểm theo POS-27-S2. Ca Bàn khám về chọn mẫu và ngày 21 đã kiểm ở [bản dựng riêng](oc07-clinical-ui.md). 7.41 còn kiểm thiết bị đích và các phần hướng dẫn, mẫu. QR và ảnh chuyển đợt sau theo chỉ đạo của chủ dự án. Chưa chạy UAT trên thiết bị phòng khám.

Lần đo tiếp theo trên 51.001 hồ sơ và 254.999 lượt giả, cùng bộ PostgreSQL 18 cô lập, trung vị 5 lần. Trên cùng schema đã có chỉ mục 072–073, hàng chờ mở giảm từ **10,999 ms và 1.317 khối** xuống **0,100 ms và 5 khối** sau khi truy vấn dùng tập trạng thái của chỉ mục `idx_visits_active_queue` có sẵn. Hai cách trả cùng lượt. Lượt hôm nay, gồm cả đếm bệnh nhân khác nhau, thực thi trong **0,880 ms** với 289 khối. Lần kiểm khóa 1.001 ứng viên khi lưu mất **9,545 ms**. Các số này là thời gian thực thi SQL cục bộ.

Kiểm thử nhập tay 7.8 và giao diện 7.52 đạt trên Chromium 159, dùng bộ hồ sơ giả. 7.52 dùng lại [bằng chứng Điều phối POS-06-S4](oc07-dispatch-751.md) cho phần lịch và phòng. PostgreSQL đạt 163/163, unit, HTTP và frontend đạt 429/429. Tiến độ OC-07 đạt 121/253. Bản review tại `http://localhost:5173/login` đã khởi động bằng chế độ `--patients` và phản hồi HTTP 200.
