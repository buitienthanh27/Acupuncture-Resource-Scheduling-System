import { vi } from 'vitest'
import type { ReportDependencies } from '../src/backend/application/ports/reporting.js'
import type { ExecutionParticipant } from '../src/backend/application/contracts/reporting.js'
import type { TransactionContext } from '../src/backend/domain/shared/transaction-context.js'
import { ExportDailyTreatmentExcel } from '../src/backend/application/use-cases/reporting/daily-export.js'
import { DailyWorkbook } from '../src/backend/infrastructure/excel/daily-workbook.js'
const date = '2026-12-18'
const start = Date.parse(date + 'T00:00:00+07:00')
const part = { role: 'DIRECT', direct: true, start, end: start + 120000 }
const sample: ExecutionParticipant = {
  courseId: 'c',
  visitId: 'v',
  sessionId: 's',
  procedureExecutionId: 'e',
  procedureId: 'p',
  versionId: 'v',
  employeeId: 'a',
  patientCode: '=1+1',
  patientName: '+Nguyễn & Đào',
  diagnosisCode: '-D',
  diagnosisName: '@x',
  executionStatus: 'COMPLETED',
  finishedAt: part.end,
  isBackfill: false,
  parts: [part]
}
function prepare(rows = [sample]) {
  const tx = {} as TransactionContext
  const run: ReportDependencies['read'] = (work) => work(tx)
  const record = vi.fn(),
    access = vi.fn(async () => ({ sessionId: 'desk' }))
  const d: ReportDependencies = {
    read: run,
    uow: { run },
    record,
    access,
    limit: 1,
    issued: async () => null,
    trusted: () => false,
    state: async () => ({ revision: '1', epoch: 'epoch', now: start }),
    corrections: async () => '0',
    pending: async () => [],
    clinical: { ongoing: async () => 0, participants: async () => rows, overruns: async () => [] },
    resources: {
      historyOptions: async () => ({
        packages: [],
        diagnoses: [],
        methods: [
          {
            code: 'M',
            name: 'Bản cũ',
            version: 1,
            approvedAt: 0,
            endedAt: start,
            status: 'RETIRED',
            id: 'v',
            procedureId: 'p'
          },
          {
            code: 'M',
            name: 'Bản khác',
            version: 2,
            approvedAt: start,
            endedAt: null,
            status: 'ACTIVE',
            id: 'v2',
            procedureId: 'p'
          }
        ]
      }),
      roster: async () => ({
        beds: [],
        machines: [],
        employees: [
          {
            id: 'a',
            code: 'A',
            name: 'Nhân viên',
            version: 1,
            employment: 'INACTIVE',
            duty: 'OFF_DUTY',
            pending: null,
            monitorLimit: null,
            canTreat: false,
            canExamine: false,
            jobTitle: 'KTV'
          }
        ]
      })
    },
    writer: new DailyWorkbook(),
    sha256: () => 'hash',
    id: () => 'id'
  }
  const abort = new AbortController()
  const runExport = () => new ExportDailyTreatmentExcel(d).execute('actor', { date }, abort.signal)
  return { runExport, d, record, access, abort }
}

export { prepare, sample, date, part, start }
