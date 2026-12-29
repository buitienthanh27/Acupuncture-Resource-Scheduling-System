import type { VisitSummary } from '../types/patient-summary.type'

type Stage = { label: string; state: 'done' | 'current' | 'waiting' | 'stopped'; at: string | null; note?: string }
export function visitProgress(s: VisitSummary) {
  const { examination: e, guidance: g, allocation: t, record: r } = s
  const stages: Stage[] = [{ label: 'Tiếp nhận', state: 'done', at: s.arrivedAt }]
  const held = ['TEMPORARILY_ABSENT', 'LEFT_WAITING', 'INTERRUPTED', 'COMPLETED'].includes(s.state)
  const pending = (current: boolean) => (current && !held ? 'current' : 'waiting')
  stages.push({
    label: 'Đo huyết áp',
    at: s.measuredAt,
    state: s.measuredAt ? 'done' : pending(true),
    ...(s.screeningPending && { note: 'Chờ bác sĩ kiểm tra' })
  })
  if (e || s.state === 'WAITING_INITIAL_EXAM' || s.state === 'IN_INITIAL_EXAM')
    stages.push({
      label: 'Bàn khám',
      state: e?.finishedAt ? 'done' : pending(!!e?.startedAt || !!s.measuredAt),
      at: e?.startedAt ?? null,
      ...(s.desk && { note: [s.desk, s.examiner].filter(Boolean).join(' · ') })
    })
  if (g)
    stages.push({
      label: 'Hướng dẫn',
      state: g.status === 'DONE' ? 'done' : pending(true),
      at: g.finishedAt,
      ...(g.status === 'IN_PROGRESS' && { note: 'Đang hướng dẫn' })
    })
  const ready = s.state === 'QUEUED_FOR_BED' && !!s.measuredAt && !s.screeningPending && (!g || g.status === 'DONE')
  stages.push({
    label: 'Phân giường',
    state: t ? 'done' : pending(ready),
    at: t?.allocatedAt ?? null,
    ...(t?.bed && { note: t.bed })
  })
  const stopped = s.state === 'INTERRUPTED' || t?.status === 'INTERRUPTED'
  stages.push({
    label: 'Thực hiện',
    state: stopped ? 'stopped' : t?.finishedAt ? 'done' : pending(!!t),
    at: t?.startedAt ?? null,
    ...(stopped && { note: 'Đã dừng' })
  })
  if (r) {
    stages.push({ label: 'Hoàn thiện hồ sơ', state: r.completedAt ? 'done' : 'current', at: r.completedAt })
    stages.push({
      label: 'Ghi ra viện',
      state: r.dischargedAt ? 'done' : r.completedAt ? 'current' : 'waiting',
      at: r.dischargedAt
    })
  }
  return stages
}

export function currentStatus(s: VisitSummary, visitLabel: string) {
  if (s.record?.dischargedAt) return 'Đã ghi ra viện'
  if (s.record?.completedAt) return 'Chờ ghi ra viện'
  if (s.record) return 'Đang xử lý hồ sơ'
  if (s.guidance?.status === 'IN_PROGRESS') return 'Đang hướng dẫn'
  if (s.guidance?.status === 'ASSIGNED') return 'Chờ hướng dẫn'
  return visitLabel
}
