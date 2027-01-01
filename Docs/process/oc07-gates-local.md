# OC-07 · Phạm vi G1–G4 được chọn cho web

**28/12/2026 · Chủ dự án chọn phương án A cho 14 mục sau [c5a395a](https://github.com/buitienthanh27/Acupuncture-Resource-Scheduling-System/commit/c5a395afc0a2ea992a7bd59dd7a07b5a300ed058).** Đây là quyết định về quy trình, kiến trúc và quyền tiếp tục kiểm thử local. [Kế hoạch](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) tách phần xét chuyển tiếp khỏi việc thực địa. Không ký thay phòng khám, không mua hạ tầng, không dùng dữ liệu thật, không cấp quyền phát hành.

[Phiếu ghi riêng kết quả hai lượt](evidence/oc07-gates-trial.md) · [Bằng chứng kiểm thử](evidence/oc07-gates-checks.md)

## G1 · Quy mô và nguồn lực

**1.2A.** Diễn một ca đủ sáu vị trí và một ca kiêm nhiệm. Thử 20 phiên tổng hợp, lấy 120 lượt/ngày làm giả định dự toán theo [mô hình VPS](../architecture/08-web-vps.md). Chỉ chọn nhà cung cấp khi đã biết tải đỉnh, thiết bị, người trực từng ca, lịch thử, người thay thế, chủ giữ khóa và ngân sách tên miền, máy, bản độc lập và vận hành. Chủ dự án chịu trách nhiệm chốt nguồn lực, kỹ thuật theo dõi dung lượng, cơ sở đối chiếu lịch. Chưa có số liệu thực tế.

## G2 · Giữ đúng luồng và bằng chứng

| Mục | Quyết định A | Để nghiệm thu tại cơ sở |
|---|---|---|
| 1.3 | Quầy chỉ Tiếp nhận theo mặc định nghiệp vụ. Kiêm nhiệm chuyển đúng vị trí đã cấp. Đo, bật tự động, duyệt và ghi thay tách riêng. | Kiểm cả hai ca, thiếu liên kết nhân viên, thu hồi giữa chừng và người ghi khác người làm. Không tự đổi quyền tài khoản đang có. POS-01-S1/S3, W6B, D10–11. |
| 1.4 | Sổ khớp người, đợt, chỉ định còn hiệu lực và tiến độ thì nhận một lần sau đối chiếu. Đổi gói, thiếu bằng chứng hoặc thay phiên bản thì giữ lượt, chờ người có quyền, chưa giữ giường. | Quầy và bác sĩ thử đủ bốn trường hợp. Không phát sinh lượt khám giả hay bỏ kiểm đo. POS-02-S2/S3, Q74. |
| 1.5 | Trả đúng sai lệch với lý do, rà cuối đợt. Người được giao chỉ gộp hoàn thiện và ghi ra viện khi có cả hai quyền, quyết định chuyên môn và đủ căn cứ. | Dùng [phiếu rà hồ sơ](evidence/oc07-record-recheck.md) cho thiếu giấy, đủ căn cứ, dừng ở 6/15, đính chính sau chốt và dữ liệu cũ. Giữ người, giờ, chỉ định và mốc gốc. D07, POS-05-S1/S2, POS-15-S3–S5. |
| 1.6 | Đo thăm dò từng luồng trên máy và mạng đích theo 34C. Duyệt ngưỡng và cố định hồ sơ tải trước một lượt nghiệm thu khác. | Đo lần đầu, lặp, ca đông và khi sao lưu. Tách API, SSE, che dữ liệu và thời gian thao tác. Không ghi trùng hay rò cho người sau. Mốc phục hồi vẫn 15 phút dữ liệu và 30 phút đến khi an toàn. Chưa chốt p95. |
| 1.13 | Chỉ giữ bước bị ảnh hưởng. Không suy ra ngày gốc. Chờ bác sĩ thì giữ mốc, chưa giữ giường. Một buổi bình thường, ngoại lệ cần xác nhận ngày và tổng kể cả buổi đầu. Chỉ trừ suất khi bắt đầu điều trị. | Thử đổi mã, thiếu ngày và dừng giữa buổi. Sáng đã khám chưa làm thì chuyển cả điều trị sang chiều, xác nhận lại có mặt, giữ lần khám. D01, BN12, POS-09-S3, POS-11-S5, POS-13-S2. |
| 1.16 | Quầy hiển thị hiện tại, báo cáo theo kỳ. Phân biệt lượt, người, buổi và hai loại thời gian chờ. Nếu công tắc chi phối tệp đã tắt trước khi giao thì chặn giao, giữ nhắc hiện có. Thu hồi quyền ưu tiên. Không tự ghi đã lưu. Nâng cấp giữ cấu hình đã có. | Duyệt mẫu ẩn danh với hai trạm trước, trong và sau giao tệp. Tệp đã tải nằm ngoài khả năng thu hồi. Không áp công tắc tiền cho báo cáo ngày hoặc ra viện. POS-23-S3, POS-24-S4/S5. |
| 1.19 | Khởi tạo kỳ 7 ngày lịch, cho đổi sang ngày thực điều trị. Ngày vắng không sinh dịch vụ. Ngày lịch thứ 21 tính từ xác nhận loại chính để nhắc bác sĩ rà lại. Bắt buộc xác nhận đã đo, hai số tùy chọn. Bác sĩ kiêm hồ sơ cần được giao đủ quyền. | Thử ngày 03 vắng trong kỳ 01–07, nghỉ lễ, ngày 14 và 21, thiếu xác nhận, tắt phòng riêng khi chưa có người nhận. Không tự đổi bệnh hay đóng đợt. W2–W5, POS-09-S2, POS-11-S1, POS-26-S1, POS-30-S1. |

## G3 · Chuyển tiếp OC-01–06

| Mục | Giữ từ bản trước | Chuyển sang website và cách kiểm |
|---|---|---|
| 1.7A · OC-01 | Năm tầng, PostgreSQL, kiểm đích và phiên bản, một nguồn ghi | Website dùng chung trên PC và điện thoại được duyệt. Dịch vụ giữ điều phối và nhắc việc khi đóng tab. Bỏ phụ thuộc Electron, IPC và vòng đời máy quầy. Mất mạng dừng ghi trên trạm đó, dùng giấy và đối chiếu sau nối lại. LAN-01-S1–S3, LAN-02-S2. |
| 1.8A · OC-02/03 | Nhân viên, ca làm, năng lực có thời hạn, phiên bản chỉ định và lịch sử | Cơ sở mới bắt đầu trống. Ưu tiên đối chiếu đợt mở nếu có. Lịch sử khác nhập sau theo quyền Q74. Không suy diễn thiếu dữ liệu là 0. Kiểm trùng tên, giao đúng ID người, đợt, lượt và nhân viên. Chỉ bàn giao một lần. POS-02-S1, POS-03-S1. |
| 1.9A · OC-04/05 | Điều kiện cứng, khóa, đệm, phân biệt thực tế và kế hoạch | Ca thử đầu dùng Gợi ý. Chỉ người đã có quyền thử Auto sau đối chiếu bàn giao, quá giờ, mất mạng và khởi động lại. Ưu tiên người khả dụng, trọn buổi, ít đổi rồi mới xét quen hoặc cân tải với kết quả tương đương. Một người kiêm đúng pha chỉ khi đủ năng lực, loại chính, chỉ định ký, giám sát và tải. Kéo cần bác sĩ khi cấu hình yêu cầu. Tự ghi là chính, ghi thay truy đúng căn cứ và hai mốc. POS-04-S1/S4, POS-19-S1–S5, POS-29-S11. |
| 1.10A · OC-06 | Tài khoản cá nhân, nhật ký, bản nền, WAL, bản ghim và khóa thuộc Chủ | ADR-0012 một máy chỉ còn làm lịch sử. ADR-0013 giữ chạy bù, thay Task Scheduler bằng cron 00 giờ Việt Nam và giám sát dịch vụ. Giữ hai bản tốt, phải có nguồn độc lập trước vận hành thật. Không dùng AWS. 8.8 dùng OneDrive Microsoft 365 của tổ chức, thử thật sau. Không cấp lại quyền tự động. Thu hồi phiên, cô lập nguồn cũ và xác minh lại trạm sau phục hồi. LAN-03-S2, LAN-05-S3/S6/S7. |

**1.11A.** [Sổ ADR](../../openspec/changes/enable-multi-workstation-clinic-workflow/adr-index.md) chấp nhận 0001–0003. 0004 chỉ duyệt thử mTLS với từng trạm, hai thiết bị, hai mạng, cấp mới, gia hạn, mất máy, thay máy và thu hồi SSE. 0005 được duyệt sau đó tại 1.17A. 0006 đã duyệt, giới hạn ba danh mục. [Giao dịch và API](../architecture/03-backend-lld.md), [cài mới và nâng cấp](evidence/oc07-53-upgrade-restore.md) dùng một bộ migration theo đúng thứ tự, kiểm lược đồ, dữ liệu và phiên. Giữ mở phần xác minh cấu hình đích.

### 1.17A và 5.14A · Chủ dự án chốt ngày 01/01/2027

**1.17A.** [ADR-0005](../../openspec/changes/enable-multi-workstation-clinic-workflow/adr/0005-service-valuation.md) được chấp nhận về kiến trúc. Căn cứ từng lần thực hiện giữ giá và chế độ áp dụng theo giờ bắt đầu thực, theo dõi kỳ bằng ngày hoàn tất. Đối chiếu theo khóa loại, mã nguồn, phiên bản khi sửa hoặc phục hồi. Giữ giá cũ đến khi xác nhận sửa riêng. Đếm chuyển người giữa hai thủ thuật liên tiếp, tách biệt với phân bổ. 20 phiên và 120 lượt/ngày vẫn là giả định. Giữ mở 1.17 để đo tải và đối soát trên máy đích theo 34C.

**5.14A.** Đợt đầu dùng QR hoặc nhập tay có đối chiếu. Giữ nguyên số đã xác minh, lịch sử và hai bảng 097. Tắt toàn bộ quyền ảnh thật tại quầy và máy chủ, kể cả sau phục hồi. Chỉ bài kiểm tra cô lập được nạp chính sách ảnh giả. Muốn đổi phạm vi phải chốt riêng mục đích, căn cứ, phân quyền, thời hạn, quy trình xóa và xử lý bản sao. [Bằng chứng và giới hạn](evidence/oc07-g3-values-identity.md).

## G4 · Quyền thực hiện theo nhóm

**1.12A.** Duyệt riêng phạm vi local trên main `c5a395a`. Các đầu vào [thiết kế](../../openspec/changes/enable-multi-workstation-clinic-workflow/design.md), task 4.35, 6.18, 8.11–8.13 và 8.17 đã có trên main. Chủ dự án duyệt phạm vi, người triển khai chạy từng nhóm và dừng khi kết quả không khớp. Chỉ dùng bộ giả, PostgreSQL thử riêng, trình duyệt loopback. Rà Git và phụ thuộc, chạy hồi quy G5, kiểm quyền đang thay đổi, báo cáo và sao lưu. Không chuyển thành quyền triển khai thật.

Dừng ghi nếu sai nguồn, sai phiên bản, sai số đếm, còn quyền cũ hay có bản sao lỗi. Bảo toàn thay đổi phát sinh. Chỉ quay về nguồn cũ đã kiểm nếu chưa có ghi mới. Có ghi mới phải đối chiếu trước khi cho mở một nguồn tương thích. [Bằng chứng kiểm mốc 9.4](evidence/oc07-94-local.md) và [kết quả theo nhóm](evidence/oc07-gates-checks.md).

## Nguồn đối chiếu

Các mốc [bản trích 22/12](../requirements/oc07-trao-doi-2026-12-22.md) dùng cho phần tùy chỉnh. Tệp 2 phút 00:55–02:30 về kiêm nhiệm. Tệp 5 phút 15:00–17:20, 26:40–28:15, 41:15–43:00 và 49:25–50:00 về đợt dở, xuất, ký và mốc cũ. Tệp 6 phút 05:00–06:45, 10:00–12:20 và tệp 7 phút 01:15–05:00 về người xác nhận, sổ, lịch và đo. Tệp 9 phút 00:00–01:12, 05:55–10:00 về chuyển dữ liệu và pha máy. Áp dụng [W1–W9](../requirements/oc07-web-review.md), [sau BRD](../requirements/oc07-brd-review.md) và lựa chọn A mới nhất của chủ dự án.

Đối chiếu ngày 28/12/2026 với [Luật Khám bệnh, chữa bệnh hợp nhất 214/2026, Điều 39, 62, 69, 76–77](https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/12/214-vbhn-vpqh.signed.pdf) và [Quyết định 486/QĐ-BYT, quy trình 19 mục 5.1](https://bvyhctpy.yte.daklak.gov.vn/wp-content/uploads/2026/07/Quyet-dinh-486.2026-cua-BYT-dien-cham.pdf#page=1). Cơ sở cần xác nhận người được làm trực tiếp, hỗ trợ và ký theo phạm vi hành nghề. Quyền trên web không chứng minh đủ điều kiện chuyên môn. Mốc xuất, rà loại, việc chèn pha và trạng thái ra viện nội bộ không tự tạo dịch vụ hay xác nhận chứng từ thanh toán.
