# OC-05 · Từ giữ chỗ sang thực hiện tại quầy

> [Cập nhật phân quyền ngày 18/12](../process/records.md#desk-roles-20261218) thay thế các lựa chọn phân quyền trước đây trong bản review này, kể cả 104A và 105A. Dùng [ma trận hiện hành](../architecture/03-backend-lld.md#5-ma-tran-quyen-hanh-dong) khi triển khai và kiểm thử.

18/12/2026 · [Rà soát OC-04](../process/evidence/oc04-final-2026-12-18.md) · [Nghiệp vụ đã duyệt](11-review-oc05.md) · [12 yêu cầu, 59 kịch bản](../../openspec/changes/build-station-dashboard-and-execution-workflow/specs/station-dashboard-and-execution/spec.md) · [53 đầu việc](../../openspec/changes/build-station-dashboard-and-execution-workflow/tasks.md) · [Prompt Stitch 50–57](../design/stitch/11-oc05-prompts.txt)

[Đã kiểm 53/53 mục tại máy, gồm bản đóng gói thử và hồi quy OC-01 đến OC-05](../process/evidence/oc05-final-2026-12-18.md).

**Đã bắt đầu OC-05 theo [quyết định 18/12](../process/records.md#oc04-accept-oc05-start-20261218).** Đã chạy một lượt từ giữ giường đến xác nhận sạch qua API với PostgreSQL thử. [Bằng chứng thực hiện và phần còn mở](../process/evidence/oc05-execution-2026-12-18.md). Mẫu 44–49 phục vụ điều phối. Đã nhận [43 khung 50–57](../design/stitch/12-oc05-review.md) và tích hợp thao tác trên bảng trung tâm. [Cách thử và kết quả ban đầu](../process/evidence/oc05-ui-2026-12-18.md).

## Kiểm tra đầu vào

| Đã có bằng chứng cục bộ | Điều OC-05 cần chứng minh |
|---|---|
| [Ghi nhóm](../../src/backend/application/use-cases/scheduling/commit.ts) giữ giường, ghi PLANNED và phiên bản đã xét. Auto dùng SYSTEM, chưa bắt đầu bước nào. | Khi bắt đầu, kiểm lại dưới khóa đúng người, lượt, chỉ định, năng lực, ca, giới hạn và quyền chuyên môn. Ghi người thao tác riêng người thực hiện. Chặn lịch đã bị đánh dấu pendingReview đến khi được xét lại hợp lệ. |
| [040](../../src/backend/infrastructure/database/migrations/040_treatment_execution.sql) giữ tiếp xúc, thời điểm rời, bắt đầu dọn, khoảng ngừng và đoạn hiệu lực. [Bài thử dữ liệu](../../tests/integration/scheduling-segments.test.ts) từ chối xóa chứng cứ và dọn thiếu thời gian. | Kiểm bằng lệnh thực tế dùng chung giao dịch. Giữ đúng đoạn giường khi chuyển. Không đếm lại một lần thực hiện khi đổi người hoặc tạm dừng. Đính chính bằng phiên bản có căn cứ và giữ chứng cứ cũ. |
| [Nguồn đọc lâm sàng](../../src/backend/infrastructure/repositories/clinical/scheduling.ts) trả tải thực, lượt dự kiến và máy đang giữ cho danh mục. Nhân viên đang giám sát xin nghỉ được giữ ở trạng thái chờ bàn giao. | Bàn giao cần người nhận đủ điều kiện suốt khoảng, kiểm cả trần giám sát dưới khóa, ghi mất giám sát nếu có và chỉ hoàn tất yêu cầu nghỉ khi hết trách nhiệm. |
| [Luồng cập nhật](../../src/backend/presentation/routers/board-events.ts) dùng phiên hiện hành và revision bền vững. [Bảng](../../src/frontend/src/features/dispatch/useBoard.ts) lấy lại trạng thái khi kết nối phục hồi. | Mở rộng cho các lệnh thực hiện. Thử đảo thứ tự, hai lần tải giao nhau, đổi epoch, thu quyền, khách đọc chậm, mất phản hồi sau commit và khởi động trước khi phát sự kiện. Đo trên máy đích theo 34C. |
| [Vòng đời cửa sổ](../../src/desktop/lifecycle.ts) giữ tiến trình khi thu nhỏ. Lệnh thoát có xác nhận và chờ ghi xong. | Tích hợp khay và nhắc việc theo EXE-08/12. Khôi phục quyền và trạng thái trước khi hiện lại. Không lộ thông tin bệnh nhân ra Windows. Kiểm riêng khi máy có bản cài và bộ dữ liệu đã ràng buộc. |

## Thứ tự đề nghị sau khi mở phạm vi

| Thứ tự | Đầu việc theo checklist | Điều kiện kiểm qua |
|---|---|---|
| 1 | 1.1–1.7, 2.1, 3.1 · trạng thái, quyền và lịch sử | Dùng lại năm tầng và 26 bảng. Đọc đúng phiên bản. Phân biệt giờ dự kiến, giờ xảy ra, giờ nhập và giờ máy chủ. Chặn sửa bước đã bắt đầu bằng lệnh lập kế hoạch. |
| 2 | 2.2–2.5, 2.11, 2.14, 3.4–3.5, 3.8–3.9 · một lượt trọn vẹn | Ghi tiếp xúc trước hoặc cùng lúc bắt đầu. Phân công → bắt đầu → kết thúc chuyên môn → rời giường → dọn → xác nhận sạch. Hai lệnh đồng thời chỉ có một kết quả, một lần tính buổi. Không nhả vì hết đồng hồ. |
| 3 | 2.6–2.10, 2.12–2.13, 2.15, 3.10 · ngoại lệ | Đổi máy, mất giám sát, thay người, chuyển trạm, đổi chỉ định, gián đoạn và đính chính. Dọn trạm cũ không tăng buổi. Giữ chỉ định, lần thực hiện, thời gian từng đoạn và mọi ngày báo cáo bị ảnh hưởng. |
| 4 | 3.2–3.3, 3.6–3.7 · đồng bộ | Mở rộng bộ quản lý kết nối hiện có. Không mở kênh thứ hai. Lệnh lỗi rollback đầy đủ. Lệnh đã ghi nhưng mất phản hồi được đối chiếu bằng biên nhận và dữ liệu mới. |
| 5 | 4.1–4.11 · giao diện | Đã rà từng nhóm Stitch. Tiếp tục trên /board, kiểm chuột, bàn phím, focus, quyền và dữ liệu cũ tại 1440×900 và 1024×768. |
| 6 | 5.1–5.10 · hồi quy và bàn giao | Chạy trình duyệt, Electron và PG18. Tách bằng chứng bản cài, máy khách và UAT. Giữ Not Run cho phần thiếu môi trường hoặc quyền. |

## Ba phép thử nên viết trước

1. **Chạy đua giữa xác nhận nằm và trả giường.** Mở hai kết nối, chờ quan sát khóa thật. Nếu đã tiếp xúc, giường tiếp tục được giữ. Nếu đã trả hợp lệ, xác nhận đến muộn phải tải lại đúng phiên.
2. **Ghi muộn và quá thời gian.** Kết thúc chuyên môn 09:00, rời 09:03, bắt đầu dọn 09:05. Ngừng từ 09:06 đến 09:07. Với định mức 2 phút, sớm nhất xác nhận lúc 09:08. Giường cũ sau chuyển không được cộng buổi.
3. **Hai người thao tác ở hai thời điểm.** Người trực A đã lưu, mất phản hồi. Sau khi đổi sang B, kiểm lại quyền và trạng thái, không gửi lại bằng danh tính mới. Nhắc “Đã thấy” không thực hiện thay việc còn thiếu.

**Phụ thuộc ngoài gói.** OC-06 còn ràng buộc bản cài với dữ liệu, dịch vụ Windows, sao lưu và phục hồi, Excel và báo cáo. OC-05 lưu sự kiện và các ngày báo cáo liên quan. Không coi kết quả Docker hoặc smoke Electron là bằng chứng nghiệm thu các phần này.
