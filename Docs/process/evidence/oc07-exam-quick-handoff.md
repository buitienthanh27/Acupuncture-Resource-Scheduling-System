# OC-07 · Bàn khám, chọn người nhận và yêu cầu từ phiên cũ

30/12/2026 · Bản local sau [ec83942](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/ec839422a6a5b8ac06c7e5dfd1f0826fa2f670ea) · Chrome 159.0.8154.113 · CSDL giả tách biệt trên máy thử, không đụng dữ liệu thực tế.

## Thao tác tại quầy

| Màn hình | Cách làm và quyền | Kết quả đã kiểm |
|---|---|---|
| Bàn khám · 7.12, 7.13 | Bác sĩ chọn lượt được giao, bấm Bắt đầu khám khi đủ điều kiện. | Máy tính đưa con trỏ đến nhận định cho lượt mới sau đồng bộ. Không tự đặt lại khi quay lại nháp, có việc cần kiểm sau đo hay trên thiết bị cảm ứng. |
| Chọn mẫu · 7.43 | Chọn mẫu đúng nhóm hoặc chọn gói. Khi có gợi ý, bác sĩ vẫn chọn mã. | Tới ô số buổi còn sửa được. Enter với số buổi hợp lệ tới căn cứ, bỏ qua khi bộ gõ đang ghép chữ. Không tự nhập căn cứ, không tự ký. Escape ở màn kiểm ký giữ nhận định, không tạo chỉ định. |
| Kết thúc và giao · POS-05, POS-15 | Người có quyền chọn hình thức, chọn người nhận, nhập căn cứ và kiểm trước khi xác nhận. | Từ một tới ba người đủ quyền được hiển thị trực tiếp. Từ bốn người dùng danh sách tìm không dấu. Không chọn sẵn, không nhận thay. Nếu đã có căn cứ thì giữ nguyên. Không tự ghi ra viện. |
| Hệ thống · Nháp qua Hồ sơ · 4.35, 6.18, 7.40 | Quản lý kiểm tác động, xác nhận một lần. | Kiểm đồng thời hai yêu cầu cũ giảm từ 2 đến 1 rồi 0, hai bác sĩ ký đúng phần được giao. Tắt thì yêu cầu mới từ bản cũ không được ghi. |

## Đo tại Bàn khám trong ca đủ sáu vị trí · 8.14

Đếm bấm/chạm và nhập/chọn giống [lần trước](oc07-uat-six-records.md). Tách đăng nhập, kiểm lịch sử sau khi ghi ra viện, chụp ảnh và thời gian chờ. Một lần điền trường được tính một thao tác, không đếm từng phím gõ. Dùng chuột để vào căn cứ trong phép đo, thử Enter và Escape riêng. Mỗi ca gồm cả phần ký ban đầu lẫn quyết định kết thúc đợt, không chỉ màn kê chỉ định.

| Ca | Bàn khám | Bấm | Nhập/chọn | ms Bàn khám | Toàn ca | ms toàn ca |
|---|---:|---:|---:|---:|---:|---:|
| Mẫu trước | 20 | 15 | 5 | 2288 | 43 | 6007 |
| Mẫu sau | 16 | 11 | 5 | 1738 | 39 | 5579 |
| Hai thủ thuật trước | 24 | 19 | 5 | 3025 | 49 | 7467 |
| Hai thủ thuật sau | 20 | 15 | 5 | 2541 | 45 | 7838 |

So sánh riêng từng cặp, cùng dữ liệu giả và đường nhập tương ứng. Số đo trước của ca hai thủ thuật lấy từ báo cáo sáu vị trí. Bản trước có cửa sổ, bản kiểm cuối chạy Chrome nền. Các phép đo chồng thời gian với hồi quy khác. Thời gian tính bằng ms là tổng các bước active của tự động hóa, không dùng để kết luận nhanh hơn tại phòng khám. Cả hai lượt sau đều có một buổi, một chỉ định, một lần ghi ra viện và giường READY sau xác nhận sạch. Kiểm riêng thứ tự Cứu rồi Xoa bóp, đệm và vệ sinh. Dữ liệu một phút chỉ để kiểm đồng hồ.

Trong bốn lần bấm giảm được, một lần đến từ việc chờ con trỏ tự vào ô nhận định sau đồng bộ. Khi bấm vào ô ngay lúc nó hiện ra, hai lần chạy trung gian lần lượt ghi nhận 17 và 21 thao tác. Thời gian thao tác loại phần chờ đặt con trỏ. Bản duyệt trên máy có 69 mục và 126 ảnh thật từ dữ liệu giả, gồm ảnh đối chiếu và hai ca sáu vị trí. Đã kiểm việc mở ảnh, điều hướng và thu phóng báo cáo ở 1440 × 900, 1024 × 768, 390 × 844 và 320 × 680. Số lượng cỡ ảnh có thể khác nhau theo từng mục.

## Kiểm đồng thời và quyền

- 4.35, 6.18, 7.40, POS-24-S1. Tạm giữ yêu cầu POST thật của bác sĩ ở trình duyệt. Trong lúc đó một phiên quản lý khác lưu cấu hình tắt Nháp qua Hồ sơ. Cho yêu cầu đã đóng gói theo bản cũ đi tiếp. Backend trả 409 STALE_REVISION, số nháp chờ vẫn 0, không có dòng nháp hoặc chỉ định mới cho lượt đó. Phiên bản khám không đổi, nhận định còn nguyên sau khi chọn lại danh mục. Bộ test cũ kiểm từ chối khi số yêu cầu thực tế khác lúc xem và hai việc trước đó vẫn được làm nốt. Phần giá và phân bổ vẫn hoãn.
- 7.17, 7.18 và 8.14. Dùng bốn người đủ quyền kiểm trường tìm không dấu, Escape và Enter. Dùng ba người kiểm chọn trực tiếp, hủy xác nhận, giữ căn cứ. Khóa tạm đúng người nhận trong CSDL thử khi modal đang mở và chưa báo SSE. Máy chủ trả 409 RECIPIENT_UNAVAILABLE. Dữ liệu đợt và giấy gốc giữ nguyên, không tự thay người. Chọn lại người đủ quyền rồi ghi đúng một giấy, một phân công, chưa ra viện. Khi danh sách thay đổi ngay trên màn hình, phạm vi xác nhận cũng đổi.
- Kết thúc sớm, chuyển viện, bảo lưu, đính chính giấy, giao lại, trả bổ sung, hai pha trên một giường, chạy tuần tự, đổi bác sĩ, mất kết nối và trả bàn thiếu dữ kiện đã kiểm lại. Tranh chấp phân giường phải có STALE_REVISION, chỉ một giường cho lượt và cảnh báo **Phương án đã đổi** có nút **Xem lại**.

## Chạy lại và đọc kết quả

Sau khi dựng web, dùng `node --env-file=.env scripts/oc07-visit-timing.mjs` với từng tham số `--quick`, `--multi`, `--picker` hoặc `--quick --exam-only`. Thêm `--headed` khi cần quan sát. Mỗi lần dùng thư mục CLINICFLOW_SHOTS riêng. Ca chỉ kiểm giao diện có layoutOnly, không tổng hợp số thao tác như ca hoàn chỉnh.

Chạy riêng `node --env-file=.env scripts/oc07-clinical-smoke.mjs` không cờ và với từng nhóm cờ dưới đây.

- `--book-draft --draft-switch-race`, `--book-draft --switch-drafts`
- `--paper-closure --recipient-guard`, `--paper-closure`, `--record-check`
- `--recovery`, `--draft-handoff`, `--sequential`

Trong lúc thử, đã sửa truy vấn kiểm nháp dùng visit_id, đồng bộ bài test chờ đúng kiểu bộ chọn sau khi mở đợt, đổi điều kiện tìm cảnh báo tranh chấp theo nhãn thực tế. Đã chạy lại các ca này đạt. Hai cửa sổ Chrome bị đóng giữa thời gian chờ của một đợt đo lại, loại hai kết quả dở dang và chạy lại bằng Chrome nền. Không thay thời gian chờ hoặc bỏ kiểm CSDL để đạt.

## Căn cứ

[Bản trích 7, 01:15–03:30](../../requirements/oc07-2026-12-22/7.md) về bệnh chính, bệnh kèm và tái dùng thông tin. [Bản trích 5, 25:00–26:40, 52:35–53:50](../../requirements/oc07-2026-12-22/5.md) về bác sĩ chỉ định, phối hợp người nhập và giảm gõ lại. Đối chiếu [Luật Khám bệnh, chữa bệnh](https://vanban.chinhphu.vn/?classid=0&docid=220829&pageid=27160) và [tài liệu kỹ thuật YHCT của Bộ Y tế](https://ydct.moh.gov.vn/static/files/uploads/d01f9a27a150dd744baf023670052fe32fd2a04e7d657198c6fd790605154dfb.pdf#page=1) để giữ ranh giới chuyên môn. Ngưỡng ba người và điều hướng bàn phím là lựa chọn giao diện local. Giữ quyền, API và chỉ định của bác sĩ. Chưa nghiệm thu ở cơ sở hoặc ký thay G2, chưa kiểm phát hành G5 toàn bộ trên phiên bản mới.

## Kết quả local

Đã qua build, lint, kiểm ranh giới import, kiểu, 600/600 kiểm thử ứng dụng và 182/182 kiểm tích hợp PostgreSQL. Bản dựng mới có SHA-256 `0637a4a3f9719d8280cb30a4d8b301c04c7f1d5d504eee1997160e084c3c80ae`. Ca mẫu trước dùng `31f77830f8aa468b75c2ad502d9e8d33c1ae4df72dd289e03c5035a232187b8b`. Ca hai thủ thuật trước dùng `060fef8299aeb189fa8411e82e53dfcaed90530de10ee336dffecaf8715a9d95`.
