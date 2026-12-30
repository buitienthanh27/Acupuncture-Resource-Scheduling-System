import type { TransactionContext as Tx } from '../domain/shared/transaction-context.js'
import type {
  EntryReceipt,
  EntryRequest,
  LegacyAccess,
  LegacyTarget
} from '../application/ports/clinical/legacy-entry.js'
import { LegacyEntry } from '../application/use-cases/patients/legacy-entry.js'
import { ClinicalRecordPeriods } from '../application/use-cases/treatments/record-periods.js'
import { PgReadSnapshotRunner } from '../infrastructure/database/pg-read-snapshot.js'
import type { PgUnitOfWork } from '../infrastructure/database/pg-unit-of-work.js'
import { PgLegacyEntries } from '../infrastructure/repositories/clinical/legacy-entry.js'
import { PgRecordFacts } from '../infrastructure/repositories/clinical/record-facts.js'
import { PgCatalogScope } from '../infrastructure/repositories/resources/pg-catalog.js'
import { PgSettings } from '../infrastructure/repositories/resources/web-settings.js'
import { PgIdentityScope } from '../infrastructure/repositories/identity/identity.js'
import { PgExportLog } from '../infrastructure/repositories/identity/export-log.js'

type Grant = Pick<LegacyAccess, 'actorId' | 'position' | 'readable' | 'confirmable'>
type Authorize<Session> = (tx: Tx, session: Session, target: LegacyTarget, lock: boolean) => Promise<Grant | null>

function command({ actorId, epoch, key, configVersion, ...payload }: EntryRequest) {
  return {
    actor: actorId,
    epoch,
    key,
    expectedConfigVersion: configVersion,
    operation: 'legacy.entry.confirm',
    reason: 'MANUAL_COMPARISON',
    payload
  }
}

// The caller owns the session, station, assignment and allowed field map. No role defaults here.
export function composeRecordReconciliation<Session = string>(
  uow: PgUnitOfWork,
  authorize: Authorize<Session>,
  invalidate: () => void
) {
  const read = new PgReadSnapshotRunner(uow)
  const catalog = new PgCatalogScope(uow.resolve)
  const scope = new PgIdentityScope(uow.resolve, async (tx, lock) => {
    const state = await catalog.forTransaction(tx).operations(lock)
    return { id: state.datasetId, recovery: state.recovery, epoch: state.epoch }
  })
  const log = new PgExportLog(uow.resolve)
  const facts = new PgRecordFacts(uow.resolve, (tx, ids) => log.executionEdits(tx, ids))
  const periods = new ClinicalRecordPeriods(facts, new PgSettings(uow.resolve))
  const entries = new PgLegacyEntries(uow.resolve, facts, (tx, ids) => catalog.employeeCodes(tx, ids))
  const legacy = new LegacyEntry<Session>({
    uow,
    invalidate,
    read: (work) => read.run((ctx) => work(read.transaction(ctx))),
    async access(tx, session, target, lock) {
      // Same lock order as period exports and reassignment: operational state, then desk.
      const { epoch, configVersion, recovery, now } = await catalog.forTransaction(tx).operations(lock)
      if (recovery) return null
      const grant = await authorize(tx, session, target, lock)
      return grant ? { ...grant, epoch, configVersion, now } : null
    },
    source: (tx, target, lock, access) => entries.source(tx, target, lock, access),
    latest: (tx, target, epoch) => entries.latest(tx, target, epoch),
    append: (tx, row) => entries.append(tx, row),
    async claim(tx, request) {
      const result = await scope.forTransaction(tx).claim(command(request))
      return result ? (result.value as EntryReceipt) : null
    },
    remember: (tx, request, receipt) =>
      scope.forTransaction(tx).remember(command(request), {
        value: receipt,
        pending: false,
        configVersion: request.configVersion,
        revision: receipt.revision
      }),
    audit: (tx, row) =>
      scope.forTransaction(tx).audit(
        {
          actor: row.actorId,
          at: row.recordedAt,
          event: 'LEGACY_ENTRY_CONFIRMED',
          entityType: 'visit',
          entity: row.visitId,
          reason: 'MANUAL_COMPARISON',
          before: null,
          after: {
            patientId: row.patientId,
            courseId: row.courseId,
            visitId: row.visitId,
            day: row.day,
            executionId: row.sourceId,
            code: row.field,
            revision: row.revision,
            epoch: row.epoch,
            position: row.position
          }
        },
        []
      )
  })
  return { legacy, periods, facts }
}
