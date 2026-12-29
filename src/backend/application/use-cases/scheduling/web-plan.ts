import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { WebClinic } from '../../ports/clinical/flow.js'
import type { Selection } from '../../ports/clinical/scheduling.js'
import type { WriteDependencies } from './commit.js'
import { readInputs } from './inputs.js'
import { cohort } from '../../../domain/scheduling/model.js'
import type { ManualRequest } from '../../contracts/clinical-flow.js'
import type { Inputs } from '../../ports/clinical/scheduling.js'
import { previewManual } from '../../../domain/scheduling/manual.js'
import { solve, staffingSummary } from '../../../domain/scheduling/solve.js'
import { gapFinder, shiftShortfall } from '../../../domain/scheduling/gaps.js'
import { requireFact as check } from '../../../domain/clinical/intake.js'
import { allocateGroup, lockQueue } from './commit.js'

type WebEligibility = Pick<WebClinic, 'availability' | 'clinicians'> & {
  store: Pick<WebClinic['store'], 'measured' | 'awaitingGuidance' | 'usedToday'>
}

// Apply the same web guards to recommendation, manual preview and both reads of the server loop.
export async function webInputs(web: WebEligibility, tx: Tx, inputs: Inputs) {
  const s = inputs.snapshot
  const queue = cohort(s)
  const confirmed = new Set(
    await web.store.measured(
      tx,
      queue.map((v) => v.id)
    )
  )
  const guiding = new Set(
    await web.store.awaitingGuidance(
      tx,
      queue.map((v) => v.id)
    )
  )
  for (const v of queue)
    if (
      v.guard === 'ELIGIBLE' &&
      (guiding.has(v.id) || !confirmed.has(v.id) || (await web.store.usedToday(tx, v.patient, s.asOf)))
    )
      v.guard = 'CLINICAL_HOLD'
  const linked = new Set(await web.clinicians(tx, 'TECHNICIAN'))
  const windows = new Map((await web.availability(tx, s.windowKey)).map((w) => [w.id, w]))
  const doctors = new Set(await web.clinicians(tx, 'DOCTOR'))
  s.employees = s.employees.filter((e) => {
    const w = windows.get(e.id)
    if (!w) return false
    e.canTreat = e.canTreat && linked.has(e.id) && w.treat
    // A physician may decline new examinations and still perform an assigned treatment.
    e.canExamine = e.canExamine && doctors.has(e.id)
    e.acceptsExam = w.exam
    if (w.start !== null && w.end !== null) e.hours = { start: w.start, end: w.end }
    return e.canTreat || (e.canExamine && e.acceptsExam)
  })
  return inputs
}

export class WebPlan {
  constructor(
    private readonly d: WriteDependencies,
    private readonly web: WebEligibility
  ) {}
  async preview(tx: Tx, manual?: ManualRequest) {
    const { snapshot: s, programs, categoryNotices } = await webInputs(this.web, tx, await readInputs(this.d, tx))
    const queue = cohort(s)
    if (manual) check(manual.revision === s.revision, 'STALE_REVISION')
    const chosen = manual && previewManual(s, manual.choice)
    if (chosen) {
      check(!chosen.earlier.length, 'PRIORITY_CONFLICT')
      const parts = chosen.result.schedule[0]!.parts
      const { monitor, closer, employee } = manual!.choice
      check(
        (!monitor || parts.some((p) => p.kind === 'MACHINE_RUN' && p.employee === monitor)) &&
          (!closer || parts.some((p) => p.kind === 'CLOSEOUT' && p.employee === closer)) &&
          (!employee || parts.some((p) => ['DIRECT', 'SETUP_DIRECT'].includes(p.kind) && p.employee === employee)),
        'RESOURCE_CONFLICT'
      )
    }
    const gaps = gapFinder(s, programs)
    const result = chosen?.result ?? solve(s, s.shiftEnd, undefined, false, gaps.score)
    const gap =
      !manual &&
      result.termination === 'BEST_FOUND' &&
      result.schedule.length + result.skipped.length === queue.length &&
      !result.skipped.some((x) => x.reason === 'WAIT_REVIEW')
        ? gaps.find(result.schedule, true)
        : null
    const skipped = result.skipped.map((x) => {
      const visit = queue.find((v) => v.id === x.visit)
      if (x.reason !== 'NO_SLOT' || !visit) return x
      if (visit.items.some((i) => i.device && !s.machines.some((m) => m.device === i.device && m.admin === 'ACTIVE')))
        return { ...x, reason: 'MISSING_DEVICE' }
      if (visit.items.some((i) => i.steps.some((step) => step.requiresDoctor))) return { ...x, reason: 'DOCTOR_NEEDED' }
      return x
    })
    const shortfalls = skipped.flatMap((x) => {
      const visit = queue.find((v) => v.id === x.visit)
      if (x.reason !== 'NO_SLOT' || !visit || visit.needsExam || visit.runWithDirect) return []
      const shortage = shiftShortfall(s, visit)
      return shortage ? [{ visit: x.visit, ...shortage }] : []
    })
    const immediate = result.schedule.filter((p) => p.start === s.asOf)
    const selection: Selection = {
      revision: s.revision,
      windowKey: s.windowKey,
      mode: s.mode,
      asOf: s.asOf,
      source: manual ? 'MANUAL_OVERRIDE' : 'RECOMMENDED_APPROVED',
      expected: queue.map((v) => ({
        visit: v.id,
        version: v.version,
        courseVersion: v.courseVersion,
        orderId: v.orderId,
        orderVersion: v.orderVersion
      })),
      schedule: immediate,
      exceptions: []
    }
    const pins = manual?.choice
    const proposal = this.d.orders.digest(
      JSON.stringify([
        s.epoch,
        s.configVersion,
        s.revision,
        s.windowKey,
        s.mode,
        selection.source,
        selection.expected,
        pins ? [pins.visit, pins.bed, pins.employee, pins.machine, pins.mover, pins.monitor, pins.closer] : null,
        immediate.map((p) => [
          p.visit,
          p.bed,
          p.parts.map((x) => [x.kind, x.item, x.employee, x.equipment, x.start - s.asOf, x.busyUntil - s.asOf])
        ])
      ])
    )
    const options = queue
      .filter((v) => v.guard === 'ELIGIBLE' && (v.waitUntil ?? 0) <= s.asOf)
      .map((v) => ({
        visit: v.id,
        doctor: v.items.some((i) => i.steps.some((step) => step.requiresDoctor)),
        machines: s.machines
          .filter((m) => m.admin === 'ACTIVE' && v.items.some((i) => i.device === m.device))
          .map((m) => m.id),
        machineRequired: v.items.some((i) => !!i.device),
        monitor: v.items.some((i) => i.steps.some((step) => step.stepKind === 'MACHINE_RUN')),
        closer: v.items.some((i) => i.steps.some((step) => step.stepKind === 'CLOSEOUT' && step.allowCloseoutHandoff))
      }))
    const { preference, assignments } = staffingSummary(s, result.schedule)
    return {
      snapshot: s,
      selection,
      summary: {
        proposal,
        preference,
        assignments,
        mode: s.mode,
        autoPaused: s.autoResumeRequired,
        options,
        asOf: s.asOf,
        gap,
        shortfalls,
        revision: s.revision,
        immediate,
        skipped,
        categoryNotices,
        future: result.schedule.filter((p) => p.start > s.asOf),
        termination: result.termination
      }
    }
  }
  async mode(tx: Tx, revision: string, requested?: 'AUTO_ASSIGN' | 'RECOMMEND_ONLY') {
    const { snapshot: s } = await readInputs(this.d, tx)
    check(s.revision === revision && s.asOf < s.shiftEnd, 'STALE_REVISION')
    const before = { mode: s.mode, autoPaused: s.autoResumeRequired }
    if (requested) {
      check(s.mode !== requested, 'STALE_REVISION')
      await this.d.controls.setMode(tx, requested)
    } else {
      check(s.mode === 'AUTO_ASSIGN' && s.autoResumeRequired, 'STALE_REVISION')
      await this.d.controls.resume(tx)
    }
    return { before, mode: requested ?? s.mode, autoPaused: requested ? s.autoResumeRequired : false }
  }
  async commit(tx: Tx, actor: string, revision: string, proposal: string, manual?: ManualRequest & { reason: string }, singleVisit?: string) {
    const first = await this.preview(tx, manual)
    check(first.summary.revision === revision && first.summary.proposal === proposal, 'STALE_REVISION')
    check(first.selection.schedule.length, 'NO_IMMEDIATE_SLOT')
    await lockQueue(this.d, tx, { ...first.selection, operation: 'COMMIT' })
    const fresh = await this.preview(tx, manual)
    check(fresh.summary.revision === revision && fresh.summary.proposal === proposal, 'STALE_REVISION')
    if (singleVisit !== undefined) {
      const { schedule } = fresh.selection
      check(!manual && (fresh.snapshot.mode !== 'AUTO_ASSIGN' || fresh.snapshot.autoResumeRequired), 'FORBIDDEN')
      check(schedule.length > 1 && schedule.some((p) => p.visit === singleVisit), 'NOT_IMMEDIATE')
      // The solver emits in queue order. Omitting an earlier immediate placement would bypass that patient.
      const firstReady = schedule[0]!
      check(firstReady.visit === singleVisit, 'PRIORITY_CONFLICT')
      return allocateGroup(this.d, tx, {...fresh.selection, schedule: [firstReady]}, fresh.snapshot, actor, 'APPROVED_SINGLE_WEB_PLAN')
    }
    return allocateGroup(this.d, tx, fresh.selection, fresh.snapshot, actor, manual?.reason ?? 'APPROVED_WEB_PLAN')
  }
}
