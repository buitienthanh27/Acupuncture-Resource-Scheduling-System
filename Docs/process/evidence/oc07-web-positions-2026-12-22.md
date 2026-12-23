# OC-07 · Backend sáu vị trí trên máy phát triển

Ngày 22/12/2026, main `053ded3` cộng thay đổi cục bộ chưa commit. Windows, Node.js 24.21.0, npm 12.2.2, PostgreSQL 18 trên Docker ở 127.0.0.1:55438, database clinicflow_test, Chromium 159.0.8154.108. Chỉ dùng schema, vai trò cơ sở dữ liệu, chứng thư và hồ sơ giả tạm thời. [Cách chạy](../../../README.md) · [Đối chiếu BRD](../../requirements/oc07-brd-review.md) · [Quyết định](../records.md#oc07-brd-positions-20261222) · [Checklist](../../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md)

## Đường kiểm

- Đọc hai tệp DOCX trong Docs/BRD bao gồm bảng quyết định còn để trống. Nguồn bổ sung là hai đợt trả lời ngày 22/12. Giữ ngừng tính công và vật tư cho đến khi chốt luồng vận hành.
- Đọc OpenSpec và đối chiếu mốc kế hoạch trên main trước Apply. Phần làm tiếp chỉ chạy cục bộ. 060, 061, 062 được gọi tường minh trong bộ kiểm và bản web sáu vị trí. 062 hiện có phân công và xác nhận đo, còn thiếu các phần lâm sàng khác. Không chạy migration thật trên bản quầy. Dừng môi trường thử để loại bỏ schema thử. Không dùng quy trình này để hạ phiên bản dữ liệu thật.
- [Bộ thử API](../../../tests/integration/oc07-web-access.test.ts) chạy request HTTPS có xác thực chứng thư máy bằng vai trò PostgreSQL giới hạn. Trình duyệt (`web-roles-smoke.mjs`, [bộ thử thay thế từ 23/12](../../../scripts/web-access-smoke.mjs)) dùng đăng nhập sẵn có tại 1440×900 và 1024×768. Hai cổng HTTP chỉ nghe trên loopback, chuyển tiếp bằng hai danh tính máy độc lập trong cùng máy phát triển. Dùng một hồ sơ Chromium để kiểm cookie không lẫn giữa các trạm. Giao diện sau đăng nhập của bản sáu vị trí là JSON gốc.
- Chỉ truyền tài khoản thử khi đăng nhập. Thông tin phân công, vị trí đang làm và liên kết y tế do máy chủ kiểm lại. Không thêm vị trí cho người dùng cũ. Máy thử không mount các router quầy toàn quyền. HTTP 404 của đường dẫn báo cáo ở máy này chỉ chứng minh đường dẫn không có trên listener, chưa xác nhận quyền tải tệp sau khi ghép báo cáo.

## Kết quả theo luồng

| Mã | Quan sát trực tiếp |
| --- | --- |
| LAN-02/03/05, POS-01/03/04/06 | Một vị trí mỗi phiên. Hai bác sĩ thấy hai lượt khác nhau. Phân công đổi làm mất cả chi tiết và nhắc việc cũ. Kỹ thuật viên thấy đúng pha. Đổi vị trí thay cookie và CSRF. Hết hạn, thu hồi quyền, sai máy hoặc sai nguồn bị từ chối |
| POS-09, LAN-04 | Một lượt do người khác tiếp nhận trong cùng ca được nhân viên y tế có MEASURE xác nhận. Không có quyền, sai ca, đang điều trị, sai người nhận hoặc mạo danh bị từ chối. Không cần hai trị số. Gửi lại cùng khóa từ hai trạm trả cùng kết quả, một audit. Cùng khóa đổi nội dung trả 409. Sau bàn giao không trả lại kết quả cũ cho người đã mất quyền. Danh sách và nhật ký không chứa số đo |
| D07, POS-05/15 | COMPLETE_RECORD và RECORD_DISCHARGE độc lập. Thay quyền làm mất phiên. Bàn giao đúng người giữ lịch sử và rút quyền xem của người trước, kể cả khi gửi lại. Chưa triển khai lệnh ghi ra viện |
| D11, POS-28 | Tranh chấp hai lệnh chuyển người hướng dẫn cùng phiên bản trả một 200, một 409. Chỉ người nhận mới được bắt đầu và hoàn tất. Tải 0 → 1 → 0. Gửi lại không ghi hai lần. Giữ trạng thái chờ điều trị. Chưa kiểm phòng hết chỗ nên giữ mở 4.39 |
| D01, POS-29 | Nhân viên liên kết chỉ đặt giờ bản thân trong ca hiện hành, không đổi Đi làm. Hướng dẫn chưa vào giờ không nhận việc mới. Chỉ Điều phối được kéo dài ca đang mở. Đơn vị thời gian của API là mili giây Unix. Ca 11:30 kéo tới 11:40 thì ngừng nhận 11:20, vẫn giữ trạng thái tạm dừng và lịch gốc. Từ chối kéo qua ca tiếp theo. Chưa có bộ lịch cá nhân nhiều ngày |
| POS-19 | [Ca tái hiện](../../../tests/unit/oc07-staff-priority.test.ts) trước sửa sai 3/4. Có lựa chọn A–B–A khi B làm được trọn buổi, hoặc B–B–A là khả thi. Sau sửa đạt 4/4. Ưu tiên trọn các pha sau khi đủ năng lực, lịch trống, tải và bảo vệ hàng chờ. So số lần đổi tại ranh giới thủ thuật trước tiêu chí phụ. Không tự chuyển việc đang làm |
| POS-07/20/24 | Trạng thái đi làm tách khỏi nhận khám và điều trị. Kiểm ràng buộc phiên bản và sáu công tắc. Đã kiểm khoảng hiệu lực giá nền trước yêu cầu hoãn. Không mở tính công, phân bổ hoặc quản lý vật tư |

Hai kiểm thử bàn giao ban đầu trả lỗi 503 do khóa hàng user_positions yêu cầu quyền ghi. Đã chuyển sang khóa hàng users trước khi đọc quyền trong cùng giao dịch vì đổi vị trí cũng cập nhật token_version của tài khoản. Không mở UPDATE trên bảng phân quyền. Chạy lại cho kết quả đúng, kể cả người nhận không hợp lệ.

## Cách thử API

Sau khi đăng nhập, dùng GET `/api/v1/auth/me` để kiểm vị trí hiện hành. Các POST cần cùng Origin, cookie của đúng trạm, X-CSRF-Token từ phiên và Idempotency-Key dạng UUID mới cho mỗi thao tác. Chỉ dùng lại khóa khi gửi lại chính thao tác đó. Không sao chép thông tin phiên vào bằng chứng.

| Đường dẫn sau /api/v1 | Trường kiểm |
| --- | --- |
| GET /worklist, /worklist/:id | Dùng id của mục để xem chi tiết. Dùng visitId và visitVersion khi ghi theo lượt. Chỉ Điều phối và KTV xem ?reminders=true |
| POST /visits/:id/measurement | confirmed=true, version lấy từ visitVersion, expectedRecoveryEpoch lấy từ epoch, expectedConfigVersion lấy từ configVersion. Có thể bỏ measuredAt, systolic và diastolic |
| GET /referrals | Điều phối xem người nhận, tải và nhiệm vụ hướng dẫn. Hồ sơ đủ quyền chỉ lấy đích bàn giao, không thấy việc của người khác |
| POST /visits/:id/referrals | visitVersion, expectedRecoveryEpoch, expectedConfigVersion, action. ASSIGN_GUIDE hoặc TRANSFER_RECORD cần recipientId và current gồm id, version của phân công. Giao lần đầu cho Hướng dẫn dùng current=null. START_GUIDE và FINISH_GUIDE cần current khớp |
| GET và POST /shift/current | windowKey, expectedRecoveryEpoch, expectedConfigVersion. MY_HOURS cần start, end. OVERTIME chỉ nhận end. Tải lại cấu hình sau thay đổi |

## Lệnh và bằng chứng

| Lệnh chạy tại gốc dự án | Kết quả ngày 22/12/2026 |
| --- | --- |
| `npm.cmd run check` | Đạt lint, kiểm kiến trúc 167 tệp và ba chủ sở hữu, kiểm kiểu, build web. Bộ chính 345/345 trên 49 tệp. Bộ PostgreSQL 132/132 trên 54 tệp |
| `node node_modules/vitest/vitest.mjs run tests/unit/oc07` | 33/33 trên 10 tệp |
| `node --env-file-if-exists=.env node_modules/vitest/vitest.mjs run tests/integration/oc07-web-access.test.ts` | 15/15 với máy chủ HTTPS và quyền runtime. Kiểm thêm trùng khóa với hai request đồng thời, phát lại và đọc lại. Chưa ngắt mạng vật lý |
| `npm.cmd run test:roles` | Đạt cả sáu vị trí, hai trạm, xác nhận đã đo và gửi lại, đổi vị trí, bàn giao Hướng dẫn, tải và đăng xuất độc lập |
| `npm.cmd run test:web` | Đạt 21 trang bản quầy, ba vai trò, F5, Excel, SSE, hai phiên và đăng xuất |
| `openspec.cmd validate --all --strict --json --no-interactive` | 7 change và 5 spec đạt |
| `openspec.cmd schema validate intent-driven --json` và `openspec.cmd doctor --json` | Schema hợp lệ, doctor healthy |
| `node scripts/check-process.mjs` và `git diff --check` trên phạm vi đã theo dõi | Đạt 9 kiểm tra quy trình, không có lỗi khoảng trắng ở diff đã kiểm |
| `openspec.cmd instructions apply --change enable-multi-workstation-clinic-workflow --json` | Từ 19 lên 27/229, còn 202. Bổ sung bằng chứng 2.17, 2.18, 4.3, 4.16, 5.5, 5.12, 5.13, 6.10. Chưa đóng gói |

33 ca đơn vị và 15 ca tích hợp nêu riêng nằm trong các bộ lớn. Kết quả trình duyệt dùng máy phát triển. Chưa nghiệm thu với người dùng tại phòng khám.

Kiểm thêm bằng `startPositionDemo(5174)` và `fetch` tại cả 127.0.0.1:5174 và 127.0.0.1:5175. GET `/login` trả 200 và GET `/api/v1/worklist` trước đăng nhập trả 401 trên cả hai cổng. Đã đóng hai trạm và schema thử sau kiểm tra.

## Giới hạn

Chưa nghiệm thu G2–G4 toàn gói, chưa chạy hai máy vật lý, VPS, bộ cài, Cloudinary hay dữ liệu thật. Các API đọc theo phân công trên bộ mẫu đã tạo lượt. Chưa có giao diện nghiệp vụ mới, nhập và ký trọn lượt web, xác nhận hoàn tất pha của KTV, tác vụ ra viện, xử lý phòng đầy, chuyển chiều và kiểm lại toàn bộ lịch cá nhân trong bộ giải. Mục tiêu khoảng liên tục 30 phút cùng chuyển trọn điều trị đã vào đặc tả, chưa có bằng chứng tối ưu đầu cuối. Không suy từ số ca kiểm kỹ thuật ra độ sẵn sàng vận hành.
