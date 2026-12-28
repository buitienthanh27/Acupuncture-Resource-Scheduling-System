# OC-07 · 7.54 · Tóm tắt lượt cho sáu vị trí

Phương án B · POS-27-S9, POS-01-S1/S2, POS-27-S7, POS-28-S1 · kiểm trên web local bằng dữ liệu giả. Không thay đổi chức năng ghi hay chính sách chuyên môn.

## Chủ dự án kiểm tra

**Bản mới của Tiếp nhận** · Mở `tmp/ClinicFlow-Tiep-nhan-can-doi.html` để xem 20 ảnh Chrome thay cho ảnh 01–05 của bộ cũ. Chọn **Bệnh nhân → Tiếp nhận**, tìm CF7-01 trong dữ liệu thử và chọn **Mở hồ sơ**. Ở 1440 × 900, mỗi khung rộng 684 px, cao 702 px. Khi danh sách dài, cuộn riêng mà vẫn nhìn thấy tên bệnh nhân đang chọn. Cột danh sách giữ tối thiểu 540 px khi chia đôi không đủ chỗ. Từ 900 px trở xuống hồ sơ nằm trên danh sách. Không thay đổi hộp thoại ở năm vị trí còn lại.

Đã chạy lại `web-access-smoke.mjs` và `oc07-clinical-smoke.mjs --summary --sequential` trên Chrome có cửa sổ với PostgreSQL thử cô lập. Kiểm 1 và 25 kết quả ở độ rộng 1920, 1440, 1366, 1024, 901, 768, 390, 320 px. Hai khung cùng mép trên và dưới khi đặt cạnh nhau, không tràn ngang. Lượt chuyển từ đang khám sang chờ giường qua SSE. Bộ xem đã kiểm kích thước 20 PNG và chế độ 1:1. Build web, kiểm kiểu, lint, kiến trúc và 558/558 kiểm thử đều đạt. Log và ảnh tại `tmp/ws-ps-aligned*`. Không chạy lại toàn bộ bộ kiểm thử PostgreSQL riêng cho lần căn chỉnh này.

### Bộ ảnh sáu vị trí trước khi chỉnh bố cục Tiếp nhận

Đã kiểm 11 tình huống × 4 cỡ màn hình (1440 × 900, 1024 × 768, 390 × 844, 320 × 680). Bộ xem đã giải mã 44 PNG gốc, kiểm chiều rộng, chiều cao, tên tải, chuyển ảnh và xem 1:1. Ảnh 01–02 ghi cùng người và cùng lượt ở hai thời điểm.

Mở `tmp/ClinicFlow-OC07-ps-review.html`. Đây là ảnh chạy thật trên Chrome với dữ liệu giả. Chọn tình huống và cỡ màn hình. Chọn **Tỉ lệ 1:1** để đọc ảnh gốc. Các lượt trong hai bộ thử độc lập có thể trùng mã người bệnh. Đối chiếu ngày và mã rút gọn của lượt thay vì ghép theo tên.

| Vị trí | Cách mở | Kỳ vọng và kết quả quan sát |
|---|---|---|
| Tiếp nhận | Bệnh nhân → tìm mã → Mở hồ sơ | Với lượt mở, hiện ngay tiến trình. Khi bác sĩ ký, cùng lượt chuyển từ Đang khám sang Chờ giường qua SSE. Mở lượt hoặc nhận theo sổ thu gọn tiến trình để ưu tiên đo. Bấm Tiến trình lượt để mở rộng. Sổ đi thẳng không sinh bước khám. |
| Bàn khám | Chọn lượt được giao → Tiến trình | Hiện bàn và người khám nếu đã phân. Giờ bắt đầu trùng với mốc quầy thấy. Đóng giữ bản chỉ định đang nhập. |
| Điều phối | Xem chi tiết lượt → Tiến trình | Có phương án vẫn chưa hiển thị giờ phân giường nếu chưa có phiên thật. Đóng để tiếp tục giao hướng dẫn. |
| Hướng dẫn | Chọn đồng hồ trên đúng tên trong danh sách | Xem riêng từng người giữa hai lượt. Đang hướng dẫn chưa có giờ hoàn tất. Người cũ mất quyền khi bàn giao. |
| Thực hiện | Chọn việc → đồng hồ cạnh tên | Thấy giường và giờ bắt đầu thực tế. Hai pha giữ nguyên thời điểm bắt đầu và hạn khi mở rồi đóng. |
| Hồ sơ | Chọn hồ sơ được giao → Tiến trình | Sau bàn giao, người nhận thấy hoàn thiện và chờ ghi ra viện, chưa có giờ ra viện. Người cũ không đọc được. |

Trên điện thoại nút Tiến trình thu thành biểu tượng đồng hồ có tên truy cập. Enter mở, Escape đóng hộp thoại và trả focus. Ở quầy, Enter hoặc phím cách trên tiêu đề thu hoặc mở danh sách mốc.

## Phạm vi dữ liệu

- Dùng cùng `PatientSummaryPanel` và phiên web. `GET /api/v1/worklist/:id/summary` nhận ID **công việc**, kiểm READ_DETAIL trong phiên và đọc theo phạm vi PgWorklist tại vị trí hiện hành trong cùng câu lệnh. Đối chiếu lại đối tượng nhận. Không nới quyền bằng mã người bệnh. Công việc ngoài phạm vi và ID không có cùng trả 404. Lỗi tải cho thử lại. Không lưu vào kho bền trình duyệt.
- Mở trực tiếp khi xem hồ sơ có lượt tại Tiếp nhận. Năm vị trí còn lại chỉ đọc khi mở tiến trình. Lượt không còn trong danh sách việc, việc hỗ trợ nhập nháp và mục theo dõi sau khi kết thúc không dùng API này. Xem các ngày cũ qua Lịch sử đến theo quyền cũ.
- Mã sau # là 8 ký tự cuối ID lượt để nhìn nhanh, có thể trùng. Phần mềm dùng ID đầy đủ. Chỉ Tiếp nhận có LOOKUP mới nhận ngày sinh hoặc năm sinh và giới tính từ API này. Không thêm số căn cước, số điện thoại, chỉ số huyết áp, chẩn đoán, giá hoặc ghi chú. Không trả tiến độ đợt cho Hướng dẫn và KTV. Chỉ Điều phối và Bác sĩ có trường bàn và người khám.
- Dùng giờ Việt Nam. Mốc lần lượt lấy từ giờ đến, xác nhận đo, bắt đầu khám, hoàn tất hướng dẫn, tạo phiên phân giường hợp lệ và bắt đầu điều trị. Khi có việc Hồ sơ của lượt, thêm giờ hoàn thiện và ghi ra viện cùng đợt. Không gắn giờ từ lượt khác, phiên hủy hoặc nhập bù. Số buổi là kết quả đã ghi của đợt. Dấu gạch ngang nghĩa là chưa có mốc, không có nghĩa người bệnh vắng mặt.
- Thông tin chỉ để đọc. Không tự đo, xác nhận thay, duyệt, hoàn tất, phân giường hoặc tính thêm buổi. Không dùng giờ kế hoạch hoặc giờ giao hướng dẫn làm giờ thực hiện.

## Đối chiếu

- [Tệp 7](../../requirements/oc07-2026-12-22/7.md) 03:30–05:00 và 11:40–12:20 về lịch sử theo ngày, đo và đón người bệnh. [Tệp 9](../../requirements/oc07-2026-12-22/9.md) 04:20–05:55 và 05:55–07:10 về người hướng dẫn, thời gian người làm và máy chạy.
- [BN06A, BN13A](../../requirements/oc07-patient-review.md), [W4B, W6B](../../requirements/oc07-web-review.md) và D11 giữ nguyên quy tắc dùng sổ, năm sinh chưa rõ, đo, hướng dẫn đích danh và quyền xác nhận hộ.
- [Luật Khám bệnh, chữa bệnh 15/2023/QH15, Điều 10 và Điều 69](https://xaydungchinhsach.chinhphu.vn/toan-van-luat-15-2023-qh15-kham-benh-chua-benh-119231127164453959.htm) là căn cứ bảo mật và giới hạn khai thác. Bố cục, mã rút gọn và cách thu gọn là lựa chọn của dự án. Panel không thay hồ sơ bệnh án.

## Kiểm chứng cục bộ

| Kiểm tra | Bằng chứng |
|---|---|
| `npm run typecheck`, `npm run lint`, `npm run web:build` | Đạt. Vite có cảnh báo chỉ thị use client của thư viện. |
| `npm test` | 558/558 trong 83 tệp. Có kiểm phản hồi trễ, sai ID, sai vị trí, ẩn khi mất việc, quyền đọc, dữ liệu thiếu, luồng không qua khám, dừng và ra viện. |
| `npm run test:pg` | 179/179 trong 57 tệp hồi quy. |
| `node --env-file=.env scripts/bench-visit-summary.mjs` | PostgreSQL thử cô lập, thêm 50.000 hồ sơ, 50.000 lượt cũ và 100.000 việc đã đóng. Đọc chi tiết gốc và có tóm tắt trả cùng dữ liệu nền. Không cấp LOOKUP thì không có identity. |
| `web-access-smoke.mjs`, `oc07-team-smoke.mjs --guidance`, `oc07-clinical-smoke.mjs --summary` | Chạy từ scripts bằng Node với --env-file=.env và --headed. Kiểm phiên đồng thời, quyền, bàn giao, mạng lỗi, tải lại, bàn phím và trình duyệt giả lập cảm ứng. Các log và ảnh tại tmp/ws-ps-*. |

EXPLAIN ANALYZE BUFFERS sau làm ấm trên dữ liệu thử. Truy vấn một việc Tiếp nhận gốc đo 0,038 ms với 6 khối có sẵn, truy vấn có tóm tắt đo 0,203 ms với 24 khối có sẵn. Cả hai không đọc thêm khối đĩa. Dùng khóa chính, chỉ mục khám và phiên theo lượt, guide_jobs_by_visit, record_jobs_by_visit. Không quét tuần tự các bảng lớn đã tạo. Không thêm chỉ mục, migration hay chi phí ghi. Số đo một lần không phải độ trễ toàn trang hoặc cam kết tải tại phòng khám.

Cần duyệt độ dễ đọc của mã tắt và mức thu gọn tại quầy. Chưa đo tiêu chí nhận diện trong ba giây với người dùng thật, chưa nghiệm thu trên thiết bị vật lý và VPS.
