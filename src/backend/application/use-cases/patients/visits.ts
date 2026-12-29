import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import {
  newVisit,
  nextSession,
  requireFact,
  requireIntake,
  waitingChange,
  type Course,
  type Visit
} from '../../../domain/clinical/intake.js'
import type { Identity, VisitDependencies, VisitStore } from '../../ports/clinical/intake.js'
import type { OperatingWindowPort } from '../../contracts/resources.js'

export interface CheckIn {
  patientId: string
  patientVersion: number
  present: true
  windowKey: string
  courseId: string | null
  courseVersion: number | null
  external: boolean
  deferredFrom?: string | undefined
}
export interface Leave {
  patientId: string
  visitId: string
  version: number
  action: 'DEFER' | 'CANCEL'
  confirmed: true
}
type Window = Awaited<ReturnType<OperatingWindowPort<Tx>['current']>>
type Save = (repo: VisitStore, course: Course | null, current: Visit | null, state: Window) => Promise<Visit>
function command(d: VisitDependencies, user: Identity, input: CheckIn | Leave, save: Save) {
  const operation = 'present' in input ? 'CHECK_IN' : input.action
  const permission = operation === 'CHECK_IN' ? 'intake:write' : 'visits:cancel'
  requireFact(user.actor && user.key && user.reason.trim(), 'INVALID_COMMAND')
  const action = { ...user, operation, payload: input }
  return d.uow
    .run(async (tx) => {
      await d.security.require(tx, user.actor, permission)
      const initial = await d.windows.current(tx, false)
      requireFact(!initial.recovery && initial.epoch === user.epoch, 'RECOVERY_REQUIRED')
      const replay = await d.security.claim(tx, action)
      if (replay) return { receipt: replay, changed: false }
      const patient = await d.patients.forTransaction(tx).get(input.patientId, true)
      requireFact(patient && (!('present' in input) || patient.active), 'PATIENT_UNAVAILABLE')
      if ('present' in input) requireFact(patient.version === input.patientVersion, 'STALE_REVISION')
      const repo = d.visits.forTransaction(tx)
      const course = await repo.openCourse(patient.id)
      const existing = await repo.active(patient.id)
      await d.security.require(tx, user.actor, permission)
      const state = await d.windows.current(tx, true)
      requireFact(!state.recovery && state.epoch === user.epoch, 'RECOVERY_REQUIRED')
      requireFact(state.configVersion === user.expectedConfigVersion, 'STALE_REVISION')
      const visit = await save(repo, course, existing, state)
      const value = {
        visitId: visit.id,
        courseId: visit.courseId,
        status: visit.state,
        version: visit.version,
        windowKey: visit.windowKey
      }
      const receipt = { value, pending: false, ...(await d.revisions.advance(tx, user.actor)) }
      await d.security.record(tx, {
        actor: user.actor,
        reason: user.reason,
        event: operation,
        at: state.now,
        entityType: 'visit',
        entity: visit.id,
        before: existing ? { status: existing.state, version: existing.version } : null,
        after: value
      })
      await d.security.remember(tx, action, receipt)
      return { receipt, changed: true }
    })
    .then(({ receipt, changed }) => {
      if (changed) {
        try {
          d.publish({ operation, epoch: user.epoch, revision: receipt.revision })
        } catch {
          d.notifyFailure()
        }
      }
      return receipt
    })
}

export class CheckInPatientVisit {
  constructor(private readonly d: VisitDependencies) {}
  execute(user: Identity, input: CheckIn) {
    return command(this.d, user, input, async (repo, open, current, state) => {
      requireFact(input.present, 'PRESENCE_REQUIRED')
      const { windowKey, now } = requireIntake(state)
      requireFact(windowKey === input.windowKey && state.snapshot?.key === windowKey, 'STALE_REVISION')
      requireFact(!current, 'ACTIVE_VISIT')
      requireFact(
        (open?.id ?? null) === input.courseId && (open?.version ?? null) === input.courseVersion,
        'STALE_REVISION'
      )
      const course: Course = open ?? {
        id: this.d.uid(),
        patientId: input.patientId,
        version: 1,
        status: 'PENDING_INITIAL_EXAM',
        total: null,
        completed: 0,
        packageId: null
      }
      const prior = input.deferredFrom ? await repo.deferred(input.patientId, input.deferredFrom) : null
      requireFact(!input.deferredFrom || prior, 'INVALID_DEFERRAL')
      const needsExam = course.status === 'PENDING_INITIAL_EXAM' && (!open || (await repo.needsExam(course.id)))
      // Only a clinical verification command may move a patient to QUEUED_FOR_BED.
      const initial = input.external ? 'PENDING_EXTERNAL' : needsExam ? 'WAITING_INITIAL_EXAM' : 'PENDING_ORDER_DETAILS'
      const v = newVisit(course, this.d.uid(), windowKey, now, initial, current, prior ?? undefined)
      if (!open) await repo.addCourse(course)
      const number = course.status === 'ACTIVE' ? nextSession(course).next : 1
      await repo.addVisit(
        v,
        number,
        user.actor,
        { ...state.snapshot, windowKey, epoch: state.epoch },
        initial === 'WAITING_INITIAL_EXAM' ? this.d.uid() : null
      )
      return v
    })
  }
}

export class CancelWaitingVisit {
  constructor(private readonly d: VisitDependencies) {}
  execute(user: Identity, input: Leave) {
    return command(this.d, user, input, async (repo, course, current) => {
      requireFact(
        input.confirmed &&
          current &&
          current.id === input.visitId &&
          current.version === input.version &&
          course?.id === current.courseId,
        'STALE_REVISION'
      )
      // An allocated bed must stay held until the reservation owner verifies and releases it.
      const { visit, cancelWaitingExam } = waitingChange(current, input.action, current.windowKey, user.reason, false)
      await repo.leave(visit, cancelWaitingExam)
      return visit
    })
  }
}
