import type { BoardVisit } from '../../ports/clinical/flow.js'
import { cohort, minute, type Hold, type Snapshot } from '../../../domain/scheduling/model.js'
import { solve } from '../../../domain/scheduling/solve.js'

export type ReleaseEstimate = { visit: string; start: number }

function expectedRelease(v: BoardVisit, now: number) {
  const release = v.plannedRelease
  if (!release || release <= now || v.issues.length || v.treatmentOutcome || !v.phases.length) return
  let delay = 0
  for (const phase of v.phases) {
    const { plannedStart, plannedEnd, actualStart, actualEnd, status } = phase
    if (!phase.employee || plannedEnd <= plannedStart || plannedEnd > release) return
    if (status === 'PLANNED' && actualStart === null && actualEnd === null) {
      delay = Math.max(delay, now - plannedStart)
    } else if (status === 'IN_PROGRESS' && actualStart !== null && actualEnd === null) {
      if (actualStart > now || phase.end <= now) return
      delay = Math.max(delay, actualStart - plannedStart)
    } else if (status === 'COMPLETED' && actualEnd !== null && actualEnd <= now) {
      delay = Math.max(delay, actualEnd - plannedEnd)
    } else return
  }
  // The stored release already includes this session's cleanup. Parallel phases share the delay.
  return release + delay
}

// Board read only. Never return a Placement, an actionable proposal or an altered live hold.
export function releaseForecast(s: Snapshot, visits: readonly BoardVisit[]): ReleaseEstimate[] {
  const beds = s.beds.filter((b) => b.kind === 'TREATMENT_BED' && b.admin === 'ACTIVE')
  if (s.recovery || s.asOf >= s.shiftEnd || beds.some((b) => b.state === 'READY') ||
      !cohort(s).some((v) => v.guard === 'ELIGIBLE')) return []

  const releases = new Map<string, number>()
  const steps = new Map<string, number>()
  const buffers: Hold[] = []
  for (const bed of beds) {
    if (bed.state !== 'RESERVED' && bed.state !== 'IN_TREATMENT') continue
    const owners = visits.filter((v) => v.bed === bed.id && (v.sessionStatus === 'RESERVED' || v.sessionStatus === 'IN_PROGRESS'))
    const owner = owners[0]
    if (owners.length !== 1 || !owner || (bed.state === 'RESERVED') !== (owner.sessionStatus === 'RESERVED')) continue
    const open = s.holds.filter((h) => h.kind === 'BED' && h.id === bed.id && h.phase === 'ACTUAL' && h.end === null)
    const release = open.length === 1 ? expectedRelease(owner, s.asOf) : undefined
    const pending = owner.phases.filter((p) => p.status !== 'COMPLETED')
    if (release && pending.length) releases.set(bed.id, release)
    for (const p of pending) {
      // Keep all remaining participants busy through hand-back. Unknown hand-back stays blocked.
      const end = release ? Math.max(release, p.plannedEnd + (release - owner.plannedRelease!) + s.policy.transition * minute) : null
      if (end) steps.set(p.id, end)
      const hold = { phase: 'ACTUAL', stepId: p.id, start: s.asOf, end } as const
      if (p.employee) buffers.push({...hold, kind: 'STAFF_DIRECT', id: p.employee})
      if (p.equipment) buffers.push({...hold, kind: 'MACHINE', id: p.equipment})
    }
  }
  if (![...releases.values()].some((at) => at < s.shiftEnd)) return []
  const holds = s.holds.map((h) => {
    if (h.phase !== 'ACTUAL' || h.end !== null) return h
    const end = h.kind === 'BED' ? releases.get(h.id) : steps.get(h.stepId)
    return end ? {...h, end} : h
  })
  const projected: Snapshot = {
    ...s, holds: [...holds, ...buffers],
    beds: s.beds.map((b) => releases.has(b.id) ? {...b, state: 'READY'} : b)
  }
  const result = solve(projected, s.shiftEnd)
  return result.schedule.filter((p) => p.start > s.asOf && releases.has(p.bed)).map(({visit,start}) => ({visit,start}))
}
