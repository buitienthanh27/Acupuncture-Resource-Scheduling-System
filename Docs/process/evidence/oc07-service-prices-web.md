# OC-07 · Giá trị dịch vụ trên web · 31/12/2026

Kiểm local sau [dbb3844](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/dbb3844777bf8616cf01e5cdc8de0a4ecfc13f6d), trên cơ sở thử PostgreSQL 18 và Chrome có cửa sổ. Chỉ dùng dữ liệu giả. Không đổi VPS, Transport hoặc quyết định phát hành.

## Quyết định và phạm vi

Đối chiếu [trao đổi 2 lúc 03:55–05:05](../../requirements/oc07-2026-12-22/2.md), [trao đổi 5 lúc 17:20–20:00 và 21:35–22:45](../../requirements/oc07-2026-12-22/5.md), Q75–82, Q89–103, Q107–108, W8A và [căn cứ đợt trước](oc07-service-values.md). [Điều 110 Luật 15/2023/QH15](https://xaydungchinhsach.chinhphu.vn/toan-van-luat-15-2023-qh15-kham-benh-chua-benh-119231127164453959.htm) nói về giá dịch vụ khám bệnh, chữa bệnh. Phân bổ A/C là lựa chọn nội bộ. Các số thử không xác nhận thực thu, lương, hoa hồng hay thanh toán BHYT.

G2 · 1.15. Chủ dự án chốt hai tình huống. Khi đổi giờ qua mốc 80.000 → 90.000, chỉ sau đối chiếu, ghi lý do và xác nhận riêng thì tăng 10.000. Bản cũ được giữ, kỳ chịu tác động vẫn cần xuất lại. Khi A và B cùng 10 phút, C kết thúc nhưng chỉ làm 2 phút, cả 80.000 chưa phân bổ. Nếu một người dẫn đầu đồng thời là người hoàn tất pha chính thì áp dụng quy tắc POS-21-S3. Đổi từ A sang C trong ngày có hiệu lực từ 00:00 hôm sau theo giờ Việt Nam. [ADR-0005](../../../openspec/changes/enable-multi-workstation-clinic-workflow/adr/0005-service-valuation.md) đã được [duyệt tại 1.17A](oc07-g3-values-identity.md) sau lần kiểm này.

## Thao tác và kết quả

| Mục | Cách kiểm | Kết quả quan sát |
| --- | --- | --- |
| 5.19 | Hoàn thành khám sau bàn giao A sang B, gọi ghi lại cùng nguồn. Chạy ca web POS-13/29 ba pha, đổi giám sát. | Một lần khám lưu hai người, chỉ B nhận công khám. Một lần thủ thuật có ba pha, có phần giám sát và ít nhất hai người. Không đếm lại khi gửi lặp. |
| 5.20 | Xác nhận cùng bản xem trước trên hai yêu cầu. Chặn cập nhật nhắc kỳ bằng trigger thử sau khi ghi tiền. | Một HTTP 200, một 409. Thử lỗi hoàn tác số tiền, lịch sử và nhắc. Bản cũ không gỡ nhắc. |
| 6.17 | Mở báo cáo ngày bằng Điều phối viên, gọi xem tiền, xuất, xem trước, xác nhận. | Trang ngày vẫn mở, không có tab tiền. Cả bốn yêu cầu bị từ chối 403, không có tiền hoặc chênh lệch. |
| 7.27 | Chủ phòng khám mở báo cáo. Quản trị thay hai công tắc tại Hệ thống → Cấu hình. | Đã kiểm cả bốn tổ hợp. Trên Bảng giá đã chọn chế độ C, pha Trực tiếp và xác nhận qua Chrome. Lưu trả HTTP 204, gửi lại cấu hình phiên bản cũ trả 409. Tắt phân bổ ẩn dữ liệu người trên tab đã mở. Tắt giá trị chặn xem, ghi và xuất. Căn cứ vẫn ghi được, bật lại không chấp nhận token xem trước cũ. |
| 7.37 | Vào Báo cáo → Giá trị dịch vụ, chọn kỳ và Tải Excel. Kiểm Tổng quan, Từng lần và Nhân viên. | 5 lần, 4 có giá, 1 thiếu, 200.000 đã xác định và 80.000 chưa phân bổ. Workbook có 7 trang, tổng đầu khớp. Mẫu 96 dòng có trang sau 16 dòng. |
| 7.38 | Bảng giá → xem trước điền thiếu, Hủy, xác nhận lại, sửa giá kèm lý do, đối chiếu lịch sử. | Hủy giữ 200.000. Điền thiếu tăng lên 270.000, giữ đúng giá 0. Hai lần 80.000 sửa thành 70.000 đưa tổng về 250.000. Mỗi kỳ giao nhau có 3 thay đổi và chênh +50.000. |

Tải từ trình duyệt chỉ giao tệp. Giả chứng cứ bị từ chối 403. Kiểm xác thực biên nhận bằng unit test, kiểm khóa bản lưu và gỡ đúng một kỳ ở repository PostgreSQL. Chưa nghiệm thu đầu nhận thật có chữ ký. Không tự định giá các lượt lịch sử trước khi có sổ giá. Sửa giờ qua mốc được kiểm từ cổng cập nhật căn cứ sau đính chính đến thao tác xác nhận trên Chrome, chưa diễn toàn bộ bước sửa phiếu từ màn hình điều trị.

## Kiểm thử và hiệu năng

- `npm test` đạt 656/656. `npm run lint`, kiểm ranh giới, `npm run typecheck` và dựng web đạt. [Tích hợp web](../../../tests/integration/oc07-web-access.test.ts) 59/59 và chạy chọn lại POS-13/29 có kiểm trực tiếp sổ giá. Cài mới, nâng cấp, hoàn tác qua [schema-check](../../../scripts/oc07-schema-check.mjs) với 43 migration, 60 bảng.
- Sau khi dựng web, chạy `node scripts/oc07-service-values.mjs` cùng môi trường PostgreSQL 18 thử của dự án, DB clinicflow_test tại loopback, có hai extension và Chrome. Script tạo và dọn schema riêng. Ảnh tại `CLINICFLOW_SHOTS` hoặc `tmp/oc07-prices`. Kiểm luồng ở 1440 × 900, 1024 × 768, 390 × 844 và 320 × 680 có giảm chuyển động. Kích thước nhỏ là giả lập.
- Lần đo thăm dò với 30.000 dòng giả bổ sung trong giao dịch hoàn tác, ghi 1.853 ms, tổng chỉ mục bảng 4.440.064 byte. EXPLAIN ANALYZE BUFFERS với cùng bộ lọc và tắt rồi bật đường dùng chỉ mục cho kết quả cùng số dòng. Theo ngày 6 dòng, quét 7.521 khối xuống 5 khối, 6,365 xuống 0,068 ms. Theo dịch vụ và giờ 3 dòng, 7.521 xuống 6 khối, 3,671 xuống 0,019 ms. Khối gồm cache hit và read. Không coi là SLA hoặc kết quả cho toàn báo cáo.
- Tiếp theo đối chiếu hai trạm khi trễ thông báo, giá máy và tệp kỳ tại 6.18, 6.21, 8.17. Cần xác nhận bảng giá và cấu hình pha được duyệt tại cơ sở trước khi dùng thật.
