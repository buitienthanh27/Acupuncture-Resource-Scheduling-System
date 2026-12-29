import type { Active, BedUse, Board, Patient, Step } from './dispatch'
import { clock, localDay } from '../intake/desk'

export const current = (a?: Active) => a?.steps?.find((x) => x.status === 'IN_PROGRESS' || x.status === 'PAUSED')
export const pending = (a?: Active) => a?.steps?.find((x) => x.status === 'PLANNED')
export const deadline = (step?: Step) => (step?.start ? step.start + step.due - step.planned : null)
export const cleanedAt = (b?: BedUse) =>
  b?.cleaning && b.minimum && !b.pausedAt ? b.cleaning + b.minimum * 60000 + b.pausedMs : null
export function timer(end: number, now: number) {
  const n = Math.ceil(Math.abs(end - now) / 1000)
  return (
    (end > now ? 'Còn ' : 'Quá ') + String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0')
  )
}
export const forBed = (b: Board, id: string) =>
  b.active.find((x) => (x.beds ? x.beds.some((y) => y.bed === id && y.confirmed === null) : x.bed === id))
export const usageOf = (a: Active, id: string) => a.beds?.find((x) => x.bed === id && x.confirmed === null)
export function notices(b: Board, now: number) {
  return b.active
    .flatMap((a) => {
      const step = current(a),
        due = deadline(step)
      if (!step || !due || due > now || step.acknowledged) return []
      return [{ a, step, due }]
    })
    .sort((x, y) => x.due - y.due)
}
export function incidents(b: Board) {
  return b.active.flatMap((a) => {
    const step = current(a)
    const alerts: { bed: string; label: string }[] = []
    if (a.incidents?.some((i) => i.kind === 'BED' && i.resource === a.bed) && !usageOf(a, a.bed)?.vacated)
      alerts.push({ bed: a.bed, label: 'Giường hỏng · cần chuyển giường' })
    if (step?.kind === 'MACHINE_RUN' && !step.employee) alerts.push({ bed: a.bed, label: 'Thiếu người giám sát' })
    if (step?.machine && a.incidents?.some((i) => i.kind === 'MACHINE' && i.resource === step.machine))
      alerts.push({ bed: a.bed, label: 'Máy hỏng · cần máy thay' })
    for (const bed of a.beds ?? [])
      if (bed.pausedAt && !bed.confirmed) alerts.push({ bed: bed.bed, label: 'Vệ sinh gián đoạn · cần bàn giao' })
    return alerts
  })
}
export const target = (v: Patient) => ({
  patientId: v.patientId,
  courseId: v.courseId,
  courseVersion: v.courseVersion,
  version: v.version
})
export const localTime = (time: number) => localDay(time) + 'T' + clock(time)
export function actualTime(text: string) {
  const time = Date.parse(text + '+07:00')
  return Number.isFinite(time) && localTime(time) === text ? time : NaN
}
