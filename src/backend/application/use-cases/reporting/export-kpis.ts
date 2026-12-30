import { DomainError } from '../../../domain/shared/domain-error.js'
import type { ReportPeriod } from '../../contracts/reporting.js'
import type { AggregateTable, KpiWriterPort, ReportDependencies } from '../../ports/reporting.js'
import type { GetOperationalKpis } from './operational-kpis.js'

type Dependencies = Pick<ReportDependencies, 'uow' | 'access' | 'state' | 'record' | 'sha256' | 'id'>
type Metrics = Awaited<ReturnType<GetOperationalKpis['execute']>>

// The workbook never receives clinical rows, the session, IDs or individual waiting times.
function aggregate(k: Metrics): AggregateTable {
  const rows: AggregateTable['rows'] = []
  const aliases = new Map<string, string>()
  function add(name: string, value: number | null, unit: string, source = 'Thực tế') {
    rows.push([source, name, value ?? 'Chưa đủ dữ liệu', unit])
  }
  add('Lượt tiếp nhận', k.arrivals, 'lượt')
  add('Bệnh nhân riêng biệt', k.patients, 'người')
  for (const [source, facts] of [
    ['Thực tế', k.actual],
    ['Nhập bù', k.history]
  ] as const) {
    add('Hoàn tất bình thường', facts.normal, 'lượt', source)
    add('Gián đoạn tính buổi', facts.interruptedCounted, 'lượt', source)
    add('Gián đoạn bảo lưu', facts.interruptedPreserved, 'lượt', source)
    for (const [group, counts] of [
      ['Gói', facts.packages],
      ['Thủ thuật', facts.methods]
    ] as const) {
      for (const [id, n] of Object.entries(counts).sort()) {
        const key = group + ':' + id
        if (!aliases.has(key)) aliases.set(key, group + ' ' + (aliases.size + 1))
        add(aliases.get(key)!, n, 'lần', source)
      }
    }
  }
  add('Cận trên theo giường', k.bounds.bedBound, 'lượt', 'Ước tính')
  add('Cận trên theo nhân viên', k.bounds.staffBound, 'lượt', 'Ước tính')
  add('Chu kỳ giường', k.assumptions.bed?.minutes ?? null, 'phút', 'Giả định')
  add('Nhu cầu nhân viên', k.assumptions.staff?.minutes ?? null, 'phút', 'Giả định')
  add('Dung sai trễ', k.assumptions.toleranceMinutes, 'phút', 'Giả định')
  for (const [label, u] of [
    ['Giường', k.bedUse],
    ['Nhân viên trực tiếp', k.directUse]
  ] as const) {
    add(label + ' · làm thật', u.numerator, 'phút')
    add(label + ' · khả dụng', u.denominator, 'phút')
    add(label + ' · sử dụng', u.percent, '%')
    add(label + ' · còn đang làm', Number(u.ongoing), '1 = có')
  }
  add('Khám', k.bounds.examMinutes, 'phút')
  add('Chờ giường trung bình', k.wait.mean, 'phút')
  add('Mẫu thời gian chờ', k.wait.sample, 'lượt')
  const { waiting, beds } = k.live
  const live = (label: string, n: number | null, unit = 'lượt') => add(label, n, unit, 'Lúc cập nhật')
  live('Có mặt đang chờ', waiting.total)
  live('Chờ khám', waiting.groups.exam)
  live('Chờ xác minh', waiting.groups.verification)
  live('Chờ đo', waiting.groups.measurement)
  live('Chờ phân giường', waiting.groups.placement)
  live('Đã phân chờ bắt đầu', waiting.groups.reserved)
  if (k.live.guidance) {
    live('Đang hướng dẫn', k.live.guidance.visits)
    live('Nhân viên đang hướng dẫn', k.live.guidance.guides, 'người')
  }
  live('Tạm vắng', waiting.absent)
  live('Chờ giường lâu nhất', waiting.longestMinutes, 'phút')
  live('Giường hoạt động', beds.active, 'giường')
  live('Đang điều trị', beds.treating, 'giường')
  live('Sẵn sàng', beds.ready, 'giường')
  live('Đã giữ', beds.reserved, 'giường')
  live('Đang vệ sinh', beds.cleaning, 'giường')
  add('Thiếu giờ chờ', k.wait.missing, 'lượt')
  add('Tạm vắng', k.wait.absentMinutes, 'phút')
  add('Giường sẵn sàng', k.bedMinutes.ready, 'phút')
  add('Chờ dọn', k.bedMinutes.waitingForCleaner, 'phút')
  add('Vệ sinh', k.bedMinutes.cleaning, 'phút')
  add('Phiên trễ', k.late, 'phiên')
  add('Xung đột', k.conflicts, 'lệnh')
  add('Thiếu mốc rời hàng', k.missing.exits, 'lượt')
  for (const [key, n] of Object.entries(k.departures)) {
    const reason = key.endsWith('DEFERRED') ? 'Hẹn lại' : 'Hủy'
    add(reason + (key.startsWith('AFTER') ? ' sau khám' : ' trước khám'), n, 'lượt')
  }
  add('Chênh lệch hoàn tất', k.simulation?.completedDelta ?? null, 'lượt', 'Mô phỏng')
  add('Chênh lệch chi phí chờ', k.simulation?.waitingDelta ?? null, 'điểm', 'Mô phỏng')
  return { rows, from: k.window.from, to: k.window.to, generatedAt: k.generatedAt, revision: k.revision }
}

export class ExportOperationalKpis {
  constructor(
    private readonly d: Dependencies,
    private readonly metrics: GetOperationalKpis,
    private readonly writer: KpiWriterPort
  ) {}
  async execute(actor: string, range: Pick<ReportPeriod, 'from' | 'to'>, signal: AbortSignal) {
    const { sessionId, data } = await this.metrics.snapshot(actor, range, signal)
    const table = aggregate(data)
    const bytes = await this.writer.write(table, signal)
    signal.throwIfAborted()
    const exportId = this.d.id(),
      sha256 = this.d.sha256(bytes)
    await this.d.uow.run(async (tx) => {
      const state = await this.d.state(tx, true)
      const current = await this.d.access(tx, actor, 'reports:read', true)
      if (current.sessionId !== sessionId || state.epoch !== data.recoveryEpoch)
        throw new DomainError('UNAUTHENTICATED')
      if (state.revision !== data.revision) throw new DomainError('STALE_REVISION')
      signal.throwIfAborted()
      await this.d.record(tx, {
        actor,
        event: 'KPI_EXPORT_ISSUED',
        reason: 'Xuất KPI tổng hợp',
        entityType: 'KPI_EXPORT',
        entity: exportId,
        at: state.now,
        before: null,
        after: {
          exportId,
          sha256,
          revision: data.revision,
          from: range.from,
          to: range.to,
          rowCount: table.rows.length
        }
      })
      signal.throwIfAborted()
    })
    return { bytes, exportId }
  }
}
