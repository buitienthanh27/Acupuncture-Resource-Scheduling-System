import type { FlowActor, WorkflowChange } from '../../contracts/clinical-flow.js'
import type { FlowVisit, WebClinic } from '../../ports/clinical/flow.js'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { Identity } from '../../ports/clinical/intake.js'
import type { ExecutionStore } from '../../ports/clinical/execution.js'
import type { WriteDependencies } from '../scheduling/commit.js'
import type { ResourceActions } from '../../contracts/resources.js'
import { requireFact as check } from '../../../domain/clinical/intake.js'
import { lastDirect, mayRecheckOverrun, running, type Step } from '../../../domain/clinical/execution.js'
import { assertPhase, covers, assertApprover } from '../../../domain/clinical/web-flow.js'
import { ExecuteTreatment, type Command } from './execution.js'
import { PlanRemainder } from './remainder.js'

type Input = Extract<WorkflowChange, { sessionVersion: number }>

// A handoff starts a new interval for the actual performer, even on the same step.
export function proxyAfter(actor: FlowActor, step: Step, steps: readonly Step[]) {
  if (
    !actor.mayConfirmForOther ||
    !['DISPATCH', 'GUIDE'].includes(actor.position) ||
    step.status !== 'IN_PROGRESS' ||
    !step.employee ||
    actor.employeeId === step.employee ||
    step.start === null ||
    (step.kind === 'MACHINE_RUN' && steps.some((other) => other.kind === 'DIRECT' && running(other)))
  )
    return null
  return Math.max(
    step.start,
    ...step.segments.filter((segment) => segment.end === null).map((segment) => segment.start)
  )
}

export class PerformWebStep {
  constructor(
    private readonly deps: WriteDependencies,
    private readonly store: ExecutionStore,
    private readonly web: WebClinic,
    private readonly actions: ResourceActions<Tx>
  ) {}
  async execute(tx: Tx, actor: FlowActor, user: Identity, v: FlowVisit, input: Input) {
    const proxy = input.action === 'PROXY_COMPLETE' ? input : null
    const operator = proxy ? proxy.employeeId : actor.employeeId
    check(v.sessionId && v.bedId, 'WORK_NOT_FOUND')
    const t = await this.store.load(tx, v.sessionId, true)
    const { orders } = this.deps
    const now = (await orders.windows.current(tx, true)).now
    check(v.visitId === t.visit && v.bedId === t.bed && t.version === input.sessionVersion, 'STALE_REVISION')
    if (input.action === 'REPORT_ISSUE' || input.action === 'ACK_ISSUE') {
      const issues = await this.web.store.issues(tx, t.id)
      if (input.action === 'REPORT_ISSUE') {
        const step = t.steps.find((s) => s.id === input.stepId)
        check(
          actor.position === 'TECHNICIAN' &&
            operator &&
            step &&
            step.employee === operator &&
            ['PLANNED', 'IN_PROGRESS', 'PAUSED'].includes(step.status) &&
            ['RESERVED', 'IN_PROGRESS'].includes(t.status),
          'WORK_NOT_FOUND'
        )
        check(
          input.reason.trim() && !issues.some((i) => i.stepId === step.id && i.category === input.category && !i.ackAt),
          'RECHECK_REQUIRED'
        )
        issues.push({
          id: orders.uid(),
          stepId: step.id,
          category: input.category,
          employee: operator,
          at: now,
          reason: input.reason.trim()
        })
      } else {
        const issue = issues.find((i) => i.id === input.issueId)
        check(actor.position === 'DISPATCH' && issue && !issue.ackAt, 'WORK_NOT_FOUND')
        issue.ackAt = now
        issue.ackBy = actor.accountId
      }
      await this.web.store.saveIssues(tx, t.id, t.version, issues)
      return { value: { reported: input.action === 'REPORT_ISSUE' } }
    }
    const use = new ExecuteTreatment({
      ...this.deps,
      doctorIds: (tx) => this.web.clinicians(tx, 'DOCTOR'),
      store: this.store,
      actions: this.actions,
      async invalidateDaily() {
        throw new Error('Unexpected correction in phase confirmation')
      }
    })
    const perform = (kind: Command['kind'], options: Partial<Command> = {}, version = t.version) =>
      use.execute(
        {
          ...user,
          key: orders.uid(),
          reason:
            'reason' in input
              ? input.reason
              : input.action === 'COMPLETE_STEP' && input.earlyReason
                ? input.earlyReason
                : user.reason
        },
        {
          ...(proxy ? { effectiveAt: proxy.effectiveAt, source: proxy.source } : {}),
          kind,
          sessionId: t.id,
          visitId: v.visitId,
          bedId: t.bed,
          expectedSessionVersion: version,
          ...(operator ? { employeeId: operator } : {}),
          ...options
        }
      )
    if (input.action === 'SUPPLEMENT') {
      check(
        actor.position === 'DOCTOR' && operator && v.signerId === actor.accountId && v.state === 'IN_TREATMENT',
        'WORK_NOT_FOUND'
      )
      check(input.orderVersion === t.orderVersion, 'STALE_REVISION')
      return perform('SUPPLEMENT', {
        orderVersion: input.orderVersion,
        appendVersionIds: input.appendVersionIds,
        source: input.source
      })
    }
    if (input.action === 'ASSIGN_REMAINDER') {
      check(actor.position === 'DISPATCH', 'FORBIDDEN')
      return new PlanRemainder(this.deps, this.web).confirm(tx, v, t, actor.accountId, input, this.store)
    }
    if (input.action === 'CLEAN_OLD') {
      check(
        actor.position === 'TECHNICIAN' &&
          operator &&
          t.beds.some((b) => b.id === input.reservationId && b.bed !== t.bed && b.cleaner === operator && !b.confirmed),
        'WORK_NOT_FOUND'
      )
      return perform('CONFIRM_OLD', { reservationId: input.reservationId })
    }
    if (input.action === 'INTERRUPT') {
      check(actor.position === 'DISPATCH' && actor.mayInterrupt && input.reason.trim(), 'FORBIDDEN')
      check(
        (t.status === 'IN_PROGRESS' && t.start !== null) ||
          (t.status === 'RESERVED' &&
            input.decision === 'PRESERVE' &&
            t.beds.some((b) => b.bed === t.bed && b.contact !== null && !b.confirmed)),
        'RECHECK_REQUIRED'
      )
      return perform('INTERRUPT', { decision: input.decision })
    }
    if (input.action === 'HANDOFF') {
      check(actor.position === 'DISPATCH' && input.reason.trim(), 'FORBIDDEN')
      const s = t.steps.find((p) => p.id === input.stepId)
      check(
        s?.employee && s.status === 'IN_PROGRESS' && s.start !== null && s.employee !== input.recipientId,
        'INVALID_HANDOFF'
      )
      const recipients = await this.web.clinicians(tx, 'TECHNICIAN')
      const hours = await this.web.availability(tx, v.windowKey)
      const { policy } = await orders.resources.configuration(tx)
      check(policy, 'POLICY_UNAVAILABLE')
      const end =
        Math.max(now + 1, s.start + s.due - s.planned) +
        (s.kind === 'MACHINE_RUN'
          ? 0
          : Math.max(
              policy.transition,
              t.steps.some((x) => x !== s && !['COMPLETED', 'SKIPPED'].includes(x.status))
                ? policy.between
                : policy.cleanup
            )) *
          60000
      check(
        recipients.includes(input.recipientId) &&
          hours.some((h) => h.id === input.recipientId && h.treat && covers(h, now, end)),
        'EMPLOYEE_UNAVAILABLE'
      )
      return perform('HANDOFF', { stepId: s.id, employeeId: s.employee, recipientId: input.recipientId })
    }
    check(operator, 'WORK_NOT_FOUND')
    if (input.action === 'BED_CONTACT') {
      check(actor.position === 'TECHNICIAN' && t.primary === operator, 'WORK_NOT_FOUND')
      return perform('CONTACT')
    }
    if (!('stepId' in input)) {
      const last = lastDirect(t.steps)
      const bed = t.beds.find((b) => b.bed === t.bed && !b.confirmed)
      check(
        t.status === 'AWAITING_CLEANUP' &&
          bed &&
          (bed.cleaner ?? last?.employee ?? (t.start === null ? t.primary : null)) === operator,
        'WORK_NOT_FOUND'
      )
      return input.action === 'VACATE' ? perform('VACATE', { startCleanup: true }) : perform('CONFIRM_CLEANUP')
    }
    const step = t.steps.find((p) => p.id === input.stepId)
    check(step, 'WORK_NOT_FOUND')
    const stepId = step.id
    if (input.action === 'APPROVE_RESUME') {
      assertApprover(
        actor.accountId,
        v.signerId,
        operator,
        step.employee,
        step.segments.map((s) => s.employeeId ?? null),
        actor.mayApproveResume
      )
      const { employee } = await orders.resources.readDuty(tx, operator)
      check(
        employee.canExamine && employee.employment === 'ACTIVE' && employee.duty === 'ON_DUTY' && !employee.pending,
        'EXAMINER_UNAVAILABLE'
      )
      return perform('APPROVE_RESUME', { stepId, pauseId: input.pauseId, source: input.source })
    }
    check(step.employee === operator, 'WORK_NOT_FOUND')
    if (input.action === 'RESUME_STEP') {
      check(
        t.notes.resume && t.notes.resume.employee !== operator && t.notes.resume.id === input.pauseId,
        'RECHECK_REQUIRED'
      )
      return perform('RESUME', { stepId, pauseId: input.pauseId })
    }
    if (proxy) {
      const earliest = proxyAfter(actor, step, t.steps)
      check(earliest !== null && proxy.effectiveAt >= earliest && proxy.effectiveAt <= now, 'INVALID_PROXY')
    }
    assertPhase(
      operator,
      step.employee,
      t.version,
      input.sessionVersion,
      step.status,
      input.action === 'PROXY_COMPLETE' ? 'COMPLETE_STEP' : input.action
    )
    if (input.action === 'PAUSE_STEP') return perform('PAUSE', { stepId })
    if (input.action === 'START_STEP') {
      check(v.measured, 'MEASUREMENT_REQUIRED')
      check(!(await this.web.store.awaitingGuidance(tx, [v.visitId])).length, 'GUIDANCE_REQUIRED')
      if (!t.start) check(!(await this.web.store.usedToday(tx, v.patientId, now)), 'DAY_LIMIT_REVIEW')
      const hours = await this.web.availability(tx, v.windowKey)
      const { policy } = await orders.resources.configuration(tx)
      check(policy, 'POLICY_UNAVAILABLE')
      const i = t.steps.indexOf(step)
      const next = t.steps.slice(i + 1).find((s) => s.status !== 'SKIPPED' && s.status !== 'COMPLETED')
      const run =
        step.kind === 'DIRECT' ? t.steps.find((x) => x.kind === 'MACHINE_RUN' && x.status === 'IN_PROGRESS') : undefined
      if (run) {
        const close = t.steps.find((x) => x.kind === 'CLOSEOUT' && x.execution === run.execution)
        check(run.start !== null && close, 'INVALID_STEP')
        const end = run.start + run.due - run.planned
        const release =
          end + close.due - close.planned + Math.max(next ? policy.between : policy.cleanup, policy.transition) * 60000
        check(
          hours.some((h) => h.id === run.employee && h.treat && covers(h, now, end)) &&
            hours.some((h) => h.id === close.employee && h.treat && covers(h, end, release)),
          'EMPLOYEE_UNAVAILABLE'
        )
      }
      const buffer = run
        ? Math.max(policy.between, policy.transition)
        : next
          ? step.execution === next.execution
            ? 0
            : policy.between
          : policy.cleanup
      check(
        hours.some(
          (h) =>
            h.id === operator &&
            h.treat &&
            covers(
              h,
              now,
              now +
                step.due -
                step.planned +
                Math.max(buffer, step.kind === 'MACHINE_RUN' ? 0 : policy.transition) * 60000
            )
        ),
        'EMPLOYEE_UNAVAILABLE'
      )
      if (input.recheck) check(mayRecheckOverrun(t, step), 'RECHECK_REQUIRED')
      return perform('START', { stepId, ...(input.recheck ? { revalidate: true } : {}) })
    }
    const early = step.start !== null && (proxy?.effectiveAt ?? now) < step.start + step.due - step.planned
    if (early && !proxy) check(input.action === 'COMPLETE_STEP' && input.earlyReason?.trim(), 'EARLY_COMPLETION_REASON')
    let saved = await perform('COMPLETE', { stepId })
    // Only the final step can finish a visit. Contact and cleaning are separate facts.
    if (!t.notes.awaitingPlan && !t.steps.some((p) => p.id !== stepId && !['COMPLETED', 'SKIPPED'].includes(p.status)))
      saved = await perform('FINISH', {}, t.version + 1)
    return { ...saved, value: { ...(saved.value as Record<string, unknown>), early } }
  }
}
