# OC-07 · 8.13 và 8.25 · Hai trạm khi mất phản hồi và đổi phân công

01/01/2027 · Mã ứng dụng [683ff5a](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/683ff5ad53dfe776db6b546d7da5e016d8a0ed72) cùng kiểm thử bổ sung trong bản làm việc. Dữ liệu giả, PostgreSQL 18 tạm trên 127.0.0.1, schema riêng mỗi lần thử. Chrome 159, mô phỏng Pixel 7 bằng Chromium và iPhone 15 bằng WebKit. Chỉ dùng chứng thư thử khi kiểm trạm HTTPS. Không dùng VPS, Transport hoặc hồ sơ thật.

## 8.13 · Tiếp nhận, mất mạng và đối chiếu

- **LAN-04-S1.** Hai tài khoản Tiếp nhận xem hai người trùng tên và ngày sinh. Enter không tự chọn. Cả hai chọn RE-002 và xác nhận theo sổ trước khi thả hai yêu cầu. Kiểm cả có và mất phản hồi ở cả hai quầy. Kết quả luôn có một lượt mới, hai quầy cùng nhận một mã lượt. Một quầy được ghi, quầy còn lại mở lượt có sẵn. RE-001 không có lượt mới. Không sinh cuộc khám.
- **Nhật ký.** Hai lệnh kiểm nhận có hai người thao tác khác nhau. Chỉ người tạo lượt có một sự kiện dùng lại chỉ định. Khi cắt cả hai phản hồi thành công, mỗi quầy bấm “Đối chiếu kết quả lệnh vừa gửi”. Nội dung, khóa lệnh và biên nhận khớp từng quầy. Giao diện không tự gửi lại. Gửi lại chủ động bằng API trả về cùng biên nhận. Đổi phiên bản chỉ định với cùng khóa bị từ chối 409.
- **LAN-04-S2.** KTV A xin nghỉ và đã gửi hoàn tất CF7-04. Giữ lệnh trên đường truyền, Điều phối bàn giao cho B rồi thả lệnh của A. A nhận 404. Cắt phản hồi 200 của B sau khi ghi. B thấy cảnh báo, chọn “Tải lại”, chỉ đọc đúng công đoạn đã xong và chờ trả giường. Lệnh gốc gửi lại trả cùng biên nhận, đổi lý do với khóa cũ bị từ chối 409. So trước và sau thử lại, các đoạn thực hiện, kết thúc, phiên bản buổi, số buổi đã tính và giường giữ nguyên. Một dòng giá trị thủ thuật và một nhật ký hoàn tất của B.
- **LAN-04-S3.** Ngắt trước khi ghi, ngắt sau commit, nối lại ngay, trạm khác nhận việc trong lúc mất mạng, thu hồi chứng thư khi đang mở xác nhận. Trạm mất mạng ẩn dữ liệu, nối lại đọc trạng thái mới hoặc bị chặn 403, không tự phát lệnh cũ. Hướng dẫn hoàn tất một lần. Nháp phân tay phải tính lại, nháp bác sĩ phải chọn lại cặp. Đổi phiên không nhận nháp của người trước.

## 8.25 · Điều phối

| Tình huống | Đã kiểm |
| --- | --- |
| LAN-04-S6 · Hai quầy cùng phân | Một quầy lấy một giường bằng tay hoặc duyệt riêng. Quầy còn lại bị từ chối cả nhóm cũ hai lần. Chỉ sau khi xem lại và xác nhận mới giữ thêm hai lượt. Hai dự kiến chưa giữ, lịch khám giữ nguyên. |
| LAN-04-S7 · Thu hồi quyền giữa lệnh | A mất quyền trước khi lệnh tới máy chủ, nhận 401. B đổi chế độ thành công và gửi lặp nhận cùng kết quả. Chỉ một nhật ký đổi chế độ. Sau đăng nhập lại A chỉ xem. |
| Lịch và tải giả | Tám ca lịch chung đạt. Với 24 người tranh G01 chỉ WAIT-01 được giữ. Với 50 người tranh 9 giường, một quầy thành công, một quầy nhận 409. Khi chín KTV đã bắt đầu, 41 người còn chờ. Ước tính cho chín lượt kế tiếp không tạo giữ chỗ. |
| POS-19-S5 · Bác sĩ trực tiếp | Lúc bác sĩ bận, gợi ý, phân tay và Auto đều chặn giao Kéo cho KTV. Khi đủ điều kiện chỉ đúng bác sĩ thực hiện, không tạo thêm cuộc khám. Ca 10 lượt kiểm thêm khe 22 phút và hai lần tăng ca. |
| POS-29-S10/S12/S13 · Đổi người, quy tắc, giờ | Ngừng cặp ở Danh mục hoặc thay người giám sát khi máy đang chạy chặn cả lệnh chèn cũ và lần thử lại khi chưa đủ điều kiện. Lịch sử khám, giờ chạy máy, giường thật còn nguyên. Kiểm thêm bằng Vitest khi phải tách người, xếp tuần tự, tạm dừng và đổi người. |

Ca 10 lượt ban đầu dừng khi đổi từ 768 sang 390 px. Kịch bản thử bấm lại CF7-07 đã chọn, nên mở chi tiết. Sửa kịch bản kiểm cả chọn lần đầu, đúng mã trên nút phân tay, bấm lại mở đúng chi tiết, Escape rồi đổi nhóm trước cỡ tiếp theo. Chạy lại đạt ở 768, 390 và 320 px. Không sửa giao diện hoặc nghiệp vụ. Chín giường đều nhìn thấy ở 1024×768, 1366×768, 1440×900 và 1920×1080 trong ca đông.

## Kiểm lại

20 cấu hình chạy đạt sau khi sửa bài thử, mỗi cấu hình chỉ tính một lần. Dựng bằng `npm run web:build`. Dùng [PostgreSQL tạm](../../../scripts/demo/trial-database.mjs) và thiết lập biến môi trường cho `clinicflow_test` riêng trên loopback. Mỗi tham số sau dấu phẩy là một lần chạy riêng trong thư mục `scripts`. Đặt `CLINICFLOW_SHOTS` riêng theo từng ca. Thêm `--headed` để xem thao tác trong các kịch bản hỗ trợ cửa sổ.

| Kịch bản | Tham số đã chạy |
| --- | --- |
| [oc07-desk-contention.mjs](../../../scripts/oc07-desk-contention.mjs) | `--namesakes`, `--namesakes --drop-replies`, không tham số, `--surge --waiting=50` |
| [oc07-station-smoke.mjs](../../../scripts/oc07-station-smoke.mjs) | `--disconnect --rights --renew`, `--disconnect --mobile=android`, `--disconnect --mobile=ios` |
| [oc07-team-smoke.mjs](../../../scripts/oc07-team-smoke.mjs) | `--one-bed`, `--single`, `--examining`, `--dispatch`, `--manual`, `--leave-race`, [`--leave-race --drop-replies`](../../../scripts/demo/complete-after-handoff.mjs) |
| [oc07-clinical-smoke.mjs](../../../scripts/oc07-clinical-smoke.mjs) | `--insert-rule-ui`, `--insert-rule`, `--insert-handoff`, `--sequential` |
| [oc07-shared-calendar.mjs](../../../scripts/oc07-shared-calendar.mjs) và [system-reconnect-smoke.mjs](../../../scripts/system-reconnect-smoke.mjs) | Mỗi tệp chạy riêng, không tham số |

Vitest 93/93, gồm `oc07-web-access`, `oc07-session-reconnect`, `oc07-intake-result`, `execution`, `oc07-overlap`, `oc07-dispatch-limits`. Không chạy lại toàn bộ G5. Bộ 28 ảnh cục bộ trong `tmp/oc07-813-825/ClinicFlow-OC07-813-825.html` không đưa vào Git.

## Căn cứ và phần còn mở

[Bản trích 1, 00:00–00:40](../../requirements/oc07-2026-12-22/1.md) mô tả hàng chờ liên trạm. [Bản trích 6, 00:00–03:25](../../requirements/oc07-2026-12-22/6.md) mô tả giường và người thực hiện. Điều kiện Kéo theo POS-19-S5 do phòng khám chốt. Đối chiếu phạm vi bảo mật và sử dụng thông tin tại [Điều 69 Luật Khám bệnh, chữa bệnh](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/3/26-vbhn-vpqh.pdf#page=42). Kịch bản kỹ thuật theo [LAN-04](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/clinic-lan-runtime/spec.md) và [POS-19, POS-29](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md).

Giữ mở 8.13 và 8.25 theo [phạm vi nghiệm thu](oc07-42-local.md). Cần diễn lại bằng hai thiết bị có chứng thư riêng, hai đường mạng tại cơ sở và dữ liệu giả. Ngắt mạng từng máy trước và sau ghi, đối chiếu hai màn hình, phiên bản, số lượt, lịch và nhật ký ngay sau khi nối lại. Kết quả local chưa chứng minh tình trạng đường truyền hoặc tải thực tại phòng khám.
