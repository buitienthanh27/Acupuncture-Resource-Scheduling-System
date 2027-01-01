import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { DomainError } from '../../../domain/shared/domain-error.js'
import { vnd } from '../../../domain/reporting/valuation.js'
import type { ReportDependencies } from '../../ports/reporting.js'
import { issueServiceReport, serviceView } from './service-report.js'
import { serviceAdjustments, type ValueAdjustmentStore, type ValuePeriod } from './service-adjustments.js'
import type { PriceAction } from '../../contracts/resources.js'
export interface PriceBook {
  read(tx: Tx): Promise<{
    targets: { kind: string; id: string | null; name: string }[]
    rates: { version: number; from: number; target: string | null; kind: string }[]
    policy: { version: number; mode: string; phases: Record<string, string> }
  }>
  write(tx: Tx, actor: string, at: number, command: PriceAction): Promise<void>
}
type Exports = Parameters<typeof issueServiceReport>[0]
type Dependencies = Exports &
  Pick<ReportDependencies, 'trusted' | 'record'> & {
    values: ValueAdjustmentStore
    book: PriceBook
    pending(tx: Tx): Promise<ValuePeriod[]>
    canManagePrices(tx: Tx, actor: string, lock: boolean): Promise<boolean>
  }
export function priceManagement(d: Dependencies) {
  const edits = serviceAdjustments({
    ...d,
    enabled: async (tx, lock) => {
      const cfg = await d.settings(tx, lock)
      return cfg.services ? { revision: cfg.revision, allocation: cfg.allocation } : false
    }
  })
  return {
    ...edits,
    view(actor: string, from: string, to: string) {
      return d.read(async (tx) => {
        const state = await d.state(tx, false)
        const { report, snapshotId } = await serviceView(d, tx, actor, from, to)
        return {
          report,
          snapshotId,
          revision: state.revision,
          asOf: state.now,
          pending: await d.pending(tx),
          book: await d.book.read(tx)
        }
      })
    },
    export(actor: string, from: string, to: string, signal: AbortSignal, expectedSnapshot?: string) {
      return issueServiceReport(d, actor, from, to, signal, expectedSnapshot)
    },
    configure(actor: string, command: PriceAction) {
      return d.uow.run(async (tx) => {
        const { now } = await d.state(tx, true)
        await d.access(tx, actor, 'reports:service-values:read', true)
        if (!(await d.settings(tx, true)).services || !(await d.canManagePrices(tx, actor, true)))
          throw new DomainError('FORBIDDEN')
        const { targets, rates, policy } = await d.book.read(tx)
        if (command.type === 'RATE') {
          vnd(command.amountVnd)
          if (!targets.some((t) => t.kind === command.kind && t.id === command.target))
            throw new DomainError('INVALID_DATA')
          const prior = rates.find((r) => r.kind === command.kind && r.target === command.target)
          if ((prior?.version ?? 0) !== command.version) throw new DomainError('STALE_REVISION')
          if (prior && command.from < now) throw new DomainError('PRICE_IN_PAST')
        } else {
          if (policy.version !== command.version) throw new DomainError('STALE_REVISION')
          if (Object.keys(command.phases).some((id) => !targets.some((t) => t.kind === 'PROCEDURE' && t.id === id)))
            throw new DomainError('INVALID_DATA')
        }
        await d.book.write(tx, actor, now, command)
        await d.record(tx, {
          actor,
          at: now,
          event: 'SERVICE_PRICE_CONFIGURED',
          entityType: 'SERVICE_VALUE',
          entity: d.id(),
          before: { version: command.version },
          after: {
            type: command.type,
            version: command.version + 1,
            target: command.type === 'RATE' ? command.target : null
          },
          reason: 'Cập nhật quy tắc giá trị dịch vụ'
        })
      })
    }
  }
}
