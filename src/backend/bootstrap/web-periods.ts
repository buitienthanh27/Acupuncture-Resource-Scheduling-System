import { createHash, randomUUID } from 'node:crypto'
import type { TransactionContext as Tx } from '../domain/shared/transaction-context.js'
import { DomainError } from '../domain/shared/domain-error.js'
import type { ActivePosition } from '../domain/identity/positions.js'
import type { FlowActor } from '../application/contracts/clinical-flow.js'
import type { PeriodDependencies, PeriodOperation } from '../application/ports/reporting.js'
import type { PeriodCourseKey, RecordPeriodReader } from '../application/contracts/reporting.js'
import type { WebDependencies } from '../application/ports/workstations.js'
import { WithWebSession } from '../application/use-cases/identity/web-sessions.js'
import { RecordExports } from '../application/use-cases/reporting/record-exports.js'
import { PgRecordPeriods } from '../infrastructure/repositories/identity/record-periods.js'
import { PgReadSnapshotRunner } from '../infrastructure/database/pg-read-snapshot.js'
import type { PgUnitOfWork } from '../infrastructure/database/pg-unit-of-work.js'
import { PgCatalogScope } from '../infrastructure/repositories/resources/pg-catalog.js'
import { periodRouter } from '../presentation/routers/record-periods.js'

// No implied rights from daily reports or record completion. The host must supply
// a scoped grant, a file encoder and trusted evidence of saving the specific file.
export interface WebPeriodPolicy extends Pick<PeriodDependencies, 'write' | 'trustedPeriodSave'> {
  files?(principal: ActivePosition): { issue: boolean; download: boolean }
  allows(
    tx: Tx,
    actor: Omit<FlowActor, 'stationId'>,
    station: string,
    key: PeriodCourseKey,
    op: PeriodOperation,
    lock: boolean
  ): Promise<boolean>
}
export function webPeriods(
  pg: PgUnitOfWork,
  deps: WebDependencies,
  clinical: RecordPeriodReader<Tx>,
  policy?: WebPeriodPolicy
) {
  const snapshot = new PgReadSnapshotRunner(pg)
  const catalog = new PgCatalogScope(pg.resolve)
  const archive = new PgRecordPeriods(pg.resolve)
  const reads = new WithWebSession({ ...deps, uow: { run: (work) => snapshot.runWithLocks(work) } })
  const writes = new WithWebSession(deps)
  return periodRouter((credential) => {
    const actor = credential.subject
    if (!actor || !credential.fingerprint) throw new DomainError('UNAUTHENTICATED')
    if (!policy) throw new DomainError('FORBIDDEN')
    const active = new WeakMap<Tx, { principal: ActivePosition; stationId: string; sessionId: string }>()
    const run = <T>(lock: boolean, work: (tx: Tx) => Promise<T>) =>
      (lock ? writes : reads).execute(
        { ...credential, action: 'READ_DETAIL' },
        lock,
        (tx, principal, { stationId, sessionId }) => {
          active.set(tx, { principal, stationId, sessionId })
          return work(tx)
        }
      )
    const service = new RecordExports({
      uow: { run: (fn) => run(true, fn) },
      read: (fn) => run(false, fn),
      archive,
      clinical,
      id: randomUUID,
      sha256: (bytes) => createHash('sha256').update(bytes).digest('hex'),
      state: (tx, lock) => catalog.forTransaction(tx).operations(lock),
      async authorize(tx, account, key, action, lock) {
        const session = active.get(tx)
        if (
          !session ||
          account !== session.principal.accountId ||
          !(await policy.allows(tx, session.principal, session.stationId, key, action, lock))
        )
          throw new DomainError('FORBIDDEN')
        return {
          sessionId: session.sessionId,
          ...((action === 'LIST' || action === 'ISSUE') && policy.files && { files: policy.files(session.principal) })
        }
      },
      record: (tx, event) =>
        deps.scope
          .forTransaction(tx)
          .audit({ ...event, after: { ...(event.after as object), position: active.get(tx)!.principal.position } }, []),
      write: (content, signal) => policy.write(content, signal),
      trustedPeriodSave: (proof) => policy.trustedPeriodSave(proof)
    })
    return { actor, service }
  })
}
