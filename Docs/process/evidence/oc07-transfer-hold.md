# OC-07 · 7.60 · Chuyển giường và thao tác tại quầy

Kiểm trên máy ngày 30/12/2026, Chrome 159 và PostgreSQL 18. Chỉ dùng người bệnh giả trong các cơ sở dữ liệu thử cô lập. Mốc trước cải tiến là [8688346](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/8688346bc4ee84c47917400a7fc6245e98b696c0). Bản đo sau có thay đổi local, chưa phải gói phát hành.

## Căn cứ

- [5.m4a](../../requirements/oc07-2026-12-22/5.md) 02:30–05:00 và 26:40–28:15 yêu cầu phát hiện trùng giường, máy, người và thuận tiện đối chiếu với phần mềm cũ. [6.m4a](../../requirements/oc07-2026-12-22/6.md) 01:20–05:00 và 06:45–08:50 yêu cầu tính lại khi đổi giường hoặc bổ sung thủ thuật.
- [POS-29-S3](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) và quyết định bổ sung ngày 30/12. Thời hạn do phòng khám tự thiết lập, số 2 là một giá trị thử. W9 giữ biên nhận theo từng trường. Không tự ghi sang phần mềm ngoài.
- Đối chiếu [Luật Khám bệnh, chữa bệnh](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/12/214-vbhn-vpqh.signed.pdf) và [quy trình kỹ thuật YHCT của Bộ Y tế](https://ydct.moh.gov.vn/static/files/uploads/d01f9a27a150dd744baf023670052fe32fd2a04e7d657198c6fd790605154dfb.pdf). Thời hạn giữ và thứ tự thao tác là lựa chọn vận hành. Chỉ định, người thực hiện, xác nhận đã đến và mốc thực hiện tách riêng. Không diễn giải mốc giữ chỗ thành thời gian chuyên môn.

## Cách duyệt

| Vị trí | Thao tác | Kết quả kiểm |
| --- | --- | --- |
| Hệ thống | Cấu hình nghiệp vụ → Chính sách vận hành → Giữ chỗ chuyển giường → Đặt thời hạn | Đầu vào trống. Nhập 0 không lưu được. Nhập 2, điền lý do, xác nhận và tải lại vẫn thấy 2 phút. Lưu theo quyền chỉnh lịch và phiên bản phòng khám. |
| Bác sĩ | So sánh sổ rồi chọn Chỉ buổi này hoặc Từ buổi này đến hết đợt | Gộp thao tác áp dụng nháp và chọn phạm vi. Đổi được trước khi ký, phải duyệt lần cuối. Bản cũ bị từ chối. |
| Bác sĩ phụ trách | Bổ sung Điện châm cho lượt CF7-12 đã bắt đầu | Giữ nguyên bước đã chạy. Khi máy bận phải chờ. Tài khoản bác sĩ khác và Điều phối bị chặn ký. |
| Điều phối | Phân tiếp tại G09 nếu máy thích hợp | Không đòi thiết lập chuyển giường, không sinh vệ sinh giường cũ. Kiểm lại đề xuất cho người chờ sau khi ghi. |
| Điều phối | Khi cần G08, nhập lý do rồi giữ chỗ | Chưa thiết lập thì báo chỗ cần thiết lập. Khi đã đặt, giữ đồng thời G08, M08, người thực hiện và người vệ sinh. Giường thực tế vẫn là G09. Hủy được nếu chưa bắt đầu. |
| Điều phối | Bắt đầu chuyển, sau đó đối chiếu | Quá hạn trước khi bắt đầu thì mất quyền chuyển bằng dữ liệu cũ. Khi đã bắt đầu, hết thời gian vẫn giữ. Chọn Vẫn ở G09 để trả giữ sau đối chiếu hoặc xác nhận đã đến G08 để phân tiếp. Không tự ghi đã đến theo giờ. |
| KTV được giao | Vệ sinh G09 rồi trả giường, theo dõi G08 | Chặn người khác và xác nhận quá sớm. Chỉ tính một buổi ở giường cuối sau ba pha. Ưu tiên công đoạn đang làm hoặc cần kiểm trên danh sách thay vì lấy pha cuối còn chờ. |
| Hồ sơ | Chọn Mở đối chiếu khi chép | Giữ cách tiêu chuẩn. Chặn clipboard thì chọn sẵn vùng chép tay. Đóng hộp thoại không ghi nhận. Mỗi trường cần một lần xác nhận riêng. Ngày cũ ghi rõ Đã kiểm ngày cũ và không chuyển biên nhận sang ngày mới. |

## Số thao tác trên Chrome

Cùng kịch bản trước và sau, ba lần chạy mỗi luồng. Bộ đo đếm nhấn chuột chính có nguồn gốc từ trình duyệt, từ lần nhấn đầu trong phần cần đo đến khi UI xác nhận xong. Không tính đăng nhập, tìm bệnh, đọc hồ sơ, Ctrl+C, thao tác ở phần mềm khác hoặc thời gian suy nghĩ.

| Luồng | Nhấn trước → sau | Hộp thoại | Trước, ms | Sau, ms | Trung vị trước → sau |
| --- | --- | --- | --- | --- | --- |
| Bàn khám, nháp đã trả, ký đến hết đợt, 1440 × 900 | 4 → 3 | 1 | 458, 451, 471 | 418, 407, 410 | 458 → 410 ms |
| Hồ sơ, ba trường, clipboard bị chặn, 1024 × 768 | 9 → 7 | 3 | 374, 403, 373 | 342, 298, 280 | 374 → 298 ms |

Trong 7 lần có một lần bật đối chiếu nhanh. Sáu lần còn lại là chép và xác nhận ba trường. Chưa đạt mục tiêu 4–6 lần nếu tính cả bật chế độ. Không tự xác nhận cuối lượt. Thời gian trình duyệt chỉ dùng phát hiện hồi quy, chưa đo nhân viên tại cơ sở.

## Tranh chấp và tải

- Tái hiện cùng tài nguyên trong đề xuất nền và phương án phân lại. Bản xem trước chưa giữ chỗ. Gửi đồng thời HOLD từ một quầy và ALLOCATE từ quầy khác cho cùng giường, máy và người. Nhận 200 và 409. Truy vấn PostgreSQL tìm giao khoảng giữa hai buổi trên cùng loại và mã tài nguyên cho kết quả 0. Hai quầy cùng giữ hoặc cùng xác nhận cũng chỉ có một lần thành công.
- P1-02 tại G07 và G09. Trong hai bản xem trước, CF7-07 làm trực tiếp còn CF7-12 thiết lập máy, trùng người 300 giây. Hai phiên gửi từ cùng phiên bản. Lệnh phân nhóm thành công (200), lệnh phân tiếp G09 bị chặn (409). Gửi lại bản cũ vẫn bị chặn. Mã phương án sau tính lại thay đổi và phép nối các khoảng hiệu lực của hai buổi khác nhau trả về 0 xung đột. Chiều phân tiếp thành công cũng đã kiểm bằng Chrome tại G09 và đối chiếu các đề xuất còn lại với hai khoảng nhân viên đã ghi.
- Thời gian di chuyển của nhân viên dùng đệm chuyển việc theo chính sách. [Bộ lập lịch](../../../src/backend/domain/scheduling/generate.ts) lấy mốc muộn hơn giữa hết đệm sẵn có và hết thời gian chuyển cho pha trực tiếp, thiết lập và thu máy. [Bộ kiểm](../../../src/backend/domain/scheduling/validate.ts) đối chiếu đệm. Không đo quãng đường thực tế giữa từng giường. Thời hạn giữ để bắt đầu chuyển người bệnh là cấu hình độc lập.
- Kiểm lỗi máy sau khi đề xuất, gửi lặp cùng khóa, từ chối KTV khởi chuyển, hủy trước khi đi, đối chiếu ở giường cũ, hết hạn trước khi đi, chặn hủy thường sau khi đi, giữ sau hạn và xác nhận đã đến. Kiểm tra riêng G08 và G09 sau tính lại. Khi điều kiện chuyên môn hoặc ca làm đã thay đổi, không ép xác nhận đến hoặc tự nhả tài nguyên. Cần đối chiếu thực tế và xử lý điều kiện không hợp lệ trước khi thử lại.
- Cơ chế hết hạn dựa trên đầu mút khoảng giữ trong PostgreSQL. Hàng lịch sử có thể còn trạng thái ACTIVE sau mốc này, truy vấn hiệu lực phải xét cả khoảng thời gian. Không có tác vụ xóa lịch sử. Đang di chuyển dùng khoảng PLANNED chặn đến hết miền ngày ứng dụng, sau đối chiếu sẽ đóng giữ. Các công việc tương lai đã chiếm cùng nguồn lực có thể chặn bắt đầu chuyển.
- Thử 40 người chờ, hai quầy và 9 KTV. Hai quầy xác nhận cùng nhóm, một ghi được và một nhận STALE_REVISION. 9 lượt bắt đầu trên đúng giường, còn 31 lượt chờ. Dự báo 9 lượt sau khi trả giường chỉ là dự báo. Ở cả hai quầy, kiểm đủ 9 thẻ, hai mép không bị che, tại 1024 × 768, 1366 × 768, 1440 × 900 và 1920 × 1080.
- 10 lượt hỗn hợp, 9 giường, kiểm riêng 320, 390 và 768 px. Điện thoại gom thao tác ca vào Thêm. Tablet giữ vị trí vật lý của giường. Kiểm chuyển động có 4 hiệu ứng khi bật và 0 khi yêu cầu giảm chuyển động. 35 lần kiểm vùng chờ trên các trang, gồm cả kiểm focus và tràn ngang.
- Kiểm bằng đồng hồ thực trên Chrome. Đổi thời hạn từ 1 lên 3 phút khi đang giữ. Hạn của lần giữ đầu giữ nguyên, sau 1 phút giao diện trả về đề xuất chưa giữ. Giữ lần hai nhận chính xác 3 phút và hủy được trước khi chuyển.
- Kiểm thêm trên trình duyệt và API. Khi chưa cấu hình, ô phút để trống. Bản 1 phút vẫn còn sau khi tải lại trên màn 390 px. Tài khoản KTV không được định tuyến sang API cấu hình (404), gửi lại phiên bản cũ bằng tài khoản chủ bị chặn (409). Các số 0, -1, 1,5 đều bị từ chối (422). Đọc lại vẫn là 1 phút.

## Chi phí truy vấn và lưu

Đo riêng phần đọc khoảng giữ bằng `EXPLAIN (ANALYZE, BUFFERS)` trên PostgreSQL 18. Dùng bảng tạm với bộ chỉ mục hiện có của `resource_reservations`, 200.000 khoảng giả, 120 dòng ACTIVE, 36 khoảng còn hiệu lực, 100.000 mã buổi có khóa chính và dữ liệu JSON tối giản. So sánh cùng truy vấn trước và sau khi thêm trường nhận diện chuyển. Đối chiếu toàn bộ các cột cũ cho kết quả giống nhau, chỉ 1 dòng mang cờ chuyển như dữ liệu đã đặt.

| Phép đo | Trung vị 7 lần | Khối tạm trong bộ đệm / đọc thêm |
| --- | --- | --- |
| Trước | 0,148 ms | 4 / 0 |
| Sau | 0,311 ms | 150 / 0 |
| Chèn bốn khoảng mới | 0,232 ms | 35 / 5 |

Truy vấn dùng chỉ mục loại trừ GiST sẵn có và 36 lần tra khóa chính buổi để đọc cờ. Phần tăng 0,163 ms phụ thuộc số khoảng cần đối chiếu. Bảng khoảng giữ thử chiếm 40.378.368 byte, trong đó chỉ mục 8.830.976 byte. Không thêm chỉ mục, cột hoặc migration. Phép đo chèn chưa tính kiểm khóa ngoại, trigger trên bảng thật, nhật ký, mạng và chờ khóa. Chỉ dùng để theo dõi thay đổi truy vấn, không suy ra độ trễ ca thật. Cần đo lại nếu nhiều khoảng cũ còn ACTIVE hoặc JSON buổi lớn.

## Ca 40 người và 9 giường

Phép đo riêng đã tắt chụp ảnh và chạy chậm. Hai quầy cùng thao tác. Mỗi quầy bấm một lần để xem 9 lượt (46 và 54 ms), một lần để xác nhận (1.518 và 1.326 ms). Đoạn xác nhận tính đến lúc có phản hồi của cả hai yêu cầu, gồm chờ đồng bộ để ép tranh chấp. Một quầy nhận 200, quầy còn lại nhận 409 và phải tính lại. Không dùng hai số này làm độ trễ API độc lập.

Mỗi KTV trên 390 × 844 chạm chọn việc rồi bắt đầu. Chín phiên lần lượt mất 490, 236, 231, 214, 247, 223, 206, 202, 218 ms, trung vị **223 ms**. Bắt đầu lần lượt, sau đó cùng có 9 người đang làm. Không mô phỏng 9 lần bấm đồng thời hoặc thời gian thực hiện chuyên môn. Không có khung trống 30 phút hợp lệ trong ca thử này.

## G5 và bàn giao

- G5 local đạt 28/28 trên bản làm việc, gồm lint, kiểu, 598 kiểm thử ứng dụng và 182 kiểm thử PostgreSQL, dựng web, kiểm gói, nâng cấp, truy cập, đổi quyền, hai quầy, ba kỳ và đổi ngày. Cả hai bước sao chép đều kiểm thu hồi quyền ngay khi xác nhận. Kết quả FORBIDDEN ở tình huống đó là chặn đúng yêu cầu. Lần đầu phát hiện thiếu hàng ánh xạ nhiệm vụ 7.60, đã sửa sổ công việc và chạy mới đủ 28 bước.
- Xem `ClinicFlow-OC07-760-review.html` ngoài kho mã. 41 tình huống, 82 ảnh chụp Chrome dùng dữ liệu thử. Phím mũi tên chuyển tình huống, chọn chiều rộng để đổi ảnh, dùng 1:1 để đọc chữ ở kích thước thật. Đã kiểm giải mã ảnh và bố cục trình xem 1440, 1024, 390 và 320 px. Clip `ClinicFlow-OC07-cau-hinh.webm` minh họa tương tác khi đặt thời hạn. Chưa đo mức độ dễ dùng ở cơ sở.
- Để kiểm riêng trên CSDL local thử đã cấu hình theo README, dùng các lệnh bên dưới. Hai lệnh đo không đặt CLINICFLOW_SHOTS và không chạy cùng lúc với chụp ảnh. Ca đổi hạn theo đồng hồ thật, phép đo trên bảng tạm và các phép ép tranh chấp bổ sung là kiểm riêng ngoài G5.

```powershell
npm run verify:local
node --env-file=.env scripts/oc07-shared-calendar.mjs --p1 --case=move --headed
node --env-file=.env scripts/oc07-shared-calendar.mjs --p1 --case=same --headed
node --env-file=.env scripts/oc07-desk-contention.mjs --surge --waiting=40 --headed
node --env-file=.env scripts/oc07-clinical-smoke.mjs --book-draft --course --measure-book
node --env-file=.env scripts/oc07-clinical-smoke.mjs --record-recheck --legacy-entry --measure-entry
```

Bước tiếp theo là thử tại quầy bằng dữ liệu giả, chọn thời hạn phù hợp dựa trên thời gian di chuyển thực tế và đối chiếu ba trường ở phần mềm đích. Chưa có cơ sở thay bước kiểm từng trường bằng một xác nhận chung. Chưa phát hành.

### Dấu vết G5

- Kết quả gốc tại `tmp/oc07-check-j12AY3/checks.json` · SHA-256 `f224d42351df618862487a7208a5d622de6dc869ce9f19596e29506b0f61c5bf`
- Nguồn local `f23120b0ae077afa67167962c5bf8aca7309ce4593b8778bb7498edbdca28a21`
- Bản dựng `060fef8299aeb189fa8411e82e53dfcaed90530de10ee336dffecaf8715a9d95`
