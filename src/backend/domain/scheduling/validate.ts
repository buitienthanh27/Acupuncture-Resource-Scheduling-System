import { available, claims, overlaps, selectable, withinHours } from './availability.js'
import {
  cohort,
  insertedStep,
  minute,
  type Demand,
  type Hold,
  type Placement,
  type Schedule,
  type Snapshot
} from './model.js'
import { placements, type SearchBudget } from './generate.js'

// Reconstruct the signed order from the proposed phases. Never trust supplied
// occupancy, score, role, finish times or the generator's eligibility decisions.
export function invalidPlacement(s: Snapshot, v: Demand, plan: Placement, existing: readonly Hold[]) {
  if (
    plan.visit !== v.id ||
    v.windowKey !== s.windowKey ||
    v.queued > s.asOf ||
    s.recovery ||
    v.guard !== 'ELIGIBLE' ||
    !v.items.length ||
    !v.orderId ||
    v.orderVersion < 1
  )
    return 'NOT_ELIGIBLE'
  if (!selectable(s, plan.bed, false)) return 'BED_NOT_READY'
  if (v.waitUntil !== null && v.waitUntil > s.asOf) return 'WAIT_REVIEW'
  const { policy, shiftEnd } = s
  const { parts } = plan
  const first = parts[0]
  if (!first || !Number.isSafeInteger(first.start) || first.start < s.asOf) return 'INVALID_START'
  let cursor = first.start,
    index = 0
  if (v.needsExam) {
    if (
      first.kind !== 'EXAM' ||
      !first.equipment ||
      !selectable(s, first.equipment, true) ||
      first.end !== cursor + policy.exam * minute ||
      first.busyUntil !== first.end + policy.transition * minute ||
      first.deskUntil !== first.end + policy.cleanup * minute ||
      first.deskUntil > shiftEnd
    )
      return 'EXAM_REQUIRED'
    cursor = first.busyUntil
    index++
  }
  if (parts.slice(index).some((p) => p.deskUntil !== undefined)) return 'INVALID_DEVICE'
  if (plan.start !== cursor) return 'INVALID_START'
  // Validate the physical tail independently of the order of items in the prescription.
  const insertion = insertedStep(parts)
  const run = parts[insertion - 2],
    close = parts[insertion - 1],
    direct = parts[insertion]
  let treatmentEnd = 0
  if (
    direct &&
    (run?.kind !== 'MACHINE_RUN' ||
      close?.item !== run.item ||
      !v.items.some((x) => x.id === run.item && x.steps.length === 3) ||
      !v.items.some((x) => x.id === direct.item && x.steps.length === 1 && !x.dependsOn.includes(run.item)) ||
      v.runWithDirect?.[0] !== run.item ||
      v.runWithDirect[1] !== direct.item ||
      (!v.allowSameEmployee && run.employee === direct.employee) ||
      !Number.isSafeInteger(direct.start) ||
      direct.start < run.start ||
      direct.busyUntil > run.end)
  )
    return 'INVALID_OVERLAP'
  const seen = new Set<string>()
  const moved = new Set<string>()
  const flexible = v.orderFlexible && v.packageFlexible && policy.sequence === 'FLEXIBLE'
  for (const [n, expected] of v.items.entries()) {
    const item = v.items.find((i) => i.id === parts[index]?.item)
    if (
      !item ||
      seen.has(item.id) ||
      !item.steps.length ||
      (!flexible && item !== expected) ||
      item.dependsOn.some((id) => !seen.has(id))
    )
      return 'INVALID_ORDER'
    seen.add(item.id)
    const move = parts[index]?.kind === 'MOVE' ? parts[index++] : undefined
    const machine = item.device
      ? s.machines.find(
          (m) => m.id === parts.slice(index).find((p) => p.item === item.id && p.kind === 'SETUP_DIRECT')?.equipment
        )
      : undefined
    if (
      item.device &&
      (!machine ||
        machine.admin !== 'ACTIVE' ||
        machine.device !== item.device ||
        (machine.mobility === 'FIXED_TO_STATION' && machine.location !== plan.bed))
    )
      return 'MACHINE_REQUIRED'
    const needsMove =
      machine &&
      machine.mobility === 'PORTABLE_POOL' &&
      !moved.has(machine.id) &&
      (machine.location !== plan.bed || existing.some((h) => h.kind === 'MACHINE' && h.id === machine.id))
    if (!!move !== !!needsMove) return 'INVALID_MOVE'
    if (move && machine) {
      if (
        move.equipment !== machine.id ||
        move.start !== cursor ||
        move.end !== cursor + policy.move * minute ||
        move.busyUntil !== move.end
      )
        return 'INVALID_MOVE'
      moved.add(machine.id)
      cursor = move.end
    }
    for (const [i, step] of item.steps.entries()) {
      const part = parts[index++]
      const start = direct && part === direct ? direct.start : cursor
      if (
        !part ||
        part.kind !== step.stepKind ||
        part.item !== item.id ||
        part.start !== start ||
        !Number.isSafeInteger(step.durationMinutes) ||
        step.durationMinutes <= 0 ||
        part.end !== start + step.durationMinutes * minute
      )
        return 'INCOMPLETE_ORDER'
      if (step.requiresDoctor && !s.employees.some((e) => e.id === part.employee && e.canExamine))
        return 'EMPLOYEE_UNAVAILABLE'
      if (step.stepKind !== 'DIRECT' && (!machine || part.equipment !== machine.id)) return 'MACHINE_REQUIRED'
      if (step.stepKind === 'DIRECT' && part.equipment !== null) return 'INVALID_DEVICE'
      if (
        part.kind === 'SETUP_DIRECT' &&
        (item.steps[i + 1]?.stepKind !== 'MACHINE_RUN' || item.steps[i + 2]?.stepKind !== 'CLOSEOUT')
      )
        return 'MISSING_CLOSEOUT'
      if (part.kind === 'MACHINE_RUN' && item.steps[i - 1]?.stepKind !== 'SETUP_DIRECT') return 'MISSING_SETUP'
      if (
        part.kind === 'CLOSEOUT' &&
        (item.steps[i - 1]?.stepKind !== 'MACHINE_RUN' ||
          (!step.allowCloseoutHandoff && parts[index - 3]?.employee !== part.employee))
      )
        return 'INVALID_CLOSEOUT'
      const clean =
        part === direct
          ? policy.between
          : part === close && n === v.items.length - 2
            ? policy.cleanup
            : i < item.steps.length - 1
              ? 0
              : n < v.items.length - 1
                ? policy.between
                : policy.cleanup
      const transition = part.kind === 'MACHINE_RUN' ? 0 : policy.transition
      if (part.busyUntil !== part.end + Math.max(clean, transition) * minute) return 'MISSING_BUFFER'
      if (part !== direct) {
        treatmentEnd = part.end
        cursor = part.end + clean * minute
      }
    }
  }
  if (
    parts.length !== index ||
    plan.release !== cursor ||
    plan.treatmentEnd !== treatmentEnd ||
    cursor > shiftEnd ||
    parts.some((p) => p.busyUntil > shiftEnd)
  )
    return 'INVALID_RELEASE'
  const held = [...existing]
  const requested = claims(plan)
  for (const h of requested) {
    if (h.kind !== 'MONITOR' && held.some((prev) => h.id === prev.id && h.kind === prev.kind && overlaps(h, prev)))
      return 'RESOURCE_CONFLICT'
    held.push(h)
  }
  for (const [i, part] of parts.entries()) {
    const e = s.employees.find((e) => e.id === part.employee)
    const procedure = v.items.find((item) => item.id === part.item)?.procedureId ?? ''
    const other = held.filter((h) => h.stepId !== plan.visit + '/' + i)
    if (!e || !withinHours(s, e, part) || !available(e, part, procedure, other)) return 'EMPLOYEE_UNAVAILABLE'
  }
  return null
}

// Independent queue audit for externally proposed schedules. If the search cannot
// prove an earlier waiter infeasible, it must not infer permission to bypass.
export function validateSchedule(
  s: Snapshot,
  schedule: Schedule,
  horizon: number,
  budget: SearchBudget = { left: s.policy.candidates, limited: false }
): string | null {
  if (!Number.isSafeInteger(horizon) || horizon <= s.asOf || horizon > s.shiftEnd) return 'INVALID_HORIZON'
  const held = [...s.holds]
  const queue = cohort(s)
  if (
    new Set(schedule.map((p) => p.visit)).size !== schedule.length ||
    schedule.some((p) => !queue.some((v) => v.id === p.visit) || p.start >= horizon)
  )
    return 'INVALID_COHORT'
  for (const [i, v] of queue.entries()) {
    const plan = schedule.find((p) => p.visit === v.id)
    if (plan) {
      const problem = invalidPlacement(s, v, plan, held)
      if (problem) return problem
    }
    const later = schedule.filter((p) => queue.slice(i + 1).some((w) => w.id === p.visit))
    const limit = plan?.start ?? Math.max(s.asOf, ...later.map((p) => p.start))
    if ((!plan && later.length) || (plan && limit > s.asOf)) {
      for (const earlier of placements(s, v, held, plan ? limit : limit + 1, budget)) {
        if (!invalidPlacement(s, { ...v, waitUntil: null }, earlier, held)) return 'QUEUE_PRIORITY'
      }
      if (budget.limited) return 'UNPROVEN_PRIORITY'
    }
    if (plan) held.push(...claims(plan))
  }
  return null
}
