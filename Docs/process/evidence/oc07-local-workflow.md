# OC-07 · Kiểm tra từ tiếp nhận đến ghi ra viện

Ngày 27/12/2026. Bản thử trên máy phát triển sau commit `cd01e22`. Dữ liệu giả. Chưa nghiệm thu tại phòng khám, chưa cài máy chủ hoặc mở phát hành.

## Cách xem lại trên web

| Vị trí và đường vào | Thao tác | Kết quả đã kiểm |
|---|---|---|
| Tiếp nhận → Bệnh nhân → Mở hồ sơ → Xem theo khoảng ngày | Tìm theo mã, xem tên và mã trên cửa sổ, đối chiếu lượt | Đã hoàn tất lượt và đã ghi ra viện là hai thông tin riêng. Chỉ khi có thời điểm ghi mới hiện số đợt, giờ Việt Nam, ngày ghi và tên người ghi. Không hiện nút chuyển trang khi chỉ có một trang. |
| Hồ sơ → Danh sách công việc | Mở hồ sơ được giao và kiểm giấy | Chỉ người có cả hai quyền mới thấy lựa chọn gộp. Chọn hoàn thiện riêng vẫn chờ ghi ra viện. Escape đóng xác nhận và trả focus. |
| Hồ sơ → Kiểm tra đính chính | So bản trước và sau, yêu cầu bổ sung, kiểm lại | Trước ra viện, giấy cần bổ sung hoặc chưa kiểm chặn thao tác. Sau ra viện, đính chính chỉ mở việc rà lại. Không sửa người ghi, thời điểm, quyết định và số buổi. |
| Báo cáo → Ra viện | Lọc ngày và mở một đợt | Khi còn chờ dùng mốc hoàn thiện. Khi đã ra viện dùng mốc ghi ra viện. Kiểm thời điểm và người theo dữ liệu PostgreSQL. Trạm không có quyền báo cáo bị từ chối. |
| Thực hiện → Đăng xuất | Kiểm tra ghi và rời máy trong điều kiện lỗi | Đăng xuất riêng giữ công đoạn. Khi chưa rõ kết quả, người sau không được đọc hay gửi lại lệnh. Người ban đầu đối chiếu đúng biên nhận khi đăng nhập lại. |

Phần giao diện sửa lần này nằm trong lịch sử Tiếp nhận. Các màn còn lại được kiểm hồi quy. Kiểm Chrome ở 1440 × 900, 1024 × 768, 390 × 844 và 320 × 680 với các ngữ cảnh chuột, cảm ứng, giảm chuyển động và bàn phím. Xem ảnh của các ca độc lập theo thư mục `combined-discharge`, `record-recheck`, `paper-closure` và `shared-exit` khi chạy lại. Ảnh không mô tả cùng một người bệnh liên tục.

### Phạm vi thông tin

- POS-05-S2. Giữ điều kiện của API `POST /api/v1/patients/activity` tại Tiếp nhận với LOOKUP và READ_DETAIL. Trả thêm `discharge` ở từng lượt. Giá trị null khi chưa ghi, hoặc `{courseNo, at, by}` của đúng đợt. Nhiều lượt cùng đợt có thể hiện cùng mốc. Không đếm số dòng này thành số lần ra viện. Không trả quyết định, lý do, ID người ghi hoặc dữ liệu của đợt khác trong trường mới.
- Mốc ghi lấy từ `treatment_courses.discharge_recorded_at`. Tên hiện tại của tài khoản lấy qua `discharge_recorded_by`, chưa có bản chụp tên tại thời điểm ghi. Quyền xem không cấp quyền xác nhận, không mở quyền đọc báo cáo. Giữ nguyên hợp đồng ghi, phân công, kiểm phiên bản và quy tắc chuyên môn.
- [Bản trích 2.m4a](../../requirements/oc07-2026-12-22/2.md) 00:00–00:55 mô tả các vị trí. [Bản trích 5.m4a](../../requirements/oc07-2026-12-22/5.md) 00:00–05:00 và 07:40–12:25 nói về lịch và người có mặt, 55:00–57:30 nêu nhập muộn, hoàn thiện và tra ngày ra viện.
- [Luật Khám bệnh, chữa bệnh 15/2023/QH15](https://datafiles.chinhphu.vn/cpp/files/vbpq/2023/01/15-qh.signed.pdf), Điều 69, 76–77 và [Thông tư 32/2023/TT-BYT](https://soytequangninh.gov.vn/upload/1002610/20240105/Thong_tu_32_2023_TT-BYT_Quy_dinh_chi_tiet_mot_so_dieu_cua_Luat_Kham_benh_chua_benh_df434dafab.pdf#page=41), Điều 52 khoản 2 điểm a, b, d làm căn cứ rà bảo mật, tính chính xác, thời gian và người ghi. Đây là mốc vận hành khách hàng yêu cầu. Không suy ra điều trị nội trú, chứng từ ra viện hợp pháp, phạm vi hành nghề hay điều kiện thanh toán. Cần xác minh loại hình cơ sở và văn bản sửa đổi còn áp dụng trước triển khai thật.

## 8.14 · Một lượt liên tục qua sáu vị trí

Chạy `npm run test:journey`. [Kịch bản HTTPS](../../../scripts/oc07-journey.mjs) khởi đầu từ hàng chờ rỗng, chứng thư thử, 9 phiên theo tài khoản trên loopback. Dữ liệu tạo bằng lệnh nghiệp vụ sau khi nạp danh mục, nhân sự và cấu hình thử vào schema riêng.

| Bước | Tài khoản thử và ràng buộc được kiểm |
|---|---|
| 1. Tiếp nhận | nurse chọn TEST-B trong hai người trùng tên và năm sinh. Gửi lại cùng khóa chỉ có một lượt. TEST-A không có lượt. Ghi đã đo theo quyền riêng. |
| 2. Bàn khám | Bác sĩ được giao bắt đầu và ký chỉ định, bác sĩ còn lại bị chặn. Đối chiếu thời gian giữ bàn và người theo cấu hình tại lúc khám. |
| 3. Điều phối và Hướng dẫn | dispatch giao đích danh, guide nhận và hoàn tất. Khi đang hướng dẫn chưa có phương án làm ngay. Sau đó thử phương án một người đủ năng lực. |
| 4. Thực hiện | Hai tài khoản KTV. Một người bắt đầu, bàn giao trong pha cuối. Lệnh cũ mất hiệu lực, người nhận hoàn tất và thử gửi lặp. Kiểm thứ tự hai đoạn người thực hiện, ba pha, một thủ thuật, một buổi. Không xác nhận sạch sớm. Sau thời gian thực cấu hình 1 phút, giường sẵn sàng. |
| 5. Kết thúc đợt | Bác sĩ chuyển đúng người làm Hồ sơ. Tài khoản records không được giao không xem được lượt. discharge yêu cầu bổ sung. Người nhận và bác sĩ khác không được trả lời thay bác sĩ phụ trách. |
| 6. Hoàn thiện và ghi ra viện | Còn yêu cầu thì chặn. Bác sĩ bổ sung, người được giao kiểm, hoàn thiện, ghi ra viện. Thử lặp cùng khóa và khóa khác. Nhật ký đúng một lần hoàn thiện và một lần ghi ra viện. Không thay chỉ định, số buổi, các đoạn giờ và người thực hiện. |
| 7. Đối chiếu | Quầy đọc đúng người và đợt. Truy vấn cùng lượt nhưng ID người trùng tên trả rỗng. Hồ sơ không được dùng quyền lịch sử của Tiếp nhận. Giờ và người ghi trùng nguồn. |

## 8.12 · Đo tải local

[Kiểm tải](../../../scripts/demo/desk-load.mjs) bằng `npm run test:station-load` trên PostgreSQL 18.7 thử riêng. Windows, Ryzen 7 8845HS, 16 luồng, RAM khoảng 15 GiB, Node 24.21.0. Dùng phân vị gần nhất làm tròn lên. Hai đợt kế tiếp nhau, mỗi đợt 20 phiên. Không cộng thành 40 người.

| Nhóm API | Lượt đầu, mẫu / p95 ms | Lặp, mẫu / p95 ms | Khi chạy sao lưu, mẫu / p95 ms |
|---|---:|---:|---:|
| HTTPS, danh sách việc và SSE | 20 / 227 | 120 / 100 | 400 / 170 |
| HTTP local, tìm theo mã | 4 / 210 | 40 / 62 | 96 / 79 |
| HTTP local, lấy phương án điều phối | 1 / 248 | 10 / 87 | 24 / 102 |
| HTTP local, dự báo | 1 / 204 | 10 / 169 | 24 / 208 |
| HTTP local, danh sách việc nền | 14 / 235 | 140 / 47 | 336 / 59 |

- 540 + 700 yêu cầu thành công, không có lỗi ngoài dự kiến. RSS Node cao nhất lấy mẫu lần lượt 200 và 290 MiB, gồm cả trình tạo tải. Không đo đỉnh của cụm DB. Khi thu hồi một trạm HTTPS, luồng đóng sau 8 ms, 19 trạm khác vẫn vào được.
- Đợt HTTP có 4 người tìm theo mã, một Điều phối, một tài khoản xem dự báo và 14 phiên danh sách. Có 4 lượt trên bảng, 10 tài nguyên. Đo từ gửi yêu cầu đến khi nhận và kiểm tra dữ liệu. Số lệnh, số lượt, giữ chỗ, phiên điều trị và revision không đổi sau phần đọc. Mỗi đợt sao lưu dùng đường dẫn riêng. Phục hồi kiểm tra hai bản, mỗi bản 54 bảng, 10 bệnh nhân, 10 lượt, 6 chỉ định, 22 nhật ký.
- Dự báo với 100% gói PKG_M và 20% khám đầu cho trạng thái UNCERTAIN. Trong 3 lượt chờ, 3 chưa đủ căn cứ. Số nhận thêm 2 phụ thuộc giả định. Không dùng để quyết định nhận tự động. Một mẫu đầu chỉ là quan sát. Chưa đo SLA, tải báo cáo, thiết bị thật hay độ trễ WAN.

### Truy vấn lịch sử và chi phí ghi

Chạy `npm run bench:patients` với 51.001 người, 254.999 lượt, một người có 5.004 lượt và 1.001 hồ sơ trùng tiêu chí. Mỗi ô dưới là trung vị thời gian thực thi trong PostgreSQL tính bằng ms và tổng khối shared hit + read qua 5 lần EXPLAIN ANALYZE BUFFERS. Không quy đổi số khối này thành số lần đọc ổ đĩa.

| Truy vấn | Trước 072–073 | Sau 072–073 |
|---|---:|---:|
| Mã | 120,404 / 1.092 | 0,861 / 110 |
| Tên | 120,916 / 1.092 | 0,798 / 114 |
| Lịch sử, trang 1 | 4,651 / 196 | 0,208 / 62 |
| Lịch sử, trang 2 | 4,958 / 271 | 0,161 / 62 |
| So trùng trước ghi, đủ 1.001 kết quả | 9,228 / 2.476 | 9,773 / 2.476 |

Lần đầu thêm thông tin ra viện, ghép cả lịch sử trước khi phân trang đã tốn 10.149 khối với các chỉ mục hiện hành. [Truy vấn sau chỉnh](../../../src/backend/infrastructure/repositories/clinical/patient-identity.ts) giới hạn lượt trước, dùng visits_patient_days, rồi mới lấy đợt theo khóa liên kết người bệnh và đợt, tài khoản và khám. Kiểm cùng thứ tự ngày, giờ, ID. Đối chiếu 51 ID từ hai trang 25 dòng cùng một dòng xem trước với một truy vấn độc lập, so toàn bộ kết quả trước và sau bật chỉ mục. Không thêm chỉ mục hay migration mới.

Bảy chỉ mục hiện hành chiếm khoảng 38,4 MiB trên bộ thử. Thời gian ghi 1.000 dòng trước và sau lần lượt là thêm người 11,408 và 41,221 ms, cập nhật người 14,563 và 60,335 ms, thêm lượt 34,443 và 44,273 ms. Hai truy vấn so trùng không cho thấy lợi ích đáng kể. Đánh giá lại trên phân bố và tần suất ghi tại cơ sở trước khi đổi chỉ mục.

## 8.16 · Dùng chung trạm

Đã thử đổi quyền, đăng xuất riêng, phiên bản công đoạn thay đổi từ máy khác, lỗi trước khi ghi, lỗi thu hồi phiên và mất phản hồi sau commit. HTTP 503 là lỗi mô phỏng. Khi thu hồi lỗi, công đoạn, biên nhận và nhật ký cùng hoàn tác. Khi đã ghi, chỉ có một kết quả, phiên trạm khác vẫn hoạt động. Màn hình người sau không mở được dữ liệu hay thao tác của phiên cũ. Thử cả phân quyền đính chính trước và sau ra viện, lưu trùng, chuyển người phụ trách và 6 biên nhận về thời gian, người thực hiện. Chưa thay cho thử thiết bị dùng chung thực tế.

## 9.1 · Kiểm lại bản web local

Dùng Node 24.21.0, Chrome hoặc Edge và PostgreSQL 18 thử riêng với cấu hình clinicflow_test như [README](../../../README.md). Chạy `npm run verify:local`. [Script kiểm tra](../../../scripts/oc07-verify-local.mjs) dừng ngay khi có lỗi, kiểm lại revision mã nguồn ở cuối, ghi mã thoát, thời gian và ảnh vào thư mục mới `tmp/oc07-check-*`. Khi thử tên DB khác, script từ chối trước khi chạy. Không cài dịch vụ, không chạy migration trên DB thật, không đẩy dữ liệu.

- Ngày 27/12/2026 từ 15:39 đến 15:46 giờ Việt Nam, `npm run verify:local` đạt 12/12 bước trong khoảng 7 phút 02 giây. Mã thoát từng bước và thời gian ở `tmp/oc07-check-s0LOMZ/checks.json` trên máy kiểm. 192 ảnh PNG từ lần chạy tổng. Bản duyệt 48 ảnh của các lượt kiểm độc lập trên cùng phiên bản giao diện, chọn 12 tình huống ở bốn cỡ.
- OpenSpec strict đạt 12/12, schema intent-driven hợp lệ, doctor báo healthy và `node scripts/check-process.mjs` đạt 9/9. Không dùng kết quả kiểm cấu trúc này để tự đóng tiêu chí tại cơ sở.
- Bản nguồn kiểm tra dựa trên `cd01e2281cb6b04134c7a7ee34e449c0ba8b48a9` kèm thay đổi chưa commit. Dấu nhận diện mã và test cục bộ `a646a46c3a2391f6fd026683c0b3a6a0e1d82c8506ce7f7b8cd8b462088c6c49`. Dấu này phụ thuộc Git diff và tệp mới, không bao gồm báo cáo và OpenSpec.
- Lint, biên phụ thuộc, typecheck và build web đạt. Vitest đạt 528/528 kiểm thử ứng dụng trong 79 tệp và 179/179 PostgreSQL trong 57 tệp. Tạo mới và nâng cấp qua 39 migration cho cùng cấu trúc 54 bảng `39a4187bb0fe72b46a6941dbed1cc5fd7858fcfcb6a31de78e7ca48458c16c19`, giữ 5 bệnh nhân, 5 lượt, 4 chỉ định, 19 nhật ký và thu hồi 3 phiên cũ.
- Kiểm độc lập Chrome qua 5 kịch bản combined-discharge, record-recheck, paper-closure, shared-exit và web-access đạt. Có 1.200 hồ sơ trên 24 trang, hai người nhập trùng, mất phản hồi và thu hồi quyền. Nhóm hồ sơ đã chạy thêm bản có cửa sổ bằng `node --env-file=.env scripts/oc07-clinical-smoke.mjs --combined-discharge --headed` sau build.
- Các phép kiểm riêng ngoài lệnh tổng gồm tải, benchmark, OpenSpec và `npm audit --omit=dev`. npm không báo lỗ hổng trong phụ thuộc chạy ứng dụng tại lần tra này. Chưa đánh giá toàn bộ bảo mật môi trường vận hành.
- Nhóm phát triển đã sửa trường ra viện bị thiếu và chi phí ghép bảng, chạy lại các kiểm tra liên quan. Cảnh báo còn lại của Vite về chỉ thị use client của thư viện và bundle chính 702,05 kB sau nén gọn, 223,32 kB gzip. Cần đo thời gian mở trang trên thiết bị đích trước khi quyết định tách thêm.
- Chủ dự án cần duyệt cách gọi mốc ghi ra viện, thao tác ở quầy và tải thực. Tiếp theo đối chiếu báo cáo và cấu hình trên hai trạm theo 8.17, kiểm riêng ARC-05 theo 9.2. Giữ mở 8.12, 8.14, 8.16 và 9.1 đến khi đủ bằng chứng và duyệt tương ứng.

## Những điểm chờ quyết định theo LAN-06-S1

| Phạm vi | Rủi ro còn lại | Người cần tham gia | Quyết định hiện tại |
|---|---|---|---|
| Tải và báo cáo 8.12, 8.17 | Hai nhóm phiên giả dùng chung máy, chưa đủ dữ liệu xác định tải cao điểm và độ trễ khi xuất | Chủ dự án cung cấp số liệu, nhóm phát triển đo lại | Giữ các số đo làm mốc local, chưa kết luận đạt NFR |
| Quy trình 8.14, 8.16 | Khác biệt thao tác, quyền và mạng trên thiết bị tại cơ sở | Đại diện sáu vị trí, chủ dự án | Chưa ký nghiệm thu. Chờ diễn tập tại cơ sở |
| Truy cập từ xa và phục hồi | Chưa kiểm DNS, TLS, mạng đứt, lịch sao lưu và phục hồi trên hạ tầng đích | Người vận hành, chủ dự án | Hoãn đến khi có máy thử và quyền truy cập thích hợp |
| G5 và bàn giao | Còn thay đổi chưa commit, chưa có định danh bản được phép phát hành | Nhóm phát triển rà riêng ARC-05, chủ dự án duyệt | Chỉ chạy local. Chưa push, archive hoặc triển khai |

Nếu cần quay lại bản trước để so sánh, dùng bản dựng sạch của `cd01e22` trong thư mục tách biệt. Phần thay đổi sau mốc này không có migration. Không hoàn tác dữ liệu điều trị hoặc đặt lại kho đang có chỉnh sửa.
