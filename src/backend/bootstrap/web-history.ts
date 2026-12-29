import type { TransactionContext as Tx } from '../domain/shared/transaction-context.js'
import { RecordRetroactiveSession } from '../application/use-cases/patients/record-retroactive-session.js'
import type { ActivePosition } from '../domain/identity/positions.js'
import { canUseWorkbook, canUsePaper } from '../domain/identity/workbook.js'
import { requireFact } from '../domain/clinical/intake.js'
import type { WebDependencies } from '../application/ports/workstations.js'
import type { ImportDependencies } from '../application/ports/clinical/history-import.js'
import type { WebCredential, WithWebSession } from '../application/use-cases/identity/web-sessions.js'
import { TransactionSecurity } from '../application/use-cases/identity/security.js'
import { ConfirmTreatmentHistory, PreviewTreatmentHistory } from '../application/use-cases/patients/history-import.js'
import { ResourcePorts } from '../application/use-cases/resources/read-catalog.js'
import type { PgUnitOfWork } from '../infrastructure/database/pg-unit-of-work.js'
import type { PgCatalogScope } from '../infrastructure/repositories/resources/pg-catalog.js'
import { PgSettings } from '../infrastructure/repositories/resources/web-settings.js'
import { PgConditions } from '../infrastructure/repositories/resources/pg-conditions.js'
import { PgClinicalReader } from '../infrastructure/repositories/clinical/scheduling.js'
import { PgHistoryImport } from '../infrastructure/repositories/clinical/history-import.js'
import { PgPatientScope } from '../infrastructure/repositories/clinical/patients.js'
import { historyTemplate, readHistoryWorkbook } from '../infrastructure/excel/history-workbook.js'
import { webWorkbookRouter } from '../presentation/routers/history-import.js'

export function webHistory(
  pg: PgUnitOfWork,
  d: WebDependencies,
  sessions: WithWebSession,
  catalog: PgCatalogScope,
  publish: () => void
) {
  const db = pg.resolve
  const settings = new PgSettings(db)
  const digest = d.secrets.digest
  return webWorkbookRouter<WebCredential>(async (credential, op, paper = false) => {
    const allowedFor = async (tx: Tx, a: ActivePosition) =>
      paper
        ? op !== 'template' && op !== 'errors' && canUsePaper(a, op)
        : op !== 'print' && canUseWorkbook(a, op) && (await settings.read(tx, false)).history
    const audit = async (source: string, status: string, rowCount: number) =>
      sessions.execute(credential, false, async (tx, a) => {
        const allowed = await allowedFor(tx, a)
        const state = await catalog.forTransaction(tx).operations(false)
        if (!allowed || state.recovery || status !== 'OPEN') {
          await d.scope.forTransaction(tx).audit(
            {
              event: (paper ? 'WEB_PAPER_' : 'WEB_HISTORY_') + op.toUpperCase(),
              entityType: 'intake',
              entity: source,
              actor: a.accountId,
              at: state.now,
              reason: (paper ? 'PAPER_' : 'HISTORY_') + op.toUpperCase(),
              before: null,
              after: {
                position: a.position,
                employeeId: a.employeeId,
                status: allowed && !state.recovery ? status : 'DENIED',
                rowCount,
                source
              }
            },
            []
          )
        }
        return allowed && !state.recovery ? a : null
      })
    const actor = await audit(paper ? 'PAPER' : 'WORKBOOK', 'OPEN', 0)
    requireFact(actor, 'FORBIDDEN')
    const run = <T>(work: (tx: Tx) => Promise<T>) =>
      sessions.execute(credential, false, async (tx, current) => {
        requireFact(
          current.accountId === actor.accountId &&
            current.position === actor.position &&
            current.employeeId === actor.employeeId &&
            (await allowedFor(tx, current)),
          'FORBIDDEN'
        )
        const result = await work(tx)
        requireFact(await allowedFor(tx, current), 'FORBIDDEN')
        return result
      })
    const common = { uow: { run }, uid: d.uid, publish, notifyFailure: () => publish() }
    const store = (tx: Tx) => d.scope.forTransaction(tx)
    const security: ImportDependencies['security'] = {
      async require(_tx, id, permission) {
        requireFact(
          id === actor.accountId &&
            (permission === 'history:' + (op === 'errors' ? 'preview' : op) ||
              (paper && (permission === 'backfill:write' || (op === 'preview' && permission === 'patients:read')))),
          'FORBIDDEN'
        )
      },
      claim: (tx, cmd) => store(tx).claim({ ...cmd, payload: { position: actor.position, input: cmd.payload } }),
      remember: (tx, cmd, receipt) =>
        store(tx).remember({ ...cmd, payload: { position: actor.position, input: cmd.payload } }, receipt),
      record: (tx, event) => store(tx).audit(event, [])
    }
    const resources = new ResourcePorts(
      {
        ...common,
        clinical: new PgClinicalReader(db),
        catalog,
        datasetId: d.datasetId,
        security: {
          ...security,
          async require() {
            requireFact(false, 'FORBIDDEN')
          },
          record: (tx, event) => store(tx).audit(event, [])
        }
      },
      new PgConditions(db)
    )
    const legacy = new TransactionSecurity(d, () => credential.digest)
    const deps: ImportDependencies = {
      ...common,
      digest,
      resources,
      windows: resources,
      security,
      position: actor.position,
      reviewerId: op === 'verify' || (paper && canUsePaper(actor, 'verify')) ? actor.employeeId : null,
      history: new PgHistoryImport(db),
      patients: new PgPatientScope(db),
      proof: (tx, key) => store(tx).historyProof(key),
      invalidateDaily: legacy.invalidateDaily.bind(legacy),
      revisions: { advance: (tx, id, config = false) => catalog.forTransaction(tx).advance(id, config) }
    }
    return {
      actor: actor.accountId,
      paper: new RecordRetroactiveSession(deps),
      async finish(source, status, count) {
        requireFact(await audit(source, status, count), 'FORBIDDEN')
      },
      api: {
        read: readHistoryWorkbook,
        digest,
        template: async () => historyTemplate(),
        preview: new PreviewTreatmentHistory(deps),
        confirm: new ConfirmTreatmentHistory(deps),
        async authorize() {
          requireFact(false, 'FORBIDDEN')
        }
      }
    }
  })
}
