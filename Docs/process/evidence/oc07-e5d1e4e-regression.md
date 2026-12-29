# OC-07 · Hồi quy trên máy thử sau e5d1e4e

**29/12/2026 · Dữ liệu giả, một máy.** [Mốc GitHub](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/e5d1e4e46f82de36bc2cfacb46c3f47c7cb647c3) đã qua [CI](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/actions/runs/52533285318), bỏ qua triển khai. Các thay đổi bộ kiểm bên dưới thực hiện sau khi đẩy mốc này. Chưa có quyết định phát hành. Giữ [73 mục còn mở](oc07-local-queue.md) theo đúng điều kiện của từng mục.

## Chạy lại

Dùng PostgreSQL 18 thử theo [README](../../../README.md). Cổng của lần này là 55441 trên loopback. Chạy từng lệnh riêng. Nếu một bước lỗi, xử lý và chạy lại từ đầu. Không ghép biên bản của hai lượt chạy.

1. `npm run verify:local` thực thi [kế hoạch 28 bước](../../../scripts/web/local-checks.mjs) theo thứ tự. Dùng thư mục mới trong `tmp/oc07-check-…` cho mỗi lần chạy. Đọc `checks.json` để tìm bước dừng. Giữ riêng dấu SHA-256 in ra ở cuối.
2. `npm run verify:recovery` dựng web một lần rồi gọi hai lần [diễn tập trên cụm dùng một lần](../../../scripts/oc07-restore-drill.mjs), lần lượt với `--rollback` và `--load`. Chạy khi các bộ khác đã dừng để giảm nhiễu.
3. [Kiểm bản bàn giao](../../../scripts/web/review-local.mjs) yêu cầu đúng commit, cây nguồn sạch, đúng biên bản và đúng gói. Phiếu cũ 18 bước chỉ dùng để tra lại bản cũ. [Bài kiểm âm](../../../scripts/web/check-candidate.mjs) từ chối thiếu bước, kể cả thiếu riêng ca cảm ứng hoặc W9, bước trùng, đảo thứ tự, lệnh lỗi và biên bản bị sửa.

## Các ca thêm vào G5

| Mã OC-07 | Bước | Điều kiện kiểm trên local |
|---|---|---|
| 1.3, 1.4 | `book-switch`, `verify-order` | Chuyển khi còn nháp, đối chiếu sổ và chỉ định tại đúng vị trí. |
| 1.13, 1.19 | `readiness-mouse`, `readiness-touch` | Kiểm bước đo, lựa chọn nhận việc, khóa ca sau chuyển ngày và trạng thái sau khi kết nối lại. |
| 1.5, 8.14 | `record-check`, `summary` | Phân biệt kiểm buổi giữa đợt và kết thúc đợt. Đối chiếu một lượt qua các trạm, bàn giao và quyền của trạm cũ. |
| 1.16, 8.20 | `period-review`, `three-periods` | Giao tệp theo quyền, đổi ngày, ngày vắng và số kỳ cần xuất lại. Không xét giá, công hoặc mẫu của đầu nhận. |
| 1.14, 8.15 | `legacy-entry`, `legacy-midnight` | Tách chọn nội dung, xác nhận thủ công, mất phản hồi, thu hồi quyền và chuyển ngày. Chặn clipboard thật trong trình duyệt thử. |

**Căn cứ.** [Tệp 5, 26:40–28:15](../../requirements/oc07-2026-12-22/5.md) và [W9](../../requirements/oc07-web-review.md) mô tả cách quầy nhập thủ công. [POS-18-S4/S5](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) phân biệt sao chép và xác nhận. [Điều 69 Luật Khám bệnh, chữa bệnh](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/12/214-vbhn-vpqh.signed.pdf#page=42) là căn cứ rà phạm vi khai thác và bảo mật hồ sơ. Giữ các [quyết định G2](../oc07-gates-local.md) và [mốc trích theo từng luồng](oc07-5004b99-local.md). Dùng dữ liệu giả trong schema riêng. Không đưa dữ liệu vào phần mềm ngoài.

**Lỗi quét nhầm bản sao.** Tạo bốn tệp thử trong một bản sao con ở `tmp` và dùng Vitest liệt kê tệp. Bộ lọc cũ nhận thêm ba tệp ứng dụng và một tệp tích hợp. Giới hạn bằng `--dir tests` còn nhận nhầm một bài tích hợp có tên chứa http. Sau khi loại trừ `tmp/**`, danh sách khớp từng đường dẫn ban đầu của 86 tệp ứng dụng và 57 tệp PostgreSQL. Đã dọn bốn tệp thử.

## G2 · 1.14 và 8.15, nhập thủ công theo W9

[Kiểm trên trình duyệt](../../../scripts/demo/legacy-clipboard.mjs) bằng tài khoản Hồ sơ được giao trong bộ giả. Cả hai ca đã qua khi chạy riêng với Chromium 159.0.8154.113.

- Mở **Hồ sơ → Sao chép dữ liệu**. Đối chiếu bệnh nhân, đợt, lượt và ngày mà API trả về với lượt đang mở. Khi trình duyệt chặn clipboard, vùng chữ chỉ đọc chọn đúng toàn bộ giá trị thủ thuật. Thao tác chọn và hủy xác nhận giữ số biên nhận bằng 0.
- Chỉ khi xác nhận sau đối chiếu mới ghi. Kiểm đúng tài khoản được giao, vị trí Hồ sơ, trường, nguồn, phiên bản, kỳ phục hồi và thời điểm. Kiểm cấu trúc lệnh và biên nhận không kèm nội dung clipboard.
- Cắt phản hồi sau khi máy chủ ghi trường thứ ba. Nút **Kiểm tra lại** đọc đủ 3 biên nhận, không ghi lần thứ tư. Sửa người thực hiện thì chỉ trường đó cần nhập lại. Xác nhận trường vừa sửa đưa tổng số biên nhận lịch sử lên 4.
- Ở ca cùng ngày, tài khoản chỉ xem không có nút xác nhận. Thu hồi quyền giữa lúc hộp thoại mở và gửi lệnh trả 403. Các trường bị ẩn, tổng vẫn là 4. Tải lại không còn nút mở ngăn.
- Ở ca qua ngày, ngày cũ không còn nút chép. Chỉ khi xác nhận đã kiểm mục chuyển ngày mới có biên nhận thứ 5 của ca này. Chọn ngày mới bằng bàn phím, cả 3 trường chờ đối chiếu, không mang xác nhận cũ sang. Chưa thử đầu đọc, ảnh căn cước hoặc nhập ở đầu nhận thực tế.

## 8.25 · Tranh chấp và thay đổi giữa lượt

Tách khỏi 28 bước, chạy trên cùng bản dựng. Mỗi bài dùng schema riêng. Các lệnh sau đều đạt. Không dùng thời gian chạy chồng với bộ G5 để đánh giá tải.

| Lệnh sau khi dựng web | Bằng chứng |
|---|---|
| `node --env-file=.env scripts/oc07-shared-calendar.mjs` | 8/8 tình huống gồm phương án cũ, mốc kết thúc gốc, hai quầy, bốn thứ tự tranh lịch khám với điều trị trực tiếp hoặc giám sát, hai lệnh đồng thời. Nhánh tranh chấp có đúng một lệnh được nhận và một lệnh 409. |
| `node --env-file=.env scripts/oc07-clinical-smoke.mjs --insert-rule-ui` | Ngừng cặp ở Danh mục, hai trạm đọc cấu hình mới. KTV mất thao tác chèn trước khi gửi lệnh cũ. Kiểm SSE và nhật ký. |
| Lặp lệnh trên, thay cờ cuối lần lượt bằng `--insert-handoff` và `--insert-rule` | Cả sau bàn giao lẫn sau ngừng cặp đều chặn lệnh chèn cũ và đọc lại không còn khả năng chèn. Một lần khám, giữ nguyên giường và pha máy đang chạy. |

Đối chiếu [LAN-04-S6/S7](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md) và [bài thu hồi quyền](../../../scripts/demo/station-rights.mjs). Phần điều kiện chuyên môn theo [trích 9, 08:20–11:35](../../requirements/oc07-2026-12-22/9.md), W7A và cấu hình của cơ sở. Các bài [POS-29-S12](../../../tests/unit/oc07-overlap.test.ts), [S13](../../../tests/unit/execution.test.ts) và [POS-19-S5](../../../tests/unit/oc07-dispatch-limits.test.ts) kiểm điều kiện kiêm nhiệm, bàn giao và yêu cầu trực tiếp theo năng lực. Chưa có kết quả trên hai thiết bị đích.

## Quyền liên trạm và lịch sử

- **8.3, 8.16, 8.19 và 8.21.** Chuyển từ 26 lên 54 bảng trên dữ liệu giả. Giữ hàng cũ, không thêm quyền ngầm. Chặn trạm dùng bản cũ trước ghi, không tự gửi lại. Kiểm gia hạn nhận dạng TLS, tài nguyên tĩnh, API, SSE và đăng xuất trên cùng nguồn cục bộ. Khi thu hồi phiên gặp lỗi, hoàn tác công đoạn, biên nhận và nhật ký. Khi mất phản hồi sau ghi, một kết quả duy nhất. Hai quyết định ngược nhau trên cùng hồ sơ chỉ ghi một quyết định và một nhật ký.
- **1.16, 8.17.** [POS-24-S5](../../../tests/integration/oc07-web-access.test.ts) kiểm quyền trước giao tệp và bảo toàn nhắc. Hai trạm báo cáo đối chiếu hai lần thực hiện, ba dòng người tham gia và bốn biên nhận tệp Excel cho mỗi cấu hình 1 và 2. Cấu hình 3 chặn bản cũ, tắt tính năng trước khi nhận thông báo và thu quyền B, trạm A giữ quyền. Chỉ kiểm phần báo cáo đang áp dụng.
- **8.25.** Hai quầy tranh giường. Một lần giữ thủ công tồn tại. Cả hai lần gửi nhóm đã cũ đều bị từ chối, bốn người còn lại chưa được phân, cả hai bảng tải lại kết quả.
- **1.3–1.5, 1.13, 1.19.** Số nháp chờ từ 2 xuống 1 rồi 0 qua hai bác sĩ. Phiếu được hai người mở chỉ ký một lần. Không tự giữ giường hoặc phát sinh khám. Cả chuột và cảm ứng đều chặn phân tay, Gợi ý và Tự động khi chưa xác nhận đo. Lượt đủ điều kiện khác vẫn tiếp tục được xử lý. Hai lựa chọn nhận việc đã tắt được đối chiếu sau chuyển ca. Kiểm hồ sơ giữa đợt giữ nguyên dữ kiện khi trả bổ sung, bàn giao và khi bác sĩ kiêm nhiệm.
- **1.16.** Chuyển một lần thực hiện qua nửa đêm giữ cả hai tệp gốc và nhắc lại theo kỳ, theo ngày. Sau ngắt mạng và thu quyền, tải lại không còn danh sách hay quyền tải. Mốc ra viện không đổi.
- **8.14, 8.20.** Suốt lượt khám, tiến trình theo đúng người và quyền. Không kết thúc máy khi pha chèn đang chạy. KTV trực tiếp xác nhận sạch sau thời gian vệ sinh. Hoàn thiện hồ sơ, bàn giao và ghi ra viện vẫn tách riêng. Ba kỳ có 4 lượt, 7 bước và 5 lần thực hiện. Không sinh dịch vụ vào ngày vắng. Gửi lại cùng lệnh sửa chỉ ghi một lần. Hai kỳ cần xuất lại, ba tệp đã lưu còn nguyên.

## 8.4, 8.10–8.12 và 8.22–8.24 · Phục hồi và tải thăm dò

[Số mẫu, thời gian, bộ nhớ tiến trình và dữ liệu từng lần phục hồi](oc07-e5d1e4e-load.json). Chạy `npm run verify:recovery` sau khi G5 và kiểm ảnh kết thúc. Chạy thêm `node scripts/oc07-restore-drill.mjs --pitr` với bản web vừa dựng. Cả ba lần diễn tập dùng cụm PostgreSQL 18 tạm độc lập.

| Phép đo ở 20 phiên, sáu vị trí | Số yêu cầu | p95 | Lỗi |
|---|---:|---:|---:|
| Danh sách công việc lần đầu | 20 | 309 ms | 0 |
| Lặp lại | 120 | 96 ms | 0 |
| Trong thời gian sao lưu | 400 | 147 ms | 0 |
| Báo cáo ngày khi cùng tải dự báo và sao lưu | 42 | 86 ms | 0 |
| Danh sách ra viện trong cùng lần đo | 42 | 36 ms | 0 |
| Dự báo trong cùng lần đo | 21 | 351 ms | 0 |

- Tổng riêng danh sách công việc 540 lượt. Một lần thu hồi phiên mất 7 ms kể cả giao dịch và dừng luồng sự kiện. 19 phiên khác giữ quyền. Bộ nhớ RSS Node tại các điểm lấy mẫu cao nhất 317 MiB. Không bao gồm toàn bộ PostgreSQL và hệ điều hành. Kết quả dự báo của bộ dữ liệu thử là `UNCERTAIN`, không dùng để suy ra số chỗ còn nhận.
- Khi ghi song song, có 40 hồ sơ tạo thành công, 4 lượt tiếp nhận, 104 phản hồi báo cáo. Hai yêu cầu phân giường thành công, hai yêu cầu cũ trả 409 `STALE_REVISION` đúng dự kiến. Bản lấy sau ghi khớp số dòng và dấu kiểm cả 54 bảng.
- Trước khi có ghi mới, hoàn tác 26 → 54 → 26 bảng và kiểm cột sau phục hồi. Chặn bản đã đổi phiên bản. Từ chối công bố khi thiếu chỗ hoặc thay đổi tệp tạm, giữ hai bản tốt. Sau chạy bù chỉ còn 02 và 03, bản 02 giữ nguyên. Khi đã có ghi mới sau mốc sao lưu, không chọn bản cũ để mở ghi.
- Phục hồi hai bản nền trong lượt đo tải mất 7,931 và 8,057 giây. Trong bài kiểm WAL riêng, hai lần phục hồi đến cùng điểm đích dùng 7 và 3 đoạn WAL, mất lần lượt 8,621 và 8,066 giây. Cả hai khớp 54 bảng và loại được giao dịch ngay sau mốc. [Kịch bản WAL](../../../scripts/demo/wal-rehearsal.mjs) còn kiểm từ chối WAL hỏng, sai nguồn hoặc sai kỳ. Chênh lệch dung lượng cao nhất lấy mẫu khi phục hồi cặp WAL là 475.611.136 byte trên 178 mẫu. Chưa đo đỉnh liên tục.
- Thời gian trên chỉ của từng kịch bản kỹ thuật. Chưa đo RPO, RTO vận hành đến lúc đối chiếu và cho phép dùng lại. Để sau việc thử trên SSD riêng, máy độc lập, người giữ khóa, lượng dữ liệu và mạng thật. Giữ [dự toán 5–10 năm](../../architecture/08-web-vps.md) tách khỏi các số đo này.

## 9.4 · So bản đã đẩy và bản kiểm tại máy

[Biên bản G5](oc07-e5d1e4e-checks.json) và [kết quả so gói](oc07-e5d1e4e-comparison.json). Kiểm một lượt từ 20:47:39 đến 21:10:05 giờ Việt Nam. Đạt 28/28 bước, gồm 592/592 bài ứng dụng, 181/181 bài PostgreSQL và 16/16 bài kiểm gói. Bản dựng còn cảnh báo chỉ thị `use client`. Toàn bộ lần chạy sinh 826 ảnh PNG. Bộ gửi xem riêng chọn 28 tình huống, mỗi tình huống đủ 1440 × 900, 1024 × 768, 390 × 844 và 320 × 680. Kiểm giải mã đủ 112 ảnh trong HTML, chuyển bằng bàn phím và hiển thị tỷ lệ 1:1.

| Dữ kiện | Kết quả |
|---|---|
| SHA-256 biên bản G5 | `cb61761f58c3b4086c38869d563f8ce5beeaadd39b6c41b244c1eab8922d67ed` |
| GitHub Actions | Tải đúng gói 18150750523 thuộc commit `e5d1e4e46f82de36bc2cfacb46c3f47c7cb647c3`. SHA-256 của ZIP khớp GitHub. Dùng mã kiểm trong dự án, chỉ đọc gói. |
| 381 tệp trong gói | Mỗi tệp và tổng bộ khớp danh sách công bố. `package.json` khớp bản trong Git tại mốc đã đẩy. |
| So với 381 tệp bản local | 380 tệp giống hệt, kể cả frontend, backend và migration. `package.json` đổi do thêm lệnh kiểm và loại thư mục tạm. Dấu tổng hai bản khác nhau. |
| Chặn bàn giao nhầm | Kiểm bản local qua `local-handoff` đạt. `review-local` chặn `SOURCE_NOT_CLEAN` đúng dự kiến vì có thay đổi sau commit. Biên bản thật 18 bước của 5004b99 bị từ chối với `INVALID_STEPS` ở phiên bản mới. |

Cần chạy lại G5 trên đúng commit sạch trước khi xét gói phát hành. Không lấy gói GitHub của mốc trước ghép với biên bản sau sửa. Giữ [mốc hiện trường và người kiểm](oc07-5004b99-local.md#việc-cần-hiện-trường--để-sau), [9.4](oc07-94-local.md), 9.5 và 9.6 mở. Không truy cập VPS hoặc thay đổi Transport.
