# OC-07 · Mốc 60a7d85 và rà soát 73 mục ngày 31/12/2026

## Mốc đã chốt

[60a7d85 trên main](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/60a7d850da1ea2b566ca35966a8405eeb2969f86) đạt 28/28 bước G5 trên cây sạch trong 22 phút 59 giây. Có 626 ca ứng dụng, 183 ca PostgreSQL, 24 ca kiểm gói và UAT mô phỏng. [GitHub Actions 52865944711](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/actions/runs/52865944711) kiểm thành công, bỏ qua triển khai. [Gói 18289072878](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/actions/runs/52865944711/artifacts/18289072878) khớp 392/392 tệp, 42 migration, 54 bảng. Đây là kết quả của mốc đã chốt. Hai lệnh mới bên dưới chưa nằm trong gói này.

## Rà soát phạm vi

`npm run review:scope` đối chiếu [OpenSpec](../../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md), [danh sách theo mã](oc07-local-queue.md), [bằng chứng thực địa cần bổ sung](oc07-onsite-remaining.md) và [17 mục hỗn hợp](oc07-mixed-audit.md). Có 187/260 mục hoàn thành. Phân loại không đếm trùng như sau.

| Điều kiện còn lại | Số mục | Kết luận |
|---|---:|---|
| Nghiệm thu bên ngoài | 38 | 10 tại cơ sở, 10 thiết bị, 14 hạ tầng và 4 mục hỗn hợp 1.14, 1.20, 8.15, 8.20. Còn cần mẫu hoặc bằng chứng từ đầu nhận thật. |
| Phần áp dụng đã có kiểm local | 13 | Trong 17 mục hỗn hợp, 13 mục này còn phạm vi đã hoãn. Không mở rộng quyền W9 hay coi tải tệp là giao thành công. |
| Hoãn toàn bộ | 19 | Tách khỏi đợt đầu theo [phạm vi đã duyệt](../oc07-first-release.md). |
| Quyết định và theo dõi sau phát hành | 3 | 9.4, 9.5, 9.6 giữ mở. Chưa có quyết định G6. |

Không tìm thấy mục nghiệp vụ độc lập nào đủ căn cứ để đóng thêm trên máy thử. Phần kỹ thuật tiếp tục được trong đợt này là 8.8, 8.10 và 8.24. Các kết quả local không thay cho bằng chứng từ hạ tầng đích.

## Đã triển khai và kiểm sau mốc

- **8.8** · [Gửi bổ sung WAL](../../../scripts/web/onedrive.mjs) từ biên nhận đã ghim độc lập, kiểm đúng nguồn, cặp bản nền, đoạn nối và tính liên tục. Khi có thêm bốn đoạn, đọc lại 67.165.740 byte so với 365.058.414 byte khi kiểm đủ (giảm 81,6% trong ca này). [Kho Graph giả lập](../../../scripts/demo/onedrive-fixture.mjs) đo nội dung tệp tải về để kiểm, không tính phần giao thức, chiều tải lên hoặc độ trễ Internet. Cùng mã SHA-256 chỉ mục, kiểm đủ tiếp theo không ghi thêm tệp. Đổi bản nền phải gửi đủ lại. Gửi bổ sung không kiểm lại toàn bộ khối cũ.
- **8.10** · PostgreSQL 18 thật, dữ liệu giả. [Diễn tập phục hồi](../../../scripts/oc07-restore-drill.mjs) từ hai bản nền cùng cửa sổ 15 đoạn WAL. Tới điểm trước giao dịch cuối, dùng 7 và 3 đoạn, mất 8,275 và 7,606 giây. Cả hai loại đúng giao dịch sau mốc và bị chặn làm nguồn hiện hành. Phát lại tới mốc cuối dùng 3 đoạn, khớp cả 54 bảng. Từ phát lại cuối tới đối chiếu OPS-05 và đăng ký lại trạm mất 10,560 giây, chưa bao gồm tải xuống. Hai trạm cũ bị từ chối, việc thu hồi từng quyền làm mất hiệu lực lần kiểm tương ứng. Tiếp nhận và tự động điều phối vẫn tạm dừng. Chưa xác nhận RPO, RTO tại cơ sở.
- **8.24** · [Kiểm chỗ trống](oc07-onedrive.md) cho tệp mã hóa và siêu dữ liệu trước khi tải. Ước tính 365.346.816 byte ở lần thử này. Vùng thử hai lần phục hồi ghi nhận 1.620.417.018 byte khi lấy mẫu. Đây là hai phạm vi khác nhau. Không dùng kết quả kiểm chỗ trống để cam kết đủ ổ cho cả giải mã, PostgreSQL và phát lại.

[Kiểm mô hình tăng trưởng](../../../scripts/web/check-onedrive.mjs) với 120 lượt/ngày và 300 ngày/năm. Dùng kích thước giả lập trong bảng kê, không sinh dữ liệu người bệnh hoặc tệp hàng chục GB. Chỉ riêng hai bản nền theo GB thập phân có kích thước sau.

| Dung lượng giả định mỗi lượt | 5 năm | 10 năm |
|---|---:|---:|
| 50 kB | 18 GB | 36 GB |
| 100 kB | 36 GB | 72 GB |

Ổ giả lập còn 50 GB bị từ chối ở trường hợp 72 GB. Các trường hợp nhỏ hơn chỉ thử với 3 MiB WAL giả và siêu dữ liệu. Cần đo riêng WAL thực, chỉ mục, hệ điều hành, tăng trưởng và vùng phục hồi trước khi chọn ổ.

## Kiểm lại

- `npm run test:web-onedrive` đạt 11/11 ca, dựng web và diễn tập khôi phục thành công. Gồm sai nguồn, sai biên nhận, thiếu đoạn, đổi thế hệ, lỗi khi truyền, gửi lại, thiếu chỗ trước và trong khi tải, khối hỏng và mất kho nguồn.
- `node --env-file=.env --test scripts/web/check-candidate.mjs scripts/web/check-uat.mjs scripts/web/check-delivery.mjs scripts/web/check-onedrive.mjs scripts/web/check-release-scope.mjs` đạt 33/33 ca trên cụm thử riêng, **đã gồm** 11 ca trên. Cụm đã tắt khi kiểm xong.
- `npm run lint`, `npm run typecheck` và `npm test` đạt, gồm 626/626 ca ứng dụng trong 88 tệp. Prettier đạt cho bốn tệp mô-đun web và kho mô phỏng đã sửa.

Chưa chạy lại G5 trên thay đổi sau mốc. Chưa gửi lên OneDrive thật, chưa bật lịch gửi hay thay đổi hệ thống đang chạy. Khi có mốc sạch mới, cần đối chiếu gói theo [9.4](oc07-94-local.md).

Đối chiếu giới hạn theo [tài liệu PostgreSQL 18 về lưu WAL và phục hồi theo thời điểm](https://www.postgresql.org/docs/18/continuous-archiving.html). Giữ dữ liệu giả trong diễn tập, không đưa hồ sơ thật ra ngoài theo phạm vi đã chốt và nguyên tắc bảo mật hồ sơ tại [khoản 2 Điều 69 Luật Khám bệnh, chữa bệnh](https://xaydungchinhsach.chinhphu.vn/toan-van-luat-15-2023-qh15-kham-benh-chua-benh-119231127164453959.htm).
