import type { ServiceEvent, ServiceValuePort } from '../../contracts/reporting.js'
import type { ServiceKey, ServiceRatePort } from '../../contracts/resources.js'
import type { ServiceJournal, ServiceRecord } from '../../ports/reporting.js'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { DomainError } from '../../../domain/shared/domain-error.js'
import { clinicDate } from '../../../domain/shared/clinic-date.js'
import { distribute, participants, policyAt, priceAt, recipients } from '../../../domain/reporting/valuation.js'
import { evidence } from './service-basis.js'

export function serviceCompletion(catalog: ServiceRatePort<Tx>, journal: ServiceJournal): ServiceValuePort<Tx> {
  return {
    async completed(tx: Tx, source: ServiceEvent) {
      if (source.kind === 'EXAM' ? source.status !== 'RESULT_SAVED' : source.status !== 'COMPLETED') return
      const { actualStart: start, completedAt: end } = source
      if (
        !source.id.trim() ||
        !source.visitId.trim() ||
        start === null ||
        end === null ||
        end < start ||
        (source.kind === 'PROCEDURE' && !source.procedureId.trim())
      )
        throw new DomainError('INVALID_REPORT_SOURCE')
      const key: ServiceKey =
        source.kind === 'EXAM' ? { kind: 'EXAM' } : { kind: 'PROCEDURE', procedureId: source.procedureId }
      const rates = await catalog.rates(tx, key, start)
      const price = priceAt(key, start, rates.prices)
      const policy = source.kind === 'PROCEDURE' ? policyAt(start, rates.policies) : null
      const info = evidence(source)
      let ids: string[]
      if (source.kind === 'EXAM') {
        const direct = participants(info, start, end)
        ids = source.finishedBy && direct.some((p) => p.employeeId === source.finishedBy) ? [source.finishedBy] : []
      } else ids = recipients(info, start, end, policy!.mode)
      const row: ServiceRecord = { key, source, day: clinicDate(end), recipients: ids, policy, price, version: 1 }
      const status = await journal.insert(tx, row, distribute(price?.amountVnd ?? null, ids))
      if (status === 'CONFLICT') throw new DomainError('STALE_REVISION')
      if (status === 'CREATED') await journal.logCreation(tx, row)
    }
  }
}
