# OC-07 · Rà soát và đối chiếu hồ sơ trên web

Ngày 25/12/2026. Dữ liệu giả, PostgreSQL 18 cô lập, Chrome 159. Phạm vi gồm [POS-05](../../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md#requirement-pos-05-phòng-hồ-sơ-và-điều-kiện-ra-viện), POS-15, 6.14, 7.18 và 7.34. Đối chiếu [quyết định hồ sơ](../../../openspec/changes/enable-multi-workstation-clinic-workflow/adr/0003-record-completion.md) và [bằng chứng kiểm giấy](oc07-closure-paper.md).

## Thao tác

1. Chọn vị trí Hồ sơ. Trên màn rộng, danh sách 300 px hiển thị các việc đã giao. Tìm theo tên có dấu hoặc không dấu, mã bệnh nhân và lọc theo bước tiếp theo. Khi bộ lọc ẩn hồ sơ đang mở, có nhắc rõ để tránh thao tác nhầm.
2. Chọn người bệnh để xem mã, tiến độ thực hiện, trạng thái điều trị, hồ sơ, phân công và đính chính. Số buổi vẫn hiển thị đủ khi vượt kế hoạch. Nếu chưa biết tổng thì chỉ hiện số thực hiện. Điện thoại hiện từng vùng và trả focus về dòng đã chọn khi quay lại.
3. Đối chiếu quyết định kết thúc. Khi có hai phiên bản giấy, mặc định chỉ hiện trường khác nhau. Bỏ chọn **Chỉ hiện thay đổi** để xem toàn bộ các trường có dữ liệu. Đối chiếu hình thức, căn cứ, người ký, ngày ký, nơi chuyển đến. Người nhập và thời điểm ghi được hiển thị riêng với lý do đính chính.
4. Thanh thao tác luôn nằm ngoài vùng cuộn. Chỉ trả giấy hoặc yêu cầu bổ sung khi có quyền tương ứng. Ghi lý do và xác nhận. Người kiểm hồ sơ không sửa nội dung chuyên môn. Mở **Lịch sử hồ sơ** để xem các trao đổi cũ có mốc thời gian và các mốc kiểm giấy hiện có.
5. Khi bàn giao, chọn người đủ quyền và xác nhận. Khi đã hoàn thiện, chỉ người có quyền ghi ra viện mới thực hiện được bước đó. Người có cả hai quyền được chọn ghi riêng hoặc gộp. Sau ra viện chỉ kiểm phần sửa, giữ mốc gốc.

## Cấu trúc

[Trang Hồ sơ](../../../src/frontend/src/pages/MedicalRecords/MedicalRecords.tsx) được tải theo vị trí trong tuyến hiện có. Cấu trúc thư mục theo ShopeeClone. [Bộ lọc](../../../src/frontend/src/hooks/useRecordQueue.ts) dùng danh sách đã được máy chủ giới hạn. [CourseRecord](../../../src/frontend/src/components/CourseRecord/CourseRecord.tsx) dùng chung với Bàn khám. [RecordDiffViewer](../../../src/frontend/src/components/RecordDiffViewer/RecordDiffViewer.tsx) chỉ nhận các cặp dữ liệu hiển thị. [API](../../../src/frontend/src/apis/medical-record.api.ts) và [kiểu](../../../src/frontend/src/types/medical-record.type.ts) tách khỏi trang. [Client HTTP](../../../src/frontend/src/utils/http.ts) giữ nguyên cách xoay phiên, CSRF và xử lý lỗi. Tái dùng modal, ngăn bàn giao, toast, skeleton, token và CSS Modules. Không thay đổi route, API, bảng dữ liệu hay thuật toán nghiệp vụ.

## Kiểm tra

| Bộ kiểm tra | Kết quả |
| --- | --- |
| `npm test`, `npm run typecheck`, `npm run lint`, `npm run web:build` | 441/441 trên 64 tệp. Kiểu, lint, kiến trúc và build đạt. Bundler cảnh báo chỉ thị `use client` của thư viện React. |
| `node --env-file=.env scripts/test-pg.mjs` | 165/165 ca tích hợp trên 57 tệp. |
| OpenSpec và quy trình | `validate --all --strict` đạt 12/12. Schema `intent-driven` hợp lệ, `doctor` báo trạng thái tốt. `node scripts/check-process.mjs` đạt 9/9. |
| [Hồ sơ và Bàn khám](../../../scripts/demo/records.mjs) qua `scripts/oc07-clinical-smoke.mjs` | Chặn thiếu quyết định và lý do trống, giữ nháp khi hủy, hai vòng bổ sung, bàn giao giữ lịch sử, người cũ bị từ chối 404, người mới ghi ra viện riêng. Kịch bản đầu từng hết thời gian ở đăng nhập trạm nhận. Chạy lại trọn luồng với bộ tệp web ổn định đã đạt. |
| `--combined-discharge` | Đúng hai quyền, kiểm Esc và focus, hủy không ghi, gộp cùng giao dịch hoặc chỉ hoàn thiện. Đổi lọc giữ đúng người đang xem. Kiểm giảm chuyển động trên nút chính. |
| [Kiểm giấy](../../../scripts/demo/paper-closure.mjs) qua `--paper-closure --headed` | Kết thúc 6/15, chặn còn việc, lọc và quay lại bằng cảm ứng, Space đổi phạm vi so sánh, Enter mở lịch sử. Kiểm trước và sau ra viện, giữ nguyên hai phiên bản trước và thời điểm, người hoàn thiện, người ghi ra viện, số buổi. Chặn ghi lặp và phiên bản cũ. |
| `scripts/web-access-smoke.mjs` và kịch bản kết nối lại của `scripts/system-reconnect-smoke.mjs` | Sáu vị trí, 1.200 hồ sơ thử, quyền theo lượt, đổi người, mất mạng, khôi phục đúng phiên và thu hồi quyền. |

Đã kiểm tràn ngang ở 1440×900, 1024×768, 390×844 và 320×680. Cảm ứng được mô phỏng trên Chrome. Chưa kiểm trên điện thoại thật.

## Giới hạn và việc tiếp theo

Tại mốc refactor `1ae6d60`, API chỉ trả giấy hiện tại và nội dung của phiên bản liền trước. Chưa có tệp bản gốc để xem trước, tên người kiểm lại và toàn bộ chuỗi bàn giao. Trạng thái được giao chỉ thể hiện quyền hiện tại. Sau khi bàn giao thành công, người cũ không còn thấy chi tiết. Giữ mở 7.17 và 7.19 cho đối chiếu tại cơ sở theo G2 và luồng rà lại dữ liệu thực hiện theo EXE-11, RPT-04. Không suy rộng kết quả kiểm giấy sang các loại đính chính này. Xem [lần kiểm tiếp theo của 7.17 và 7.19](oc07-record-recheck.md) cho dữ liệu thực hiện và lịch sử người kiểm.
