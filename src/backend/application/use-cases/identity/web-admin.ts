import { DomainError } from '../../../domain/shared/domain-error.js'
import { workflowAccess } from '../../../domain/identity/workflow.js'
import { protectOwner } from '../../../domain/identity/permissions.js'
import { personalGrants, selectPosition } from '../../../domain/identity/positions.js'
import type { AssignmentInput, Templates, WebAdmin } from '../../ports/browser.js'
import type { Settings, SettingsStore } from '../../contracts/resources.js'
import type { TransactionContext } from '../../../domain/shared/transaction-context.js'
import type { UserData } from '../../ports/identity.js'
import type { WebDependencies } from '../../ports/workstations.js'
import { authenticated, binding } from './accounts.js'

export class ReadDirectory {
  constructor(
    private readonly d: WebDependencies,
    private readonly repo: WebAdmin
  ) {}
  execute(hash: string) {
    return this.d.uow.run(async (tx) => {
      const actor = await authenticated(this.d, this.d.scope.forTransaction(tx), hash, { permission: 'users:manage' })
      return { actorId: actor.id, accounts: await this.repo.directory(tx), personalGrants }
    })
  }
}

type Profile = UserData & { grants: AssignmentInput[] }
export class SaveWebAccount {
  constructor(
    private readonly d: WebDependencies,
    private readonly repo: WebAdmin,
    private readonly templates: Templates
  ) {}
  // Emergency lock must work even if an employee or a template was retired.
  async lock(hash: string, id: string, version: number) {
    await this.d.uow.run(async (tx) => {
      const store = this.d.scope.forTransaction(tx)
      const actor = await authenticated(this.d, store, hash, { permission: 'users:manage' })
      if (id === actor.id) throw new DomainError('FORBIDDEN')
      const before = await store.account('id', id)
      if (!before?.active || before.version !== version) throw new DomainError('STALE_REVISION')
      protectOwner(before.roles, [])
      await this.repo.suspend(tx, id)
      await store.revoke(id)
      await store.audit(
        {
          actor: actor.id,
          event: 'USER_CHANGED',
          entity: id,
          at: 0,
          reason: 'USER_CHANGED',
          before: { active: true },
          after: { active: false }
        },
        actor.roles
      )
    })
    this.d.revokeStreams(id)
  }
  async execute(hash: string, profile: Profile, target?: { id: string; expectedVersion: number; active: boolean }) {
    const result = await this.d.uow.run(async (tx) => {
      const store = this.d.scope.forTransaction(tx)
      const actor = await authenticated(this.d, store, hash, { permission: 'users:manage' })
      const { grants, roles, employeeId } = profile
      if (
        target?.id === actor.id ||
        !!roles.length === !!grants.length ||
        new Set(roles).size !== roles.length ||
        new Set(grants.map((g) => g.position)).size !== grants.length
      )
        throw new DomainError('FORBIDDEN')
      // Always lock templates before recipients, as in ManageTemplate.
      for (const g of [...grants].sort((a, b) => (a.templateId ?? '').localeCompare(b.templateId ?? ''))) {
        if (!!g.templateId !== !!g.templateVersion) throw new DomainError('INVALID_DATA')
        if (g.templateId) {
          const selected = await this.templates.lock(tx, g.templateId)
          if (!selected?.active || selected.position !== g.position || selected.version !== g.templateVersion)
            throw new DomainError('STALE_REVISION')
        }
        if (
          new Set(g.permissions).size !== g.permissions.length ||
          g.permissions.some((key) => !personalGrants[g.position].includes(key)) ||
          (g.permissions.includes('MEASURE') && !g.medicalStaff)
        )
          throw new DomainError('FORBIDDEN')
      }
      const before = target ? await store.account('id', target.id) : null
      if (target && (!before || before.version !== target.expectedVersion)) throw new DomainError('STALE_REVISION')
      protectOwner(before?.roles ?? [], roles)
      if (before && (before.username !== profile.username || (before.active && !target?.active)))
        throw new DomainError('INVALID_DATA')
      const employee = employeeId ? await this.d.employee(tx, employeeId) : null
      if (employeeId && !employee?.active) throw new DomainError('INVALID_EMPLOYEE_LINK')
      for (const g of grants) {
        if ((g.medicalStaff || g.position === 'GUIDE') && !employee) throw new DomainError('INVALID_EMPLOYEE_LINK')
        const accountId = target?.id ?? 'new'
        selectPosition(accountId, [g], g.position, employee && { ...employee, medicalStaff: g.medicalStaff, accountId })
      }
      const prior = before
        ? {
            roles: before.roles,
            employeeId: before.employeeId,
            active: before.active,
            grants: await this.repo.grants(tx, before.id)
          }
        : null
      const temporaryPassword = target ? null : this.d.secrets.random()
      const id = target?.id ?? (await store.create(profile, await this.d.secrets.hash(temporaryPassword!), actor.id))
      if (target) {
        await store.update(id, profile, target.active, actor.id)
        await store.revoke(id)
      }
      await this.repo.replace(tx, id, grants, actor.id)
      const event = target ? 'USER_CHANGED' : 'CREDENTIAL_ISSUED'
      await store.audit(
        {
          actor: actor.id,
          event,
          entity: id,
          at: 0,
          reason: event,
          before: prior,
          after: { roles, employeeId, active: target?.active ?? true, grants }
        },
        actor.roles
      )
      return temporaryPassword ? { id, temporaryPassword } : { id }
    })
    if (target) this.d.revokeStreams(target.id)
    return result
  }
}

export class ActiveSessions {
  constructor(
    private readonly d: WebDependencies,
    private readonly repo: WebAdmin
  ) {}
  async execute(hash: string, id?: string) {
    const result = await this.d.uow.run(async (tx) => {
      const store = this.d.scope.forTransaction(tx)
      const actor = await authenticated(this.d, store, hash, { permission: 'users:manage' })
      if (!actor.roles.includes('OWNER') || actor.sessionId === id) throw new DomainError('FORBIDDEN')
      const { epoch } = await binding(this.d, store)
      if (!id) return { sessions: await this.repo.sessions(tx, epoch, actor.sessionId) }
      const ended = await this.repo.revoke(tx, epoch, id)
      if (!ended) throw new DomainError('STALE_REVISION')
      await store.audit(
        {
          actor: actor.id,
          event: 'SESSION_REVOKED',
          entityType: 'session',
          entity: id,
          at: 0,
          reason: 'SESSION_REVOKED',
          before: { userId: ended.user, active: true },
          after: { active: false }
        },
        actor.roles
      )
      return ended
    })
    if ('user' in result) this.d.revokeStreams(result.user, id)
    return result
  }
}

type Selection = Omit<Settings, 'dedicated' | 'periodVersion' | 'services' | 'allocation'> & {
  services?: boolean | undefined
  allocation?: boolean | undefined
  pendingDrafts?: number | undefined
}
export class WorkflowSettings {
  constructor(
    private readonly d: WebDependencies,
    private readonly repo: SettingsStore<TransactionContext>,
    private readonly drafts: { pendingCount(tx: TransactionContext): Promise<number> }
  ) {}
  async features(hash: string, permission: 'history:preview' | 'simulations:run' | 'events:board') {
    const gates = workflowAccess(await this.execute(hash, undefined, permission))
    return {
      history: gates.history,
      simulation: gates.simulation,
      services: gates.viewServices,
      allocation: gates.viewAllocation
    }
  }
  execute(hash: string, next?: Selection, checkFeature?: 'history:preview' | 'simulations:run' | 'events:board') {
    return this.d.uow.run(async (tx) => {
      const store = this.d.scope.forTransaction(tx)
      const actor = await authenticated(this.d, store, hash, { permission: checkFeature ?? 'users:manage' })
      const prior = await this.repo.read(tx, !!next)
      if (!next) return checkFeature ? prior : { ...prior, pendingDrafts: await this.drafts.pendingCount(tx) }
      if (checkFeature || next.epoch !== prior.epoch || next.version !== prior.version)
        throw new DomainError('STALE_REVISION')
      // The settings lock can wait behind a calendar edit. Recheck the session before writing.
      const authorized = await authenticated(this.d, store, hash, { permission: 'users:manage' })
      if (authorized.id !== actor.id) throw new DomainError('UNAUTHENTICATED')
      const { pendingDrafts, ...selection } = next
      if (prior.drafts && !next.drafts && (pendingDrafts ?? 0) !== (await this.drafts.pendingCount(tx)))
        throw new DomainError('STALE_REVISION')
      const result = await this.repo.save(tx, {
        ...prior,
        ...selection,
        services: selection.services ?? prior.services,
        allocation: selection.allocation ?? prior.allocation
      })
      await store.audit(
        {
          actor: actor.id,
          event: 'WORKFLOW_SETTINGS_CHANGED',
          at: 0,
          reason: 'WORKFLOW_SETTINGS_CHANGED',
          before: prior,
          after: result
        },
        authorized.roles
      )
      return result
    })
  }
}
