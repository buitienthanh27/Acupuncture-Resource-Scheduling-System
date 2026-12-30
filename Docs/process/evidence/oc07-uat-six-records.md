# OC-07 · Diễn tập sáu vị trí và đối chiếu Hồ sơ

30/12/2026 · Chrome 159.0.8154.113 có cửa sổ · PostgreSQL local cổng 55441 · Dữ liệu giả. Bản nền [7.60 trên main](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/8a060ba34899f0be1f10b074354879fad82d0349). Thay đổi giao diện W9 và phép đo tiếp theo đang ở bản làm việc local.

## Từ tiếp nhận đến ra viện · 8.14

Mỗi ca chạy trong một lược đồ riêng, dùng sáu vị trí đăng nhập tách biệt. Ảnh chụp ứng dụng 1440 × 900 và 390 × 844. Sau khi ghi ra viện, quầy kiểm lại lịch sử. Mỗi ca có đúng một lần ghi ra viện, một chỉ định, xác nhận đã đo, giường về READY sau xác nhận sạch. Bác sĩ kết thúc đợt và giao đích danh. Người nhận Hồ sơ có cả hai quyền hoàn thiện và ghi ra viện.

| Ca thử | Bằng chứng mong đợi và đã kiểm trên CSDL | Ảnh |
|---|---|---:|
| Hai thủ thuật | BN-000001, G01. Một lượt và một buổi. Cứu rồi Xoa bóp theo thứ tự, đủ hai lần thực hiện và không tính hai buổi. | 20 |
| Quầy đông | BN-000001, G07. Lọc đúng một người trong 25 lượt, chỉ người đó được điều trị. Còn 24 lượt chờ, không có phiên điều trị cho 24 người này. | 19 |
| Tái khám | RE-001, G02. Hai lượt, hai buổi trong đợt, vẫn một chỉ định. Tái sử dụng sau đối chiếu sổ, không tạo khám đầu. | 16 |

Mỗi ô dưới đây ghi số thao tác và tổng thời gian Chrome thực thi, tính bằng ms. Bấm hoặc chạm, chọn một giá trị, điền một trường đều tính một thao tác. Không đếm đăng nhập, kiểm lịch sử sau ca, chụp ảnh hoặc chờ đồng hồ. Không mô phỏng tốc độ gõ hay thời gian suy nghĩ của nhân viên.

| Vị trí | Hai thủ thuật | Quầy đông | Tái khám |
|---|---:|---:|---:|
| Tiếp nhận | 6 / 889 | 6 / 1337 | 4 / 839 |
| Bàn khám | 24 / 3025 | 24 / 3260 | 8 / 842 |
| Điều phối | 6 / 664 | 8 / 1478 | 6 / 757 |
| Hướng dẫn | 3 / 653 | 3 / 748 | 3 / 643 |
| KTV | 7 / 2034 | 5 / 1140 | 5 / 1119 |
| Hồ sơ | 3 / 202 | 3 / 340 | 3 / 241 |
| Tổng | 49 / 7467 | 49 / 8303 | 29 / 4441 |

| Ca | Bấm + nhập hoặc chọn | Chờ đồng hồ (ms) | Toàn phiên đo (ms) | SHA-256 bản dựng |
|---|---:|---:|---:|---|
| Hai thủ thuật | 42 + 7 | 236341 | 263162 | `060fef8299aeb189fa8411e82e53dfcaed90530de10ee336dffecaf8715a9d95` |
| Hàng chờ đông | 41 + 8 | 119033 | 146456 | `62262f9cc479d4242cfaf5664f0d52fde149aa4a14fd8d9521c866fba4c7a107` |
| Tái khám theo sổ | 26 + 3 | 118616 | 138242 | `31f77830f8aa468b75c2ad502d9e8d33c1ae4df72dd289e03c5035a232187b8b` |

Đồng hồ thử mỗi thủ thuật khoảng một phút để kiểm việc chờ, chuyển bước và làm sạch. Không dùng các mốc này làm thời lượng chuyên môn. Các ca khác nhau về dữ liệu và bản dựng, không dùng chênh lệch giữa ca để suy ra cải thiện tốc độ. Bàn khám có 24/49 thao tác ở hai ca mới. Ưu tiên tiếp theo là đối chiếu đường chọn mẫu với nhập từng trường trên cùng dữ liệu và cùng quyền, giữ bước kiểm chỉ định và ký.

## Hồ sơ · W9, POS-18-S4/S5, 7.49 và phần thủ công 8.15

Mở **Hồ sơ → người được giao → Sao chép dữ liệu**. Chọn đúng lần thực hiện và ngày. Mỗi trường mới cho phép **Chép và kiểm** khi người dùng có quyền. Đối chiếu bên phần mềm cũ, sau đó xác nhận riêng. Ghi thành công chuyển tiêu điểm tới trường chưa kiểm tiếp theo, quay về trường còn thiếu phía trên nếu cần. Đủ ba trường thì tiêu điểm về tiến độ. Thao tác này tách riêng với ba lần bấm để mở hồ sơ, hoàn thiện và ghi ra viện trong bảng trên.

| Tình huống thử | Kết quả |
|---|---|
| Nhập nhanh với ba trường mới | Mở sẵn chế độ nhanh. Mỗi lần thực hiện có ba biên nhận riêng cho thủ thuật, mã nhân viên, thời gian. Không xác nhận chỉ vì đã chép. |
| Đã nhập tay hoặc chỉ còn trường đính chính | Có chế độ Từng bước. Nếu chỉ còn đính chính thì mở chế độ này để tránh thay clipboard. Đổi riêng nhân viên hay giờ chỉ làm mất hiệu lực biên nhận trường tương ứng. |
| Chép thành công, bị chặn hoặc phản hồi muộn | Mô phỏng thành công trong bộ nhớ và kiểm nhánh bị chặn. Khi bị chặn, tự chọn nội dung để chép tay. Hủy không sinh biên nhận. Đổi chế độ khi đang chờ không bật hộp cũ. |
| Đổi ngày | Chỉ kiểm phần đã chuyển khỏi ngày cũ. Sang ngày mới không mang biên nhận theo. |
| Chỉ xem, bị thu quyền khi bấm xác nhận | Ẩn thao tác ghi khi chỉ xem. Backend trả 403 khi thu quyền, ẩn dữ liệu và không ghi thêm. |
| Đã ghi nhưng mất phản hồi | Kiểm tra lại kết quả trên máy chủ, giữ đúng số biên nhận. |

**Đo riêng** từ lần bấm đầu trong phần nhập ba trường, Chrome 1024 × 768 bị chặn clipboard. [Mốc trước](oc07-transfer-hold.md) có 7 lần bấm kể cả bật tùy chọn, ba hộp xác nhận, ba mẫu 342/298/280 ms. Lần này 6 lần bấm, vẫn ba hộp, 313/323/417 ms. Bớt một thao tác, trung vị tăng từ 298 lên 323 ms. Chưa có bằng chứng nhanh hơn về thời gian. Không đo thao tác chép tay, dán hay xác minh trên phần mềm đích thực. Kiểm hiển thị 320, 360, 390, 1024 và 1440 px. Ảnh trình duyệt ở bốn cỡ, riêng 360 px kiểm kích thước nút.

## Ngoại lệ 9.3 và trạm dùng chung 8.16

- POS-02-S3. Chỉ định trên sổ đổi khi quầy đang mở. Bắt buộc đối chiếu lại, không sinh lượt thứ hai.
- POS-03-S2. Thiếu dữ kiện thì chưa giữ giường. Sau bổ sung vẫn một lần khám và một chỉ định.
- POS-04-S4 và POS-14-S2. Điều phối ghi thay theo báo cáo KTV hoặc trực tiếp xác minh. Chặn sai người, sai bước, thiếu quyền hoặc lý do, sai căn cứ và sai giờ. Phân biệt người nhập và người thực hiện, ghi hai mốc giờ. Gửi lại hoặc KTV xác nhận tiếp không nhân việc, chỉ một nhật ký.
- POS-05-S4. Nếu đính chính trước, chặn lệnh ra viện cũ với 409. Nếu ra viện trước, nhận 200 và vẫn rà phần đính chính. Cả hai thứ tự kết thúc với một lần ra viện và giữ việc kiểm lại, xuất lại.
- LAN-03-S4. Lỗi thu hồi phiên được mô phỏng bằng 503. Giao dịch lỗi hoàn tác cả công đoạn, nhật ký và biên nhận. Mất phản hồi sau commit thì có một lần ghi, người khác không thấy nội dung cũ và phiên ở máy khác vẫn hợp lệ.

## Căn cứ và giới hạn

[Bản trích số 5 ngày 22/12](../../requirements/oc07-2026-12-22/5.md) tại 25:00–26:40, 26:40–28:15, 41:15–43:00, 52:35–53:50, 59:00–60:40 cho nhu cầu thao tác di động, giảm nhập lặp, ghi đúng người và giờ thực tế. W9 quy định đối chiếu thủ công. [Điều 69 Luật Khám bệnh, chữa bệnh](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/12/214-vbhn-vpqh.signed.pdf) là căn cứ rà phạm vi truy cập và bảo mật hồ sơ. Đối chiếu [hướng dẫn kỹ thuật YHCT của Bộ Y tế](https://ydct.moh.gov.vn/static/files/uploads/d01f9a27a150dd744baf023670052fe32fd2a04e7d657198c6fd790605154dfb.pdf#page=1). Số lần bấm là lựa chọn giao diện của phòng khám. Giữ nguyên chỉ định, cách ghi giờ thực tế, phân quyền và API.

Giữ mở 8.14, 8.15, 8.16 và 9.3. Vẫn cần người thật, trạm tại cơ sở và đối chiếu bên nhận. Phần đầu đọc QR đã hoãn. Không ký thay UAT, không áp dụng dữ liệu này cho 9.4. Không triển khai lên VPS hoặc tác động Transport.

## Cách kiểm lại

Dùng bản dựng local và CSDL thử cô lập. Khi chụp ảnh, đặt CLINICFLOW_SHOTS vào thư mục riêng. Bộ ảnh bàn giao có 78 tình huống, 147 PNG, gồm 55 ảnh xuyên suốt và 92 ảnh đối chiếu, ngoại lệ và trạm dùng chung. Không đưa ảnh hoặc dữ liệu phát sinh vào Git.

- `node --env-file=.env scripts/oc07-visit-timing.mjs --multi --headed`, thay `--multi` bằng `--crowded` và `--returning` cho hai ca sau. Đọc measurements.json. Lần đầu tổng hợp từ events, hai lần sau tự kiểm sáu vị trí khác nhau và SHA-256 trước và sau. Lần đầu kiểm mã bản dựng riêng trước khi dựng lại.
- `node --env-file=.env scripts/web-access-smoke.mjs` và `node --env-file=.env scripts/oc07-clinical-smoke.mjs` chạy riêng với các tham số sau.

  - `--recovery`
  - `--proxy-completion`
  - `--proxy-completion --observed`
  - `--record-recheck --record-race`
  - `--record-recheck --record-race --discharge-first`
  - `--shared-exit`
  - `--record-recheck --legacy-entry --quick-entry`
  - `--record-recheck --legacy-entry`
  - `--record-recheck --legacy-entry --midnight`

Đo số lần bấm với `--record-recheck --legacy-entry --measure-entry` ba lần, bỏ CLINICFLOW_SHOTS và --headed. Mỗi lần ghi nhận sự kiện pointerdown thực trong trình duyệt, đo từ lần đầu tới tiến độ 3/3.

Đã qua bản dựng web, lint và ranh giới import, kiểm kiểu, 598/598 kiểm thử ứng dụng, 182/182 kiểm thử tích hợp PostgreSQL và 9/9 kiểm tra quy trình gồm OpenSpec strict, schema, doctor. Đã giải mã 147 ảnh trong báo cáo và kiểm chuyển ảnh, phím mũi tên, tỷ lệ 1:1 cùng bảng số liệu ở 1440, 1024, 390 và 320 px. Đợt này kiểm hồi quy theo phạm vi, không chạy lại trọn bộ 28 bước G5.
