# OC-07 · 9.4 · Phiếu chuẩn bị nghiệm thu tại phòng khám

**Chưa có quyết định G6.** Chỉ dữ liệu giả. Đã [kiểm trước trên VPS thử](#kiểm-môi-trường-linux-trước-uat). Chưa kiểm ứng dụng xuyên suốt bằng hai thiết bị và hai mạng thật. Dùng [hướng dẫn VPS và CI/CD](../../../deploy/uat/README.md) để chuẩn bị. Không dùng bản thử làm hồ sơ bệnh án chính thức.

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
| A03 | 8.6, 8.21 | Kỹ thuật và hai trạm | Dùng PC và điện thoại ở hai mạng đã duyệt. Mở trang, tải tài nguyên, đăng nhập, đổi một việc và quan sát trạm kia. | Trang, API và cập nhật trực tiếp cùng tên miền HTTPS. CSDL chỉ nghe riêng. Phân biệt máy chủ web nghe loopback với đầu chuyển tiếp TCP công khai 18444 chỉ dành cho ca mTLS tạm đã duyệt. Không mở trực tiếp máy chủ web hoặc thêm cổng khác. Ghi máy, mạng, phiên bản. |
| A04 | 8.11, 8.19, 8.21 | Quản trị và hai trạm | Thử trạm thiếu chứng thư. Gia hạn chứng thư máy chủ. Đổi rồi thu hồi trạm A khi đang xem, thử kết nối lại. Kiểm trạm B. | Không cấp quyền qua tiêu đề giả. A mất quyền đọc, ghi và nhận tin. B vẫn hoạt động. Ghi thời gian che dữ liệu của A. Diễn lại [gỡ quyền tài khoản khi có trạm mất mạng](oc07-station-rights.md) riêng với thu hồi một máy. |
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

**29/12/2026 · Mốc local 8.12 và 9.4 trước khi có SSH.** Máy thử miễn phí có 16 GB RAM và hai dự án khác. Chọn VPS riêng cho khách sau khi đo. Kết quả đo thăm dò trên máy thử không thay nghiệm thu máy khách. Chưa biết hệ điều hành, CPU, ổ trống, tên dịch vụ, cổng SSH hay tải thực. Chưa cài gì lên VPS. [Chuẩn bị SSH và giới hạn](../../../deploy/uat/README.md) · [Đo chỉ đọc](../../../deploy/uat/observe.py).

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
| Nền | Hai dự án hiện tại, mẫu 60 giây | 11,7 GiB khả dụng | CPU 4,45%, chờ I/O 0,03% | Còn 19,9 GB trên ổ chung | Chưa đo p95 | Cần đo riêng giờ cao điểm và sao lưu |
| Thăm dò | Thêm ClinicFlow, 1 → 6 → 20 phiên giả | — | — | — | — | Chưa đo |
| Sao lưu | Có báo cáo, WAL, lần lưu thứ ba, kiểm độc lập | — | — | — | — | Chưa đo |
| Đối chứng | Lặp sau khi chốt ngưỡng và cấu hình | — | — | — | — | Chưa đo |

## Kiểm môi trường Linux trước UAT

**29/12/2026 · 8.12 và 9.4 vẫn mở.** Mốc nguồn 55a4244 cộng thay đổi cổng, quan sát và cấu hình trong bản làm việc. Lần kiểm này diễn ra sau phần chuẩn bị local ở trên. Chưa bật CD hoặc chạy ứng dụng với dữ liệu người bệnh.

| Kiểm tra | Kết quả |
|---|---|
| SSH | Dấu RSA khớp known_hosts. Nối khóa Ed25519 được chủ máy chỉ định vào đúng tài khoản khảo sát. Kiểm đăng nhập mới bằng một danh tính, không agent hay mật khẩu. Quyền thư mục 0700 và tệp 0600. Không cấp nhóm Docker hay sudo. |
| Nền máy thử | Ubuntu 26.04 x86-64, systemd 259, cgroup v2, 8 vCPU. 31 mẫu trong 60 giây, còn tối thiểu 11.983 MiB RAM. Ổ duy nhất dùng 84%, trống khoảng 19,9 GB. Chưa có mount riêng cho ClinicFlow. |
| Mạng | 80, 443 và 18443 đã có dịch vụ. Kênh SSH qua 127.0.0.1:18444 nhận đúng chuỗi thử một lần. Cổng 55439 chỉ kiểm khả năng bind. Đã kiểm cả hai cổng không còn lắng nghe sau thử. Không thay proxy hoặc tường lửa. |
| Cấu hình | Mẫu cuối trong thư mục riêng của tài khoản khảo sát. Dấu SHA-256 của danh sách 16 tệp là `2aecbb5f1dce051611a691050da3384007c87f637544ecddd078c51da6824d8e`. Tệp quyền 0600, thư mục 0700. Kiểm SHA, Bash, visudo và 4 bài Python đạt. Không cài cấu hình từ thư mục do người dùng sở hữu. Khi triển khai cần lấy đúng bản đã duyệt, cài bằng quyền quản trị. |
| Kiểm cấu hình dịch vụ | Lần đầu phát hiện CPUAccounting đã bị bỏ trên máy này và thiếu tệp thực thi. Bỏ tùy chọn thừa theo [systemd trên Ubuntu](https://manpages.ubuntu.com/manpages/resolute/man5/systemd.resource-control.5.html). Kiểm gốc slice và unit web đạt. Kiểm toàn bộ unit đạt khi trỏ đường dẫn thực thi tới Node và PostgreSQL trong RAM. Đường dẫn cài cố định chưa có, phải kiểm lại khi cấp máy. |
| Thử tạm trên RAM | Tác vụ người dùng giới hạn 20% một lõi và 640 MiB. Giải nén gói Ubuntu, kiểm SHA-256 Node và SHA-512 npm. Node 24.21.0 đọc được mã bộ nhận, npm 12.2.2. PostgreSQL 18.7 khởi động qua Unix socket riêng với 256 MiB shared_buffers, 24 kết nối tối đa. Tạo được btree_gist và pg_trgm, truy vấn thử đạt. Không mở TCP, không bật lưu WAL, dùng xác thực peer trong thư mục tạm. Đỉnh khoảng 339 MiB, không có OOM. Đây là số của tác vụ kiểm phụ thuộc, chưa đo ClinicFlow khi phục vụ người dùng. |
| Sau thử | Xác nhận PostgreSQL thử đã dừng, vùng RAM tự dọn và hai tác vụ tạm không còn hoạt động. Cùng 14 container đang chạy trước và sau, không có container khởi động lại trong khoảng thử. Nginx, Docker và SSH giữ nguyên mốc hoạt động. Chưa đo độ trễ bên trong hai dự án. |
| Windows | Build, lint, typecheck đạt. 592/592 bài ứng dụng, 181/181 PostgreSQL và 11/11 bài UAT đạt. Kiểm cả trường hợp lệch Host hoặc Origin giữa hai cổng. |

**Bước tiếp theo.** Ưu tiên thử ứng dụng bằng dữ liệu giả trong vùng tạm cách ly nếu chỉ cần đánh giá luồng. Dữ liệu tạm mất khi dừng. Muốn kiểm triển khai bền, sao lưu, phục hồi và chi phí đĩa, cần hệ tệp riêng đủ dung lượng. Không dùng ổ gốc đang chứa hai dự án để diễn tập lỗi đĩa. Trước phê duyệt vẫn cần kiểm trạm, TLS, bộ dữ liệu, quyền, thử tải và đối chứng trên máy riêng của khách.

## Kiểm VPS thử qua Internet · 29/12/2026

**Phạm vi 8.12, 9.4, LAN-06-S1 và LAN-06-S3.** Chủ dự án cho phép công khai bản thử có dữ liệu giả, tách tên miền phụ nếu tên chính đang chạy Transport. Miền chính đang phục vụ ứng dụng khác. Đã giữ nguyên Nginx, cổng 80/443, cấu hình, dữ liệu và container cũ ngoài AgentSHB. Chỉ kiểm thăm dò. Chưa phát hành hoặc bật CD, chưa có quyết định G6.

| Hạng mục | Bằng chứng |
| --- | --- |
| Dọn trước thử | Ở lần đo đầu ổ gốc còn 19,87 GB, dùng 84%. Dừng có thứ tự bảy container AgentSHB đang chạy, cả bảy thoát mã 0. Gỡ 11 container và log 28,23 GB, mạng riêng và ba image có Dockerfile. Giữ bảy volume và mã nguồn. Giới hạn json-file 50m × 3 cho từng dịch vụ nếu dựng lại. Docker thu hồi 95 mục build cache riêng không dùng hơn 150 ngày, báo 30,09 GB. Còn 84,02 GB sau dọn, 83,87 GB sau thử và dọn gói tạm, dùng 31%. |
| Đối chiếu | Dấu tổng hợp ID, trạng thái, thời điểm khởi động và số lần restart của 10 container ngoài AgentSHB giữ nguyên trước và sau. Bảy đang chạy. Thời điểm kích hoạt Nginx, Docker và SSH giữ nguyên. Chưa kiểm giao dịch nghiệp vụ ứng dụng khác. |
| Bản chạy | Bản thử thủ công từ cây làm việc 55a4244 có thay đổi cổng chưa commit. Kiểm 381 tệp, SHA-256 kiểm kê `65bdaf4d14b5c77d510daacaab00526021c574cdba83f2446c70b9e483fda469`. Tách khỏi gói GitHub Actions. Node 24.21.0, npm 12.2.2, PostgreSQL 18.7 riêng qua Unix socket và peer, web không sở hữu bảng. Đã đối chiếu 40 migration, 54 bảng, 6 vị trí. Nạp từ bộ giả mới tạo trên PC, phê duyệt hai trạm qua nghiệp vụ. |
| Khắc phục | Lần nạp có lọc schema bỏ sót bước tạo schema. Giao dịch hoàn tác về 0 schema đích. Kiểm lại SHA, nạp gói chỉ chứa schema thử trong một giao dịch. Sửa quyền đi qua thư mục bản dựng thành 0750 cho nhóm web. Không cấp quyền ghi thư mục cho web. |
| Đường truyền | TCP riêng trên địa chỉ ngoài cổng 18444 chuyển nguyên luồng TLS về loopback cùng cổng, không thay Nginx. Chứng thư UAT riêng, khóa CA ở PC. Đúng trạm nhận 200, thiếu chứng thư bị chặn khi bắt tay, sai Host nhận 403. Cả hai DNS có thẩm quyền trả NXDOMAIN lúc đo. Thử từ PC qua Internet bằng ánh xạ tên riêng trong tiến trình, chưa chứng minh phân giải DNS công khai. |
| Kiểm sáu vị trí | Hai vòng tuần tự qua HTTPS. Mỗi lượt login, me, danh sách việc đúng vị trí trả 200, đăng xuất 204, thử lại cookie cũ 401. Vòng đo n = 6, đăng nhập 84–117 ms, me và danh sách nối tiếp 61–72 ms, đăng xuất và thử lại 57–61 ms. Bao gồm kết nối từ PC, không phải thời gian thao tác của nhân viên. |
| Chrome 159 | Màn đăng nhập, Tiếp nhận, Điều phối, Bàn khám và Hồ sơ ở 1440 × 900. Hướng dẫn và Thực hiện ở 390 × 844. Bổ sung chọn vị trí theo nhãn trợ năng cho bác sĩ kiêm nhiệm sau lần kiểm bị timeout. Đạt 6/6 lần mở đúng danh sách, no-store và không tràn ngang. Bảy ảnh chỉ lưu ngoài Git. |
| Quan sát | 31 mẫu trong 60 giây, có vòng kiểm tuần tự. 262 MiB cao nhất trong mẫu, 265 MiB đỉnh từ lúc tạo slice, trung bình 0,017 lõi, không OOM hoặc bị giới hạn CPU trong cửa sổ đo. Máy còn ít nhất 14.018 MiB. CSDL giả 13 MiB. Chưa suy ra cấu hình đủ tải cao điểm hoặc dung lượng 5–10 năm. |

**Giới hạn và bước tiếp.** Dữ liệu và app trên tmpfs riêng 1 GiB, unit tạm trong /run. Mất khi khởi động lại máy. Không khởi động lại máy dùng chung để thử. Trước khi dừng, thu hồi quy tắc cho cổng thử và kiểm lại cổng. Khi có DNS, kiểm tên từ hai mạng, kiểm vòng đời trạm, tải đồng thời và SSE. Chờ ổ tách biệt để kiểm gói sạch qua CD, sao lưu, phục hồi và chạy nghiệm thu tại cơ sở. Chủ dự án duyệt riêng G6.

## Đường dẫn phòng khám trên dịch vụ riêng · 29/12/2026

Miền chính đã có Transport. Tên dự kiến uat chưa có DNS công khai. Dùng bí danh www có sẵn của chủ dự án trên cổng 18444. Giữ nguyên bản ghi DNS và vhost chính. Đã thêm khối xác thực HTTP-01 riêng cho www trên cổng 80, nạp lại nhẹ Nginx để cấp chứng thư thử riêng, gỡ tệp thử. Không dùng khóa HTTPS của dự án khác. Chứng thư máy chủ hết hạn 29/03/2027, không bật tự gia hạn cho ca tạm. Trạm và probe hết hạn sớm hơn, ngày 28/01/2027. Cần kiểm lại vòng đời trước mốc này.

- Chỉ bản thử đặt `CLINICFLOW_UAT_ALIAS` từ cấu hình vận hành. Match chính xác origin và cổng 18444, giữ khóa môi trường synthetic-uat và lô migration. Không suy ra origin từ Host. Địa chỉ `/phong-kham` và `/phong-kham/` chỉ chuyển 302 về `/login` sau khi xác minh trạm, không chuyển query, không phát cookie. Không dùng ánh xạ DNS trên PC hoặc CA máy chủ thử cũ. Cần chứng thư trạm hợp lệ.
- Kiểm duyệt tự động từ chối thay vhost chung để gắn đường dẫn trên miền chính do rủi ro cho Transport. Không thực hiện thay đổi đó. So khớp SHA-256 tệp vhost chính, chứng thư và trang chủ, PID tiến trình chính Nginx giữ nguyên. Khối cấp chứng thư riêng còn lưu, cần thu dọn khi đóng đợt thử. Không suy ra tình trạng mọi giao dịch của dự án khác từ phép đối chiếu này.
- Kiểm kê gói thủ công 381 tệp. SHA-256 kiểm kê `8c427ec4cfb6c436f14bb7801017a35397cd41b09fac97fa0cc8b73855f7bb50`. TypeScript, ESLint theo tệp và 12/12 kiểm thử candidate, delivery, UAT đạt. Chrome 159 truy cập bằng DNS công khai có chứng thư trạm, đủ 6 vị trí, đúng danh sách việc ở desktop 1440 × 900 và mobile 390 × 844. Đăng xuất trả 204, phiên cũ 401, sai Host 403, thiếu chứng thư bị từ chối. Chưa kiểm trên hai mạng độc lập. Giữ G6 và CD mở chờ bằng chứng.

## Lối vào ngắn trên miền chính · 29/12/2026

Sau khi chủ dự án cấp phép riêng, đã thêm đúng hai vị trí khớp toàn bộ đường dẫn `/phong-kham` và `/phong-kham/` vào máy chủ HTTPS chính. GET và HEAD trả 302 tới trang đăng nhập trên tên www, cổng 18444. Không đưa tham số truy vấn sang đích, không tạo cookie tại lối vào. POST trả 405. Dịch vụ đích vẫn yêu cầu chứng thư trạm. Người dùng mở lối tắt Chrome đã cấu hình trạm trên PC thử.

- Sao lưu lúc 10:17:45 UTC, giữ bản trước và sau trong thư mục quản trị riêng cùng dấu kiểm và kết quả đối chiếu. Kiểm cấu hình trước khi nạp lại, tự quay lui khi lỗi và hẹn khôi phục sau sáu phút nếu chưa xác minh. Đã xác nhận lúc 10:19:17 UTC và hủy hẹn giờ. Không phát sinh lỗi cần khôi phục.
- Từ VPS và PC, kết quả chín tuyến cũ khớp trước và sau, gồm trang chủ, đăng nhập Transport, API, hub, các ứng dụng cùng máy và hai đường gần giống. Dấu nội dung trang chủ và đăng nhập Transport, chứng thư miền chính, PID chính Nginx và dấu trạng thái toàn bộ container giữ nguyên. Không kiểm nghiệp vụ ghi dữ liệu của dự án khác.
- Chrome 159 theo liên kết ngắn tới trang đăng nhập 200 đúng bộ giả. Đã kiểm yêu cầu thiếu chứng thư bị từ chối ở đích. Khác với đích, bản thân đường dẫn ngắn không tiếp nhận thông tin đăng nhập. Khi dừng ca thử, cần thu hồi cả hai vị trí khớp chính xác nếu không còn dịch vụ đích. Không chép đè cấu hình đã phát sinh thay đổi sau mốc này.

## Đo sáu vị trí đồng thời trên VPS · 29/12/2026

**Lượt thăm dò 1.6A, 8.12 và 9.4.** Đo từ 17:34 đến 17:41 giờ Việt Nam, cùng bản UAT ở trên. Một PC trên một mạng qua HTTPS, trạm ảo riêng cho từng phiên. Mỗi trạm có khóa tạm riêng trong RAM, chứng thư và phiên riêng. Đăng ký và thu hồi qua nghiệp vụ có nhật ký, không chia sẻ chứng thư PC đang review. Cả hai lượt 20 trạm đều kiểm đếm trên PostgreSQL khi đang chạy. Tiếp nhận và Điều phối mỗi vị trí có 4 trạm, Bàn khám, Hướng dẫn, Thực hiện và Hồ sơ mỗi vị trí 3. Dùng lại sáu tài khoản giả. Đây chưa phải kiểm trên thiết bị vật lý độc lập ở hai mạng.

### Cách đo và kết quả

Đo từ PC đến khi nhận hết phản hồi, gồm mạng, theo thứ tự gần nhất cho p95. Lượt đồng loạt gọi danh sách cùng lúc, nghỉ 1,05 / 1,2 / 1,5 giây sau mỗi vòng với 1 / 6 / 20 trạm. Lượt so le chia đều thời điểm bắt đầu trong mỗi vòng 2,5 / 3 / 4 giây, đọc thêm luồng công việc, hàng duyệt với bác sĩ và cập nhật hoạt động. Có SSE trong cả hai lượt. Dùng số đếm cgroup v2 theo giây cho nhóm ClinicFlow, gồm web, PG và chuyển tiếp. CPU là mức trung bình trong pha, RAM là đỉnh trong các mẫu của pha.

| Nhịp | Trạm | Lần đọc danh sách | p50 / p95 danh sách (ms) | p95 luồng (ms) | RAM MiB | Lõi CPU |
|---|---:|---:|---:|---:|---:|---:|
| Cùng lúc | 1 | 12 | 17,8 / 38,9 | — | 224,7 | 0,02 |
| Cùng lúc | 6 | 144 | 28,2 / 93,1 | — | 275,6 | 0,11 |
| Cùng lúc | 20 | 720 | 82,2 / 110,6 | — | 322,5 | 0,22 |
| So le | 1 | 4 | 16,3 / 37,8 | 13,2 | 285,1 | 0,01 |
| So le | 6 | 72 | 18,2 / 41,2 | 29,7 | 309,1 | 0,09 |
| So le | 20 | 400 | 17,1 / 29,7 | 26,4 | 317,7 | 0,22 |

- 876 + 476 lần đọc danh sách, 476 lần đọc luồng, 72 lần đọc hàng duyệt bác sĩ đều 200. Ở 20 trạm, mỗi kết nối SSE nhận 12 nhịp trong pha khoảng 60 giây và 16 nhịp trong pha 80 giây. Không suy ra độ trễ lan truyền sau ghi từ nhịp duy trì. Hai nhịp thử khác tần suất, thứ tự và trạng thái bộ nhớ đệm nên chưa kết luận nguyên nhân chênh lệch.
- Đăng nhập p95 hai lượt lần lượt 1.539 và 425,7 ms, mỗi lượt 20 mẫu gồm lúc tăng tải. Có 63 chu kỳ chạm giới hạn CPU ở pha 20 trạm cùng đọc, 1 chu kỳ ở pha 20 trạm so le. Giữ nguyên giới hạn. Kiểm lại đỉnh đầu ca trên máy riêng.
- Chrome 159 có cửa sổ, đăng nhập đồng thời 6/6 đúng vị trí, từ bấm đến danh sách đầu tiên 862–993 ms, mỗi vị trí đo một lần. Tiếp nhận, Điều phối, Bàn khám 1440 × 900, Hướng dẫn, Thực hiện 390 × 844 mô phỏng cảm ứng, Hồ sơ 1024 × 768. Mỗi cửa sổ có SSE, kiểm lại đúng vị trí 48/48 lần, không tràn ngang. Có phản hồi 401 khi kiểm sau đăng xuất. Đăng xuất trả 204. Cả ba lượt đã thu hồi 20 + 6 + 20 trạm, còn hai trạm ban đầu và 0 phiên hoạt động ở lần đối chiếu cuối. Ảnh và báo cáo HTML ở PC ngoài Git.
- Transport trả 200 trên 35/35 lần kiểm trang đăng nhập nội bộ cách khoảng 10 giây, 22,85–31,31 ms. Chín đường dẫn, dấu nội dung được theo dõi, cấu hình Nginx, PID và dấu trạng thái container khớp trước và sau từng lượt. Không sửa dịch vụ hoặc kiểm giao dịch ghi của Transport. Không suy rộng sang mọi giao dịch.

### Đánh giá máy riêng

VPS chung 8 vCPU, RAM 15.984 MiB. Nhóm ClinicFlow giới hạn 1 lõi và 3 GiB, đỉnh bộ nhớ từ bộ đếm tăng lên 325,3 MiB. Không phát sinh sự kiện thiếu RAM. Máy còn ít nhất 13.824 MiB khả dụng trong mẫu. Công thức 1 GiB dự trù hệ điều hành cộng 125% đỉnh nhóm cho khoảng 1,40 GiB với tải này. 4 GiB phù hợp để thử tiếp, đề nghị 2 vCPU để có dư địa lúc đăng nhập. Chưa đo trực tiếp máy 4 GiB.

Ổ thử tmpfs 1 GiB, dùng đỉnh khoảng 281 MiB. CSDL giả tăng từ 13.629.119 lên 13.858.495 byte trong phép thử phiên và nhật ký, không dùng mức tăng này để suy ra chi phí mỗi lượt khám. Chưa thử ghi hồ sơ song song, tải báo cáo lớn, sao lưu, phục hồi hay tốc độ SSD. Theo [dự toán](../../architecture/08-web-vps.md), 50 GB chỉ nên dùng thử với khả năng mở rộng. Mô hình thận trọng có hai bản tốt, vùng tạo và kiểm bản kế, WAL và 25% trống cần 114–174 GB sau 5 năm nếu 120 lượt/ngày, 300 ngày/năm, 50–100 kB/lượt. [PostgreSQL 18](https://www.postgresql.org/docs/18/continuous-archiving.html) lưu ý WAL tích lại khi lưu trữ gián đoạn. Kiểm lại trên SSD riêng, đo qua hai bản đã kiểm và lần tạo kế tiếp, phục hồi tách biệt và chốt ngưỡng trước lượt nghiệm thu độc lập.

### Mở Chrome

Trang đích dùng đúng tên www và cổng 18444. Thiếu chứng thư trạm tái hiện lỗi TLS yêu cầu chứng thư. Dùng đúng tên và chứng thư trả 200 bằng Node và Windows TLS. Chrome qua Playwright mở và tải lại 8/8 lần thành công, nhưng trình duyệt thấy chứng thư của proxy thử cục bộ. Chưa tái hiện đầy đủ trình tự trong cửa sổ chủ dự án. Kho cá nhân Windows chưa có chứng thư trạm khi kiểm. Đã chuẩn bị lối tắt tùy chọn cho Chrome thường chỉ nhập chứng thư máy khách vào kho cá nhân của người dùng sau xác nhận, không cài CA gốc. Chỉ kiểm gói và kết nối tạm, chưa cài. [Playwright yêu cầu khớp chính xác origin](https://playwright.dev/docs/api/class-browser) khi chọn chứng thư.

## 01/01/2027 · Ứng viên 9b93818

[Xem kiểm gói GitHub, Chrome sáu vị trí, nâng cấp và sao lưu trong RAM trên VPS dùng chung](oc07-vps-9b93818.md). Tách kết quả phiên bản công khai và phiên bản thử cô lập. Vẫn cần máy đích, lưu trữ bền và nghiệm thu tại cơ sở.

## 29/12/2026 · Ghi đồng thời và sao lưu

[Xem số đo, giới hạn và cách chạy lại](oc07-write-load.md). Đã thử ghi và tải báo cáo trên VPS trong RAM. Sao lưu khi ghi và phục hồi hai thế hệ đã thử trên NVMe của PC. Chờ SSD riêng để kiểm trên VPS.
