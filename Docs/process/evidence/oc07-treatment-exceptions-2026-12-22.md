# OC-07 · Ngoại lệ điều trị, nhiều pha và khoảng trống

Ngày 22/12/2026. [Phạm vi đã giao](../records.md#oc07-treatment-exceptions-20261222) · [Kế hoạch](../../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) · [POS-09/13/14/29](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md).

## Cách đối chiếu khi chạy web local

Dùng nhánh main tại `053ded3` cùng thay đổi cục bộ. Windows, Node.js 24.21.0, npm 12.2.2, PostgreSQL 18 trong Docker Linux tại 127.0.0.1 cổng 55438. Mọi hồ sơ và tài khoản đều là dữ liệu giả. Kịch bản [HTTPS và PostgreSQL](../../../tests/integration/oc07-web-access.test.ts) dùng vai trò runtime riêng với chứng thư thử. Chạy trong PowerShell tại thư mục dự án sau khi khởi động Docker Desktop.

```powershell
npm.cmd run test:flow
```

Các lệnh ghi dưới đây dùng POST /api/v1/flow, trừ các lệnh ký và dùng lại chỉ định ở /api/v1/visits/{visitId}/confirm-order. Gửi khóa chống lặp, phiên hợp lệ, phiên bản cấu hình, mốc phục hồi và phiên bản lượt hoặc phiên điều trị. Dùng GET /api/v1/flow/{visitId} để lấy trạng thái theo quyền. Khi mất phản hồi, phát lại cùng khóa và nội dung. Khi đã có cập nhật khác, đọc lại trước quyết định mới.

| Tình huống | Quyền và cách làm | Dữ liệu cần kiểm |
|---|---|---|
| Đã đủ số buổi của đợt | Điều phối có ACK_OVERRUN kiểm số đã thực hiện, tổng duyệt, số dự kiến và lý do | Chỉ có hiệu lực với đúng lượt, phiên bản đợt và tiến độ. Không tăng tổng, không bỏ đối chiếu sổ hoặc đo huyết áp. |
| Đã hết suất ngày | Bác sĩ ký chỉ định dùng APPROVE_DAY, nêu ngày, tổng gồm lần đầu và căn cứ | Bảng patient_day_limits chỉ cho runtime đọc và thêm. Phạm vi là bệnh nhân và ngày Việt Nam, không theo ca hoặc mã bệnh. Kiểm lại khi lập phương án và trước lần bắt đầu đầu tiên. |
| Đã tiếp xúc giường | Kỹ thuật viên chính dùng BED_CONTACT nếu cần ghi trước | Chưa tiêu suất, không cho tính buổi. Nếu chưa ghi riêng, lần START_STEP đầu ghi tiếp xúc nguyên tử. |
| Bàn giao khi đang làm | Điều phối chọn người nhận và ghi lý do bằng HANDOFF | Kiểm liên kết vị trí, giờ làm, năng lực, tình trạng và tải. Đóng đoạn cũ, mở đoạn mới cùng pha, giữ một lần thực hiện. |
| Máy cần tạm dừng | Người giám sát PAUSE_STEP. Bác sĩ có quyền duyệt APPROVE_RESUME, người phụ trách RESUME_STEP | Duyệt theo lần dừng, bác sĩ khác người tham gia. Chưa duyệt thì không chạy tiếp. |
| Dừng hẳn | Điều phối được cấp INTERRUPT chọn COUNT hoặc PRESERVE kèm lý do | Giữ phần đã xong, ngừng phần đang làm, bỏ phần chưa bắt đầu. VACATE rồi CLEAN đủ thời gian mới trả giường. Khi đã bắt đầu, bảo lưu vẫn tiêu một suất ngày. |

## Điều phối và nhiều pha

- [Bộ xếp lịch](../../../src/backend/domain/scheduling/solve.ts) giữ cơ hội bắt đầu của người chờ trước, số lượt, thời gian chờ, ưu tiên trọn lượt và tiêu chí nhân sự. Chỉ khi các tiêu chí trên ngang nhau mới so khoảng liên tục tối đa, điểm ưu tiên dừng ở mục tiêu 30 phút. Không tạo lượt giả.
- [Khoảng dự kiến](../../../src/backend/domain/scheduling/gaps.ts) trong plan.gap của Điều phối có đầu, cuối, số phút, gói, giường, nhân viên, máy nếu cần, trạng thái đạt mục tiêu và tình trạng mở nhận. Đánh giá bảo thủ cho gói xử lý trọn bởi một người đủ điều kiện, máy cố định nếu cần. Không cộng khoảng rời. Không suy diễn cả quầy hết khả năng khi thiếu mẫu phù hợp. Không công bố khoảng khi chưa xét xong hàng chờ. plan.shortfalls là số phút tối thiểu thiếu do độ dài công việc và đệm vượt phần còn lại của ca, chưa gồm các nguyên nhân thiếu nguồn lực khác.
- [Cặp pha](../../../tests/unit/oc07-overlap.test.ts) áp dụng cho đúng hai thủ thuật trong chỉ định. Bác sĩ gửi runWithDirect gồm mã định danh thủ thuật máy rồi thủ thuật trực tiếp khi SIGN_ORDER. Phải có cặp tương ứng ở cả gói và chính sách. Gắn phê duyệt với hai mục của chính chỉ định đó. Mặc định tuần tự, không tự mang quyền kết hợp sang lần dùng lại. Thời gian làm trực tiếp và đệm phải nằm trong pha máy. Kiểm riêng nhân viên, giữ giường một lần, ghi hai lần thực hiện. Máy tạm dừng, trùng người hoặc không đủ thời gian thì không bắt đầu phần phối hợp.
- [Kiểm thử khoảng trống](../../../tests/unit/oc07-gaps.test.ts) so phương án cùng giờ bắt đầu, một giường có máy và một giường thường. Mục tiêu mềm không làm chậm người đã chờ. Bao gồm khoảng rời, giữ thực chưa có giờ trả, ca riêng và mốc ngừng nhận.

## Bằng chứng thực thi

| Lệnh hoặc nhóm kiểm tra | Kết quả tại revision trên |
|---|---|
| `npm.cmd run check` | Lần cuối đạt 503/503, gồm 364 kiểm thử ngoài bộ tích hợp PostgreSQL và 139 kiểm thử tích hợp. Kiểm ESLint, kiến trúc 5 tầng và 3 chủ sở hữu trên 178 tệp, TypeScript và build web đều đạt. Bộ này đã gồm ca tiếp xúc sớm thứ 22 của OC-07. |
| `$env:CLINICFLOW_WAIT_CLEAN='1'` rồi `node --env-file-if-exists=.env node_modules/vitest/vitest.mjs run tests/integration/oc07-web-access.test.ts` | Đạt 21/21 trong 274,33 giây khi bổ sung kiểm ranh giới ngày và tiếp xúc giường sớm. Ca độc lập thứ 22 về dừng trước điều trị được thêm sau đó, chạy riêng đạt và chạy lại trong bộ check ở trên. |
| `npm.cmd run test:flow` | Đạt 21/21 trong 275,12 giây ở lượt chạy mở rộng đầu. Chờ theo đồng hồ thật cho buổi đầu với chính sách v1 và hai lượt với chính sách thử v2. V1 vẫn có đệm nhân viên 1 phút và vệ sinh 2 phút. V2 có đệm nhân viên 0 phút và vệ sinh 1 phút. |
| `npm.cmd run test:roles` | Đạt trên Chromium 159.0.8154.108 với hai trạm trong một trình duyệt. Bao gồm đo, phân công, đổi vị trí, thu hồi, bàn giao và ký chỉ định trong kịch bản hiện có. Vite cảnh báo chỉ thị `use client` của React Router. Build và kiểm thử vẫn đạt. |
| `node node_modules/vitest/vitest.mjs run tests/unit/oc07 tests/unit/execution.test.ts tests/unit/scheduling` | Đạt 88/88 tại lần kiểm thuật toán và phân quyền trước bổ sung tiếp xúc giường. |
| `openspec.cmd validate --all --strict --json --no-interactive` | Đạt 12/12, gồm 7 change và 5 spec nền. Schema intent-driven, doctor, `node scripts/check-process.mjs` và `git diff --check` đều đạt. |
| Kiểm tệp mới và tệp đã theo dõi | Đã rà 36 tệp liên quan, không có dấu xung đột hoặc khoảng trắng cuối dòng. Không có thay đổi trong vùng staging. |

Khi rà lại tài liệu, tệp `Dac-ta-phong-kham-v0.9.docx` không còn tại `Docs/BRD`. Đã kiểm tra tên tài liệu, phiên bản 0.9 và các mốc D01, D12, S46 ở bản cùng tên trong Downloads. Chưa xác minh hai bản trùng từng byte. [Bản đối chiếu](../../requirements/oc07-brd-review.md) giữ tên nguồn ngoài dự án. Không sao chép hay di chuyển tệp DOCX.

### Ca biên đã kiểm

- Gửi đồng thời xác nhận đo từ hai trạm cùng khóa trả một kết quả. Hai lệnh bắt đầu khác khóa cho cùng phiên chỉ một lệnh thành công. Bàn giao giám sát thu hồi quyền ở chính pha đó của người cũ. Gửi lại không tạo thêm đoạn.
- Xếp thủ thuật 45 phút vào 45 phút còn lại với đệm 2 phút bị loại. Khi hai phương án cùng giờ bắt đầu, chọn giường thường để giữ một khoảng 40 phút ở giường có máy. Hai đoạn 15 phút rời nhau chỉ được tính tối đa 15 phút.
- Với cấu hình cặp đã duyệt, đảo thứ tự cặp ở lệnh ký bị từ chối. Thử bắt đầu trực tiếp trước khi chạy máy và kết thúc máy khi phần trực tiếp còn làm đều bị chặn. Trong lúc chồng pha, PostgreSQL ghi một giường thực, một máy thực, một người trực tiếp, một người giám sát và hai mã lần thực hiện. Chạy riêng kịch bản này với chính sách v1 từ chối kết thúc sớm trong đệm nhân viên, hết đệm mới được bắt đầu pha kết thúc.
- Điều phối chỉ có quyền ghi thay không thể dừng hẳn hoặc xác nhận vượt. Lý do trắng bị từ chối. Kịch bản thường thực hiện COUNT trong pha kết thúc. Kịch bản kéo dài thực hiện PRESERVE ở lần bắt đầu thứ hai. Sau hai lượt đã bắt đầu, tiến độ đợt vẫn là 1/1. Gửi lại lệnh chốt vệ sinh trả đúng biên nhận cũ.
- Đã dùng giường nhưng chưa làm thủ thuật. Lệnh COUNT bị chặn. Kiểm riêng kịch bản PRESERVE trước bước đầu qua HTTPS, giường chuyển sang vệ sinh, người chính nhận việc dọn, giờ bắt đầu và mốc tính buổi vẫn trống, số suất dùng bằng 0.
- Sau khi bác sĩ xác nhận cho phép hai lượt, truy vấn tại 23:59:59.999 giờ Việt Nam cho kết quả đã dùng 1 trên 2. Tại 00:00 ngày tiếp theo, kết quả là 0 trên 1. Dùng mốc truy vấn, không chỉnh đồng hồ hay thời gian bệnh nhân.

### Truy vết checklist

Đánh dấu 2.15, 4.21 và 5.17 theo [quy tắc ngoại lệ](../../../tests/unit/oc07-day.test.ts), [đoạn thực hiện và vệ sinh](../../../tests/unit/execution.test.ts) cùng kiểm thử tích hợp. Tổng hiện tại 51/229. Các mục 2.28 và 4.40 chưa đánh dấu vì còn kịch bản chuyển giường giữa lượt. Không tính các lần chạy lặp thành số ca kiểm thử mới.

## Giới hạn

- Các migration 060 và 062 trong nhánh phát triển có bổ sung quyền và bảng. Bộ thử tạo schema mới. Chưa chạy chuyển đổi một cơ sở đã cài bản OC-07 cũ. Trước khi nâng cấp phải kiểm kê phiên bản, sao lưu và thử phục hồi. Không chạy lại migration tạo bảng trên cơ sở có dữ liệu.
- Chưa kiểm đầy đủ POS-29-S3 về bổ sung chỉ định giữa lượt và chuyển giường chuyên dụng. Chưa mở phối hợp tùy ý nhiều cặp, nhiều máy hay phương án di chuyển máy trong ước tính khoảng trống.
- Kết quả là kiểm thử backend cục bộ. UI cho lệnh mới, UAT tại phòng khám, hiệu năng tại tải thực và vận hành VPS chưa kiểm. Tính công, phân bổ tiền công và vật tư y tế hoãn theo yêu cầu.
