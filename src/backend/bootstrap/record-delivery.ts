import type { FlowActor } from '../application/contracts/clinical-flow.js'
import type { TransactionContext } from '../domain/shared/transaction-context.js'
import type { PeriodCourseKey } from '../application/contracts/reporting.js'
import type { LegacyFieldPolicy } from './web-legacy-entry.js'
import type { WebPeriodPolicy } from './web-periods.js'
import type { PgUnitOfWork } from '../infrastructure/database/pg-unit-of-work.js'
import { PgDeliveryScope } from '../infrastructure/repositories/clinical/delivery-scope.js'
import { periodWorkbook } from '../infrastructure/excel/daily-workbook.js'

const fields = ['method', 'employee', 'time'] as const

export const canReadEntries = (actor: Pick<FlowActor, 'position' | 'delivery' | 'actions'>) =>
  actor.position === 'RECORDS' &&
  (!actor.actions || actor.actions.includes('READ_DETAIL')) &&
  fields.some((field) => actor.delivery?.includes('ENTRY_' + field.toUpperCase() + '_READ'))

export function recordDelivery(pg: PgUnitOfWork) {
  const scope = new PgDeliveryScope(pg.resolve)
  const legacy: LegacyFieldPolicy = async (tx, { actor, stationId }, key, lock) => {
    if (!stationId || actor.position !== 'RECORDS' || !actor.delivery?.length) return null
    const readable = fields.filter((field) => actor.delivery?.includes('ENTRY_' + field.toUpperCase() + '_READ'))
    if (!readable.length || !(await scope.assigned(tx, actor.accountId, key, lock))) return null
    return {
      readable,
      confirmable: readable.filter((field) => actor.delivery?.includes('ENTRY_' + field.toUpperCase() + '_CONFIRM'))
    }
  }
  const period: WebPeriodPolicy = {
    files(actor) {
      const download = actor.delivery?.includes('PERIOD_DOWNLOAD') === true
      return { download, issue: download && actor.delivery?.includes('PERIOD_ISSUE') === true }
    },
    async allows(tx, actor, stationId, key, op, lock) {
      if (
        !stationId ||
        actor.position !== 'RECORDS' ||
        op === 'CONFIRM' ||
        !actor.delivery?.includes('PERIOD_LIST') ||
        !actor.delivery.includes('PERIOD_' + op)
      )
        return false
      return scope.assigned(tx, actor.accountId, key, lock)
    },
    write: periodWorkbook,
    // Only a trusted receiver can attest to saving. A browser download cannot.
    trustedPeriodSave: () => false
  }
  const courseRead = (tx: TransactionContext, actor: FlowActor, key: PeriodCourseKey) =>
    canReadEntries(actor) ? scope.assigned(tx, actor.accountId, key, false) : Promise.resolve(false)
  return { legacy, period, courseRead }
}
