# OC-07 · Lưu hồ sơ và đối chiếu tiếp nhận

> Các giới hạn bên dưới mô tả mốc 070. Xem [kết quả tiếp theo của 071–072](oc07-patient-directory.md) cho đối chiếu định danh, 5.28 và 6.24.

Nền Git `00d9c70` trên main và thay đổi cục bộ sau mốc đó. Kiểm thử ngày 23/12/2026 trên Windows với dữ liệu giả, hai tài khoản Tiếp nhận, hai phiên độc lập và máy chủ HTTPS thử. PostgreSQL dùng schema tạm trong `clinicflow_test`. Không áp dụng migration trên dữ liệu phòng khám.

## Yêu cầu và kết quả

| Mục | Cách thử | Kết quả |
|---|---|---|
| 4.12 · LAN-04-S2, S3, S8 | Tra trước khi gửi, sau khi ghi và sau khi đổi nội dung, tài khoản hoặc kỳ phục hồi. | Không chiếm mã lệnh khi thiếu kết quả. Cùng tài khoản nhận lại đúng kết quả từng bước. Sai nội dung hoặc kỳ trả 409. Tài khoản khác không thấy kết quả. Không tăng số lượt hay phát lại SSE khi tra. |
| 4.46 · POS-02-S5, S6, POS-27-S8 | Lưu riêng, tạo kèm nhận, đóng cổng ngay sau commit thứ nhất, mở lại và gửi yêu cầu cũ. | Lưu riêng không có lượt. Khi đóng giữa hai bước, giữ mã và báo `INTAKE_CLOSED`. Gửi lại không tự mở lượt. Xác nhận mới dùng đúng người vừa tạo. Khi đủ điều kiện, mở một lượt chờ khám. |
| 4.46 · POS-02-S3, S7 | Dùng sổ khác phiên bản, dùng lại sổ hợp lệ sau chuyển buổi, kiểm lượt đang mở. | Bản cũ bị từ chối, lượt còn chờ đối chiếu. Bản khớp có một chỉ định, giữ người ký, không tạo khám giả. Báo còn thiếu đo, chưa có đề xuất phân giường. |
| 5.28 · một phần | Dùng dữ liệu có `BN-000123` của năm trước, hai quầy tạo đồng thời, hai người chung số, thiếu năm hoặc chỉ biết năm. | Hai mã khác nhau, đều lớn hơn 123. Không đổi mã cũ. Kiểm phiên bản danh sách trùng trước khi tạo. Năm chưa biết trả `needsBirthYear`. Quầy chỉ thấy đuôi điện thoại. |
| 6.24 · một phần | Hai quầy cùng nhận một người, đối chiếu sau ghi, thử đổi tài khoản và thu quyền. | Hai lệnh trỏ đến một lượt trong CSDL. Thu quyền Tiếp nhận chặn cả đối chiếu và gửi lại lệnh, không trả ID của người hoặc lượt. |

## Tái hiện

- `node --env-file=.env node_modules/vitest/vitest.mjs run tests/unit/oc07-intake-result.test.ts tests/integration/oc07-web-access.test.ts` kiểm những trường hợp trên trong bộ thử local đã cấu hình.
- [Điều phối hai bước](../../../src/backend/application/use-cases/patients/intake-steps.ts) · [Đối chiếu](../../../src/backend/application/use-cases/patients/intake-result.ts) · [Migration 070](../../../src/backend/infrastructure/database/migrations/070_patient_number.sql) · [Kiểm thử tích hợp](../../../tests/integration/oc07-web-access.test.ts) · [Hợp đồng HTTP](../../architecture/03-backend-lld.md#oc-07--tiếp-nhận-trên-web).
- Kiểm thử ban đầu phát hiện phản hồi chưa xác định để lọt cờ nội bộ `changed`. Đã giới hạn phản hồi theo trạng thái từng bước và chạy lại. Kiểm tra kiến trúc phát hiện hai import chéo miền. Đã chuyển qua hợp đồng công khai và bootstrap.
- `npm run lint` đạt, gồm kiểm tra 205 tệp thuộc năm tầng và ba miền. `npm run typecheck` đạt. Vitest cho `tests/unit tests/http tests/frontend` đạt 423/423, `npm run test:pg` đạt 151/151. `npm run web:build` đạt với cảnh báo về chỉ thị `use client` của Radix.
- Kiểm thêm ngày 24/12/2026 bằng `node --env-file=.env scripts/web-access-smoke.mjs`. Lần đầu cổng PostgreSQL thử 55438 từ chối kết nối khi Docker Desktop dừng. Sau `docker desktop start` và `npm run db:up`, Chromium 159 chạy đủ sáu vị trí. Playwright ngắt phản hồi của từng lệnh sau khi máy chủ trả 200. Trình duyệt nhận lỗi mạng cả hai lần. API đối chiếu trả đúng từng kết quả, danh sách có đúng một lượt. Đăng nhập lại với mẫu chỉ còn đo và tạo người, đọc kết quả mở lượt bị từ chối 403.
- OpenSpec `validate --all --strict --json --no-interactive` đạt 12/12, schema `intent-driven` hợp lệ, `doctor --json` trả mã 0, `node scripts/check-process.mjs` đạt 9/9. Tiến độ OC-07 đạt 110/252. Kiểm tra `git diff --check` đạt.

## Giới hạn

Hai trạm là hai phiên trên máy thử. Thử mất phản hồi bằng cách đối chiếu lại lệnh đã commit và không áp dụng lại. Chưa ngắt Internet vật lý, thử trên hai máy thật hoặc triển khai lên VPS. Chưa làm UI Bệnh nhân, tra cứu căn cước, lưu ngày sinh đầy đủ hoặc bổ sung năm từ UI. Chưa có đối chiếu theo căn cước duy nhất của POS-27-S6 nên giữ mở 5.28 và 6.24. Bộ cấp mã không đặt lại theo năm và có thể để trống số khi hủy giao dịch. Không dùng mốc này làm nghiệm thu G2–G4.
