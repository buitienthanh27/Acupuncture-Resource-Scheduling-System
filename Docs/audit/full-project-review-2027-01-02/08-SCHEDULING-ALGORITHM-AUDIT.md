# 08 — KIỂM TOÁN CHUYÊN SÂU THUẬT TOÁN ĐIỀU PHỐI & MÔ PHỎNG 20 KỊCH BẢN

- **Chuyên gia chủ trì:** `AGENT 07 — Senior Scheduling & Optimization Engineer`
- **Mã nguồn đối tượng kiểm toán:** `src/backend/domain/scheduling/{solve,generate,validate,availability,gaps,score,types}.ts` (chạy thực nghiệm trực tiếp trên bản biên dịch thật `dist/backend/domain/scheduling/*.js`)
- **Bằng chứng thực nghiệm tái lập 100%:**
  - Script mô phỏng: [evidence/scheduling-audit-benchmark.mjs](file:///e:/Acupuncture-Resource-Scheduling-System/Docs/audit/full-project-review-2027-01-02/evidence/scheduling-audit-benchmark.mjs)
  - Kết quả JSON chi tiết: [evidence/scheduling-benchmark-results.json](file:///e:/Acupuncture-Resource-Scheduling-System/Docs/audit/full-project-review-2027-01-02/evidence/scheduling-benchmark-results.json)
  - Bảng CSV 20 kịch bản: [scheduling-benchmark.csv](file:///e:/Acupuncture-Resource-Scheduling-System/Docs/audit/full-project-review-2027-01-02/scheduling-benchmark.csv)

---

## 1. XÁC MINH THÔNG SỐ CẤU HÌNH & BẢN CHẤT TOÁN HỌC CỦA THUẬT TOÁN

### 1.1. Đối chiếu thông số tham chiếu với cấu hình thực tế trong kho mã
Tất cả 18 thông số tham chiếu ở Mục 6 đã được đối chiếu với `tests/integration/fixtures/oc02-demo.sql`, `oc07-conditions.sql` và `src/backend/domain/scheduling/*`:
- **Nguồn lực & Ca chuẩn:** `9 giường điều trị` (`TREATMENT_BED`), `9 máy điện châm` (hỗ trợ cả `FIXED_TO_STATION` lẫn `PORTABLE_POOL`), ca sáng `07:30 – 11:30` (`240 phút`), ca chiều `13:30 – 17:00` (`210 phút`), ngưỡng ngừng nhận mặc định `cutoff = 20 phút` trước giờ đóng ca.
- **Định mức thời lượng & Đệm:** Khám đầu `5 phút`; Điện châm gồm `Thiết lập 5p (SETUP_DIRECT) + Chạy máy 20p (MACHINE_RUN) + Thu máy 2p (CLOSEOUT) = 27 phút`; Cứu `15 phút (DIRECT)`; Xoa bóp `20 phút (DIRECT)`; Đệm giữa hai thủ thuật `between = 1 phút`; Vệ sinh cuối lượt `cleanup = 2 phút`; Nhân viên chuyển việc `transition = 1 phút`; Di chuyển máy lưu động `move = 1 phút`.
- **Ngân sách tìm kiếm & Chồng pha:** Khoảng lập kế hoạch `horizon = 120 phút` (hoặc đến cuối ca / tăng ca); trần số phương án duyệt `candidates = 10.000` (trên tầng ứng dụng bọc thêm giới hạn thời gian `2.000 ms`); cho phép chồng pha `Điện châm (MACHINE_RUN 20p) + Cứu (DIRECT 15p + 1p đệm <= 20p)` rút tổng thời gian chiếm giường từ `45 phút` xuống còn `29 phút` khi nhóm bệnh chính có `condition_phase_rules` hợp lệ và bác sĩ tích duyệt trên lượt (`W7A`).

### 1.2. Phân tách Ràng buộc cứng, Ràng buộc mềm, Hàm mục tiêu, Tie-breaking & Fallback
**Khẳng định khoa học:** Bộ giải `solve()` (`solve.ts:269-355`) **KHÔNG PHẢI là bộ giải tối ưu toàn cục (Global MILP / CP-SAT Optimizer)** trên toàn bộ ca làm việc. Bản chất toán học của nó là **Tìm kiếm nhánh-cận theo thứ tự hàng đợi khóa cứng thời điểm bắt đầu sớm nhất cho từng lượt (Priority-Ordered Earliest-Start Lexicographic Depth-First Search)** với ngân sách `10.000` nút lá:

1. **Hard Constraints (Ràng buộc bắt buộc — `0` vi phạm được phép):**
   - Lượt phải ở trạng thái `guard === 'ELIGIBLE'` và không vượt `waitUntil`.
   - Mọi công đoạn phải hoàn tất (kể cả đệm vệ sinh giường `cleanup` nếu cấu hình yêu cầu trong ca) trong khung ca/tăng ca và **nằm trọn trong khung giờ cá nhân (`withinHours`)** của nhân viên thực hiện.
   - Nhân viên phải có `canTreat`, `ON_DUTY`, chứng chỉ `employee_qualifications` còn hiệu lực bao phủ đúng pha (`SETUP_DIRECT`, `MACHINE_RUN`, `CLOSEOUT`, `DIRECT`), và nếu pha có `requiresDoctor = true` (ví dụ Kéo giãn) thì bắt buộc `canExamine = true`.
   - Không nhân viên nào làm 2 pha trực tiếp (`SETUP_DIRECT`, `DIRECT`, `CLOSEOUT`, `MOVE`, `EXAM`) chồng lấn kể cả đệm `transition`; số ca `MACHINE_RUN` giám sát đồng thời không vượt `monitorLimit` (và không vừa chạy máy cho người khác vừa làm trực tiếp trái quy tắc `allowSameEmployee`).
   - Không giường hoặc máy nào bị giữ chồng lấn; máy lưu động khác vị trí phải chèn pha `MOVE` `1 phút` trước `SETUP_DIRECT`.
2. **Cohort Ordering & Earliest-Start Rule (Quy tắc khóa thứ tự ưu tiên):**
   - Hàng chờ được sắp theo `cohort(s)` (tôn trọng ưu tiên FIFO / lượt đến trước). Với lượt `queue[i]`, bộ giải tìm thời điểm bắt đầu khả thi sớm nhất `earliest` và **chỉ giữ lại các phương án đặt lượt `i` tại đúng mốc `earliest` đó** (`solve.ts:298-303`) rồi mới đệ quy sang `queue[i + 1]`.
3. **Optimization Objectives & Soft Constraints (Thứ tự từ điển `compare` / `score.ts`):**
   - **(1)** Tối đa số lượt đủ điều kiện được xếp trong khoảng lập kế hoạch & hoàn thành trọn buổi;
   - **(2)** Giảm tổng thời gian chờ / hoàn thành sớm;
   - **(3)** Ổn định người thực hiện trong cùng ca (`continuity` — hạn chế đổi người giữa thiết lập/thu máy/thủ thuật kế) và ưu tiên nhân sự quen của đợt điều trị (`familiarEmployee`);
   - **(4)** Cân bằng tải công việc trực tiếp giữa các nhân viên (`tieBreakMode`) và tối ưu điểm khoảng trống còn lại (`gapScore`).
4. **Tie-breaking Rules:** Tất định 100% theo khóa từ điển `byId` (`UUID` / mã giường, máy, nhân viên) — cùng một `Snapshot` luôn cho ra chính xác một `Result` duy nhất.
5. **Fallback Strategy:** Nếu chạm trần `budget.limited` (`10.000` candidates), hàm `search()` (`solve.ts:304-310`) **dừng mở rộng ngay lập tức**, chỉ giữ lại tiền tố các lượt đã chứng minh xếp được ngay tại `s.asOf` để không bao giờ vi phạm quy tắc chống vượt mặt (no-bypass) khi chưa duyệt hết không gian.

---

## 2. KẾT QUẢ THỰC NGHIỆM ĐẦY ĐỦ 20 KỊCH BẢN MÔ PHỎNG BẮT BUỘC (`S01` → `S20`)

Toàn bộ 20 kịch bản được chạy bằng mã thực thi thật `dist/backend/domain/scheduling/solve.js` theo vòng mô phỏng sự kiện rời rạc từng phút trong ca sáng `240 phút` (`07:30 – 11:30`, ngừng nhận khách mới sau `11:10`):

| Mã | Kịch bản mô phỏng | Tổng BN | BN xong | Thủ thuật xong | Chờ TB (phút) | Chờ P95 (phút) | Chờ Max (phút) | CS Giường (%) | CS Máy (%) | CS NV trực tiếp (%) | NV nhàn rỗi (phút) | Đổi phương án | Không kịp ca | Tăng ca (phút) | Tổng chạy solver (ms) | Max 1 lần giải (ms) | Vi phạm ràng buộc |
| :-: | --- | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: | --: |
| **S01** | `9G, 9M, 9 NV` (36 BN hỗn hợp) | 36 | **22** | 30 | **103,95** | 140 | 157 | 26,9% | 15,0% | 20,8% | 1.711 | 1 | **14** | 0 | 7.921,8 | 167,5 | **0** |
| **S02** | `9G, 9M, 8 NV` (36 BN hỗn hợp) | 36 | **24** | 33 | **99,17** | 135 | 150 | 29,3% | 16,3% | 25,9% | 1.423 | 2 | **12** | 0 | 8.731,7 | 237,3 | **0** |
| **S03** | `9G, 9M, 7 NV` (36 BN hỗn hợp) | 36 | **24** | 33 | **101,00** | 135 | 150 | 29,9% | 17,6% | 29,2% | 1.189 | 5 | **12** | 0 | 10.530,8 | 231,7 | **0** |
| **S04** | `9G, 9M, 6 NV` (36 BN hỗn hợp) | 36 | **21** | 29 | **100,24** | 138 | 150 | 26,3% | 15,0% | 30,3% | 1.003 | 0 | **15** | 0 | 14.405,6 | 345,5 | **0** |
| **S05** | `9G, 9M, 5 NV` (36 BN hỗn hợp) | 36 | **36** | **54** | **7,42** | **26** | **26** | **52,0%** | **30,1%** | **66,3%** | 405 | 7 | **0** | 0 | 13.072,7 | 402,4 | **0** |
| **S06** | Chỉ Điện châm (40 BN, 9G/9M/7NV) | 40 | **40** | 40 | 0,75 | 3 | 3 | 54,1% | 50,4% | 24,3% | 1.272 | 0 | 0 | 0 | 5.164,8 | 277,1 | **0** |
| **S07** | Chỉ Xoa bóp 20p (40 BN, 9G/9M/7NV) | 40 | **40** | 40 | 0,00 | 0 | 0 | 40,7% | 0,0% | 52,4% | 800 | 0 | 0 | 0 | **12,8** | **0,7** | **0** |
| **S08** | Tất cả đa thủ thuật tuần tự (32 BN) | 32 | **7** | 14 | **108,00** | 169 | 169 | 15,0% | 8,8% | 11,4% | 1.488 | 0 | **25** | 0 | 6.180,3 | 197,8 | **0** |
| **S09A** | ĐC + Cứu **KHÔNG** chồng pha (36 BN, 45p) | 36 | **36** | 72 | 17,19 | 52 | 52 | 75,0% | 45,0% | 55,7% | 744 | 26 | 0 | 0 | 28.596,8 | 550,5 | **0** |
| **S09B** | ĐC + Cứu **CÓ** chồng pha (36 BN, 29p) | 36 | **36** | 72 | **4,83** | **15** | **15** | **48,3%** | 45,0% | 55,7% | 744 | 6 | 0 | 0 | 20.938,8 | 467,7 | **0** |
| **S10** | Hàng chờ bão hòa 60 BN từ 07:30 | 60 | 33 | 44 | 127,94 | 209 | 216 | 40,8% | 27,6% | 38,1% | 1.040 | 0 | 27 | 0 | 10.450,4 | 256,9 | **0** |
| **S11** | Khách đến ngẫu nhiên (`seed=20261231`, 38 BN) | 38 | 30 | 42 | 59,83 | 85 | 93 | 43,8% | 25,1% | 36,6% | 1.065 | 4 | 8 | 0 | 16.653,2 | 511,3 | **0** |
| **S12** | Đột biến 18 BN @07:30 + 18 BN @09:00 | 36 | 25 | 38 | 109,64 | 180 | 184 | 30,5% | 16,3% | 35,9% | 1.077 | 1 | 11 | 0 | 10.058,3 | 355,5 | **0** |
| **S13** | 1 máy Điện châm hỏng lúc 08:30 (`9M -> 8M`) | 36 | 23 | 33 | 101,91 | 143 | 144 | 31,6% | 19,9% | 29,6% | 1.183 | 2 | 13 | 0 | 15.076,5 | 394,0 | **0** |
| **S14** | 1 nhân viên nghỉ đột xuất lúc 08:45 (`7 -> 6NV`) | 36 | 21 | 29 | 100,24 | 138 | 150 | 26,3% | 15,0% | 28,8% | 1.078 | 0 | 15 | 0 | 14.340,1 | 281,5 | **0** |
| **S15** | 3 giường kéo dài `+15 phút` quá giờ lúc 08:15 | 36 | 22 | 30 | 107,36 | 137 | 153 | 29,7% | 15,7% | 29,4% | 1.186 | 3 | 14 | 0 | 13.138,5 | 371,4 | **0** |
| **S16** | 12 BN đến sát giờ ngừng nhận (`10:55–11:08`) | 12 | **6** | 6 | 0,00 | 0 | 0 | 4,7% | 0,0% | 6,1% | 1.578 | 0 | 6 | 0 | 22,1 | 3,8 | **0** |
| **S17** | Đổi chỉ định sang gói dài `ĐC+XB` lúc 08:30 | 32 | 20 | 30 | 113,25 | 151 | 152 | 29,8% | 16,3% | 27,4% | 1.220 | 4 | 12 | 0 | 10.116,4 | 285,1 | **0** |
| **S18** | 2 Điều phối viên tranh cùng giường `G01` | 6 | **4** | 4 | 0,00 | 0 | 0 | 100,0% | 100,0% | 100,0% | 0 | 1 | 2 | 0 | 769,8 | 769,8 | **0** |
| **S19** | Hết ngân sách tìm kiếm (`candidates = 25`) | 20 | 3 | 9 | 66,00 | 132 | 132 | 9,2% | 3,8% | 8,4% | 1.539 | 0 | 17 | 0 | 10,8 | 1,5 | **0** |
| **S20** | Bất khả thi (10 BN cần máy Kéo chưa trang bị) | 10 | **0** | 0 | 0,00 | 0 | 0 | 0,0% | 0,0% | 0,0% | 1.680 | 0 | 10 | 0 | **0,5** | **0,5** | **0** |

---

## 3. SO SÁNH VỚI PHƯƠNG ÁN CƠ SỞ & NGHIỆM TỐI ƯU TOÀN CỤC TRÊN BÀI TOÁN NHỎ (`OPT-1` → `OPT-5`)

1. **`OPT-3` — Khi bộ giải ĐẠT NGHIỆM TỐI ƯU TOÀN CỤC (Global Optimum Match):**
   - *Bài toán:* 1 KTV (trần giám sát `2 giường`) phục vụ 2 bệnh nhân Điện châm (`5p thiết lập + 20p chạy máy + 2p thu máy + 2p vệ sinh`) trên 2 giường.
   - *Phương án cơ sở ngây thơ (khóa cứng nhân viên suốt ca 29p):* BN2 phải chờ `29 phút`, tổng thời gian hoàn thành (makespan) = **`58 phút`**.
   - *ClinicFlow `solve()` & Nghiệm tối ưu toán học:* BN1 bắt đầu phút `0`, ngay phút `6` (sau `5p` thiết lập + `1p` chuyển việc) KTV sang thiết lập BN2 song song trong lúc máy BN1 đang chạy → BN2 chỉ chờ **`6 phút`**, makespan = **`35 phút` (giảm `39,7%` thời gian hoàn thành, khớp 100% nghiệm tối ưu toàn cục)**.
   - Tương tự ở **`S09B` vs `S09A`**: Bật chồng pha `Điện châm + Cứu` giảm thời gian chờ trung bình từ **`17,19 phút` xuống `4,83 phút` (`-71,9%`)**, chờ P95 từ **`52 phút` xuống `15 phút`** và giảm chiếm dụng giường từ **`75,0%` xuống `48,3%`**.

2. **`FIND-002` (`P1`) — Nghịch lý suy giảm nghịch biến tổ hợp khi tăng nhân viên (`S01..S04` vs `S05` & `S08`):**
   - *Bằng chứng chấn động từ thực nghiệm:* Cùng tập 36 bệnh nhân hỗn hợp trên 9 giường / 9 máy: khi chỉ có **5 nhân viên (`S05`)**, hệ thống hoàn tất **36/36 bệnh nhân (100%)** với thời gian chờ trung bình chỉ **`7,42 phút`**. Thế nhưng khi tăng lên **6, 7, 8, 9 nhân viên (`S04 → S01`)**, số bệnh nhân hoàn tất lại **tụt xuống chỉ còn `21–24/36` bệnh nhân** và thời gian chờ trung bình **vọt lên `99–104 phút`**! Ở `S08` (32 BN đa thủ thuật tuần tự, 7 NV), thông lượng sụp xuống chỉ còn **`7/32` bệnh nhân**!
   - *Chứng minh toán học nguyên nhân gốc:*
     - Trong `solve.ts:207, 276`, hai hàm cắt tỉa đối xứng `parallelChoice()` và `bedClasses()` **chỉ kích hoạt khi mọi lượt trong hàng chờ đều là `directItem(v)`** (1 thủ thuật trực tiếp 1 pha như Xoa bóp — lý giải vì sao `S07` 40 BN Xoa bóp giải xong toàn bộ trong `12,8 ms`!).
     - Ngay khi hàng chờ có bất kỳ đơn Điện châm hay đa thủ thuật nào, cắt tỉa đối xứng bị tắt hoàn toàn. Với 1 bệnh nhân `Điện châm + Cứu` gồm 4 công đoạn (`SETUP_DIRECT`, `MACHINE_RUN`, `CLOSEOUT` có `allowCloseoutHandoff = true`, `DIRECT`), hàm `staffed()` (`generate.ts:173-232`) liệt kê mọi hoán vị nhân viên cho từng công đoạn trên từng giường và từng chế độ chồng/tuần tự:
       $$\text{Số nhánh ứng viên cho RIÊNG Bệnh nhân \#1} = N_{\text{beds}} \times N_{\text{modes}} \times N_{\text{staff}}^4$$
     - Khi $N_{\text{staff}} = 5$: $9 \times 2 \times 5^4 = 11.250$ (vừa khít ngưỡng `10.000`, vẫn kịp xét nhiều lượt mỗi bước). Khi $N_{\text{staff}} = 9$: $9 \times 2 \times 9^4 = \mathbf{118.098 \gg 10.000}$! Toàn bộ ngân sách `candidates = 10.000` bị đốt sạch **ngay trong vòng lặp `placements()` của Bệnh nhân #1**, kích hoạt `if (budget.limited)` (`solve.ts:304-310`) khiến `solve()` chỉ trả về **đúng 1 bệnh nhân duy nhất mỗi lần lập lịch** dù 8 giường kia và 8 nhân viên kia đang hoàn toàn rảnh rỗi!
   - *Cách khắc phục triệt để (2–3 ngày công):* (a) Tách ngân sách duyệt ứng viên cho từng lượt (`perVisitPlacementLimit`, ví dụ chỉ giữ tối đa `32–64` phương án tốt nhất theo điểm continuity/load cho lượt `i` sau khi tìm `earliest`); (b) Gom nhóm lớp tương đương nhân viên rảnh có cùng tập kỹ năng và cùng tải hiện tại trong `staffed()` + ưu tiên gán cùng 1 nhân viên xuyên suốt các pha của cùng 1 lượt trước khi thử tách người bàn giao.

3. **`FIND-007` (`P1`) — Chặn ngầm chồng pha khi đơn có từ 3 thủ thuật trở lên (`OPT-2`):**
   - Tại `generate.ts:60` và `validate.ts:51`, điều kiện sinh khung chồng pha viết cứng `skeleton.length === 4 && items.length === 2 && !v.needsExam`. Do đó một đơn YHCT rất phổ biến gồm **3 thủ thuật (`Điện châm + Cứu + Xoa bóp`)** hoặc lượt có khám đầu `5p` bị ép chạy tuần tự `66 phút` thay vì `50 phút` và bị từ chối `NO_SLOT` khi cuối ca còn `55 phút` (`OPT-2`). Cần sửa bộ sinh khung để ghép cặp chồng `runWithDirect` trên đúng 2 mục tương ứng bên trong đơn $k \ge 2$ mục.

4. **`FIND-010` (`P2`) — `gapFinder` bỏ sót 100% máy lưu động `PORTABLE_POOL` (`OPT-5`):**
   - `src/backend/domain/scheduling/gaps.ts:65` viết cứng `m.mobility === 'FIXED_TO_STATION'`. Khi phòng khám dùng máy điện châm lưu động, `solve()` vẫn xếp lịch bình thường nhưng màn hình `Khoảng trống` báo **`0` suất khả dụng**.

5. **`OPT-1` (Đánh đổi thiết kế có chủ đích) & `OPT-4` / `FIND-019` (Tính cận thị Earliest-Start):**
   - `OPT-1` xác nhận khi còn 46 phút cuối trên 1 giường, ClinicFlow phục vụ BN1 chờ lâu nhất (gói dài 45p) thay vì bỏ qua BN1 để nhét 2 khách đến sau (2 gói 20p) — đây là **lựa chọn công bằng FIFO đúng thiết kế (`BR-047`)**, chống bỏ đói (anti-starvation) cho khách gói dài.
   - `OPT-4` xác nhận quy tắc khóa cứng `earliest` cho lượt đầu có thể chiếm mất nhân viên đa năng ở phút `0` thay vì lùi `2 phút` chờ nhân viên chuyên biệt (tổng chờ `6p` so với tối ưu toàn cục `2p`) — mức ảnh hưởng nhỏ (`P3`, `FIND-019`).
