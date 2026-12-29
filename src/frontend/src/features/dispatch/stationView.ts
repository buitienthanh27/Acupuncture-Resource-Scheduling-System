import { management, mounted, usage, type Bed } from '../resources/resources'
import { hour } from '../intake/desk'
import { current, cleanedAt, deadline, forBed, pending, timer, usageOf } from './careState'
import { methods, person, titleOf, who, type Board, type Plan } from './dispatch'

export const symbols = {
  free: 'ready',
  suggested: 'arrow',
  held: 'time',
  live: 'work',
  late: 'alert',
  clean: 'clean',
  off: 'lock',
  fault: 'alert'
} as const

export function stationView(b: Board, bed: Bed, now: number, stale: boolean, plan?: Plan, fault?: string) {
  const a = forBed(b, bed.id)
  const use = a && usageOf(a, bed.id),
    exam = bed.kind === 'EXAM_DESK'
  const treating = a?.bed === bed.id && a.status !== 'AWAITING_CLEANUP'
  const step = treating ? current(a) : undefined
  const next = treating && a ? pending(a) : undefined
  const cleaning = !!use?.vacated || bed.state === 'CLEANING' || a?.status === 'AWAITING_CLEANUP'
  const cleanDue = cleanedAt(use)
  const v = a
    ? person(b, a.visit)
    : exam
      ? b.visits.find((x) => x.examDesk === bed.id && x.state === 'IN_INITIAL_EXAM')
      : undefined
  const machine = mounted(b, bed)
  const offered = !stale && !a && !v && bed.admin === 'ACTIVE' && bed.state === 'READY' ? plan : undefined
  const suggested = offered && person(b, offered.visit)
  const direct = offered?.parts.find((p) => p.kind === 'DIRECT' || p.kind === 'SETUP_DIRECT')
  const due =
    step?.status === 'PAUSED' || cleaning
      ? null
      : (deadline(step) ?? (a?.status === 'IN_PROGRESS' && !a.steps ? a.finish : exam ? v?.due : null))
  const late = !!due && now >= due
  const cleanReady = !!cleanDue && now >= cleanDue
  const issue =
    fault?.split(' · ')[0] ||
    (use?.pausedAt
      ? 'Dừng vệ sinh'
      : step?.status === 'PAUSED'
        ? 'Tạm dừng'
        : step && !step.employee
          ? 'Thiếu giám sát'
          : a?.review
            ? 'Xét lại lịch'
            : '')
  const off = bed.admin !== 'ACTIVE'
  const status = stale
    ? 'Chờ đồng bộ'
    : issue ||
      (late
        ? 'Quá giờ'
        : cleanReady
          ? 'Chờ xác nhận sạch'
          : use?.cleaning
            ? 'Đang vệ sinh'
            : use?.vacated
              ? 'Chờ dọn'
              : off
                ? management[bed.admin]
                : exam && v
                  ? 'Đang khám'
                  : offered
                    ? 'Đề xuất'
                    : usage[bed.state])
  const tone: keyof typeof symbols = stale
    ? 'off'
    : issue
      ? 'fault'
      : late || cleanReady
        ? 'late'
        : off
          ? 'off'
          : cleaning
            ? 'clean'
            : offered
              ? 'suggested'
              : bed.state === 'RESERVED'
                ? 'held'
                : v || a || bed.state === 'IN_TREATMENT'
                  ? 'live'
                  : 'free'
  const staff = cleaning
    ? use?.cleaner
    : step
      ? step.employee
      : (next?.employee ?? a?.primary ?? v?.examiner ?? direct?.employee)
  const time = stale
    ? ''
    : due
      ? timer(due, now)
      : cleanDue && !cleanReady
        ? timer(cleanDue, now)
        : offered
          ? 'Dự kiến ' + hour(offered.start)
          : use?.cleaning
            ? 'Từ ' + hour(use.cleaning)
            : step?.start
              ? 'Từ ' + hour(step.start)
              : a && !cleaning
                ? 'Dự kiến ' + hour(a.start)
                : ''
  const info = machine
    ? machine.code + (machine.admin !== 'ACTIVE' ? ' · ' + management[machine.admin] : '')
    : 'Không gắn máy'
  return {
    code: bed.code,
    zone: bed.zone === 'MAIN' ? '' : bed.zone,
    exam,
    state: bed.state,
    machine: !!machine,
    occupied: !!(a || v || offered),
    status,
    tone,
    name: v ? titleOf(v) : suggested ? titleOf(suggested) : bed.name,
    detail: cleaning
      ? use?.cleaning
        ? 'Vệ sinh giường'
        : 'Chờ vệ sinh'
      : (step?.name ?? next?.name ?? (exam ? 'Khám đầu' : v ? methods(v) : suggested ? methods(suggested) : info)),
    staff: staff ? who(b, staff) : '',
    time
  }
}
