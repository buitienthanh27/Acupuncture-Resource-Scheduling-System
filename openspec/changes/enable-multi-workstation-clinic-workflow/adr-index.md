# ADR Review Index

| Field | Value |
| --- | --- |
| Change | enable-multi-workstation-clinic-workflow |
| Review result | Decisions Recorded |
| Reason | Tách vòng đời máy chủ, giới hạn quyền theo nhiệm vụ, bổ sung ngoại lệ hồ sơ, căn cứ tính giá và xác minh máy trạm làm thay đổi kiến trúc, dữ liệu và vận hành. |
| Recorded on | 22/12/2026, Asia/Ho_Chi_Minh |
| Reviewed on | 28/12/2026, 1.11A |

| ADR | Status | Decision |
| --- | --- | --- |
| [ADR-0001](adr/0001-clinic-server.md) | Accepted | W1B dùng máy chủ ngoài, dịch vụ chạy độc lập với trình duyệt |
| [ADR-0002](adr/0002-position-scope.md) | Accepted | Mẫu quyền tùy chỉnh trong một vị trí (POS-01-S5–S6). D10–11, ĐP03A và ĐP04B giới hạn quyền Đo, Hướng dẫn và đổi chế độ. POS-25/29 tách cấu hình cặp theo loại chính khỏi ký cho lượt và điều kiện kiêm nhiệm. POS-19-S5 giới hạn bước trực tiếp của bác sĩ |
| [ADR-0003](adr/0003-record-completion.md) | Accepted | D07 giao đích danh và tách quyền ra viện, kỳ xuất độc lập với rà loại |
| [ADR-0004](adr/0004-workstation-trust.md) | Proposed | Chỉ duyệt thử chứng thư từng trạm. Chờ xác minh trên thiết bị và hai mạng đích. |
| [ADR-0005](adr/0005-service-valuation.md) | Accepted | 01/01/2027 · 1.17A duyệt sổ giá theo lần thực hiện. Kiểm tải trên hạ tầng đích còn mở. |
| [ADR-0006](adr/0006-catalog-drizzle.md) | Accepted | 24/12/2026 · Phương án B, POS-25-S9. Chỉ thử Drizzle cho ba danh mục trong giao dịch pg hiện có. |

Mã ADR có phạm vi trong OC-07. Chưa thay đổi trạng thái ADR của OC-01–06. [Chủ dự án duyệt 1.11A ngày 28/12](../../../Docs/process/oc07-gates-local.md) cho 0001–0003, thử có điều kiện 0004, hoãn 0005 lúc đó và giữ 0006. [G3 ngày 01/01/2027](../../../Docs/process/oc07-gates-local.md) thay quyết định hoãn 0005. 5.14A giữ dữ liệu trong phạm vi ADR-0002, loại ảnh thật khỏi đợt đầu. Chỉ duyệt theo phạm vi, không phát hành.

**23/12/2026 · BN01A–BN08A · ADR mới không áp dụng.** [Quyết định Bệnh nhân](../../../Docs/process/current.md#oc07-patients) cụ thể hóa POS-02, POS-27 và LAN-04 trong phạm vi phân quyền ADR-0002. Giữ chủ dữ liệu, một nguồn ghi và ranh giới giao dịch hiện có. Phương án cấp mã và migration chi tiết còn phải kiểm ở G3. Giữ nguyên trạng thái các ADR trên.

**Danh mục.** Không cần ADR mới cho quan hệ nhóm → chi tiết và phòng → trạm trong cùng chủ dữ liệu. Giữ ADR-0002, không mở quyền xóa vận hành hoặc đổi quyết định chính/kèm của bác sĩ.
