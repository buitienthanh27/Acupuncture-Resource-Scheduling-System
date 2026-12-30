import { lastDirect, type Treatment } from '../clinical/execution.js'
import { overlaps, staffWindow } from './availability.js'
import { placements } from './generate.js'
import { minute, type Demand, type Hold, type Placement, type Snapshot } from './model.js'

type Choice =
  | { status: 'READY'; plan: Placement; cleaner: string | null }
  | { status: 'WAIT_CURRENT' | 'WAIT_MACHINE' | 'WAIT_RESOURCES' | 'WAIT_CLEANER' | 'WAIT_WINDOW' }

// An expected end is never evidence that a patient, worker or machine has left.
export function remainder(s: Snapshot, t: Treatment, demand: Demand, pinned?: Placement): Choice {
  if (t.steps.some((x) => x.status !== 'SKIPPED' && x.status !== 'COMPLETED')) return { status: 'WAIT_CURRENT' }
  if (t.window !== s.windowKey || s.asOf >= s.shiftEnd || s.recovery) return { status: 'WAIT_WINDOW' }
  const current = s.beds.find((b) => b.id === t.bed)
  if (current?.state !== 'IN_TREATMENT') return { status: 'WAIT_RESOURCES' }
  const earliest = Math.max(
    s.asOf,
    ...t.steps.filter((x) => x.end !== null).map((x) => x.end! + s.policy.between * minute)
  )
  const budget = { left: s.policy.candidates, limited: false }
  function choose(moving: boolean, holds: Hold[]) {
    // The web workflow does not attest a physical move of portable equipment.
    const beds = s.beds
      .filter(
        (b) => (!pinned || b.id === pinned.bed) && (moving ? !t.beds.some((old) => old.bed === b.id) : b.id === t.bed)
      )
      .map((b) => (b.id === t.bed ? { ...b, state: 'READY' as const } : b))
    const local = { ...s, beds, asOf: earliest, holds }
    let best: Placement | undefined
    for (const p of placements(local, demand, holds, s.shiftEnd, budget)) {
      if (
        pinned &&
        (p.bed !== pinned.bed ||
          p.parts.length !== pinned.parts.length ||
          p.parts.some((part, index) => {
            const held = pinned.parts[index]!
            return (
              part.employee !== held.employee ||
              part.equipment !== held.equipment ||
              part.item !== held.item ||
              part.kind !== held.kind ||
              part.end - part.start !== held.end - held.start
            )
          }))
      )
        continue
      if (p.parts.some((x) => x.kind === 'MOVE')) continue
      if (
        moving &&
        holds.some((h) => h.kind === 'BED' && h.id === p.bed && overlaps(h, { start: s.asOf, end: p.release }))
      )
        continue
      if (!best || p.start < best.start) best = p
      if (p.start === earliest) break
    }
    return best
  }
  // Only the current session's actual bed is reusable. Other patients' holds stay in force.
  const reservation = t.beds.find((b) => b.bed === t.bed && b.confirmed === null)
  if (!reservation || reservation.contact === null || reservation.vacated !== null) return { status: 'WAIT_RESOURCES' }
  const same =
    !pinned &&
    choose(
      false,
      s.holds.filter(
        (h) => !(h.kind === 'BED' && h.id === t.bed && h.phase === 'ACTUAL' && h.stepId === reservation.id)
      )
    )
  if (same) return { status: 'READY', plan: same, cleaner: null }
  const cleaner = lastDirect(t.steps)?.employee
  const person = s.employees.find((e) => e.id === cleaner)
  const end = s.asOf + s.policy.cleanup * minute
  const cleaning: Hold = {
    kind: 'STAFF_DIRECT',
    id: cleaner ?? '',
    start: s.asOf,
    end,
    phase: 'PLANNED',
    stepId: 'cleanup'
  }
  if (
    !cleaner ||
    !person?.canTreat ||
    person.employment !== 'ACTIVE' ||
    person.duty !== 'ON_DUTY' ||
    person.pending ||
    staffWindow(s, person).start > s.asOf ||
    staffWindow(s, person).end < end ||
    s.holds.some((h) => h.kind === 'STAFF_DIRECT' && h.id === cleaner && overlaps(h, cleaning))
  )
    return { status: 'WAIT_CLEANER' }
  if (
    demand.items.some(
      (i) =>
        i.device &&
        !s.machines.some(
          (m) =>
            m.device === i.device &&
            m.admin === 'ACTIVE' &&
            !s.holds.some((h) => h.kind === 'MACHINE' && h.id === m.id && h.end === null)
        )
    )
  )
    return { status: 'WAIT_MACHINE' }
  const plan = choose(true, [...s.holds, cleaning])
  return plan ? { status: 'READY', plan, cleaner } : { status: 'WAIT_RESOURCES' }
}
