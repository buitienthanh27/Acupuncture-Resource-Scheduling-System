import { available, claims, overlaps, requiresMove, selectable, withinHours } from './availability.js'
import {
  byId,
  insertedStep,
  minute,
  type Demand,
  type Hold,
  type OrderItem,
  type Part,
  type Placement,
  type Snapshot
} from './model.js'

// Order flexibility and explicit phase concurrency are separate permissions.

export function* sequences(
  v: Demand,
  s: Snapshot,
  budget: SearchBudget,
  prefix: OrderItem[] = []
): Generator<OrderItem[]> {
  if (budget.limited) return
  const flexible = v.orderFlexible && v.packageFlexible && s.policy.sequence === 'FLEXIBLE'
  if (!flexible) {
    yield [...v.items]
    return
  }
  if (prefix.length === v.items.length) {
    yield prefix
    return
  }
  for (const next of [...v.items].sort(byId)) {
    if (prefix.includes(next) || next.dependsOn.some((id) => !prefix.some((i) => i.id === id))) continue
    yield* sequences(v, s, budget, [...prefix, next])
    if (budget.limited) return
  }
}

function* templates(
  s: Snapshot,
  v: Demand,
  bed: string,
  items: OrderItem[],
  holds: readonly Hold[],
  budget: SearchBudget
) {
  const p = s.policy
  const skeleton: Part[] = []
  function add(item: string, kind: Part['kind'], equipment: string | null, duration: number, buffer: number) {
    const start = skeleton.at(-1)?.busyUntil ?? 0
    const end = start + duration * minute
    skeleton.push({ item, kind, equipment, employee: '', start, end, busyUntil: end + buffer * minute })
  }
  function* method(n: number): Generator<Part[]> {
    if (budget.limited) return
    const item = items[n]
    if (!item) {
      const pair = v.runWithDirect
      const offset = pair ? skeleton.findIndex((x) => x.item === pair[0] && x.kind === 'SETUP_DIRECT') : -1
      const [setup, run, close, direct] = offset < 0 ? [] : skeleton.slice(offset, offset + 4)
      if (
        pair &&
        setup?.kind === 'SETUP_DIRECT' &&
        run?.kind === 'MACHINE_RUN' &&
        close?.kind === 'CLOSEOUT' &&
        direct?.kind === 'DIRECT' &&
        run.item === pair[0] &&
        close.item === run.item &&
        direct.item === pair[1] &&
        items.some((x) => x.id === run.item && x.steps.length === 3) &&
        items.some((x) => x.id === direct.item && x.steps.length === 1 && !x.dependsOn.includes(run.item))
      ) {
        const start = run.start
        const end = start + direct.end - direct.start
        const busyUntil = end + Math.max(p.transition, p.between) * minute
        if (busyUntil <= run.end) {
          const tail = skeleton.slice(offset + 4)
          const release = close.end + (tail.length ? p.between : p.cleanup) * minute
          const saved = direct.busyUntil - release
          yield [
            ...skeleton.slice(0, offset),
            setup,
            run,
            { ...close, busyUntil: release },
            { ...direct, start, end, busyUntil },
            ...tail.map((x) => ({ ...x, start: x.start - saved, end: x.end - saved, busyUntil: x.busyUntil - saved }))
          ]
        }
      }
      yield [...skeleton]
      return
    }
    const fitted = s.machines
      .filter(
        (m) =>
          (!v.manual?.machine ||
            !s.machines.some((x) => x.id === v.manual?.machine && x.device === item.device) ||
            m.id === v.manual.machine) &&
          m.admin === 'ACTIVE' &&
          m.device === item.device &&
          (m.mobility === 'PORTABLE_POOL' || m.location === bed)
      )
      .sort((a, b) => Number(a.mobility === 'PORTABLE_POOL') - Number(b.mobility === 'PORTABLE_POOL') || byId(a, b))
    if (item.device && !fitted.length) {
      spend(budget)
      return
    }
    for (const m of item.device ? fitted : [null]) {
      if (budget.limited) return
      const count = skeleton.length
      if (m && !skeleton.some((x) => x.equipment === m.id) && requiresMove(m, bed, holds)) {
        add(item.id, 'MOVE', m.id, p.move, 0)
      }
      for (const [i, step] of item.steps.entries()) {
        const buffer = i < item.steps.length - 1 ? 0 : n < items.length - 1 ? p.between : p.cleanup
        add(item.id, step.stepKind, step.stepKind === 'DIRECT' ? null : (m?.id ?? null), step.durationMinutes, buffer)
      }
      yield* method(n + 1)
      skeleton.length = count
    }
  }
  if (!v.needsExam) yield* method(0)
  else
    for (const desk of [...s.beds].sort(byId)) {
      if (!selectable(s, desk.id, true)) continue
      add('', 'EXAM', desk.id, p.exam, p.transition)
      yield* method(0)
      skeleton.pop()
    }
}

// Earlier feasibility can change only at a release or qualification boundary,
// shifted back by the relevant phase offset. Never quantize timestamps to minutes.
function starts(s: Snapshot, pattern: Part[], holds: readonly Hold[]) {
  const times = new Set([s.asOf])
  for (const part of pattern) {
    for (const h of holds) if (h.end !== null && h.end > s.asOf + part.start) times.add(h.end - part.start)
    for (const e of s.employees)
      if (e.hours && e.hours.start > s.asOf + part.start) times.add(e.hours.start - part.start)
    for (const e of s.employees)
      for (const q of e.qualifications) {
        if (q.start > s.asOf + part.start) times.add(q.start - part.start)
      }
  }
  return [...times].sort((a, b) => a - b)
}

// The patient can start now even if direct work becomes possible only part-way through the run.
function* insertionTimes(parts: Part[], v: Demand, s: Snapshot, holds: readonly Hold[]) {
  const index = v.runWithDirect ? insertedStep(parts) : -1
  const [setup, run, close, direct] = index < 0 ? [] : parts.slice(index - 3, index + 1)
  if (
    !v.runWithDirect ||
    !setup ||
    run?.kind !== 'MACHINE_RUN' ||
    close?.kind !== 'CLOSEOUT' ||
    direct?.kind !== 'DIRECT' ||
    direct.start !== run.start
  ) {
    yield parts
    return
  }
  const starts = new Set([run.start])
  if (v.allowSameEmployee) starts.add(setup.busyUntil)
  for (const h of holds) if (h.kind === 'STAFF_DIRECT' && h.end !== null && h.end > run.start) starts.add(h.end)
  const procedure = v.items.find((x) => x.id === direct.item)?.procedureId
  for (const e of s.employees)
    for (const q of e.qualifications)
      if (q.procedureId === procedure && q.skills.includes('DIRECT') && q.start > run.start) starts.add(q.start)
  // Try the first instant the setter can take over before enumerating handoffs.
  // A shorter run may still fit a second operator at its original start.
  const preferred = v.allowSameEmployee ? setup.busyUntil : run.start
  for (const start of [...starts].sort((a, b) => Number(b === preferred) - Number(a === preferred) || a - b)) {
    const shift = start - run.start
    if (shift < 0 || direct.busyUntil + shift > run.end) continue
    yield parts.with(index, { ...direct, start, end: direct.end + shift, busyUntil: direct.busyUntil + shift })
  }
}

function* staffed(
  s: Snapshot,
  v: Demand,
  parts: Part[],
  holds: readonly Hold[],
  budget: SearchBudget,
  index = 0,
  spare?: string
): Generator<Part[]> {
  if (budget.limited) return
  const part = parts[index]
  if (!part) {
    if (spend(budget)) yield parts.map((a) => ({ ...a }))
    return
  }
  const item = v.items.find((i) => i.id === part.item)
  const step = item?.steps[parts.slice(0, index).filter((p) => p.item === part.item && p.kind !== 'MOVE').length]
  const setup = parts[index - 2]
  const mayChange = item?.steps.find((x) => x.stepKind === 'CLOSEOUT')?.allowCloseoutHandoff
  // Visit coherent assignments first. A different monitor, closer or operator
  // still competes when allowed, with the same availability and skill checks.
  const preferred = parts.slice(0, index).find((p) => p.kind !== 'EXAM' && p.kind !== 'MOVE')?.employee
  const employees = [...s.employees].sort(
    (a, b) =>
      Number(b.id === preferred) - Number(a.id === preferred) ||
      Number(a.id === spare) - Number(b.id === spare) ||
      byId(a, b)
  )
  let eligible = false
  const match =
    part.kind === 'MOVE'
      ? v.manual?.mover
      : part.kind === 'CLOSEOUT'
        ? v.manual?.closer
        : part.kind === 'MACHINE_RUN'
          ? v.manual?.monitor
          : v.manual?.employee
  for (const e of employees) {
    if (match && match !== e.id) continue
    if (!withinHours(s, e, part) || (part.kind === 'DIRECT' && step?.requiresDoctor && !e.canExamine)) continue
    if (part.kind === 'CLOSEOUT' && !mayChange && setup?.employee !== e.id) continue
    if (!available(e, part, item?.procedureId ?? '', holds)) continue
    if (
      part.kind === 'DIRECT' &&
      parts
        .slice(0, index)
        .some(
          (prev) =>
            prev.kind === 'MACHINE_RUN' &&
            prev.employee === e.id &&
            overlaps(prev, part) &&
            !(v.allowSameEmployee && prev.item === v.runWithDirect?.[0] && part.item === v.runWithDirect[1])
        )
    )
      continue
    if (
      part.kind !== 'MACHINE_RUN' &&
      parts
        .slice(0, index)
        .some(
          (prev) =>
            prev.kind !== 'MACHINE_RUN' &&
            prev.employee === e.id &&
            prev.busyUntil > part.start &&
            part.busyUntil > prev.start
        )
    )
      continue
    eligible = true
    part.employee = e.id
    yield* staffed(s, v, parts, holds, budget, index + 1, spare)
    if (budget.limited) return
  }
  if (!eligible) spend(budget)
}

// One candidate is a complete placement or a branch ruled out by a hard
// constraint. Walking through steps of one feasible placement costs no extra.
export interface SearchBudget {
  left: number
  limited: boolean
}
export function spend(budget: SearchBudget) {
  if (budget.left <= 0) {
    budget.limited = true
    return false
  }
  budget.left--
  return true
}

export function* placements(
  s: Snapshot,
  v: Demand,
  holds: readonly Hold[],
  horizon: number,
  budget: SearchBudget,
  window: 'all' | 'now' | 'later' = 'all',
  spare?: string
): Generator<Placement> {
  if (s.recovery || v.guard !== 'ELIGIBLE' || !v.items.length || v.windowKey !== s.windowKey) return
  const beds = s.beds.filter((b) => (!v.manual || v.manual.bed === b.id) && selectable(s, b.id, false)).sort(byId)
  if (!beds.length) return
  let earliest = horizon
  for (const items of sequences(v, s, budget)) {
    if (budget.limited) return
    for (const bed of beds)
      for (const pattern of templates(s, v, bed.id, items, holds, budget)) {
        if (budget.limited) return
        for (const time of window === 'now' ? [s.asOf] : starts(s, pattern, holds)) {
          if (window === 'later' && time === s.asOf) continue
          const first = pattern.find((a) => a.kind !== 'EXAM')
          const last = pattern.reduce<Part | undefined>((tail, x) => (!tail || x.end > tail.end ? x : tail), undefined)
          if (
            !first ||
            !last ||
            time + first.start > earliest ||
            time + first.start >= horizon ||
            time + last.busyUntil > s.shiftEnd
          ) {
            spend(budget)
            break
          }
          if (budget.limited) return
          const parts = pattern.map((a) => {
            const transition =
              a.kind === 'DIRECT' || a.kind === 'CLOSEOUT' || a.kind === 'SETUP_DIRECT'
                ? s.policy.transition * minute
                : 0
            return {
              ...a,
              ...(a.kind === 'EXAM' ? { deskUntil: time + a.end + s.policy.cleanup * minute } : {}),
              start: time + a.start,
              end: time + a.end,
              busyUntil: time + Math.max(a.busyUntil, a.end + transition)
            }
          })
          if (parts.some((a) => a.busyUntil > s.shiftEnd || (a.deskUntil ?? 0) > s.shiftEnd)) {
            spend(budget)
            break
          }
          const plan = {
            visit: v.id,
            bed: bed.id,
            start: time + first.start,
            treatmentEnd: time + last.end,
            release: time + last.busyUntil,
            parts
          }
          if (
            claims(plan).some(
              (c) =>
                c.kind !== 'STAFF_DIRECT' &&
                c.kind !== 'MONITOR' &&
                holds.some((h) => h.id === c.id && h.kind === c.kind && overlaps(c, h))
            )
          ) {
            spend(budget)
            continue
          }
          let found = false
          for (const timed of insertionTimes(parts, v, s, holds)) {
            if (budget.limited) return
            for (const assigned of staffed(s, v, timed, holds, budget, 0, spare)) {
              earliest = plan.start
              found = true
              yield { ...plan, parts: assigned }
            }
          }
          if (found) break
        }
      }
  }
}
