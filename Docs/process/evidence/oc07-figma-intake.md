# OC-07 · Tiếp nhận theo sổ và giao hướng dẫn

28/12/2026 · Mốc trước tinh giản là b789377 trên main. Áp dụng [đề xuất Ca sáng](oc07-figma-flow-review.md) vào web hiện hành. Các phép thử dùng dữ liệu giả, cùng hợp đồng API và quy tắc nghiệp vụ. Không thêm quyền, truy vấn hay thay đổi bảng.

## Chủ dự án xem gì trước

Mở `tmp/ClinicFlow-OC07-fig-review.html` trong Chrome, chọn tình huống, chọn kích thước và bấm **Tỉ lệ 1:1** để xem ảnh gốc. Các ảnh lấy từ ứng dụng chạy với dữ liệu thử độc lập, mã giường và thời gian có thể khác nhau giữa các ca. Hai nút Trước và Sau chuyển tình huống. Ảnh và log thử nằm ngoài Git.

| Điểm bắt đầu | Trước | Đã kiểm trên Chrome | Điều kiện |
|---|---|---|---|
| Tiếp nhận, đã có dòng kết quả phù hợp | 4 lần bấm | **2** · Đối chiếu sổ → Tiếp nhận theo sổ | Người bệnh có mặt, sổ khớp, chỉ định dùng lại được. Chưa tính gõ tìm hoặc đo |
| Điều phối, đã chọn đúng lượt | 4 lần bấm | **3** · Giao hướng dẫn → chọn người → Xác nhận giao | Giao lần đầu. Nếu đếm từ hàng chờ, cộng một lần chọn lượt cho cả hai cách |
| Một phương án phân giường đủ điều kiện | 2 lần bấm | **2** · Phân giường → Xác nhận phân giường | Kiểm số lượt, người, giường, máy khi có và giờ dự kiến trước khi giữ |

Mốc cũ theo bước chạy và mã trong [phân tích Figma](oc07-figma-flow-review.md). Hai lối tắt mới có kiểm dãy sự kiện click từ Chrome. Không nhập lại tên hoặc chỉ định và không đổi trang ở hai luồng thường này. Chưa đo tốc độ hay tỷ lệ chọn nhầm ở quầy thật.

## Kiểm theo màn hình

| Ảnh | Cách thao tác, người được thực hiện | Kết quả cần đối chiếu |
|---|---|---|
| 01–02 | Tiếp nhận → tìm mã hoặc tên → Đối chiếu sổ. Phải có quyền tra, đọc chi tiết, tiếp nhận và dùng lại chỉ định | Chỉ tải chỉ định của dòng đã chọn. So tên, mã, năm sinh hoặc dấu chưa rõ năm sinh, phần điện thoại được xem, thứ tự thủ thuật, tiến độ. Quay lại hoặc Esc không tạo lượt. Vẫn mở được từ hồ sơ |
| 03 | Tiếp nhận theo sổ khi đã đối chiếu và có mặt | Máy chủ tạo một lượt. Người được phép đo thấy hai ô số tùy chọn và nút xác nhận đã đo. Không mặc định đã đo. Không lặp nút mở lại chính lượt đang xem. Tóm tắt lại xuất hiện khi về quầy tìm trống |
| 04–06 | Sổ cần rà, phiên bản vừa đổi hoặc mất mạng khi đọc | Quay về đúng hồ sơ khi chưa tiếp nhận. Nếu máy chủ đã mở lượt thì giữ một lượt chờ chỉ định, không áp dụng bản cũ. Lỗi tải chỉ cho thử đọc lại hoặc quay lại. Khi mất phản hồi ghi, đối chiếu lệnh gốc trước khi gửi lại |
| 07 | Danh sách bệnh nhân → ngày của hồ sơ | Đã thử tìm trong 1.200 hồ sơ, chuyển trang, kiểm đúng người và trả focus. Lượt đang mở có lối vào riêng |
| 08–10 | Bàn khám → kết quả → nhóm bệnh → xem và áp dụng mẫu | Gợi ý ghi nhận định mở khi cần. Giữ các trường bắt buộc, mã, căn cứ và cảnh báo. Thủ thuật và số buổi hiện trước khi áp dụng. Phân biệt nháp, gửi duyệt và ký theo quyền |
| 11–13 | Điều phối → chọn lượt → Giao hướng dẫn. Cần quyền xem người nhận và giao việc | Không tự chọn người. Đối chiếu mã người bệnh, tên người nhận và tải hiện tại. Giao lần đầu xác nhận trong ngăn. Bàn giao phải xác nhận riêng, người cũ mất quyền |
| 14–15 | Điều phối → chọn lượt và xem phương án | Cạnh lượt có nơi thực hiện, người được đề xuất, máy nếu dùng và khung giờ. Thông tin dự kiến không thay cho giờ thực. Trên máy tính bảng, thu gọn thanh dưới để dành chỗ cho sơ đồ |
| 16–19 | KTV → chọn việc được giao → mở Tiến độ khi cần | Hiện việc, đồng hồ và thao tác hiện tại. Chạy hai pha vẫn giữ hai đồng hồ sau tải lại. Chặn kết thúc máy khi pha chèn chưa xong. Rời giường, vệ sinh và xác nhận sạch vẫn riêng |

## Ranh giới và nguồn

- BN06A, BN09A, BN13A, BN14A, D11, W4, W6B. [Tệp 6, 08:50–10:00](../../requirements/oc07-2026-12-22/6.md) về mẫu theo nhóm. [Tệp 7, 03:30–06:35 và 11:40–12:20](../../requirements/oc07-2026-12-22/7.md) về lịch sử và đón người. [Tệp 8, 00:00–00:32](../../requirements/oc07-2026-12-22/8.md) về danh sách đã chỉ định. [Tệp 9, 02:50–07:10](../../requirements/oc07-2026-12-22/9.md) về giao, tải và thao tác nhân viên.
- POS-02-S2/S3/S7, POS-27-S2, POS-28-S1, LAN-04-S8. Đối chiếu theo mã người, phiên bản hồ sơ, đợt, ca và phiên bản chỉ định. Máy chủ vẫn kiểm khi ghi. Giữ riêng người chỉ định, người thao tác và người thực hiện.
- [Điều 69 Luật Khám bệnh, chữa bệnh](https://xaydungchinhsach.chinhphu.vn/toan-van-luat-15-2023-qh15-kham-benh-chua-benh-119231127164453959.htm) là căn cứ rà phạm vi khai thác và bảo mật hồ sơ. [Hướng dẫn kỹ thuật YHCT của Bộ Y tế](https://ydct.moh.gov.vn/static/files/uploads/d01f9a27a150dd744baf023670052fe32fd2a04e7d657198c6fd790605154dfb.pdf#page=7) dùng đối chiếu phạm vi chuyên môn. Số lần bấm, bố cục và bộ lọc là lựa chọn riêng của phòng khám.

## Bằng chứng cục bộ

Chrome 159, PostgreSQL 18 trên cổng thử 55441. Dùng `npm run web:build`, đặt `CLINICFLOW_SHOTS` riêng cho mỗi lượt thử rồi chạy `node --env-file=.env scripts/<tên>.mjs` kèm `--headed` khi cần xem trực tiếp. Log tại `tmp/ws-fig-*.log`.

- `web-access-smoke`, `oc07-team-smoke --guidance`. Thử hủy, focus, cảm ứng mô phỏng ở 390 px, chỉ định đổi, tải lại, sai người, quyền, gửi lặp, chuyển nhân viên và mất phản hồi. Luồng giao kiểm riêng danh tính nhân viên với số đang phụ trách.
- `oc07-clinical-smoke` đã chạy luồng đầy đủ với hai đồng hồ, thu máy, chờ vệ sinh, trả và bàn giao hồ sơ. Thử riêng `--category-review`, `--category-review --split-review`, `--template-scope`, `--unbundled-order`, `--sequential`. Đạt các ca hai bác sĩ chia quyền, duyệt trùng chỉ ghi một lần, giới hạn thủ thuật, mẫu không gói và từ chối phương án cũ.
- `oc07-board-layout` kiểm bảng 9 giường trên 7 kích thước từ 320 đến 1920 px. Riêng bảng tại vị trí Điều phối, bản 1024×768 ban đầu bị che sát hàng cuối khi thêm nút. Đã giảm khoảng cách, thu hình giường và kiểm lại đáy cả 9 nút trên Chrome tại 1024 và 1440 px. Điện thoại vẫn cuộn danh sách.
- 19 tình huống ở 1440×900, 1024×768, 390×844 và 320×680. Đã kiểm giải mã 76 PNG, kích thước gốc, tên tải, không tràn ngang trang xem và nút tỉ lệ thật. Dùng dữ liệu từ từng bộ thử. Ảnh 15 là phương án tuần tự riêng, khác lượt minh họa song song ở ảnh 16–19.
- `npm test` đạt 548/548 trên 82 tệp, gồm 5 bài mới về điều kiện đối chiếu, phiên bản, số buổi, mở lượt đã có, rà lại và hủy đọc. `npm run test:pg` đạt 179/179 trên 57 tệp. Kiểm kiểu và quy tắc import đạt.
- `npm run web:build` đạt, có cảnh báo chỉ thị `use client` của thư viện giao diện. Kiểm nghiêm ngặt OpenSpec đạt 12/12, schema intent-driven hợp lệ, doctor không báo lỗi và kiểm quy trình đạt 9/9.
- Cần chủ dự án thử tại quầy với người trùng tên, sổ thay đổi và hai lượt chờ hướng dẫn. Giữ mở phần LAN-01-S3 của 7.41 tới khi có kiểm tra ngoài cơ sở bằng điện thoại được duyệt.
