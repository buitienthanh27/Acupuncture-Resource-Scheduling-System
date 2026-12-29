import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { OrderDependencies } from '../../ports/clinical/orders.js'
import type { FlowVisit, WebClinic } from '../../ports/clinical/flow.js'
import { requireFact as check } from '../../../domain/clinical/intake.js'
import { examPair } from '../../../domain/clinical/web-flow.js'

export class MatchExam {
  constructor(
    private readonly d: OrderDependencies,
    private readonly web: WebClinic
  ) {}
  async execute(
    tx: Tx,
    v: FlowVisit,
    choice: { examinerId?: string | undefined; deskId?: string | undefined },
    start = false
  ) {
    const { resources, windows, desk } = this.d
    check(v.examId && v.state === 'WAITING_INITIAL_EXAM', 'INVALID_EXAM_TRANSITION')
    const { policy } = await resources.configuration(tx)
    const state = await windows.current(tx, true)
    check(state.snapshot && state.windowKey === v.windowKey, 'OUTSIDE_WINDOW')
    if (!policy) {
      check(!start, 'POLICY_UNAVAILABLE')
      return null
    }
    const roster = await resources.roster(tx)
    const repo = desk.forTransaction(tx)
    const due = state.now + policy.exam * 60000
    const staffEnd = due + policy.transition * 60000,
      deskEnd = due + policy.cleanup * 60000
    const busy = await this.web.store.examBusy(tx, v.examId)
    const linked = await this.web.clinicians(tx, 'DOCTOR')
    const holds = await repo.holds(state.now)
    const hours = await this.web.availability(tx, v.windowKey)
    const staff = roster.employees.filter((e) => linked.includes(e.id)).sort((a, b) => a.code.localeCompare(b.code))
    for (const person of staff) {
      const { load } = await resources.readDuty(tx, person.id)
      if (
        load.actual ||
        load.monitors ||
        load.busy.some(
          (h) => h.plannedExamId !== v.examId && h.start < staffEnd && (h.end === null || h.end > state.now)
        )
      )
        busy.push({ employee: person.id, desk: '' })
    }
    const pair = examPair({
      staff,
      desks: roster.beds,
      hours,
      linked,
      busy,
      holds,
      start: state.now,
      staffEnd,
      deskEnd,
      shiftEnd: state.snapshot.end,
      examId: v.examId,
      ...choice
    })
    if (!pair) return null
    if (!start) await this.web.store.assign(tx, v, pair.examinerId, pair.deskId, state.now, due, staffEnd, deskEnd)
    return pair
  }
}
