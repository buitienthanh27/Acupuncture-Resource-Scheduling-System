# OC-07 · Tra cứu hồ sơ và lịch sử bệnh nhân

24/12/2026 · PostgreSQL 18 cục bộ, schema thử riêng. [Thiết kế API](../../architecture/03-backend-lld.md#oc-07--tiếp-nhận-trên-web) · [Đầu việc](../../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md).

## Phạm vi backend

- **3.6 và 4.38**. Qua cổng dữ liệu riêng, quầy tra theo mã, tên, điện thoại, ngày hoặc năm sinh, số căn cước khớp đủ. Chỉ tài khoản có quyền chi tiết mới xem ngày sinh đủ và lịch sử. Bản thử lấy ba ngày đến khác nhau gần nhất theo giờ Việt Nam. Khi mở theo khoảng, giữ từng lượt, người khám và các khoảng thực hiện của từng người, kể cả khi bàn giao. Chưa quyết định giao diện BN09–BN16.
- **4.5**. Xem trước chỉ định đúng người, đúng đợt. Đối chiếu lại khi ghi. Lượt đã mở trả về cho quầy tiếp tục. Sổ thay đổi buộc kiểm lại. Lượt mới cần xác nhận đo riêng, không tự tạo lần khám, cộng buổi hoặc giữ giường.
- **5.28 và 6.24**. Hai tài khoản Tiếp nhận, tạo đồng thời, giữ mã cũ khi nâng cấp, cấp tiếp qua năm, trùng thông tin, hết ca, thay chỉ định, mất phản hồi và thu quyền trước phát lại. Cùng định danh duy nhất chỉ một quầy tạo thành công. Có thể phân biệt hai người chung điện thoại sau đối chiếu phiên bản.
- Mã căn cước tùy chọn. Bản thử giả định 12 chữ số, lưu dạng chuỗi trong bảng riêng, chưa mã hóa riêng cột. Không đưa vào URL, kết quả hay nhật ký. Chỉ cho bổ sung lần đầu theo hành động được cấp rõ. Chưa mở xem đủ số, thay số, ảnh hoặc lưu QR thô. Chưa phát hành hoặc nạp hồ sơ thật.

## Kiểm thử cục bộ

| Lệnh | Kết quả |
|---|---|
| `npm run typecheck`, `npm run lint` | Đạt. Kiến trúc 5 tầng, 3 miền sở hữu, 210 tệp. |
| `npm test` | 428/428 kiểm thử unit, HTTP và frontend, 61 tệp. |
| `npm run test:pg` | 160/160 kiểm thử tích hợp, 57 tệp. Lần đầu 159 đạt do ca tìm “ẫu” kỳ vọng chỉ có một tên khớp trong cả kho. Đã so cùng trang một dòng với “ẫu” và “au”, giữ nguyên truy vấn. |
| `npm run test:roles` | Chromium 159, sáu vị trí, hai phiên tách biệt. Kiểm trang danh sách và lịch sử qua API, từ chối sai vị trí, nhận lại kết quả lệnh sau mất phản hồi, đổi vị trí và thu hồi phiên. |

Hai phiên cùng máy trong lần kiểm mốc 072. Kết quả cũ và giới hạn tại đây mô tả mốc đã triển khai trước khi có giao diện Bệnh nhân. Đợt tiếp theo thêm đối chiếu phân trang, nên đường tạo từ màn Tiếp nhận gửi `reviewProof` sau trang cuối. `distinctFrom` tối đa 50 vẫn giữ cho ứng dụng gọi API cũ.

## Đo chi phí đọc và ghi

Chạy `npm run bench:patients` sau khi bật PostgreSQL thử. [Mã đo](../../../scripts/patient-benchmark.mjs) tạo 50.000 hồ sơ, 205.000 lượt và 50.000 chỉ định giả. Một hồ sơ có 5.004 lượt. Chạy SQL lấy từ chính các adapter, so cùng truy vấn trên 071 và sau khi thêm 072. Kiểm kết quả hai lần bằng nhau và đối chiếu trang sâu theo hai cách. Dọn schema khi kết thúc.

Trung vị 5 lần `EXPLAIN (ANALYZE, BUFFERS, TIMING OFF, FORMAT JSON)` sau khi cập nhật thống kê và chạy làm nóng. Số khối dưới đây cộng lượt trúng bộ đệm và lượt đọc, không phải số lần đọc đĩa. Thời gian chỉ tính thực thi SQL, chưa tính mạng, xác thực, kết xuất trang hoặc tải nhiều người đồng thời.

| Truy vấn | Trước 072 (ms) | Sau 072 (ms) | Khối trước → sau |
|---|---:|---:|---:|
| 25 hồ sơ đầu | 0,831 | 0,493 | 154 → 155 |
| Mã nội bộ | 134,053 | 1,672 | 945 → 104 |
| Mã ngoài | 134,546 | 1,436 | 945 → 104 |
| Tên không dấu | 132,048 | 1,546 | 945 → 108 |
| Điện thoại | 131,262 | 1,835 | 945 → 130 |
| Ngày sinh | 138,579 | 0,936 | 921 → 94 |
| Năm sinh | 135,818 | 1,712 | 1.053 → 208 |
| Số căn cước | 130,261 | 1,091 | 946 → 85 |
| Hai ký tự phổ biến | 16,495 | 1,652 | 1.247 → 162 |
| Hai ký tự không khớp | 160,633 | 0,185 | 2.188 → 10 |
| Kiểm trùng khi ghi | 6,919 | 7,400 | 305 → 315 |
| Trang lịch sử 25 lượt và một lượt kiểm tra trang kế | 10,094 | 0,215 | 10.144 → 57 |
| Lượt gần nhất của đợt | 1,400 | 0,065 | 138 → 6 |

Tại vị trí 45.000 sau 072, bỏ qua dòng bằng `offset` mất 52,537 ms và 1.139 khối. Dùng `afterCode` mất 0,551 ms và 155 khối cho cùng 25 dòng. Đây là hiệu quả của cách phân trang, đã có chỉ mục duy nhất theo mã. Khi đổi từ khóa cần bắt đầu lại. Từ khóa một ký tự hiếm vẫn có thể phải quét nhiều dòng. Bộ đo lệnh cũ dùng lượt nhập bù nên không đại diện cho thời gian mở một sổ hợp lệ có chữ ký.

| Lô 1.000 thay đổi, hoàn tác sau mỗi lần | Trước 072 (ms) | Sau 072 (ms) |
|---|---:|---:|
| Tạo hồ sơ | 13,855 | 67,487 |
| Cập nhật ghi chú và phiên bản | 17,565 | 72,064 |
| Thêm lượt | 86,968 | 95,958 |

Sáu chỉ mục thêm khoảng **30,34 MiB**. Hai chỉ mục lượt theo ngày của bệnh nhân và theo đợt chiếm lần lượt 13,23 và 11,52 MiB. GIN cho mã chiếm 2,24 MiB, cặp ký tự 2,14 MiB, ngày và năm sinh chiếm 0,83 và 0,38 MiB. Đã có chỉ mục tên và điện thoại.

Giữ tra cứu hai ký tự trên bản thử. Tính chuỗi chuẩn hóa một lần mỗi hồ sơ giảm lô ghi từ 113,394 xuống 67,487 ms trong hai lần đo riêng. Phép lọc cuối vẫn kiểm đúng chuỗi kể cả ký tự đặc biệt. Chi phí ghi còn tăng đáng kể. Cần đo lại với tỷ lệ cập nhật và từ khóa thực tế, tải đồng thời, bảo trì GIN và các lô nhập lớn trước khi dùng cho vận hành. Không ngoại suy thành cam kết hiệu năng nhiều năm.
