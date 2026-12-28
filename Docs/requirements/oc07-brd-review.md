# OC-07 · Đối chiếu BRD v0.9 với luồng web và sáu vị trí

**[OC-07 · 28/12/2026](../process/oc07-gates-local.md)** · 1.3A–1.5A, 1.13A và 1.19A chốt cách diễn thử D01, D07, D10–D11. Kiểm cả ca kiêm nhiệm và đủ sáu vị trí, ngày vắng, nhận lại buổi sau, quyền đo và quyền riêng khi ghi ra viện. Chờ người phụ trách tại cơ sở đối chiếu.

**Nguồn ngày 22/12/2026.** Đã đọc đặc tả v0.9 (`Dac-ta-phong-kham-v0.9.docx`, tài liệu nguồn hiện nằm ngoài thư mục dự án) và [phiếu D01–D12](../BRD/Phieu-chot-12-quyet-dinh.docx), kể cả bảng phê duyệt cuối. 12 dòng chưa có kết luận, người phê duyệt hay ngày áp dụng. Bảng kỹ thuật và phòng cũng để trống. Các mã S01–S46 là truy vết do người lập BRD cung cấp. Đợt này đối chiếu văn bản, chưa nghe lại các mốc đó. Giữ nguyên [Q01–112](oc07-decisions.md), [W1–W9](oc07-web-review.md) và [OC-07 v0.4](../../openspec/changes/enable-multi-workstation-clinic-workflow/design.md) khi có khác biệt. Không tự phê duyệt thay cơ sở.

**Sau đối chiếu BRD.** [ĐP01–ĐP08](oc07-dispatch-review.md) và [điều kiện kết hợp](configurable-dispatch.md#kết-hợp-theo-loại-bệnh-chính) bổ sung D01–03, D10–11 theo quyết định của chủ dự án. Giữ nguyên phiếu nguồn và tách các tình huống cần kiểm tại cơ sở. [BN01A–BN08A](oc07-patient-review.md) cụ thể hóa quầy và lịch sử theo người. D01 vẫn yêu cầu xác nhận lại có mặt khi chuyển chiều. D10 vẫn tách quyền đo khỏi quyền tiếp nhận.

## Cập nhật sau 10 câu xác nhận

Nguồn là trả lời của chủ dự án sau khi đọc BRD, bổ sung cho các dòng D01, D07, D10, D11 dưới đây. Phiếu gốc vẫn để trống. [Bằng chứng cục bộ](../process/evidence/oc07-web-positions-2026-12-22.md) phân biệt phần đã chạy với phạm vi thiết kế.

- **D01.** Nhân viên tự đặt giờ làm của mình. Điều phối chỉnh tăng ca. Kết thúc 11:40 thì ngừng nhận bình thường 11:20 với cấu hình trừ 20 phút. 11:40 là ví dụ. Chỉ dồn kế hoạch chưa bắt đầu, ưu tiên khoảng liên tục khoảng 30 phút đủ người, máy và giường sau các ràng buộc cứng. Không áp chỉ tiêu hồ sơ hoặc tạo lượt giả. Không sửa giờ thật để lấp lịch.
- Nếu đã khám sáng và chưa bắt đầu điều trị, không còn đủ giờ cho cả lượt và đệm, giữ kết quả khám, chuyển cả điều trị sang chiều và xác nhận lại có mặt. Không cộng khám lần hai. Nếu đã bắt đầu thì giữ việc thật và xử lý an toàn.
- **Tạm hoãn** tính công và vật tư y tế theo chỉ đạo tiếp theo. Giữ thông tin người làm, mốc thực tế và lịch sử để điều phối. Không mở quyền tài chính hay kho.

## Đánh giá

Điểm mạnh nhất là tách đợt, ngày dự kiến, lượt đến, từng kỹ thuật và hồ sơ ngày. Ví dụ T21 có 8 chờ + 7 đang làm + 23 hoàn thành + 2 rời sớm = 40 lượt đến. Năm hồ sơ thiếu là một bộ lọc có thể trùng các nhóm này. Không cộng thành 45. T12 cũng cho thấy cần giải phóng giường theo thực tế dù còn một mục chưa rõ. Giao diện không được dùng một nút “xong” cho cả ba việc hoàn thành kỹ thuật, đóng ngày và đóng đợt.

Rủi ro lớn nhất là dùng chung một bảng trả đủ dữ liệu rồi ẩn cột trên giao diện. Bác sĩ và kỹ thuật viên chỉ nhận phần đã giao, người hướng dẫn không được tính như kỹ thuật viên. Máy chủ phải lọc từ truy vấn và kiểm lại cùng điều kiện khi xem chi tiết, nhận nhắc hoặc ghi. Không lấy vai trò, người thực hiện hay phạm vi từ tham số trình duyệt. Trạm bị khóa và quyền đã thu hồi phải bị từ chối dù mở lại URL cũ.

## Phiếu quyết định và tác động

| Mục | Đối chiếu với phạm vi hiện hành | Việc còn cần bằng chứng trước vận hành |
| --- | --- | --- |
| D01 | F03, F07, T03, T16, POS-02/13. Một lượt đang mở và một suất điều trị theo ngày là hai ràng buộc khác nhau. Giữ lượt đã bắt đầu, không mở lại bản đã đóng theo suy đoán. | Chỉ xếp vào giờ tăng thêm khi giờ riêng đủ cả đệm. Đã chốt chuyển phần chưa điều trị như trên. Kiểm riêng trường hợp phát sinh chỉ định mới hoặc đợt khác sau khi đã điều trị. |
| D02 | F01, F09, T08. Mỗi giường có một ID dù dùng cho nhiều quy trình. Không mã hóa cố định 9, 2 hay sơ đồ 2–2–5. | Sơ đồ thực, giường kéo dùng chung, các máy gắn và máy di động. |
| D03 | F04–05, F08–10, T04, T07–11, T14, T24. W7 yêu cầu đúng loại bệnh chính, cặp pha và chỉ định được duyệt trên lượt. Kiêm nhiệm có điều kiện, nếu không thì xét người thứ hai hoặc tuần tự hợp lệ. Bước Kéo yêu cầu bác sĩ trực tiếp theo cấu hình. Chỉ xét người quen sau điều kiện trống lịch và phương án tương đương. | Điền kỹ năng, từng khoảng giữ, đệm đã gồm dọn, quy tắc chuyển giường. Chưa dùng ví dụ 25/30 phút làm mặc định. |
| D04 | T05, POS-26. W2 cho cấu hình lịch nghỉ và kỳ xuất, khởi tạo 7 ngày. Đếm số lần làm thật độc lập với ngày dự kiến và ngày lịch. | Xác minh cách bù buổi vắng ở từng cơ sở. |
| D05 | F06, T06, BR20. W3 nhắc rà loại chính vào ngày lịch 21. Không tự đổi bệnh hoặc dịch vụ. Các ví dụ 3–4 ngày, ba đợt, quý chưa đủ căn cứ để áp dụng. | Nguồn, người duyệt, thời hạn hiệu lực, ngưỡng và loại nhắc hoặc chặn. |
| D06 | F18–19, T20–21. BRD đề xuất có thể hoãn phần tiền. W8 và POS-20–22/31 vẫn trong scope. Chỉ tính khám thật và máy có giá riêng, tách quyền xem tiền. | Chốt bảng giá, vật tư, miễn và thời điểm bàn giao. Không dùng đơn giá minh họa làm seed. |
| D07 | F12–15, T12, T15–18. W5 cho bác sĩ có quyền riêng làm hồ sơ. Chỉ Hồ sơ được giao thấy yêu cầu, bàn giao có lưu vết. Ra viện cần quyền riêng, ghi theo quyết định chuyên môn có sẵn và lưu căn cứ. | Chữ ký, thời điểm khóa, số ngày được lập nháp, mốc ra viện và quy trình đính chính. |
| D08 | F16, T19. Theo W9 phần mềm cũ chưa có import. Sao chép và xác nhận đã nhập là hai việc. | Lấy mẫu đầu ra ẩn danh. Chưa làm API tự đẩy hay coi tải tệp là đã chuyển. |
| D09 | N01–03, N05–06, T22–23. N01 muốn chạy LAN khi mất Internet. W1 chốt máy chủ ngoài. Không bảo đảm ghi trực tuyến khi mất mạng. Ưu tiên một nguồn ghi, phiếu dự phòng và nhập bù. | Xác minh mạng và quy trình nhập bù, đo phục hồi. Mức 4 giờ của N05 chưa thay thế mục tiêu đã có. |
| D10 | F02, T02, N04. Tối thiểu hóa dữ liệu từng vị trí. Khác đề xuất tùy chọn bước đo, W4 yêu cầu xác nhận đã đo, số tùy chọn. Nhân viên y tế có quyền riêng ở Tiếp nhận đo cho hàng chờ ca hiện hành. Bác sĩ và Hướng dẫn đo theo lượt được giao. | Xác minh phạm vi CCCD, ảnh, lưu trữ, quyền chia sẻ và hệ thống giữ hồ sơ chính. Không nhập dữ liệu thật ở demo. |
| D11 | F11, F17, T01, T13, BR23–24. Điều phối giao đích danh. Có thể giao trong lúc chờ đo. Người đang nhận phải hoàn tất trước phân giường. Đo và hướng dẫn là hai xác nhận độc lập. W6 chỉ cho ghi thay khi được cấp riêng, đúng nhiệm vụ và có căn cứ. Tách người thực hiện, người nhập, người duyệt. | Kiểm giao việc khi tắt trạm, bổ sung muộn, người nhận và giới hạn ghi từ xa. |
| D12 | T01–24 là kịch bản. N02 đề xuất 1.000 đợt, 10 phiên và p95 2/3/5 giây. | Đo trên thiết bị thật, chốt ca thử, người dừng thử và cách quay lui. Chưa xác minh tệp số 4. |

## Sáu vị trí trong bản thử

| Vị trí | Tập được đọc | Ranh giới |
| --- | --- | --- |
| Tiếp nhận | Lượt hiện hành, mã, tên, trạng thái | Không chẩn đoán, giá, đổi phân công hay quyền đo tự động |
| Điều phối | Hàng chờ hiện hành và việc cần theo dõi | Không nhận thêm quyền Tiếp nhận hoặc ghi thay ngầm |
| Bác sĩ | Lượt khám hoặc bước trực tiếp yêu cầu bác sĩ được giao, cùng lịch nhân viên | Không nhận mọi lượt chỉ vì có quyền khám |
| Hướng dẫn | Nhiệm vụ giao cho tài khoản và chỉ định cần hướng dẫn | Không cấp quyền làm thủ thuật |
| Kỹ thuật viên | Pha giao đúng người, kể cả giám sát, nhắc đúng pha | Không xem bước khác trong cùng buổi hoặc tự duyệt tiếp tục |
| Hồ sơ | Yêu cầu chuyển đích danh, trạng thái đối chiếu | Không sửa y lệnh, không tự kết thúc đợt |

Bảng trên mô tả phần đọc tối thiểu để kiểm quyền. Các lệnh ghi nghiệp vụ, báo cáo toàn cơ sở và tệp đòi hỏi kiểm tra riêng. Quản trị và Chủ phòng khám vẫn là quyền quản lý độc lập. Không phân bổ các quyền mới từ mã TEAM_LEAD cũ. Xem [tiến độ](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md).
