# ADR Review Index

| Field | Value |
| --- | --- |
| Change | enable-multi-workstation-clinic-workflow |
| Review result | Decisions Recorded |
| Reason | Tách vòng đời máy chủ, giới hạn quyền theo nhiệm vụ, bổ sung ngoại lệ hồ sơ, căn cứ tính giá và xác minh máy trạm làm thay đổi kiến trúc, dữ liệu và vận hành. |
| Recorded on | 22/12/2026, Asia/Ho_Chi_Minh |

| ADR | Status | Decision |
| --- | --- | --- |
| [ADR-0001](adr/0001-clinic-server.md) | Proposed | W1B dùng máy chủ ngoài, dịch vụ chạy độc lập với trình duyệt |
| [ADR-0002](adr/0002-position-scope.md) | Proposed | Mẫu quyền tùy chỉnh trong một vị trí (POS-01-S5–S6). D10–11, ĐP03A và ĐP04B giới hạn quyền Đo, Hướng dẫn và đổi chế độ. POS-25/29 tách cấu hình cặp theo loại chính khỏi ký cho lượt và điều kiện kiêm nhiệm. POS-19-S5 giới hạn bước trực tiếp của bác sĩ |
| [ADR-0003](adr/0003-record-completion.md) | Proposed | D07 giao đích danh và tách quyền ra viện, kỳ xuất độc lập với rà loại |
| [ADR-0004](adr/0004-workstation-trust.md) | Proposed | Xác minh thiết bị truy cập website |
| [ADR-0005](adr/0005-service-valuation.md) | Proposed | Căn cứ tính giá cho từng lần thực hiện. Tạm hoãn tính công |
| [ADR-0006](adr/0006-catalog-drizzle.md) | Accepted | 24/12/2026 · Phương án B, POS-25-S9. Chỉ thử Drizzle cho ba danh mục trong giao dịch pg hiện có. |

Mã ADR có phạm vi trong OC-07. Chưa thay đổi trạng thái ADR của OC-01–06. Việc lập chỉ mục không phê duyệt quyết định kiến trúc hoặc G1–G7.

**23/12/2026 · BN01A–BN08A · ADR mới không áp dụng.** [Quyết định Bệnh nhân](../../../Docs/process/current.md#oc07-patients) cụ thể hóa POS-02, POS-27 và LAN-04 trong phạm vi phân quyền ADR-0002. Giữ chủ dữ liệu, một nguồn ghi và ranh giới giao dịch hiện có. Phương án cấp mã và migration chi tiết còn phải kiểm ở G3. Giữ nguyên trạng thái các ADR trên.

**Danh mục.** Không cần ADR mới cho quan hệ nhóm → chi tiết và phòng → trạm trong cùng chủ dữ liệu. Giữ ADR-0002, không mở quyền xóa vận hành hoặc đổi quyết định chính/kèm của bác sĩ.
