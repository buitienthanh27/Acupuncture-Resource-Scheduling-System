import type { TransactionContext as Tx } from '../domain/shared/transaction-context.js'
import type { FlowActor } from '../application/contracts/clinical-flow.js'
import type { PeriodCourseKey } from '../application/contracts/reporting.js'
import type { LegacyAccess, LegacyTarget } from '../application/ports/clinical/legacy-entry.js'
import type { WebDependencies } from '../application/ports/workstations.js'
import { WithWebSession, type WebCredential } from '../application/use-cases/identity/web-sessions.js'
import type { PgUnitOfWork } from '../infrastructure/database/pg-unit-of-work.js'
import { PgReadSnapshotRunner } from '../infrastructure/database/pg-read-snapshot.js'
import { legacyEntryRouter } from '../presentation/routers/legacy-entry.js'
import { composeRecordReconciliation } from './legacy-entry.js'
import { requireFact as check } from '../domain/clinical/intake.js'
import { PgDeliveryScope } from '../infrastructure/repositories/clinical/delivery-scope.js'
import { canReadEntries } from './record-delivery.js'

type Operator = { actor: Omit<FlowActor, 'stationId'>; stationId: string }
// A server policy must explicitly scope both the object and the allowed fields.
// The caller cannot choose the attesting operator or use a desk role as a grant.
export type LegacyFieldPolicy = (
  tx: Tx,
  operator: Operator,
  target: LegacyTarget,
  lock: boolean
) => Promise<Pick<LegacyAccess, 'readable' | 'confirmable'> | null>

export function webLegacyEntry(
  pg: PgUnitOfWork,
  deps: WebDependencies,
  sessions: WithWebSession,
  invalidate: () => void,
  policy?: LegacyFieldPolicy,
  courseRead?: (tx: Tx, actor: FlowActor, key: PeriodCourseKey) => Promise<boolean>
) {
  const { legacy, facts, periods } = composeRecordReconciliation<Operator>(
    pg,
    async (tx, operator, target, lock) => {
      const fields = await policy?.(tx, operator, target, lock)
      if (!fields) return null
      return {
        actorId: operator.actor.accountId,
        position: operator.actor.position,
        readable: fields.readable,
        confirmable: fields.confirmable
      }
    },
    invalidate
  )
  const snapshot = new PgReadSnapshotRunner(pg)
  const reads = new WithWebSession({ ...deps, uow: { run: (work) => snapshot.runWithLocks(work) } })
  const router = legacyEntryRouter<WebCredential>({
    days: (credential) =>
      reads.execute({ ...credential, action: 'READ_DETAIL' }, false, async (tx, actor, { stationId }) => {
        check(stationId && courseRead && policy && canReadEntries(actor), 'FORBIDDEN')
        const assigned = await new PgDeliveryScope(pg.resolve).assignedVisits(tx, actor.accountId)
        return facts.entryDays(tx, assigned)
      }),
    list: (credential, input) =>
      reads.execute({ ...credential, action: 'READ_DETAIL' }, false, (tx, actor, { stationId }) =>
        legacy.listIn(tx, { actor, stationId }, input)
      ),
    async confirm(credential, input) {
      const result = await sessions.execute(
        { ...credential, action: 'READ_DETAIL' },
        true,
        (tx, actor, { stationId }) => legacy.confirmIn(tx, { actor, stationId }, input)
      )
      if (result.changed) invalidate()
      return result.receipt
    }
  })
  async function targets(tx: Tx, actor: FlowActor, key: PeriodCourseKey, now: number) {
    // Only an explicit course grant may distinguish an empty course from a denied one.
    if (!policy || actor.position !== 'RECORDS') return null
    if (courseRead) return (await courseRead(tx, actor, key)) ? facts.entryTargets(tx, key, now) : null
    const allowed: LegacyTarget[] = []
    for (const target of await facts.entryTargets(tx, key, now)) {
      const fields = await policy(tx, { actor, stationId: actor.stationId }, target, false)
      if (fields?.readable.length) allowed.push(target)
    }
    return allowed.length ? allowed : null
  }
  return { router, targets, periods }
}
