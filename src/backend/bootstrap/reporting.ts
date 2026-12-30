import { Discharges } from '../application/use-cases/reporting/discharges.js'
import { ConfirmDailySave } from '../application/use-cases/reporting/confirm-save.js'
import { createHash, createHmac, timingSafeEqual, randomUUID } from 'node:crypto'
import type { ReportDependencies } from '../application/ports/reporting.js'
import type { TransactionSecurity } from '../application/use-cases/identity/security.js'
import type { ResourcePorts } from '../application/use-cases/resources/read-catalog.js'
import { ExportDailyTreatmentExcel, PreviewDailyTreatment } from '../application/use-cases/reporting/daily-export.js'
import { PgReferrals } from '../infrastructure/repositories/clinical/referrals.js'
import { PgClinicalMetrics } from '../infrastructure/repositories/clinical/metrics.js'
import { PgCapacityHistory } from '../infrastructure/repositories/resources/capacity-history.js'
import { PgReportTimeline } from '../infrastructure/repositories/identity/report-timeline.js'
import { PgAuditReader } from '../infrastructure/repositories/identity/audit-reader.js'
import { GetOperationalKpis } from '../application/use-cases/reporting/operational-kpis.js'
import { GetAuditLog, GetCourseOverruns, GetPendingExports } from '../application/use-cases/reporting/lists.js'
import type { PgUnitOfWork } from '../infrastructure/database/pg-unit-of-work.js'
import { PgReadSnapshotRunner } from '../infrastructure/database/pg-read-snapshot.js'
import { PgTreatmentExecutionReader } from '../infrastructure/repositories/clinical/reporting.js'
import { PgExportLog } from '../infrastructure/repositories/identity/export-log.js'
import { ExportOperationalKpis } from '../application/use-cases/reporting/export-kpis.js'
import { DailyWorkbook, KpiWorkbook } from '../infrastructure/excel/daily-workbook.js'
import { reportsRouter } from '../presentation/routers/reports.js'

export function composeReports(
  uow: PgUnitOfWork,
  resources: ResourcePorts,
  security: TransactionSecurity,
  authenticate: () => Promise<string | null>,
  denied: (id: string) => Promise<void>,
  limit = 50000,
  launchKey?: string
) {
  const snapshots = new PgReadSnapshotRunner(uow)
  const log = new PgExportLog(uow.resolve)
  const clinical = new PgTreatmentExecutionReader(uow.resolve)
  const writer = new DailyWorkbook()
  const deps: ReportDependencies = {
    issued: (tx, id) => log.issued(tx, id),
    trusted({ exportId, sha256, proof }) {
      if (!launchKey || !/^[a-f0-9]{64}$/.test(proof)) return false
      const expected = createHmac('sha256', launchKey)
        .update('daily-save:' + exportId + ':' + sha256)
        .digest()
      return timingSafeEqual(expected, Buffer.from(proof, 'hex'))
    },
    uow,
    resources,
    limit,
    read: (work) => snapshots.run((ctx) => work(snapshots.transaction(ctx))),
    state: (tx, lock) => resources.current(tx, lock),
    clinical,
    access: security.reportAccess.bind(security),
    record: security.record.bind(security),
    corrections: (tx, day) => log.corrections(tx, day),
    pending: (tx) => log.pending(tx),
    writer,
    sha256: (bytes) => createHash('sha256').update(bytes).digest('hex'),
    id: randomUUID
  }
  const referrals = new PgReferrals(uow.resolve)
  const metrics = new GetOperationalKpis({
    ...deps,
    guidanceAssignments: (tx) => referrals.reportAssignments(tx),
    metrics: new PgClinicalMetrics(uow.resolve),
    capacity: new PgCapacityHistory(uow.resolve),
    timeline: new PgReportTimeline(uow.resolve)
  })
  return reportsRouter(
    {
      metrics,
      kpiFile: new ExportOperationalKpis(deps, metrics, new KpiWorkbook()),
      audit: new GetAuditLog(deps, new PgAuditReader(uow.resolve)),
      preview: new PreviewDailyTreatment(deps),
      daily: new ExportDailyTreatmentExcel(deps),
      saved: new ConfirmDailySave(deps),
      overruns: new GetCourseOverruns(deps),
      discharges: new Discharges(deps, clinical, writer),
      pending: new GetPendingExports(deps)
    },
    authenticate,
    denied
  )
}
