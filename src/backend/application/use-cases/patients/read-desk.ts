import { requireFact, searchKey } from '../../../domain/clinical/intake.js'
import type { DeskDependencies } from '../../ports/clinical/desk.js'

export class ReadIntakeDesk {
  constructor(private readonly d: DeskDependencies) {}
  execute(actor: string, search: string) {
    return this.d.uow.run(async (tx) => {
      await this.d.security.require(tx, actor, 'patients:read')
      const resources = this.d.resources
      const state = await resources.desk(tx, actor)
      requireFact(!state.recovery, 'RECOVERY_REQUIRED')
      const repo = this.d.desk.forTransaction(tx)
      const roster = await resources.roster(tx)
      const { policy } = await resources.configuration(tx)
      const people = await repo.people(searchKey(search))
      const queue = await repo.queue()
      const holds = await repo.holds(state.now)
      const last = await resources.desk(tx, actor)
      requireFact(last.revision === state.revision && last.epoch === state.epoch && !last.recovery, 'STALE_REVISION')
      const snapshot = last.snapshot
      return {
        actorId: actor,
        revision: last.revision,
        recoveryEpoch: last.epoch,
        configVersion: last.configVersion,
        now: last.now,
        opened: last.opened,
        accepting: last.accepting,
        gate: last.gate,
        window: snapshot
          ? {
              key: snapshot.key,
              start: snapshot.start,
              end: snapshot.end,
              cutoff: snapshot.cutoff,
              until: snapshot.extension?.until ?? null
            }
          : null,
        examMinutes: policy?.exam ?? null,
        people,
        queue: queue.map((row) => ({
          ...row,
          bedCode: row.bedId ? (roster.beds.find((b) => b.id === row.bedId)?.code ?? null) : null
        })),
        desks: roster.beds
          .filter((b) => b.kind === 'EXAM_DESK')
          .map((b) => ({
            id: b.id,
            code: b.code,
            name: b.name,
            available: b.admin === 'ACTIVE' && b.state === 'READY'
          })),
        examiners: roster.employees
          .filter((e) => e.canExamine && e.employment === 'ACTIVE')
          .map((e) => ({
            id: e.id,
            code: e.code,
            name: e.name,
            available: e.duty === 'ON_DUTY' && !e.pending
          })),
        holds
      }
    })
  }
}
