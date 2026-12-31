# OC-07 · Nghiệm thu thử G2 trên bb6da9a · 31/12/2026

**Phạm vi** · [Mốc GitHub](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/bb6da9a6cc10f7a2c969bd6a34ccb12ad5462341) · [Tiêu chí G2](../oc07-gates-local.md) · [Các tình huống POS](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md). Chrome trên một PC, điện thoại cảm ứng giả lập. Mỗi ca dùng bộ dữ liệu giả và PostgreSQL 18 riêng. Mã trùng giữa các bộ thử không nối thành cùng một đợt. Không ghi vào phiếu nghiệm thu tại cơ sở.

## 1.4A · Khi nào nhận theo sổ

| Ca | Người kiểm và điều kiện | Kết quả quan sát |
| --- | --- | --- |
| POS-02-S2 · RE-001 | Chủ dự án thao tác Tiếp nhận, có mặt, sổ Xoa bóp khớp 1/2 buổi | Một lượt chờ giường, đúng nguồn, đúng phiên bản và đợt, chưa đo. Không mở khám hay buổi điều trị. |
| POS-02-S3 · RE-002 | Chủ dự án thao tác người thứ hai trùng tên và ngày sinh. Bản nguồn đổi phiên bản sau khi mở hộp so sổ | Một lượt chờ chỉ định, giữ 3/10. Bước dùng lại trả `RECHECK_REQUIRED`. Không ghi chỉ định cũ, khám hay buổi điều trị. |
| POS-02-S3 và POS-10 | Chrome tự động. Một ca phiếu ngoài khác gói, một ca quên sổ. Quầy nhận diện khác biệt, quay lại, chọn Tiếp nhận để rà chỉ định, mở lượt vừa nhận và gửi bác sĩ xác minh | Trước khi gửi là chờ chỉ định, sau đó là chờ xác minh. Mỗi ca một lượt mới, chưa giữ giường và chưa tạo chỉ định. Phân biệt giấy khác với phiên bản điện tử thay đổi. |

Sổ khác gói nội bộ cần người phụ trách xác định đúng nguồn và đường xử lý. Chỉ có số buổi hoặc tên khớp chưa đủ để nhận theo sổ. Không tự phân loại mọi sai lệch thành phiếu ngoài.

## 1.5A · Trả giấy và ghi ra viện

- **POS-05-S1** · Chủ dự án thao tác Hồ sơ → Bác sĩ → Hồ sơ. POS15-EARLY đang mở 6/15, đã vệ sinh. Gửi yêu cầu đối chiếu thời gian tới bác sĩ ký. PC chuyển từ chờ bác sĩ sang đã có bổ sung. Kiểm được một `WEB_REQUEST_DETAIL` và một `WEB_SUBMIT_DETAIL`. Dữ liệu đối chiếu trước và sau khớp về lượt, đợt, số buổi, giờ gốc, giường, vệ sinh, chỉ định và trạng thái. Chưa ghi ra viện.
- **POS-05-S2 và POS-15-S4** · POS15-BOTH đã có quyết định kết thúc và đúng người nhận có hai quyền. Sau khi chủ dự án xác nhận, danh sách còn 2/3 hồ sơ. Hai mốc cùng người và thời điểm, giữ 1/3 buổi. Không tạo buổi mới. POS15-EARLY vẫn chờ kiểm phần đã bổ sung.
- **Hồi quy tự động** · Phân quyền tách hai thao tác, bàn giao thu hồi quyền người cũ, chặn khi còn sai lệch, gửi lại, đính chính giấy trước và sau khi ghi ra viện. Đối chiếu lịch sử tại quầy. Không dùng ca 6/15 đang mở làm bằng chứng rằng có thể tự kết thúc đợt.

## 1.13A · Chỉ giữ bước bị ảnh hưởng

- **POS-09-S3, BN12** · Chủ dự án báo quầy giữ kết quả đo sau xác nhận. Trên cổng 59314 quan sát được CF7-01 đã đo tại Bàn khám, không có trị số. Bộ theo dõi trực tiếp chưa bắt được nút xử lý trung gian. Bằng chứng ghi tách riêng từ phiên tự động. Cờ cần bác sĩ được lưu, người đo là Y tế quầy, người xử lý là bác sĩ được giao. Khi mở lại chi tiết, cảnh báo biến mất sau khi xử lý, vẫn giữ giờ đo và giờ đến, chưa tạo chỉ định hoặc buổi điều trị. Bài tích hợp từ chối Tiếp nhận và bác sĩ khác.
- **POS-11-S5** · Thiếu nguồn xác nhận nhóm bệnh thì trả `UNKNOWN`, ngày và mốc để trống. Bàn khám yêu cầu đối chiếu, chưa cho rà theo ngày suy đoán.
- **POS-13-S2** · Dữ liệu giả có suất đã sử dụng hôm nay với DEMO-01, lượt sau mang TEST-02 và phê duyệt tổng 2 của ngày trước. Bàn khám giữ 1/1. Ở ca tự động, nhập tổng 1 bị chặn. Duyệt 2 thì còn 1. CSDL giữ nguyên số đã dùng và số buổi trong đợt, chưa có buổi điều trị cho lượt mới. Tích hợp từ chối sai ngày, sai quyền và lệnh cũ. Đã mở ca G2-13 trên điện thoại giả lập, chưa tính thao tác duyệt tay vào kết quả.
- **D01** · Kiểm thử tích hợp đổi cửa sổ làm việc giả sau khi khám, trước khi bắt đầu điều trị. Từ chối nhận trùng trong cùng ca, liên kết lượt quay lại với lượt đã hẹn, cần xác nhận có mặt và đo lại. Giữ đúng một lần khám. Gửi lặp không nhân đôi. Chưa diễn sáng và chiều theo đồng hồ thực tại cơ sở.

## Phạm vi hồi quy

- `npm run web:build`, `npm test` trên 88 tệp, 627 kiểm thử đạt. `node --test scripts/web/check-candidate.mjs` đạt 7/7. Kiểm quy trình 9/9. Không chạy lại toàn bộ G5 hoặc nghiệm thu gói 9.4.
- Vitest lọc `POS-02|POS-05|POS-09|POS-11|POS-13|POS-15|POS-27-S7|OC07 six positions` trong [oc07-web-access.test.ts](../../../tests/integration/oc07-web-access.test.ts) đạt 10/10 bài đã chọn, 47 bài ngoài bộ lọc. Chỉ tính lần chạy có `--exclude=tmp/**` để tránh cộng bản sao tạm. [Kiểm suất ngày](../../../tests/unit/oc07-day.test.ts) thuộc bộ ứng dụng.
- [Chrome tại quầy](../../../scripts/web-access-smoke.mjs) và [Chrome lâm sàng](../../../scripts/oc07-clinical-smoke.mjs) với từng cấu hình riêng `--verify-order`, `--record-check`, `--combined-discharge`, `--record-recheck`, `--paper-closure`, `--category-review --unknown-category`. Ảnh minh họa gồm PC, 1024, 390 và 320 px theo kịch bản. Các lần đầu chuẩn bị trình chạy tạm phải sửa cách lấy chi tiết lượt, mở lại lượt và chọn trường. Không sửa API hay mã nghiệp vụ để kiểm qua.
- Bản trích [7.m4a, 00:00–06:35](../../requirements/oc07-2026-12-22/7.md) về định danh, buổi tiếp theo và đo tại quầy. [5.m4a, 15:00–17:20, 30:00–31:20 và 41:15–43:00](../../requirements/oc07-2026-12-22/5.md) về đợt dở dang, ngày có mặt và kiểm hồ sơ. Giới hạn bảo mật và cập nhật hồ sơ theo [Điều 69 Luật Khám bệnh, chữa bệnh](https://xaydungchinhsach.chinhphu.vn/toan-van-luat-15-2023-qh15-kham-benh-chua-benh-119231127164453959.htm). Cách đếm suất, phân công, kiểm sổ và nút gộp là lựa chọn riêng của phòng khám.

**Còn mở cả ba mục.** Cần quầy và bác sĩ xác nhận mẫu sổ thay đổi, người ký, nguồn ngày gốc và người chịu trách nhiệm xử lý ngoại lệ. Cần Hồ sơ và Điều phối đối chiếu giấy thiếu, giấy cũ, trường bắt buộc, đợt bỏ dở hoặc chuyển viện theo [phiếu rà tại cơ sở](oc07-record-recheck.md#717--phiếu-rà-g2-tại-cơ-sở). Chưa ký thay cơ sở, chưa phát hành.
