# OC-07 · Đối chiếu gói GitHub, sao lưu và quyền Điều phối

Ngày 29/12/2026 · [OpenSpec](../../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) · [Điều kiện G1–G4](../oc07-gates-local.md) · [73 mục mở](oc07-local-queue.md)

**Kết quả local đạt. G6 còn mở.** Dùng dữ liệu giả trên một PC. Chỉ tải gói GitHub để kiểm tra. Không chạy mã nhận về, không kết nối VPS, không cài cron hoặc thay đổi Transport. Thay đổi trong đợt này chỉ gồm kịch bản kiểm thử, tài liệu và bằng chứng.

## 9.4 · LAN-06-S1 · Bản sạch

- [8eaeef3](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/8eaeef350c9031ca089a7a2bd05db9bb4ff3752b) · Node 24.21.0, PostgreSQL 18 thử. Chạy `npm run verify:local` trước khi sửa mã. [G5](oc07-8eaeef3-checks.json) đạt 18/18 bước, từ 19:40:17 đến 19:49:26 giờ Việt Nam, 592/592 bài ứng dụng, 181/181 PostgreSQL, 14/14 bài gói và 406 ảnh. Chuyển 26 → 54 bảng với lô 40 migration. Vẫn có cảnh báo thư viện về chỉ thị `use client` khi dựng web.
- [GitHub Actions 52520766813](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/actions/runs/52520766813) · verify đạt, deploy bỏ qua. Tải gói 18144886550 qua API đã xác thực. Đối chiếu run, SHA commit và dấu ZIP do GitHub công bố trước khi lấy hai tệp bên trong. Tính riêng SHA-256 của tệp nén từ ZIP đã kiểm. Đối chiếu thêm một lần đóng gói bằng `node scripts/web/bundle-uat.mjs` trên bản sạch.
- [Kết quả đối chiếu](oc07-8eaeef3-delivery.json) · cả hai gói khớp G5 theo từng tên tệp, kích thước, nội dung, lô SQL và inventory. **381 tệp, 3.314.150 byte.** Dấu hai tệp nén khác nhau. Hai biên bản trước mốc này đều bị từ chối với `WRONG_COMMIT`. Công cụ đối chiếu đủ 73 mã mở trong 255 mục, `releaseDecision` vẫn là `null`.

| Đối tượng | SHA-256 |
| --- | --- |
| checks.json gốc, LF | `280f9c57ff7ee0dbd8d7bf25b8a9a3913a69bcee51fd13845eb2f2ae04ba0fff` |
| ZIP của GitHub | `af21484b719ed3b9badee3c98d00011fdae4a9fe4c7e6b26e98f2ceb3fb0d038` |
| clinicflow.tar.gz trong gói GitHub | `fc030630f51014ee2f706a7131d2832a633bb45cc430bb115021fdeca345e6f4` |
| clinicflow.tar.gz đóng gói local | `2570bb867a813b60e61d93ad8e866bf32bb8da8c48a0cd64bb8538fe1c22dfdb` |
| Danh sách nội dung sau giải nén | `7f0263f69902ccbf1302ad4f4f05c1aaa47addba0a89a976e65eaee66d0fef3c` |

Lệnh kiểm lại khi còn thư mục tạm trên PC, dùng [trình đối chiếu của bản tin cậy](../../../scripts/web/review-local.mjs). Nếu chọn commit khác, chạy G5 và lấy dấu của đúng gói mới.

```sh
node scripts/web/review-local.mjs tmp/oc07-check-OzHZ6u 280f9c57ff7ee0dbd8d7bf25b8a9a3913a69bcee51fd13845eb2f2ae04ba0fff 8eaeef350c9031ca089a7a2bd05db9bb4ff3752b tmp/oc07-8eaeef3/github fc030630f51014ee2f706a7131d2832a633bb45cc430bb115021fdeca345e6f4
```

## Các bài bổ sung sau G5

[Dấu của ba tệp kiểm thử và kết quả đã lọc](oc07-8eaeef3-rehearsal.txt) · Chạy lại 15/15 ca kiểm gói (thêm kiểm mẫu cron), 26/26 ca đơn vị sao lưu, điều phối, chồng pha, thực hiện và 3/3 ca chọn theo LAN-04-S7, POS-24-S1/S5. Chạy Chrome 159 có cửa sổ với `--rights --renew --disconnect --headed`, chạy lại `--rights` riêng và các ca `--one-bed`, `--automatic`, `--manual` với schema thử riêng. Các kết quả sau sửa được ghi riêng với G5 của commit sạch. OpenSpec strict 12/12, schema intent-driven, doctor và kiểm quy trình 9/9 đều đạt.

### 8.22–8.23 · LAN-05-S6/S7

| Điều kiện | Kết quả quan sát |
| --- | --- |
| [Kiểm lịch](../../../scripts/web/check-delivery.mjs) | Mẫu cho daemon UTC có đúng một lệnh 17:00 UTC (00:00 Việt Nam ngày sau) và một lệnh chạy bù khi khởi động. Unit chuyển đúng tham số vào CLI. |
| [Diễn tập PostgreSQL](../../../scripts/oc07-restore-drill.mjs) với đích mới | Khi chỉ có một bản, tạo lần đầu và kiểm lại đều trả `SECOND_COPY_PENDING`. |
| Hai bản tốt, ngày kế tiếp thiếu chỗ | Đặt dung lượng yêu cầu lớn hơn dung lượng còn trống. Cả hai chế độ trả mã thoát 1 và `FAILED / SPACE`. Đủ bốn dấu của hai tệp mã hóa và hai tệp mô tả như ban đầu. Cũng kiểm lại sau lỗi xác minh và khi sửa tệp tạm ngay trước công bố. |
| Chạy định kỳ và chạy bù đồng thời | Một `CREATED`, một `BUSY`, thử lại `CURRENT`. Chỉ còn ngày thứ hai và thứ ba, giữ đúng từng byte của bản thứ hai. Không còn báo thiếu bản. Khi PostgreSQL khởi động chậm, tác vụ đợi rồi đọc lại được hai bản. |
| Phục hồi bằng nhật ký WAL | Hai bản nền ở hai cụm tạm cùng đạt mốc đích. Lần lượt 7 và 4 đoạn WAL, 54 bảng, 20 dòng nhật ký ở mốc này. Loại giao dịch sau mốc. Kiểm từ chối WAL sai nguồn, thiếu hoặc hỏng. Thời gian riêng bước phát lại và kiểm là 8.781 ms và 8.002 ms. Chưa đo RTO vận hành. |

### 8.25 · LAN-04-S6/S7

1. Vào Điều phối → Tự động bằng hai phiên Chrome có chứng thư khác nhau. Trong [ca thử](../../../scripts/demo/station-rights.mjs), chỉ cấp quyền đổi chế độ cho A trong schema giả. B có sẵn quyền riêng. Cờ yêu cầu tiếp tục sau sự cố được bật để tách thay đổi chế độ khỏi tự động cấp giường.
2. Giữ lệnh đã tạo của A tại trình duyệt. Gỡ quyền bằng API quản trị rồi chuyển lệnh đi. Máy chủ trả 401, phiên bị che, không thêm bản ghi đổi chế độ, các hàng khám, điều trị và giữ tài nguyên nguyên vẹn.
3. A đăng nhập lại chỉ thấy trạng thái chế độ. B xác nhận bật Tự động và gửi lại đúng khóa. Cả hai phản hồi 200 cùng kết quả. Nhật ký chỉ có một lần Gợi ý → Tự động của B. Phiên A nhận sự kiện SSE đúng phiên bản PostgreSQL. Sau F5, quyền và trạng thái vẫn đúng, phân tự động tiếp tục chờ xác nhận. Không tự tạo lượt khám hoặc giữ giường. Khi thử ban đầu, automation bị 403 do thiếu Origin lúc gửi lại. Đã sửa đầu gửi của bài thử, giữ nguyên kiểm tra của máy chủ.
4. Trong bài tranh giường riêng, một phân công thủ công thành công, hai lệnh nhóm cũ bị từ chối, bốn lượt chưa phân. Đã kiểm lại phân thủ công, phân tự động, chuyển về Gợi ý, yêu cầu người thực hiện phù hợp, đổi quyền, mất phản hồi và kết nối lại.

Ảnh dữ liệu giả trong `tmp/oc07-8eaeef3/station-shots/doi-che-do-*.png` gồm bốn trạng thái ở 1440×900, 1024×768, 390×844 và 320×680. Hai trạng thái tranh giường lấy từ `tmp/oc07-check-OzHZ6u/one-bed`. Tệp ảnh nằm ngoài Git.

### Kiểm lại trên môi trường thử cô lập

```sh
npm run test:web-pitr
npm run test:station:web -- --rights --renew --disconnect --headed
node --env-file=.env scripts/oc07-team-smoke.mjs --one-bed
node --env-file=.env scripts/oc07-team-smoke.mjs --automatic
node --env-file=.env scripts/oc07-team-smoke.mjs --manual
node --env-file=.env --test scripts/web/check-candidate.mjs scripts/web/check-uat.mjs scripts/web/check-delivery.mjs
```

## Điều kiện còn thiếu trước khi trình G6

| Mục | Phụ trách | Chưa thực hiện và rủi ro |
| --- | --- | --- |
| 8.22, 8.23 | Vận hành và người giữ khóa | Kiểm cron qua nửa đêm thật, mất điện, đường nhận cảnh báo, kho độc lập và máy phục hồi riêng. Log của CLI chưa cho biết người trực có nhận được cảnh báo. SSD riêng đang hoãn. |
| 8.25 | Điều phối và quản trị tại cơ sở | Diễn lại thay người, giờ, quyền, chính sách và tranh giường trên hai thiết bị đích. Hai phiên cùng PC chưa phản ánh mạng và thiết bị thực. |
| 9.4 | Kỹ thuật, đại diện sáu vị trí và chủ dự án | Đối chiếu cài đặt, quyền, hai mạng, tải theo ngưỡng được duyệt, phục hồi, UAT và phương án xử lý sự cố trên đúng bản được chọn. Thiếu căn cứ quyết định phát hành. Giữ CD tắt và chưa cắt chuyển. |
