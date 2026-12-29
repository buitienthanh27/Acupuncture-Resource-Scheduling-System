import { SearchPatient } from './patients.js'
import type { ImportDependencies } from '../../ports/clinical/history-import.js'
import type { Identity } from '../../ports/clinical/intake.js'
import { requireFact } from '../../../domain/clinical/intake.js'
import { ConfirmTreatmentHistory, PreviewTreatmentHistory, type Decision, type ImportFile } from './history-import.js'

interface PaperVisit {
  patientId: string
  courseId: string
  reference: string
  diagnosis: string
  sourceRef: string
  originalConfirmer: string
  outcome: string
  items: { method: string; start: string; end: string; outcome: string; people: { code: string; role: string }[] }[]
}

function local(value: string) {
  const [date, hour] = value.split('T')
  return date!.split('-').reverse().join('/') + ' ' + hour
}

// A single paper visit follows the same clinical checks, mapping proof and writer as historical imports.
export class RecordRetroactiveSession {
  constructor(private readonly d: ImportDependencies) {}
  async search(actor: string, query: string) {
    const matches = await new SearchPatient(this.d).execute(actor, query)
    return matches.map(({ id, internalCode, displayName, birthYear, phoneTail, active }) => ({
      id,
      internalCode,
      displayName,
      birthYear,
      phoneTail,
      active
    }))
  }
  async options(actor: string, patientId: string) {
    const d = this.d
    return d.uow.run(async (tx) => {
      await d.security.require(tx, actor, 'backfill:write')
      const state = await d.windows.current(tx, false)
      requireFact(!state.recovery, 'RECOVERY_REQUIRED')
      const patient = await d.patients.forTransaction(tx).get(patientId, false)
      requireFact(patient?.active, 'PATIENT_UNAVAILABLE')
      const history = await d.history.inspect(tx, patient.internalCode, false)
      const catalog = await d.resources.historyOptions(tx)
      const { employees } = await d.resources.roster(tx)
      return {
        code: patient.internalCode,
        name: patient.displayName,
        courses: history.courses
          .filter((c) => c.packageId && c.total && ['ACTIVE', 'COMPLETED'].includes(c.status))
          .map((c) => ({ id: c.id, number: c.number, total: c.total, completed: c.completed, status: c.status })),
        methods: catalog.methods.map(({ code, name, version, status }) => ({ code, name, version, status })),
        diagnoses: catalog.diagnoses.map(({ code, name, version, status }) => ({ code, name, version, status })),
        employees: employees.map(({ code, name, employment }) => ({ code, name, employment }))
      }
    })
  }
  async execute(actor: string, visit: PaperVisit, command?: { user: Identity; decision: Decision; verify: boolean }) {
    const d = this.d
    const file: ImportFile = await d.uow.run(async (tx) => {
      await d.security.require(tx, actor, 'backfill:write')
      const p = await d.patients.forTransaction(tx).get(visit.patientId, false)
      requireFact(p?.active, 'PATIENT_UNAVAILABLE')
      const target = await d.history.inspect(tx, p.internalCode, false)
      const course = target.courses.find((c) => c.id === visit.courseId)
      requireFact(course?.total && course.packageId, 'COURSE_CONFLICT')
      const rows = visit.items.flatMap((item, index) =>
        item.people.map((person) => ({
          line: index + 1,
          formula: false,
          cells: [
            'Phiếu dự phòng',
            p.internalCode,
            p.displayName,
            visit.courseId,
            course.total!,
            visit.reference,
            visit.outcome,
            String(index + 1),
            item.method,
            item.outcome,
            person.code,
            person.role,
            local(item.start),
            local(item.end),
            visit.diagnosis,
            visit.sourceRef
          ]
        }))
      )
      const paper = {
        code: p.internalCode,
        patientId: p.id,
        courseId: course.id,
        originalConfirmer: visit.originalConfirmer
      }
      return {
        paper,
        rows,
        auditDigest: d.digest(JSON.stringify(visit)),
        digest: d.digest(JSON.stringify({ paper, rows }))
      }
    })
    if (!command) return new PreviewTreatmentHistory(d).execute(actor, file, !d.position)
    requireFact(command.user.actor === actor, 'FORBIDDEN')
    return new ConfirmTreatmentHistory(d).execute(command.user, file, [command.decision], command.verify)
  }
}
