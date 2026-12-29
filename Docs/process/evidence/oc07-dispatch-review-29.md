# OC-07 · Điều phối · ngày 29/12/2026 · Thẩm định và kiểm lại

**Kết luận local.** Giữ bố cục desktop, quyền, API, thuật toán và giao dịch hiện hành. Sửa điểm nghẽn đọc, thao tác trên màn nhỏ và chuyển động chung. Không dùng điểm UX hay tỷ lệ phân bổ công sức trong bản góp ý làm số đo thực nghiệm.

## Mở bản kiểm

Chạy `npm run web` trong môi trường thử, mở http://localhost:5173 và dùng đúng vị trí Điều phối. Các số dưới đây thuộc kịch bản tự động có ca và dữ liệu giả riêng, không phải dữ liệu tạo sẵn trên mọi máy. Bộ ảnh tại `tmp/ClinicFlow-OC07-review-29-12.html` chọn tình huống, kích thước và Ảnh gốc 100%. Video Chrome đặt cạnh HTML. Ảnh ghi ở trạng thái ổn định, video cho thấy thao tác thật sau đăng nhập. Tệp cục bộ trong tmp không đưa vào Git.

## Đối chiếu góp ý

| Vị trí và cách thử | Nhận định, xử lý và kết quả |
|---|---|
| A · Điều phối → Bảng điều phối → lọc phòng | Giữ desktop 3 × 3. Nhóm thứ năm chỉ lấy ALLOCATED nên đổi thành Đã giữ giường. Ba số cạnh tiêu đề đếm READY hoạt động, RESERVED và IN_TREATMENT theo phòng đang xem. Đề xuất không giữ chỗ. Giường tạm ngừng hay vệ sinh không cộng vào trống. Đây không phải tổng số giường đủ máy và người cho từng lượt. |
| B · Chọn Chờ phân giường | Xác nhận nhãn “vướng” quá chung. Tách phân ngay, dự kiến và chưa xếp. Khi không còn giường trống toàn ca, lượt NO_SLOT chờ giường. Lọc riêng phòng đầy không làm đổi lý do toàn ca. Tách chờ hướng dẫn, chưa đo, cần bác sĩ, thiếu máy, thiếu phút, kết quả bị giới hạn. Chỉ hiện giờ từ phương án còn có trong dữ liệu. Không suy ra thiếu KTV, lỗi chuyên môn hay đang tính chỉ từ NO_SLOT. |
| C · Bấm Phân 9 lượt, đối chiếu rồi Quay lại hoặc xác nhận | 9 dòng vừa khung 1366 × 768 và 1440 × 900. Chỉ gom giờ cho các lượt một pha có cùng bắt đầu, kết thúc và dự kiến trả giường. Vẫn hiện đúng người, phòng, giường, thủ thuật và nhân viên. Khác giờ hoặc nhiều pha hiển thị chi tiết từng lượt. Bản thay đổi hoặc mất quyền làm mất hiệu lực xác nhận cũ. |
| D · Chọn một người → Phân thủ công | Bảy bước là giả định. Nếu có đề xuất ngay, giường được chọn sẵn, nhân viên có thể để tự chọn, tự xem trước khi đủ dữ liệu. Chọn lại giường, nhân viên có thể làm khác phương án ban đầu. Giữ lý do, xem lại và xác nhận. |
| E · G08 và M08 bảo trì | Khi trống và không có đề xuất, thay nhãn Sẵn sàng bằng Hạn chế kèm biểu tượng, nêu trạng thái giường và máy. Nếu có đề xuất thì giữ nhãn Đề xuất và thông tin M08 bảo trì. Máy hỏng không làm sai trạng thái giường. |
| 320 và 390 px | Nhận việc, Tạm vắng trong Thêm. Không ngắt từ theo ký tự. Nút chính tối thiểu 44 px. Chọn Hàng chờ hoặc Sơ đồ, chạm một dòng mở khu vực phân công, mũi tên mở thẳng chi tiết. Thu nhãn bộ lọc, giữ tên đầy đủ cho trình đọc màn hình. Không chồng thêm một ngăn lên sơ đồ. |
| Tablet dọc 768 × 1024 | Trước đây hàng thứ năm nằm ngoài khung cuộn riêng. Không có bằng chứng thanh dưới che lên giường. Sau khi chọn Sơ đồ thấy 9 giường trong ba hàng. Đã kiểm vị trí và điểm bấm thật, không chỉ đếm DOM. Ẩn thanh dưới khi chưa có ngữ cảnh. |
| Thực hiện → Tồn cuối ngày | Giữ lọc, giường, giờ đến hạn và Kiểm tra thủ thuật. Bỏ lặp Chưa xác nhận ở dòng đã báo đến hạn. Không đổi điều kiện hoàn tất. |
| Phiên bản cũ và Bàn khám → Hàng chờ duyệt | Diễn giải việc ngừng nhận thay đổi và yêu cầu kiểm nội dung chưa lưu. Với STALE_REVISION khi duyệt, nhắc kiểm hàng chờ. Khi mục đã rời hàng, hiển thị đúng kết quả đọc lại. Mã lỗi không xác định được ai đã xử lý, không gán cho bác sĩ khác. |

## Kiểm chứng Q01–Q09

| Câu | Kết quả |
|---|---|
| Q01 | Giường chuyển sang giữ đã làm mất các giờ dự kiến sau, trước cả lúc bắt đầu điều trị. Dữ liệu ba thời điểm và giới hạn bên dưới. |
| Q02 | Một đề xuất ngay duy nhất có lệnh phân trực tiếp. Với nhóm, 4.45 và POS-28-S5/S6 duyệt đủ nhóm. Phân riêng hiện là phân thủ công. Muốn có lệnh riêng giữ nguyên lựa chọn gốc mà bỏ lý do cần phê duyệt thay đổi hợp đồng và kiểm lại thứ tự, tài nguyên, phiên bản, quyền, giao dịch và nhật ký. Chưa thêm. |
| Q03 | Hai quầy tranh nhóm 9, chỉ một thành công, một 409. Thử khác với nhóm ba và một quầy giữ riêng một giường trước, hai lần gửi nhóm cũ đều bị từ chối, chỉ còn một giữ thực và một nhật ký thủ công. Không ghi hai phần còn lại. |
| Q04 | Thử Auto giữ hai lượt đủ điều kiện, quay lại Gợi ý và tải lại không đổi lượt đã phân. Thử đóng bốn trạm, máy chủ giữ đúng một lần, chưa bắt đầu điều trị. |
| Q05 | Giường có máy bảo trì vẫn được xét nếu không cần máy đó. Trường hợp 10 lượt kiểm M08 bảo trì và một lượt cần thiết bị phù hợp bị chặn. Kết quả có thể chọn giường khác tùy lịch. |
| Q06 | Phân biệt 409 với mất phản hồi. Xung đột đòi đọc lại và duyệt phương án mới. Khi chưa rõ kết quả phải đối chiếu, không tự gửi lại bằng khóa mới. Thử mất mạng trước ghi, mất phản hồi sau commit ở Hướng dẫn và xác nhận kèm đăng xuất ở KTV. Lệnh đã ghi chỉ có một kết quả và nhật ký. Cơ chế biên nhận riêng của máy chung không mặc định áp dụng mọi lệnh. |
| Q07 | Đã giữ giường không gồm IN_TREATMENT. Khi cả 9 bắt đầu, số đã giữ về 0 và đang điều trị lên 9. |
| Q08 | Hàng đầu vào lọc ca và sắp theo mốc chờ rồi ID. Chi phí chờ, ràng buộc và giới hạn vượt lượt vẫn áp dụng. Đối chiếu ID và mốc chờ của cả 27 lượt sau giữ và sau bắt đầu. Giữ mốc không đồng nghĩa vị trí hay giờ dự kiến bất biến. |
| Q09 | Máy chung thử đăng xuất, đổi tài khoản, mất phản hồi và thu hồi quyền. Người sau không đọc hoặc gửi lại lệnh cũ. Chủ lệnh tra được kết quả. Kiểm giao diện, kho web và API trong phạm vi kịch bản, không chứng nhận xóa vật lý mọi dấu vết thiết bị. |

### Tại sao 9 lượt dự kiến biến mất

| Điểm đọc lại | Phút còn lại, làm tròn xuống | Phân ngay | Dự kiến | Chưa xếp |
|---|---:|---:|---:|---:|
| Ban đầu có 36 người | 59 | 9 | 9 | 18 |
| Sau khi giữ giường | 58 | 0 | 0 | 27 |
| Sau khi 9 KTV bắt đầu | 58 | 0 | 0 | 27 |

Cả ba lần đều BEST_FOUND, các lượt chưa xếp đều NO_SLOT. Phiên bản đã thay đổi ở cả hai lần đọc tiếp theo. Trong bộ thử, 20 phút trực tiếp cộng 2 phút đệm chỉ đủ hai đợt trọn vẹn, đợt thứ ba cần 66 phút. [WebPlan](../../../src/backend/application/use-cases/scheduling/web-plan.ts) truyền cuối ca cho solve. Mốc mặc định onlineEnd lấy nhỏ hơn giữa cuối ca và thời điểm tính cộng cửa sổ cấu hình, không phải hằng số 120 phút trong luồng web này.

[Điều kiện sinh lịch](../../../src/backend/domain/scheduling/generate.ts) và [kiểm tài nguyên](../../../src/backend/domain/scheduling/availability.ts) xét giường hoạt động, sẵn sàng. Sau giữ, không còn giường như vậy. Thời điểm trả theo kế hoạch không tự kết thúc giữ thực. Đây là **giới hạn dự báo**. Nếu muốn hiển thị làn sóng kế tiếp khi hết giường, nên tách dự báo tham khảo khỏi lịch được phép ghi, gắn rõ giả định về người, thiết bị và vệ sinh. Chưa triển khai suy đoán giờ mới.

## Căn cứ và kiểm tra

- [Bản trích số 9](../../requirements/oc07-2026-12-22/9.md) 02:50–04:20 về nhân lực và máy, 04:20–05:55 về công việc theo người, 05:55–07:10 về khoảng chuyển, 11:35–12:40 về nhu cầu xem thời gian trống. Giữ W7A, 4.45, 7.51, POS-28-S5/S6, LAN-04-S6. Không đổi nghiệp vụ, quyền hay tự ghi theo đồng hồ.
- [Luật Khám bệnh, chữa bệnh, VBHN 26/VBHN-VPQH](https://vanban.chinhphu.vn/?docid=217083&pageid=27160), Điều 10 khoản 2 và Điều 69 là căn cứ rà bảo mật và khai thác hồ sơ. Lựa chọn bố cục và chuyển động là quyết định giao diện của dự án.
- [Chuyển động](../../design/frontend.md#4-chuyển-động-dùng-chung). Chrome ghi nhận 3 lần đổi phân hệ 180 ms giữ sidebar, chuyển tab hai hướng 200 ms và đổi bộ lọc 140 ms. Kiểm sự kiện animationstart khi mở ngăn và xác nhận. Chế độ giảm chuyển động không phát các hiệu ứng vừa đo. Hai lỗi phát hiện trong bản dựng gồm CSS Modules đổi tên keyframe và đơn vị giây bị đọc như mili giây. Đã kiểm lại sau sửa.
- `npm test` 584/584, `npm run test:pg` 180/180. Typecheck, lint gồm kiểm ranh giới, Prettier, web:build đạt. Vite có cảnh báo chỉ thị use client khi gói thư viện. Không thêm dependency.
- Chrome 159, dữ liệu giả trong PostgreSQL thử. [Mười lượt, thủ công, Auto và tranh giường](../../../scripts/oc07-team-smoke.mjs) với từng cờ --dispatch, --manual, --automatic, --background, --one-bed. [Hai quầy](../../../scripts/oc07-desk-contention.mjs) với --surge --waiting=36. [Kiểm ba mốc](../../../scripts/demo/peak-shift.mjs) kiểm 9 giường tại 1024 × 768, 1366 × 768, 1440 × 900 và 1920 × 1080 cho hai quầy. Có thêm kiểm tablet 768 × 1024, mobile 390 × 844 và 320 × 680 trên ca 10 lượt.
- Hồi quy qua oc07-quick-actions-smoke, oc07-record-desk-smoke, oc07-bundle-smoke, oc07-station-smoke --upgrade --renew --disconnect, oc07-clinical-smoke --shared-exit và --category-review --split-review --review-race. Một số kịch bản chạy có cửa sổ, một số chạy nền. Bộ ảnh tổng hợp từ nhiều lượt kiểm trong đợt, ảnh tĩnh không đo thời lượng chuyển động.
- Chưa có thử ở cơ sở, chưa đo tốc độ với người dùng thật hoặc trên thiết bị vật lý. Chưa đóng 8.25 hay xét G6. Bước tiếp theo là diễn tập giờ cao điểm và hai quầy tại phòng khám, đo thời gian ra quyết định và kiểm những lúc còn thiếu dự báo.
