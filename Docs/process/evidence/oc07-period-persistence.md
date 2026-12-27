# OC-07 · Kho tệp theo kỳ và nâng cấp cục bộ

27/12/2026 · Kiểm trên cây làm việc sau `f5752da` với PostgreSQL 18.7. Toàn bộ dữ liệu giả. Bổ sung cho [4.37](oc07-record-period-exports.md) và [4.43](oc07-calendar-period-versions.md).

## Phạm vi nghiệp vụ

[Bản trích 5](../../requirements/oc07-2026-12-22/5.md) 41:15–43:00, 49:25–50:00 và 56:10–59:00, [W2, W3A, W9](../../requirements/oc07-web-review.md), [POS-26-S2/S3](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md#requirement-pos-26-xuất-hồ-sơ-theo-kỳ). Đối chiếu [Điều 52 Thông tư 32/2023/TT-BYT](https://trungtamytekhanhson.khanhhoa.gov.vn/wp-content/uploads/2024/01/Th%C3%B4ng-t%C6%B0-32-2023-TT-BYT.pdf#page=45) về việc ghi hồ sơ. Dùng người, giờ và nội dung có căn cứ. Kỳ xuất do phòng khám cấu hình. Tách việc xác nhận lưu nội bộ khỏi ngày rà bệnh, xác nhận của hệ thống khác và việc ghi ra viện.

## 5.24 và 6.21 · Dữ liệu và quyền

- [SQL 092](../../../src/backend/infrastructure/database/migrations/092_record_period_files.sql) lưu phiên bản tệp và biên nhận riêng. Khóa ngoại ghép đúng người bệnh và đợt. Giữ phiên bản chính sách, kỳ phục hồi, nội dung, hash, mã yêu cầu, người và phiên tạo. Tài khoản chạy ứng dụng chỉ có SELECT và INSERT ở hai bảng. Lọc theo đợt và kỳ phục hồi. Lấy bản mới nhất và bản đã xác nhận gần nhất theo từng kỳ mà không đọc khối dữ liệu tệp trong danh sách.
- [Giao dịch PG](../../../tests/integration/period-reconciliation.ts) tạo hai kỳ 01–07 và 08–10/01/2025. Đang tạo tệp thì giao dịch khác đính chính ngày thực hiện từ 07 sang 08. Kiểm lại trước lưu chặn bản đang tạo, giữ bản lịch sử, hai kỳ cùng cần đối chiếu. Kiểm cả ghi lặp và hoàn tác. Tải lại đúng byte sau chuẩn hóa Buffer của PG thành Uint8Array ở biên ứng dụng.
- [Tuyến web](../../../src/backend/presentation/routers/record-periods.ts) dùng POST dưới `/api/v1/record-periods` với `list`, `issue`, `download`, `confirm`. Truyền khóa hồ sơ trong thân yêu cầu. Khóa chống lặp bắt buộc khi tạo. Không lưu tự động chỉ vì đã tải. Kiểm phiên, trạm, CSRF, vị trí, thao tác, người và đợt. Không có chính sách cấp riêng thì từ chối. Không kế thừa quyền từ báo cáo ngày hay quản trị.
- [Kiểm thử HTTPS](../../../tests/integration/oc07-web-access.test.ts) chạy trên trạm thử có chứng thư với kỳ cuối 06–08/03/2025. Từ chối thiếu cấu hình, sai người, sai vị trí, thiếu CSRF, mất quyền tải hoặc trạm bị thu hồi. Mất phản hồi và tải lại không nhân bản hay tự xác nhận. Xác nhận lặp chỉ ghi một sự kiện.
- Phần thử dùng bộ mã hóa tệp JSON và bằng chứng lưu giả gắn riêng trong test. Chưa cấp quyền thật, chưa chốt mẫu tệp hay tích hợp bằng chứng lưu thực tế. Chưa có màn tải tệp kỳ 7.46 để nghiệm thu. Giữ mở các mục có POS-31 và phần cần đối chiếu tại cơ sở. Không gửi lên cổng khác.

## Đo chỉ mục

`npm run bench:periods` sau build với CSDL thử cô lập. [Kịch bản](../../../scripts/bench-record-periods.mjs) chạy EXPLAIN ANALYZE BUFFERS trên 50.000 tệp của 5.000 đợt, 25.000 biên nhận. Cùng kết quả khi bỏ chỉ mục trong schema thử.

| Phép đo một lần | Có record_period_by_course | Bỏ chỉ mục này |
| --- | ---: | ---: |
| Danh sách | 0,191 ms, 58 khối đệm | 6,232 ms, 5.591 khối đệm |
| Ghi | 0,402 ms, 61 khối đệm | 0,398 ms, 12 khối đệm |

Cả bốn phép đo có 0 khối đọc từ đĩa. Chỉ mục chiếm 4.366.336 byte, tăng chi phí ghi. Số liệu trên bộ nhớ đệm đã nóng, chưa đại diện cho tải tại cơ sở.

## 5.3 và 8.3–8.5 · Bản thử trên máy phát triển

- [Danh sách migration](../../../scripts/web-migrations.mjs) cố định thứ tự 39 bước 001–040 và 060–092. 001 là điều kiện cấp CSDL, 010 dùng hàm khởi tạo hiện hành. Kiểm SHA-256 theo nội dung SQL chuẩn hóa xuống dòng, tên tệp và thứ tự. `npm run test:web-schema` tạo `tmp/oc07-web-manifest.json` có tên và hash từng bước, danh sách bảng, số cột và dấu kiểm cấu trúc. Giữ riêng manifest cũ. Chưa duyệt G3.
- [Kiểm hai đường](../../../scripts/oc07-schema-check.mjs) từ 26 bảng, chạy cả 33 migration web, hoàn tác về điểm trước khi nâng cấp trong cùng giao dịch, so cấu trúc, lịch sử và phiên. Chạy lại rồi commit giao dịch thử. Cả hai cho 54 bảng, cùng định nghĩa cột, ràng buộc và chỉ mục theo bộ kiểm. Đường mới không chứa hồ sơ mẫu. Đường nâng cấp giữ định danh dữ liệu, kỳ phục hồi, tài khoản, 5 người, 5 lượt, 4 chỉ định và 19 mã sự kiện. Ba phiên bị thu hồi sau nâng cấp, khôi phục lại khi hoàn tác thử. Không tự cấp vị trí hoặc trạm.
- [Kiểm tab cũ, quyền và bản sao](oc07-local-readiness.md). Việc quay lui SQL trước ghi mới và đối chiếu hai bản ở chế độ chỉ đọc chưa thay thế diễn tập chuyển máy, khóa mọi đường ghi, bảo toàn giao dịch phát sinh và duyệt mở lại đúng một nguồn trên hạ tầng thật.
