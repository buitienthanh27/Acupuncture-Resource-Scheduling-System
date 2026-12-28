# OC-07 · Truy vết 112 mục

**Bổ sung sau W1–W9.** Xem [10 xác nhận sau BRD](oc07-brd-review.md), [phạm vi thay thế](../process/records.md#oc07-brd-positions-20261222) và [bằng chứng](../process/evidence/oc07-web-positions-2026-12-22.md). D01 cập nhật ca và chuyển chiều, D10 giới hạn quyền đo, D11 giao hướng dẫn đích danh, D07 tách quyền ra viện và giới hạn hàng Hồ sơ. Tạm dừng tính công và vật tư y tế để chốt luồng chính. Giữ số thứ tự và nội dung gốc để truy vết.

**Sau 112 câu.** [ĐP01–ĐP08](oc07-dispatch-review.md) bổ sung Q01–02, Q13, Q47 và Q83–88. [W7A theo loại chính](configurable-dispatch.md#kết-hợp-theo-loại-bệnh-chính) phân biệt đủ điều kiện kết hợp, đủ năng lực kiêm nhiệm và bác sĩ trực tiếp. Giữ số câu gốc. Truy vết bổ sung tại 2.30, 3.10, 4.45, 5.27, 6.23, 7.50–7.51 và 8.25. [BN01A–BN08A](oc07-patient-review.md) bổ sung quy tắc tiếp nhận và tra cứu sau 112 câu. BN12 đang lấy ý kiến về thao tác cuối còn mở ở Q14.

> **Cập nhật v0.4 · 22/12/2026**. Đọc [quyết định web W1–W9](oc07-web-review.md) cùng [tám bản ghi theo phút](oc07-trao-doi-2026-12-22.md) trước. Bản mới chọn máy chủ ngoài, sao chép vào phần mềm cũ, lịch nghỉ và kỳ cấu hình, bổ sung hướng dẫn, đo lượt mới, mẫu loại bệnh, kỳ xuất 7 ngày và cảnh báo ngày 21. Không dùng khóa mã 7 ngày trong bản đích. Các số liệu và kết luận v0.2 bên dưới là lịch sử.

[Đọc kết luận trước](oc07-review.md) · [Đặc tả vị trí](../../openspec/changes/enable-multi-workstation-clinic-workflow/specs/position-based-visit-workflow/spec.md) · [Kế hoạch](../../openspec/changes/enable-multi-workstation-clinic-workflow/tasks.md) · [Nhật ký gốc](../process/records.md#cr-oc07-20261220)

Mỗi mã Q dẫn tới phát biểu của chủ dự án. Cột ca trỏ bằng mã tìm kiếm trong đặc tả, cột việc là các đầu việc dùng trực tiếp những ca đó. Cột ca và việc dẫn tới bản đích v0.4. Dòng ghi thay đổi chỉ giữ lời cũ để đối chiếu lịch sử, không dùng làm kết quả mong đợi mới. Các ca mô tả hành vi mong đợi. Chưa có revision triển khai, kiểm chứng ứng dụng hoặc bản phát hành OC-07. Đọc cả các mục có liên quan nếu một nội dung được làm rõ qua nhiều câu.

Mốc nguồn ghi âm được nhóm trong [bảng đối chiếu](oc07-review.md). Những quy tắc chỉ có trong nhật ký vẫn giữ nguồn chủ dự án. [Bổ sung về vị trí](../process/records.md#oc07-exam-desk-20261220) và [làm rõ đối tượng khóa](../process/records.md#oc07-wait-7d-20261221) áp dụng cùng Q01, Q06–09, Q28–35 và Q47. Ưu tiên kiểm P0 cho danh tính, luồng điều trị, hồ sơ và toàn vẹn dữ liệu, P1 cho tiện ích và trình bày. Thứ tự đề xuất không cắt phạm vi.

## Tiếp nhận, bàn khám và đối chiếu

| Nguồn | Nội dung gốc và tác động mới | Ca chính | Việc liên quan |
|---|---|---|---|
| [Q01A](../process/records.md#oc07-q01-20261220) | Tách Tiếp nhận và Điều phối, cá nhân được kiêm nhiệm khi cấp đủ. | POS-07-S1, POS-01-S1, POS-28-S1 | 1.3, 1.20, 2.5, 2.10, 2.27, 4.2, 4.39, 5.25, 6.3, 6.12, 6.20, 7.4, 7.41, 7.44 |
| [Q02A](../process/records.md#oc07-q02-20261220) | Tiếp nhận chuyển khám, tự ghép bàn và bác sĩ. Giao việc chưa bắt đầu tính giờ. | POS-07-S2, POS-02-S1 | 1.8, 2.10, 4.4, 4.13, 5.18, 6.4, 7.8, 7.9, 8.14 |
| [Q03A](../process/records.md#oc07-q03-20261220) | Số bàn và bác sĩ độc lập, không cặp cố định, thiếu thì xét lại. | POS-07-S2, POS-07-S4 | 2.10, 4.13, 5.18 |
| [Q04A](../process/records.md#oc07-q04-20261220) | Điều phối bật riêng Nhận khám và Nhận điều trị trong phạm vi năng lực. | POS-07-S1 | 2.10, 6.12 |
| [Q05A](../process/records.md#oc07-q05a-20261220) | Giữ cả đi làm và hai lựa chọn qua ngày, không yêu cầu duyệt lại mỗi ca. | POS-07-S3 | 2.10, 5.12, 7.22, 7.28 |
| [Q06C](../process/records.md#oc07-q06-20261220) | Bác sĩ tự nhập hoặc yêu cầu hỗ trợ. Bác sĩ có thẩm quyền ký bản hiện hành. | POS-08-S1 | 4.14 |
| [Q07A](../process/records.md#oc07-q07-20261220) | Hồ sơ chỉ nhận nháp bác sĩ chuyển, độc lập rà cuối đợt. | POS-08-S1 | 4.14 |
| [Q08A](../process/records.md#oc07-q08-20261220) | Căn cứ nháp là sổ ký đúng người và lượt. Bác sĩ chọn trước nếu cần. | POS-08-S2, POS-08-S1 | 2.11, 4.14, 6.12, 7.22, 7.29 |
| [Q09A](../process/records.md#oc07-q09-20261220) | So cả mục bỏ và mục thêm, giữ bản ban đầu, chưa được sửa bản đã xác nhận. | POS-08-S2, POS-08-S3 | 2.11, 4.14, 6.12, 7.22, 7.29 |
| [Q10A](../process/records.md#oc07-q10-20261220) | Sổ khớp và đủ điều kiện thì tiếp nhận chuyển thẳng vào hàng, chưa phân giường. | POS-02-S2, POS-09-S1 | 1.4, 2.6, 2.12, 4.5, 4.16, 5.6, 5.17, 6.4, 7.10, 7.22 |
| [Q11B](../process/records.md#oc07-q11-20261220) | **Đối chiếu v0.4 trước khi áp dụng.** Chờ đo ngay trong hàng, không giữ giường, đủ điều kiện thì xét theo mốc gốc. | POS-09-S1, POS-09-S2 | 1.19, 2.12, 4.16, 5.17, 6.12, 7.22, 7.30 |
| [Q12C](../process/records.md#oc07-q12-20261220) | Nhân viên y tế có quyền đo tự ghi nhận ở máy hợp lệ. | POS-09-S2 | 1.19, 2.12, 4.16, 6.12, 7.30 |
| [Q13B](../process/records.md#oc07-q13-20261220) | **Đối chiếu v0.4 trước khi áp dụng.** Phải xác nhận Đã đo, hai số có thể trống. | POS-09-S2 | 1.19, 2.12, 4.16, 6.12, 7.30 |
| [Q14](../process/records.md#oc07-q14-20261220) | Bất thường trao đổi trực tiếp, chưa xác định thao tác cuối khi cần bác sĩ. | POS-09-S3 | 1.13, 2.12 |
| [Q15C](../process/records.md#oc07-q15-20261220) | Phân biệt chỉ buổi này với từ buổi này đến hết đợt. | POS-08-S4 | 2.11, 4.15, 5.15, 7.29 |
| [Q16A](../process/records.md#oc07-q16-20261220) | Quên sổ giữ lượt cho bác sĩ xác minh, không ép khám đầu. | POS-10-S1, POS-02-S3 | 1.4, 2.6, 4.5, 4.15, 7.8, 7.10, 7.30, 9.3 |

## Hồ sơ và máy dùng chung

| Nguồn | Nội dung gốc và tác động mới | Ca chính | Việc liên quan |
|---|---|---|---|
| [Q17C](../process/records.md#oc07-q17-20261220) | [1.5A](../process/oc07-gates-local.md) xử lý sai lệch từng lượt, rà cuối đợt. Chờ diễn tại cơ sở. | POS-15-S4, POS-30-S2 | 4.24, 4.41, 6.14, 7.42, 7.46 |
| [Q18A](../process/records.md#oc07-q18-20261220) | Một yêu cầu bổ sung chỉ rõ mục thiếu hoặc sai và lý do. | POS-15-S3 | 4.24 |
| [Q19A](../process/records.md#oc07-q19-20261220) | [1.5A](../process/oc07-gates-local.md) gộp sau đóng chuyên môn khi đủ căn cứ và người được giao có cả hai quyền. Còn lại tách bước. | POS-15-S4, POS-26-S1 | 1.19, 2.26, 4.24, 4.37, 6.14, 7.42, 8.20 |
| [Q20A](../process/records.md#oc07-q20-20261220) | Xin dừng sớm giữ tiến độ thực và lý do, không tạo buổi chưa làm. | POS-15-S1, POS-15-S2 | 4.23, 7.34 |
| [Q21C](../process/records.md#oc07-q21-20261220) | Khi kết thúc sớm, Hồ sơ đối chiếu xác nhận bác sĩ trên máy hoặc giấy trước ra viện. | POS-15-S4 | 4.24, 6.14 |
| [Q22A](../process/records.md#oc07-q22-20261220) | Đợt cũ đã đóng chỉ lưu lịch sử, đợt dở tiếp tục đúng tiến độ. | POS-18-S1 | 4.28 |
| [Q23A](../process/records.md#oc07-q23-20261220) | Cảnh báo tự hết sau sửa đúng, yêu cầu đã gửi vẫn phải kiểm lại. | POS-15-S3, POS-15-S5 | 4.24, 7.24, 7.34 |
| [Q24A](../process/records.md#oc07-q24-20261220) | Người khác có quyền Hồ sơ có thể kiểm cùng yêu cầu, giữ các lần trả. | POS-15-S3 | 4.24 |
| [Q25A](../process/records.md#oc07-q25-20261220) | Kiểm giấy thủ công một lần, không tích lại từng giấy hay nhập lại dữ liệu đã có. | POS-15-S4 | 4.24, 6.14 |
| [Q26A](../process/records.md#oc07-q26-20261220) | **Đối chiếu v0.4 trước khi áp dụng.** Kỹ thuật viên dùng chung máy Windows, chỉ thao tác phần việc của mình. | POS-01-S2, POS-14-S1, LAN-01-S3 | 1.18, 2.4, 4.3, 4.22, 5.5, 6.8, 6.19, 7.24, 7.33, 7.41, 7.44, 8.16, 8.19, 9.2 |
| [Q27A](../process/records.md#oc07-q27-20261221) | Mật khẩu cá nhân, xác nhận liên tiếp hoặc xác nhận và đăng xuất khi rời máy. | POS-14-S1, POS-04-S2 | 3.2, 4.8, 4.22, 6.6, 7.15, 7.24, 7.33, 8.16 |

## Chu kỳ, buổi và ngoại lệ

| Nguồn | Nội dung gốc và tác động mới | Ca chính | Việc liên quan |
|---|---|---|---|
| [Q28](../process/records.md#oc07-q28-20261221) | **Đối chiếu v0.4 trước khi áp dụng.** Mốc chu kỳ đầu là bắt đầu khám thực tế cho mặt bệnh. D cấu hình, khởi tạo 7. | POS-11-S1, POS-11-S5, POS-26-S1, POS-26-S4, POS-26-S5 | 1.13, 1.19, 2.13, 2.14, 2.26, 2.29, 4.18, 4.37, 4.43, 5.26, 6.13, 6.22, 7.42, 7.43, 7.47, 7.48, 8.20 |
| [Q29A](../process/records.md#oc07-q29-20261221) | **Đối chiếu v0.4 trước khi áp dụng.** Ngày khám là ngày 1, khóa đầu ngày N + D theo lịch Việt Nam kể cả ngày vắng. | POS-11-S1, POS-26-S1, POS-26-S4 | 1.19, 2.13, 2.26, 2.29, 4.18, 4.37, 4.43, 5.26, 7.42, 7.43, 7.48, 8.20 |
| [Q30](../process/records.md#oc07-q30-20261221) | Phương pháp theo chẩn đoán và chỉ định thật, đến hạn không tự đổi hoặc đóng đợt. | POS-11-S4, POS-11-S2 | 2.13, 3.5, 5.15, 5.23 |
| [Q31B](../process/records.md#oc07-q31-20261221) | **Đối chiếu v0.4 trước khi áp dụng.** Hết D khóa mã đó cho điều trị tiếp, đổi hết thủ thuật vẫn không mở. | POS-11-S1 | 1.19, 2.13, 4.18, 7.43 |
| [Q32C](../process/records.md#oc07-q32-20261221) | **Đối chiếu v0.4 trước khi áp dụng.** Mở lại cần bác sĩ đủ quyền, căn cứ và lý do, không tự hết khóa. | POS-11-S2 | 2.13, 3.5, 5.15 |
| [Q33B](../process/records.md#oc07-q33-20261221) | **Đối chiếu v0.4 trước khi áp dụng.** Chủ hoặc quản trị cấp riêng quyền mở lại cho từng bác sĩ. | POS-12-S2, POS-11-S2, POS-12-S1 | 2.13, 3.5, 4.19, 5.15, 5.16, 7.23, 7.32 |
| [Q34A](../process/records.md#oc07-q34-20261221) | **Đối chiếu v0.4 trước khi áp dụng.** Ngày mở lại là ngày 1 của chu kỳ mới. | POS-11-S2, POS-11-S4 | 2.13, 3.5, 5.15, 5.23 |
| [Q35A](../process/records.md#oc07-q35-20261221) | **Đối chiếu v0.4 trước khi áp dụng.** Độc lập theo từng cặp bệnh nhân và mã logic. | POS-11-S2, POS-11-S4 | 2.13, 3.5, 5.15, 5.23 |
| [Q36A](../process/records.md#oc07-q36-20261221) | **Đối chiếu v0.4 trước khi áp dụng.** Mỗi buổi một mã, được nhiều thủ thuật. | POS-11-S4, POS-25-S2 | 2.13, 2.25, 3.9, 4.36, 5.23, 6.20, 7.43 |
| [Q37B](../process/records.md#oc07-q37-20261221) | Cho các lượt cùng ngày lần lượt sau khi chốt lượt trước. | POS-13-S1, POS-13-S2 | 1.13, 2.15 |
| [Q38A](../process/records.md#oc07-q38-20261221) | Chỉ định đủ cho buổi tiếp thì không ký lại chỉ vì cùng ngày. | POS-13-S1 | 2.15 |
| [Q39A](../process/records.md#oc07-q39-20261221) | Ngoại lệ do bác sĩ ghi ngày áp dụng và tổng buổi kể cả buổi đầu. | POS-13-S2 | 1.13, 2.15 |
| [Q40A](../process/records.md#oc07-q40-20261221) | **Thay phần tương ứng theo W6B.** Chỉ Điều phối được cấp riêng mới ghi thay kỹ thuật viên khi có căn cứ. | POS-14-S2, POS-14-S5 | 2.16, 4.44, 6.22, 7.33, 7.49 |
| [Q41A](../process/records.md#oc07-q41-20261221) | Căn cứ do người làm báo trực tiếp hoặc tự xác minh. Chọn lý do và ghi giờ thực. | POS-14-S2, POS-14-S5 | 2.16, 4.44, 6.22, 7.33, 7.49 |
| [Q42C](../process/records.md#oc07-q42-20261221) | Duyệt tiếp tục cần bác sĩ đang làm việc, đủ năng lực và có quyền cho lần dừng đó. | POS-14-S4, POS-04-S3 | 2.8, 2.16, 4.9, 7.14, 7.16 |
| [Q43A](../process/records.md#oc07-q43-20261221) | Người duyệt phải khác nhân viên thực hiện dù đổi máy, vai trò hoặc ghi thay. | POS-14-S3 | 2.16, 6.14 |
| [Q44A](../process/records.md#oc07-q44-20261221) | Chỉ Điều phối có quyền riêng quyết định tính hoặc bảo lưu khi dừng hẳn, cần lý do. | POS-13-S3, POS-13-S4 | 2.15, 4.21, 5.17, 7.24 |
| [Q45A](../process/records.md#oc07-q45-20261221) | Dùng suất ngày khi bắt đầu bước điều trị đầu, bảo lưu không hoàn lại. | POS-13-S4 | 2.15, 4.21, 5.17 |
| [Q46A](../process/records.md#oc07-q46-20261221) | Một tổng theo người và ngày, không cộng dồn theo mã, ca hoặc phương pháp. | POS-13-S2 | 1.13, 2.15 |

## Chế độ, kiểm tra và kết thúc đợt

| Nguồn | Nội dung gốc và tác động mới | Ca chính | Việc liên quan |
|---|---|---|---|
| [Q47A](../process/records.md#oc07-q47-20261221) | **Đối chiếu v0.4 trước khi áp dụng.** Chọn một chế độ toàn cơ sở. Khách này mặc định Theo mặt bệnh, vẫn rà chuỗi. | POS-11-S3, POS-11-S2 | 2.13, 2.14, 3.5, 4.18, 5.15, 7.23, 7.32 |
| [Q48A](../process/records.md#oc07-q48-20261221) | **Đối chiếu v0.4 trước khi áp dụng.** Quyền rà soát chẩn đoán độc lập quyền mở khóa. | POS-12-S2, POS-12-S1 | 3.5, 4.19, 5.16, 7.23, 7.32 |
| [Q49A](../process/records.md#oc07-q49-20261221) | Cùng đủ quyền cho xác nhận chung, hai quyết định riêng và đủ căn cứ. | POS-12-S1, POS-12-S2 | 3.5, 4.19, 5.16, 7.23, 7.32 |
| [Q50A](../process/records.md#oc07-q50-20261221) | Phần chưa đủ quyền vào danh sách chung phù hợp, không chuyển cả lượt. | POS-12-S2 | 4.19, 7.23 |
| [Q51A](../process/records.md#oc07-q51-20261221) | Phê duyệt, yêu cầu bổ sung hoặc từ chối. Sau từ chối cần căn cứ mới để gửi lại. | POS-12-S3, POS-12-S4 | 4.20, 5.16, 6.13, 7.31 |
| [Q52A](../process/records.md#oc07-q52-20261221) | Xác nhận ra về thật khi chưa điều trị, dùng lại lý do bác sĩ từ chối. | POS-12-S4, POS-13-S3 | 2.15, 4.20, 4.21, 7.24 |
| [Q53A](../process/records.md#oc07-q53-20261221) | Xem dự kiến vượt và xác nhận có căn cứ, lý do trên từng lượt. | POS-13-S5 | 4.18, 6.14, 7.33 |
| [Q54A](../process/records.md#oc07-q54-20261221) | Bác sĩ đóng đợt hoặc Điều phối được cấp quyền ghi theo quyết định trên giấy. | POS-15-S1, POS-15-S2 | 4.23, 7.34 |
| [Q55A](../process/records.md#oc07-q55-20261221) | Lưu nguồn, người ký, ngày ký và người nhập. Không lưu ảnh giấy kết thúc. | POS-15-S1 | 4.23, 7.34 |
| [Q56A](../process/records.md#oc07-q56-20261221) | Hồ sơ trả sai lệch, Điều phối có quyền sửa theo giấy gốc kèm lý do và gửi kiểm. | POS-15-S3, POS-15-S5 | 4.24, 7.24, 7.34 |
| [Q57A](../process/records.md#oc07-q57-20261221) | Sau ra viện sửa sai phải rà lại, giữ nguyên lần ra viện đầu. | POS-15-S5 | 4.24, 7.24, 7.34 |
| [Q58A](../process/records.md#oc07-q58-20261221) | Chuyển viện là kết thúc sớm, nơi chuyển đến tùy ghi. | POS-15-S1 | 4.23, 7.34 |

## Theo dõi, xác minh và định danh

| Nguồn | Nội dung gốc và tác động mới | Ca chính | Việc liên quan |
|---|---|---|---|
| [Q59A](../process/records.md#oc07-q59-20261221) | Lọc người chưa quay lại theo khoảng, không nhắn tự động hay kết thúc đợt. | POS-16-S1 | 4.25 |
| [Q60A](../process/records.md#oc07-q60-20261221) | Đếm ngày từ lúc bắt đầu điều trị gần nhất, kể cả bảo lưu. | POS-16-S1 | 4.25 |
| [Q61A](../process/records.md#oc07-q61-20261221) | Xem và lọc theo dõi đợt mở cần cấp riêng theo tài khoản. | POS-16-S3 | 4.25, 6.15 |
| [Q62A](../process/records.md#oc07-q62-20261221) | Lọc Chưa bắt đầu theo ngày xác nhận chỉ định, không giả ngày điều trị. | POS-16-S2 | 4.25, 7.25, 7.35 |
| [Q63A](../process/records.md#oc07-q63-20261221) | Chỉ bác sĩ được cấp quyền riêng xác minh chỉ định ngoài. | POS-10-S3, POS-10-S2 | 4.17, 6.13, 7.23, 7.31 |
| [Q64A](../process/records.md#oc07-q64-20261221) | Bác sĩ đối chiếu phiếu giấy, không lưu ảnh hoặc tệp phiếu. | POS-10-S2 | 4.17, 7.23, 7.31 |
| [Q65A](../process/records.md#oc07-q65-20261221) | Một yêu cầu chung, bác sĩ mở trước không giữ độc quyền. | POS-10-S2 | 4.17, 7.23, 7.31 |
| [Q66B](../process/records.md#oc07-q66-20261221) | Quét QR để tìm và điền trước, luôn có đường nhập tay và kiểm đúng người. | POS-17-S1, POS-27-S1 | 1.14, 4.26, 4.38, 5.23, 6.20, 7.36, 8.15 |
| [Q67A](../process/records.md#oc07-q67-20261221) | Lưu số khi có, tách mã nội bộ và mã ngoài, không gộp tự động. | POS-17-S1 | 1.14, 4.26, 7.36, 8.15 |
| [Q68A](../process/records.md#oc07-q68-20261221) | Tiếp nhận bổ sung lần đầu, thay số cần quyền riêng và lý do. | POS-17-S2 | 3.6, 4.26, 5.14 |
| [Q69A](../process/records.md#oc07-q69-20261221) | Xem đủ số cần quyền riêng, độc lập với sửa và xuất. | POS-17-S2, POS-17-S3 | 3.6, 4.26, 4.27, 5.14, 6.15, 7.25 |
| [Q70A](../process/records.md#oc07-q70-20261221) | Ảnh tùy chọn, không giữ QR thô hoặc bắt chụp. | POS-17-S3, POS-17-S1 | 1.14, 3.6, 4.26, 4.27, 6.15, 7.25, 7.36, 8.15 |
| [Q71](../process/records.md#oc07-q71-20261221) | Tách quyền thêm, xem, thay, xóa và lịch sử. Xem ảnh cần cả quyền xem đủ số. | POS-17-S4, POS-17-S3 | 1.14, 3.6, 4.27, 5.14, 6.15, 7.25, 7.36 |
| [Q72](../process/records.md#oc07-q72-20261221) | **Thay phần tương ứng theo W9.** Hoạt động độc lập, Excel ngoài theo mẫu khi có, chưa tích hợp API. | POS-18-S4, POS-26-S2, POS-18-S5 | 1.14, 1.20, 3.9, 4.37, 4.44, 5.24, 5.26, 6.22, 7.46, 7.47, 7.49, 8.15, 8.20 |
| [Q73](../process/records.md#oc07-q73-20261221) | Hỗ trợ hai thứ tự tạo hồ sơ, quy định thực tế còn chờ đối chiếu. | POS-18-S1, POS-18-S5 | 4.28, 4.44, 5.26, 6.22, 7.47, 7.49 |
| [Q74](../process/records.md#oc07-q74-20261221) | Tách quyền mẫu, xem trước, xử lý lỗi, xác nhận nhóm và xác minh chuyên môn. | POS-18-S2, POS-18-S3 | 4.28, 6.15, 7.25, 7.35 |

## Căn cứ phân bổ

| Nguồn | Nội dung gốc và tác động mới | Ca chính | Việc liên quan |
|---|---|---|---|
| [Q75](../process/records.md#oc07-q75-20261221) | Mức 2 tính giá trị dịch vụ một lần, tách thanh toán và lương. | POS-20-S1, POS-22-S3 | 2.19, 4.31, 5.21, 7.37, 8.17 |
| [Q76](../process/records.md#oc07-q76-20261221) | Chỉ thủ thuật hoàn thành có giá trị, kể cả trong buổi bảo lưu. | POS-20-S1, POS-13-S3 | 2.15, 2.19, 4.21, 4.31, 7.24 |
| [Q77](../process/records.md#oc07-q77-20261221) | A mặc định chia đều người làm và giám sát thực, mỗi người một lần. | POS-21-S1 | 2.20 |
| [Q78](../process/records.md#oc07-q78-20261221) | A và C đều trong phạm vi, chỉ quản lý thay cấu hình chung. | POS-21-S6, POS-21-S1 | 1.17, 2.20 |
| [Q79A](../process/records.md#oc07-q79-20261221) | C theo công đoạn chính cấu hình riêng cho thủ thuật. | POS-21-S3, POS-21-S2 | 1.15, 2.21, 5.19 |
| [Q80A](../process/records.md#oc07-q80-20261221) | C cộng thời gian thực từng người trong pha chính, hòa ưu tiên người hoàn tất thuộc nhóm cao nhất. | POS-21-S2, POS-21-S3 | 1.15, 2.21, 5.19 |
| [Q81A](../process/records.md#oc07-q81-20261221) | Lịch sử C biết giá nhưng thiếu người chính thì ghi Chưa phân bổ. | POS-21-S4 | 2.21, 4.31, 6.17, 7.27, 7.37 |
| [Q82A](../process/records.md#oc07-q82-20261221) | A/C áp dụng lúc 00 giờ ngày kế theo giờ bắt đầu thực, không hồi tố. | POS-21-S6 | 1.17, 2.20 |

## Điều phối

| Nguồn | Nội dung gốc và tác động mới | Ca chính | Việc liên quan |
|---|---|---|---|
| [Q83B](../process/records.md#oc07-q83-20261221) | Ưu tiên xuyên suốt nếu khả thi, được chia khi cần. | POS-19-S2 | 2.17, 4.29, 5.18, 7.26, 7.28 |
| [Q84](../process/records.md#oc07-q84-20261221) | Lịch trống trước người quen. Phần so khi ngang nhau được 86–88 làm rõ. | POS-19-S1, POS-19-S4 | 2.17, 2.18 |
| [Q85B](../process/records.md#oc07-q85-20261221) | Không đổi sang người quen vừa rảnh nếu người đang phụ trách vẫn phù hợp. | POS-19-S1 | 2.17 |
| [Q86B](../process/records.md#oc07-q86-20261221) | Ngang kết quả phục vụ thì trọn buổi trước người cũ, thay cách hiểu ban đầu ở 84. | POS-19-S2 | 2.17, 4.29, 5.18, 7.26, 7.28 |
| [Q87A](../process/records.md#oc07-q87-20261221) | Trọn buổi máy gồm cả chuẩn bị, giám sát và kết thúc. | POS-19-S2 | 2.17, 4.29, 5.18, 7.26, 7.28 |
| [Q88A](../process/records.md#oc07-q88-20261221) | Buộc chia thì ít lần đổi giữa thủ thuật liên tiếp trước xét lịch sử. | POS-19-S3, POS-19-S4 | 1.17, 2.18, 4.29, 6.16 |

## Đơn giá, báo cáo và công khám

| Nguồn | Nội dung gốc và tác động mới | Ca chính | Việc liên quan |
|---|---|---|---|
| [Q89A](../process/records.md#oc07-q89-20261221) | A chia dư từng đồng theo lần tham gia đầu, hòa theo mã định danh. | POS-21-S1 | 2.20 |
| [Q90A](../process/records.md#oc07-q90-20261221) | Giá theo lúc bắt đầu thực của từng lần, giữ giá cũ khi qua mốc. | POS-20-S2 | 1.15, 2.19, 3.7, 5.13 |
| [Q91A](../process/records.md#oc07-q91-20261221) | Thiếu giá vẫn điều trị, báo tổng chưa đủ. Giá 0 có căn cứ là đã có giá. | POS-20-S3 | 2.19, 7.27, 7.37 |
| [Q92A](../process/records.md#oc07-q92-20261221) | Điền giá thiếu theo nhóm đã xem trước, không yêu cầu lý do. | POS-22-S1 | 4.32, 5.20, 7.38 |
| [Q93A](../process/records.md#oc07-q93-20261221) | Sửa giá sai theo phiên bản và khoảng, xem chênh lệch, cần lý do. | POS-22-S2 | 1.15, 3.8, 4.32, 5.13, 6.18, 7.38 |
| [Q94A](../process/records.md#oc07-q94-20261221) | Chủ hoặc quản trị được tự xác nhận đính chính, không duyệt chéo. | POS-22-S2, POS-22-S5 | 1.15, 3.8, 4.32, 5.13, 6.17, 6.18, 7.38 |
| [Q95A](../process/records.md#oc07-q95-20261221) | Chỉ Chủ và Quản trị xem tiền, bảo vệ cả API và xuất tệp. | POS-22-S5 | 6.17 |
| [Q96A](../process/records.md#oc07-q96-20261221) | Cấu hình giá công khám riêng, cộng vào tổng đúng một lần. | POS-20-S4, POS-21-S5, POS-31-S1 | 3.7, 4.30, 4.42, 5.19, 6.17, 7.42, 7.46 |
| [Q97A](../process/records.md#oc07-q97-20261221) | Tính từ khi kết thúc khám thật và lưu kết quả dù còn thiếu chỉ định. | POS-20-S4 | 4.30, 6.17 |
| [Q98A](../process/records.md#oc07-q98-20261221) | Gói chỉ chọn nhanh, không có giá gói hoặc gộp công khám, làm rõ 96. | POS-20-S4, POS-25-S2 | 2.25, 3.9, 4.30, 4.36, 6.17, 6.20, 7.43 |
| [Q99A](../process/records.md#oc07-q99-20261221) | Dashboard và Excel giá trị riêng theo kỳ, đầy đủ bảy trang khi bật phân bổ. | POS-22-S3 | 5.21, 7.37, 8.17 |
| [Q100A](../process/records.md#oc07-q100-20261221) | Chi tiết một dòng mỗi lần thực hiện, liệt kê đủ người, tách Excel ngày. | POS-22-S3, POS-21-S1 | 2.20, 5.21, 7.37, 8.17 |
| [Q101A](../process/records.md#oc07-q101-20261221) | Nhắc từng kỳ bị ảnh hưởng đến khi lưu đầy đủ bản mới nhất. | POS-22-S4 | 3.8, 4.33, 5.20, 7.27, 7.38 |
| [Q102A](../process/records.md#oc07-q102-20261221) | Công khám cho bác sĩ trực tiếp khám, tách phần thủ thuật. | POS-21-S5 | 3.7, 4.30, 5.19 |
| [Q103A](../process/records.md#oc07-q103-20261221) | Bàn giao hợp lệ thì bác sĩ trực tiếp hoàn tất nhận toàn bộ công khám. | POS-21-S5 | 3.7, 4.30, 5.19 |

## Cấu hình và tổng quan

| Nguồn | Nội dung gốc và tác động mới | Ca chính | Việc liên quan |
|---|---|---|---|
| [Q104A](../process/records.md#oc07-q104-20261221) | Chỉ Chủ và Quản trị thay các tùy chọn được phép. | POS-24-S1 | 2.24, 4.35, 7.27, 7.40 |
| [Q105A](../process/records.md#oc07-q105-20261221) | Xác nhận tác động một lần, dừng tạo mới ngay và cho hoàn tất việc dở. | POS-24-S1 | 2.24, 4.35, 7.27, 7.40 |
| [Q106A](../process/records.md#oc07-q106-20261221) | Danh sách cố định sáu chức năng hỗ trợ, giữ các kiểm tra bắt buộc. | POS-24-S2, POS-24-S3, POS-30-S1 | 1.19, 2.24, 2.27, 4.35, 4.41, 5.21, 5.25, 6.18, 6.21, 7.40 |
| [Q107A](../process/records.md#oc07-q107-20261221) | Tắt xem và xuất tiền vẫn lưu căn cứ giá. | POS-24-S3 | 2.24, 4.35, 5.21, 6.18, 7.40 |
| [Q108A](../process/records.md#oc07-q108-20261221) | Giữ căn cứ phân bổ kể cả lúc ẩn, chỉ hiện khi cả hai tùy chọn cùng bật. | POS-24-S4 | 1.16, 2.24, 5.12, 8.18 |
| [Q109A](../process/records.md#oc07-q109-20261222) | Mặc định bật sáu chức năng khi tạo cơ sở mới, giữ cấu hình đã có khi nâng cấp. | POS-24-S4, POS-24-S1 | 1.16, 2.24, 4.35, 5.12, 7.27, 7.40, 8.18 |
| [Q110A](../process/records.md#oc07-q110-20261222) | Lượt tiếp nhận là số chính, kèm người riêng biệt và buổi hoàn tất. | POS-23-S1, POS-31-S2 | 1.20, 2.22, 3.9, 4.42, 5.22, 5.24, 6.21, 7.39, 8.20 |
| [Q111A](../process/records.md#oc07-q111-20261222) | Đang chờ gồm năm nhóm có mặt, mỗi lượt một lần, tạm vắng riêng. | POS-23-S2 | 2.22, 4.34, 7.39 |
| [Q112A](../process/records.md#oc07-q112-20261222) | Chờ trung bình kèm số mẫu và lâu nhất còn chờ, công suất ngày và giường tức thời. | POS-23-S3, POS-23-S4 | 1.16, 2.23, 4.34, 5.22, 6.16, 7.26, 7.39, 8.17 |
