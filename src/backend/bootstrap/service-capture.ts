import type { TransactionContext } from '../domain/shared/transaction-context.js'
import type { PgUnitOfWork } from '../infrastructure/database/pg-unit-of-work.js'
import { PgServiceRates } from '../infrastructure/repositories/resources/service-rates.js'
import { PgServiceLedger } from '../infrastructure/repositories/reporting/service-ledger.js'
import { serviceCompletion } from '../application/use-cases/reporting/service-completion.js'
import type { ServiceCapture } from '../application/contracts/reporting.js'

export function composeServiceCapture(resolve: PgUnitOfWork['resolve']): ServiceCapture<TransactionContext> {
  const ledger = new PgServiceLedger(resolve)
  const capture = serviceCompletion(new PgServiceRates(resolve, (tx, start) => ledger.policies(tx, start)), ledger)
  return async (tx, event) => {
    // OC-01–06 fixtures have no workstation schema.
    if (!(await resolve(tx).query("SELECT to_regclass('service_value_entries') AS ledger")).rows[0].ledger) return
    if (event.kind === 'EXAM') {
      const source = await ledger.exam(tx, event.id)
      await capture.completed(tx, source)
      return
    }
    for (const fact of await ledger.procedures(tx, event.sessionId, event.ids)) {
      if (event.kind === 'REVISE') await ledger.revise(tx, fact)
      else await capture.completed(tx, fact)
    }
  }
}
