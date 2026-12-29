import { searchKey } from './intake.js'
export const historyColumns = [
  'Nguồn dữ liệu',
  'Mã bệnh nhân',
  'Họ và tên',
  'Mã liệu trình',
  'Tổng buổi',
  'Mã buổi',
  'Kết quả buổi',
  'Mã lần thực hiện',
  'Mã thủ thuật',
  'Kết quả thủ thuật',
  'Mã nhân viên',
  'Vai trò',
  'Bắt đầu',
  'Kết thúc',
  'Mã bệnh',
  'Căn cứ xác nhận'
]
export interface SheetRow {
  line: number
  cells: (string | number)[]
  formula: boolean
}
export interface Problem {
  line: number
  field: string
  code: string
  length?: number
  limit?: number
}
export interface Participant {
  code: string
  role: string
}
export interface Occurrence {
  ref: string
  method: string
  outcome: string
  start: number
  end: number
  people: Participant[]
}
export interface PastVisit {
  ref: string
  line: number
  course: string
  total: number
  outcome: string
  diagnosis: string
  sourceRef: string
  items: Occurrence[]
}
export interface PastGroup {
  source: string
  code: string
  name: string
  rows: number
  problems: Problem[]
  visits: PastVisit[]
}
export function excelTime(value: string | number) {
  if (typeof value === 'number') return Math.round((value - 25569) * 86400) * 1000 - 7 * 3600000
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4}) (\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(value)
  if (!m) return NaN
  const [day, month, year, hour, minute, second = 0] = m.slice(1).map((v) => Number(v ?? 0)) as [
    number,
    number,
    number,
    number,
    number,
    number?
  ]
  const t = Date.UTC(year, month - 1, day, hour, minute, second)
  const d = new Date(t)
  if (
    d.getUTCDate() !== day ||
    d.getUTCMonth() !== month - 1 ||
    d.getUTCFullYear() !== year ||
    hour >= 24 ||
    minute >= 60 ||
    second >= 60
  )
    return NaN
  return t - 7 * 3600000
}
const clean = (s: string) => s.trim().normalize('NFC')
export function groupSheet(rows: SheetRow[], now: number) {
  const groups = new Map<string, PastGroup>()
  const all = new Map<string, Map<string, PastVisit>>()
  for (const row of rows) {
    const { line, cells } = row
    const c = (i: number) => clean(String(cells[i] ?? ''))
    const source = c(0),
      code = c(1).toUpperCase(),
      name = c(2),
      course = c(3),
      total = Number(c(4)),
      ref = c(5)
    const key = JSON.stringify([source, code])
    if (!groups.has(key)) {
      groups.set(key, { source, code, name, rows: 0, problems: [], visits: [] })
      all.set(key, new Map())
    }
    const group = groups.get(key)!,
      visits = all.get(key)!
    group.rows++
    const bad = (n: number, code: string) => group.problems.push({ line, field: historyColumns[n]!, code })
    if (row.formula) bad(0, 'FORMULA')
    for (let i = 0; i < 16; i++) {
      const limit = i === 1 ? 32 : i === 2 || i === 15 ? 120 : 100
      const length = c(i).length
      if (!length || length > limit)
        group.problems.push({ line, field: historyColumns[i]!, code: 'INVALID_CELL', length, limit })
      if ([0, 1, 3, 5, 7, 8, 10, 14].includes(i) && typeof cells[i] !== 'string') bad(i, 'TEXT_ID')
    }
    if (searchKey(name) !== searchKey(group.name)) bad(2, 'NAME_CONFLICT')
    if (!Number.isSafeInteger(total) || total < 1 || total > 2147483647) bad(4, 'INVALID_TOTAL')
    if (!['Hoàn tất', 'Gián đoạn tính buổi', 'Gián đoạn bảo lưu'].includes(c(6))) bad(6, 'INVALID_OUTCOME')
    if (!['Hoàn tất', 'Gián đoạn'].includes(c(9)) || (c(6) === 'Hoàn tất' && c(9) !== 'Hoàn tất'))
      bad(9, 'INVALID_OUTCOME')
    if (!['Trực tiếp', 'Giám sát', 'Cả hai'].includes(c(11))) bad(11, 'INVALID_ROLE')
    const start = excelTime(cells[12]!),
      end = excelTime(cells[13]!)
    if (!Number.isFinite(start) || !Number.isFinite(end) || start >= end || end > now) bad(12, 'INVALID_TIME')
    const visit = visits.get(ref) ?? {
      ref,
      line,
      course,
      total,
      outcome: c(6),
      diagnosis: c(14),
      sourceRef: c(15),
      items: []
    }
    if (
      visit.course !== course ||
      visit.total !== total ||
      visit.outcome !== c(6) ||
      visit.diagnosis !== c(14) ||
      visit.sourceRef !== c(15)
    )
      bad(5, 'VISIT_CONFLICT')
    if (!visits.has(ref)) {
      visits.set(ref, visit)
      group.visits.push(visit)
    }
    const item = visit.items.find((i) => i.ref === c(7))
    const participant = { code: c(10), role: c(11) }
    if (!item) visit.items.push({ ref: c(7), method: c(8), outcome: c(9), start, end, people: [participant] })
    else if (item.start !== start || item.end !== end || item.method !== c(8) || item.outcome !== c(9))
      bad(7, 'EXECUTION_CONFLICT')
    else if (item.people.some((p) => p.code === c(10))) bad(10, 'DUPLICATE_ROW')
    else item.people.push(participant)
  }
  const byCode = new Map<string, string>()
  for (const g of groups.values()) {
    if (byCode.has(g.code)) byCode.set(g.code, '')
    else byCode.set(g.code, g.source)
  }
  for (const g of groups.values()) {
    if (g.code && byCode.get(g.code) !== g.source)
      g.problems.push({ line: g.visits[0]!.line, field: historyColumns[1]!, code: 'SOURCE_CONFLICT' })
    g.visits.sort((a, b) => firstTime(a) - firstTime(b) || a.ref.localeCompare(b.ref))
    for (const v of g.visits) {
      v.items.sort((a, b) => a.start - b.start || a.ref.localeCompare(b.ref))
      for (const item of v.items) item.people.sort((a, b) => a.code.localeCompare(b.code))
    }
  }
  return [...groups.values()]
}
export function firstTime(v: PastVisit) {
  return Math.min(...v.items.map((i) => i.start))
}
export function lastTime(v: PastVisit) {
  return Math.max(...v.items.map((i) => i.end))
}
export function participants(v: PastVisit) {
  return Array.from(new Set(v.items.flatMap((i) => i.people.map((p) => p.code))))
}
export function counts(v: PastVisit) {
  return v.outcome !== 'Gián đoạn bảo lưu'
}
