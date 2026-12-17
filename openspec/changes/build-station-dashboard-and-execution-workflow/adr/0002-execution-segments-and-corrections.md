# ADR-0002 · Lưu đoạn thực hiện và đính chính có lịch sử

## Status

Accepted

Phạm vi [90A–96A](../../../../Docs/process/records.md#arch-review-q90-q96-20261217) ngày 17/12/2026. Cách lưu trong 26 bảng là thiết kế cần kiểm chứng trước triển khai.

## Context and Problem Statement

Giờ báo có thể đến muộn. Một bước có thể dừng, đổi máy hoặc chuyển người. Một cặp giờ và một nhân viên trên bước không thể đại diện toàn bộ việc thực tế. Sau chốt, quầy có thể phát hiện ghi nhầm người hoặc giờ.

## Considered Options

- Ghi đè người và thời gian trên bước. Mất căn cứ cho bảng công việc và Excel.
- Tạo lần thực hiện mới sau mọi gián đoạn. Làm tăng sai bộ đếm.
- Giữ định danh lần thực hiện, dùng các đoạn giữ nguồn lực và lịch sử sự kiện có thời điểm, đính chính bằng bản bổ sung.

## Decision Outcome

Chọn cách thứ ba. Clinical-operations giữ một procedure_execution_id, các mốc hiệu lực và kết quả. Audit qua cổng công khai trong cùng giao dịch lưu người ghi, giờ ghi, bằng chứng tham chiếu, phiên bản và dữ liệu thay đổi tối thiểu. Không sửa lại các khoảng đã cấp tài nguyên trong quá khứ. Khi đọc lịch sử, dùng chung bản hiệu lực đã kiểm chứng cho Excel, KPI và điều phối. Owner, Admin và Leader được đính chính trong phạm vi 95A. Không mở quyền chuyên môn.

## Consequences

Phải kiểm lại quyền và phiên bản, loại ghi trùng, không cho hai đính chính cùng dựa trên một bản cũ. Soát hai ngày nếu đổi qua nửa đêm. Giữ riêng dọn, thời gian chờ và đoạn chạy máy. Kiểm EXE-09..12, SEC-07 và RPT-02 trên PG18, hiện Not Run.

### Đối chiếu [ngày 17/12/2026](../../../../Docs/process/records.md#arch-review-q103-q108-20261217)

107A. Ghi mốc cần xuất lại cho từng ngày bị tác động trong cùng giao dịch. Chỉ gỡ sau khi lưu trọn ngày đúng bản. Xem [ADR-0014 của OC-06](../../harden-security-rbac-reporting-and-ops/adr/0014-daily-export-reconciliation.md) và RPT-04.
