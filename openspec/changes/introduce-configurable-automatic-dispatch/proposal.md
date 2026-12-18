# Dispatch nguyên tử, availability trước continuity và simulation (OC-04)

[Quyết định ba vai trò tại quầy](../../../Docs/process/records.md#desk-roles-20261218) · Chỉ Chủ phòng khám (OWNER), Quản trị viên (ADMIN) và Điều phối viên (TEAM_LEAD) đăng nhập. Cả ba xử lý trọn lượt tại quầy, gồm ghi nhận theo chỉ định thực tế, theo dõi liệu trình và xử lý ngoại lệ. Chỉ OWNER và ADMIN quản lý cấu hình, danh mục, năng lực và tài khoản. Quyền khôi phục Owner và giữ khóa phục hồi dành riêng cho OWNER. Ghi riêng người thao tác, người thực hiện và căn cứ chuyên môn.

18/12/2026 · Đã có 1.1 và 4.1, gồm migration 040. Phần tính và chốt lịch chưa triển khai. Xem [specs](specs/), [thiết kế](design.md), [ADR](adr-index.md) và [tiến độ](tasks.md).

[Checkpoint 02/12/2026](../../../Docs/process/records.md#doc-checkpoint-20261202) ghi mốc chốt tài liệu. [Duyệt kiến trúc ngày 17/12](../../../Docs/process/records.md#arch-approval-oc01-20261217) và [quyết định B](../../../Docs/process/records.md#backend-layer-first-20261217) là căn cứ hiện hành. Quyền thực hiện theo từng gói.

## Why

Dispatch nguyên tử, availability trước continuity và simulation (OC-04) cần nhất quán với [baseline hiện hành](../../../Docs/requirements/mvp-scope-baseline-v1.md), [verification contracts](../../../Docs/requirements/verification-contracts.md) và [records](../../../Docs/process/records.md). Tài liệu đầy đủ không tự chứng minh Ready/Done/runtime.

## What Changes

- [Review 17/12/2026](../../../Docs/process/records.md#arch-review-q103-q108-20261217). 103A–105A. Kiểm lại phê duyệt từng lượt, trạng thái liệu trình, tiêu chí phụ và chặn Auto sau sự cố ngay trước khi ghi. Bỏ phương án cũ nếu cấu hình đổi.

- [97A–102A](../../../Docs/process/records.md#arch-review-q97-q102-20261217). Lập lịch và dự báo từ cùng cấu hình đã duyệt. Xét cả quy trình mới, số giường hoạt động, nhân viên đủ khả năng và thời gian bận thực tế. Tính lại sau thay đổi, bảo vệ việc đang làm. Khi ngang số lượt và chi phí chờ, cho phép ưu tiên lịch sử hoặc cân bằng tải.

- 83A–86A, 87B, 88A+B, 89A. Xét nhiều giường trước ưu tiên người cũ, thay nhân viên Auto có điều kiện, chờ có hạn, giữ người chuyển máy, kiểm nguồn người chính, phân luồng hết thời gian và dự báo có điều kiện.

- 75A–82A. Xét đúng ca, giữ tiếp xúc thực tế, loại lượt chưa đủ chỉ định và kiểm lại các giới hạn theo dữ kiện mới ở mọi chế độ.

- 67A–72A và 74A. Dùng dispatch:mode để tiếp tục Auto. Kiểm đúng kỹ năng theo thời gian và bước, phạm vi duyệt và cặp phiên bản từ đánh giá tới lúc ghi, kể cả kiểm chứng mô phỏng.

- Xét người chờ lâu nhất có thể phục vụ trước khi tối ưu số lượt. Áp dụng cho phân công, dự báo và mô phỏng. Báo Leader khi bị vượt hai lượt hoặc chờ 30 phút.
- Giữ chế độ đã chọn khi đổi người trực. Với Auto, hệ thống có thể gán khách đang chờ dù không còn phiên người dùng. Gợi ý vẫn cần duyệt. Không tự bắt đầu điều trị.
- 66B. Sau khi dừng bất thường, giữ Auto đã chọn và tạm ngưng gán mới tới khi người trực có quyền xác nhận. Không đổi quy tắc 52 khi tiến trình vẫn hoạt động.

- Lọc ACTIVE/ON_DUTY/không pending, qualification, trống direct windows/buffers/closeout và monitor trước continuity.
- Locked revalidation, patient/employee guards, GiST PLANNED/ACTUAL; chỉ commit READY bed, replan phần chưa bắt đầu khi overrun.
- Explicit horizon120m, cohort/unserved waiting cost, deterministic candidate budget/canonical tie-break.
- Worker adapter chạy CPU, watchdog/cancel và best-found timeout; không tuyên bố optimum hoặc không block từ budget đơn thuần.

## Capabilities

### New Capabilities

- configurable-automatic-dispatch: evaluate/commit, resource eligibility, actual/planned và employee capacity.
- dispatch-simulation-evaluation: reproducible horizon/cohort/ranking/budget và capacity comparison.

### Modified Capabilities

Giữ nguyên năm đặc tả quy trình đã đồng bộ. Quy tắc về bố cục và kiểm phụ thuộc dùng chung được quản lý ở [FND-11](../establish-clinicflow-local-foundation/specs/local-runtime-foundation/spec.md).

## Impact

Owner: clinical-operations; giữ 3 chủ sở hữu nghiệp vụ trong [5 tầng tập trung](../../../Docs/architecture/03-backend-lld.md#1-cấu-trúc-và-dependency), 26 bảng vật lý cuối cùng. OC-01..03 và SEC slice; 040 tạo session/step rồi ALTER031 giữ exam reservations. Rules đã chốt dùng lại, không hỏi lại D-BUF/AUTO/MON/END/OBJ/DATA.

[HLD](../../../Docs/architecture/01-system-hld.md), [DB manifest](../../../Docs/architecture/02-database-lld.md#4-manifest-migration-va-thu-tu-phu-thuoc), [Backend](../../../Docs/architecture/03-backend-lld.md), [Frontend](../../../Docs/architecture/04-frontend-lld.md) là nguồn chi tiết; không mở microservices hoặc deployment. Lần chuyển tầng chỉ thay cách tổ chức và kiểm chứng mã hiện có.

## Bổ sung phạm vi ngày03/12/2026

DSP-11/12 theo041/042: read-only forecast dùng full [asOf,shiftEnd], profile/mix/tỷ lệ khám, existing queue trước additional demand và4 số/unknown/asOf/assumptions. Online horizon120m được cap ở shiftEnd, không thay forecast full-ca. Worker qua port đóng read tx trước CPU search; best-found khác proven bound. Kế hoạch mới kịp cleanup, việc đã bắt đầu không clock-stop. Nguồn: [quyết định12–27](../../../Docs/process/records.md#arch-review-q12-q27-20261203) và [SHIFT-CAPACITY-001](../../../Docs/requirements/shift-intake-and-capacity-forecast.md). Đối chiếu [tiến độ từng đầu việc](tasks.md). Việc đồng bộ tài liệu không tự mở quyền triển khai, commit, push hoặc phát hành.
