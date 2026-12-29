import { DomainError } from '../../../domain/shared/domain-error.js'
import { checkActions, selectableActions, templateActions, type Template } from '../../../domain/identity/templates.js'
import type { WebDependencies } from '../../ports/workstations.js'
import type { Templates } from '../../ports/browser.js'
import { authenticated } from './accounts.js'

type Fields = Pick<Template, 'name' | 'actions'>
type Edit =
  | ({ kind: 'create' } & Fields & Pick<Template, 'position'>)
  | ({ id: string; expectedVersion: number } & (
      ({ kind: 'update' } & Fields) | { kind: 'stop' } | { kind: 'assign'; userId: string; expectedUserVersion: number }
    ))

export class ListTemplates {
  constructor(
    private readonly d: WebDependencies,
    private readonly repo: Templates
  ) {}
  execute(hash: string) {
    return this.d.uow.run(async (tx) => {
      await authenticated(this.d, this.d.scope.forTransaction(tx), hash, { permission: 'users:manage' })
      return {
        options: {
          ...templateActions,
          DISPATCH: selectableActions('DISPATCH'),
          RECEPTION: selectableActions('RECEPTION'),
          DOCTOR: selectableActions('DOCTOR'),
          RECORDS: selectableActions('RECORDS')
        },
        ...(await this.repo.list(tx))
      }
    })
  }
}

export class ManageTemplate {
  constructor(
    private readonly d: WebDependencies,
    private readonly repo: Templates
  ) {}
  async execute(hash: string, input: Edit) {
    const { result, affected } = await this.d.uow.run(async (tx) => {
      const store = this.d.scope.forTransaction(tx)
      const actor = await authenticated(this.d, store, hash, { permission: 'users:manage' })
      const log = (event: string, entity: string, before: unknown, after: unknown) =>
        store.audit(
          {
            actor: actor.id,
            event,
            entityType: 'position_template',
            entity,
            before,
            after,
            reason: event,
            at: 0
          },
          actor.roles
        )
      if (input.kind === 'create') {
        checkActions(input.position, input.actions)
        const result = await this.repo.create(tx, {
          id: this.d.uid(),
          name: input.name,
          actions: input.actions,
          position: input.position,
          active: true,
          version: 1
        })
        await log('ROLE_TEMPLATE_CREATED', result.id, null, result)
        return { result, affected: [] }
      }
      const prior = await this.repo.lock(tx, input.id)
      if (!prior?.active || prior.version !== input.expectedVersion) throw new DomainError('STALE_REVISION')
      if (input.kind === 'assign') {
        if (input.userId === actor.id) throw new DomainError('FORBIDDEN')
        const member = await this.repo.member(tx, input.userId, prior.position)
        if (!member) throw new DomainError('FORBIDDEN')
        if (member.version !== input.expectedUserVersion) throw new DomainError('STALE_REVISION')
        if (!member.employeeId && ['DOCTOR', 'TECHNICIAN', 'GUIDE'].includes(prior.position))
          throw new DomainError('INVALID_EMPLOYEE_LINK')
        if (member.employeeId) {
          const staff = await this.d.employee(tx, member.employeeId)
          if (
            !staff?.active ||
            (prior.position === 'DOCTOR' && !staff.canExamine) ||
            (prior.position === 'TECHNICIAN' && !staff.canTreat)
          )
            throw new DomainError('INVALID_EMPLOYEE_LINK')
        }
        await this.repo.assign(tx, input.userId, prior, actor.id)
        const result = { userId: input.userId, position: prior.position, templateId: prior.id, version: prior.version }
        await log(
          'ROLE_TEMPLATE_ASSIGNED',
          prior.id,
          { userId: input.userId, position: prior.position, templateId: member.templateId },
          result
        )
        return { result, affected: [input.userId] }
      }
      const affected = await this.repo.affected(tx, prior.id)
      if (affected.includes(actor.id)) throw new DomainError('FORBIDDEN')
      const next = { ...prior, version: prior.version + 1 }
      if (input.kind === 'stop') next.active = false
      else {
        checkActions(prior.position, input.actions)
        next.name = input.name
        next.actions = input.actions
      }
      const result = await this.repo.save(tx, next)
      await log(next.active ? 'ROLE_TEMPLATE_UPDATED' : 'ROLE_TEMPLATE_STOPPED', prior.id, prior, result)
      return { result, affected }
    })
    for (const id of affected) this.d.revokeStreams(id)
    return result
  }
}
