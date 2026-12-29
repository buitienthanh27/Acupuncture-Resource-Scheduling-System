import { exam, requireFact } from '../../../domain/clinical/intake.js'
import type { Identity } from '../../ports/clinical/intake.js'
import type { DeskDependencies } from '../../ports/clinical/desk.js'
import { execute, current, status, type VisitTarget } from '../patients/desk-actions.js'

export class StartInitialExam {
  constructor(private readonly d: DeskDependencies) {}
  execute(user: Identity, input: VisitTarget & { examId: string; examDeskId: string; examinerId: string }) {
    const d = this.d
    return execute(d, user, input, 'EXAM_STARTED', 'exam:start', async ({ tx, repo, course, visit }) => {
      const v = exam(current(input, visit), 'START_EXAM', course.id)
      const { examDeskId, examinerId, examId } = input
      const resources = await d.resources.lockAndRead(tx, { employees: [examinerId], beds: [examDeskId], machines: [] })
      const desk = resources.beds.find((b) => b.id === examDeskId)
      const person = resources.employees.find((e) => e.id === examinerId)
      requireFact(desk?.admin === 'ACTIVE' && desk.kind === 'EXAM_DESK' && desk.state === 'READY', 'RESOURCE_CONFLICT')
      requireFact(
        person?.employment === 'ACTIVE' && person.canExamine && person.duty === 'ON_DUTY' && !person.pending,
        'EXAMINER_UNAVAILABLE'
      )
      return async (state) => {
        const { now, snapshot } = state
        requireFact(
          snapshot && v.windowKey === state.windowKey && now >= snapshot.start && now < snapshot.end,
          'OUTSIDE_WINDOW'
        )
        const { policy, version } = await d.resources.configuration(tx)
        requireFact(policy && version === state.configVersion, 'POLICY_UNAVAILABLE')
        const due = now + policy.exam * 60000
        const deskEnd = due + policy.cleanup * 60000,
          staffEnd = due + policy.transition * 60000
        requireFact(Math.max(deskEnd, staffEnd) <= snapshot.end, 'EXAM_TOO_LATE')
        const { load } = await d.resources.readDuty(tx, examinerId)
        requireFact(
          !load.actual &&
            !load.monitors &&
            !load.busy.some((b) => b.plannedExamId !== examId && b.start < staffEnd && (b.end === null || b.end > now)),
          'EXAMINER_UNAVAILABLE'
        )
        const holds = await repo.holds(now)
        requireFact(
          !holds.some(
            (h) =>
              h.plannedExamId !== examId &&
              ((h.id === examinerId && h.start < staffEnd) || (h.id === examDeskId && h.start < deskEnd))
          ),
          'RESOURCE_CONFLICT'
        )
        await repo.start(
          v,
          {
            examinerId,
            examDeskId,
            started: now,
            due,
            policyVersion: policy.version,
            staffBuffer: policy.transition,
            deskBuffer: policy.cleanup
          },
          examId
        )
        return { ...status(v), examinerId, examDeskId, policyVersion: policy.version, due }
      }
    })
  }
}

export class FinishExamPendingDetails {
  constructor(private readonly d: DeskDependencies) {}
  execute(user: Identity, input: VisitTarget & { examId: string; result: string }) {
    return execute(
      this.d,
      user,
      input,
      'EXAM_FINISHED_PENDING_ORDER',
      'exam:complete',
      async ({ tx, repo, visit, course }) => {
        const v = exam(current(input, visit), 'END_INCOMPLETE', course.id)
        const held = await repo.running(v)
        requireFact(held.id === input.examId && input.result.trim(), 'STALE_REVISION')
        await this.d.resources.lockAndRead(tx, { employees: [held.examinerId], beds: [held.examDeskId], machines: [] })
        return async (state) => {
          requireFact(state.now >= held.started, 'INVALID_CLOCK')
          await repo.finish(v, held, state.now, user.actor, input.result.trim())
          return { ...status(v), at: state.now, examinerId: held.examinerId, examDeskId: held.examDeskId }
        }
      }
    )
  }
}

export class RequireInitialExam {
  constructor(private readonly d: DeskDependencies) {}
  execute(user: Identity, input: VisitTarget) {
    return execute(
      this.d,
      user,
      input,
      'EXTERNAL_EXAM_REQUIRED',
      'order:verify',
      async ({ tx, repo, visit, course }) => {
        const v = exam(current(input, visit), 'REQUIRE_EXAM', course.id)
        requireFact(
          course.status === 'PENDING_INITIAL_EXAM' && (await this.d.visits.forTransaction(tx).needsExam(course.id)),
          'INVALID_EXAM_TRANSITION'
        )
        return async (state) => {
          requireFact(state.windowKey === v.windowKey, 'OUTSIDE_WINDOW')
          await repo.requireExam(v, this.d.uid(), user.actor, state.now, user.reason)
          return status(v)
        }
      }
    )
  }
}
