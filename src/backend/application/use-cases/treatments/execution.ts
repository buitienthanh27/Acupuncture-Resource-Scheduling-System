import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { DomainError } from '../../../domain/shared/domain-error.js'
import { requireFact as check } from '../../../domain/clinical/intake.js'
import {
  actual,
  alarm,
  completeStep,
  confirmCleanup,
  contact,
  effectiveTime,
  finish,
  occupied,
  lastDirect,
  running,
  startCleanup,
  startStep,
  stop,
  vacate,
  type Step,
  type Tick,
  type RunWithDirect
} from '../../../domain/clinical/execution.js'
import { available, overlaps } from '../../../domain/scheduling/availability.js'
import { minute, type Hold } from '../../../domain/scheduling/model.js'
import type { InvalidateDaily, ExecutionStore, RecordOfCare, Range } from '../../ports/clinical/execution.js'
import type { DispatchConfigurationPort, ResourceActions, ResourceSnapshot } from '../../contracts/resources.js'
import type { Identity } from '../../ports/clinical/intake.js'
import type { ReadDependencies } from '../scheduling/inputs.js'
import { CorrectExecution } from './correct-execution.js'
import type { RecordPeriodCorrection } from '../../contracts/reporting.js'
import { AmendSessionOrder } from './amend-execution.js'
import { lockedOrder } from './review-order.js'

type Deps = ReadDependencies & {
  doctorIds?: (tx: Tx) => Promise<string[]>
  store: ExecutionStore
  invalidateDaily: InvalidateDaily
  actions: ResourceActions<Tx>
}
type Policy = NonNullable<Awaited<ReturnType<DispatchConfigurationPort<Tx>['configuration']>>['policy']>
export interface Command {
  sessionId: string
  visitId: string
  bedId: string
  expectedSessionVersion: number
  effectiveAt?: number
  reservationId?: string
  employeeId?: string
  stepId?: string
  startCleanup?: boolean
  revalidate?: boolean
  decision?: 'COUNT' | 'PRESERVE'
  recipientId?: string
  pauseId?: string
  source?: string
  alarmId?: string
  moveId?: string
  machineId?: string
  targetBedId?: string
  targetVersion?: number
  replacementId?: string
  removeItemIds?: string[]
  appendVersionIds?: string[]
  orderVersion?: number
  segmentId?: string
  start?: number
  end?: number
  evidence?: string
  incident?: 'BED' | 'MACHINE' | 'MONITOR' | 'CLEANER'
  incidentId?: string
  kind:
    | 'CONTACT'
    | 'VERIFY_UNUSED'
    | 'START'
    | 'COMPLETE'
    | 'FINISH'
    | 'INTERRUPT'
    | 'VACATE'
    | 'START_CLEANUP'
    | 'CONFIRM_CLEANUP'
    | 'CONFIRM_OLD'
    | 'REASSIGN_CLEANUP'
    | 'ACK'
    | 'PAUSE'
    | 'APPROVE_RESUME'
    | 'RESUME'
    | 'HANDOFF'
    | 'START_MOVE'
    | 'COMPLETE_MOVE'
    | 'INCIDENT'
    | 'SWAP'
    | 'AMEND'
    | 'SUPPLEMENT'
    | 'CORRECT'
    | 'TRANSFER_APPROVAL'
    | 'TRANSFER'
}
const permissions = {
  SUPPLEMENT: 'order:verify',
  CORRECT: 'execution:correct',
  TRANSFER: 'incident:transfer',
  TRANSFER_APPROVAL: 'incident:approve-transfer',
  CONFIRM_CLEANUP: 'cleanup:confirm',
  CONFIRM_OLD: 'cleanup:confirm',
  START_CLEANUP: 'cleanup:confirm',
  REASSIGN_CLEANUP: 'cleanup:reassign',
  ACK: 'execution:ack-overdue',
  APPROVE_RESUME: 'execution:approve-resume'
} as const
function distinct(ids: (string | undefined | null)[]) {
  return [...new Set(ids.filter((i): i is string => !!i))].sort()
}
export interface Context {
  d: Deps
  tx: Tx
  closeout?: boolean
  t: RecordOfCare
  input: Command
  clock: Tick
  roster: ResourceSnapshot
  policy: Policy
  holds: Hold[]
  shiftEnd: number | null
}
const open = (t: RecordOfCare) => t.ranges.filter((r) => r.phase === 'ACTUAL' && !r.released && r.end === null)
function begin(c: Context, kind: Range['kind'], resource: string, step: string | null, move: string | null = null) {
  c.t.ranges.push({
    id: c.clock.uid(),
    phase: 'ACTUAL',
    kind,
    resource,
    step,
    move,
    start: c.clock.at,
    workEnd: null,
    end: null,
    released: false
  })
}
function release(r: Range | undefined, c: Tick, buffer = 0) {
  check(r && r.start < c.at, 'INVALID_ACTUAL_TIME')
  r.workEnd ??= c.at
  r.end = Math.max(c.now, c.at + buffer * minute)
  r.released = r.end <= c.now
}
function person(c: Context, id: string) {
  const e = c.roster.employees.find((x) => x.id === id)
  check(e, 'EMPLOYEE_UNAVAILABLE')
  return e
}
function free(c: Context, kind: 'STAFF_DIRECT' | 'MACHINE', id: string, end: number) {
  check(
    !c.holds.some((h) => h.kind === kind && h.id === id && overlaps(h, { start: c.clock.at, end })),
    'RESOURCE_CONFLICT'
  )
}
async function eligible(
  c: Context,
  s: Step,
  employee: string,
  end: number,
  buffer = c.policy.transition,
  start = c.clock.at
) {
  const e = person(c, employee)
  const catalog = await c.d.catalog.scheduling(c.tx)
  // Recheck both logical procedure and version at the first actual phase.
  // A retired procedure must still allow safe closeout of one already underway.
  if (c.input.kind === 'START' && !c.t.steps.some((x) => x.execution === s.execution && x.start !== null))
    check(
      catalog.versions.some((v) => v.procedureId === s.procedure && v.versionId === s.versionId),
      'HISTORY_REVIEW'
    )
  if (s.kind === 'DIRECT') {
    const definition = catalog.versions.find((v) => v.procedureId === s.procedure && v.versionId === s.versionId)
    const index = c.t.steps.filter((x) => x.execution === s.execution).indexOf(s)
    if (definition?.steps[index]?.requiresDoctor) {
      check(e.canExamine && (!c.d.doctorIds || (await c.d.doctorIds(c.tx)).includes(employee)), 'EMPLOYEE_UNAVAILABLE')
    }
  }
  const qualifications = catalog.qualifications.filter((q) => q.employeeId === e.id)
  const part = {
    item: s.item,
    employee,
    kind: s.kind,
    equipment: s.machine,
    start,
    end,
    busyUntil: end + buffer * minute
  }
  check(available({ ...e, qualifications }, part, s.procedure, c.holds), 'EMPLOYEE_UNAVAILABLE')
}
function currentStep(c: Context) {
  const s = c.t.steps.find((p) => p.id === c.input.stepId)
  check(s, 'INVALID_STEP')
  return s
}
function releasePlans(t: RecordOfCare, step?: string) {
  for (const r of t.ranges) if (r.phase === 'PLANNED' && (!step || r.step === step)) r.released = true
}
function equipment(c: Context, s: Step) {
  const m = c.roster.machines.find((x) => x.id === s.machine)
  check(m && m.admin === 'ACTIVE' && m.device === s.device && m.location === c.t.bed, 'RESOURCE_CONFLICT')
  return m
}
export class StartSessionStep {
  async execute(c: Context) {
    const { d, t, tx, clock, input, policy } = c
    const s = currentStep(c)
    check(s.employee && s.employee === input.employeeId, 'EMPLOYEE_UNAVAILABLE')
    const station = c.roster.beds.find((x) => x.id === t.bed)
    const first = !t.start
    let approval: RunWithDirect | undefined
    const fresh = !t.steps.some((x) => x.execution === s.execution && x.start !== null)
    if (fresh) {
      check(station?.admin === 'ACTIVE' && station.state === (first ? 'RESERVED' : 'IN_TREATMENT'), 'BED_NOT_READY')
      check(!t.review || input.revalidate, 'RECHECK_REQUIRED')
      const {
        order,
        overlap,
        conditions: guards
      } = await lockedOrder(d.orders, tx, t.patient, t.visit, t.orderVersion, 'START', clock.at)
      check(order.id === t.order, 'STALE_REVISION')
      const item = order.items.find((x) => x.orderItemId === s.item)
      const index = t.steps.findIndex((step, i) => {
        const machine = t.steps[i - 2]
        return step.kind === 'DIRECT' && machine?.kind === 'MACHINE_RUN' && step.planned < machine.due
      })
      const run = t.steps[index - 2],
        close = t.steps[index - 1],
        direct = t.steps[index]
      if (
        run?.kind === 'MACHINE_RUN' &&
        close?.kind === 'CLOSEOUT' &&
        direct?.kind === 'DIRECT' &&
        direct.planned < run.due &&
        (first || s.execution === run.execution || (s === direct && running(run)))
      ) {
        check(
          overlap &&
            overlap.items[0] === run.item &&
            overlap.items[1] === direct.item &&
            (overlap.allowSameEmployee || run.employee !== direct.employee) &&
            order.items.some(
              (x) =>
                x.orderItemId === run.item && x.procedureId === run.procedure && x.procedureVersionId === run.versionId
            ),
          'RECHECK_REQUIRED'
        )
        if (s === direct) {
          check(
            run.status === 'IN_PROGRESS' &&
              run.employee &&
              run.start !== null &&
              open(t).some((h) => h.kind === 'MACHINE' && h.resource === run.machine),
            'INVALID_STEP'
          )
          equipment(c, run)
          const end = run.start + run.due - run.planned
          check(end > clock.now, 'INVALID_STEP')
          await eligible(c, run, run.employee, end)
          check(close.employee && close.machine === run.machine && close.execution === run.execution, 'INVALID_STEP')
          await eligible(
            c,
            close,
            close.employee,
            end + close.due - close.planned,
            Math.max(
              t.steps.slice(index + 1).some((x) => x.status === 'PLANNED') ? policy.between : policy.cleanup,
              policy.transition
            ),
            end
          )
          approval = overlap
        }
      }
      check(item && item.procedureId === s.procedure && item.procedureVersionId === s.versionId, 'STALE_REVISION')
      const rule = guards.find((x) => x.procedureId === s.procedure)
      check(rule?.allowed, 'HISTORY_REVIEW')
      if (rule.opensNextCycle) s.cycleStart = clock.at
      t.review = false
      const left = Math.max(...t.steps.filter((x) => x.status === 'PLANNED').map((x) => x.due)) - s.planned
      check(
        c.shiftEnd !== null && clock.at + left + Math.max(policy.cleanup, policy.transition) * minute <= c.shiftEnd,
        'OUTSIDE_WINDOW'
      )
    }
    await eligible(
      c,
      s,
      s.employee,
      Math.max(clock.now + 1, clock.at + s.due - s.planned),
      approval ? Math.max(policy.between, policy.transition) : policy.transition
    )
    if (s.machine) {
      if (s.kind !== 'CLOSEOUT') equipment(c, s)
      if (s.kind === 'SETUP_DIRECT') {
        const until = Math.max(...t.steps.filter((x) => x.execution === s.execution).map((x) => x.due))
        free(c, 'MACHINE', s.machine, Math.max(clock.now + 1, clock.at + until - s.planned))
        begin(c, 'MACHINE', s.machine, s.id)
      } else
        check(
          open(t).some((x) => x.kind === 'MACHINE' && x.resource === s.machine),
          'RESOURCE_CONFLICT'
        )
    } else check(s.kind === 'DIRECT', 'RESOURCE_CONFLICT')
    startStep(t, s, clock, policy.between, approval, policy.transition)
    releasePlans(t, s.id)
    if (s.kind !== 'MACHINE_RUN') begin(c, 'STAFF_DIRECT', s.employee, s.id)
    if (first && station) await d.orders.resources.applyBedState(tx, t.bed, station.version, 'IN_TREATMENT')
  }
}
export class CompleteSessionStep {
  execute(c: Context) {
    const { t, clock, policy } = c
    const s = currentStep(c)
    check(s.employee && s.employee === c.input.employeeId, 'EMPLOYEE_UNAVAILABLE')
    if (s.kind === 'MACHINE_RUN') check(!t.steps.some((x) => x.kind === 'DIRECT' && running(x)), 'INVALID_STEP')
    completeStep(t, s, clock)
    if (s.kind === 'MACHINE_RUN') return
    const hold = open(t).find((r) => r.kind === 'STAFF_DIRECT' && r.step === s.id)
    check(hold, 'RESOURCE_CONFLICT')
    const next = t.steps.find((p) => p.status === 'PLANNED')
    if (next) release(hold, clock, Math.max(policy.transition, next.execution === s.execution ? 0 : policy.between))
    else if (t.notes.awaitingPlan) release(hold, clock, Math.max(policy.transition, policy.between))
    else hold.workEnd = clock.at // One hold through turnover, no second cleanup buffer.
    if (s.kind === 'CLOSEOUT')
      release(
        open(t).find((r) => r.kind === 'MACHINE' && r.resource === s.machine),
        clock
      )
  }
}
export class FinishTreatment {
  async execute(c: Context, decision?: 'COUNT' | 'PRESERVE') {
    const { d, tx, t, clock } = c
    check(!open(t).some((h) => h.move), 'RESOURCE_CONFLICT')
    finish(t, clock, decision)
    releasePlans(t)
    for (const r of open(t)) {
      if (r.kind === 'MACHINE') release(r, clock)
      if (r.kind === 'STAFF_DIRECT') r.workEnd ??= clock.at
    }
    const b = c.roster.beds.find((x) => x.id === t.bed)
    check(b, 'BED_NOT_READY')
    await d.orders.resources.applyBedState(tx, b.id, b.version, 'CLEANING')
  }
}

export class CleanBed {
  async execute(c: Context) {
    const { input: i, t, clock, roster, d, tx } = c
    const b = occupied(t, i.reservationId)
    const at = clock.at
    const station = roster.beds.find((x) => x.id === b.bed)
    check(station, 'BED_NOT_READY')
    if (i.kind === 'CONTACT') {
      check(station.admin === 'ACTIVE' && station.state === 'RESERVED', 'BED_NOT_READY')
      delete t.notes.verified
      return contact(t, b, at)
    }
    if (i.kind === 'VERIFY_UNUSED') {
      check(!b.contact && t.status === 'RESERVED', 'BED_USE_UNVERIFIED')
      t.notes.verified = { id: b.id, at, actor: clock.actor, version: t.version + 1 }
      return
    }
    if (i.kind === 'VACATE') {
      if (t.status === 'RESERVED') await new FinishTreatment().execute(c, 'PRESERVE')
      vacate(t, b, at)
      if (!i.startCleanup) return
      await d.orders.security.require(tx, clock.actor, 'cleanup:confirm', c.closeout)
    }
    if (i.kind === 'CONFIRM_CLEANUP' || i.kind === 'CONFIRM_OLD') {
      check(station.state === 'CLEANING', 'INVALID_CLEANUP')
      if (i.kind === 'CONFIRM_CLEANUP')
        check(
          t.beds.every((x) => x.id === b.id || x.confirmed !== null),
          'BED_AWAITING_CLEANUP'
        )
      confirmCleanup(t, b, at, i.kind === 'CONFIRM_CLEANUP')
      release(
        open(t).find((h) => h.id === t.notes.cleanupHolds?.[b.id] && h.resource === b.cleaner),
        clock
      )
      await d.orders.resources.applyBedState(tx, b.bed, station.version, 'READY')
      return
    }
    const last = lastDirect(t.steps)
    const owner =
      b.cleaner ??
      (b.bed === t.bed
        ? (last?.employee ?? (t.start === null ? t.primary : null))
        : t.notes.priorBeds?.[b.id]?.employee)
    const id = i.employeeId
    check(id, 'EMPLOYEE_UNAVAILABLE')
    const hold = open(t).find(
      (x) =>
        x.kind === 'STAFF_DIRECT' &&
        x.resource === owner &&
        (b.cleaner ? x.id === t.notes.cleanupHolds?.[b.id] : b.bed === t.bed && x.step === last?.id && !!x.workEnd)
    )
    if (id !== owner || i.kind === 'REASSIGN_CLEANUP') {
      await d.orders.security.require(tx, clock.actor, 'cleanup:reassign', c.closeout)
      if (hold) release(hold, clock)
    }
    if (!hold || id !== owner) {
      const e = person(c, id)
      check(e.employment === 'ACTIVE' && e.duty === 'ON_DUTY' && !e.pending, 'EMPLOYEE_UNAVAILABLE')
      free(c, 'STAFF_DIRECT', id, Math.max(clock.now + 1, at + c.policy.cleanup * minute))
      begin(c, 'STAFF_DIRECT', id, null)
    }
    if (i.kind === 'REASSIGN_CLEANUP') {
      check(b.cleaning !== null && at > b.cleaning && id !== b.cleaner, 'INVALID_CLEANUP')
      if (b.pausedAt !== null) {
        check(at > b.pausedAt, 'INVALID_ACTUAL_TIME')
        b.pausedMs += at - b.pausedAt
        b.pausedAt = null
      }
      b.cleaner = id
    } else startCleanup(b, id, at, c.policy.cleanup)
    const assigned = open(t).find((h) => h.kind === 'STAFF_DIRECT' && h.resource === id)
    check(assigned, 'RESOURCE_CONFLICT')
    t.notes.cleanupHolds ??= {}
    t.notes.cleanupHolds[b.id] = assigned.id
  }
}

export class UpdateActiveStep {
  async execute(c: Context) {
    const { t, clock, input: i } = c
    const s = currentStep(c)
    check(running(s) && s.start !== null, 'INVALID_STEP')
    if (i.kind === 'ACK') {
      const reminder = alarm(s, clock.now)
      check(reminder && reminder.id === i.alarmId && !t.notes.acknowledged?.includes(reminder.id), 'STALE_REVISION')
      t.notes.acknowledged = [...(t.notes.acknowledged ?? []), reminder.id]
      return
    }
    const end = Math.max(clock.now + 1, s.start + s.due - s.planned)
    if (i.kind === 'HANDOFF') {
      const gap = s.segments.find((r) => r.kind === 'MONITOR_GAP' && r.end === null)
      const outgoing = gap ? s.segments.findLast((x) => x.kind === 'MONITOR')?.employeeId : s.employee
      check(outgoing === i.employeeId && i.recipientId && (!!gap || i.recipientId !== i.employeeId), 'INVALID_HANDOFF')
      check(!t.steps.some((x) => x.id !== s.id && running(x) && x.employee === i.recipientId), 'INVALID_HANDOFF')
      await eligible(c, s, i.recipientId, end)
      if (s.kind === 'SETUP_DIRECT' && !s.allowHandoff) {
        const close = t.steps.find((p) => p.execution === s.execution && p.kind === 'CLOSEOUT')
        check(close && close.employee === i.recipientId, 'INVALID_HANDOFF')
      }
      const monitor = s.kind === 'MACHINE_RUN'
      const lane = monitor ? 'MONITOR' : 'DIRECT'
      stop(s, clock.at, gap ? 'MONITOR_GAP' : lane)
      if (!monitor) {
        release(
          open(t).find((h) => h.step === s.id && h.kind === 'STAFF_DIRECT'),
          clock
        )
        begin(c, 'STAFF_DIRECT', i.recipientId, s.id)
      }
      actual(s, lane, clock, i.recipientId)
      s.employee = i.recipientId
      delete t.notes.resume
      return
    }
    check(s.kind === 'MACHINE_RUN' && s.employee, 'INVALID_STEP')
    if (i.kind === 'PAUSE') {
      check(s.status === 'IN_PROGRESS' && i.employeeId === s.employee, 'INVALID_STEP')
      stop(s, clock.at, 'MACHINE_RUN')
      actual(s, 'PAUSE', clock)
      s.status = 'PAUSED'
      return
    }
    const p = s.segments.find((x) => x.kind === 'PAUSE' && x.end === null)
    check(p && p.id === i.pauseId && s.status === 'PAUSED', 'INVALID_STEP')
    if (i.kind === 'APPROVE_RESUME') {
      check(i.source && i.employeeId && person(c, i.employeeId).canExamine, 'NOT_ELIGIBLE')
      t.notes.resume = { id: p.id, employee: i.employeeId, actor: clock.actor, source: i.source, at: clock.now }
      return
    }
    check(
      i.kind === 'RESUME' &&
        i.employeeId === s.employee &&
        t.notes.resume?.id === p.id &&
        clock.at >= t.notes.resume.at,
      'RECHECK_REQUIRED'
    )
    equipment(c, s)
    await eligible(c, s, s.employee, end)
    stop(s, clock.at, 'PAUSE')
    actual(s, 'MACHINE_RUN', clock)
    s.status = 'IN_PROGRESS'
    delete t.notes.resume
  }
}

export class MoveMachine {
  async execute(c: Context) {
    const { t, input: i, clock } = c
    const machine = c.roster.machines.find((m) => m.id === i.machineId)
    check(
      machine?.mobility === 'PORTABLE_POOL' && machine.admin === 'ACTIVE' && i.moveId && i.employeeId,
      'RESOURCE_CONFLICT'
    )
    const start = i.kind === 'START_MOVE'
    const pair = t.ranges.filter(
      (h) => h.move === i.moveId && !h.released && h.phase === (start ? 'PLANNED' : 'ACTUAL')
    )
    check(
      pair.length === 2 &&
        pair.some((h) => h.kind === 'MACHINE' && h.resource === machine.id) &&
        pair.some((h) => h.kind === 'STAFF_DIRECT' && h.resource === i.employeeId),
      'STALE_REVISION'
    )
    if (start) {
      const e = person(c, i.employeeId)
      check(e.employment === 'ACTIVE' && e.duty === 'ON_DUTY' && !e.pending && e.canTreat, 'EMPLOYEE_UNAVAILABLE')
      check(machine.location !== t.bed && occupied(t).held <= clock.at, 'RESOURCE_CONFLICT')
      for (const r of pair) {
        check(r.kind !== 'BED', 'RESOURCE_CONFLICT')
        free(c, r.kind, r.resource, Math.max(clock.now + 1, clock.at + c.policy.move * minute))
        r.released = true
        begin(c, r.kind, r.resource, null, i.moveId)
      }
    } else {
      for (const h of pair) {
        check(clock.at >= h.start + c.policy.move * minute, 'INVALID_ACTUAL_TIME')
        release(h, clock)
      }
      await c.d.actions.relocate(c.tx, machine.id, machine.version, t.bed)
    }
  }
}

async function apply(c: Context) {
  switch (c.input.kind) {
    case 'SUPPLEMENT':
    case 'AMEND':
      return new AmendSessionOrder().execute(c)
    case 'CORRECT':
      return new CorrectExecution().execute(c)
    case 'START':
      return new StartSessionStep().execute(c)
    case 'COMPLETE':
      return new CompleteSessionStep().execute(c)
    case 'FINISH':
      return new FinishTreatment().execute(c)
    case 'INTERRUPT':
      check(c.input.decision, 'INVALID_COMMAND')
      return new FinishTreatment().execute(c, c.input.decision)
    case 'ACK':
    case 'HANDOFF':
    case 'PAUSE':
    case 'APPROVE_RESUME':
    case 'RESUME':
      return new UpdateActiveStep().execute(c)
    case 'INCIDENT':
    case 'SWAP':
    case 'TRANSFER_APPROVAL':
    case 'TRANSFER':
      return new ResourceIncident().execute(c)
    case 'START_MOVE':
    case 'COMPLETE_MOVE':
      return new MoveMachine().execute(c)
    default:
      return new CleanBed().execute(c)
  }
}

export class ExecuteTreatment {
  constructor(private readonly d: Deps) {}
  async execute(user: Identity, input: Command) {
    const { orders: o, store } = this.d
    const operation = 'EXECUTION_' + input.kind
    const permission = permissions[input.kind as keyof typeof permissions] ?? 'execution:any'
    const action = { ...user, operation, payload: input }
    for (let retry = 0; ; retry++)
      try {
        const result = await o.uow.run(async (tx) => {
          const before = await o.windows.current(tx, false)
          const closeout =
            before.recovery &&
            [
              'COMPLETE',
              'FINISH',
              'INTERRUPT',
              'VACATE',
              'START_CLEANUP',
              'CONFIRM_CLEANUP',
              'CONFIRM_OLD',
              'REASSIGN_CLEANUP',
              'ACK',
              'PAUSE',
              'COMPLETE_MOVE'
            ].includes(input.kind)
          check((!before.recovery || closeout) && before.epoch === user.epoch, 'RECOVERY_REQUIRED')
          if (closeout) await o.windows.current(tx, true)
          await o.security.require(tx, user.actor, permission, closeout)
          const replay = await o.security.claim(tx, action)
          if (replay) return { receipt: replay, changed: false }
          // A correction and a web discharge can target different visits of one course.
          // Match clinicalFlow.change: operational state before patient and course.
          if (input.kind === 'CORRECT') await o.windows.current(tx, true)
          const original = await store.load(tx, input.sessionId, true)
          const t = structuredClone(original)
          check(
            t.version === input.expectedSessionVersion && input.visitId === t.visit && t.bed === input.bedId,
            'STALE_REVISION'
          )
          const all = input.kind === 'AMEND' || input.kind === 'SUPPLEMENT' ? await o.resources.roster(tx) : null
          const roster = await o.resources.lockAndRead(tx, {
            beds: distinct([...t.beds.map((b) => b.bed), input.targetBedId]),
            employees: distinct([
              ...(all?.employees.map((e) => e.id) ?? []),
              ...t.steps.map((s) => s.employee),
              ...t.beds.map((b) => b.cleaner),
              ...open(t)
                .filter((r) => r.kind === 'STAFF_DIRECT')
                .map((r) => r.resource),
              input.employeeId,
              input.recipientId
            ]),
            machines: distinct([
              ...(all?.machines.map((m) => m.id) ?? []),
              ...t.steps.map((s) => s.machine),
              input.machineId,
              input.replacementId
            ])
          })
          const state = await o.windows.current(tx, true)
          check(state.recovery === before.recovery && state.epoch === user.epoch, 'RECOVERY_REQUIRED')
          const { policy, version } = await o.resources.configuration(tx)
          check(policy && version === state.configVersion && version === user.expectedConfigVersion, 'STALE_REVISION')
          await o.security.require(tx, user.actor, permission, closeout)
          const now = state.now,
            at = effectiveTime(input.effectiveAt, now, user.reason)
          const pending = t.notes.remainderHold
          if (pending && (pending.startedAt || pending.expiresAt > now)) {
            check(
              !['INTERRUPT', 'SUPPLEMENT', 'AMEND', 'TRANSFER', 'TRANSFER_APPROVAL'].includes(input.kind),
              'RECHECK_REQUIRED'
            )
          }
          const from = input.start ?? at
          const holds: Hold[] = [...(await this.d.clinical.holds(tx, from, t.id))]
          if (from < now) holds.push(...(await store.history(tx, t.id, from)))
          for (const h of t.ranges)
            if (h.phase === 'ACTUAL' && (h.end === null || h.end > at))
              holds.push({
                id: h.resource,
                kind: h.kind,
                start: h.start,
                end: h.end,
                phase: 'ACTUAL',
                stepId: h.step ?? h.id
              })
          const clock = { at, now, actor: user.actor, uid: o.uid }
          const amendment = await apply({
            d: this.d,
            t,
            tx,
            input,
            policy,
            roster,
            clock,
            holds,
            closeout,
            shiftEnd: state.windowKey === t.window ? (state.snapshot?.end ?? null) : null
          })
          await store.save(tx, original, t, user.actor, now, user.reason)
          const released = new Set([
            ...original.steps.filter(running).map((s) => s.employee),
            ...open(original)
              .filter((h) => h.kind === 'STAFF_DIRECT')
              .map((h) => h.resource)
          ])
          for (const e of roster.employees)
            if (e.pending && released.has(e.id) && !(await o.resources.readDuty(tx, e.id)).load.actual)
              await this.d.actions.finalizePending(tx, e.id, e.version, user.actor, user.reason)
          // Keep the internal period event out of the command receipt and realtime payload.
          const correction = amendment
            ? {
                previous: amendment.previous,
                corrected: amendment.corrected,
                evidence: amendment.evidence,
                dates: amendment.dates
              }
            : undefined
          const value = {
            sessionId: t.id,
            visitId: t.visit,
            bedId: t.bed,
            version: t.version + 1,
            status: t.status,
            outcome: t.outcome,
            counted: t.counted,
            stepId: input.stepId,
            reservationId: input.reservationId,
            employeeId: input.employeeId,
            recipientId: input.recipientId,
            moveId: input.moveId,
            machineId: input.machineId,
            ...correction,
            alarmId: input.alarmId,
            pauseId: input.pauseId,
            at,
            recordedAt: now
          }
          const receipt = { value, pending: false, ...(await o.revisions.advance(tx, user.actor)) }
          let periodCorrection: RecordPeriodCorrection | undefined
          if (correction && amendment) {
            check(input.stepId, 'INVALID_STEP')
            periodCorrection = {
              ...amendment.period,
              epoch: user.epoch,
              revision: receipt.revision,
              patientId: t.patient,
              courseId: t.course,
              visitId: t.visit,
              sessionId: t.id,
              version: value.version
            }
            await store.queueRecordReview(tx, {
              ...correction,
              visitId: t.visit,
              sessionId: t.id,
              stepId: input.stepId,
              actor: user.actor,
              reason: user.reason,
              at: now
            })
            await this.d.invalidateDaily(tx, user.actor, correction.dates, receipt.revision, t.id, now)
          }
          await o.security.record(
            tx,
            {
              event: operation,
              actor: user.actor,
              at: now,
              reason: user.reason,
              entityType: 'session',
              entity: t.id,
              before: { status: original.status, version: t.version },
              after: { ...value, revision: receipt.revision, ...(periodCorrection ? { periodCorrection } : {}) }
            },
            closeout
          )
          await o.security.remember(tx, action, receipt)
          return { receipt, changed: true }
        })
        if (result.changed)
          try {
            o.publish({ operation, epoch: user.epoch, revision: result.receipt.revision })
          } catch {
            o.notifyFailure()
          }
        return result.receipt
      } catch (error) {
        const code = (error as { code?: string }).code ?? ''
        if (['23P01', '23505'].includes(code)) throw new DomainError('RESOURCE_CONFLICT')
        if (!['40001', '40P01', 'RETRY_REQUIRED'].includes(code)) throw error
        if (retry >= 2) throw new DomainError('RETRY_REQUIRED')
      }
  }
}

function pauseMachine(s: Step, clock: Tick) {
  if (s.status === 'IN_PROGRESS') {
    stop(s, clock.at, 'MACHINE_RUN')
    actual(s, 'PAUSE', clock)
    s.status = 'PAUSED'
  }
}

export class ResourceIncident {
  async execute(c: Context) {
    const { d, t, tx, roster, clock, input: i } = c
    const { at, actor } = clock
    if (i.kind === 'INCIDENT' && i.incident === 'CLEANER') {
      const b = occupied(t, i.reservationId)
      check(
        i.reservationId && i.employeeId && b.cleaner === i.employeeId && b.cleaning && at > b.cleaning && !b.pausedAt,
        'INVALID_CLEANUP'
      )
      release(
        open(t).find((r) => r.id === t.notes.cleanupHolds?.[b.id]),
        clock
      )
      b.pausedAt = at
      this.record(c, 'CLEANER', b.cleaner)
      return
    }
    check(t.status === 'IN_PROGRESS' || t.status === 'RESERVED', 'INVALID_STEP')
    const bed = occupied(t)
    check(bed.contact && at >= bed.contact, 'BED_USE_UNVERIFIED')
    const station = roster.beds.find((b) => b.id === t.bed)
    check(station, 'BED_NOT_READY')
    if (i.kind === 'TRANSFER_APPROVAL' || i.kind === 'TRANSFER') {
      const fault = t.notes.incidents?.find((x) => x.id === i.incidentId && x.kind === 'BED' && x.resource === t.bed)
      const target = roster.beds.find((x) => x.id === i.targetBedId)
      check(
        fault &&
          station.admin === 'MAINTENANCE' &&
          target?.kind === 'TREATMENT_BED' &&
          target.admin === 'ACTIVE' &&
          target.state === 'READY' &&
          target.version === i.targetVersion &&
          target.id !== t.bed &&
          at >= fault.at,
        'BED_NOT_READY'
      )
      check(i.employeeId, 'NOT_ELIGIBLE')
      if (i.kind === 'TRANSFER_APPROVAL') {
        check(i.source && person(c, i.employeeId).canExamine, 'NOT_ELIGIBLE')
        t.notes.transfer = {
          id: fault.id,
          target: target.id,
          version: target.version,
          actor,
          at,
          employee: i.employeeId,
          source: i.source
        }
        return
      }
      const approval = t.notes.transfer
      check(
        approval?.id === fault.id &&
          approval.target === target.id &&
          approval.version === target.version &&
          approval.at <= at,
        'RECHECK_REQUIRED'
      )
      const e = person(c, i.employeeId)
      check(e.employment === 'ACTIVE' && e.canTreat && !e.pending && e.duty === 'ON_DUTY', 'EMPLOYEE_UNAVAILABLE')
      const current = t.steps.find(running)
      if (current) {
        check(current.employee === i.employeeId && current.start !== null && current.start <= at, 'INVALID_HANDOFF')
        if (current.machine) {
          check(current.status === 'PAUSED', 'INVALID_STEP')
          this.replace(c, current, target.id)
        }
      } else free(c, 'STAFF_DIRECT', e.id, clock.now + 1)
      check(
        !open(t).some((h) => h.move || (h.kind === 'MACHINE' && h.resource !== current?.machine)),
        'RESOURCE_CONFLICT'
      )
      check(
        !c.holds.some((h) => h.kind === 'BED' && h.id === target.id && overlaps(h, { start: at, end: clock.now + 1 })),
        'RESOURCE_CONFLICT'
      )
      // Future device assignments cannot follow a patient to an incompatible station.
      for (const pending of t.steps.filter((s) => s.status === 'PLANNED' && s.machine)) {
        const m = roster.machines.find((x) => x.id === pending.machine)
        if (m?.location !== target.id) {
          check(i.replacementId, 'RESOURCE_CONFLICT')
          this.replace(c, pending, target.id)
        }
      }
      await d.orders.resources.applyBedState(tx, t.bed, station.version, 'CLEANING')
      await d.orders.resources.applyBedState(tx, target.id, target.version, t.start ? 'IN_TREATMENT' : 'RESERVED')
      t.notes.priorBeds ??= {}
      t.notes.priorBeds[bed.id] = { end: at, employee: null }
      begin(c, 'BED', target.id, null)
      t.bed = target.id
      vacate(t, bed, at)
      t.beds.push({ ...bed, bed: t.bed, id: t.ranges.at(-1)!.id, held: at, contact: at, vacated: null })
      delete t.notes.transfer
      delete t.notes.resume
      return
    }
    if (i.incident === 'BED') {
      await d.actions.markFault(tx, 'beds', station.id, station.version)
      this.record(c, 'BED', station.id)
      return
    }
    const s = currentStep(c)
    check(s.kind === 'MACHINE_RUN' && running(s) && s.machine && s.start !== null && at >= s.start, 'INVALID_STEP')
    if (i.incident === 'MONITOR') {
      check(s.employee && s.employee === i.employeeId, 'INVALID_HANDOFF')
      stop(s, at, 'MONITOR')
      actual(s, 'MONITOR_GAP', clock)
      this.record(c, 'MONITOR', s.employee)
      s.employee = null
      delete t.notes.resume
      return
    }
    check(i.machineId === s.machine, 'RESOURCE_CONFLICT')
    const m = roster.machines.find((x) => x.id === s.machine)
    check(m, 'RESOURCE_CONFLICT')
    if (m.admin === 'ACTIVE') {
      await d.actions.markFault(tx, 'machines', m.id, m.version)
      this.record(c, 'MACHINE', m.id)
    } else check(i.kind === 'SWAP' && m.admin === 'MAINTENANCE', 'RESOURCE_CONFLICT')
    pauseMachine(s, clock)
    delete t.notes.resume
    if (i.kind === 'SWAP') this.replace(c, s, t.bed)
  }

  private record(c: Context, kind: string, resource: string) {
    c.t.notes.incidents ??= []
    c.t.notes.incidents.push({ id: c.clock.uid(), kind, resource, at: c.clock.at })
  }

  private replace(c: Context, s: Step, bed: string) {
    const { t, clock, input: i } = c
    const replacement = c.roster.machines.find((m) => m.id === i.replacementId)
    check(
      replacement?.admin === 'ACTIVE' &&
        replacement.id !== s.machine &&
        replacement.location === bed &&
        replacement.device === s.device,
      'RESOURCE_CONFLICT'
    )
    const group = t.steps.filter((p) => p.execution === s.execution && (running(p) || p.status === 'PLANNED'))
    const until = clock.now + group.reduce((n, x) => n + x.due - x.planned, 0)
    free(c, 'MACHINE', replacement.id, until)
    if (running(s)) {
      release(
        open(t).find((h) => h.kind === 'MACHINE' && h.resource === s.machine),
        clock
      )
      begin(c, 'MACHINE', replacement.id, s.id)
      const pause = s.segments.find((x) => x.kind === 'PAUSE' && x.end === null)
      check(pause && pause.start <= clock.at, 'INVALID_STEP')
      if (pause.start < clock.at) {
        stop(s, clock.at, 'PAUSE')
        s.machine = replacement.id
        actual(s, 'PAUSE', clock)
      }
    }
    for (const step of group) {
      step.machine = replacement.id
      const old = t.ranges.find(
        (h) => h.kind === 'MACHINE' && h.phase === 'PLANNED' && h.step === step.id && !h.released
      )
      if (old) {
        check(
          !c.holds.some((h) => h.id === replacement.id && h.kind === 'MACHINE' && overlaps(h, old)),
          'RESOURCE_CONFLICT'
        )
        old.released = true
        t.ranges.push({ ...old, id: clock.uid(), resource: replacement.id, released: false })
      }
    }
  }
}
