# OC-07 · 9.4 · Đối chiếu bản 10f328b ngày 30/12/2026

**Kiểm tra kỹ thuật trên máy phát triển. Chưa có quyết định G6.** [Phạm vi đợt đầu](../oc07-first-release.md) · [Phiếu xét G6](oc07-94-local.md) · [Danh sách cần hiện trường](oc07-onsite-remaining.md). Không chuyển sang 9.5 và không thay đổi Transport.

## Bản được kiểm

| Nguồn | Kết quả |
| --- | --- |
| [main trên GitHub](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/10f328bf1d0cf4e65a20d21fcd9be0d2feefacb8) | `10f328bf1d0cf4e65a20d21fcd9be0d2feefacb8` |
| [Workflow ClinicFlow web](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/actions/runs/52712210081) | Push trên main, lần 1. Job verify thành công, deploy bỏ qua. |
| [ZIP 18223998518](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/actions/runs/52712210081/artifacts/18223998518) | 1.038.887 byte, SHA-256 `a30d275c6e5eabba89fa1106440499deccefd6f86d825aeab03b4d597aa11215`. GitHub công bố hạn lưu 13/01/2027 08:35:28 UTC tại lần kiểm. |
| Tệp clinicflow.tar.gz trong ZIP | `f60951c12dab7ab3a3f63c9799c21b9bde97c069c1bb57f102cd64aa1324ae93` |
| Bản nén tạo trên Windows | `fbf2bf550652e2c018b603454191ba3dd14885be3d4bda9886ccf11f1e5736b1` |
| Danh mục chung của G5, bản Windows và gói CI | 388 tệp, 3.399.300 byte. SHA-256 `c78a756ed537032e1e163a117aa4b47a6580ba4049bc4f8b934ab2177d08a6d1`. |
| Lô migration | `169172b22b626afe89530dd9e6d8dd9961bcdc863f1d5b6ab1c2346e49ad3a91` |

Hai tệp nén có dấu riêng. Khi giải nén trong thư mục tạm để kiểm, mọi đường dẫn, dung lượng và dấu từng tệp phải trùng danh mục của G5. So với [db628c4](oc07-db628c4-local.md), chỉ `package.json` thay đổi do thêm lệnh npm. Không dùng lại biên bản bản cũ vì dấu danh mục đã đổi.

## Bài npm còn thiếu

Đã chạy đúng `npm run bench:reports:web -- --small` trước G5, gồm `web:build` và mở Chrome 159.0.8154.113. Mã thoát 0. Bản dựng có cảnh báo của Rolldown về chỉ thị `use client`. [Số đo gốc](oc07-10f328b-npm-small.json) ghi 120 hồ sơ giả, sáu vị trí, 18 phiên HTTP và 2 ngữ cảnh trình duyệt trên cùng PC. Qua 8 đợt gồm 144 lượt HTTP, 8 lượt đọc nền và 8 lần mở báo cáo, 0 lỗi. Các phiên HTTP và trình duyệt có xác thực riêng.

| Thao tác | Mở lần đầu (ms) | Mở lại (ms) |
| --- | ---: | ---: |
| Báo cáo ngày · 1440 × 900 | 611,20 | 131,05 |
| Bệnh nhân ra viện · 1440 × 900 | 107,29 | 106,45 |
| Báo cáo ngày · 390 × 844 | 111,31 | 102,80 |
| Bệnh nhân ra viện · 390 × 844 | 101,85 | 76,49 |

Mỗi ô là một lần thao tác, đo đến khi có phản hồi và hàng đầu hiển thị qua hai khung hình. Không dùng để xác định p95 hoặc duyệt NFR. Kiểm 50 mã đầu theo thứ tự phản hồi và không tràn ngang. Kết quả ngày có 120 bệnh nhân, 121 lần làm, 122 lượt tham gia. Báo cáo ra viện có 119 đợt đã ghi và một đợt đang chờ. Số lượt, chỉ định, lần điều trị, giữ chỗ và phiên bản cấu hình không đổi. Đây là kiểm lại lệnh npm của [đợt trước](oc07-db628c4-local.md), không lặp phép đo 100.000 hồ sơ.

## G5 và các kiểm tra bổ sung

- [28 bước trên nguồn sạch](oc07-10f328b-checks.json) trong 22 phút 55 giây, SHA-256 `77790ac340f35ca6cd0f941da505df85819796a5c69c550b976c9027add8963a`. 611 kiểm thử ứng dụng, 183 tích hợp PostgreSQL và 16 ca xác minh bản dựng, nhận gói và UAT. Các bước trình duyệt đã lưu 872 ảnh trên máy với dữ liệu giả.
- Bước 17 kiểm hai bác sĩ cạnh tranh trên phiên bản 3 bằng bản Playwright đã sửa. Một quyết định duyệt thành công, yêu cầu đối nghịch bị từ chối, hai trạm đọc bản 4, đúng một nhật ký, không tự tạo chỉ định hay phân giường. Thử thu hồi quyền riêng ghi nhận API 25 ms, hai trạm ẩn dữ liệu sau 801 và 491 ms từ lúc gửi yêu cầu. Các phiên cùng chạy trên PC.
- Qua ba kỳ, kiểm ngày vắng, dịch vụ thực tế, đính chính, tệp gốc, nhắc xuất lại và W9 đổi ngày. Bài tập dùng đầu nhận mô phỏng. Chưa kiểm nghiệp vụ trên phần mềm cũ của khách.
- [Đối chiếu ZIP với bản G5](oc07-10f328b-delivery.json) chạy từ mã kiểm tra tin cậy. Không chạy chương trình trong ZIP. Thử ghép ZIP mới với lần CI cũ đã bị chặn. Dùng nhầm commit, dấu biên bản hay tệp nén trước đều không qua.
- [Công cụ kiểm ZIP](../../../scripts/web/review-github.mjs) và bài kiểm bổ sung thuộc phần chuẩn bị sau commit. Giữ nguyên thứ tự G5. Kiểm cả nhánh, nguồn, mã lần chạy, lần thử, trạng thái, tên gói, hạn, kích thước, SHA, hai tệp bắt buộc và nội dung so với G5. Phạm vi lấy từ chính commit được kiểm bằng Git. Không gửi thông tin bệnh nhân, thông tin đăng nhập, biên bản, mã nguồn hoặc ZIP ra ngoài. Công cụ chỉ đọc thông tin công khai của lần chạy tại GitHub.

Sau khi tích hợp công cụ vào dự án, chạy lại kiểm tra bản dựng, phân loại phạm vi, nhận gói và UAT trên loopback đạt 22/22. Chạy lại lệnh [so ZIP](../../../scripts/web/review-github.mjs) với tệp thật trả đúng [biên bản đã lưu](oc07-10f328b-delivery.json), gồm cả phạm vi tại commit. Đây là kiểm bổ sung, không cộng vào 28 bước.

## Diễn tập sự cố trên cụm thử tách biệt

[Nhật ký thử](oc07-10f328b-recovery.txt) trên PostgreSQL 18. Cả hai lệnh chạy trong thời gian G5 nhưng dùng cụm tạm khác, không ghi lên dữ liệu thực.

- `node scripts/oc07-restore-drill.mjs --rollback` kiểm quay lui trước ghi. Lược đồ 26 → 54 → 26, từ chối khi phiên bản đã đổi, kiểm lại cột và thu hồi ba phiên.
- `node scripts/oc07-restore-drill.mjs --pitr` kiểm khi đã có thay đổi. Phát hiện biên nhận và phiên bản bảng mới, loại bản cũ. Dừng không giữ hai giao dịch ghi dở, bảo toàn phần đã commit. Bản hỏng không thay nguồn. Từ chối sai dữ liệu, sai khóa và WAL thiếu hoặc hỏng.
- Ba kỳ tạo bản sao, giữ hai bản. Khi trùng giờ, tác vụ đang bận không tạo bản thứ hai. Khi thiếu dung lượng, giữ nguyên cặp trước. Hai lần phát lại WAL tới mốc chỉ định dùng 7 và 3 đoạn, mất 8.885 và 7.343 ms. Mỗi lần đối chiếu 54 bảng và 20 dòng nhật ký. Giao dịch sau mốc không thuộc ảnh phục hồi. Đây là phép thử trên bản sao. Khi có ghi mới, phải giữ nguyên nguồn, đối chiếu phần chênh trước khi mở lại một nguồn duy nhất theo LAN-06-S2.

## Việc giữ lại cho 9.4

[LAN-06-S1/S3](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md) · [phiếu 1.2A và 1.6A](oc07-gates-trial.md) · [27 ca thử](oc07-94-vps.md). Giữ 187/260 mục đã đánh dấu. Trong 73 mục mở, 37 mã cần bằng chứng ngoài máy phát triển, 13 mã đã kiểm phần áp dụng và còn phần hoãn, 20 hoãn toàn bộ, 3 cổng 9.4–9.6. Không cộng 17 mã hỗn hợp thêm lần nữa.

| Chờ điều kiện | Người xử lý | Rủi ro cần kiểm trước G6 |
| --- | --- | --- |
| 10 mã tại cơ sở và 4 mã hỗn hợp | Chủ phòng khám, phụ trách hồ sơ và người duyệt quy trình | Sai trường đích, chưa có mẫu ẩn danh, lệch quy trình hoặc thiếu người ký |
| 10 mã thiết bị và UAT | Sáu vị trí cùng người đo | Thiếu hai mạng, thiết bị thật, ngưỡng duyệt trước và lần đo nghiệm thu tách riêng |
| 13 mã hạ tầng | Vận hành và người giữ khóa | Chưa kiểm bộ cài đích, chứng thư, ổ độc lập, phục hồi và quay lui tại nơi dùng |

Chưa chọn bản chính thức, chưa có quyết định Go hoặc No-Go của người có thẩm quyền. Nếu gói GitHub hết hạn, cần nguồn lưu đã được đối chiếu hoặc chọn bản mới và kiểm lại. Không thay dấu đã ghi bằng dấu tự tính từ gói chưa xác minh.
