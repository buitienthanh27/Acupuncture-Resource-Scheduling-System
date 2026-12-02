# 05. Scheduling Logic Review — Phân Tích Chuyên Sâu Thuật Toán Điều Phối & Công Suất

Đây là **Core Domain quan trọng nhất** của ClinicFlow. Tài liệu này kiểm toán tính đúng đắn toán học, an toàn lâm sàng và hiệu quả vận hành của mô hình điều phối hiện có trong `openspec/changes/introduce-configurable-automatic-dispatch/**`, `Docs/requirements/business-rules-and-model.md` và `Docs/simulations/cutoff-comparison.mjs`.

---

## 1. Mô Hình Phân Rã Công Đoạn & Ràng Buộc Thời Gian (Segment & Resource Occupancy Model)

### 1.1. Bản chất chiếm dụng đa tài nguyên của 3 thủ thuật gốc
Sai lầm phổ biến nhất của các phần mềm lịch hẹn thông thường là coi một thủ thuật có duy nhất một `duration`. Tài liệu ClinicFlow (`PDF` mục 19.1, `DSP-03`, `BR-06`) đã tránh được sai lầm đó khi tách mỗi thủ thuật thành các công đoạn (`ProcedureStep`), nhưng **vẫn đang bỏ sót công đoạn kết thúc (`Closeout` / rút kim) của Điện châm trong các mô hình tính toán**:

| Thủ thuật | Công đoạn thành phần | Nhân viên trực tiếp (`Direct Staff`) | Nghĩa vụ giám sát (`Monitor Duty`) | Giường (`Bed`) | Máy điện châm (`Machine`) | Tình trạng trong tài liệu hiện tại |
|---|---|---:|---:|---:|---:|---|
| **1. Điện châm (`E`)** | Bước E1: Sát khuẩn, châm kim, mắc điện cực, bật máy | **5 phút** (Độc quyền) | Không | **Chiếm** | **Chiếm** | Đã mô hình hóa (`DEC-PRODUCT-017`) |
| | Bước E2: Lưu kim & chạy máy điện châm | **0 phút** (Rảnh có điều kiện để sang giường khác) | **20 phút** (Tồn tại nghĩa vụ theo dõi `BR-06`) | **Chiếm 20 phút** | **Chiếm 20 phút** | Đã mô hình hóa (`DEC-PRODUCT-004`) |
| | **Bước E3 (ĐANG THIẾU): Tắt máy, tháo điện cực, rút kim, sát khuẩn** | **`d_closeout` phút** (Bắt buộc cần NV đủ chuyên môn; **> 0 phút**) | Kết thúc khi xác nhận xong | **Chiếm** | **Chiếm tới khi tháo xong** | **P0 GAP:** Đang để `Unknown` (`DEC-PRODUCT-005`) và tính bằng `0` trong `cutoff-comparison.mjs` & Demo HTML! |
| **2. Cứu (`C`)** | Bước C1: Thực hiện cứu ngải trực tiếp | **15 phút** (Độc quyền) | Không | **Chiếm 15 phút** | Không dùng máy điện châm | Đã mô hình hóa (`DEC-PRODUCT-017`) |
| **3. Xoa bóp (`M`)** | Bước M1: Xoa bóp bấm huyệt trực tiếp | **20 phút** (Độc quyền) | Không | **Chiếm 20 phút** | Không | Đã mô hình hóa (`DEC-PRODUCT-017`) |

> [!CAUTION]
> **Chứng minh lỗi xung đột nếu bỏ qua Bước E3 (`d_closeout`):**
> Giả sử chỉ có 1 nhân viên `NV01`. Lúc `08:00–08:05`, `NV01` đặt máy Điện châm cho `BN-A` tại `Giường 1` (máy dự kiến dừng lúc `08:25`). Lúc `08:10`, `BN-B` vào `Giường 2` làm Xoa bóp 20 phút (`08:10–08:30`). Nếu hệ thống coi Bước E3 = `0 phút`, nó sẽ giao `NV01` làm Xoa bóp cho `BN-B` từ `08:10–08:30`! Đúng `08:25`, máy của `BN-A` kêu báo hết giờ nhưng `NV01` đang kẹt dở tay xoa bóp cho `BN-B` thêm 5 phút nữa — gây trễ dây chuyền hoặc bỏ mặc bệnh nhân lưu kim quá giờ. Do đó, `d_closeout` (dù chỉ 1–2 phút hoặc cấu hình theo phòng khám) **bắt buộc phải là một `ProcedureStep` có tài nguyên `Direct Staff` trong engine lập lịch**.

---

### 1.2. Phân tích chính xác khoảng đệm `1 phút` và `2 phút` (`DSP-04` vs `ClinicFlow_Demo_v2.html`)

Trong tài liệu hiện tồn tại **3 cách hiểu khác nhau** về quy tắc `1 phút giữa hai thủ thuật` và `2 phút giữa hai người bệnh`:

| Cách hiểu | Giữa 2 thủ thuật (`1 phút`) | Giữa 2 bệnh nhân (`2 phút`) | Hệ quả lên công suất & nhân sự | Nguồn trong Repo |
|---|---|---|---|---|
| **Mô hình 1 (Đề xuất `DEC-PRODUCT-019` / `DSP-04`)** | Áp lên **Người bệnh + Giường** (cùng BN chuyển bước nghỉ 1p; NV không bị khóa, được đi làm giường khác ngay). | Áp lên **Giường** sau khi đóng ca/vệ sinh (giường nghỉ 2p chuyển người; NV không bị khóa). | Tối đa hóa khả năng luân chuyển NV (6 NV gánh được 9 giường ở chu kỳ 64p), nhưng **chưa cộng thời gian NV đi bộ sang giường khác (30–60 giây) và thời gian dọn giường thực tế**. | `DSP-04`, `cutoff-comparison.mjs` dòng 38–39 |
| **Mô hình 2 (Trong `ClinicFlow_Demo_v2.html` dòng 247–249)** | Áp lên tiến trình lượt điều trị (giữ giường, NV nghỉ nếu cùng người làm tiếp). | Khóa **Nhân viên `2 phút`** (`Chuyển bệnh nhân` rửa tay/di chuyển) VÀ khóa **Giường `3 phút`** (`Vệ sinh cuối lượt`). | Thực tế hơn về kiểm soát nhiễm khuẩn (KTV phải rửa tay/sát khuẩn tay giữa 2 bệnh nhân theo chuẩn WHO!), nhưng làm tải trực tiếp mỗi BN tăng thêm `+2 phút` (từ 40p lên 42p, cần 7 NV thay vì 6 NV). | `Docs/ClinicFlow_Demo_v2.html` dòng 247–249 |
| **Mô hình 3 (Áp toàn trạm)** | Khóa cả Trạm (Giường + NV) 1 phút. | Khóa cả Trạm (Giường + NV + Máy) 2 phút. | Dễ hiểu nhất nhưng lãng phí nhân sự nếu người dọn giường là hộ lý riêng. | Phương án đối chứng cần khách hàng xác nhận |

**Khuyến nghị kiến trúc cho Engine:** Không gắn cứng Mô hình 1 hay Mô hình 2 vào code. Biểu diễn cấu hình Buffer bằng vector cờ chiếm dụng tường minh:
- `InterProcedureBuffer = { duration_min: 1, locks_patient: true, locks_bed: true, locks_staff_if_same_performer: boolean }`
- `InterPatientTurnover = { cleanup_duration_min: c, buffer_duration_min: 2, relation: 'OVERLAP' | 'ADDITIVE', cleanup_requires_staff_role: 'PRACTITIONER' | 'ASSISTANT' | 'NONE', staff_handwash_walk_min: w }`
Và đưa câu hỏi xác nhận thông số thực tế vào **Open Question #5 & #7** cho khách hàng chốt trước Go-Live!

---

## 2. Phân Tích Độc Lập Hai Phương Án Nghiệp Vụ Cứu (`Scenario A` vs `Scenario B`)

> [!WARNING]
> Theo Nguyên tắc bắt buộc Mục 1.4 & 3.4: **Tuyệt đối không tự kết luận Scenario B an toàn hoặc được phép áp dụng.** Dưới đây là phân tích định lượng và điều kiện kiểm soát riêng cho từng phương án với cấu hình chuẩn 1 bệnh nhân dùng gói đủ 3 thủ thuật (`Điện châm + Cứu + Xoa bóp`, tạm lấy $d_{\text{closeout}} = 0$ theo dữ kiện gốc của khách để đối chiếu công bằng, kèm ghi chú cộng thêm $d_{\text{closeout}}$ khi Bác sĩ chốt).

### 2.1. Scenario A — KHÔNG thực hiện Cứu đồng thời khi máy Điện châm đang chạy (Tuần tự 100%)
- **Trình tự thời gian trên 1 giường (ví dụ bắt đầu `07:30`):**
  - `07:30–07:35` (`5p`): NV đặt Điện châm (Chiếm NV + Giường + Máy).
  - `07:35–07:55` (`20p`): Máy chạy (Chiếm Giường + Máy; NV rảnh thao tác trực tiếp, giữ nghĩa vụ `MonitorDuty`). *(Cộng $d_{\text{closeout}}$ nếu có)*.
  - `07:55–07:56` (`1p`): Khoảng cách chuyển thủ thuật.
  - `07:56–08:11` (`15p`): NV thực hiện Cứu trực tiếp (Chiếm NV + Giường).
  - `08:11–08:12` (`1p`): Khoảng cách chuyển thủ thuật.
  - `08:12–08:32` (`20p`): NV thực hiện Xoa bóp trực tiếp (Chiếm NV + Giường).
  - `08:32–08:34` (`2p`): Khoảng cách chuyển người bệnh trên giường.
- **Thông số đặc trưng (Gói 3 thủ thuật):**
  - Thời gian điều trị của bệnh nhân: **62 phút** (hoặc $62 + d_{\text{closeout}}$).
  - Chu kỳ chiếm giường (`Bed Cycle`): **64 phút**.
  - Tổng phút nhân viên thao tác trực tiếp: **40 phút** ($5 + 15 + 20$).
  - Thứ tự linh hoạt (`DSP-03`): Có thể đảo thành `Xoa bóp (20p) -> 1p -> Cứu (15p) -> 1p -> Điện châm (5p + 20p)` (vẫn 64 phút chu kỳ giường, nhưng đẩy 20 phút máy chạy xuống cuối lượt để nhân viên rảnh sang mở ca giường mới!).
- **Công suất lý thuyết đồng bộ (khi 100% khách làm cả 3 thủ thuật, luôn sẵn khách đầu ca, đủ NV):**
  - **9 giường:** Hoàn tất nghiêm ngặt trong giờ ca (`240p` sáng = 3 chu kỳ, `210p` chiều = 3 chu kỳ) = **$9 \times (3 + 3) = 54$ lượt/ngày**. Nếu cho phép lượt cuối bắt đầu trước giờ kết ca và phục vụ nốt sau ca (`4 + 4` chu kỳ, kết thúc ~`11:44` và `17:44`) = **72 lượt/ngày**.
  - **10 giường:** Hoàn tất trong giờ ca = **60 lượt/ngày**; nhận đến cuối ca = **80 lượt/ngày**.
  - **Cận dưới nhân sự bình quân liên tục:** Với 9 giường: $\lceil 9 \times 40 / 64 \rceil = \lceil 5,625 \rceil = \mathbf{6\text{ nhân viên}}$; với 10 giường: $\lceil 10 \times 40 / 64 \rceil = \lceil 6,25 \rceil = \mathbf{7\text{ nhân viên}}$. *(Lưu ý: Đầu ca `07:30`, nếu chỉ có 6 NV thì chỉ 6 giường khởi động được lúc `07:30`, 3 giường còn lại phải khởi động lệch pha từ `07:35`, nên công suất mô phỏng thực tế trong ca thấp hơn công suất lý thuyết đồng bộ!).*
- **Đánh giá an toàn:** Rủi ro lâm sàng thấp nhất, không lo khói/nhiệt ngải cứu tác động lên dây dẫn điện châm hoặc cùng vùng huyệt. **Phải là chế độ mặc định (`DEFAULT = PROHIBIT_OVERLAP`) của hệ thống.**

### 2.2. Scenario B — CHO PHÉP thực hiện Cứu trong giai đoạn 20 phút máy Điện châm chạy (Có điều kiện phê duyệt)
- **Trình tự thời gian trên 1 giường (ví dụ bắt đầu `07:30`):**
  - `07:30–07:35` (`5p`): NV đặt Điện châm (Chiếm NV + Giường + Máy).
  - `07:35–07:55` (`20p`): Máy chạy (Chiếm Giường + Máy).
  - `07:36–07:51` (`15p`, sau đệm `1p` kể từ `07:35`): NV thực hiện **Cứu ngay trong lúc máy đang chạy** (Chiếm NV + Giường; từ `07:36–07:51` NV đang đứng ngay tại giường đó nên đồng thời giám sát trực tiếp máy chạy!).
  - `07:55`: Máy kết thúc chạy.
  - `07:56–08:16` (`20p`, sau đệm `1p` kể từ `07:55`): NV thực hiện Xoa bóp trực tiếp.
  - `08:16–08:18` (`2p`): Khoảng cách chuyển người bệnh trên giường.
- **Thông số đặc trưng (Gói 3 thủ thuật):**
  - Thời gian điều trị của bệnh nhân: **46 phút** (giảm **16 phút / lượt** so với Scenario A).
  - Chu kỳ chiếm giường (`Bed Cycle`): **48 phút** (tăng tốc độ quay vòng giường thêm **+33,3%**).
  - Tổng phút nhân viên thao tác trực tiếp: **Vẫn là 40 phút!** (Tổng công sức lao động tay của nhân viên trên mỗi bệnh nhân không giảm đi phút nào, chỉ nén vào khung 46 phút thay vì 62 phút!).
- **Công suất lý thuyết đồng bộ (100% gói 3 thủ thuật, đủ NV):**
  - **9 giường:** Hoàn tất nghiêm ngặt trong ca (`240/48 = 5` chu kỳ sáng, `⌊210/48⌋ = 4` chu kỳ chiều) = **$9 \times (5 + 4) = 81$ lượt/ngày**; nếu nhận thêm chu kỳ thứ 5 buổi chiều (xong lúc ~`17:28`) = **90 lượt/ngày**.
  - **10 giường:** Hoàn tất trong ca = **90 lượt/ngày**; có drain nhẹ chiều = **100 lượt/ngày**.
  - **Cận dưới nhân sự bình quân liên tục:** Với 9 giường: $\lceil 9 \times 40 / 48 \rceil = \lceil 7,5 \rceil = \mathbf{8\text{ nhân viên}}$; với 10 giường: $\lceil 10 \times 40 / 48 \rceil = \lceil 8,33 \rceil = \mathbf{9\text{ nhân viên}}$!
- **Phát hiện vận hành cực kỳ quan trọng cho Chủ phòng khám:**
  > **Scenario B chỉ làm tăng công suất nếu phòng khám có từ 7–9 nhân viên trực đồng thời!** Nếu phòng khám chỉ bố trí **5 hoặc 6 nhân viên**, nút thắt cổ chai nằm ở **Tổng phút thao tác trực tiếp của nhân viên** ($6 \text{ NV} \times 450\text{p} / 40\text{p} = 67,5\text{ lượt tối đa lý thuyết cả ngày}$), nên bật Scenario B khi thiếu nhân viên **gần như không tăng tổng lượt phục vụ được bao nhiêu mà chỉ làm tăng rủi ro chuyên môn**!
- **Điều kiện bắt buộc trong phần mềm nếu khách hàng chọn hỗ trợ Scenario B:**
  1. Phải có bản ghi `ProcedureCombinationRule` được tài khoản có quyền **`Medical Lead`** ký duyệt phiên bản (`CLINICAL_CONFIRMED`).
  2. Trên từng `ClinicalOrderRef` của bệnh nhân, phải có cờ chỉ định của bác sĩ khám (`allow_concurrent_moxibustion = true | false`, vì có bệnh nhân vị trí châm kim và vị trí hơ ngải trùng nhau không thể làm song song!).

---

## 3. Phân Tích Nút Thắt Khám Ban Đầu (5 Phút / 1 Bàn Khám Riêng)

Đối chiếu yêu cầu Mục 3.5:
- Công suất tối đa lý thuyết của 1 bàn khám riêng (5 phút/người liên tục không nghỉ): **12 bệnh nhân mới / giờ** (tối đa 48 khách mới ca sáng, 42 khách mới ca chiều).
- **Hiệu ứng nghẽn đầu ca (Ramp-up Starvation):**
  - Giả sử lúc `07:30` có 9 bệnh nhân đến cùng lúc và **cả 9 đều là bệnh nhân mới đầu liệu trình**:
    - Bệnh nhân thứ 1 khám xong lúc `07:35` mới vào Giường 1.
    - Bệnh nhân thứ 5 khám xong lúc `07:55` mới vào Giường 5.
    - Bệnh nhân thứ 9 khám xong lúc **`08:15`** mới vào Giường 9 (mất trắng 45 phút đầu ca của Giường 9!).
  - **Tác động tới Nhân sự:** Nếu người ngồi bàn khám là **Bác sĩ riêng**, 9 giường không bị mất KTV; nhưng nếu người khám là **1 trong các KTV trưởng kiêm nhiệm**, trong 45 phút đầu ca chỉ còn `S - 1` nhân viên phục vụ giường!
  - **Giải pháp điều phối thông minh cần đưa vào thuật toán:** Đầu ca (`07:30` và `13:30`), bộ lập lịch ưu tiên đưa ngay **bệnh nhân tái khám trong liệu trình (`không cần qua bàn khám`)** lấp đầy các giường trống từ `07:30`, trong khi bệnh nhân mới đi qua bàn khám 5 phút sẽ cuốn chiếu vào các giường còn lại hoặc đợt kế tiếp — triệt tiêu hoàn toàn thời gian chết đầu ca!

---

## 4. Phân Tích Bảng Ma Trận 7 Gói Dịch Vụ (Service Package Matrix)

Hệ thống phải hỗ trợ đầy đủ 7 tổ hợp hợp lệ (thời lượng tính với đệm 1p giữa thủ thuật, 2p đổi người trên giường; chưa cộng $d_{\text{closeout}}$ đang chờ xác nhận):

| Mã gói | Tổ hợp thủ thuật | Phút NV trực tiếp ($T_{\text{direct}}$) | Phút máy ($T_{\text{machine}}$) | Chu kỳ giường Scenario A ($T_{\text{bed,A}}$) | Chu kỳ giường Scenario B ($T_{\text{bed,B}}$) | Cần máy điện châm? |
|---|---|---:|---:|---:|---:|---|
| **PKG-01** | Điện châm (`E`) | $5 + d_c$ | 20 | $27 + d_c$ phút | $27 + d_c$ phút | **Có** |
| **PKG-02** | Cứu (`C`) | 15 | 0 | 17 phút | 17 phút | Không |
| **PKG-03** | Xoa bóp (`M`) | 20 | 0 | 22 phút | 22 phút | Không |
| **PKG-04** | Điện châm + Cứu (`E + C`) | $20 + d_c$ | 20 | $43 + d_c$ phút | $27 + d_c$ phút *(Cứu lồng trong 20p máy)* | **Có** |
| **PKG-05** | Điện châm + Xoa bóp (`E + M`) | $25 + d_c$ | 20 | $48 + d_c$ phút | $48 + d_c$ phút *(Không lồng XB vào máy)* | **Có** |
| **PKG-06** | Cứu + Xoa bóp (`C + M`) | 35 | 0 | 38 phút | 38 phút | Không |
| **PKG-07** | Điện châm + Cứu + Xoa bóp (`E + C + M`) | $40 + d_c$ | 20 | $64 + d_c$ phút | $48 + d_c$ phút | **Có** |

> [!TIP]
> Nhìn vào bảng trên, ta thấy rõ vì sao **không thể mặc định thêm giường là tăng công suất**: Nếu 80% khách dùng `PKG-06 (Cứu + Xoa bóp)` hoặc `PKG-03 (Xoa bóp)`, máy điện châm hoàn toàn dư thừa nhưng nhân viên bị khóa trực tiếp 100% thời gian — lúc này có mở từ 9 giường lên 15 giường mà chỉ có 5 nhân viên thì tối đa tại mọi thời điểm cũng chỉ có **5 giường hoạt động được**, 10 giường còn lại chắc chắn nằm không!

---

## 5. Đặc Tả Ràng Buộc Cứng (Hard Constraints), Ràng Buộc Mềm (Soft Constraints) & Thuật Toán Đề Xuất

### 5.1. Phân tách Ràng buộc Cứng vs Ràng buộc Mềm

| Nhóm | Mã | Nội dung ràng buộc | Có được phép Override? |
|---|---|---|---|
| **HARD CONSTRAINTS** *(Vi phạm bất kỳ điều kiện nào -> Lịch KHÔNG HỢP LỆ)* | **HC-01** | **Chỉ định & Khám đầu:** Bệnh nhân phải có mặt (`ARRIVED`), có y lệnh tham chiếu đã xác minh, và nếu là buổi 1 của liệu trình thì `InitialExamination = COMPLETED`. | **Tuyệt đối không** |
| | **HC-02** | **Độc quyền nhân viên trực tiếp:** Tại mọi thời điểm $t$, mỗi nhân viên chỉ thực hiện tối đa `1` công đoạn trực tiếp (`Direct` / `Closeout` / `Exam` / `Cleanup` nếu do NV làm). | **Tuyệt đối không** |
| | **HC-03** | **Độc quyền Giường & Xác nhận vệ sinh:** Mỗi giường phục vụ tối đa `1` bệnh nhân xuyên suốt phiên; không nhận người mới khi chưa có xác nhận hoàn tất điều trị, xác nhận vệ sinh và hết đệm chuyển người. | **Tuyệt đối không** |
| | **HC-04** | **Độc quyền & Tương thích Máy:** Công đoạn cần máy chỉ được gán máy `ACTIVE`, đúng loại, hợp lệ về gắn kết trạm/phòng, và không trùng khoảng `[start, closeout_end)` với ca khác. | **Tuyệt đối không** |
| | **HC-05** | **Năng lực hành nghề & Khả dụng ca:** Nhân viên được gán phải có `Qualification` còn hiệu lực cho thủ thuật đó và không nằm trong khoảng nghỉ/vắng mặt (`Unavailability`). | **Tuyệt đối không** |
| | **HC-06** | **Giới hạn giám sát máy (`Monitor Capacity`):** Số ca chạy máy đồng thời do nhân viên $s$ đang chịu trách nhiệm tại mọi thời điểm $t$ không vượt `MaxConcurrentMonitoredPatients` theo SOP đang kích hoạt (bao gồm cả các ca quá giờ dự kiến nhưng chưa xác nhận đóng). | **Tuyệt đối không** |
| | **HC-07** | **Thứ tự & Tương thích tổ hợp thủ thuật:** Tuân thủ thứ tự chỉ định hoặc tập hoán vị được phép; cấm chồng `Cứu` vào `Điện châm` trừ khi cả `RuleSet` của `Medical Lead` và `Order` của bệnh nhân đều cho phép (`Scenario B`). | **Tuyệt đối không** |
| | **HC-08** | **Bất biến quá khứ & công việc đang chạy:** Khi tái điều phối, giữ nguyên 100% các công đoạn `RUNNING` / `DONE` và dấu thời gian thực tế (`Actual`). | **Tuyệt đối không** |
| | **HC-09** | **Chống tràn ca gây đụng ca kế tiếp:** Phiên sáng không được kéo dài lấn vào giờ nghỉ bắt buộc hoặc đụng lịch ca chiều (`13:30`) trên cùng tài nguyên; cuối ngày kiểm tra ngưỡng `MaxOvertimeMinutes` nếu cơ sở cấu hình. | Chỉ `Team Lead` được duyệt ngoại lệ phục vụ nốt ca cuối chiều (có log lý do) |
| **SOFT CONSTRAINTS** *(Tối ưu hóa bằng hàm mục tiêu thứ tự từ điển)* | **SC-01** | **Tối đa số phiên hoàn tất hợp lệ trong ca (`Throughput`)** — Ưu tiên số 1 theo `DEC-PRODUCT-020`. | Tối ưu hóa |
| | **SC-02** | **Hoàn tất sớm công việc của bệnh nhân đang nằm trên giường (`Occupied-Bed Continuation`)** để giải phóng giường sớm và tránh bệnh nhân nằm chờ lạnh trên giường giữa 2 thủ thuật. | Tối ưu hóa |
| | **SC-03** | **Giảm thời gian chờ & Chống đói việc (`Waiting Time & Aging`):** Giảm tổng chờ có trọng số bậc thang cho người chờ quá ngưỡng (ví dụ `> 20 phút`) để ca 3 thủ thuật không bị lùi vô hạn sau các ca 1 thủ thuật. | Tối ưu hóa |
| | **SC-04** | **Ưu tiên Nhân viên cũ (`Continuity of Care` — `DEC-PRODUCT-002/008`):** Ưu tiên gán `primary_practitioner` của phiên `COMPLETED` gần nhất nếu nhân viên đó sẵn sàng trong khoảng chênh lệch ngắn (`≤ Δ_continuity`, ví dụ 0–3 phút, không tự giữ giường chờ lâu). | `Team Lead` có thể chọn người khác |
| | **SC-05** | **Cân bằng khối lượng thao tác trực tiếp (`Workload Fairness`)** giữa các nhân viên trong ca và giảm thiểu làm thêm sau giờ ca (`Overtime`). | Tối ưu hóa |

---

### 5.2. Đặc Tả Thuật Toán Đề Xuất Cho MVP (Event-Driven Rolling-Horizon Lookahead Dispatcher + Independent Validator)

Không cần dùng AI hay bộ giải quy hoạch nguyên lớn cho quy mô 9–20 giường trong MVP. Kiến trúc thuật toán chuẩn (kế thừa `ADR-0001` của change `introduce-configurable-automatic-dispatch`) gồm **2 thành phần tách rời trong `domain/`**:

1. **Đầu vào (`DispatchSnapshot` bất biến):**
   - Thời điểm đánh giá $t_{\text{now}}$, `state_revision`, cấu hình `PolicyVersion`, danh sách giường/máy/bàn khám + trạng thái thực tế, danh sách nhân viên + kỹ năng + lịch trực/nghỉ + các `MonitorDuty` đang mở, danh sách bệnh nhân đang nằm trên giường chờ bước kế tiếp, và hàng đợi bệnh nhân đã `ARRIVED`.
2. **Bộ sinh phương án (`RollingHorizonDispatcher` — Deterministic Priority + Bounded 1-Step Lookahead):**
   - **Bước 1 (Tạo tập ứng viên công việc khả dĩ `WorkCandidates`):**
     - Nhóm U1: Các bước `Closeout` (rút kim/tắt máy) đã đến hạn hoặc quá hạn $\to$ **ưu tiên tuyệt đối cao nhất** để đảm bảo an toàn người bệnh và nhả máy.
     - Nhóm U2: Thủ thuật kế tiếp đã hết đệm 1p của bệnh nhân đang nằm trên giường (`Occupied-Bed Continuation`).
     - Nhóm U3: Khám đầu liệu trình 5p tại bàn khám cho bệnh nhân mới đã đến.
     - Nhóm U4: Đưa bệnh nhân đã sẵn sàng (`Exam/Order Ready`) từ hàng đợi vào giường `READY`, xét các hoán vị thứ tự thủ thuật hợp lệ (ví dụ nếu còn 1 nhân viên đang rảnh và 2 giường chờ, như ví dụ mục 9.2 phỏng vấn: đặt **Điện châm 5p trước** để máy tự chạy 20p rồi quay sang làm **Xoa bóp 20p**, tiết kiệm ngay 15–20 phút thời gian chết của giường!).
   - **Bước 2 (Lọc và Chấm điểm ứng viên nhân sự – giường – máy bằng Tuple thứ tự từ điển):**
     - Lọc bỏ mọi bộ `(Task, Staff, Bed, Machine, StartTime)` vi phạm bất kỳ `HC-01..HC-09` (bao gồm kiểm tra đặt chỗ trước cho bước `Closeout` ở $t + 25$ để chắc chắn lúc máy dừng sẽ có ít nhất 1 nhân viên đủ kỹ năng rảnh để rút kim!).
     - Xếp hạng theo tuple lexicographic (không dùng tổng trọng số tùy tiện làm đảo ưu tiên theo `SIM-05`):
       $$\text{RankKey} = \left(\text{TaskUrgencyTier},\; -\text{ProjectedShiftCompletions},\; \text{AgingStarvationFlag},\; -\text{IsPreviousPrimaryStaff},\; \text{WaitMinutes},\; \text{StaffDirectMinutesToday},\; \text{StableId}\right)$$
   - **Bước 3 (Giới hạn thời gian tính):** `SearchBudget ≤ 200ms` cho 1 sự kiện điều phối trực tuyến; cố định `tie-break` theo `StableId` để 100% tái lập được kết quả (`Deterministic Replay`).
3. **Cách chứng minh mọi lịch được tạo là HỢP LỆ (`Independent Schedule Validator` — `SIM-02`):**
   - Viết một module độc lập hoàn toàn (`ScheduleValidator.validate(snapshot, proposedAllocations) -> ValidationResult`) không dùng chung biến trạng thái với bộ sinh lịch.
   - `ScheduleValidator` quét độc lập từng trục thời gian nửa mở $[s, e)$ của mọi Nhân viên, Giường, Máy, Bàn khám, Nghĩa vụ giám sát, Thứ tự bước, Đệm và Quyền chuyên môn.
   - **Quy tắc bất biến tại Application UseCase (`CommitDispatchUseCase`):** Dù lịch đến từ `Auto-Dispatcher`, từ `Team Lead kéo thả thủ công`, hay từ `Batch Simulator`, **100% đều phải đi qua `ScheduleValidator.validate(...) === VALID` rồi mới được mở `UnitOfWork` ghi xuống PostgreSQL** (nơi lớp khiên thứ hai là `EXCLUDE USING gist` bảo vệ ở tầng vật lý). Nhờ kiến trúc kép này (Pure Independent Validator + PostgreSQL Exclusion Constraint), tính hợp lệ của lịch được chứng minh bằng kiểm thử toán học thay vì tin vào cảm tính của thuật toán heuristic.
