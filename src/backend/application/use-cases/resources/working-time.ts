import type { ShiftViewer, ShiftChange } from '../../contracts/resources.js'
import type { ShiftDependencies } from '../../ports/resources.js'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { extendShift } from '../../../domain/resources/calendar.js'
import { check } from '../../../domain/resources/resources.js'

export class ReadWorkingTime {
  constructor(private readonly d: ShiftDependencies) {}
  async execute(tx: Tx, actor: ShiftViewer) {
    check(actor.employeeId || actor.position === 'DISPATCH', 'FORBIDDEN')
    const { snapshot, configVersion, epoch, now } = await this.d.catalog.forTransaction(tx).operations(false)
    check(snapshot && snapshot.start <= now && now < snapshot.end, 'OUTSIDE_WINDOW')
    const { key, start, end, cutoff } = snapshot
    const mine = actor.employeeId ? await this.d.hours.read(tx, actor.employeeId, key) : null
    return { windowKey: key, start, end, cutoff, mine, configVersion, epoch }
  }
}

export class AdjustWorkingTime {
  constructor(private readonly d: ShiftDependencies) {}
  async execute(tx: Tx, actor: ShiftViewer, input: ShiftChange) {
    const overtime = input.action === 'OVERTIME'
    check(input.action === 'MY_HOURS' ? actor.employeeId : actor.position === 'DISPATCH', 'FORBIDDEN')
    const store = this.d.catalog.forTransaction(tx)
    const state = await store.operations(true)
    const { snapshot, epoch, now } = state
    check(
      !state.recovery && epoch === input.expectedRecoveryEpoch && snapshot && snapshot.key === input.windowKey,
      'STALE_REVISION'
    )
    const key = {
      actor: actor.accountId,
      key: input.key,
      epoch,
      operation: 'shift.hours',
      reason: input.action,
      expectedConfigVersion: input.expectedConfigVersion,
      payload:
        input.action === 'WORK_PREFERENCES'
          ? { ...input, position: actor.position, operatorId: actor.employeeId }
          : { ...input, position: actor.position, employeeId: actor.employeeId }
    }
    const prior = await this.d.claim(tx, key)
    if (prior) return { receipt: prior, changed: false }
    check(input.expectedConfigVersion === state.configVersion, 'STALE_REVISION')
    check(snapshot.openedAt <= now && snapshot.start <= now && now < snapshot.end, 'OUTSIDE_WINDOW')
    if (input.action === 'WORK_PREFERENCES') {
      const [person] = await store.list('employees', [input.employeeId], true)
      check(person && person.version === input.employeeVersion, 'STALE_REVISION')
      check(
        person.employment === 'ACTIVE' && (!input.exam || person.canExamine) && (!input.treat || person.canTreat),
        'EMPLOYEE_UNAVAILABLE'
      )
      const value = { exam: input.exam, treat: input.treat }
      const before = await this.d.hours.changePreferences(tx, person.id, person.version, value)
      const receipt = { ...(await store.advance(actor.accountId, false)), pending: false, value }
      await this.d.audit(tx, {
        actor: actor.accountId,
        event: input.action,
        entityType: 'shift',
        entity: snapshot.key,
        reason: input.action,
        at: now,
        before: { ...before, employeeId: person.id, version: person.version },
        after: {
          ...value,
          employeeId: person.id,
          code: person.code,
          version: person.version + 1,
          station: actor.stationId,
          position: actor.position
        }
      })
      await this.d.remember(tx, key, receipt)
      return { changed: true, receipt }
    }
    let before, value
    if (overtime) {
      const next = extendShift(state.calendar, snapshot, now, input.end)
      before = { end: snapshot.end, cutoff: snapshot.cutoff }
      value = { end: next.end, cutoff: next.cutoff }
      await store.saveWindow(next, state.gate)
    } else {
      check(actor.employeeId, 'FORBIDDEN')
      check(
        input.start % 60000 === 0 &&
          input.end % 60000 === 0 &&
          input.start >= snapshot.start &&
          input.start < input.end &&
          input.end <= snapshot.end &&
          input.end > now,
        'INVALID_WINDOW'
      )
      before = await this.d.hours.read(tx, actor.employeeId, snapshot.key)
      value = { start: input.start, end: input.end }
      await this.d.hours.save(tx, actor.employeeId, snapshot.key, input.start, input.end)
    }
    const receipt = { ...(await store.advance(actor.accountId, true)), pending: false, value }
    await this.d.audit(tx, {
      actor: actor.accountId,
      event: input.action,
      entityType: 'shift',
      entity: snapshot.key,
      reason: input.action,
      at: now,
      before,
      after: { ...value, employeeId: actor.employeeId, station: actor.stationId, position: actor.position }
    })
    await this.d.remember(tx, key, receipt)
    return { changed: true, receipt }
  }
}
