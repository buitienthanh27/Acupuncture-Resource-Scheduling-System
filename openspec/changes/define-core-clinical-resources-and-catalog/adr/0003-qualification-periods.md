# ADR-0003 · Hiệu lực kỹ năng theo giai đoạn

## Status

Accepted

Chủ dự án xác nhận tại [lượt 67–74](../../../../Docs/process/records.md#arch-review-q67-q74-20261216) ngày 16/12/2026. Quyết định 68A–69A áp dụng cho thiết kế. Kiểm chứng thực thi vẫn Not Run.

## Context and Problem Statement

Một khóa duy nhất theo người và thủ thuật không biểu diễn được lịch sử bị gián đoạn, hai cờ cũ chưa diễn tả người chỉ giám sát.

## Considered Options

- Lưu các khoảng đã duyệt và tách quyền theo bước.
- Chỉ giữ trạng thái gần nhất, truy quá khứ từ audit hoặc cấp trọn thủ thuật.

## Decision Outcome

Chọn 68A và 69A. Một khoảng chứa bộ kỹ năng đã duyệt của một cặp nhân viên và thủ thuật. Các khoảng không chồng nhau, có thể liền nhau hoặc có khoảng trống. Kỹ năng trực tiếp, thiết lập, giám sát, kết thúc độc lập.

### Consequences

Đổi khóa tại 010, duyệt bởi MEDICAL_LEAD sau 020, giữ audit. Khi thay đổi một kỹ năng, bảo toàn phần còn hiệu lực của các kỹ năng khác. CAT-03 và DSP-01 kiểm theo khoảng giao việc.
