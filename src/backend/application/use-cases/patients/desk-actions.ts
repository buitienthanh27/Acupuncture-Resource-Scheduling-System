import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { requireFact, waitingChange, type Course, type Visit } from '../../../domain/clinical/intake.js'
import type { Authorization, Identity } from '../../ports/clinical/intake.js'
import type { DeskDependencies, DeskStore } from '../../ports/clinical/desk.js'

export interface Target {
  patientId: string
  courseId: string
  courseVersion: number
}
export interface VisitTarget extends Target {
  visitId: string
  version: number
}
interface Entry {
  tx: Tx
  repo: DeskStore
  course: Course
  visit: Visit | null
}
type State = Awaited<ReturnType<DeskDependencies['windows']['current']>>
type Output = { version: number; status: string; [key: string]: unknown }
type Save = (state: State) => Promise<Output>
type Access = Parameters<Authorization['require']>[2]

export async function execute(
  d: DeskDependencies,
  user: Identity,
  input: Target,
  operation: string,
  permission: Access,
  prepare: (entry: Entry) => Promise<Save>
) {
  requireFact(user.actor && user.reason.trim() && user.key, 'INVALID_COMMAND')
  const action = { ...user, operation, payload: input }
  const result = await d.uow.run(async (tx) => {
    await d.security.require(tx, user.actor, permission)
    const initial = await d.windows.current(tx, false)
    requireFact(!initial.recovery && initial.epoch === user.epoch, 'RECOVERY_REQUIRED')
    const replay = await d.security.claim(tx, action)
    if (replay) return { receipt: replay, changed: false }
    const patient = await d.patients.forTransaction(tx).get(input.patientId, true)
    requireFact(patient?.active, 'PATIENT_UNAVAILABLE')
    const visits = d.visits.forTransaction(tx)
    const course = await visits.openCourse(patient.id)
    requireFact(course && input.courseId === course.id && input.courseVersion === course.version, 'STALE_REVISION')
    const visit = await visits.active(patient.id)
    const save = await prepare({ tx, repo: d.desk.forTransaction(tx), course, visit })
    const state = await d.windows.current(tx, true)
    requireFact(!state.recovery && state.epoch === user.epoch, 'RECOVERY_REQUIRED')
    requireFact(state.configVersion === user.expectedConfigVersion, 'STALE_REVISION')
    await d.security.require(tx, user.actor, permission)
    const value = await save(state)
    const receipt = { value, pending: false, ...(await d.revisions.advance(tx, user.actor)) }
    await d.security.record(tx, {
      event: operation,
      actor: user.actor,
      at: state.now,
      reason: user.reason,
      entityType: visit ? 'visit' : 'course',
      entity: visit?.id ?? course.id,
      before: { version: visit?.version ?? course.version, status: visit?.state ?? course.status },
      after: value
    })
    await d.security.remember(tx, action, receipt)
    return { receipt, changed: true }
  })
  if (result.changed) {
    try {
      d.publish({ operation, epoch: user.epoch, revision: result.receipt.revision })
    } catch {
      d.notifyFailure()
    }
  }
  return result.receipt
}

export function current(input: VisitTarget, visit: Visit | null) {
  requireFact(
    visit && visit.id === input.visitId && visit.courseId === input.courseId && visit.version === input.version,
    'STALE_REVISION'
  )
  return visit
}
export const status = (v: Visit) => ({ visitId: v.id, courseId: v.courseId, status: v.state, version: v.version })

export interface UnusedBed {
  sessionId: string
  bedId: string
  unused: true
}
export class ReleaseWaitingBed {
  constructor(private readonly d: DeskDependencies) {}
  execute(user: Identity, input: VisitTarget & UnusedBed & { action: 'ABSENT' | 'DEFER' | 'CANCEL' }) {
    return execute(this.d, user, input, 'UNUSED_BED_' + input.action, 'queue:presence', async ({ tx, repo, visit }) => {
      const v = current(input, visit)
      requireFact(input.unused && v.state === 'ALLOCATED', 'BED_USE_UNVERIFIED')
      await repo.lockUnused(v.id, input.sessionId, input.bedId)
      const resources = await this.d.resources.lockAndRead(tx, { employees: [], beds: [input.bedId], machines: [] })
      const bed = resources.beds.find((b) => b.id === input.bedId)
      requireFact(bed?.state === 'RESERVED' && bed.kind === 'TREATMENT_BED', 'BED_USE_UNVERIFIED')
      return async (state) => {
        if (input.action !== 'ABSENT') await this.d.security.require(tx, user.actor, 'visits:cancel')
        const next = waitingChange(v, input.action, state.windowKey ?? '', user.reason, true)
        await repo.releaseUnused(input.sessionId, user.actor, state.now)
        await this.d.resources.applyBedState(tx, bed.id, bed.version, 'READY')
        if (input.action === 'ABSENT') await repo.changePresence(next.visit)
        else await this.d.visits.forTransaction(tx).leave(next.visit, false)
        return { ...status(next.visit), at: state.now, bedId: bed.id }
      }
    })
  }
}

export class ConfirmPresence {
  constructor(private readonly d: DeskDependencies) {}
  execute(user: Identity, input: VisitTarget, action: 'ABSENT' | 'RETURN') {
    return execute(this.d, user, input, 'WAITING_' + action, 'queue:presence', async ({ repo, visit }) => {
      const v = current(input, visit)
      return async (state) => {
        requireFact(state.windowKey, 'OUTSIDE_WINDOW')
        const next = waitingChange(v, action, state.windowKey, user.reason, false)
        await repo.changePresence(next.visit)
        return status(next.visit)
      }
    })
  }
}
