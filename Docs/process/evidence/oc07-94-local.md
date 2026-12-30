# OC-07 · Phiếu chuẩn bị 9.4 · 28/12/2026

**31/12 · Sau d8ebc0d.** [8.8 OneDrive tổ chức](oc07-onedrive.md) thay đổi bộ tệp bàn giao. Bản sau mốc cần G5 sạch, đối chiếu gói GitHub cùng revision và kiểm ổ thử Microsoft 365 riêng. Chưa quyết định G6.

[30/12 · 10f328b, G5, gói GitHub và phục hồi local](oc07-10f328b-local.md) · [Phạm vi đầu](../oc07-first-release.md). Giữ trống quyết định G6.

[Bổ sung 29/12 · G5 bản sạch 8eaeef3 và gói CI thực tế](oc07-8eaeef3-local.md). Giữ G6 mở.

**Bổ sung ngày 29/12, sau 7.55.** [Bản 003ab7c và gói đã dựng lại](oc07-003ab7c-local.md) có dấu mới. Đối chiếu 40 migration. Các lần thử trước dưới đây chỉ dùng để truy vết.

**Kiến nghị kỹ thuật — chưa phát hành.** Mốc chủ dự án chốt là tối ưu và 9.3 **trên máy phát triển**. Hồ sơ này dùng cho lần xét G6 theo [LAN-06-S1 và S2](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md#scenario-lan-06-s1-thiếu-bằng-chứng-tại-cơ-sở) và [thẩm quyền G1–G7](../handbook.md). [Danh mục đang mở](oc07-local-queue.md) gồm cả phần hoãn và việc sau phát hành. Không lấy số mục mở làm số lỗi chặn.

| Trường do người có thẩm quyền ghi khi xét G6 | Trạng thái |
| --- | --- |
| Bản phát hành được chọn, revision, SHA-256, bộ cài và môi trường | Chưa chọn |
| Quyết định Go hoặc No-Go, chủ dự án, đại diện cơ sở khi cần, ngày giờ | Chưa có quyết định |
| Nguồn nghiệm thu, phạm vi loại trừ được duyệt, ngoại lệ và người chịu trách nhiệm | Chờ đối chiếu |
| Quyền triển khai 9.5 và bàn giao 9.6 | Chưa cấp |

**Cập nhật 29/12/2026.** [Kiểm hai trạm và đối chiếu gói](oc07-stations-g6.md) bổ sung 8.3, 8.16, 8.25. Khi nhận gói, chạy công cụ từ mã nguồn tin cậy với dấu của `checks.json` lưu riêng lúc hoàn thành G5. Phiếu trên vẫn chờ người có thẩm quyền.

**Lịch sử kiểm.** Sau mốc `f578262` có bổ sung hai công cụ vào gói thử. Dùng [bằng chứng quay lui và WAL](oc07-web-pitr.md) để đối chiếu dấu mới. Giữ nguyên dấu của lần trước bên dưới để truy vết.

## 1.12 và 8.2 · Phiên bản thử

**Hồi quy 14/14 bước đạt** · Lượt cuối từ 18:04:07 đến 18:11:57 giờ Việt Nam. 578/578 kiểm thử unit, HTTP, frontend, 179/179 kiểm thử PostgreSQL và 1 bài Node kiểm bản sao gói. 284 ảnh trong bộ hồi quy, 32 ảnh kiểm hai trạm riêng. Đã dừng lượt điều khiển trước sau khi phát hiện thiếu mẫu Excel. Chỉ tính lượt chạy lại đầy đủ sau sửa. Không dùng thời gian từng bài trong lượt hồi quy để kết luận tải chấp nhận được.

**Dấu gói thử** · `e50c2132c83b0c2522ff69b107fefb258bc89f54c5275ea5429c97297950a3ef`. Cả 373 tệp đã đối chiếu lại sau khi chạy Chrome, không có tệp khác nội dung. Dấu web trùng lần kiểm 9.3. Backend đổi do sửa luân phiên. Cấu trúc CSDL và lô 39 migration giữ nguyên.

- Nhánh `main` và `origin/main` tại [0352e33](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/0352e337e9c6bce39a19606c8069ccc96458e04b). Phần sửa sao lưu và kiểm gói **sau** mốc này còn trên máy. Dùng thêm dấu nguồn trong [kết quả](oc07-94-checks.json). Khi chọn bản chính thức, cố định revision sạch, dựng và kiểm lại, đối chiếu byte với bản đã thử. Chưa ghi nhận G4 hoặc G5 cho bản đích.
- Môi trường Node 24, PostgreSQL 18 thử, Chrome tự động, dữ liệu giả. Cô lập schema cho từng bài. Diễn tập phục hồi trên cụm tạm. Các bước và kết quả theo [chương trình kiểm](../../../scripts/oc07-verify-local.mjs). Không dùng dữ liệu vận hành, không mở cổng ra mạng.
- [Công cụ kiểm gói](../../../scripts/web/candidate.mjs) đối chiếu đầu ra ngay sau dựng và khi xong toàn bộ hồi quy. Ghi danh sách từng tệp vào `inventory.json` cạnh thư mục `candidate`, gắn kết quả vào `checks.json` sau khi đối chiếu lại chính bản sao, nguồn và manifest CSDL. Hash toàn gói dùng SHA-256 của các dòng `sha256  đường/dẫn`, hai dấu cách, LF cuối mỗi dòng, sắp tăng theo đường dẫn. Hash web và backend bỏ tiền tố `dist/` để so với [9.3](oc07-93-local.md).
- Bản thử gồm **373 tệp, 3.143.069 byte**. Có 81 tệp web, 246 tệp JS backend, 39 migration SQL chuẩn hóa LF, 2 tệp npm, 4 tệp hỗ trợ migration và sao lưu, 1 mẫu Excel trống. Không gom cả workspace, tệp môi trường, khóa, bộ dữ liệu mẫu, phụ thuộc đã cài hoặc bộ cài Electron. Phụ thuộc lấy theo lockfile. Gói dùng để kiểm thành phần web. Chưa có bộ cài vận hành, trình quản lý dịch vụ, chứng thư đích hay quyền tự khởi động website thật. [Host thử](../../../src/backend/bootstrap/web-host.ts) chỉ lắng nghe loopback.
- Lỗi phát hiện trong quá trình chuẩn bị gói đầu tiên. `historyTemplate()` đọc theo đường dẫn tương đối từ backend đã biên dịch. Khi tách ra ngoài cây nguồn, bản sao thiếu mẫu gây `ENOENT`. Đã bổ sung đúng mẫu trống vào danh sách tệp và phạm vi kiểm thay đổi. [Kiểm tự động](../../../scripts/web/check-candidate.mjs) gọi hàm từ bản đã sao, so từng byte với mẫu chuẩn, từ chối thiếu hoặc sai digest, thêm tệp, sửa cùng kích thước và xóa tệp.
- Đối chiếu gói bằng `node scripts/web/candidate.mjs <thư-mục-candidate> <sha256-đã-lưu-riêng>` trong cây nguồn tin cậy. Dùng dấu đã lưu ngoài thư mục nhận. So khớp dấu chỉ chứng minh trùng nội dung đã đối chiếu. Khi thiếu tệp hoặc có sai khác, dừng xét bản đó và lập lại bằng chứng. Không dùng một bản cũ còn sót sau lần kiểm bị dừng.

## 8.23 · Hai bản đã kiểm

[Bài tái hiện](../../../tests/unit/oc07-web-daily.test.ts) làm hỏng bản 02 sau khi xuất bản 03 trong lúc kiểm 03. Trước sửa, tác vụ trả `CREATED` và có thể xóa 01 dù 02 đã hỏng. [Bản sửa](../../../src/backend/infrastructure/repositories/identity/web-daily.ts) kiểm định danh tệp, kích thước và mốc sửa của cả metadata lẫn dữ liệu trước và sau xác minh, kiểm lại hai bản giữ ngay trước khi rút bản cũ. Đổi tệp giữa chừng trả `GENERATION_CHANGED`, giữ 01 và báo lỗi. Thử sửa lại 02 bằng bản nguyên vẹn của bộ thử rồi chạy bù cùng ngày, kết quả `CURRENT` và chỉ giữ 02, 03. Không tự sửa hoặc xóa bản hỏng. Cần kiểm tra nguồn lưu và phục hồi thử trước khi dọn.

Kiểm metadata bổ sung cho bước xác minh giải mã. Không bảo đảm đĩa không lỗi sau lần kiểm cuối. Tác vụ cần thư mục được kiểm soát và một bên ghi. Trên Windows chưa đồng bộ cưỡng bức được handle thư mục. Còn thử cron qua 00 giờ, mất nguồn, kiểm WAL, giữ bản ghim, cảnh báo thực và nguồn lưu độc lập trên môi trường đích. [Hướng dẫn và giới hạn](oc07-local-operations.md).

## 8.24 · Hai lần phục hồi cách ly

[Chương trình diễn tập](../../../scripts/oc07-restore-drill.mjs) đã thử lỗi thiếu chỗ, tác vụ trùng, khởi động PostgreSQL chậm, bản hỏng, chạy bù và nâng cấp lại 26 → 54 bảng. Từng bản được giải mã, giải nén, kiểm bằng `pg_verifybackup`, mở riêng ở chế độ chỉ đọc, thử từ chối ghi, đối chiếu ràng buộc và nội dung 54 bảng với đúng mốc. Cùng 10 người bệnh, 10 lượt, 7 chỉ định, 13 vị trí và 19 dòng nhật ký. Biên nhận tệp kỳ khác đúng theo mốc, lần lượt 0 và 1.

| Bước | Số mẫu ổ đĩa | Mức giảm dung lượng trống lớn nhất quan sát được | Thời gian lấy mẫu | Thời gian đến hết phép kiểm bản | Tệp giải mã / cụm phục hồi |
| --- | ---: | ---: | ---: | ---: | ---: |
| Luân phiên cùng lúc chạy bù | 68 | 112.795.648 B | 7,376 s | — | — |
| Bản 1 | 55 | 113.287.168 B | 5,887 s | 8,027 s | 56.627.200 / 72.888.288 B |
| Bản 2 | 53 | 113.315.840 B | 5,607 s | 7,598 s | 56.637.440 / 72.904.676 B |

Lấy mẫu `statfs` cách khoảng 100 ms và khi kết thúc từng thao tác. Với phục hồi, đo riêng từ giải mã tới kiểm tệp. Cụm được đo sau khi khởi động, đối chiếu và dừng. Ổ thử dùng chung nên có nhiễu và có thể bỏ sót đỉnh ngắn. Hai bản giữ chiếm 113.266.562 B. Thư mục diễn tập ở mốc có hai bản giải nén chiếm 587.359.721 B. Đây là số đo cùng máy, chưa xác định RPO hoặc RTO tới lúc đối chiếu xong và vận hành lại an toàn.

Theo [W1 và mô hình đĩa](../../architecture/08-web-vps.md), với 36.000 lượt/năm, đĩa cùng nguồn và hai bản giữ cần dự trù `(5 × D + 40) / 0,75` GB làm tròn lên, trước ảnh, dữ liệu cũ, bản ghim và WAL dài hạn.

| Giả định | 5 năm, dữ liệu / đĩa | 10 năm, dữ liệu / đĩa |
| --- | ---: | ---: |
| 50 kB/lượt | 9 / 114 GB | 18 / 174 GB |
| 100 kB/lượt | 18 / 174 GB | 36 / 294 GB |

Ở kịch bản cao, ổ 200 GB thiếu 94 GB vào năm thứ mười theo mô hình. Cần đo trên máy tách biệt, theo dõi kích thước thực của từng thế hệ, WAL, thư mục tạm và dự trù đĩa phục hồi riêng. Không ngoại suy kích thước mỗi lượt từ cụm 10 người bệnh.

## Kiểm từ bản sao gói và thử có tải

Dùng một bản sao có cùng dấu gói, thêm chương trình thử và fixture giả bên ngoài bộ tệp đã đo. Cài sạch 184 gói bằng `npm ci --offline --omit=dev --ignore-scripts --no-fund --no-audit` trong bản sao làm việc. `npm ls --omit=dev --all` đạt. Công cụ tự động hóa cần phụ thuộc phát triển từ máy thử. Không chép `.env` vào gói. Hai lượt `npm audit --package-lock-only` có và không có `--omit=dev` trả 0 cảnh báo tại thời điểm kiểm, giới hạn trong dữ liệu registry và lockfile.

| Phần | Bằng chứng local | Còn thiếu |
| --- | --- | --- |
| 8.2, 8.3, 8.13, 8.21 | [Hai trạm](../../../scripts/oc07-station-smoke.mjs) với `--renew --disconnect` trên Chrome 159.0.8154.113. Đổi chứng thư thử vẫn truy cập cùng nguồn, API và SSE nối lại. Mất mạng trước ghi không hoàn tất. Phiên bản cũ bị chặn 409, đối chiếu xong không tự gửi. Mất phản hồi sau ghi chỉ có một lần hoàn tất và một nhật ký. Thu hồi máy làm ẩn danh sách sau 41 ms trong lần này. | Cài host thật, tên miền và chứng thư đích, restart, hai máy trên hai mạng ngoài. |
| 8.2, 9.1 | [Tải web](../../../scripts/oc07-bundle-smoke.mjs) qua đăng nhập và mở danh sách ở sáu vị trí. Mô phỏng thiếu tệp JS, tải lại có chủ đích thành công. Đã kiểm 32 ảnh ở 1440, 1024, 390 và 320 px trong luồng hai trạm. | Rà G5 trên revision sạch và chính bộ cài dự kiến chuyển giao. |
| 8.11 | [20 trạm HTTPS và SSE](../../../scripts/demo/station-load.mjs) trên sáu vị trí. Một luồng bị thu hồi trong 9 ms gồm giao dịch, API từ chối, 19 phiên còn lại giữ được quyền. | Đo từ lúc thu hồi đến lúc che dữ liệu tại từng máy thực. Thời gian đóng luồng và thời gian cập nhật giao diện là hai phép đo khác nhau. |
| 8.12 | [Truy cập hỗn hợp](../../../scripts/demo/desk-load.mjs) trên 20 phiên. So dữ liệu trước và sau, các phép đọc không làm thay đổi lịch, chỉ định hay giữ chỗ. | Chốt 1.2 và 1.6, đo riêng tải báo cáo, mức tiêu thụ máy chủ, độ trễ mạng và tiêu chí đạt. |

Lệnh `node scripts/oc07-restore-drill.mjs --load` dùng cụm tạm khác. Máy thử đồng thời chạy hồi quy Chrome. Các số dưới đây giúp phát hiện sai lệch, chưa phải ngưỡng dịch vụ. RSS là bộ nhớ thường trú của tiến trình Node tại mốc ghi.

| Nhóm | Lần đầu | Lặp | Đang sao lưu |
| --- | ---: | ---: | ---: |
| Danh sách trên trạm, số yêu cầu | 20 | 120 | 400 |
| Danh sách trên trạm, p95 ms | 364 | 100 | 182 |
| RSS trạm, MiB | 158 | 172 | 215 |
| Hỗn hợp, số yêu cầu | 20 | 200 | 520 |
| p95 tìm / xếp / dự báo / danh sách, ms | 287 / 345 / 204 / 327 | 71 / 95 / 177 / 60 | 94 / 107 / 285 / 78 |
| RSS hỗn hợp, MiB | 257 | 285 | 324 |

Tổng 1.280 yêu cầu thành công, 0 lỗi. Riêng lúc sao lưu có 920 yêu cầu. Dự báo trả `UNCERTAIN` trên bộ giả. Chỉ xác nhận hành vi API với dữ liệu này. Mỗi nhóm dùng một lần sao lưu riêng. Không cộng thành 40 trạm đồng thời.

**Kiểm quay lui khi có ghi mới.** Cả hai bản của lượt có tải đều qua kiểm dữ liệu tại thời điểm sao lưu nhưng đã cũ so với nguồn hiện hành. Bộ kiểm loại cả hai khỏi danh sách được mở ghi. Lượt này độc lập với phép phục hồi không tải bên trên.

## Điều kiện cần giải quyết trước 9.4

| Người xử lý | Việc và rủi ro | Nguồn để quyết định |
| --- | --- | --- |
| Chủ dự án và người phụ trách phòng khám | G1–G2 chốt phạm vi đợt đầu, đầu vào, tải và ngưỡng trước đo. Tách 26 mục hoãn và các phần liên quan trong 11 mục ghép để tránh bỏ sai tiêu chí. | [Danh sách phân nhóm](oc07-local-queue.md), [ca đông](oc07-dispatch-peak-proof.md) |
| Chủ dự án và kỹ thuật | G3–G5 chọn revision, ADR, schema, hạ tầng, hồ sơ bảo vệ dữ liệu, kế hoạch kiểm, bản cài và phương án chuyển đổi. Máy thật cần kiểm quyền, nâng cấp và đường quay lui. | [Nâng cấp, khôi phục](oc07-53-upgrade-restore.md), [kiểm G5](oc07-91-g5-local.md) |
| Vận hành và chủ giữ khóa | Thử khôi phục từng bản, WAL và kho độc lập, ngắt mạng, chứng thư và khởi động lại. Thiếu máy phục hồi hoặc mất cả ổ vẫn có nguy cơ mất dữ liệu. | [Vận hành](oc07-local-operations.md), [mốc phục hồi](oc07-restored-periods.md) |
| Đại diện sáu vị trí | Chạy ca thường và ngoại lệ trên hai thiết bị thật, ghi phiên bản và kết quả, xử lý sai lệch và ký đúng phần đã làm. | [Ca xuyên suốt](oc07-local-workflow.md), [phiếu UAT 9.3](oc07-93-uat.md), [đã thử local](oc07-93-local.md) |
| Chủ dự án | Khi đủ bằng chứng, xét lỗi còn mở, điều kiện dừng và theo dõi sau chuyển đổi. Ghi quyết định G6 và quyền triển khai riêng. | [9.4–9.6](../../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) |

**Khi có sự cố** — Dừng ghi trên mọi trạm và giữ lại cả nguồn lẫn các thay đổi mới. Kiểm manifest, dấu bản dựng, mốc sao lưu, số lượng và dữ liệu theo [8.5](oc07-local-operations.md). Trước lệnh ghi mới, chỉ quay về nguồn cũ đã kiểm còn khớp. Nếu có ghi mới, không mở lại bản cũ chỉ vì khởi động được. Đối chiếu chênh lệch, khóa phiên bản cũ, kiểm quyền, trạm, dữ liệu, hàng chờ và bản sao. Chỉ người có quyền mới cho mở một nguồn ghi tương thích. Kiểm lại từng vị trí, giám sát lỗi, API, SSE, cảnh báo và sao lưu theo G7 khi đã được phép.
