# OC-07 · Thử cùng chủ dự án trên một PC · 31/12/2026

Bản được thử là [b85c6b7](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/b85c6b7bbfd1bcb930a4a8dc88fa3453b62466f4). Chủ dự án thao tác trên PC Windows và Chrome cảm ứng giả lập 390 × 670. Dữ liệu giả, mỗi cặp phiên chung một địa chỉ và một cơ sở thử cô lập. Đối chiếu hai cửa sổ theo **cùng cổng, mã lượt, mã người bệnh và giường**. Khi đổi ca thử, đóng cặp cửa sổ cũ. Sáu vị trí xuất hiện qua ba ca độc lập. Chưa phải sáu người thao tác đồng thời tại phòng khám.

## Năm tình huống chủ dự án xác nhận

| Ca | Thao tác và kết quả mong đợi | Quan sát |
|---|---|---|
| CF7-01 · W4B, D10, POS-09 | Bác sĩ xác nhận đã đo, không nhập trị số. Tiếp nhận tự cập nhật đúng lượt. | Dấu tích và giờ đo hiện đúng người, không tải lại. |
| CF7-01 · 1.3, POS-01, POS-30 | Bác sĩ kiêm nhiệm chuyển sang Hồ sơ. Không thấy lượt khám chưa giao. Chuyển lại vẫn giữ mốc đo. | Đúng cả hai chiều, không yêu cầu xác nhận đo lại. |
| CF7-01 · 8.16, POS-14 | Đăng xuất riêng ở Bàn khám. Quay lại, F5, không được thấy người bệnh. Tiếp nhận vẫn làm việc. | Điện thoại vẫn ở trang đăng nhập, không hiện người bệnh. Tiếp nhận cập nhật được. |
| CF7-09 · D11, POS-28 | Hướng dẫn B đón, hoàn tất và xác nhận. Điều phối chỉ được đề xuất sau khi xong. | Hai lệnh thành công. Khi đang hướng dẫn không có đề xuất hoặc giữ giường. Khi xong có gợi ý G06 lúc 09:32, chưa giữ giường. |
| CF7-12 · 8.14, 8.19, POS-29 | KTV C bắt đầu Xoa bóp ở G09. Tải lại, kiểm công đoạn và thời gian còn lại trên cả hai phiên. | Cùng công đoạn và hạn kết thúc, một lệnh bắt đầu, không có lệnh hoàn tất. Đồng hồ từ 20:00 còn 17:05. Chủ dự án xác nhận G09 đang điều trị và đếm giảm trên PC. |

Điểm gây nhầm khi thử lần đầu là hai ca có cùng mã mẫu. Mốc dự kiến 09:32 thuộc CF7-09 ở ca Hướng dẫn. Chủ dự án đã đối chiếu lại G09 ở đúng cặp Điều phối và KTV. Để lặp lại độc lập, dùng [hướng dẫn chạy dữ liệu mẫu](../../../README.md) với các hồ sơ trình duyệt tách biệt. Sau khi dựng web và mở PostgreSQL thử, chạy `npm run web:serve` cho CF7-01 hoặc `npm run web:serve -- --team --dispatch` cho CF7-09 và CF7-12. Đăng nhập đúng vị trí trong một lần chạy. Không cần cấp thêm quyền.

## Đo riêng bằng tự động hóa

- Với CF7-01, bấm Quay lại ở xác nhận không gửi lệnh. Xác nhận đúng mã gửi một lần. Hai lần thử độc lập mất 460 ms và 532 ms từ thao tác xác nhận đến khi PC hiển thị giờ. Ở lần thứ hai, sau khi giao bàn, bắt đầu khám đến lúc quầy hiện Đang khám là 879 ms. Mốc đo ban đầu được giữ. Mẫu nhỏ, không dùng làm p95.
- Với CF7-12, tải lại KTV thì hai đồng hồ cùng 19:52. Tải lại thêm Điều phối thì hai bên cùng 19:50. Không tạo thêm công đoạn hoặc xác nhận lần hai.
- Một phép thử riêng ngắt kết nối trong Chrome của KTV. Màn hình ẩn dữ liệu khi chưa kiểm được phiên. Nối lại và tải lại thấy 19:45, cùng công đoạn, cùng thời hạn phía máy chủ. Chưa thử hai mạng hoặc hai thiết bị vật lý.

- Theo dõi đủ 20 phút thực tế, không dịch đồng hồ máy. Khi qua hạn, G09 hiện Cần kiểm tra và KTV hiện Đến hạn · Kiểm tra thực tế. Hai ảnh chụp kế tiếp hiển thị lần lượt quá 6 và 7 giây. Vẫn cùng hạn kết thúc và công đoạn đang làm. Không có lệnh hoàn tất hoặc tự nhả giường.

## W9 · Thử nhập tay cho 1.14 và 8.15

Ca bổ sung dùng màn hình Hồ sơ và một phiếu trống tạm trên PC, không gửi dữ liệu sang phần mềm cũ. Nhân viên được giao mở POS15-SEPARATE, chọn Chép và kiểm, dán bằng tay rồi đối chiếu từng trường. Trình duyệt thử chặn ghi tự động vào clipboard. Tài khoản Hồ sơ khác không được giao nhận 403 khi yêu cầu dữ liệu.

| Phép thử | Kết quả |
|---|---|
| Tự động, dữ liệu giả | Bỏ qua hộp xác nhận không sinh biên nhận. Từng trường khớp, số biên nhận lần lượt 1, 2, 3. Tải lại vẫn còn 3. |
| Chủ dự án, lần đầu | Chủ dự án thấy 3/3 sau khi tải lại. Phép so sánh tại thời điểm lấy mẫu từng trường không khớp cả ba lần. Không đủ thông tin để kết luận nguyên nhân lần này. |
| Chủ dự án, Phiếu B có phản hồi ở từng ô | Khi số xác nhận vừa lên 1/3, ô Thủ thuật trên phiếu còn trống. Mã nhân viên và Thời gian khớp ngay tại lần đo tương ứng. Cuối ca cả ba giá trị khớp chính xác theo bộ thử và chủ dự án. Tải lại vẫn có đúng ba biên nhận. |

**3/3 là số trường nhân viên xác nhận đã đối chiếu.** Phép thử đọc từng ô thuộc riêng phiếu giả lập. ClinicFlow không đọc dữ liệu bên kia và không thể suy ra bên nhận đã lưu. Thử trên hai phần mềm với mẫu đích ẩn danh và người phụ trách vẫn còn mở. Không thêm bước phê duyệt hoặc lấy thêm quyền. Tham chiếu [tệp 5, 22:45–24:05](../../requirements/oc07-2026-12-22/5.md) và W9, POS-18-S4.

## G5 và đối chiếu kỹ thuật 9.4

[GitHub Actions 52882340990](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/actions/runs/52882340990) kiểm thành công, bỏ qua triển khai. [Gói 18295604302](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/actions/runs/52882340990/artifacts/18295604302) khớp 393/393 tệp, 54 bảng và 42 migration. G5 từ 09:42:07 đến 10:11:51 giờ Việt Nam, 28/28 bước, 626 ca ứng dụng, 183 ca PostgreSQL và 33 ca kiểm gói. 5 ca phân loại phạm vi chạy riêng. Quyết định G6 còn trống.

| Bằng chứng | SHA-256 |
|---|---|
| checks.json | `cc3b0cd36afc62217deb849abe4f05eb2f68558f7aae69f287da817ea816583b` |
| Danh mục bản đã thử | `8d2b340b43abfb6d6b00b8f8fc4d1b93da8b0be470ba09c713b5529966b532c8` |
| ZIP GitHub | `c4ae500d4600b4608920d0d0ad4626ae1493907c7cab276882c954364d6aae66` |
| clinicflow.tar.gz | `e6750c39e686b3e2d3da976ea40f0f768b1e1ed6b601ce9da8f4fea05f1c8244` |

Lần đầu ở cây nguồn đang sửa dừng tại bước 25, khi bộ dựng giao diện đã thay đổi. Một lần chạy đủ khác trên Windows không đạt đối chiếu gói do 9 tệp bị chuyển LF thành CRLF. Giữ riêng các kết quả đó. Lượt đạt ở trên dùng đúng byte của commit trong bản sao Git mới. Không sửa tệp kết quả hoặc ghép các lần chạy.

Sau commit, bổ sung quy tắc LF và kiểm tự động trong bộ kiểm gói. Bộ kiểm riêng đạt 7/7. Thử lấy cả 10 tệp chạy từ chỉ mục Git tạm khi bật `core.autocrlf=true`, nội dung vẫn khớp từng byte. Quy tắc này và các thay đổi đang phát triển song song nằm ngoài gói đã đối chiếu.

## Phạm vi và nguồn

Theo bản trích ngày 22/12, [tệp 7, 03:30–05:00 và 11:40–12:20](../../requirements/oc07-2026-12-22/7.md) về đo tại lượt và hướng dẫn, [tệp 9, 04:20–05:55](../../requirements/oc07-2026-12-22/9.md) về phân công và [tệp 5, 36:35–37:30 và 55:00–56:10](../../requirements/oc07-2026-12-22/5.md) về thao tác xác nhận của người thực hiện. Các bước này theo quy trình khách hàng. [Điều 69 Luật Khám bệnh, chữa bệnh](https://xaydungchinhsach.chinhphu.vn/toan-van-luat-15-2023-qh15-kham-benh-chua-benh-119231127164453959.htm) là căn cứ đối chiếu bảo mật hồ sơ. Không suy ra thẩm quyền chuyên môn từ vai trò.

- Chủ dự án giữ [OneDrive Microsoft 365 của tổ chức](oc07-onedrive.md). Không đưa tệp vào OneDrive cá nhân. Bản nền lúc 00:00 giờ Việt Nam, chạy bù sau khởi động, giữ hai bản tốt gần nhất tại nguồn cùng WAL cần thiết. Chỉ bật chuyển bản mã hóa khi có ổ thử, quyền ứng dụng và quy trình giữ khóa riêng. Chưa kiểm Microsoft 365 thật, lịch đẩy và thời hạn lưu ngoài máy.
- Giữ hoãn tính công, vật tư, QR và ảnh căn cước. Không đóng các mục cần hiện trường theo [sổ phạm vi](oc07-onsite-remaining.md). Tiếp theo là [1.4, 1.5 và 1.13](../oc07-gates-local.md) với sổ cùng đợt, thay chỉ định, hồ sơ thiếu căn cứ và chuyển ca. Cần đại diện đúng vị trí, thiết bị và dữ liệu giả theo [phiếu diễn tập](oc07-gates-trial.md).
