import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { DomainError } from '../../../domain/shared/domain-error.js'
import type { Demand, OrderItem, Program } from '../../../domain/scheduling/model.js'
import type { DispatchCatalog } from '../../contracts/resources.js'
import type { ClinicalReader, Inputs } from '../../ports/clinical/scheduling.js'
import type { OrderDependencies } from '../../ports/clinical/orders.js'
import { inspect } from '../treatments/review-order.js'

export interface ReadDependencies {
  clinical: ClinicalReader
  catalog: DispatchCatalog<Tx>
  orders: OrderDependencies
}

// Caller owns the snapshot or the entire locked write transaction.
export async function readInputs(
  d: ReadDependencies,
  tx: Tx,
  recheck?: { visit: string; session: string; start: number },
  boardOnly = false
): Promise<Inputs> {
  const { resources, windows } = d.orders
  const state = await windows.current(tx, false)
  if (state.recovery) throw new DomainError('RECOVERY_REQUIRED')
  const shift = state.snapshot
  const afterShift = boardOnly && !!shift && state.now >= shift.end
  if (!shift || (!afterShift && state.windowKey !== shift.key)) throw new DomainError('OUTSIDE_WINDOW')
  const desk = await resources.desk(tx, shift.openedBy)
  const config = await resources.configuration(tx)
  if (
    !config.policy ||
    config.version !== state.configVersion ||
    desk.configVersion !== config.version ||
    desk.epoch !== state.epoch ||
    (!afterShift && !desk.opened)
  )
    throw new DomainError('STALE_REVISION')
  const catalog = await d.catalog.scheduling(tx)
  const roster = await resources.roster(tx)
  const options = await resources.treatmentOptions(tx)
  const versions = new Map(catalog.versions.map((v) => [v.versionId, v]))
  const programs: Program[] = []
  for (const pkg of options.packages) {
    const items: OrderItem[] = []
    for (const [n, id] of pkg.procedureIds.entries()) {
      const active = options.methods.find((x) => x.procedureId === id)
      const version = active && versions.get(active.id)
      if (version && version.procedureId === id) items.push({ ...version, id: String(n), dependsOn: [] })
    }
    if (items.length && items.length === pkg.procedureIds.length)
      programs.push({
        packageId: pkg.id,
        packageVersion: pkg.version,
        packageFlexible: pkg.sequence === 'FLEXIBLE',
        orderFlexible: false,
        items
      })
  }
  const queue: Demand[] = []
  const categoryNotices: NonNullable<Inputs['categoryNotices']> = []
  for (const row of await d.clinical.waiting(tx, shift.key, recheck?.visit)) {
    const { visit, course } = row
    const demand: Demand = {
      id: visit.id,
      patient: visit.patientId,
      version: visit.version,
      queued: visit.queuedAt ?? visit.arrivedAt,
      windowKey: visit.windowKey,
      courseVersion: course.version,
      orderId: '',
      orderVersion: 0,
      diagnosisVersion: 0,
      guard: 'MISSING',
      waitUntil: row.waitUntil,
      bypasses: visit.bypassCount,
      needsExam: visit.state === 'WAITING_INITIAL_EXAM',
      prior: row.prior,
      previousPrimary: row.previousPrimary,
      packageId: '',
      packageVersion: 0,
      items: [],
      orderFlexible: false,
      packageFlexible: false
    }
    queue.push(demand)
    if (row.review || visit.state !== (recheck ? 'ALLOCATED' : 'QUEUED_FOR_BED') || course.status !== 'ACTIVE') continue
    try {
      const x = await inspect(d.orders, tx, visit, course, state, false)
      if (x.categoryNotice) categoryNotices.push({ visitId: visit.id, ...x.categoryNotice })
      const { order } = x
      demand.orderId = order.id
      demand.orderVersion = order.version
      if (x.overlap) {
        demand.runWithDirect = x.overlap.items
        demand.allowSameEmployee = x.overlap.allowSameEmployee
      }
      demand.diagnosisVersion = order.code.version
      demand.packageId = order.pkg.id ?? ''
      demand.packageVersion = order.pkg.version
      demand.orderFlexible = order.sequence === 'FLEXIBLE'
      demand.packageFlexible = order.pkg.sequence === 'FLEXIBLE'
      if (x.overrun) {
        demand.guard = 'OVER_LIMIT'
        continue
      }
      if (x.changed || x.chart.history.reviewRequired || order.started.length || x.affected.hold.length) {
        demand.guard = 'CLINICAL_HOLD'
        continue
      }
      const items: OrderItem[] = []
      for (const item of [...order.items].sort((a, b) => a.requestedOrder - b.requestedOrder)) {
        const version = versions.get(item.procedureVersionId)
        if (!version || version.procedureId !== item.procedureId) break
        items.push({ ...version, id: item.orderItemId, dependsOn: item.dependsOn ?? [] })
      }
      if (items.length === order.items.length && items.length) {
        demand.items = items
        demand.guard = 'ELIGIBLE'
      }
    } catch (error) {
      if (!(error instanceof DomainError && error.code === 'HISTORY_REVIEW')) throw error
    }
  }
  const { override, mode } = catalog
  return {
    programs,
    categoryNotices,
    reviewAt: await d.clinical.reviewAt(tx),
    snapshot: {
      mode,
      epoch: state.epoch,
      revision: desk.revision,
      configVersion: state.configVersion,
      asOf: state.now,
      shiftEnd: shift.end,
      originalEnd: shift.originalEnd ?? shift.end,
      effectiveCutoff: shift.extension?.until ?? shift.cutoff,
      windowKey: shift.key,
      accepting: state.accepting,
      recovery: state.recovery,
      autoResumeRequired: state.autoResumeRequired,
      policy: {
        ...config.policy,
        ...config.preferences,
        sequence: override === 'FIXED' ? 'FIXED' : (config.policy.sequence ?? 'FIXED')
      },
      employees: roster.employees.map(
        ({ id, version, employment, duty, pending, monitorLimit, canTreat, canExamine }) => ({
          id,
          version,
          employment,
          duty,
          pending,
          monitorLimit,
          canTreat,
          canExamine,
          qualifications: catalog.qualifications.filter((q) => q.employeeId === id)
        })
      ),
      beds: roster.beds.map(({ id, version, admin, kind, state }) => ({ id, version, admin, kind, state })),
      machines: roster.machines.map(({ id, version, admin, device, mobility, location }) => ({
        id,
        version,
        admin,
        device,
        mobility,
        location
      })),
      holds: await d.clinical.holds(tx, Math.min(state.now, recheck?.start ?? state.now), recheck?.session),
      queue
    }
  }
}
