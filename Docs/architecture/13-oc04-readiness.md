# Từ quầy tiếp nhận đến điều phối

18/12/2026 · [Hồi quy sau khi gom tầng](../process/evidence/backend-layer-first-2026-12-18.md) · [Kết quả kiểm lại nền hệ thống](../process/evidence/oc03-final-2026-12-17.md) · [Review kiến trúc OC-04](10-review-oc04.md) · [65 đầu việc](../../openspec/changes/introduce-configurable-automatic-dispatch/tasks.md)

## Kết luận cho bước tiếp theo

Đã chuyển sang [phương án B](03-backend-lld.md#1-cấu-trúc-và-dependency) và kiểm lại trước 1.2. Khi triển khai, khai báo nhóm `scheduling` thuộc `clinical-operations` trong [bộ kiểm phụ thuộc](../../scripts/architecture.mjs) cùng với tệp đầu tiên. Thuật toán ở `domain/scheduling`, điều phối ở `application/use-cases/scheduling`. Dùng cổng lâm sàng và hợp đồng công khai của nguồn lực. Giữ thứ tự lọc người đủ khả năng và trống lịch trước khi xét người từng phục vụ.

**Đủ cơ sở để bắt đầu 1.2–1.4 trên dữ liệu giả.** OC-04 hiện có 1.1 và 4.1. Đã kiểm đường nâng schema 031 → 040, chưa có thuật toán chọn lịch hoặc lệnh chốt lịch. Chưa đủ cơ sở bật tự gán, công bố công suất tối đa hay cho vận hành tại quầy thực.

Đầu ra đầu tiên là một bộ dữ liệu đọc nhất quán của một ca và kết quả kiểm có thể chạy lại. Đọc cùng mốc thời gian, phiên bản và tập khách. Lưu gói, từng mục và khoảng kỹ năng có hiệu lực, tình trạng thực tế, lịch dự kiến, số đã tính và số phải duyệt. Kiểm hợp đồng bằng cách ghi rồi đọc lại, kể cả danh sách rỗng, đổi ca, tài nguyên bị rút giữa chừng và dữ liệu chưa đủ. Chưa cần bản Stitch ở bước này.

## Checklist đánh giá và hồi quy

| Phần đã làm | Cách kiểm mỗi khi thay đổi | Dấu hiệu phải dừng tích hợp |
|---|---|---|
| [OC-01](../process/evidence/oc01-foundation-2026-12-17.md) · nền máy | Khởi động HTTPS nội bộ, kiểm máy và tập dữ liệu, thử lỗi, phục hồi, vòng đời Electron và bàn phím | Mở quyền ghi khi chưa sẵn sàng, rò dữ liệu phiên hoặc tồn tiến trình sau thoát |
| [010 và 020](../process/evidence/oc02-010-iam-020-2026-12-17.md) · danh mục, quyền, nhật ký | Chạy lại migration trên schema tách biệt. Thử vai trò thật, đăng nhập lại, quyền đổi, gửi lặp, lỗi lúc ghi, quyền SQL tối thiểu | Ghi một phần, lặp lịch sử, vai trò sai vẫn ghi được, lộ hồ sơ trong log |
| [OC-02](../process/evidence/oc02-office-2026-12-17.md) · nguồn lực | Thêm bớt giường, máy, nhân sự, phiên bản, kỹ năng, giới hạn, ca và cấu hình. Kiểm lại các thao tác trong Chrome | Kế hoạch giữ người đã nghỉ, nhận việc mới khi chờ bàn giao, mặc định số giường hoặc thời lượng trong code |
| [OC-03](../process/evidence/oc03-final-2026-12-17.md) · khách và chỉ định | Thử mới, trở lại, quá giờ, thiếu dữ liệu, hoãn, tạm vắng, lịch sử bổ sung, 20 + 2, 21/7, 42, vượt tổng, chờ dọn và hai người cùng ghi | Xếp sai người hoặc sai ca, bỏ qua xác nhận, trả giường đã dùng, đếm trùng, mất việc thật |
| [040](../../tests/integration/upgrade-040.test.ts) · quan hệ dữ liệu | Kiểm khóa ngoại, vùng thời gian, dữ liệu khám trước nâng cấp và lịch sử sau nâng cấp | Phiên cũ mất liên kết hoặc bản nhập lịch sử sinh giữ chỗ hiện tại |

Lặp `npm run check` trên schema thử, sau đó `npm run test:resources`, `npm run test:intake`, `npm run test:browser`, `npm run test:desktop` với bản build cùng revision. Kiểm quy trình khi sửa OpenSpec. Lưu lệnh, môi trường, revision, kết quả và giới hạn. Tách lỗi hồi quy khỏi số đo KPI. Nếu có lỗi, lưu ca tái hiện và chạy lại cả nhóm liên quan sau sửa.

## Thứ tự triển khai đề nghị

| Thứ tự | Đầu việc OC-04 | Kiểm trước khi đi tiếp |
|---|---|---|
| 1 | 1.2–1.4, 4.9, 7.1 · dữ liệu đọc, giới hạn tính, cấu hình dự báo, bộ ca mẫu | Chặn trộn hai phiên bản khi có thay đổi giữa lần đọc. Dùng cùng dữ liệu đầu vào để so kết quả trực tuyến, mô phỏng và dự báo. |
| 2 | 2.1–2.7, 2.10–2.12, 2.14, 7.2 · bộ kiểm lịch độc lập | Khớp từng khoảng thao tác, giám sát, hỗ trợ chuyển máy và dọn. Kiểm cả lúc kết thúc. Người bận từng phục vụ phải thua người đủ kỹ năng đang trống. Dọn nằm trong đệm, không cộng hai lần. |
| 3 | 2.8–2.9, 2.13, 2.15, 3.1, 4.8 · sinh và so lịch nhiều giường | Ưu tiên người chờ trước có phương án khả thi, thử 45/22/22 và hai giường cùng trống. Sau đó so số hoàn tất, thời gian chờ rồi mới xét liên tục hoặc cân tải. Phân biệt hết ngân sách, bị hủy và thiếu căn cứ. |
| 4 | 3.2–3.4, 3.8–3.14, 4.2–4.7, 4.10–4.14 · ghi dưới khóa | Chạy tranh chấp 50 lần, không vượt trần giám sát. Kiểm lại phiên bản và căn cứ trước ghi. Auto khi đăng xuất khác với sau sự cố. Không tự bắt đầu điều trị. |
| 5 | 3.5–3.7, 5.1–5.6, 7.3–7.7 · API, mô phỏng, dự báo và kiểm chéo | Tách đang chờ, kịp, không kịp và số nhận thêm. Hiển thị số chưa biết, giả định và độ chắc chắn. Thử còn 3 chỗ, đã có 1 khách chờ đủ điều kiện, chỉ nhận thêm 2. Dự báo 0 chỉ cảnh báo, không đổi cửa nhận. |
| 6 | 6.1–6.5 · màn hình điều phối, phê duyệt, dự báo và mô phỏng | Đến đầu việc UI mới gửi prompt theo từng chức năng. Nhận và review Stitch tương ứng trước khi code. Kiểm 1024 × 768 và 1440 × 900, quyền, dữ liệu cũ, focus và phục hồi. |

## Rủi ro cần khóa trước khi ghi lịch

1. **Chỉ định thay đổi sau khi gợi ý.** Gắn phiên bản chỉ định với kế hoạch. Dùng [kiểm tra trong giao dịch](../../src/backend/application/use-cases/treatments/review-order.ts) ở lúc chốt, giữ khóa bệnh nhân đến hết giao dịch. Kiểm lại lịch sử, xác nhận vượt đúng lượt, mã bệnh, phiên bản và phần chưa bắt đầu. OC-05 phải gọi lại khi bắt đầu. Không biến một kết quả đọc cũ thành quyền ghi.
2. **Hai lệnh tranh cùng người hoặc giường.** Khóa nhất quán rồi đọc lại. Giới hạn giám sát kiểm trên hàng nhân viên. GiST không bao phủ tổng tải giám sát. Tách giữ dự kiến hữu hạn với chiếm dụng thật đến khi xác nhận. Không chồng lịch với bàn khám và thời gian đệm.
3. **Đổi cấu hình hoặc gián đoạn.** Khi phiên bản thay đổi, bỏ phương án cũ và tính lại phần chưa chạy. Giữ công việc thực tế. Xác minh chưa tiếp xúc giường trước khi thay người hoặc nhả. Kiểm riêng tín hiệu dừng bất thường, khôi phục và việc đăng xuất bình thường.
4. **Đo công suất.** Không lấy số giường nhân số chu kỳ làm cam kết. Thử thay đổi số giường, trần giám sát, thiếu người kết thúc, người thực hiện lâu, máy di động và cơ cấu gói. Ghi thời gian của bộ tính và số lần hết ngân sách. Đo trên máy đích trước khi kết luận hiệu năng.

Phần kiểm tích hợp OC-04, OC-05, báo cáo đầy đủ, bản cài thật, backup/restore và UAT vẫn **Not Run**. Không thay đổi quyền Git hoặc phạm vi các gói khác.
