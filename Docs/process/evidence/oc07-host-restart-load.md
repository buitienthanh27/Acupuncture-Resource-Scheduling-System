# OC-07 · Khởi động, sao lưu, phân quyền và tải báo cáo

Ngày 01/01/2027 · Máy phát triển Windows, Node 24.21.0, PostgreSQL 18 tạm, Chrome 159.0.8154.113. Bản làm việc sau [44f91d3](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/44f91d3f4039a3a8292903d775f4385fe50ae3bc), có thay đổi chưa commit. Chỉ dùng dữ liệu giả. Không triển khai VPS hoặc sử dụng tài khoản Microsoft 365 thật.

## Phạm vi và căn cứ

- [Tệp 5, 26:40–28:15](../../requirements/oc07-2026-12-22/5.md) cần quan sát tại quầy và tránh ghi trùng. [Tệp 9, 05:55–10:00](../../requirements/oc07-2026-12-22/9.md) phân biệt giờ người thực hiện, giờ máy và các pha có thể kết hợp. Kiểm lại trạng thái và căn cứ giá đã ghi. Không thay đổi chỉ định hoặc tự tạo giờ.
- Quy tắc bật lại Auto, hai bản sao và điều kiện đo xuất phát từ [LAN-05-S2/S6/S7, LAN-06-S1/S3](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md), [1.17A, 34C](../oc07-gates-local.md). Giá là giá trị nội bộ, không suy ra lương hay thanh toán.
- [Điều 10 và 69 Luật Khám bệnh, chữa bệnh](https://xaydungchinhsach.chinhphu.vn/toan-van-luat-15-2023-qh15-kham-benh-chua-benh-119231127164453959.htm) là căn cứ giới hạn truy cập thông tin hồ sơ. Các thời gian thử và ngưỡng vận hành thuộc kế hoạch của dự án.

## 8.1 · Dịch vụ web chưa chờ xác nhận Auto sau khởi động lại

[Ca kiểm HTTPS](../../../scripts/web/check-uat.mjs) tái hiện với một buổi đang thực hiện. Trước sửa, cờ chờ là false, phiên bản bảng 10, số nhật ký giữ Auto bằng 0. Sau sửa, chủ tài nguyên khóa và kiểm lại tập dữ liệu, mốc phục hồi và trạng thái hạn chế sau bước thử trạm. Trước khi nhận lệnh, Auto chuyển sang chờ, phiên bản tăng đúng một, có đúng một nhật ký hệ thống `DISPATCH_AUTO_HELD`. Toàn bộ dòng buổi đang làm giữ nguyên.

- Khác tập dữ liệu, sai mốc, sai trạm và trùng cổng không làm đổi bảng. Nếu không ghi được nhật ký, giao dịch quay lui và cổng được trả.
- Khởi động lặp hoặc đăng nhập lại không bỏ giữ, không tăng phiên bản lần hai. Chế độ Gợi ý giữ nguyên. Máy chủ web chưa có bằng chứng bền vững về lần tắt an toàn nên áp dụng khi khởi động lại dịch vụ đang bật Auto, kể cả dừng có kế hoạch. Tải lại tab không chạy bước này.
- [Ca trình duyệt Điều phối](../../../scripts/oc07-dispatch-actions.mjs) xác nhận đúng quyền, phân hai lượt một lần, không tự bắt đầu điều trị. Kiểm riêng thao tác chuyển lại Gợi ý và việc đã phân sau F5.

## 5.3, 8.4, 8.7–8.10, 8.22–8.24 · Khôi phục

[Ba lượt độc lập](../../../scripts/oc07-restore-drill.mjs) dùng `--pitr --onedrive`, `--rollback`, `--load --samples`. Chạy trên cụm mới, không sửa máy chủ thật.

| Ca thử | Kết quả |
| --- | --- |
| Nửa đêm và chạy bù | Hai tiến trình đều được khởi chạy trước PostgreSQL. Cùng chờ khi lỗi tạm thời, tối đa 12 lần, cách 5 giây. Một tiến trình xác minh cặp đã có, tiến trình cạnh tranh nhận BUSY hoặc xác minh lại. Không nhân bản. Hết lượt báo DATABASE_NOT_READY. Sai cụm và sai xác thực dừng ngay. |
| Bảo toàn hai thế hệ | Mô phỏng thiếu dung lượng, lỗi tạo và tệp bị đổi. Bản 01 và 02 giữ nguyên đến khi có 03 đã xác minh. Sau luân phiên chỉ còn 02 và 03. |
| Khôi phục | Bản hỏng bị từ chối. Bản gốc khôi phục 26 bảng, nâng cấp lại 62 bảng. Hai lệnh đang ghi được quay lui khi cô lập nguồn. Bản đã nhận ghi đồng thời khớp số dòng và dấu kiểm cả 62 bảng sau phục hồi. |
| [OneDrive giả lập](../../../scripts/demo/onedrive-fixture.mjs) | Hai bản mã hóa, 15 đoạn WAL, 366.041.068 byte xác minh. Phục hồi từ cả hai, kiểm sai khóa, sai nguồn, thiếu và hỏng WAL. Điểm cuối khớp 62 bảng. Bước phục hồi cuối đến rà OPS-05 và đăng ký lại trạm mất 10.952 ms trên PC. Chưa xác nhận RPO/RTO ở cơ sở. |

## 1.6, 1.17, 8.11–8.12 · Tải cùng lúc với sao lưu

20 phiên HTTPS, sáu vị trí. Bài [tải web](../../../scripts/demo/desk-load.mjs) đọc [bảy lần thực hiện](../../../scripts/demo/handoff-values.mjs) qua giao mốc A/C. Tổng 650.002 đồng gồm 470.002 đồng đã phân và 180.000 đồng chờ đối chiếu. Người chỉ ghi hộ không nhận phần. Dữ kiện, phiên bản, người nhận và dấu báo cáo giữ nguyên. Đối chiếu Excel riêng cũng đạt. Tài khoản thiếu quyền chỉ nhận lỗi và mã yêu cầu.

| Thao tác | Lần đầu | Lặp | Trong lúc sao lưu |
| --- | ---: | ---: | ---: |
| Danh sách việc HTTPS | 20 mẫu, p95 420 ms | 120 mẫu, p95 106 ms | 440 mẫu, p95 138 ms |
| Chủ xem giá | 1 mẫu, 74 ms | 10 mẫu, p95 21 ms | 23 mẫu, p95 18 ms |
| Từ chối xem giá, HTTP 403 | 1 mẫu, 8 ms | 10 mẫu, p95 14 ms | 23 mẫu, p95 18 ms |

Trong bài ghi, 40 yêu cầu tạo gồm gửi lại chỉ tạo 20 bệnh nhân. Hai quầy tranh một giường, đúng một lần phân có hiệu lực. Các phản hồi 409 và 403 dự kiến được đo riêng. Có 9 nhóm ghi trùng thời gian chạy sao lưu. Thu hồi một trạm mất 7 ms tới lúc luồng tin đóng, 19 trạm còn lại vẫn đọc đúng vị trí.

Tệp quan sát `b7e7a993-dede-461d-bbbb-1d91e3cf75fa` có 2.462 mẫu, 57 luồng. SHA-256 `47dc2984c162491c18994a45eb70346dde427e44474744dd5855c2acbe5362bd`. Tệp được ghi trước khi đổi nhãn phiên bản, giữ nguyên v2 và kiểm trực tiếp các mảng gốc bằng `checkLoadSamples`. [Bộ kiểm](../../../scripts/web/check-nfr.mjs) chạy cả trường hợp thiếu từng luồng. Lượt mới dùng v3. Các số mẫu là quy mô bài giả, không phải tiêu chí tại cơ sở.

## 6.11, 8.3, 8.13, 8.16, 8.19, 8.21, 8.25 · Chrome

Chạy `scripts/oc07-station-smoke.mjs` với `--measure-station --samples --headed` lần lượt cùng `--upgrade --renew --disconnect` và `--rights`. Ảnh cục bộ tại `tmp/ClinicFlow-OC07-44f91d3-Tram.html`. Đã mở 106 ảnh và kiểm bộ xem ở 1366, 1024, 390, 320 px. Điện thoại là giả lập.

- Hướng dẫn nhận việc, tải lại, hoàn tất. Ngắt mạng trước gửi che dữ liệu, mất phản hồi sau ghi chỉ có một hoàn tất và một dòng nhật ký. Trạm Điều phối hiện thay đổi sau 267 ms trong một lượt đo.
- Đổi chứng thư giữ đúng nguồn HTTPS, API, tài nguyên web và SSE. Tab cũ bị chặn trước khi ghi. Thu hồi quyền đo che hai phiên sau 411 và 599 ms tính từ lúc gửi lệnh. Phiên sau không lấy được tệp cũ. Quay lại không hiện nội dung người trước.
- Trạm A bị thu hồi trong lúc đổi chế độ nhận 401. B ghi thành công và gửi lại cùng mã, chỉ một nhật ký. Trạm chỉ xem cập nhật đúng, không đổi giường giữ.

## Hồi quy và việc chưa thể ký

- Kiểm kiểu đạt. 681/681 bài đơn vị, HTTP và giao diện. 185/185 bài tích hợp PostgreSQL. 3/3 ca UAT cục bộ. 31/31 bài đối chiếu gói, sao lưu và OneDrive giả. Bốn ca Chrome có cửa sổ đạt. Không cộng lại các tập con đã chạy khi sửa lỗi.
- [Đối chiếu 42 mã](oc07-42-local.md) và [phạm vi đợt đầu](../oc07-first-release.md). Sửa cách tính để 1.17 còn chờ đối soát 34C cũng được tính. 39 mã chờ bằng chứng và 3 mốc phát hành. 218/260 đã đánh dấu.
- Cần thiết bị thật, hai mạng, người nghiệm thu, mẫu ẩn danh, máy chủ đích và ổ riêng, OneDrive tổ chức cùng chủ giữ khóa. Chưa chạy lại trọn G5 trên commit sạch, chưa duyệt G6, triển khai hoặc bàn giao G7.
