# OC-07 · Bản local sau 9.1 và chuẩn bị 9.3

28/12/2026 · [Phiếu thực hành theo vị trí](oc07-93-uat.md) · [Kiểm bản trước](oc07-91-g5-local.md) · [Danh sách việc còn mở](oc07-local-queue.md)

**Hồi quy đạt 13/13 bước, 17:44:59–17:52:39 giờ Việt Nam.** Lint, kiến trúc, typecheck, 578/578 kiểm thử unit, HTTP và frontend, dựng web, 179/179 kiểm thử PostgreSQL, đối chiếu schema, hành trình sáu vị trí, hoàn thiện kèm ra viện, kiểm lại sau sửa, giấy kết thúc, đăng xuất máy chung, quyền web và báo cáo hai trạm. Dấu nguồn khớp đầu và cuối. Bộ kiểm tạo 284 ảnh trong thư mục tạm. Các phép thử bổ sung ở dưới tính riêng.

## Bản đã kiểm

Mốc `80c5e6dd3bf48f0c41240ed6fbdd783168127f38` trên main cộng thay đổi ở máy local. [Bằng chứng từng bước](oc07-93-checks.json) lưu dấu nguồn từ đầu phiên kiểm, gồm cả các tệp mã mới chưa commit. Windows, Node 24, PostgreSQL 18.7 và Chromium 159.0.8154.113 chạy không cửa sổ. Dữ liệu giả, phiên trình duyệt riêng, schema dùng một lần. Cách tính dấu tệp theo [9.1](oc07-91-g5-local.md).

| Thành phần | Đối chiếu |
| --- | --- |
| Web | 81 tệp, 1.592.418 byte. SHA-256 `9bbf0cad71485ceea63ba63c327ae2a548ac49fbafc5584e2ae22b6285c112c3` |
| Backend | 246 tệp, 1.162.463 byte. SHA-256 `70a87c3a66985af91108c275da2b0af6bd328e5410e9805faaa45287523c44f5`, trùng 9.1 |
| CSDL | 39 migration. SHA-256 cấu trúc `0c4e7b67b57d9b4d7e2706fd6675863c050e557f4175bb18bb3530e1d46fd087` |

## Dung lượng JavaScript theo thao tác

[Đo bằng Chrome](../../../scripts/oc07-bundle-smoke.mjs) trên hai thư mục dựng. Mỗi tài khoản có ngữ cảnh mới. Tính một lần mỗi đường dẫn JS thực sự được yêu cầu, gồm tải trước, cộng dồn từ đăng nhập đến khi mở danh sách đầu tiên. Điều phối chờ bảng phòng, Hồ sơ chờ danh sách được giao. Bàn khám chưa chọn bệnh nhân. Gzip tính từng tệp bằng `gzipSync` của Node, không phải số byte truyền qua VPS.

| Điểm dừng | Trước, byte | Sau, byte | Giảm | Gzip trước → sau, byte | Số tệp JS sau |
| --- | ---: | ---: | ---: | ---: | ---: |
| Đăng nhập | 729.250 | 479.672 | 34,2% | 229.956 → 156.835 | 2 |
| Tiếp nhận | 729.250 | 546.373 | 25,1% | 229.956 → 179.506 | 7 |
| Điều phối | 729.250 | 625.931 | 14,2% | 229.956 → 207.720 | 11 |
| Bàn khám | 729.250 | 570.205 | 21,8% | 229.956 → 188.940 | 8 |
| Hướng dẫn | 729.250 | 570.205 | 21,8% | 229.956 → 188.940 | 8 |
| Thực hiện | 729.250 | 570.205 | 21,8% | 229.956 → 188.940 | 8 |
| Hồ sơ | 751.937 | 597.809 | 20,5% | 238.193 → 199.384 | 11 |

- [Worklist](../../../src/frontend/src/features/account/Worklist.tsx) chọn Tiếp nhận hoặc phần lâm sàng theo phiên. [Clinical](../../../src/frontend/src/features/clinical/Clinical.tsx) chỉ nạp Điều phối, biểu mẫu bác sĩ, hàng chờ duyệt và hồ sơ giấy lúc cần. Giữ nguyên route, API, phiên, SSE, quyền, nháp và cách xếp giường.
- Tệp lớn nhất 479.082 byte. Kèm 590 byte mã chạy chung khi đăng nhập. Tổng web tăng 8.269 byte so với 54 tệp trước, số yêu cầu tăng. Đo trên mạng đích trước khi kết luận nhanh hơn bao nhiêu giây. Mốc 500.000 byte trong phép thử là cảnh báo hồi quy kỹ thuật cho lần vào, không thay ngưỡng NFR do cơ sở duyệt.
- Chặn cả tải trước và tải thực tế tệp Tiếp nhận. Có cảnh báo, không hiện danh sách cũ. Khôi phục đường truyền, bấm **Tải lại** và mở lại được ô tìm kiếm. Chặn một lần riêng lẻ chưa tái hiện được vì Chrome còn yêu cầu tệp lần nữa.
- Hai trạm mTLS giả trên cùng máy qua `--renew --disconnect` đã kiểm thay chứng thư, tải các tệp web, kết nối lại SSE, lệnh mất phản hồi chỉ ghi một lần và trạm bị thu hồi mất danh sách. Giữ riêng kiểm máy đích. Cảnh báo `use client` từ thư viện vẫn xuất hiện lúc dựng. Kiểm tệp web không thấy source map hay các mẫu bí mật, chuỗi thử đã dò. Không thay phụ thuộc.

## Tranh giường dưới tải nền

Bài nâng cấp 031 → 040 cũ có một lệnh giữ trước và 49 đối thủ dùng chung pool 10 kết nối. Lượt lỗi ghi 44 mã `23P01` và 5 lỗi không có mã. Kiểm đối chứng bằng cách giữ hết kết nối trong một pool thử tối đa một kết nối rồi gửi năm lệnh đọc. Sau 3.014 ms, cả năm bị `timeout exceeded when trying to connect`, không có mã SQL và không lệnh nào lấy được kết nối. Tái hiện được dấu hiệu, chưa thể quy kết nguyên nhân của năm lỗi cũ khi không còn thông báo gốc.

- [Phép kiểm mới](../../../tests/integration/bed-contention.ts) lấy kết nối trước khi khóa. Bài thường dùng một bên giữ và chín kết nối chạy hết 49 lệnh. Đếm tiến trình PostgreSQL thực sự chờ bên giữ trước khi commit. Giữ hạn lấy kết nối 3 giây, hạn câu lệnh 5 giây. Lỗi không có mã nay hiện thông báo, không tự thử lại hoặc tính như xung đột.
- Chế độ tải mở 53 kết nối ở schema thử riêng. Một lệnh giữ chưa commit, 49 lệnh trên cùng giường và ba kết nối đọc nền. Chỉ cho commit sau khi thấy 49 PID chờ khóa và có ít nhất sáu lượt đọc nền trong đợt chờ. Chạy đồng thời lint và kiểm trình duyệt. Đạt 5/5 vòng trong 19,11 giây. Tổng 245 lệnh đối thủ đều bị từ chối đúng `23P01`. Mỗi vòng còn đúng một bản ghi của phiên giữ, không ghi trùng. Bài thường trong hồi quy cũng đạt.
- Giới hạn phép đo là ràng buộc loại trừ của giường khi đã có lệnh giữ trước. Không suy rộng thành 50 người dùng web đồng thời hay mọi thứ tự tranh chấp. Hồi quy có kiểm riêng [tiếp xúc và trả giường](../../../tests/integration/execution-race.test.ts) và [khóa trong điều phối](../../../tests/integration/scheduling-races.test.ts). Không thay pool, timeout hoặc khóa của ứng dụng.

## Bốn kịch bản của 9.3

| Mã | Kết quả tự động tại máy thử | Kịch bản |
| --- | --- | --- |
| POS-02-S3 | Đổi phiên bản sau khi xem 3/10. Giữ một lượt, chưa tạo chỉ định hoặc phiên điều trị. Xem lại trên đúng lượt, vẫn kiểm điều kiện đo. | [Tiếp nhận](../../../scripts/web-access-smoke.mjs) |
| POS-03-S2 | Thiếu tổng buổi, trả bàn có đệm cho bàn và người. Chưa giữ giường. Bổ sung rồi ký vẫn một lần khám và một chỉ định. | [Khám và bổ sung](../../../scripts/oc07-clinical-smoke.mjs) |
| POS-04-S4 | Kiểm hai nguồn là KTV báo và Điều phối trực tiếp xác minh. Chặn thiếu quyền, sai người và giờ không hợp lệ. Một nhật ký cho lần ghi đúng. KTV gửi lại theo bản cũ nhận 409. | [Ghi thay](../../../scripts/demo/proxy-completion.mjs) |
| POS-05-S4 | Đính chính tới trước thì ra viện nhận 409, phải kiểm rồi ghi lại. Ra viện tới trước thì nhận 200, vẫn có việc kiểm. Mỗi thứ tự chỉ một lần ra viện, còn nhắc xuất lại. Rà sau ra viện giữ người, giờ và hai buổi. | [Rà lại hồ sơ](../../../scripts/demo/record-recheck.mjs) |

Kiểm thêm `--verify-order` qua hàng chờ duyệt tải khi cần. Hai bác sĩ cùng thấy một phiếu, chỉ ký một lần. Quên sổ được xác minh theo quyền. Chuyển khám tại chỗ lặp không nhân đôi. Bộ thử từng gặp lỗi tham chiếu cột phiên bản khi chuẩn bị dữ liệu 3/10, đã trỏ đúng phiên bản đợt và chạy lại. Không đổi SQL chạy thật.

Bản xem cục bộ có 48 ảnh từ 12 trạng thái trên Chrome, mỗi trạng thái có 1440 × 900, 1024 × 768, 390 × 844 và 320 × 680. Đã thử chọn từng ảnh, kiểm kích thước gốc và tràn ngang, chế độ 1:1, chuyển qua phiếu và in 4 trang. Dữ liệu nhập chỉ ở trong bộ nhớ trang. Ảnh lấy từ các lần chạy riêng nên không dùng giờ trên ảnh để suy ra thời gian giữa các ca. Chưa có kết quả UAT của phòng khám hoặc phê duyệt G6.

## Chạy lại

Từ thư mục dự án đã chuẩn bị theo [README](../../../README.md), chỉ trỏ đến PostgreSQL thử `clinicflow_test`. Dựng web, chạy từng lệnh. Để lấy ảnh đặt `CLINICFLOW_SHOTS` thành thư mục mới riêng cho mỗi ca. Thêm `--headed` cho các script trình duyệt nếu cần xem trực tiếp.

```powershell
$env:VITEST_MAX_WORKERS = '2'
npm.cmd run verify:local
node --env-file=.env scripts/oc07-bundle-smoke.mjs
node --env-file=.env scripts/oc07-station-smoke.mjs --renew --disconnect
node --env-file=.env scripts/web-access-smoke.mjs
node --env-file=.env scripts/oc07-clinical-smoke.mjs --verify-order
node --env-file=.env scripts/oc07-clinical-smoke.mjs --recovery
node --env-file=.env scripts/oc07-clinical-smoke.mjs --proxy-completion
node --env-file=.env scripts/oc07-clinical-smoke.mjs --proxy-completion --observed
node --env-file=.env scripts/oc07-clinical-smoke.mjs --record-recheck
node --env-file=.env scripts/oc07-clinical-smoke.mjs --record-recheck --record-race
node --env-file=.env scripts/oc07-clinical-smoke.mjs --record-recheck --record-race --discharge-first
```

Để đo bản trước, chỉ định `CLINICFLOW_WEB_ASSETS` đến thư mục web đã lưu của 9.1 và thêm `--baseline` cho bài bundle trong phiên riêng. Để thử tải, dùng phiên PowerShell thử riêng, chừa đủ 53 kết nối CSDL. Không bật cờ tải cho cả bộ tích hợp.

```powershell
$env:CLINICFLOW_BED_STRESS = '1'
node --env-file=.env node_modules/vitest/vitest.mjs run tests/integration/upgrade-040.test.ts --maxWorkers=1
```
