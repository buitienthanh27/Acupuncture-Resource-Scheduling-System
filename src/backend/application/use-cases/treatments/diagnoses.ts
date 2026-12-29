import type { OrderDependencies } from '../../ports/clinical/orders.js'
import type { Identity } from '../../ports/clinical/intake.js'
import { requireFact } from '../../../domain/clinical/intake.js'
import { confirmDiagnosis } from '../../../domain/clinical/history.js'

export class ReadPatientTimeline {
  constructor(private readonly d: OrderDependencies) {}
  execute(actor: string, patientId: string, kind: 'courses' | 'diagnoses' | 'recent') {
    const d = this.d
    return d.uow.run(async (tx) => {
      await d.security.require(tx, actor, 'patients:read')
      requireFact(await d.patients.forTransaction(tx).get(patientId, true), 'NOT_FOUND')
      requireFact(!(await d.windows.current(tx, false)).recovery, 'RECOVERY_REQUIRED')
      if (kind === 'recent') {
        const visits = await d.orders.recent(tx, patientId)
        const { employees } = await d.resources.roster(tx)
        const names = new Map(employees.map((e) => [e.id, e.name + ' · ' + e.code]))
        return visits.map(({ id, at, staff, methods, outcome, primary }) => ({
          id,
          at,
          outcome,
          methods,
          staff: [...new Set([primary, ...staff])].map((k) => names.get(k) ?? 'Cần đối chiếu nhân viên')
        }))
      }
      if (kind === 'courses') return d.orders.progress(tx, patientId)
      const records = await d.orders.diagnoses(tx, patientId)
      const { diagnoses } = await d.resources.historyOptions(tx)
      const codes = new Map(diagnoses.map((r) => [r.id, r]))
      return records.map(({ id, catalogId, effectiveFrom, effectiveTo, version, historical, supersedesId }) => {
        const record = codes.get(catalogId)
        requireFact(record, 'HISTORY_REVIEW')
        return {
          id,
          catalogId,
          effectiveFrom,
          effectiveTo,
          version,
          historical,
          supersedesId,
          code: record.code,
          name: record.name,
          catalogVersion: record.version
        }
      })
    })
  }
}

interface Input {
  patientId: string
  patientVersion: number
  diagnosisId: string
  employeeId: string
  source: string
  clinicalReason: string
  prior: { id: string; version: number } | null
}
export class ConfirmPatientDiagnosis {
  constructor(private readonly d: OrderDependencies) {}
  async execute(user: Identity, input: Input) {
    const d = this.d,
      operation = input.prior ? 'DIAGNOSIS_SUPERSEDED' : 'DIAGNOSIS_CONFIRMED'
    const action = { ...user, operation, payload: input }
    const { patientId, employeeId, prior } = input
    requireFact(user.key && user.reason.trim() && user.actor, 'INVALID_COMMAND')
    const result = await d.uow.run(async (tx) => {
      await d.security.require(tx, user.actor, 'diagnosis:confirm')
      const initial = await d.windows.current(tx, false)
      requireFact(!initial.recovery && initial.epoch === user.epoch, 'RECOVERY_REQUIRED')
      const replay = await d.security.claim(tx, action)
      if (replay) return { receipt: replay, changed: false }
      const patient = await d.patients.forTransaction(tx).get(patientId, true)
      requireFact(patient?.active && patient.version === input.patientVersion, 'STALE_REVISION')
      const current = (await d.orders.diagnoses(tx, patientId)).find((r) => r.effectiveTo === null)
      requireFact(current?.id === prior?.id && current?.version === prior?.version, 'STALE_REVISION')
      const staff = await d.resources.lockAndRead(tx, { employees: [employeeId], beds: [], machines: [] })
      requireFact(
        staff.employees.some((e) => e.id === employeeId && e.employment === 'ACTIVE' && e.canExamine),
        'EXAMINER_UNAVAILABLE'
      )
      const state = await d.windows.current(tx, true)
      requireFact(!state.recovery && state.epoch === user.epoch, 'RECOVERY_REQUIRED')
      requireFact(state.configVersion === user.expectedConfigVersion, 'STALE_REVISION')
      await d.security.require(tx, user.actor, 'diagnosis:confirm')
      const code = (await d.resources.treatmentOptions(tx)).diagnoses.find((c) => c.id === input.diagnosisId)
      requireFact(code && (await d.resources.activeDiagnosis(tx, code.id)), 'STALE_REVISION')
      const history =
        current && (await d.resources.historyOptions(tx)).diagnoses.find((c) => c.id === current.catalogId)
      requireFact(!current || history, 'HISTORY_REVIEW')
      const { confirmed } = confirmDiagnosis(
        current && history ? { ...current, code: history.code } : null,
        {
          id: d.uid(),
          patientId,
          catalogId: code.id,
          code: code.code,
          employeeId,
          actor: user.actor,
          source: input.source,
          reason: input.clinicalReason,
          effectiveFrom: state.now,
          effectiveTo: null
        },
        state.now
      )
      await d.orders.recordDiagnosis(tx, confirmed, confirmed.supersedesId)
      const value = { id: confirmed.id, version: 1, at: state.now, supersedesId: confirmed.supersedesId }
      const receipt = { value, pending: false, ...(await d.revisions.advance(tx, user.actor)) }
      await d.security.record(tx, {
        event: operation,
        entityType: 'patient',
        entity: patientId,
        actor: user.actor,
        at: state.now,
        reason: user.reason,
        before: prior,
        after: value
      })
      await d.security.remember(tx, action, receipt)
      return { receipt, changed: true }
    })
    if (result.changed)
      try {
        d.publish({ operation, epoch: user.epoch, revision: result.receipt.revision })
      } catch {
        d.notifyFailure()
      }
    return result.receipt
  }
}
