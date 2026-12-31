# OC-07 · Đối chiếu 73 mục và thử lại ở máy phát triển

Ngày 31/12/2026. Trên nền `0b36b12` có thay đổi công cụ đo, kiểm thử và tài liệu. Các phép thử chỉ dùng dữ liệu giả và PostgreSQL 18 tạm. Không kết nối Microsoft 365 thật, máy của phòng khám, VPS hoặc Transport.

## Phạm vi

`npm run review:scope` so [danh sách OC-07](../../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md), [hàng công việc](oc07-local-queue.md) với [điều kiện từng mã](oc07-onsite-remaining.md). Đã đánh dấu 187/260. Các nhóm dưới đây không đếm trùng.

| Mục đang mở | Số | Phần phải có trước khi đóng |
|---|---:|---|
| Phòng khám | 10 | Quy mô, ngân sách, người chịu trách nhiệm, mẫu và xác nhận các vai trò |
| Người dùng, thiết bị, mạng | 10 | Máy và mạng độc lập, tải được duyệt, diễn tập hai trạm và sáu vị trí |
| Hạ tầng | 14 | Máy đích riêng, HTTPS, kho tổ chức, khóa tách rời, ổ lưu và phục hồi |
| Có phần hoãn, còn cần đối chiếu tại cơ sở | 4 | 1.14, 8.15, 1.20, 8.20 cần mẫu ẩn danh và phần mềm nhận, đã tính vào 38 mục đợt đầu |
| Đã có phần áp dụng trên local | 13 | Phần còn lại thuộc phạm vi hoãn |
| Hoãn toàn mục | 19 | 17 về giá và tính công, 2 về quét và ảnh định danh |
| Phát hành | 3 | 9.4 duyệt G6, 9.5 chuyển đổi có phép, 9.6 kiểm sau triển khai |

Quy trình theo [bản trích 5](../../requirements/oc07-2026-12-22/5.md) 02:30–05:00, 25:00–26:40 và 26:40–28:15 về lượt không báo trước, di chuyển giữa giường và theo dõi trạng thái. Theo giới hạn bảo mật hồ sơ tại [Điều 69 Luật Khám bệnh, chữa bệnh](https://xaydungchinhsach.chinhphu.vn/toan-van-luat-15-2023-qh15-kham-benh-chua-benh-119231127164453959.htm), chỉ đưa mã giả vào ảnh. Lựa chọn W9, kỳ giao nhận và phân quyền theo vị trí là cấu hình của dự án. Chưa có mẫu đích được xác nhận.

## 1.6A, 8.11, 8.12

Giữ [bộ đo đầu và hai ca đủ sáu vị trí](oc07-g2-16a-0b36b12.md), kể cả mẫu 508 ms. Thử bổ sung năm lần trên cùng máy, hai trạm mTLS tách phiên trong Chrome có cửa sổ. Đầu đo tạm ghi mốc khi COMMIT trả về và khi Node nhận sự kiện thay đổi dòng CF7-03 trong DOM. Kiểm dòng từ chờ hướng dẫn tới thiếu dữ kiện sau khi đã đo. Đợi hai khung hình rồi mới thu hồi. Thời gian ẩn tính từ gọi lệnh thu hồi đến cảnh báo và không còn mã bệnh nhân trên giao diện. Đây là đo tự động trên máy, chưa đo nhận biết của nhân viên.

| Mẫu · ms | Ghi đến đổi dòng | Từ đổi dòng tới gọi thu hồi | Gọi thu hồi đến che | Nối lại trước ghi | Nối lại sau ghi |
|---|---:|---:|---:|---:|---:|
| 1 | 141 | 132 | 26 | 49 | 56 |
| 2 | 112 | 176 | 21 | 60 | 51 |
| 3 | 79 | 197 | 23 | 54 | 51 |
| 4 | 105 | 132 | 18 | 35 | 50 |
| 5 | 66 | 177 | 21 | 44 | 41 |
| p50 / p95 | 105 / 141 | 176 / 197 | 21 / 26 | 49 / 60 | 51 / 56 |

Không suy nguyên nhân của mẫu 508 ms từ năm lần tách sự kiện. [Hướng dẫn so ngưỡng](oc07-gates-trial.md#ghi-và-đối-chiếu-số-đo) ghi cách chạy, dữ liệu và cách kiểm tra thứ tự A → duyệt → B.

Để lặp lại bằng bộ thử chính, chạy `scripts/oc07-station-smoke.mjs --headed --measure-station` riêng, rồi thêm `--disconnect`. Mốc đầu ở đây là khi Playwright quan sát yêu cầu POST hoàn tất hướng dẫn, sớm hơn COMMIT. Mốc cuối là thấy đúng dòng đã đổi ở Điều phối. Đo được 168 ms ở ca kết nối và 167 ms ở ca mất phản hồi, sau đó gọi thu hồi đến ẩn danh sách lần lượt 38 và 40 ms. Mỗi ca chỉ có một mẫu. Không trộn với năm lần đo từ COMMIT.

- `node scripts/oc07-restore-drill.mjs --load --samples` trên 20 phiên giả cho **49 nhóm**, gồm 2.086 phản hồi đọc thành công ở ba bài trạm, quầy và quầy kèm báo cáo. Hai lần phân giường 200, hai phản hồi 409 dự kiến do phiên bản cũ, không giữ trùng. Phục hồi lại đủ số hàng và dấu dữ liệu từng bảng trong 54 bảng. Số nhóm gồm cả thời gian gọi ghi, đọc trong bài ghi, tranh chấp và thu hồi.
- Trạm, lượt đầu 20 mẫu p95 731 ms, lặp 120 mẫu p95 228 ms, sao lưu 440 mẫu p95 318 ms. Trong bài quầy kèm báo cáo lúc sao lưu, p95 dự báo 422 ms (20 mẫu), báo cáo ngày 92 ms (40), ra viện 41 ms (40), chi tiết đợt 35 ms (40), KPI 37 ms (40). Các bộ thử khác trên PC chạy cùng lúc. Không gộp với lần đầu hay dùng thay nghiệm thu mạng thực.
- SHA-256 gói `1ff4f042d6914b5e8bb617f1f94f6665398b1ceb013fd8ae2cfa51c0e1c62312`. SHA-256 tệp mẫu `ab867e20abd1ca53a9370cb7fda0816f5a6ff4e7eeb0aadc0a7912cccd905368`. Hai lượt trước bị loại do đổi gói giữa bước đo và biến trùng tên khiến không thu được mẫu. Đã sửa và chạy mới trọn bài.

## Kết quả theo luồng

| Ca | Quan sát được |
|---|---|
| LAN-02, 1.11 | Hai yêu cầu đồng thời từ cùng chủ phê duyệt một trạm. Một lần được ghi, một lần bị từ chối, chứng thư bị thu hồi trả 403. Đúng một dòng duyệt và một dòng thu hồi, đủ người, thời điểm, trạng thái trước và sau. |
| 7.41, 8.13, 8.16, 8.19, 8.25 | Chrome kiểm tiếp nhận theo sổ, hai lượt hướng dẫn, lọc, bàn giao chặn người cũ, giữ nguyên khi đóng tab. Khi mất phản hồi sau ghi chỉ một bước và một nhật ký. Phiên khác vẫn hoạt động. Người dùng tiếp theo không thấy dữ liệu cũ. |
| 8.15, 1.14 | W9 chặn clipboard, thao tác thủ công, hủy, mất phản hồi, đối chiếu đủ ba trường, chuyển ngày không mang theo dấu xác nhận. Kiểm quyền của người được giao qua nửa đêm, hai tệp Excel gốc và một bản thay thế, không tự sinh biên nhận khi tải. |
| 8.17, 8.20 | Hai phiên xem báo cáo tại năm kích thước, hai lần thực hiện và ba dòng nhân viên. Không cộng quyền khi thu hồi ở trạm B. Ba kỳ có bốn lượt, bảy bước, năm lần thực hiện. Đính chính tác động hai kỳ, gửi lại không nhân đôi và giữ nguyên ba tệp gốc. Đầu nhận thử mô phỏng. |
| POS-14-S2, POS-29 | Chặn ghi thay sai người, bước, căn cứ, giờ hoặc thiếu quyền. Đúng KTV và người ghi. Hai phương án tranh giữ, hết hạn, hủy, đối chiếu và vệ sinh giường cũ. Không tự hoàn tất bước theo đồng hồ. |
| 5.3, 8.3–8.5, 8.21 | Nâng 26 → 54 bảng, từ chối bản hỏng, quay về 26 trước ghi mới, kiểm cột, ba phiên cũ bị thu hồi và một nguồn ghi. Đổi chứng thư cục bộ cùng địa chỉ và nối lại SSE. |
| 8.8–8.10, 8.22–8.24 | Hai bản mã hóa, WAL và Graph mô phỏng. Chạy bù, chặn thiếu chỗ, giữ hai bản tốt. Hai mốc quá sớm bị chặn. Mốc cuối khớp 54 bảng, loại lần ghi muộn, rà quyền và đăng ký lại trạm. 14.215 ms trong bài PITR cuối trên máy thử, chưa phải RTO tại cơ sở. |

## Lệnh kiểm lại

Dùng cụm thử cô lập theo README, Chrome có cửa sổ, không trỏ tới dữ liệu thật.

- `npm test` đạt 627/627 trong 88 tệp. Vitest riêng cho `tests/integration/oc07-web-access.test.ts` và `tests/unit/oc07-positions.test.ts` đạt 63/63. Không cộng hai tổng do có ca chung.
- `npm run review:scope` đạt 11/11. `node --test scripts/web/check-onedrive.mjs` đạt 15/15. Lint, ranh giới kiến trúc và kiểm kiểu đạt.
- `scripts/oc07-shared-calendar.mjs --three-periods`, `scripts/oc07-team-smoke.mjs` lần lượt với `--guidance`, `--overview`. Bài ảnh hướng dẫn được sửa để chọn đúng tab Sơ đồ khi thu nhỏ và tránh bấm lại dòng đang chọn. Đã chạy qua sau hai lần dừng do thao tác tự động.
- `scripts/oc07-clinical-smoke.mjs` chạy riêng `--proxy-completion`, `--shared-exit`, `--record-recheck --midnight --legacy-entry` và `--record-recheck --midnight --delivery-grants`. Đã chặn cấu hình thiếu cờ qua nửa đêm trước khởi tạo dữ liệu và chạy lại ca đầy đủ.
- `scripts/oc07-restore-drill.mjs` chạy riêng `--rollback`, `--pitr --onedrive`, `--load --samples`. `scripts/oc07-station-smoke.mjs --upgrade --renew --disconnect --headed` kiểm hai trạm giả.
- Báo cáo HTML gửi riêng có 25 ảnh, tìm theo 73 mã, bảy nhóm, kiểm bàn phím ở 1440, 1024, 390 và 320 px. Không đưa ảnh, dữ liệu cụm hay bí mật vào Git.

Bước tiếp theo là 1.2 và 1.6 trên thiết bị, mạng và quy mô thực tế. Người phụ trách duyệt giữa hai lượt. Không đóng các mục phụ thuộc hiện trường, tự chuyển dữ liệu hoặc phát hành.
