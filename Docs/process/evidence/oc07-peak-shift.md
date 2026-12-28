# OC-07 · Ca đông, sự cố và nhiều trạm

28/12/2026 · Sau mốc Git `00eba14` · Chrome 159 trên Windows, PostgreSQL 18, dữ liệu giả trong schema thử riêng. Đã chạy web có cửa sổ, các kích thước cảm ứng được mô phỏng.

## Kết quả đối chiếu

| Tình huống | Điều kiện phải giữ | Kết quả |
|---|---|---|
| POS-28-S6, LAN-04-S6 | Hai người phân cùng phương án chỉ giữ một nhóm | 36 lượt Xoa bóp đã đo, 9 KTV, 9 giường. Hai lệnh đồng thời trả 200 và 409 STALE_REVISION. 9 giữ, 27 chờ. Không có công đoạn tự chạy. Sau khi từng KTV bắt đầu, đối chiếu 9 liên kết giường, mã bệnh nhân và tài khoản. PostgreSQL có đúng 9 giữ giường và 9 giữ nhân viên trực tiếp đang hiệu lực. |
| POS-29-S1 | Công bố khoảng trống đủ nguồn lực khi có căn cứ | Trước khi phân, 9 lượt ngay, 9 lượt dự kiến, 18 chưa xếp. CANDIDATE_LIMIT nên chưa có kết quả khoảng trống. Sau khi giữ đủ giường, không xếp ngay thêm. Ca riêng ở P02 tìm được 22 phút cho gói cần 17 phút. Khi trạm khác tắt nhận việc thì bỏ đề xuất cũ. Không ghép 45 phút với 2 phút đệm vào 45 phút. |
| POS-04-S2 | A nghỉ trong khi đang làm, B nhận giữ thời gian và giường | Yêu cầu nghỉ cần lý do, 202 chờ bàn giao và không xếp mới cho A. Điều phối ghi lý do, giao B. Lệnh hoàn tất A đã gửi được làm trễ đến sau bàn giao, bị chặn 404. Gửi lại lệnh bàn giao đúng khóa trả cùng kết quả. Hai đoạn thực hiện liên tiếp, cùng bước G01. A chuyển Nghỉ, chỉ B hoàn tất rồi chuyển vệ sinh. |
| POS-04-S3, S5 | Phân biệt nhận báo cáo, tạm dừng và tiếp tục | KTV báo máy, Điều phối nhận. Giữ người, giường và giờ. Chặn lặp, sai lượt, sai quyền. KTV tạm dừng riêng, bác sĩ duyệt, KTV chạy lại. Không dùng lại khoảng chèn cũ. Thử sự cố và thay máy tại API riêng. |
| LAN-04-S2, S3 | Hướng dẫn và Điều phối có cùng kết quả, không ghi trùng | Hai phiên Chrome dùng chứng thư thử khác nhau. Ngắt trước gửi không ghi. Chặn giao thức cũ. Ngắt phản hồi sau ghi, kết nối lại thấy DONE, đúng một FINISH_GUIDE. Không lưu mã thử vào localStorage hoặc sessionStorage. Kiểm thêm thu hồi phiên. |
| POS-14-S1, LAN-03-S4, POS-13-S3 | Máy chung và dừng bảo lưu | Khóa xác nhận cũ, người sau không đọc hoặc gửi lại. Lỗi 503 chủ động ở bước thu hồi làm hoàn tác cả giao dịch. Khi mất phản hồi sau ghi chỉ có một lần hoàn tất. Ca dừng bảo lưu có một WEB_INTERRUPT, phần đã xong giữ nguyên, không cộng buổi, vẫn tính suất ngày, trả giường sau vệ sinh. |

## Giao diện và giới hạn

Ở 1366×768, cảnh báo lịch đổi từng khiến chỉ 6 giường nằm trọn trong vùng nhìn. Sửa CSS tại `features/clinical/Work.module.css` theo chiều cao sơ đồ, thu hàng thông tin khi không có nút. Kiểm cả cạnh trên, cạnh dưới và tràn nội dung của 9 ô ở 1024×768, 1366×768, 1440×900, 1920×1080 trên cả hai quầy. Không sửa API, phân quyền hay thuật toán. Các màn khác có ảnh 1440×900, 1024×768, 390×844 và 320×680.

Mục tiêu mềm 30 phút chưa được chứng minh ở ca 36 người. Cần đo thêm giới hạn tìm kiếm với cơ cấu thủ thuật và tải do cơ sở xác nhận. Chưa kiểm VPS, đứt mạng vật lý, điện thoại hoặc máy điều trị thật. Không đánh dấu thay các mục thực địa 8.13, 8.16. OpenSpec ghi 172/254 mục ở thời điểm thử. Đối chiếu [bản trích 5, 02:30–05:00 và 59:00–60:40](../../requirements/oc07-2026-12-22/5.md), [bản trích 7, 06:35–10:30 và 11:40–12:20](../../requirements/oc07-2026-12-22/7.md) và [Luật Khám bệnh, chữa bệnh, Điều 69](https://vanban.chinhphu.vn/?docid=220829&pageid=27160). Quy mô và cách gây lỗi là kịch bản kiểm thử của dự án.

## Chạy lại

Dùng CSDL loopback `clinicflow_test` riêng của dự án và `npm.cmd run web:build`. Chạy `node --env-file=.env scripts/<tên>.mjs --headed` cùng từng cờ dưới đây. Đặt CLINICFLOW_SHOTS vào thư mục riêng cho từng lần.

- `oc07-desk-contention` với `--surge`, `--beds`, `--namesakes`.
- `oc07-team-smoke` với `--leave-race`, `--handoff`, `--gap-review`.
- `oc07-clinical-smoke` với `--recovery`, `--interrupt-workspace`, `--shared-exit`.
- `oc07-station-smoke` với `--disconnect`.

Đạt build, typecheck, lint và ranh giới import. Vitest đạt 567 test trong tests/unit, tests/http, tests/frontend. Trong tests/integration đạt 80 test của oc07-web-access, catalog-writes, execution-{capacity,handoff,incident,swap,stream,race,pause} và scheduling-{overrun,contention,group,races,replace,events,auto}. Các tệp bàn giao local trong tmp gồm ClinicFlow-OC07-Kiem-thu-ca-dong.html với 175 ảnh và bảng tiến độ CSV. Không đưa ảnh vào Git.
