# OC-07 · 9.4 · Phiếu chuẩn bị nghiệm thu tại phòng khám

**Chưa có quyết định G6.** Chỉ dữ liệu giả. Chưa chạy trên VPS, hai thiết bị và hai mạng thật. Dùng [hướng dẫn VPS và CI/CD](../../../deploy/uat/README.md) để chuẩn bị. Không dùng bản thử làm hồ sơ bệnh án chính thức.

## Cách tổ chức

1. Ghi mã đợt, commit đủ 40 ký tự, SHA-256 gói và danh mục tệp, phiên bản SQL, mã bộ giả, thời điểm Việt Nam, trình duyệt, thiết bị và mạng. Dừng nếu sai nguồn, sai quyền hoặc có dữ liệu thật. Khóa cập nhật trong ca.
2. Ca đầu dùng sáu tài khoản theo vị trí. Ca sau dùng người kiêm nhiệm, đổi vị trí có chủ đích và kiểm lại thu hồi. Vào `/login`, chọn vị trí, mở `/worklist`. Ghi theo từng ca người làm, thời gian, kết quả thực tế, mã ảnh hoặc nhật ký đã lược dữ liệu và số thao tác. [Phiếu đo G1–G4](oc07-gates-trial.md) tách thăm dò và nghiệm thu. Dùng [bốn ngoại lệ chi tiết](oc07-93-uat.md) cho B01–B04.
3. Nếu lệch, giữ nguyên lần đầu. Ghi mã lỗi, tác động, người xử lý, hạn, bản sửa, kết quả thử lại và người đối chiếu. Khi gặp sai người, ghi lặp, lộ dữ liệu, mất căn cứ hoặc có hai nguồn ghi, dừng ghi và báo ngay cho phụ trách. Thử phục hồi và lỗi đĩa chỉ trên tài nguyên diễn tập tách biệt đã được duyệt.
4. Chủ dự án ghi riêng quyết định, căn cứ, thời gian, hạn và điều kiện. Trường trống là chưa có bằng chứng. Không gộp kiểm tự động với người ký tại cơ sở. 9.5 và 9.6 cần quyền riêng.

## Kịch bản

| Mã | OC-07 | Phụ trách | Chuẩn bị và thao tác | Kết quả cần đối chiếu |
|---|---|---|---|---|
| A01 | 9.1, 9.4 | Chủ dự án và kỹ thuật | Chọn bản thử. Đối chiếu commit, SHA-256 gói, danh sách tệp, bộ SQL và kết quả CI cùng lần chạy. Tạm khóa cập nhật. | Mọi dấu kiểm khớp cùng một bản. Dừng khi thiếu kết quả, sai máy, sai dữ liệu hoặc còn kết nối thật. |
| A02 | 8.1, 8.2 | Kỹ thuật | Khởi động lại VPS thử. Trước đăng nhập, kiểm dịch vụ, tên miền và trạng thái Điều phối sau gián đoạn. | Host tự lên với đúng bản. Khi cần đối chiếu, chế độ tự động chưa tự gán. Chỉ một CSDL cho phép ghi. |
| A03 | 8.6, 8.21 | Kỹ thuật và hai trạm | Dùng PC và điện thoại ở hai mạng đã duyệt. Mở trang, tải tài nguyên, đăng nhập, đổi một việc và quan sát trạm kia. | Trang, API và cập nhật trực tiếp cùng tên miền HTTPS. Cổng CSDL và 18443 không mở ra ngoài. Ghi máy, mạng, phiên bản. |
| A04 | 8.11, 8.19, 8.21 | Quản trị và hai trạm | Thử trạm thiếu chứng thư. Gia hạn chứng thư máy chủ. Đổi rồi thu hồi trạm A khi đang xem, thử kết nối lại. Kiểm trạm B. | Không cấp quyền qua tiêu đề giả. A mất quyền đọc, ghi và nhận tin. B vẫn hoạt động. Ghi thời gian che dữ liệu của A. |
| A05 | 8.14 | Tiếp nhận và bác sĩ | Tìm hai hồ sơ giả trùng tên. Chọn đúng mã, nhận người mới, thử gửi lại. Xác nhận đã đo huyết áp theo quyền, để trống hai số. | Đúng một lượt. Chưa xác nhận đo thì chưa qua bước bắt buộc. Không tự tạo số đo hay cộng buổi. |
| A06 | 8.14 | Bàn khám | Mở đúng lượt, chọn nhóm chính và bệnh kèm. Dùng gói rồi chỉnh riêng và ký. Đối chiếu ở Điều phối. | Đúng chỉ định đã ký cho lượt này. Mẫu gốc còn nguyên. Người không có quyền không ký được. |
| A07 | 8.14 | Điều phối và Hướng dẫn | Giao đích danh hai lượt cho một người. Nhận, xong một lượt rồi bàn giao lượt còn lại cho người thứ hai. | Số đang hướng dẫn và người nhận đúng. Người cũ không còn quyền xử lý phần đã giao. |
| A08 | 8.14, 8.25 | Hai điều phối viên | Cùng phân một giường trống cho hai lượt khác nhau. Đổi giờ, người hoặc chính sách ở trạm kia trước khi xác nhận lại. | Chỉ một lần giữ hợp lệ. Phương án cũ được kiểm lại. Không trùng người, máy hay giường. Đối chiếu nhật ký. |
| A09 | 8.14 | Bác sĩ, Điều phối và KTV | Dùng cặp pha giả được duyệt đúng nhóm chính, cùng giường, đủ năng lực giám sát. Thử lại khi bỏ điều kiện kết hợp. | Chỉ kết hợp theo quy tắc đã duyệt. Khi không đủ điều kiện, không ép chồng pha. Hết giờ chỉ nhắc kiểm tra. |
| A10 | 8.14 | Hai KTV | Bàn giao giữa công đoạn, kết thúc phần thực hiện và trả giường. Kiểm lại thời gian ở cả hai máy. | Đúng người và khung giờ từng đoạn. Một lần làm. Giường chỉ sẵn sàng sau bước vệ sinh hợp lệ. |
| A11 | 8.14 | Hồ sơ và bác sĩ | Hoàn thiện hồ sơ, ghi ra viện theo căn cứ. Chạy lại với bác sĩ kiêm nhiệm, thử riêng từng quyền và trường hợp có cả hai. | Chỉ người được giao và đủ quyền ghi. Hai quyền cùng giao dịch không để lại nửa kết quả. Không cộng quyền từ vị trí khác. |
| B01 | 9.3 POS-02-S3 | Tiếp nhận và bác sĩ | Ca tái khám giả 3/10. Thử sổ thiếu căn cứ hoặc khác. Khi đang đối chiếu, trạm khác đổi bản nguồn rồi quầy tiếp nhận. | Giữ một lượt chờ chỉ định. Không áp dụng bản cũ, không giữ giường hay cộng buổi. Kiểm lại đúng lượt sau tải lại. |
| B02 | 9.3 POS-03-S2 | Bác sĩ và Điều phối | Kết thúc khám khi thiếu dữ liệu chỉ định. Kiểm bàn và người. Bổ sung và ký lại đúng lần khám. | Nhận định còn, chờ bổ sung, có đệm, chưa giữ giường. Chỉ một chỉ định. Không coi nháp là bản đã ký. |
| B03 | 9.3 POS-04-S4 | Điều phối và KTV | Thử ghi thay thiếu quyền, sau đó đủ quyền. Ghi KTV thực hiện, giờ thật, lý do và căn cứ giả. Gửi lại một lần. | Lệnh thiếu bị chặn. Ghi hợp lệ đúng một lần, phân biệt người làm và người ghi. Giường chưa tự nhả. |
| B04 | 9.3 POS-05-S4 | Hồ sơ và người đính chính | Sửa giấy trước và sau ra viện. Kiểm hai bản, thử trả thiếu lý do rồi bổ sung. So ngày cần xuất lại. | Còn việc thì phải kiểm lại. Giữ bản cũ và quyết định gốc. Không thêm lần ra viện hay mở giường. Nhắc đúng ngày. |
| B05 | 8.13, 8.16 | KTV và Điều phối | Trên máy dùng chung, ngắt mạng trước ghi, rồi thử mất phản hồi sau ghi. Đăng xuất và đổi người, nối lại. | Không ghi ngoại tuyến. Kiểm lại lệnh chưa rõ kết quả trước khi thử lại. Không nhân đôi. Người sau không thấy dữ liệu cũ. |
| B06 | 8.17, 8.20 | Hồ sơ và Báo cáo | Theo một đợt giả qua ba kỳ có ngày vắng. So báo cáo ngày, chờ ra viện và đã ra viện. Sửa sau xuất rồi tải lại. | Không sinh buổi ngày vắng. Mỗi lần làm một dòng có từng KTV. Đúng ngày lọc và nhắc xuất lại. Lưu dấu tệp, kiểm quyền. |
| B07 | 8.15 W9 | Nhân viên Hồ sơ | Sao chép trường được phép sang bản mô phỏng đích. Đối chiếu thủ công hai phía, đổi người và kiểm lại. | Đúng trường, người, ngày. Không tự gửi sang hệ thống thật, không suy ra đã hoàn tất. Phần đầu đọc QR để sau. |
| B08 | 7.55 | Tiếp nhận, Hồ sơ và bác sĩ | Dùng phiếu giả. Thử in, xem trước và ghi với từng quyền. Thu hồi trước xác nhận. Kiểm riêng quyền Excel và xác minh. | Không kế thừa quyền. Chỉ bác sĩ đủ điều kiện xác minh. Chặn ghi khi mất quyền, không ghi trùng khi thử lại. |
| C01 | 8.11, 8.12 | Kỹ thuật và đại diện cơ sở | Lượt A đo số phiên, thao tác, p50, p95, lỗi và tải máy khi chạy báo cáo, sao lưu. Chốt ngưỡng trước lượt B độc lập. | Ghi riêng hai lần, đủ mẫu và lỗi từng luồng. Không duyệt ngưỡng hồi tố. 20 phiên và 120 lượt mỗi ngày chỉ là dự toán. |
| C02 | 8.7, 8.22 | Vận hành | Dùng lịch thử qua 00:00 Việt Nam. Chạy hai tác vụ cùng kỳ, thử khởi động chậm khi CSDL chưa sẵn sàng rồi kiểm chạy bù. | Chỉ một bản hợp lệ cho một kỳ. Không bỏ qua lỗi. Khởi động lại khi chưa có người đăng nhập vẫn đối chiếu kỳ. |
| C03 | 8.23 | Vận hành | Tạo hai bản hợp lệ. Mô phỏng sai khóa, thiếu chỗ và tệp lỗi trên kho thử. Kiểm lại sau một kỳ thành công. | Giữ hai bản tốt và WAL cần thiết. Lỗi được báo, không xoay mất bản dùng được. Khóa giải mã nằm riêng. |
| C04 | 8.9, 8.10, 8.24 | Chủ phòng khám và kỹ thuật | Cô lập nguồn. Khôi phục lần lượt cả hai bản sang máy thử khác và phát lại WAL đến mốc chọn. Đo đến hết đối chiếu. | Ghi dung lượng đỉnh, thời gian và giao dịch mất. Đối chiếu mục tiêu RPO 15 phút, RTO 30 phút. Thiếu bản độc lập thì ghi vướng. |
| C05 | 8.18 | Hồ sơ và quản trị | Kiểm đợt mở, tài khoản, trạm, lịch, nhắc kỳ và báo cáo sau phục hồi. Thử phiên cũ, lệnh cũ và ghi trước khi cho phép. | Không mở ghi nếu chưa đối chiếu. Phiên và lệnh cũ không dùng lại. Không khôi phục quyền đã thu hồi. Ghi rõ phần hoãn. |
| C06 | 8.3, 8.4 | Kỹ thuật | Thử nâng bản sao, giữ tab cũ. Thử quay lại trước ghi mới. So phiên bản, mã bộ dữ liệu, số bản ghi, phiên và phân quyền. | Không nhận ghi sai phiên bản. Trước khi mở phải khớp dữ liệu và có đúng một nguồn ghi. Tách khỏi CD. |
| C07 | 8.5 LAN-06-S2 | Kỹ thuật và chủ dự án | Trên bản sao, tạo một thay đổi sau nâng cấp rồi diễn tập sự cố. Dừng ghi hai đầu, giữ thay đổi, so chênh lệch. | Không tự phục hồi đè. Có danh sách giao dịch phát sinh, người duyệt và kiểm một nguồn ghi tương thích trước mở lại. |
| C08 | 9.4 LAN-06-S1 | Chủ dự án | Khớp lại gói, bản cài, kết quả hai mạng, ngưỡng, bốn ngoại lệ, sao lưu, sự cố và danh sách việc còn thiếu. | Ghi rủi ro, người xử lý, điều kiện và nguồn quyết định riêng. Không tự phê duyệt hay tự chuyển sang vận hành. |

## Trách nhiệm khi chưa đủ bằng chứng

| Còn thiếu | Rủi ro | Phụ trách và điều kiện đóng |
|---|---|---|
| Gói cùng SHA đã qua CI, kiểm phụ thuộc, cấu hình và cài thử Linux | Dùng sai bản hoặc dịch vụ không lên | Kỹ thuật lưu lần chạy, dấu gói, kết quả kiểm và chạy lại trên đúng VPS |
| Chứng thư, thu hồi, hai mạng, đo tải A và B | Còn quyền hoặc chậm cập nhật khi đông | Quản trị và người đại diện cơ sở ghi số đo, ngưỡng đã duyệt và lỗi |
| Quyền từng vị trí và bốn ngoại lệ 9.3 | Sai người, sai lần ghi | Người trực tiếp thử ký riêng từng ca với mã chứng cứ |
| Sao lưu độc lập, thực nghiệm phục hồi, kiểm chênh lệch | Mất giao dịch hoặc có hai nguồn ghi | Chủ giữ khóa và kỹ thuật ghi mốc WAL, RPO/RTO, kiểm đếm và quyền mở lại |
| Quyết định G6 | Phát hành ngoài phạm vi | Chủ dự án đối chiếu tất cả bằng chứng và ký riêng. Chưa ghi Go hay No-Go thay chủ dự án |

Tạm hoãn tính công, vật tư, quét QR, ảnh căn cước và Cloudinary. B07 chỉ kiểm sao chép thủ công. C05 không xác nhận phần ảnh và giá chưa thử. 8.8 vẫn mở. Không lấy lưu trên cùng máy thay bản dự phòng độc lập.

## Căn cứ

- [Tệp 2, 00:00–02:30](../../requirements/oc07-2026-12-22/2.md) về luồng và kiêm nhiệm, [tệp 5, 25:00–28:15](../../requirements/oc07-2026-12-22/5.md) về trạm và đối chiếu phần mềm cũ, [tệp 7, 00:00–05:00](../../requirements/oc07-2026-12-22/7.md) về nhận diện, chỉ định, huyết áp và ngày có mặt, [tệp 9, 04:20–11:35](../../requirements/oc07-2026-12-22/9.md) về hướng dẫn, thời gian và kết hợp. Theo W1, W4–W7, W9, D07, D10, D11 và [G1–G4](../oc07-gates-local.md). Quy tắc kết hợp là ca kiểm phần mềm theo cấu hình đã duyệt, không hướng dẫn điều trị.
- Giữ bí mật và sử dụng hồ sơ đúng mục đích theo [Luật Khám bệnh, chữa bệnh, Điều 10 và Điều 69](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/12/214-vbhn-vpqh.signed.pdf#page=42). Các bước kiểm và quy tắc phân việc là lựa chọn của phòng khám. [Mục tiêu khôi phục và lịch sao lưu](../../architecture/08-web-vps.md) cần được đo trên đích.

## Kiểm tại máy phát triển ngày 29/12/2026

Nền [ffbb613 trên main](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/ffbb613486fedb071520109bd015eb2976c4d880) cộng thay đổi cục bộ cho 9.4. Chưa có SHA riêng cho phần mới. Không lấy dấu gói cũ của 003ab7c hoặc bản thử từ cây đang sửa làm bản phát hành. Node 24.21.0, npm tại máy 11.19.0, bản CI yêu cầu npm 12.2.2.

| Phép kiểm | Quan sát |
|---|---|
| OpenSpec và kiến trúc | Validate strict đạt 12/12, schema intent-driven hợp lệ, doctor không báo lỗi, 9 kiểm quy trình đạt. 182/255, còn 73 mục. Lint, kiểm 5 tầng, typecheck và bản dựng web đạt. |
| Hồi quy | npm test đạt 592/592. Lần đầu 127.0.0.1:55441 từ chối kết nối. Đã khởi động lại cụm thử đúng thư mục, PostgreSQL 18.7, chạy lại toàn bộ test:pg đạt 181/181. |
| Chuyển gói | Sau khi sửa đọc danh sách tệp CRLF và thay liên kết thư mục bằng tệp chỉ phiên bản, 9/9 bài kiểm Node đạt với GNU tar 1.35. Bao gồm gói thực từ dist, tệp thừa, sai dấu, lô SQL chưa duyệt, số lần chạy cũ, khóa khi khởi động lỗi, trạng thái CSDL, chứng thư và cổng. Lệnh đóng gói chính thức từ cây chưa commit bị từ chối đúng dự kiến. Chuyển bản dùng hàm khởi động giả trong test. |
| Trạm | Hai lần chạy Chrome 159 có cửa sổ qua loopback. Thay chứng thư máy chủ, tài nguyên, API, SSE, trạm thu hồi che việc sau 41 ms và 39 ms trong hai lần riêng. Bản cũ trả 409, trạm bị thu hồi trả 403. Thử thêm mất mạng trước ghi và mất phản hồi sau commit. Một hoàn tất, một nhật ký. 8 trạng thái × 4 cỡ 1440×900, 1024×768, 390×844, 320×680. Không xác nhận hiệu năng đích từ số đo này. |
| CI/CD | Kiểm cấu trúc YAML, nhánh, job phụ thuộc, tách secrets, SHA của 4 action và cú pháp Bash. Chưa chạy trên runner GitHub, VPS, peer socket Linux, systemd, Nginx, SSH hay cron thật. Chưa có kết quả quét phụ thuộc mới. Không cấp quyền từ kết quả thử. |

Kiểm lại trên môi trường phát triển đã chuẩn bị theo README. Dùng đúng cụm thử, dừng nếu biến môi trường khác.

```powershell
npm run lint
npm run typecheck
npm test
npm run test:pg
npm run web:build
node --env-file=.env --test scripts/web/check-candidate.mjs scripts/web/check-uat.mjs scripts/web/check-delivery.mjs
node --env-file=.env scripts/oc07-station-smoke.mjs --renew --disconnect --headed
```

## Thử ngân sách 4 GiB và 50 GB trên máy dùng chung

**29/12/2026 · Chuẩn bị local cho 8.12 và 9.4.** Máy thử miễn phí có 16 GB RAM và hai dự án khác. Chọn VPS riêng cho khách sau khi đo. Kết quả đo thăm dò trên máy thử không thay nghiệm thu máy khách. Chưa biết hệ điều hành, CPU, ổ trống, tên dịch vụ, cổng SSH hay tải thực. Chưa cài gì lên VPS. [Chuẩn bị SSH và giới hạn](../../../deploy/uat/README.md) · [Đo chỉ đọc](../../../deploy/uat/observe.py).

| Phép kiểm | Kết quả tại máy phát triển |
|---|---|
| Bản dựng và hồi quy | Web build, lint, kiến trúc, typecheck đạt. 592/592 kiểm thử ứng dụng, 181/181 kiểm thử PostgreSQL. |
| Cấu hình PostgreSQL | Tạo riêng cụm tạm PostgreSQL 18.7 Windows. Giữ cấu hình bộ nhớ và ghi bền. Bỏ đường dẫn Unix, include WAL và các dòng peer, thêm xác thực quản trị SCRAM chỉ cho postgres qua loopback. Kiểm 12 giá trị trong pg_settings, không lỗi cú pháp HBA, 20 truy vấn thử qua pool 8, rồi dừng cụm. Lần đầu initdb không nhận stdin qua --pwfile=-, lần sau tiến trình con giữ pipe. Đã dừng cụm, thử lại với tệp một lần và tách luồng vào ra. Đây là kiểm cấu hình, không đo tải 20 trạm. |
| Gói và trạm | 11/11 bài Node đạt với GNU tar. Kiểm cổng 18443 trong Host và Origin khi dùng mTLS, chặn Host cũ, sai dấu, thiếu dung lượng, sai ngân sách, thiếu giới hạn, lần chạy cũ và khóa khi lỗi. Dùng listener trên cổng động local để tránh xung đột. |
| Đo tài nguyên | 4/4 kiểm thử Python trên số liệu giả, gồm không có nhóm, bộ đếm bị đặt lại, có áp lực và tính ước lượng. Chưa lấy mẫu Linux. |
| Chrome có cửa sổ | Hai trạm HTTPS kiểm đổi chứng thư, SSE, mất mạng trước ghi, mất phản hồi sau ghi, thu hồi trạm, chặn trình duyệt cũ và thao tác cảm ứng. |
| Chưa có bằng chứng | Workflow trên GitHub, SSH, sudo, cgroup, socket peer, đường hầm, đo nền, lưu WAL, cron, bản độc lập và khôi phục trên máy đích. Chưa đóng 8.12, 9.4 hoặc 9.5. |

Ghi riêng các lần đo theo G1–G4. Dùng cùng khoảng giờ có hoạt động của hai dự án. Kèm phiên bản, thời lượng, số mẫu, dung lượng dùng cho OS, WAL, các thế hệ sao lưu, thời gian đọc báo cáo, tỷ lệ lỗi và độ trễ p95 từng luồng. Không đính kèm IP, khóa hoặc dữ liệu người bệnh.

| Lần | Máy và tải | RAM còn ít nhất / đỉnh nhóm | CPU / I/O / throttling / OOM | Đĩa trống thấp nhất / tăng mỗi ngày | p95, lỗi, ảnh hưởng hai dự án | Kết luận |
|---|---|---|---|---|---|---|
| Nền | Hai dự án hiện tại, giờ cao điểm và sao lưu | — | — | — | — | Chờ SSH |
| Thăm dò | Thêm ClinicFlow, 1 → 6 → 20 phiên giả | — | — | — | — | Chưa đo |
| Sao lưu | Có báo cáo, WAL, lần lưu thứ ba, kiểm độc lập | — | — | — | — | Chưa đo |
| Đối chứng | Lặp sau khi chốt ngưỡng và cấu hình | — | — | — | — | Chưa đo |
