# OC-07 · Kiểm thử luồng từ tiếp nhận đến ghi ra viện

Ngày 22/12/2026. Nhánh main tại `053ded3` cộng thay đổi cục bộ. Windows, Node.js 24.21.0, npm 12.2.2, PostgreSQL 18 tại `127.0.0.1:55438` qua Docker, Chromium 159.0.8154.108. [Phạm vi đã giao](../records.md#oc07-clinical-flow-20261222) · [Kế hoạch](../../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) · [Kịch bản qua API](../../../tests/integration/oc07-web-access.test.ts) · Kịch bản trình duyệt (`web-roles-smoke.mjs`, [bộ thử thay thế từ 23/12](../../../scripts/web-access-smoke.mjs)).

## Cách chạy

Tại thư mục dự án trong PowerShell, mở Docker Desktop chế độ Linux containers, dùng cấu hình phát triển dành cho `clinicflow_test`. Chỉ dùng tài khoản, bệnh nhân, chứng thư và schema thử tạm thời. Chạy từng lệnh riêng.

```powershell
npm.cmd run test:flow
npm.cmd run test:roles
npm.cmd run check
```

`test:flow` chờ đủ thời gian vệ sinh theo máy chủ rồi xác nhận sạch thật qua API. Trong bộ kiểm tra nhanh của `check`, kịch bản dài dừng sau khi thử xác nhận sạch sớm và bị từ chối. Không cộng hai lần các ca trùng. Các lệnh không cần khởi động Electron. Khi kiểm tra bằng tay, [mở hai trạm web](../../../README.md) để xem danh sách JSON theo từng tài khoản. Mỗi lần chạy tạo dữ liệu độc lập.

## Các bước và kết quả quan sát được

| Vị trí | Việc thực hiện | Điều kiện đã kiểm |
| --- | --- | --- |
| Tiếp nhận | Tạo, tìm, xác nhận có mặt, đối chiếu sổ | Hai yêu cầu đồng thời trả cùng mã lượt. Dữ liệu định danh không xuất hiện trên URL tra cứu. Gửi lại cùng khóa nhận kết quả cũ, đổi nội dung hoặc kỳ phục hồi bị chặn |
| Điều phối | Chọn người và bàn hoặc nhận kết quả ghép tự động | Hai lượt tranh một bàn chỉ một lượt được ghép. Trước khi bắt đầu, giờ khám thực còn trống. Bác sĩ bị thay mất quyền và phiên bản cũ không ghi được |
| Bác sĩ | Bắt đầu khám, kết thúc có hoặc chưa đủ dữ liệu, ký chỉ định | Trường hợp đủ dữ liệu ký trực tiếp. Khi thiếu, cả hai giữ chỗ thực được đặt giờ kết thúc có đệm. Bổ sung trên chính lượt cũ. Chưa có xác nhận đo thì chưa được phân giường |
| Tiếp nhận lần sau | Ghi nhận có mặt ở ca mới, so khớp sổ, nhân viên y tế xác nhận đã đo | Ca cũ bị từ chối. Ca sau liên kết đúng lượt đã dời. Hai yêu cầu đối chiếu chỉ tạo một chỉ định ở lượt mới, cả đợt vẫn có một cuộc khám. Xác nhận đã đo không bắt buộc nhập hai số |
| Hướng dẫn | Điều phối giao đích danh, người nhận bắt đầu và hoàn tất | Kiểm tải đang hướng dẫn, mất quyền sau bàn giao, chống lặp. Không dùng xác nhận hướng dẫn để hoàn tất thủ thuật |
| Điều phối và kỹ thuật viên | Xem và duyệt phương án được tính lại, nhận đúng pha, hoàn tất, trả giường và vệ sinh | Từ chối phương án cũ, KTV khác, giả người làm và xác nhận sạch sớm. Hai lệnh cùng bắt đầu chỉ thành công một lần. Gửi lại hoàn tất không cộng thêm buổi |
| Bác sĩ và Hồ sơ | Bác sĩ ký kết thúc, giao hồ sơ. Người nhận trả bổ sung, bác sĩ ký trả lời. Hồ sơ xác nhận rồi ghi nhận ra viện | Hai yêu cầu bổ sung cùng phiên bản chỉ mở một mục. Không đáp thay, không duyệt khi thiếu trả lời, không ghi ra viện trước hoàn thiện. Giữ một buổi, đúng người xác nhận và ghi ra viện. Gửi lại cùng khóa được kết quả cũ, lệnh mới bị từ chối |

Trong kịch bản chuyển buổi, fixture thiết lập ca tiếp theo sau khi đã kiểm cùng ca bị từ chối. Không thay đồng hồ của ứng dụng. Kiểm này chưa bao phủ thao tác lập cả lịch làm việc thực tại phòng khám. Việc thử điều trị dùng một bước trực tiếp giả lập. Chỉ thời gian tối thiểu vệ sinh được chờ theo thời gian thực.

## Hợp đồng HTTP đã nối

Tất cả thuộc `/api/v1`. Dùng phiên, CSRF, định danh trạm và quyền theo vị trí hiện hành. Các lệnh thay đổi dưới đây dùng `Idempotency-Key` UUID và thân `{ expectedRecoveryEpoch, expectedConfigVersion, command }`. Đọc mốc từ `GET /flow`. `command.action` phải đúng đường dẫn và đúng ID trong yêu cầu. Dữ liệu không hợp lệ bị từ chối trước khi ghi. Đo, bàn giao và thay giờ giữ nguyên hợp đồng riêng của [đợt trước](oc07-web-positions-2026-12-22.md).

| Điểm vào | Mục đích |
| --- | --- |
| `POST /patients/lookup` với `{ term }`, `GET /flow/:visitId` | Tra cứu và đọc phiên bản, đối tượng, điều kiện đúng phạm vi |
| `POST /flow` | CREATE_PATIENT, CHECK_IN, DEFER, INTAKE_GATE, START_EXAM, FINISH_PENDING, ALLOCATE, START_STEP, COMPLETE_STEP, PROXY_COMPLETE, PAUSE_STEP, APPROVE_RESUME, RESUME_STEP, VACATE, CLEAN |
| `POST /visits/:id/assign-examiner`, `POST /visits/:id/confirm-order` | ASSIGN_EXAM, SIGN_ORDER hoặc REUSE_ORDER theo người thực hiện |
| `GET /courses/follow-up`, `POST /courses/:id/close` | Bác sĩ đọc việc tiếp theo và kết thúc liệu trình có căn cứ |
| `POST /courses/:id/issues`, `POST /courses/:id/issues/:issueId/resubmit` | REQUEST_DETAIL, SUBMIT_DETAIL. Phạm vi bổ sung là căn cứ kết thúc của bác sĩ đã ký |
| `POST /courses/:id/issues/:issueId/verify` hoặc `POST /courses/:id/complete-record` | COMPLETE_RECORD với xác nhận rõ ràng. Dùng đường đầu khi có trả lời cần kiểm, đường sau khi không có yêu cầu |
| `POST /courses/:id/discharge` | DISCHARGE với quyền riêng, quyết định có sẵn và hồ sơ đã kiểm |

## Bằng chứng theo nhiệm vụ

- **2.6, 2.7, 2.8, 2.10**. [Kiểm điều kiện chuyên môn, phân công và nhận việc](../../../tests/unit/oc07-clinical-flow.test.ts). Kiểm sổ không khớp, thay bác sĩ, người tự duyệt, lịch cá nhân, đệm và tải thực.
- **3.3, 3.4, 5.2**. Cùng giao dịch phiên web và PostgreSQL. Lỗi giả sau khi ghi hai giữ chỗ làm hoàn tác lượt và liệu trình, không phát sự kiện. Gửi lại một lần thành công. Khóa ngoại chặn ghép sai đợt và lượt. CSDL chặn ghi ra viện trước hoàn thiện, không cấp quyền xóa yêu cầu cho tài khoản ứng dụng.
- **4.4, 4.6, 4.7, 4.8, 4.10, 4.13**. [Kiểm use case](../../../tests/unit/clinical-use-cases.test.ts), kiểm domain và API thật trên bộ thử. Có cả trường hợp thay người và kiểm sai phiên bản.
- **5.6, 6.4, 6.5, 6.7**. Kiểm đồng thời và HTTP qua HTTPS với chứng thư hai trạm, vai trò PostgreSQL giới hạn. Ghi nhận một kết quả duy nhất cho mỗi lần thao tác.
- **2.16, 4.9, 5.7, 6.6**. Khi máy dừng, kiểm đơn vị giữ nguyên tài nguyên thực và chặn dùng lại duyệt cũ. Ghi thay chỉ cho hoàn tất pha đang chạy. Kiểm theo người thực hiện ở pha, tách người ghi theo phiên, giờ thực và giờ ghi. Trường `source` nhận `STAFF_REPORT` hoặc `DIRECT_OBSERVATION`, bắt buộc lý do. Từ chối giờ trước khi bắt đầu, đổi người làm, thiếu quyền và hướng dẫn viên của lượt khác. Đổi quyền buộc xác thực lại. Khi đã ghi thay, KTV gửi lại không nhân đôi.

Bộ kiểm nhanh dùng xác nhận cá nhân. `test:flow` dùng Hướng dẫn sau khi cấp riêng quyền trên dữ liệu thử. Để chạy biến thể Điều phối, đặt `$env:CLINICFLOW_PROXY_DISPATCH='1'` trước khi chạy `npm.cmd run test:flow`, sau đó xóa biến bằng `Remove-Item Env:CLINICFLOW_PROXY_DISPATCH`. Biến chỉ có tác dụng trong kịch bản thử.

## Kết quả thực thi

| Lệnh | Kết quả ngày 22/12 |
| --- | --- |
| `npm.cmd run test:flow` | 19/19 đạt trong 135,33 giây, gồm lượt dài qua trả giường, duyệt và ghi ra viện |
| `npm.cmd run test:roles` | Chromium qua hai cổng local, hai kích thước, đăng nhập thật và yêu cầu API theo phiên. Bác sĩ ký trực tiếp, quầy đọc lại đúng trạng thái |
| `npm.cmd run check` | Lint, kiến trúc 177 tệp backend, 5 tầng, 3 chủ sở hữu, 355/355 kiểm thử đơn vị, HTTP và frontend, typecheck, build và 136/136 kiểm thử tích hợp đạt |
| `node --env-file=.env scripts/web-smoke.mjs` | 21 trang quầy cũ đạt, gồm đăng nhập, quyền, tải lại, Excel, SSE và đăng xuất |
| Vitest `tests/integration/oc07-web-access.test.ts -t "six positions"` với `CLINICFLOW_PROXY_DISPATCH=1` | 1/1 đạt, kiểm nhật ký Điều phối ghi thay tới lúc chặn xác nhận sạch sớm |
| OpenSpec strict, schema intent-driven, doctor, `node scripts/check-process.mjs`, `git diff --check` | 12/12 mục hợp lệ, schema và doctor đạt, 9 kiểm tra quy trình đạt, diff được theo dõi không có lỗi khoảng trắng |

### Phạm vi chưa xác minh

- Chưa kiểm hết luồng nhiều pha, dừng máy, duyệt tiếp tục, bàn giao giữa pha hoặc thiếu người. Ghi thay chỉ áp dụng cho hoàn tất bước đã bắt đầu. Chưa đủ bằng chứng tối ưu khoảng trống 30 phút và phòng đầy.
- Chỉ dùng lại chỉ định đơn giản còn khớp. Bộ thử chưa bao phủ nháp thay đổi, xác minh phiếu ngoài, quyết định ngoại lệ, cảnh báo loại bệnh theo chu kỳ và xử lý giấy tờ sau đính chính. Chưa có đủ quy trình trả sai lệch giữa đợt cho mọi nguồn.
- Chưa có UI nghiệp vụ sáu vị trí. Bản thử hai trạm dùng phiên khác nhau trên cùng một máy. Chưa chạy hai máy vật lý, VPS, nâng cấp dữ liệu cũ đầy đủ, kiểm tải hoặc UAT tại cơ sở.
- Tạm hoãn tính công, phân bổ tiền công, vật tư y tế và Cloudinary. Không đưa dữ liệu thật vào bản thử.
