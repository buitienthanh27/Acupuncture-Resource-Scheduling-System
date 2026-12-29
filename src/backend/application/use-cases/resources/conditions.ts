import type { Conditions } from '../../ports/conditions.js'
import type { Dependencies, Identity } from '../../ports/resources.js'
import { check } from '../../../domain/resources/resources.js'
import { validateTemplate, type ConditionChange } from '../../../domain/resources/conditions.js'
import { command, first, verifyBinding, version } from './command.js'

export class ReadConditions {
  constructor(
    private readonly d: Dependencies,
    private readonly store: Conditions
  ) {}
  execute(actor: string) {
    return this.d.uow.run(async (tx) => {
      const repo = this.d.catalog.forTransaction(tx)
      await this.d.security.require(tx, actor, 'catalog:read')
      const state = await repo.operations(false)
      verifyBinding(state.datasetId, this.d.datasetId)
      check(!state.recovery, 'RECOVERY_REQUIRED')
      const groups = await this.store.groups(tx)
      const details = await this.store.details(tx)
      const rooms = await this.store.rooms(tx)
      const disposable = await this.store.disposable(tx)
      const templates = await this.store.templates(tx)
      const rules = await this.store.rules(tx)
      const policy = (await repo.revisions('policies')).find((r) => r.status === 'ACTIVE')
      const procedures = await repo.revisions('procedures')
      const diagnoses = await repo.revisions('diagnosis-codes')
      const packages = await repo.revisions('packages')
      const after = await repo.operations(false)
      check(!after.recovery && after.epoch === state.epoch, 'RECOVERY_REQUIRED')
      check(after.revision === state.revision, 'STALE_REVISION')
      return {
        actorId: actor,
        configVersion: state.configVersion,
        revision: state.revision,
        recoveryEpoch: state.epoch,
        groups,
        details,
        rooms,
        disposable,
        templates,
        rules,
        policy: policy ?? null,
        procedures: procedures.filter((p) => p.approvedAt !== null),
        diagnoses: diagnoses.filter((p) => p.approvedAt !== null),
        packages: packages.filter((p) => p.status === 'ACTIVE')
      }
    })
  }
}

export class ChangeCondition {
  constructor(
    private readonly d: Dependencies,
    private readonly store: Conditions
  ) {}
  execute(who: Identity, input: ConditionChange) {
    const room =
      input.kind === 'room' || input.kind === 'editRoom' || (input.kind === 'remove' && input.entity === 'room')
    return command(
      this.d,
      who,
      room ? 'resources:manage' : 'clinical:approve',
      'CONDITION_' + input.kind.toUpperCase(),
      input,
      async (repo, tx) => async () => {
        if (input.kind === 'approvePair') {
          const group = first((await this.store.groups(tx)).filter((g) => g.id === input.groupId))
          check(group.active, 'RETIRED')
          const active = (await repo.revisions('procedures')).filter(
            (p) => p.status === 'ACTIVE' && p.approvedAt !== null
          )
          const machine = active.find((p) => p.id === input.machineVersionId)
          const direct = active.find((p) => p.id === input.directVersionId)
          check(
            machine?.kind === 'procedures' &&
              direct?.kind === 'procedures' &&
              machine.procedureId !== direct.procedureId &&
              machine.data.requiredDeviceType &&
              machine.data.steps.map((s) => s.stepKind).join(',') === 'SETUP_DIRECT,MACHINE_RUN,CLOSEOUT' &&
              direct.data.steps.length === 1 &&
              direct.data.steps[0]?.stepKind === 'DIRECT',
            'INVALID_PAIR'
          )
          const before =
            (await this.store.rules(tx)).find(
              (r) =>
                r.groupId === group.id &&
                !r.endedAt &&
                r.machineVersionId === machine.id &&
                r.directVersionId === direct.id
            ) ?? null
          check((before?.id ?? null) === input.previousId, 'STALE_REVISION')
          if (before) await this.store.endRule(tx, before.id)
          return { before, after: await this.store.approveRule(tx, input, who.actor) }
        }
        if (input.kind === 'retirePair') {
          const before = first((await this.store.rules(tx)).filter((r) => r.id === input.id))
          check(!before.endedAt, 'STALE_REVISION')
          await this.store.endRule(tx, before.id)
          return { before, after: { id: before.id, active: false } }
        }
        if (input.kind === 'remove') {
          check(await this.store.disposable(tx), 'FORBIDDEN')
          const rows =
            input.entity === 'group'
              ? await this.store.groups(tx)
              : input.entity === 'room'
                ? await this.store.rooms(tx)
                : await this.store.details(tx)
          const before = first<{ id: string; version: number }>(rows.filter((r) => r.id === input.id))
          version(before.version, input.version)
          await this.store.remove(tx, input.entity, input.id, input.version)
          return { before, after: { id: input.id, entity: input.entity, deleted: true } }
        }
        if (input.kind === 'room' || input.kind === 'editRoom') {
          const before =
            input.kind === 'room' ? null : first((await this.store.rooms(tx)).filter((r) => r.id === input.id))
          if (input.kind === 'editRoom') version(before!.version, input.version)
          const value = {
            id: before?.id ?? this.d.uid(),
            code: input.kind === 'room' ? input.code : before!.code,
            name: input.name,
            notes: input.notes,
            version: before?.version ?? 1
          }
          return { before, after: await this.store.saveRoom(tx, value, !before) }
        }
        if (input.kind === 'detail' || input.kind === 'editDetail') {
          const parent = first((await this.store.groups(tx)).filter((r) => r.id === input.groupId))
          check(parent.active, 'RETIRED')
          const before =
            input.kind === 'detail' ? null : first((await this.store.details(tx)).filter((r) => r.id === input.id))
          if (input.kind === 'editDetail') version(before!.version, input.version)
          const value = {
            id: before?.id ?? this.d.uid(),
            code: input.kind === 'detail' ? input.code : before!.code,
            groupId: parent.id,
            active: input.kind === 'detail' || input.active,
            version: before?.version ?? 1,
            name: input.name,
            notes: input.notes
          }
          return { before, after: await this.store.saveDetail(tx, value, !before) }
        }
        if (input.kind === 'group') {
          const after = await this.store.create(tx, {
            id: this.d.uid(),
            code: input.code,
            name: input.name,
            notes: input.notes,
            active: true,
            version: 1
          })
          return { before: null, after }
        }
        const group = first((await this.store.groups(tx)).filter((g) => g.id === input.id))
        version(group.version, input.version)
        if (input.kind === 'update') {
          const after = await this.store.update(tx, {
            ...group,
            name: input.name,
            notes: input.notes,
            active: input.active
          })
          if (!after.active) {
            await this.store.withdraw(tx, group.id)
            for (const rule of await this.store.rules(tx)) {
              if (rule.groupId === group.id && !rule.endedAt) await this.store.endRule(tx, rule.id)
            }
          }
          return { before: group, after }
        }
        check(group.active, 'RETIRED')
        const before = (await this.store.templates(tx, group.id)).find((t) => !t.endedAt) ?? null
        if (input.kind === 'publish') {
          const policy = (await repo.revisions('policies')).find((p) => p.kind === 'policies' && p.status === 'ACTIVE')
          validateTemplate(input.template, policy?.kind === 'policies' ? policy.data.maxOrderProcedures : null)
          const activeIds = async (kind: 'procedures' | 'diagnosis-codes') =>
            new Set((await repo.revisions(kind)).filter((r) => r.status === 'ACTIVE').map((r) => r.id))
          const procedures = await activeIds('procedures')
          const diagnoses = await activeIds('diagnosis-codes')
          check(
            input.template.procedures.every((id) => procedures.has(id)),
            'INACTIVE_PROCEDURE'
          )
          check(
            input.template.diagnoses.every((id) => diagnoses.has(id)),
            'INACTIVE_DIAGNOSIS'
          )
        } else check(before, 'NOT_FOUND')
        await this.store.update(tx, group)
        await this.store.withdraw(tx, group.id)
        const after =
          input.kind === 'publish'
            ? await this.store.publish(tx, group.id, input.template, who.actor)
            : { groupId: group.id, withdrawn: true }
        return { before, after }
      }
    )
  }
}
