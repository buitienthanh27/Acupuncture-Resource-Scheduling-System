# OC-07 · Chuẩn bị 9.4 trên mốc 003ab7c

Ngày 29/12/2026. [Mã đã đẩy lên main](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/003ab7ca628f2e929bf9e6e5774493491b6bc1e5) · [17 bước trên máy thử](oc07-003ab7c-checks.json) · [73 mục đã rà](oc07-local-queue.md) · [Phiếu G6](oc07-94-local.md)

**Đề nghị giữ bản này cho thử nghiệm. Chưa đủ căn cứ đưa vào vận hành.** Quyết định G6 thuộc chủ dự án. Chưa có nghiệm thu tại cơ sở, quyền chuyển dữ liệu hay phát hành. Mọi ca dùng dữ liệu giả.

## Nhận dạng bản kiểm

| Thành phần | Kết quả |
|---|---|
| Git | `003ab7ca628f2e929bf9e6e5774493491b6bc1e5`. Đã kiểm bằng git ls-remote. Phạm vi mã G5 sạch, modified=false. |
| G5 | 11:44:40–11:54:53 giờ Việt Nam. 17/17 bước của `npm run verify:local`, 362 ảnh kiểm tự động. |
| Công cụ | Node 24.21.0, npm 11.19.0, Chrome 159, PostgreSQL 18 thử. npm trên máy khác phiên bản packageManager 12.2.2 trong dự án. |
| Hồi quy | 592/592 bài unit, HTTP và giao diện, 181/181 bài PostgreSQL, hai bài kiểm gói ở mốc đã push. Lint, kiến trúc, typecheck và dựng web đạt. Vẫn còn cảnh báo đóng gói chỉ thị use client của thư viện. |
| Dữ liệu | 40 migration đến 093. So sánh 26 bảng cũ, nâng cấp lên 54 bảng. Đã kiểm thay chứng thư thử, từ chối tab cũ, một lần ghi khi mất phản hồi, hai quầy tranh giường, hai bác sĩ duyệt, kiểm báo cáo và ca sáu vị trí. |
| Dựng đối chứng | Xuất đầu vào từ đúng commit bằng git archive, giữ LF. Không lấy .env. Thư mục mới, npm ci --offline --ignore-scripts --no-audit --no-fund, npm ls --all, npm run web:build. Cả hai lần dựng cùng danh sách 380 tệp, 3.307.310 byte, cùng dấu toàn gói, web và backend. |
| Giới hạn | npm ls đạt. Chưa cập nhật kết quả npm audit. Sandbox không truy cập được registry và duyệt tự động từ chối gửi siêu dữ liệu phụ thuộc ra ngoài. Không dùng kết quả audit của mốc cũ để xác nhận mốc này. |

Thư mục G5 cục bộ `tmp/oc07-check-XLt8eE`. Bản ZIP thử `ClinicFlow-003ab7c-local.zip` chỉ chứa checks.json, inventory.json và candidate/. Đã giải nén vào thư mục khác, đối chiếu lại toàn bộ và so kết quả với bản nguồn. ZIP chưa có quy trình cài máy chủ, máy đích hoặc chứng thư vận hành. Đối chiếu dấu lưu ngoài gói từ nguồn tin cậy, không lấy lại dấu từ chính gói đang xét.

| Đối tượng | SHA-256 |
|---|---|
| checks.json dạng byte gốc | `68ae94260488e26741b82ee645b175f2b3f166be02bf12fb32032faec7302852` |
| Danh sách đường dẫn và nội dung candidate | `ca6184d10449d6a992266c08d86a1d9027af81e5032fdc885370bfcdc5ea0404` |
| ZIP 1.240.478 byte | `5d87609cd015c1e334ba2f41ba08c15dcb1f449b20364fcb8d1a5a196f30e2e4` |

## Đối chiếu bổ sung sau commit

Công cụ và kịch bản dưới đây được thêm sau 003ab7c. Giữ tách riêng kết quả với 17 bước nói trên. Từ kho mã tin cậy đã có bản bổ sung, thay tên thư mục bằng đường dẫn gói giải nén nếu cần.

```powershell
node scripts/web/review-local.mjs tmp/oc07-check-XLt8eE 68ae94260488e26741b82ee645b175f2b3f166be02bf12fb32032faec7302852 003ab7ca628f2e929bf9e6e5774493491b6bc1e5
node --test scripts/web/check-candidate.mjs
```

[Công cụ kiểm](../../../scripts/web/review-local.mjs) dùng lại phép đối chiếu của G5. Từ chối sai commit chọn trước, mã có thay đổi hoặc dấu nguồn không khớp. So danh sách mở hiện hành với từng mã trong bảng phân nhóm, báo mã trùng, thiếu, đã đóng hoặc không có. Không đặt quyết định Go/No-Go. Ba bài kiểm công cụ đạt. Phần danh sách đọc từ tài liệu đang rà, không thuộc dấu của gói 003ab7c.

## Kịch bản kiểm bổ sung

- **8.25 · Đổi quy tắc khi đang chờ chèn.** [Tệp 9, 08:20–11:35](../../requirements/oc07-2026-12-22/9.md), W7A, POS-29-S10 và S13. Chủ phòng khám có quyền mở Danh mục → Bệnh và mẫu → Vai gáy → Quy tắc kết hợp, ngừng cặp Điện châm và Cứu, ghi lý do và xác nhận. [Bài kiểm](../../../scripts/demo/insert-change.mjs) chạy bằng `node --env-file=.env scripts/oc07-clinical-smoke.mjs --insert-rule-ui --headed`. Hai phiên Điều phối và KTV nhận invalidate qua SSE đúng revision, tải đúng phiên bản cấu hình. Nút chèn biến mất khi chưa tải lại trang, đồng hồ máy vẫn chạy. Hai lệnh cũ và đọc mới đều trả 409. Giữ giường, mốc thực tế và một lần khám. Có đúng một nhật ký ngừng cặp của chủ kèm lý do, không có sự kiện bắt đầu Cứu. Kiểm thêm hai ca gốc `--insert-rule` và `--insert-handoff`. Chưa xác nhận trên hai máy tại cơ sở.
- **1.14 và 8.15 · Nhập thủ công.** [Tệp 5, 26:40–28:15](../../requirements/oc07-2026-12-22/5.md), W9, POS-18-S4/S5. Chạy `node --env-file=.env scripts/oc07-clinical-smoke.mjs --record-recheck --legacy-entry`. Hồ sơ chọn Sao chép dữ liệu. Với quyền clipboard bị chặn, văn bản được chọn để nhập thủ công. Hủy, mất phản hồi, chỉ đọc, đổi người và giờ, thu hồi quyền ngay khi xác nhận đều được kiểm. Còn đúng bốn biên nhận trong ca này. Lệnh bị thu hồi trả 403. Không kết nối hay xác nhận thay phần mềm cũ.
- [Luật Khám bệnh, chữa bệnh, Điều 10 và 69](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/12/214-vbhn-vpqh.signed.pdf) là nguồn đối chiếu về thông tin và hồ sơ. Các bước thử là quy trình nội bộ, không thay đổi chỉ định hay xác lập phạm vi hành nghề. Ảnh Chrome ở 1440, 1024, 390 và 320 px là bằng chứng trên máy phát triển.

## Việc còn thiếu theo LAN-06-S1

| Ai phụ trách | Cần bổ sung trước khi xét | Rủi ro nếu bỏ qua |
|---|---|---|
| Chủ dự án và phụ trách cơ sở | Chốt thiết bị, tải, ngưỡng sau thăm dò, chế độ áp dụng và cách kiểm ngày ký khi nối đợt. Diễn [ca G2](oc07-gates-trial.md) và [9.3](oc07-93-uat.md) với đúng người. | Áp dụng sai cấu hình hoặc bỏ sót ca ngoại lệ. |
| Kỹ thuật | Đối chiếu lại gói, rà phụ thuộc trên môi trường được phép. Kiểm dịch vụ, hai thiết bị, hai mạng, TLS, thu hồi và mất mạng. Đo tải, độ trễ và bộ nhớ theo hồ sơ được duyệt. | Sự cố mạng, truy cập sai phạm vi, giới hạn tải chưa biết. |
| Kỹ thuật và chủ giữ khóa | Diễn tập bản sao tách máy, WAL, khôi phục và đối chiếu dữ liệu, phiên, trạm. Đo đến khi an toàn mở lại. Sau khi có ghi mới, dừng ghi và bảo toàn phần phát sinh trước khi mở một nguồn tương thích. | Mất dữ liệu phát sinh hoặc mở song song hai nguồn. |
| Chủ dự án | Ghi nguồn, người duyệt, thời điểm, phạm vi và điều kiện trên phiếu 9.4. Chỉ chạy 9.5–9.6 khi có quyền riêng. | Nhầm kết quả local với cho phép triển khai. |
