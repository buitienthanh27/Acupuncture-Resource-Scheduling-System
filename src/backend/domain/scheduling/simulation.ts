import { DomainError } from '../shared/domain-error.js'
import { claims, mergeBusy } from './availability.js'
import { cohort, minute, type Result, type Snapshot } from './model.js'
import { score } from './solve.js'
import { validateSchedule } from './validate.js'

export function bedBound(beds: number, shifts: readonly number[], cycle: number) {
  if (![beds, ...shifts, cycle].every((x) => Number.isSafeInteger(x) && x >= 0) || !cycle)
    throw new DomainError('INVALID_BOUND')
  return beds * shifts.reduce((sum, minutes) => sum + Math.floor(minutes / cycle), 0)
}

export function metrics(s: Snapshot, result: Result) {
  const { schedule, horizon } = result
  const error = validateSchedule(s, schedule, horizon)
  if (error) throw new DomainError(error)
  const { waitingCost } = score(s, schedule, horizon)
  const completed = schedule.filter((p) => p.treatmentEnd <= horizon)
  const queue = cohort(s)
  const served = queue.filter((v) => completed.some((p) => p.visit === v.id))
  const holds = [...s.holds, ...schedule.flatMap(claims)]
  const beds = s.beds.filter((b) => b.kind === 'TREATMENT_BED' && b.admin === 'ACTIVE')
  const used = beds.reduce(
    (sum, b) =>
      sum +
      mergeBusy(
        holds.filter((h) => h.kind === 'BED' && h.id === b.id),
        s.asOf,
        horizon
      ),
    0
  )
  const packages: Record<string, number> = {},
    methods: Record<string, number> = {}
  for (const v of served) {
    packages[v.packageId] = (packages[v.packageId] ?? 0) + 1
    for (const item of v.items) methods[item.procedureId] = (methods[item.procedureId] ?? 0) + 1
  }
  const started = queue.filter((v) => schedule.some((p) => p.visit === v.id))
  const pendingWait = queue.filter((v) => !started.includes(v)).reduce((sum, v) => sum + horizon - v.queued, 0)
  return {
    completedWithinH: completed.length,
    drainEnd: schedule.length ? Math.max(...schedule.map((p) => p.release)) : null,
    packages,
    methods,
    waitingCost,
    pendingWait,
    meanServedWait: started.length ? (waitingCost - pendingWait) / started.length : null,
    cleanupMinutes: schedule.reduce((sum, p) => sum + (p.release - p.treatmentEnd) / minute, 0),
    bedUtilization: beds.length ? used / (beds.length * (horizon - s.asOf)) : null
  }
}
