# OC-07 · Bảng điều phối điều trị · Kiểm cục bộ 29/12/2026

**Phạm vi** · Điều phối → Bảng điều phối, Lịch tài nguyên và Phòng thủ thuật. Dùng tài khoản Điều phối trên ca giả. Giữ nguyên luồng chuyên môn, API, phép tính của bộ xếp lịch và quyền theo vị trí. [Kiểm hai trạm và gói thử](oc07-stations-g6.md).

## Căn cứ

- [Ghi âm số 9, bản trích](../../requirements/oc07-2026-12-22/9.md) đoạn 02:50–04:20 về người và máy, 04:20–05:55 về thao tác theo người phụ trách, 05:55–07:10 về thời gian chuyển và 08:20–11:35 về việc kết hợp có chỉ định. Giữ W7A, không suy ra được chồng pha vì đồng hồ đang chạy.
- [POS-28-S5 và S6](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md#scenario-pos-28-s5-xem-một-lượt-và-duyệt-nhóm), 4.45, 7.51 và LAN-04-S6. Duyệt nhóm tức thời theo cùng phiên bản. Một lượt tách khỏi nhóm vẫn dùng luồng thủ công có lý do.
- [Luật Khám bệnh, chữa bệnh, văn bản hợp nhất 26/VBHN-VPQH](https://vanban.chinhphu.vn/?docid=217083&pageid=27160), Điều 10 khoản 2 và Điều 69 về bảo mật và khai thác hồ sơ. Chỉ hiển thị dữ liệu sẵn có theo quyền. Toàn bộ ảnh kiểm dùng dữ liệu giả. Cách bố trí, màu và số thao tác là tiêu chí sử dụng của phòng khám.

## Kiểm trực tiếp

| Tình huống | Thao tác và kết quả cần thấy |
| --- | --- |
| Chọn người | Bấm dòng hàng chờ một lần. Xem mã, người thực hiện và khung giờ ở thanh dưới. Chỉ một giường tương ứng có viền liền đậm. Nét đứt và nhãn Đề xuất chỉ phương án, màu tím và Đã giữ chỉ giường đã phân. Nút mũi tên mở chi tiết. |
| Một lượt đủ điều kiện ngay | Kiểm tra mã giường trên nút Phân giường rồi xác nhận. Phần dự kiến về sau không tạo giữ chỗ. |
| Nhiều lượt | Nút Phân N lượt ở đầu sơ đồ mở danh sách xem lại. Kiểm từng người, giường, phòng và nhân sự rồi xác nhận. Muốn lấy riêng một người trong nhóm, chọn Phân thủ công và nhập lý do. Không gắn nút duyệt cả nhóm vào thanh của một người. |
| Đổi dữ liệu | Khi phương án mất hiệu lực, khóa xác nhận, hiện Phương án đã đổi trong hàng tiêu đề. Bấm Xem lại để đối chiếu. Không ghi lại tự động, không gán nguyên nhân nếu máy chủ chưa xác định. |
| Quá giờ | Nhãn Cần kiểm tra, biểu tượng và thời gian quá dự kiến trên giường. Xem trạng thái thật trong chi tiết. Không tự kết thúc, trả giường hay đổi chỉ định. |
| Mốc thời gian | Thời điểm xong thủ thuật theo `treatmentEnd` hoặc kết thúc pha trong phương án. Mốc trả giường dự kiến theo `release`. Ca thử có 20 phút làm và 2 phút chuyển, không dùng 2 phút làm hằng số. Giường đã giữ dùng giờ kế hoạch của pha, không tự suy mốc trả còn thiếu. |
| Hàng chờ và bộ lọc | Thanh trạng thái có biểu tượng, số, nhóm hiện tại và số 0 nhẹ hơn. Hàng chờ nêu số có thể phân ngay. Hàng chờ cuộn độc lập. Lọc phòng, tìm tên, mã hoặc thủ thuật, xem lịch và đổi Gợi ý hoặc Tự động vẫn theo quyền cũ. |

## Cách đo

- `scripts/demo/one-bed-race.mjs` kiểm ví dụ 20 + 2, hai phiên chọn cùng giường, xem lại và xác nhận dữ liệu. `scripts/demo/peak-shift.mjs` kiểm giờ cao điểm. Tại mỗi kích thước, kiểm điểm gần mép trên và dưới của từng thẻ bằng `elementFromPoint`, kiểm chiều cuộn ngang và dọc bên trong thẻ. Cảnh báo nằm trong hàng tiêu đề. Kiểm cả quầy có và không có cảnh báo.
- Dùng lại hình giường, nhãn, bộ chọn, hộp thoại và thông báo của hệ thống. `DispatchBed` dùng đồng hồ khi có pha đang chạy. Chuyển động ngắn, nền dữ liệu đặc, có quy tắc giảm chuyển động. Không đảo thứ tự giường theo đồng hồ.
- Mục tiêu 3 giây cần đánh giá với nhân viên thật. Thời gian tự động hóa không đại diện cho tốc độ thao tác thực. Hai lần bấm áp dụng cho đề xuất hợp lệ đã sẵn sàng duyệt. Ngoại lệ, ghi lý do và kiểm lại bản cũ có thêm bước.

## Kết quả Chrome 159 · Dữ liệu giả

| Kích thước | Có cảnh báo thay đổi | Không có cảnh báo | Khi một giường vừa được giữ |
| --- | --- | --- | --- |
| 1024 × 768 | 9/9 | 9/9 | 9/9 |
| 1366 × 768 | 9/9 | 9/9 | 9/9 |
| 1440 × 900 | 9/9 | 9/9 | 9/9 |
| 1920 × 1080 | 9/9 | 9/9 | 9/9 |

Cả hai quầy nhìn đủ chín thẻ không cần cuộn sơ đồ. Hàng chờ có vùng cuộn riêng. Lần chạy 36 lượt có 9 lượt được giữ và 27 còn chờ. Chỉ sau khi từng KTV bắt đầu mới có 9 giường đang điều trị và 9 người thực hiện khác nhau. Hai quầy tranh một giường với 24 lượt cho một 200 và một 409. Gửi lại không tạo lượt thứ hai.

Khi chọn CF7-06 trong ca ba đề xuất, chỉ một thẻ khớp có trạng thái đang chọn. Hộp thoại có đủ ba mã và chỉ duyệt sau lần bấm thứ hai. Đổi lựa chọn bằng Enter và rê chuột qua giường khác không làm đổi nhầm người. Đóng bằng Escape trả focus, không có POST vào luồng điều trị khi chỉ xem. Khi bật giảm chuyển động, thời lượng chuyển và hoạt ảnh của thẻ đang chọn đều là 0 giây. Kiểm bổ sung bằng Playwright tại 1366, 1024, 768, 390 và 320 px không tràn ngang toàn trang, nút duyệt nhóm cao tối thiểu 44 px. Điện thoại và máy tính bảng dọc dùng bố cục có cuộn.

### Chạy lại từ thư mục dự án

Dùng môi trường thử cục bộ sau khi dựng web. Mỗi dòng dưới đây là một nhóm riêng. Thêm `--headed` để xem trên Chrome. Vị trí ảnh đặt bằng `CLINICFLOW_SHOTS` tách riêng từng lần chạy.

| Lệnh sau `node --env-file=.env` | Kết quả |
| --- | --- |
| `scripts/oc07-desk-contention.mjs --surge --waiting=36` | Đạt ca cao điểm ở bốn cỡ với và không có cảnh báo |
| `scripts/oc07-desk-contention.mjs` | Đạt quầy ghi sau không giữ trùng |
| `scripts/oc07-team-smoke.mjs` lần lượt với `--one-bed`, không cờ, `--dispatch`, `--examining`, `--leave-race` | Đạt giường đơn, cả nhóm, 10 lượt, Kéo cần bác sĩ, tăng ca, đang khám và xin nghỉ khi làm việc |
| `scripts/oc07-team-smoke.mjs` lần lượt với `--manual`, `--automatic`, `--background`, `--room` | Đạt quyền và lý do, mất mạng và tính lại, hai trạm tự động, phục hồi khi không có trạm, phòng hết giường |
| `scripts/oc07-clinical-smoke.mjs` lần lượt với `--insert-handoff`, `--insert-rule`, `--recovery`, `--category-review --split-review` và thêm `--review-race` ở lần cuối | Đạt bàn giao, chính sách, gián đoạn và tranh chấp phê duyệt |

Bộ bổ sung gồm 15 lần chạy nêu trên ngoài ca 36 lượt. Một số kịch bản cũng nằm trong G5. Không cộng các lần chạy trùng để tính số yêu cầu đã nghiệm thu.
