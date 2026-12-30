import { DomainError } from '../../../domain/shared/domain-error.js'
import { participation, byExecution, staffContributions, dailyActivity } from '../../../domain/reporting/daily.js'
import type { ReportDependencies } from '../../ports/reporting.js'
import type { DailyFilter, ExecutionParticipant } from '../../contracts/reporting.js'

const dateFormat = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' })
export async function executionRows(
  d: ReportDependencies,
  tx: Parameters<ReportDependencies['access']>[0],
  people: ExecutionParticipant[]
) {
  const methods = new Map((await d.resources.historyOptions(tx)).methods.map((m) => [m.id, m]))
  const employees = new Map((await d.resources.roster(tx)).employees.map((e) => [e.id, e]))
  const rows = byExecution(
    people.map((p) => {
      const method = methods.get(p.versionId),
        employee = employees.get(p.employeeId)
      if (!employee || !method || method.procedureId !== p.procedureId) throw new DomainError('INVALID_REPORT_SOURCE')
      return {
        courseId: p.courseId,
        visitId: p.visitId,
        reportDate: dateFormat.format(p.finishedAt),
        patientCode: p.patientCode,
        patientName: p.patientName,
        employeeCode: employee.code,
        employeeName: employee.name,
        methodCode: method.code,
        methodName: method.name,
        diagnosisCode: p.diagnosisCode,
        diagnosisName: p.diagnosisName,
        periods: p.parts,
        ...participation(p.parts, p.isBackfill),
        sessionId: p.sessionId,
        procedureExecutionId: p.procedureExecutionId,
        executionStatus: p.executionStatus,
        isBackfill: p.isBackfill
      }
    })
  )
  return { rows, employees, methods }
}

const permission = 'reports:daily-execution:export'
async function snapshot(
  d: ReportDependencies,
  actor: string,
  filter: DailyFilter,
  signal: AbortSignal,
  preview = false
) {
  signal.throwIfAborted()
  return d.read(async (tx) => {
    const { sessionId } = await d.access(tx, actor, permission, false)
    const { revision, epoch, now } = await d.state(tx, false)
    const correctionRevision = await d.corrections(tx, filter.date)
    const people = await d.clinical.participants(tx, filter, d.limit)
    const limited = new Set(people.map((p) => p.sessionId + '/' + p.procedureExecutionId)).size > d.limit
    if (limited && !preview) throw new DomainError('EXPORT_LIMIT_EXCEEDED')
    signal.throwIfAborted()
    const { rows, employees, methods } = await executionRows(d, tx, limited ? [] : people)
    const distinctExecutions = rows.length
    const options = preview
      ? {
          limited,
          ...(!limited && {
            contributions: staffContributions(people, filter.employeeId),
            activity: dailyActivity(filter.date, people)
          }),
          ongoing: await d.clinical.ongoing(tx, filter),
          employees: [...employees.values()].map((e) => ({ id: e.id, label: e.name + ' · ' + e.code })),
          procedures: [
            ...new Map(
              [...methods.values()].filter((m) => m.procedureId).map((m) => [m.procedureId, m.name + ' · ' + m.code])
            )
          ].map(([id, label]) => ({ id, label }))
        }
      : undefined
    return {
      sessionId,
      epoch,
      correctionRevision,
      options,
      snapshot: { filter, revision, generatedAt: now, rows, distinctExecutions }
    }
  })
}
export class PreviewDailyTreatment {
  constructor(private readonly d: ReportDependencies) {}
  async execute(actor: string, filter: DailyFilter, signal: AbortSignal, page: number) {
    const { snapshot: data, options } = await snapshot(this.d, actor, filter, signal, true)
    signal.throwIfAborted()
    const pageSize = 50
    if (options?.limited)
      return { filter, revision: data.revision, generatedAt: data.generatedAt, ...options, page, pageSize, rows: [] }
    // The export includes interruptions. Count completed executions before pagination.
    const completed = data.rows.filter((row) => row.executionStatus === 'COMPLETED')
    return {
      ...data,
      ...options,
      rowCount: data.rows.length,
      patients: new Set(data.rows.map((r) => r.patientCode)).size,
      completedPatients: new Set(completed.map((row) => row.patientCode)).size,
      completedExecutions: completed.length,
      rows: data.rows.slice((page - 1) * pageSize, page * pageSize),
      page,
      pageSize
    }
  }
}
export class ExportDailyTreatmentExcel {
  constructor(private readonly d: ReportDependencies) {}
  async execute(actor: string, filter: DailyFilter, signal: AbortSignal) {
    const d = this.d
    const result = await snapshot(d, actor, filter, signal)
    signal.throwIfAborted()
    // Compression and hashing run outside both the snapshot and the write lock.
    const bytes = await d.writer.write(result.snapshot, signal)
    signal.throwIfAborted()
    const sha256 = d.sha256(bytes),
      exportId = d.id()
    await d.uow.run(async (tx) => {
      const state = await d.state(tx, true)
      const { sessionId } = await d.access(tx, actor, permission, true)
      if (state.epoch !== result.epoch || sessionId !== result.sessionId) throw new DomainError('UNAUTHENTICATED')
      if ((await d.corrections(tx, filter.date)) !== result.correctionRevision) throw new DomainError('STALE_REVISION')
      signal.throwIfAborted()
      await d.record(tx, {
        actor,
        event: 'DAILY_EXPORT_ISSUED',
        reason: 'Xuất Excel thực hiện ngày',
        at: state.now,
        entityType: 'DAILY_EXPORT',
        entity: filter.date,
        before: null,
        after: {
          exportId,
          sessionId,
          epoch: state.epoch,
          day: filter.date,
          employeeId: filter.employeeId,
          procedureId: filter.procedureId,
          revision: result.snapshot.revision,
          correctionRevision: result.correctionRevision,
          rowCount: result.snapshot.rows.length,
          sha256
        }
      })
      signal.throwIfAborted()
    })
    return { exportId, bytes }
  }
}
