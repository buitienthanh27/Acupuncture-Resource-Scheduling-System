import { DomainError } from '../../../domain/shared/domain-error.js'
import { absoluteMs, protectOwner, validate, type Principal, type Role } from '../../../domain/identity/permissions.js'
import type { Account, Authorization, Dependencies, Store, UserData } from '../../ports/identity.js'

function ensure(ok: unknown, code = 'UNAUTHENTICATED'): asserts ok {
  if (!ok) throw new DomainError(code)
}

export async function binding(d: Dependencies, store: Store, lock = false, review = false) {
  const state = await store.binding(lock)
  ensure(state.id === d.datasetId && (review || !state.recovery), 'CATALOG_UNAVAILABLE')
  return state
}

function transaction<T>(d: Dependencies, work: (store: Store) => Promise<T>) {
  return d.uow.run((tx) => work(d.scope.forTransaction(tx)))
}

export async function authenticated(d: Dependencies, store: Store, digest: string, options: Authorization = {}) {
  await binding(d, store)
  return validate(
    await store.session(digest, options.updateAccount ? 'update-account' : 'share'),
    options.permission,
    options.limited
  )
}

function log(
  store: Store,
  user: Pick<Principal, 'id' | 'roles'>,
  event: string,
  entity = user.id,
  before: unknown = null,
  after: unknown = null
) {
  return store.audit({ actor: user.id, entity, event, at: 0, reason: event, before, after }, user.roles)
}

function safeAccount(account: Account) {
  const { id, active, roles, employeeId, version } = account
  return { id, active, roles, employeeId, version }
}

function validPassword(password: string) {
  ensure(password.length >= 12 && password.length <= 256, 'INVALID_PASSWORD')
}

export class Login {
  constructor(private readonly d: Dependencies) {}
  async execute(username: string, password: string) {
    const d = this.d
    const result = await transaction(d, async (store) => {
      const state = await binding(d, store, false, true)
      const user = await store.account('username', username)
      const matches = await d.secrets.verify(password, user?.hash ?? '')
      if (!user || !user.active || user.locked) return null
      if (
        state.recovery &&
        (user.limited || (!user.roles.includes('OWNER') && !(await store.approvedReviewer(state.epoch, user.id))))
      )
        return null
      const authorized = matches && (!user.limited || (user.until !== null && user.now < user.until))
      await store.loginAttempt(user.id, authorized, d.failureLimit, d.cooldownMs)
      if (!authorized || (!user.limited && !user.roles.length)) return null
      const token = d.secrets.random()
      const expires = Math.min(user.now + absoluteMs, user.limited ? user.until! : Infinity)
      await store.issue(user.id, d.secrets.digest(token), expires, state.epoch)
      await log(store, user, 'LOGIN')
      return { token, expires, requiresPasswordChange: user.limited, ...(state.recovery ? { recovery: true } : {}) }
    })
    ensure(result)
    return result
  }
}

export class ValidateSession {
  constructor(private readonly d: Dependencies) {}
  execute(digest: string, activity = false, review = false) {
    return transaction(this.d, async (store) => {
      const state = await binding(this.d, store, false, review)
      const validateCurrent = async () => validate(await store.session(digest, 'share'), undefined, true)
      const session = await validateCurrent()
      if (state.recovery)
        ensure(
          !session.limited &&
            (session.roles.includes('OWNER') || (await store.approvedReviewer(state.epoch, session.id)))
        )
      if (activity) await store.touch(session.sessionId)
      return { ...(activity ? await validateCurrent() : session), ...(state.recovery ? { recovery: true } : {}) }
    })
  }
}

export class Logout {
  constructor(private readonly d: Dependencies) {}
  async execute(digest: string) {
    const session = await transaction(this.d, async (store) => {
      await binding(this.d, store, false, true)
      const who = validate(await store.session(digest, 'share'), undefined, true)
      await store.revoke(who.id, who.sessionId)
      await log(store, who, 'LOGOUT')
      return who
    })
    this.d.revokeStreams(session.id, session.sessionId)
  }
}

export class ManageUser {
  constructor(private readonly d: Dependencies) {}
  list(digest: string) {
    return transaction(this.d, async (store) => {
      await authenticated(this.d, store, digest, { permission: 'users:manage' })
      return store.list()
    })
  }
  async execute(digest: string, id: string, version: number, data: UserData, active: boolean) {
    await transaction(this.d, async (store) => {
      const actor = await authenticated(this.d, store, digest, { permission: 'users:manage' })
      const user = await store.account('id', id)
      ensure(user, 'NOT_FOUND')
      ensure(actor.id !== id, 'FORBIDDEN')
      protectOwner(user.roles, data.roles)
      ensure(user.version === version, 'STALE_REVISION')
      await store.update(id, data, active, actor.id)
      await store.revoke(id)
      await log(store, actor, 'USER_CHANGED', id, safeAccount(user), {
        roles: data.roles,
        employeeId: data.employeeId,
        active
      })
    })
    this.d.revokeStreams(id)
  }
}

export class IssueTemporaryPassword {
  constructor(private readonly d: Dependencies) {}
  execute(digest: string, data: UserData) {
    return transaction(this.d, async (store) => {
      const actor = await authenticated(this.d, store, digest, { permission: 'users:manage' })
      protectOwner([], data.roles)
      const temporaryPassword = this.d.secrets.random()
      const id = await store.create(data, await this.d.secrets.hash(temporaryPassword), actor.id)
      await log(store, actor, 'CREDENTIAL_ISSUED', id, null, { roles: data.roles, employeeId: data.employeeId })
      return { id, temporaryPassword }
    })
  }
}

export class ResetTemporaryPassword {
  constructor(private readonly d: Dependencies) {}
  async execute(digest: string, id: string, version: number) {
    const result = await transaction(this.d, async (store) => {
      const actor = await authenticated(this.d, store, digest, { permission: 'users:manage' })
      const user = await store.account('id', id)
      ensure(user, 'NOT_FOUND')
      ensure(actor.id !== id && user.active, 'FORBIDDEN')
      protectOwner(user.roles, [])
      ensure(user.version === version, 'STALE_REVISION')
      const temporaryPassword = this.d.secrets.random()
      await store.password(id, await this.d.secrets.hash(temporaryPassword), true)
      await store.revoke(id)
      await log(store, actor, 'CREDENTIAL_RESET', id)
      return { temporaryPassword }
    })
    this.d.revokeStreams(id)
    return result
  }
}

export class ChangeOwnPassword {
  constructor(private readonly d: Dependencies) {}
  async execute(digest: string, current: string, password: string) {
    validPassword(password)
    ensure(password !== current, 'INVALID_PASSWORD')
    const id = await transaction(this.d, async (store) => {
      const who = await authenticated(this.d, store, digest, {
        permission: 'auth:password:change',
        updateAccount: true
      })
      const account = await store.account('id', who.id)
      ensure(account && (await this.d.secrets.verify(current, account.hash)))
      const hash = await this.d.secrets.hash(password)
      await authenticated(this.d, store, digest, { permission: 'auth:password:change', updateAccount: true })
      await store.password(who.id, hash, false)
      await store.revoke(who.id)
      await log(store, who, 'PASSWORD_CHANGED')
      return who.id
    })
    this.d.revokeStreams(id)
  }
}

export class InitializeOwner {
  constructor(private readonly d: Dependencies) {}
  execute(profile: Pick<UserData, 'username' | 'displayName'>, password: string, verifiedDataset: string | null) {
    validPassword(password)
    ensure(verifiedDataset && verifiedDataset === this.d.datasetId, 'FORBIDDEN')
    return transaction(this.d, async (store) => {
      const state = await binding(this.d, store, true)
      ensure((await store.list()).length === 0, 'ALREADY_INITIALIZED')
      const recoveryCode = this.d.secrets.random()
      const roles: Role[] = ['OWNER']
      const id = await store.create(
        { ...profile, employeeId: null, roles },
        await this.d.secrets.hash(password),
        null,
        { digest: this.d.secrets.digest(recoveryCode), epoch: state.epoch }
      )
      await log(store, { id, roles }, 'OWNER_INITIALIZED')
      return { id, recoveryCode }
    })
  }
}

export class RecoverOwner {
  constructor(private readonly d: Dependencies) {}
  async execute(username: string, code: string, password: string) {
    validPassword(password)
    const result = await transaction(this.d, async (store) => {
      const state = await binding(this.d, store)
      const user = await store.account('username', username)
      ensure(
        user?.active &&
          user.roles.includes('OWNER') &&
          user.recoveryEpoch === state.epoch &&
          user.recoveryHash === this.d.secrets.digest(code)
      )
      const recoveryCode = this.d.secrets.random()
      await store.password(user.id, await this.d.secrets.hash(password), false)
      await store.recoveryCode(user.id, this.d.secrets.digest(recoveryCode), state.epoch)
      await store.revoke(user.id)
      await log(store, user, 'OWNER_RECOVERED')
      return { id: user.id, recoveryCode }
    })
    this.d.revokeStreams(result.id)
    return result
  }
}

export class ReplaceOwnerCode {
  constructor(private readonly d: Dependencies) {}
  execute(digest: string, password: string) {
    return transaction(this.d, async (store) => {
      const who = await authenticated(this.d, store, digest, { updateAccount: true })
      ensure(who.roles.includes('OWNER'), 'FORBIDDEN')
      const account = await store.account('id', who.id)
      ensure(account && (await this.d.secrets.verify(password, account.hash)))
      const state = await binding(this.d, store)
      const recoveryCode = this.d.secrets.random()
      await store.recoveryCode(who.id, this.d.secrets.digest(recoveryCode), state.epoch)
      await log(store, who, 'OWNER_CODE_REPLACED')
      return { recoveryCode }
    })
  }
}
