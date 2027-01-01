# OC-07 · 8.8 và 8.24 · Kiểm đoạn nối WAL và dữ liệu tải về

01/01/2027 · Bản làm việc sau [2f0a351](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/2f0a35134c80910b8be24ba406ce0ad799c3825c). Phạm vi theo [1.10A và G3](../oc07-gates-local.md), [LAN-05-S6/S7 và LAN-06-S1](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md). Dữ liệu giả, PostgreSQL 18 trên loopback, [kho mô phỏng Graph](../../../scripts/demo/onedrive-fixture.mjs). Không dùng tài khoản Microsoft 365, dữ liệu phòng khám, VPS hay Transport.

## Các lỗi tái hiện được

| Kịch bản | Trước sửa | Sau sửa |
| --- | --- | --- |
| Gửi nối khi đoạn WAL cuối trên kho bị mất, sai một byte hoặc ngắt đọc | Có thể công bố chỉ mục mới dù chưa đọc được đoạn nối trên kho | Đọc lại đoạn nối và so với bản nguồn đã đối chiếu. Ba ca đều dừng trước khi ghi khối mới. Biên nhận trước giữ nguyên. |
| Bản nền đầu tiên bị thay đổi khi đang tải đoạn WAL cuối | Tệp đã được kiểm quá sớm, thao tác nhận vẫn báo thành công | Đọc lại trên đĩa sau khi đã tải đủ. Chặn với `ARCHIVE_DAMAGED`, dọn riêng thư mục tạm của lần nhận lỗi. |
| Biên nhận của đoạn WAL trước bị đổi trong lúc tải | Thư mục vẫn được công bố | So cả định danh, dấu dữ liệu nguồn và manifest với chỉ mục đã ghim. Chặn với `WAL_MISMATCH`. |

[Kiểm khi gửi](../../../scripts/web/onedrive.mjs#L244) giữ nguyên chi phí truy cập kho khi không có tệp mới, chỉ đọc chỉ mục. Khi nối, đọc thêm một đoạn WAL cũ. Những đoạn cũ hơn vẫn cần kiểm toàn bộ định kỳ. Khi mất một khối, chạy lại kiểm toàn bộ từ nguồn đủ và đúng chỉ ghi bù một khối, lấy lại đúng biên nhận và đối chiếu thành công. Không tự ghi đè khối hỏng. Xem [hướng dẫn xử lý](oc07-onedrive.md#gửi-bổ-sung-và-kiểm-ổ-nhận-sau-mốc-60a7d85).

[Kiểm khi nhận](../../../scripts/web/onedrive.mjs#L383) chặn chỉ mục lẫn kỳ phục hồi trước khi tải khối hoặc tạo thư mục tạm. Sau tải, kiểm một lượt dữ liệu trên đĩa trước khi đổi tên thư mục thành `snapshot`. Không phát sinh lượt tải thứ hai. Việc kiểm tệp mã hóa chưa chứng minh phục hồi thành công.

## Phép đo cục bộ

- [Kịch bản lỗi](../../../scripts/web/check-onedrive.mjs) đạt 22/22. Tái hiện ba lỗi gửi và hai lỗi nhận trước từng bản sửa, bổ sung hai ca kiểm lẫn kỳ và gửi bù một khối. Các lỗi nhóm cha trong log trước sửa không tính thành ca độc lập.
- [Diễn tập PostgreSQL](../../../scripts/oc07-restore-drill.mjs#L552) kiểm chạy bù trùng 00:00, tác vụ bận, thiếu chỗ và lỗi trước công bố. Tạo ba bản nền, giữ ngày 02 và 03. Ngày 02 giữ nguyên từng byte. Nâng cấp lại từ 26 lên 62 bảng sau khi từ chối bản lỗi.
- Kho giả có 14 đoạn WAL sau khi thêm 4 đoạn. Lượng đọc khi gửi bổ sung là 83.940.288 byte, kiểm toàn bộ là 349.293.624 byte. Đọc ít hơn 75,97% so với kiểm toàn bộ trên cùng dữ liệu. Đây là lượng tải về trong bài thử, không phải mức tiết kiệm tổng băng thông. Ước tính 349.569.024 byte để nhận dữ liệu mã hóa, chưa gồm giải mã và chạy PostgreSQL.
- Mỗi bản nền qua `pg_verifybackup`, mở chỉ đọc và đối chiếu đúng dữ liệu của mốc tương ứng trên 62 bảng, gồm 10 người bệnh, 10 lượt, 7 chỉ định. Lần đầu mất 9,943 giây, lần sau 9,703 giây. Thời gian từ lúc bắt đầu ghi thử đến khi lưu đoạn WAL là 5,635 giây với `archive_timeout` đặt 5 giây cho diễn tập.
- Khôi phục tại hai thời điểm trước giao dịch cuối bằng 6 và 3 đoạn WAL, lần lượt mất 10,005 và 9,372 giây. Cả hai đều loại đúng giao dịch về sau và bị chặn khi thử mở vận hành. Bản phục hồi đến mốc cuối khớp nguồn đã khóa ghi trên 62 bảng. Từ lần phục hồi cuối đến hết OPS-05 và đăng ký lại trạm mất 12,085 giây trong môi trường này.
- Khi phục hồi hai bản nền, mức tăng dung lượng lớn nhất quan sát được lần lượt là 113.860.608 và 114.417.664 byte. Khi phục hồi theo thời điểm và kiểm mốc cuối, mức tăng lớn nhất trong 292 mẫu là 609.419.264 byte. Đây là chênh lệch dung lượng ổ đĩa theo mẫu. Dung lượng cần cấp thực tế có thể cao hơn.

## Kiểm lại và giới hạn

- `npm run test:web-onedrive` dựng web, chạy 21 kiểm tra kho và diễn tập phục hồi PostgreSQL nêu trên. Sau khi thêm ca gửi bù, chạy riêng `node --test --test-timeout=30000 scripts/web/check-onedrive.mjs` đạt 22/22.
- Vitest qua 7/7 ca trong 5 tệp `oc07-midnight-backup`, `restore-review`, `recovery-closeout`, `recovery` và `archive` trên CSDL tạm. Bao gồm chạy bù qua nửa đêm, quyền kiểm tra sau khôi phục và từ chối mở vận hành khi dữ liệu đối chiếu đã cũ. Chưa chạy lại toàn bộ G5 trong đợt này.
- Giữ mở 8.8 và 8.24. Cần ổ thử Microsoft 365 của tổ chức, khóa phục hồi giữ riêng và máy đích độc lập. Cần đo hạn mức, mất mạng, dung lượng và thời gian thực tế với dữ liệu thử có quy mô tương ứng. Chưa dùng các số trên để kết luận đạt RPO/RTO hoặc chốt cấu hình máy.
