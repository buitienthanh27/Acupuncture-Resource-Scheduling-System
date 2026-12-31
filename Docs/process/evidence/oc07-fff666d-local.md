# OC-07 · Rà 73 mục từ mốc fff666d ngày 31/12/2026

## Phần đã chốt

Chủ dự án chọn [fff666d trên main](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/fff666dd1608f869563e45c3658a2b2d319db0b3). G5 trên cây sạch đạt 28/28 trong 22 phút 46 giây. [GitHub Actions 52874715070](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/actions/runs/52874715070) đạt bước kiểm, bỏ qua triển khai. [Gói 18293280528](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/actions/runs/52874715070/artifacts/18293280528) khớp 392/392 tệp, 42 migration và 54 bảng. Mã SHA-256 của checks.json là `f30a25b519ce36a84f0e1facbfef36b35a25319ba92cb2c239a6b52a022a5a6f`. Mã ZIP là `6face105d633ac61ee5bf603367b0aac3587f0b586dfee7c3a07b5b1d084d50a`. Gói này chưa chứa hai tính năng dưới đây.

## Rà đủ các mục mở

`npm run review:scope` so [tasks](../../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) với [sổ 73 mã](oc07-local-queue.md), [điều kiện hiện trường](oc07-onsite-remaining.md) và [17 mục hỗn hợp](oc07-mixed-audit.md). Có 187/260 mục đã đóng. Phân theo điều kiện chính, mỗi mục chỉ tính một lần.

| Nhóm | Số mục | Căn cứ giữ mở |
|---|---:|---|
| Cơ sở, thiết bị, hạ tầng | 34 | 10 cần người phụ trách tại cơ sở, 10 cần thiết bị hoặc mạng thật, 14 cần hạ tầng đích. Trong đó 8.8, 8.10, 8.23 và 8.24 có thêm kiểm thử tại máy. |
| Hỗn hợp cần mẫu hoặc xác nhận tại cơ sở | 4 | 1.14, 1.20, 8.15 và 8.20. Không suy ra đầu nhận đã lưu từ sự kiện tải tệp hoặc sao chép. |
| Hỗn hợp đã kiểm phần áp dụng tại máy | 13 | Các phần còn lại liên quan tính công, giá, phân bổ hoặc ảnh. Giữ quyền và phạm vi [đợt đầu](../oc07-first-release.md). |
| Hoãn toàn bộ | 19 | Giữ nguyên các mục tiền, QR, ảnh. Vật tư vẫn ngoài đợt này. |
| Quyết định, triển khai và bàn giao | 3 | 9.4–9.6. Giữ trống quyết định G6, không triển khai hay tự xác nhận UAT. |

## 8.8, 8.10, 8.24 · Đối chiếu mốc WAL trước phục hồi

Một bản sao có thể nguyên vẹn nhưng kết thúc trước giao dịch cần lấy. [Lệnh --verify-range](oc07-onedrive.md#kiểm-khoảng-wal-cần-phục-hồi) kiểm hai đầu do người vận hành cung cấp, toàn chuỗi và từng tệp bằng biên nhận độc lập. Không cần máy nguồn hoặc khóa giải mã. Khi đã quyết định tải về, truyền hai đầu trực tiếp cho `--fetch` để tránh đọc dữ liệu hai lượt. Giữ tương thích với lệnh cũ.

- Thử thiếu đầu, thiếu cuối, thứ tự sai, lệch dòng thời gian, tráo khối hợp lệ giữa hai tệp, mất khối cũ sau khi bổ sung WAL và mất kho nguồn. Khoảng ngoài bản sao bị chặn khi chỉ mới đọc chỉ mục, chưa tạo thư mục nhận. Khi mất nguồn vẫn kiểm được bản đã ghim. [Các ca mô phỏng](../../../scripts/web/check-onedrive.mjs).
- Trong [lượt PostgreSQL 18 với kho Graph giả](../../../scripts/demo/onedrive-fixture.mjs), hai mốc đến từ các điểm phục hồi đã ghi trên PostgreSQL. Bản ban đầu không đạt mốc cuối. Sau bổ sung có 15 đoạn, kiểm được 365.027.308 byte dữ liệu mã hóa. Chỉ mục trùng mã với lần gửi đủ. Đọc kiểm tệp từ xa không thay kiểm phục hồi.
- Phục hồi từ hai bản nền đến mốc trước giao dịch cuối dùng 7 và 4 đoạn, cả hai giữ đúng dữ liệu ở mốc cũ và bị chặn làm nguồn hiện hành. Phát lại tới mốc cuối dùng 4 đoạn, khớp 54/54 bảng. Hai trạm cũ bị chặn, đăng ký lại một trạm, Tiếp nhận và Auto vẫn tạm dừng. Từ phát lại cuối đến đối chiếu OPS-05 và đăng ký lại mất 19,829 giây trong lượt có chạy kiểm thử khác trên cùng máy. Đây là số đo thăm dò, chưa tính tải qua mạng thực, chưa xác nhận RPO hoặc RTO.

## 8.23 · Kiểm hàng đợi trên máy PostgreSQL

Chạy [wal-status.mjs](../../../scripts/web/wal-status.mjs) bằng tài khoản vận hành có quyền đọc nguồn WAL, cấu hình và đích lưu. Truyền đường dẫn tuyệt đối đến cùng cấu hình của trình lưu WAL và giới hạn tuổi hàng đợi tính bằng giây nguyên dương. Ví dụ 60 giây chỉ dùng trong diễn tập.

```sh
node scripts/web/wal-status.mjs /etc/clinicflow/wal.json 60
```

| Mã thoát | Kết quả và cách xử lý |
|---|---|
| 0 | `OBSERVED` ghi số đoạn đã công bố theo tên thư mục, số và tuổi mục chờ, mục chưa công bố, dung lượng trống và việc dùng chung ổ. Kiểm thêm nhật ký trình lưu và đủ WAL tới mốc cần dùng. |
| 2 | `ATTENTION` báo chưa có đoạn, tệp chờ hoặc bản dở đạt ngưỡng, thiếu chỗ ở PGDATA, đích lưu hoặc trên ổ chung. Kiểm tác vụ, ổ đĩa và đường dẫn trước khi chuyển trạng thái vận hành. Không tự xóa WAL. |
| 1 | `FAILED` khi không xác định được tình trạng. Kiểm cấu hình, nhận diện cụm, quyền, khóa công khai và đồng hồ. Không coi lần đo thất bại là hàng đợi rỗng. |

Đo từ thời điểm sửa tệp `.ready` và thư mục `.pending-*`, có thể gặp tệp vừa chuyển trạng thái khi quét. Mức chỗ trống tối thiểu cho một đoạn nguồn và một bản mã hóa có phần dự phòng 64 KiB. Khi cùng ổ, kiểm tổng cả hai. Đây là phép đo tức thời, không giữ chỗ, không kết luận ổ đủ để giữ toàn bộ lịch sử hoặc cron đang chạy. Không ghi chi tiết đường dẫn, khóa hay dữ liệu người bệnh. Chưa bật lịch giám sát.

Trên cụm thử, kích thước một đoạn là 16 MiB, ổ chung, đã có một thư mục đoạn, 5 mục chờ và một bản đang ghi dưới ngưỡng. Bài mô phỏng kiểm quá ngưỡng, chỗ trống không đủ, đồng hồ sai, không có đoạn và không làm thay đổi tệp. [Kịch bản kiểm gói](../../../scripts/web/check-candidate.mjs) · [Diễn tập trên cụm tạm](../../../scripts/demo/wal-rehearsal.mjs).

## Cách kiểm sau mốc

- `npm run test:web-onedrive` đạt 15/15 ca kiểm kho mô phỏng và hoàn tất diễn tập PostgreSQL 18 từ hai bản nền.
- `node --env-file=.env --test scripts/web/check-candidate.mjs scripts/web/check-uat.mjs scripts/web/check-delivery.mjs scripts/web/check-onedrive.mjs scripts/web/check-release-scope.mjs` đạt 38/38 trên cụm thử, gồm 15 ca trên. Đã kiểm nhập hai lệnh từ gói local.
- `npm run lint`, `npm run typecheck` và `npm test` đạt, gồm 626/626 ca ứng dụng trong 88 tệp.
- Sau khi dựng lại web, chạy `node --env-file=.env scripts/test-pg.mjs` trên cụm thử riêng. Đạt 183/183 ca PostgreSQL trong 58 tệp và đã tắt cụm thử.
- OpenSpec và quy trình đạt 9/9. Bốn lượt gọi dòng lệnh với ngưỡng, đường dẫn hoặc cặp mốc không hợp lệ trả lỗi đã giới hạn nội dung. Đối chiếu danh sách 73 mã với kết quả xét gói fff666d không thấy thay đổi phạm vi.

Chỉ dùng dữ liệu giả. Chưa kiểm OneDrive thật, SSD đích, mất máy thực hoặc ca tại phòng khám. Chưa chạy lại G5 trên phiên bản sau mốc. Kiểm lại trên commit sạch trước khi đối chiếu [9.4](oc07-94-local.md) lần sau.

Nguồn kỹ thuật cho việc đối chiếu gồm [lưu liên tục và phát lại PostgreSQL 18](https://www.postgresql.org/docs/18/continuous-archiving.html), [các khoảng WAL trong bản nền](https://www.postgresql.org/docs/18/backup-manifest-wal-ranges.html) và [xử lý cờ chờ của PostgreSQL](https://doxygen.postgresql.org/pgarch_8c_source.html). Giữ giới hạn bảo mật hồ sơ theo [Điều 69 Luật Khám bệnh, chữa bệnh](https://xaydungchinhsach.chinhphu.vn/toan-van-luat-15-2023-qh15-kham-benh-chua-benh-119231127164453959.htm). Không đổi luồng nghiệp vụ lâm sàng.
