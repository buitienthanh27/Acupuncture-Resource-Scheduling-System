# ClinicFlow Web

**OC-07 · [G3 đã chốt 1.17A và 5.14A](Docs/process/evidence/oc07-g3-values-identity.md).** Đợt đầu dùng dữ liệu định danh đã đối chiếu, không bật ảnh căn cước. Bài thử ảnh chỉ dùng dữ liệu giả cô lập. Xem [kiểm quyền trước khi chạy UAT](deploy/uat/README.md). Báo cáo giá trị chỉ dùng nội bộ, còn chờ kiểm tải đích.

[Chuẩn bị VPS và CI/CD thử](deploy/uat/README.md) · [27 kịch bản nghiệm thu 9.4](Docs/process/evidence/oc07-94-vps.md)

Dùng Node.js 24.21.0, npm 12.2.2 và Docker Desktop ở chế độ Linux containers. Từ thư mục dự án, chạy PowerShell.

```powershell
npm.cmd ci
npm.cmd run web
```

Chỉ cần `npm.cmd ci` khi cài lần đầu hoặc khi thay lockfile. Lệnh web tạo hoặc giữ `.env`, khởi động PostgreSQL 18, build và in địa chỉ cùng mật khẩu thử của lần chạy. Dùng dữ liệu giả trong schema riêng của `clinicflow_test`. Nhấn Ctrl+C để dọn schema. Dừng dịch vụ kiểm thử bằng `npm.cmd run db:stop`. Giữ nguyên mật khẩu của volume đã tạo.

Mở [localhost:5173/login](http://localhost:5173/login). Dùng mật khẩu thử in trong terminal. Không nhập dữ liệu thật.

**Thử QR và Hồ sơ trên máy có PostgreSQL 18.** Sau khi cài thư viện, chạy `npm.cmd run web:trial`. Đặt `CLINICFLOW_DRILL_BIN` trỏ đến thư mục chứa `initdb`, `pg_ctl` của PostgreSQL 18 có sẵn btree_gist và pg_trgm, hoặc dùng `tmp/pgsql/bin`. Chế độ này khởi tạo cụm riêng chỉ trên máy, không cần Docker hay sửa `.env`. Hai cửa sổ Google Chrome tự đăng nhập `reception` và `discharge` trong hai phiên độc lập theo [phiếu kiểm QR và W9](Docs/process/evidence/oc07-mixed-trial.md). Đóng cả hai cửa sổ hoặc nhấn Ctrl+C để dọn phiên. Web tự dừng sau 60 phút. Lệnh tự kiểm trên máy có Google Chrome là `npm.cmd run test:mixed-trial`.

Dùng `npm.cmd run web -- --patients` khi cần review module Bệnh nhân với 1.200 hồ sơ giả. Chọn vị trí Tiếp nhận. Tìm “Mẫu danh sách dài” để thử phân trang, hoặc mở `WEB-LARGE-0026` để xem lịch sử. Trong Lượt hôm nay, `WEB-LARGE-0027` có hai lượt, `WEB-LARGE-0028` tạm vắng và `WEB-LARGE-0029` được hẹn quay lại.

| Tài khoản | Phạm vi |
|---|---|
| `owner`, `admin`, `leader` | Chủ phòng khám, Quản trị viên, Điều phối viên quầy |
| `reception`, `dispatch`, `doctor` | Tiếp nhận, Điều phối, Bác sĩ |
| `guide`, `guide2`, `tech`, `tech2` | Hai người Hướng dẫn và hai Kỹ thuật viên |
| `records`, `discharge` | Hai người phụ trách Hồ sơ. Chỉ `discharge` có thêm quyền ghi ra viện |

Để thử hai người đồng thời, mở một cửa sổ thường và một cửa sổ riêng tư. Các tab cùng hồ sơ dùng chung phiên. Tài khoản `doctor` có thể chuyển sang Hồ sơ ngay tại danh sách công việc. [Phạm vi đã kiểm và API mẫu vai trò](Docs/process/evidence/oc07-system-web-2026-12-23.md).

## Thử điều phối 10 lượt

Chạy `npm.cmd run web:dispatch` thay cho `npm.cmd run web`. Dùng mật khẩu thử in trong cửa sổ chạy web. Mỗi lần khởi động tạo dữ liệu giả riêng. Để thử tăng ca, chọn lúc ca mẫu và phần kéo dài còn nằm trong ngày.

1. Đăng nhập `dispatch`. Trong 10 lượt có mặt, **Chờ phân giường** hiển thị 4 lượt. CF7-06 (Kéo) và CF7-07 (Xoa bóp) có thể phân ngay. CF7-08 thiếu máy phù hợp, CF7-09 chờ hướng dẫn. G01 đang điều trị quá giờ dự kiến. Giường có chữ **Đề xuất** vẫn chưa được giữ.
2. Vào **Lịch tài nguyên → Khoảng trống → Lọc theo gói → Cứu**. Tìm khe 22 phút của KTV mẫu D. Gói cần 17 phút gồm đệm nên xếp được dù chưa đạt mục tiêu 30 phút. Quay lại **Phòng thủ thuật** để xem giường, máy và người phụ trách.
3. Trước khi phân, thử **Tăng ca** thêm 5 phút hai lần. Mở phiên riêng tư với `tech2`, vào **Giờ của tôi** và khai làm đến cuối ca mới. Kiểm tra lại khoảng trống ở phiên Điều phối.
4. Chọn CF7-06 → **Phân 2 lượt** và kiểm tra cả hai lượt trước khi xác nhận. Dùng `doctor2` → **Thực hiện thủ thuật** để làm bước Kéo được giao. Muốn thử khi bác sĩ bận, khởi động lại bộ dữ liệu mẫu. Trước khi phân giường, giao khám CF7-02 cho Bác sĩ mẫu B, vào `doctor2` → **Bàn khám**, xác nhận đo trên dữ liệu giả và bắt đầu khám. CF7-06 phải chờ bác sĩ.

Chạy `npm.cmd run test:web-dispatch` để kiểm tự động. [Kết quả và phạm vi đã thử](Docs/process/evidence/oc07-dispatch-751.md).

### Sơ đồ giường và Hướng dẫn

- Với bộ 10 lượt ở trên, đăng nhập `owner` hoặc `leader`, mở [Điều phối](http://localhost:5173/board). Dùng các tab hàng chờ hoặc tìm theo mã. Mở G01 để xem giờ thực tế, kế hoạch và nhật ký. Xem bàn khám qua bộ lọc giường. Hình có chữ **Đề xuất** chưa giữ giường.
- Ở [danh sách theo vị trí](http://localhost:5173/worklist), đăng nhập `dispatch`, chọn CF7-07 trong **Chờ phân giường**, mở **Xem chi tiết**, chọn người và **Giao hướng dẫn**. Trong phiên khác, đăng nhập `guide` và bấm **Đón người bệnh**. Khi cần, Điều phối bàn giao cho `guide2`. Người nhận mới cần đón lại. Hoàn tất hướng dẫn chỉ cập nhật trạng thái để xét phân giường.
- Chạy `npm.cmd run test:coordination` để kiểm sơ đồ, giao hướng dẫn và tranh chấp giường bằng dữ liệu thử độc lập. [Điều kiện và giới hạn](Docs/process/evidence/oc07-coordination-workspace.md).

### Phân thủ công và tự động

Dùng bộ 10 lượt ở trên. Mỗi cách dưới đây bắt đầu với một bộ dữ liệu mới.

- **Chọn một lượt**. Đăng nhập `dispatch`, vào **Chờ phân giường → CF7-06 → Phân thủ công**. Chọn G03 và Bác sĩ mẫu B, kiểm tra từng bước và thời điểm trả giường. Ghi lý do, chọn **Xem lại phân công → Xác nhận phân công**. CF7-07 vẫn ở hàng chờ. Nếu một trạm khác vừa phân, chọn **Tính lại** và kiểm tra lại lịch.
- **Phân tự động**. Chọn **Tự động → Bật tự động**. Máy chủ giữ giường cho CF7-06 và CF7-07. CF7-08 thiếu máy, CF7-09 chờ hướng dẫn. Các bước đã phân vẫn chờ người thực hiện bắt đầu. Chọn **Gợi ý** để dừng tự phân lượt mới, giữ nguyên việc đã giao.
- **Kiểm quyền**. Mở cửa sổ riêng tư với `proxy` để xem chế độ chung. Tài khoản thử này có thể duyệt phân công nhưng không được đổi chế độ. Nếu Auto đang tạm ngưng sau sự cố, người có quyền tiếp tục phải đối chiếu trước khi xác nhận.

Chạy `npm.cmd run test:dispatch-actions` để kiểm cả hai cách phân và tác vụ nền trên dữ liệu giả riêng. [Bằng chứng kiểm thử](Docs/process/evidence/oc07-dispatch-actions.md).

Chạy `npm.cmd run test:shared-calendar` để thử hai quầy cùng giao bác sĩ, giữ giường và kiểm giờ làm cá nhân trên PostgreSQL 18. Mỗi tình huống dùng dữ liệu giả riêng. [Lịch chung và nâng cấp 069](Docs/process/evidence/oc07-shared-calendar.md).

## Xem tổng quan vận hành

Dùng `npm.cmd run web:dispatch` và đăng nhập `owner`. Mở **Báo cáo → KPI vận hành → Tổng quan** hoặc vào [trang báo cáo](http://localhost:5173/reports/kpis). Mật khẩu thử nằm trong cửa sổ chạy web.

- **Trong kỳ** đếm lượt tiếp nhận, số bệnh nhân riêng biệt và buổi hoàn tất theo các mốc tương ứng. Chọn ngày, ca hoặc khoảng giờ rồi bấm **Áp dụng**. Mức sử dụng giường dựa trên thời gian điều trị thực. Nhập bù và gián đoạn nằm ở dòng riêng.
- **Lúc cập nhật** cho biết năm nhóm chờ tại quầy, số lượt và nhân viên đang hướng dẫn, trạng thái giường lúc đọc dữ liệu. Lượt đang hướng dẫn có thể đang chờ giường, không cộng hai chỉ số. Khi xem một ngày cũ, phần này vẫn phản ánh hiện tại. Bấm **Tải lại** để lấy số liệu mới.
- [Báo cáo ngày](http://localhost:5173/reports/daily) hiển thị một dòng mỗi lần thực hiện. Chọn ngày, nhân viên hoặc thủ thuật rồi bấm **Xem trước**. Khi có thủ thuật hoàn tất, mở **Theo nhân viên** và chọn một người để lọc, bấm tên kèm dấu × để bỏ lọc. Bàn giao vẫn tính một thủ thuật và hiển thị đủ người cùng tham gia. Chọn tên bệnh nhân để xem chi tiết. Chọn **Lưu Excel** và **Tải Excel** để tải qua trình duyệt.
- [Bệnh nhân ra viện](http://localhost:5173/reports/discharges) lọc ngày hoàn thiện nếu đang chờ, ngày ra viện nếu đã xác nhận. Chọn **Áp dụng**, mở từng đợt bằng tên bệnh nhân hoặc tải hai trang tính liên kết theo mã đợt. Trên điện thoại mở **Bộ lọc** trước. Dùng cùng tài khoản có quyền báo cáo ngày. Đây là [báo cáo nội bộ](Docs/process/evidence/oc07-internal-reports.md).
- Mở cửa sổ riêng tư, đăng nhập `dispatch`, chọn **Phân 2 lượt** và xác nhận. Trở lại báo cáo, tải lại. Chờ phân giường giảm từ 4 còn 2, đã phân tăng từ 1 lên 3. Tổng vẫn là 10 vì hai lượt chưa bắt đầu điều trị.
- **Hiệu suất và thời gian chờ** có cách tính từng chỉ số. **Xuất tổng hợp** tạo tệp Excel với các số trong kỳ và tại thời điểm xuất, không kèm định danh người bệnh.

Kiểm thử bằng `npm.cmd run test:overview`. [Bằng chứng](Docs/process/evidence/oc07-operational-overview.md).

## Thử bàn giao và phân nhóm

Chạy `npm.cmd run web:team` thay cho `npm.cmd run web` trên cùng cổng 5173. Bản này thêm KTV mẫu C (`tech3`), D (`tech4`) và năm lượt thử đã có chỉ định. Vào các phiên trình duyệt riêng hoặc đăng xuất để đổi người. Tất cả dùng mật khẩu thử in ở cửa sổ chạy web.

1. Với dữ liệu mới, vào `dispatch` → Chờ phân giường → chọn CF7-06 → **Phân 3 lượt**. Xem đủ người bệnh, giường, nhân viên, giờ và từng bước. **Quay lại** nếu muốn thử bàn giao trước. Xác nhận chỉ giữ nhóm xếp ngay, hai lượt xếp sau vẫn chờ. Muốn thử hai người cùng duyệt, dùng thêm phiên `proxy`.
2. Để thử bàn giao, bắt đầu từ dữ liệu mới khi KTV B còn trống. Vào `tech` → CF7-04 → **Thêm thao tác** → **Cần bàn giao**, ghi nội dung rồi gửi. Trong `dispatch`, mở **Cần nhận**, nhận báo cáo, mở **Xử lý lượt điều trị** và chọn KTV mẫu B. Nhập lý do và xác nhận bàn giao. Mở `tech2` để kiểm lại giường G01, giờ bắt đầu và hoàn tất. Người cũ không còn quyền xác nhận phần đã giao.
3. Hai bài thử dùng chung nhân lực nên kết quả xếp sẽ thay đổi sau thao tác. Muốn bắt đầu lại, dừng bằng Ctrl+C trong cửa sổ chạy web rồi chạy lại lệnh. Chạy tự động bằng `npm.cmd run test:team`, mỗi bài thử dùng bộ dữ liệu độc lập.

## Thử chỉ định kết hợp

Mở ba hồ sơ trình duyệt riêng trên [cùng trang đăng nhập](http://localhost:5173/login) hoặc đăng xuất để đổi người. Dùng bộ dữ liệu giả mới tạo bằng `npm run web`.

1. **Điều phối** (`dispatch`) mở **Chờ khám**, chọn **CF7-01** rồi **Giao khám** cho bác sĩ mẫu A.
2. **Bàn khám** (`doctor`) chọn lượt, xác nhận đã đo trong kịch bản thử và bắt đầu khám. Điền nhận định, chọn nhóm chính **Vai gáy**, mã bệnh minh họa, căn cứ thử rồi bấm **Áp dụng mẫu** để lấy gói **Điện châm + Cứu** (`PKG_EC`). Đối chiếu số buổi và thời lượng, tích **Cho phép chồng thủ thuật**, ký và xác nhận. Bỏ chọn sẽ xếp tuần tự.
3. **Điều phối** xem **Chờ phân giường**. Đối chiếu người, giường, máy và thời điểm từng pha trên **Lịch tài nguyên**. Xem **Phòng thủ thuật** hoặc trở về Bảng, kiểm tra toàn nhóm rồi xác nhận **Phân giường** kèm mã giường hoặc **Phân N lượt**.
4. **Kỹ thuật viên** (`tech2`) chọn CF7-01. Bắt đầu và hoàn tất thiết lập, chạy máy, đợi đủ đệm rồi bắt đầu phần trực tiếp. Hoàn tất phần chèn trước khi kết thúc máy. Thu máy, ghi nhận rời giường và xác nhận sạch sau thời gian vệ sinh. Đồng hồ không tự kết thúc bước nào. Nếu hoàn thành trước thời lượng dự kiến, kiểm tra công đoạn và ghi lý do để lưu đúng mốc thực.
5. **Khi cần hỗ trợ**, ở công đoạn chưa kết thúc chọn **Thêm thao tác**, chọn công đoạn, tình huống, nhập mô tả ngắn và **Gửi Điều phối**. Bên Điều phối chọn **Cần nhận** rồi chọn lượt và **Nhận xử lý**. Nếu cần bàn giao hoặc dừng, mở **Xử lý lượt điều trị** và xác nhận riêng theo quyền. Không bấm **Dừng máy** để gửi báo cáo. Đây là thao tác tạm dừng thực, cần bác sĩ duyệt mới chạy tiếp.

Cặp và năng lực minh họa chỉ được nạp trong môi trường thử. [Bằng chứng và phạm vi](Docs/process/evidence/oc07-clinical-ui.md).

## Thử hàng chờ duyệt chuyên môn

Bản demo hàng duyệt có lượt giả `CF7-01` đã gửi. Mở cùng địa chỉ [localhost:5173](http://localhost:5173/login) ở hai hồ sơ trình duyệt. Đăng nhập `doctor`, chọn Bàn khám và mở **Hàng chờ duyệt** để xử lý nhóm bệnh. Đăng nhập `doctor2` ở hồ sơ còn lại để xử lý chuỗi mã. Sau khi hoàn tất, `doctor` mở lại lượt và chọn **Ký bản đã duyệt**. Dùng tài khoản `owner` vào **Danh mục → Chính sách** để xem và tạo phiên bản có chế độ kiểm khác. Đổi chính sách trong ca thử làm cũ yêu cầu đang dựa trên phiên bản trước.

## Thử trả hồ sơ và ghi ra viện

Tiếp tục từ CF7-01 sau khi xác nhận sạch ở phần [Thử chỉ định kết hợp](#thử-chỉ-định-kết-hợp). Dùng các cửa sổ có phiên đăng nhập riêng hoặc lần lượt đăng xuất để đổi người. Tất cả thao tác diễn ra tại [Danh sách công việc](http://localhost:5173/worklist). CF7-05 là mẫu chưa có quyết định kết thúc để kiểm tra trạng thái thiếu căn cứ.

1. `doctor` vào **Bàn khám**, chọn **Xem xét kết thúc đợt**. Với kịch bản thử kết thúc sớm, chọn người nhận **Hồ sơ**, nhập căn cứ giả rồi **Kết thúc và giao hồ sơ**. Khi cần điều trị tiếp, để nguyên đợt đang mở.
2. `records` chọn CF7-01 rồi **Yêu cầu bổ sung**. Nhập mục thiếu và lý do, gửi yêu cầu. Hệ thống giữ hồ sơ chờ phản hồi.
3. `doctor` chọn **Cần bổ sung hồ sơ**, đọc yêu cầu, nhập nội dung rồi **Gửi bổ sung**. Bác sĩ khác không nhận việc này.
4. `records` kiểm tra phản hồi và đối chiếu giấy. Nếu đã đủ, chọn **Hoàn thiện hồ sơ**, sau đó **Bàn giao hồ sơ** cho **Hồ sơ có quyền ra viện**.
5. `discharge` kiểm tra quyết định chuyên môn, số buổi và trao đổi gần nhất. Nếu đã trả nhiều lần, mở **Trao đổi trước đó** để đối chiếu. Chọn **Ghi nhận ra viện** rồi xác nhận. Hồ sơ rời hàng việc, số buổi và giường giữ nguyên.

[Xem phạm vi kiểm thử và phần chưa nghiệm thu](Docs/process/evidence/oc07-record-workspace.md).

### Kết thúc sớm và đính chính giấy

Sau khi đã khởi động PostgreSQL thử và build web, chạy `node --env-file=.env scripts/oc07-clinical-smoke.mjs --paper-closure --headed`. Bộ thử tạo riêng ba đợt và gán hai quyền giấy chỉ trong schema giả. Chrome chuyển giữa Bác sĩ, Điều phối và Hồ sơ để diễn tập kết thúc ở 6/15 buổi, trả giấy, kiểm lại trước ra viện và đính chính sau ra viện. [Phạm vi 7.34](Docs/process/evidence/oc07-closure-paper.md)

## Thử Hệ thống

Đăng nhập `owner` rồi mở [Hệ thống](http://localhost:5173/users). Thử tạo một mẫu cho Hướng dẫn, gán cho `guide` đang đăng nhập ở cửa sổ riêng tư và quan sát phiên cũ bị thu hồi. [Cấu hình](http://localhost:5173/settings) có lịch tuần, ngày nghỉ và ví dụ cách tính kỳ. [Phiên đăng nhập](http://localhost:5173/sessions) dành riêng cho Chủ. Tài khoản thử và thay đổi chỉ tồn tại trong lần chạy này.

[Xem đánh giá Stitch](Docs/design/stitch/oc07-system-review.md) và [phạm vi đã kiểm](Docs/process/evidence/oc07-system-ui.md).

[Bố cục trên thiết bị hẹp và thử mất mạng](Docs/process/evidence/oc07-system-responsive.md). Cổng thử chỉ mở tại máy này. Để xem ở chiều ngang điện thoại, dùng chế độ mô phỏng thiết bị trong trình duyệt. Chọn menu Hệ thống phía trên để đổi trang.

## Kiểm tra

[Kiểm thử API Tiếp nhận OC-07](Docs/process/evidence/oc07-intake-receipts.md) gồm lưu riêng, tạo và nhận, kiểm sổ, ngừng nhận và đối chiếu khi mất phản hồi. Bản web thử nạp migration 070–076 khi tạo schema mới. Đăng nhập ở vị trí Tiếp nhận để mở Tiếp nhận, Danh sách bệnh nhân và Lượt hôm nay. Xem [luồng Bệnh nhân trên web](Docs/process/evidence/oc07-web-patient-workspace.md), [đo truy vấn hồ sơ](Docs/process/evidence/oc07-patient-directory.md) và [hợp đồng Tiếp nhận](Docs/architecture/03-backend-lld.md#oc-07--tiếp-nhận-trên-web).

| Lệnh | Phạm vi |
|---|---|
| `npm run prettier` | Kiểm tra định dạng trong `src`, `tests` và `eslint.config.mjs`. Dùng `npm run prettier:fix` để ghi lại các tệp được hỗ trợ. SQL và tài liệu giữ nguyên. |
| `npm run lint` | Kiểm tra JavaScript, TypeScript, React Hooks, Fast Refresh và ranh giới import. `npm run lint:fix` sửa các lỗi ESLint có thể tự sửa rồi kiểm tra kiến trúc. Rà lại diff sau khi chạy. |
| `npm run typecheck` | Kiểm tra kiểu TypeScript cho backend, frontend và kiểm thử desktop. |
| `npm test` | Unit, HTTP và component |
| `npm run test:pg` | PostgreSQL trong môi trường thử |
| `node scripts/oc07-restore-drill.mjs --load` | Sau khi dựng web và chuẩn bị PostgreSQL 18 thử, đo 20 phiên với báo cáo, lịch và tra cứu trong lúc sao lưu. [Điều kiện kiểm](Docs/process/oc07-gates-local.md) và [kết quả](Docs/process/evidence/oc07-gates-checks.md). Chạy riêng với bộ hồi quy để tránh nhiễu. |
| `npm run review:scope` | Rà [phạm vi đợt đầu](Docs/process/oc07-first-release.md), các phần hoãn và bằng chứng cần thu. |
| `npm run bench:reports:web -- --small` | Dựng lại web, thử 120 hồ sơ với 18 phiên HTTP và 2 ngữ cảnh Chrome. Chạy riêng trước hoặc sau G5. Bỏ `--small` để thử khối lớn. |
| `npm run verify:local` | Chạy [28 bước G5](Docs/process/evidence/oc07-e5d1e4e-regression.md) trên PostgreSQL 18 thử và Chrome hoặc Edge. Mỗi ca dùng dữ liệu giả riêng. Giữ riêng SHA-256 của `checks.json` in cuối lần đạt. Trong lúc chạy, không sửa mã hoặc dựng lại web. |
| `npm run verify:recovery` | Sau khi các bộ kiểm khác đã dừng, dựng web một lần rồi thử hoàn tác và đo 20 phiên khi sao lưu. Dùng hai cụm PostgreSQL 18 tạm riêng với công cụ trong `tmp/pgsql/bin` hoặc `CLINICFLOW_DRILL_BIN`. Đo thăm dò, không tính vào kết quả G5. |
| `node scripts/web/local-handoff.mjs <thư-mục-lần-kiểm> <sha256-checks>` | Chạy từ mã nguồn tin cậy. Chọn thư mục `tmp/oc07-check-…` có `checks.json`, `inventory.json` và `candidate/`. Đối chiếu 28 bước theo đúng thứ tự, schema, migration và từng tệp với dấu đã lưu riêng. Kết quả chỉ dùng cho rà soát local. |
| `node scripts/web/review-local.mjs <thư-mục-lần-kiểm> <sha256-checks> <commit-40-ký-tự>` | [Chuẩn bị 9.4](Docs/process/evidence/oc07-003ab7c-local.md). Dùng dấu và mã commit đã lưu riêng, kiểm gói G5 trên mã sạch và đối chiếu từng mã còn mở của OC-07. Không tự quyết định phát hành. |
| `node scripts/web/review-local.mjs <thư-mục-lần-kiểm> <sha256-checks> <commit-40-ký-tự> <thư-mục-gói> <sha256-tar>` | [9.4 · Đối chiếu gói chuyển giao](Docs/process/evidence/oc07-899cc62-local.md). Đặt `clinicflow.tar.gz` và `inventory.json` cạnh nhau. Lấy SHA-256 tệp nén từ bản ghi đóng gói độc lập. So toàn bộ tệp, lô migration và commit với G5 sạch. Không chạy mã trong gói. |
| `node --env-file=.env scripts/oc07-clinical-smoke.mjs --insert-rule-ui --headed` | Sau khi dựng web trên CSDL thử, mở Chrome kiểm [8.25](Docs/process/evidence/oc07-003ab7c-local.md). Ngừng cặp trong Danh mục, theo dõi SSE tại Điều phối và Thực hiện. |
| `node scripts/web/candidate.mjs <thư-mục-candidate> <sha256>` | Kiểm lại bản sao nguyên vẹn bằng dấu `candidate.sha256` đã lưu riêng từ lượt đạt. Không cài phụ thuộc hay thêm tệp vào thư mục dùng để đối chiếu. |
| `npm run test:station:web -- --rights --renew --disconnect --headed` | Chrome thử ba phiên Hướng dẫn, hai trạm Điều phối giả lập, mất mạng, tải mẫu Excel và đổi người trên trạm dùng chung. [8.25](Docs/process/evidence/oc07-8eaeef3-local.md) kiểm gỡ quyền khi lệnh đổi chế độ đang gửi, SSE và gửi lặp. Chạy riêng với `--upgrade`. Chỉ dùng CSDL thử cô lập. |
| `npm run test:report-stations` | [Đối soát báo cáo trên hai trạm](Docs/process/evidence/oc07-report-stations.md), Excel, thay đổi cấu hình và thu hồi quyền trong PostgreSQL thử. Thêm `-- --headed` để xem Chrome. |
| `npm run test:journey` | Diễn tập HTTPS một lượt qua sáu vị trí bằng dữ liệu giả, gồm chờ đủ thời gian vệ sinh. Cần PostgreSQL thử đang chạy. |
| `npm run test:three-periods` | [Diễn tập 8.20](Docs/process/evidence/oc07-three-periods.md) trên đợt giả qua ba kỳ xuất. Dùng đồng hồ thật cho vệ sinh và chuyển giường, đối chiếu năm tệp trong `tmp/oc07-periods-*`. Không kết nối phần mềm cũ. |
| `npm run test:period-review -- --headed` | [Đối chiếu kỳ và báo cáo ngày 7.46](Docs/process/evidence/oc07-period-review.md) trong Chrome, trên hai kỳ của đợt giả. Quyền xem thử chỉ có ở kịch bản này. Đặt `CLINICFLOW_SHOTS` để lưu 36 ảnh. |
| `npm run test:web-upgrade` | [Diễn tập 5.3](Docs/process/evidence/oc07-53-upgrade-restore.md) trên dữ liệu giả. Kiểm cả cài mới, nâng cấp 26 → 54 bảng, hoàn tác và phục hồi bản sao vật lý trước và sau nâng cấp. Cần CSDL thử và bộ công cụ PostgreSQL 18. Chỉ kiểm manifest bằng `npm run test:web-schema`. |
| `npm run test:web-rollback` | [8.4 trước ghi mới](Docs/process/evidence/oc07-web-pitr.md). Trên cụm tạm, kiểm quay lui 26 → 54 → 26 bảng, thu hồi phiên và chỉ mở lại một nguồn ghi. |
| `node scripts/web/wal-status.mjs <cấu-hình-WAL> <giây>` | [Kiểm hàng đợi, bản chưa công bố và dung lượng](Docs/process/evidence/oc07-fff666d-local.md). Chạy tại máy PostgreSQL, chỉ đọc. |
| `node scripts/web/onedrive.mjs --verify-range <cấu-hình> <sha256> <đoạn-đầu> <đoạn-cuối>` | [Kiểm bản sao khi mất máy nguồn](Docs/process/evidence/oc07-onedrive.md). Dùng biên nhận độc lập và tên hai đoạn WAL theo mốc cần phục hồi. |
| `npm run test:web-onedrive` | [8.8–8.10 và 8.24](Docs/process/evidence/oc07-onedrive.md). Mô phỏng Microsoft Graph tại máy, tải lại hai bản mã hóa và WAL, khôi phục PostgreSQL 18 và đối chiếu tới giao dịch cuối. Chỉ dùng dữ liệu giả. |
| `npm run test:web-pitr` | [8.10, 8.23 và 8.24](Docs/process/evidence/oc07-web-pitr.md). PostgreSQL 18 tự lưu WAL mã hóa. Kiểm cảnh báo thiếu bản thứ hai, thiếu chỗ và dấu hai bản trước khi chạy bù. Khôi phục độc lập cả hai bản sao tới cùng mốc và kiểm giao dịch ngay sau mốc bị loại. Chỉ dùng dữ liệu giả và công cụ PostgreSQL trong `tmp/pgsql/bin` hoặc `CLINICFLOW_DRILL_BIN`. |
| `npm run test:restore-drill` | [Diễn tập 8.5 và 8.18](Docs/process/evidence/oc07-restored-periods.md) trên PostgreSQL 18 dùng một lần. So hai bản sao với nguồn, kiểm quyền và nhắc kỳ sau phục hồi. |
| `npm run test:station-load` | [Đo tải API khi sao lưu](Docs/process/evidence/oc07-local-operations.md) trên cụm dùng một lần, cần bộ công cụ PostgreSQL 18. Khi có ghi mới sau bản sao cuối, cả hai bản phải giữ cô lập. |
| `npm run test:web` | Trình duyệt trên web local |
| `npm run test:catalog` | Nhóm bệnh, bệnh chi tiết, phiên bản mẫu, phòng, trạm và máy với PostgreSQL và trình duyệt |
| `npm run bench:catalog` | [Thử Drizzle và SQL](Docs/process/evidence/oc07-drizzle-pilot.md) trên cùng dữ liệu giả trong schema cô lập của clinicflow_test. Chỉ đo repository, không đổi migration. |
| `npm run bench:patients` | [Đo truy vấn hồ sơ và lượt hôm nay](Docs/process/evidence/oc07-web-patient-workspace.md) trước và sau 072–073 trên 51.001 hồ sơ và 254.999 lượt giả trong schema tạm. Cần PostgreSQL thử đang chạy. |
| `npm run test:system` | Tài khoản, mẫu, phiên, lịch, cấu hình, nhật ký và tương tác trình duyệt |
| `npm run test:layout` | 18 trạng thái ở 21 kích thước, chạm và xoay màn hình |
| `npm run test:reconnect` | Sai đích, mất mạng, khôi phục nháp đúng phiên và xung đột |
| `npm run test:roles` | Sáu vị trí trên cùng website, đổi quyền và thu hồi phiên |
| `npm run test:flow` | Luồng nghiệp vụ OC-07 qua API |
| `npm run test:clinical` | Chromium với ba phiên độc lập, ký tuần tự hoặc kết hợp, xung đột, máy tạm dừng và vệ sinh. Có chờ đệm theo đồng hồ thật. |

### Đối chiếu ZIP GitHub cho 9.4

Trước khi chạy G5 trên Windows, dùng bản sao sạch của đúng commit và thư mục dựng riêng nếu đang phát triển song song. Kiểm nhanh bằng `git ls-files --eol scripts/web-migrations.mjs scripts/web/*.mjs scripts/web/clinicflow-backup.crontab.example`. Các tệp đưa vào gói cần có `w/lf`. Với commit cũ chưa chỉ định LF, tạo bản sao mới bằng `git clone --config core.autocrlf=input --branch main <nguồn> <thư-mục-mới>` rồi kiểm lại mã commit. Giữ nguyên dấu, gói và biên nhận đã sinh khi điều tra sai lệch.

Dùng mã nguồn tin cậy ở thư mục gốc có lịch sử Git của commit được thử. Giữ riêng mã SHA-256 in cuối lượt G5. Tải ZIP gốc của workflow **ClinicFlow web** trên nhánh `main` về `tmp/`. Không đổi tên nội dung, không giải nén rồi nén lại. Lấy mã số lần chạy từ liên kết GitHub Actions. Lệnh đọc metadata công khai từ GitHub bằng mã lần chạy, đọc bản G5 và ZIP trên máy, trả JSON ra màn hình.

```text
node scripts/web/review-github.mjs <thư-mục-G5> <sha256-checks> <commit-40-ký-tự> <mã-lần-chạy> <đường-dẫn-zip>
```

Đối chiếu các dấu riêng cho ZIP và tar, danh mục tệp với G5, lô migration và phạm vi từ đúng commit. Lệnh dừng nếu thiếu metadata, gói hết hạn, sai nhánh, khác lần đóng gói hoặc không khớp phiên bản. Khi GitHub không truy cập được, lệnh `review-local.mjs` ở trên vẫn kiểm được tệp nén với dấu độc lập. Phần nguồn gốc ZIP còn phải kiểm sau. Kết quả local luôn giữ `releaseDecision` là `null`. [Biên bản mẫu](Docs/process/evidence/oc07-10f328b-local.md).

**Xem kiểm thử tự động trên màn hình.** Khi PostgreSQL thử đã chạy và có bản build web, truyền `--headed` vào kịch bản muốn xem. Playwright mở Chrome hoặc Edge và chuyển cửa sổ theo trạm đang thao tác. Dùng schema giả riêng trong `clinicflow_test` và cổng tạm.

```powershell
node --env-file=.env scripts/web-access-smoke.mjs --headed
node --env-file=.env scripts/oc07-clinical-smoke.mjs --course-tracking --headed
node --env-file=.env scripts/oc07-clinical-smoke.mjs --self-resume --headed
node --env-file=.env scripts/oc07-clinical-smoke.mjs --combined-discharge --headed
node --env-file=.env scripts/oc07-clinical-smoke.mjs --shared-exit --headed
node --env-file=.env scripts/oc07-clinical-smoke.mjs --proxy-completion --headed
```

Kịch bản tìm bản build tại `dist/web`. Nếu đã dựng vào thư mục khác, đặt `CLINICFLOW_WEB_ASSETS` trỏ tới thư mục đó trước khi chạy.

## Tra cứu

- [Quyết định hiện hành](Docs/process/current.md) và [phạm vi website](Docs/requirements/oc07-web-review.md)
- [Bệnh và mẫu liệu trình](http://localhost:5173/catalog/conditions) · [Phòng](http://localhost:5173/resources/rooms) · [Phạm vi danh mục thử](Docs/requirements/oc07-catalog.md). Dùng `owner` hoặc `admin` để chỉnh. Tìm “moi co” để xem hai bệnh chi tiết trong nhóm Cổ. Dữ liệu mẫu không cấp quyền kết hợp thủ thuật.
- [Bệnh nhân OC-07 · ba màn hình, BN01A–BN08A và ngoại lệ cần chốt](Docs/requirements/oc07-patient-review.md)
- [OpenSpec OC-07](openspec/changes/enable-multi-workstation-clinic-workflow/proposal.md) và [kiến trúc VPS](Docs/architecture/08-web-vps.md)
- [Quy trình kiểm tra và bàn giao](Docs/process/handbook.md)

Mã Windows còn dùng để kiểm tra hồi quy. Không xóa toàn bộ `tmp` vì dịch vụ PostgreSQL của bản Windows vẫn dùng một thư mục trong đó.
