# OC-07 · Bàn khám và nhiều quầy

28/12/2026 · Chrome 159 trên Windows, PostgreSQL thử từng schema, dữ liệu giả. Mốc 990ae19 trước khi thực hiện đợt này. Không có thay đổi API, quyền hay thuật toán phân công.

## POS-25-S2 · Khám đầu

Vào Bàn khám, bắt đầu lượt đã giao, nhập nhận định. Khi phần liệu trình trống, chọn nhóm và áp dụng mẫu còn hiệu lực. Tối đa hai mẫu dùng nút trực tiếp. Nhiều hơn dùng bộ chọn tìm không dấu. Bác sĩ chọn mã riêng, có thể chọn mã khác, điều chỉnh thủ thuật và số buổi, nhập căn cứ rồi xem lại trước khi ký. Không chọn thay mã ngay cả khi mẫu chỉ gợi ý một mã. Không đề nghị thay nhanh khi đã có gói, nhóm hoặc số buổi. Khi mẫu hay quyền đổi, kiểm lại dữ liệu.

So sánh hai đường trên cùng cấu hình mẫu thử Cổ v1, một thủ thuật, sửa 10 thành 1 buổi, mã DEMO-01, cùng sáu vị trí. Kiểm PostgreSQL đúng nhóm, phiên bản, mã, một lần điều trị và một lần ghi ra viện. Mỗi lần bấm, chạm, chọn giá trị gốc hoặc điền trọn trường tính một thao tác. Bấm đặt con trỏ tính riêng. Không cộng đăng nhập, chờ đồng hồ, ảnh hay tra lại lịch sử.

| Đo trên Chrome | Chọn lần lượt | Chọn nhanh |
|---|---:|---:|
| Nhóm, mã và áp dụng mẫu | 5 | 2 |
| Mở lượt đến ký | 15 · 0,82 s | 12 · 0,87 s |
| Bàn khám kể cả kết thúc đợt | 23 · 1,26 s | 20 · 1,23 s |
| Sáu vị trí | 46 · 4,19 s | 43 · 4,29 s |

Một lần đo hoàn tất mỗi đường, có tác vụ khác chạy trên máy. Kết luận giảm ba thao tác. Chưa xác định tốc độ của người dùng. Kiểm thêm tìm mẫu Lưng bằng “lung”, Enter, Escape, trả focus và chạm ở 1440×900, 1024×768, 390×844, 320×680 với giảm chuyển động. Cảm ứng mô phỏng.

## POS-27-S1, POS-02-S1 và POS-28-S6 · Cạnh tranh

Hai tài khoản riêng trên Chrome cùng đến bước xác nhận. Playwright giữ yêu cầu cho đến khi cả hai đã gửi rồi chuyển tiếp đến API thật. Không giả lập phản hồi.

- Tiếp nhận tìm hai người cùng họ tên và ngày sinh, Enter không nhận thay. Cả hai quầy chọn RE-002 và đối chiếu sổ. Cùng trả HTTP 200, một RECORDED và một ACTIVE_VISIT mở lại lượt. PostgreSQL chỉ có một lượt mới với một chỉ định dùng lại, đúng người tạo, không phát sinh khám đầu. RE-001 giữ nguyên. Mỗi quầy chỉ thấy thông tin theo quyền.
- Hai Điều phối cùng xác nhận G01 trong 24 lượt đã đo cùng cần Xoa bóp, một KTV nhận việc và một giường hoạt động. Một 200 và một 409 STALE_REVISION. Đúng WAIT-01 giữ G01, còn 23 chờ. Một bản PLANNED, một ACTUAL cùng phiên và giường. Không tự bắt đầu. Đây là biến thể một giường của POS-28-S6, không thay thế kiểm nhiều giường và gửi lặp.

## Chạy lại

Trên CSDL thử loopback của dự án, chạy `npm run web:build` rồi dùng `node --env-file=.env scripts/oc07-visit-timing.mjs --headed` thêm lần lượt `--standard`, `--quick`, `--picker`. Với `node --env-file=.env scripts/oc07-desk-contention.mjs --headed` thêm `--beds` hoặc `--namesakes`. Dùng thư mục CLINICFLOW_SHOTS riêng cho từng lần. Kết quả HTML và CSV ngoài Git tại `tmp/ClinicFlow-OC07-Ban-kham-da-quay.*`.

Đạt 567 test đơn vị, HTTP và frontend, 55 test tích hợp oc07-web-access và scheduling-overrun. Đã chạy smoke template-scope, unbundled-order, workspace-ux và book-draft. Chưa nghiệm thu trên điện thoại thật hoặc VPS.

Theo [bản trích 6 · 08:50–10:00 và 10:55–12:20](../../requirements/oc07-2026-12-22/6.md) và [bản trích 7 · 03:30–07:55](../../requirements/oc07-2026-12-22/7.md). Tham chiếu [Luật Khám bệnh, chữa bệnh, Điều 69](https://vanban.chinhphu.vn/?classid=0&docid=220829&pageid=27160) về hồ sơ. Cách chọn mẫu và đếm thao tác là lựa chọn phần mềm của phòng khám.
