import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { DomainError } from '../../../domain/shared/domain-error.js'
import type { MachineUseFact, ServiceFactsPort, ServiceSnapshot } from '../../contracts/reporting.js'
import type { MachinePriceRequest, PriceVersionPort, SettingsStore } from '../../contracts/resources.js'
import type { ReportDependencies } from '../../ports/reporting.js'

type Sources = Pick<ReportDependencies, 'access'> & {
  settings: Pick<SettingsStore<Tx>, 'read'>
  facts: ServiceFactsPort<Tx>
  prices: PriceVersionPort<Tx>
}

function sameUse(a: MachineUseFact, b: MachineUseFact) {
  return (
    a.executionId === b.executionId &&
    a.machineId === b.machineId &&
    a.evidenceId === b.evidenceId &&
    a.actualStart === b.actualStart &&
    a.completedAt === b.completedAt &&
    a.pricing.kind === b.pricing.kind &&
    (a.pricing.kind !== 'SEPARATE' ||
      (b.pricing.kind === 'SEPARATE' &&
        a.pricing.priceId === b.pricing.priceId &&
        a.pricing.version === b.pricing.version))
  )
}

// Read only. No valuation from a plan, a participation row or a different snapshot.
export async function machineValueLines(d: Sources, tx: Tx, actor: string, snapshot: ServiceSnapshot) {
  await d.access(tx, actor, 'reports:service-values:read', false)
  const settings = await d.settings.read(tx, false)
  if (!settings.services) throw new DomainError('FORBIDDEN')
  if (settings.epoch !== snapshot.epoch) throw new DomainError('STALE_REVISION')
  const uses = new Map<string, MachineUseFact>()
  const requests = new Map<string, MachinePriceRequest>()
  for (const use of await d.facts.machineUses(tx, snapshot)) {
    if (use.epoch !== snapshot.epoch || use.revision !== snapshot.revision) throw new DomainError('STALE_REVISION')
    const prior = uses.get(use.useId)
    if (
      !use.useId.trim() ||
      !use.executionId.trim() ||
      !use.machineId.trim() ||
      !use.evidenceId.trim() ||
      !Number.isSafeInteger(use.actualStart) ||
      (use.completedAt !== null && (!Number.isSafeInteger(use.completedAt) || use.completedAt <= use.actualStart)) ||
      (prior && !sameUse(prior, use))
    )
      throw new DomainError('HISTORY_REVIEW')
    if (prior) continue
    uses.set(use.useId, use)
    const { pricing, useId, machineId, actualStart } = use
    if (use.completedAt !== null && pricing.kind === 'SEPARATE') {
      if (!pricing.priceId.trim() || !Number.isSafeInteger(pricing.version) || pricing.version < 1)
        throw new DomainError('HISTORY_REVIEW')
      requests.set(useId, { useId, machineId, actualStart, priceId: pricing.priceId, version: pricing.version })
    }
  }
  const amounts = new Map<string, string>()
  if (requests.size)
    for (const row of await d.prices.machinePrices(tx, [...requests.values()])) {
      const pin = requests.get(row.useId)
      if (
        !pin ||
        amounts.has(row.useId) ||
        pin.priceId !== row.priceId ||
        pin.version !== row.version ||
        pin.machineId !== row.machineId ||
        pin.actualStart !== row.actualStart ||
        !/^\d+$/.test(row.amountVnd)
      )
        throw new DomainError('STALE_REVISION')
      amounts.set(row.useId, row.amountVnd)
    }
  // Do not downgrade an invalid historical reference to an ordinary unpriced use.
  if (amounts.size !== requests.size) throw new DomainError('STALE_REVISION')
  return [...uses.values()]
    .filter((u) => u.completedAt !== null && u.pricing.kind !== 'INCLUDED')
    .map((u) => ({
      kind: 'MACHINE' as const,
      useId: u.useId,
      executionId: u.executionId,
      machineId: u.machineId,
      completedAt: u.completedAt!,
      pricing: u.pricing,
      amountVnd: amounts.get(u.useId) ?? null
    }))
}
