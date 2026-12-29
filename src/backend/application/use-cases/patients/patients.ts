import {
  duplicate,
  patientData,
  requireFact,
  searchKey,
  nextSession,
  type Patient,
  type PatientData
} from '../../../domain/clinical/intake.js'
import type { ClinicalScope, Identity, PatientDependencies } from '../../ports/clinical/intake.js'

export class SearchPatient {
  constructor(private readonly d: ClinicalScope) {}
  execute(actor: string, query: string) {
    const key = searchKey(query)
    requireFact(key && key.length <= 120, 'INVALID_SEARCH')
    return this.d.uow.run(async (tx) => {
      await this.d.security.require(tx, actor, 'patients:read')
      requireFact(!(await this.d.windows.current(tx, false)).recovery, 'RECOVERY_REQUIRED')
      const matches = await this.d.patients.forTransaction(tx).search(key)
      return matches.map(({ patient: p, course }) => ({
        id: p.id,
        internalCode: p.internalCode,
        displayName: p.displayName,
        birthYear: p.birthYear,
        needsBirthYear: !p.birthYear,
        phoneTail: p.phone?.slice(-4),
        active: p.active,
        version: p.version,
        historyReviewRequired: p.historyReviewRequired,
        course: course && {
          id: course.id,
          status: course.status,
          version: course.version,
          progress: course.status === 'ACTIVE' ? nextSession(course) : null
        }
      }))
    })
  }
}
export class ReadPatient {
  constructor(private readonly d: ClinicalScope) {}
  execute(actor: string, id: string) {
    return this.d.uow.run(async (tx) => {
      await this.d.security.require(tx, actor, 'patients:read')
      requireFact(!(await this.d.windows.current(tx, false)).recovery, 'RECOVERY_REQUIRED')
      const p = await this.d.patients.forTransaction(tx).get(id, false)
      requireFact(p, 'NOT_FOUND')
      return p
    })
  }
}

interface Target {
  id: string
  expectedVersion: number
}
type Compared = { id: string; version: number }
async function save(
  d: PatientDependencies,
  user: Identity,
  data: PatientData,
  target: Target | null,
  distinctFrom?: Compared[]
) {
  const operation = target ? 'PATIENT_UPDATED' : 'PATIENT_CREATED'
  requireFact(user.reason.trim() && user.key && user.actor, 'INVALID_COMMAND')
  const action = { ...user, operation, payload: { data, target, ...(distinctFrom && { distinctFrom }) } }
  const result = await d.uow.run(async (tx) => {
    const store = d.patients.forTransaction(tx)
    await d.security.require(tx, user.actor, 'intake:write')
    const initial = await d.windows.current(tx, false)
    requireFact(!initial.recovery && initial.epoch === user.epoch, 'RECOVERY_REQUIRED')
    const replay = await d.security.claim(tx, action)
    if (replay) return { receipt: replay, changed: false }
    const existing = target ? await store.get(target.id, true) : null
    if (target) {
      requireFact(existing, 'NOT_FOUND')
      requireFact(existing.version === target.expectedVersion, 'STALE_REVISION')
    }
    const clean = patientData(data)
    requireFact(!existing || existing.internalCode === clean.internalCode, 'IDENTITY_CONFLICT')
    const state = await d.windows.current(tx, true)
    requireFact(!state.recovery && state.epoch === user.epoch, 'RECOVERY_REQUIRED')
    requireFact(state.configVersion === user.expectedConfigVersion, 'STALE_REVISION')
    await d.security.require(tx, user.actor, 'intake:write')
    const reviewed = new Map(distinctFrom?.map((p) => [p.id, p.version]))
    for (const match of await store.candidates([clean])) {
      if (existing?.id === match.id) continue
      const conflict = duplicate(clean, match)
      if (conflict === 'REVIEW_DUPLICATE' && reviewed.get(match.id) === match.version) continue
      if (conflict) requireFact(false, conflict)
    }
    const patient: Patient = {
      ...clean,
      id: existing?.id ?? d.uid(),
      active: existing?.active ?? true,
      historyReviewRequired: existing?.historyReviewRequired ?? false,
      version: (existing?.version ?? 0) + 1
    }
    await store.save(patient, existing?.version ?? null)
    const value = { id: patient.id, version: patient.version }
    const receipt = { value, pending: false, ...(await d.revisions.advance(tx, user.actor)) }
    await d.security.record(tx, {
      actor: user.actor,
      reason: user.reason,
      event: operation,
      at: state.now,
      entityType: 'patient',
      entity: patient.id,
      before: existing ? { id: existing.id, version: existing.version } : null,
      after: distinctFrom?.length ? { ...value, distinctFrom } : value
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

export class CreatePatient {
  constructor(private readonly d: PatientDependencies) {}
  execute(user: Identity, data: PatientData, distinctFrom?: Compared[]) {
    return save(this.d, user, data, null, distinctFrom)
  }
}
export class UpdatePatient {
  constructor(private readonly d: PatientDependencies) {}
  execute(user: Identity, target: Target, data: PatientData) {
    return save(this.d, user, data, target)
  }
}
