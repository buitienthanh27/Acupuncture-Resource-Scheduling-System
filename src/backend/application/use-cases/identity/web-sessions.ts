import { DomainError } from '../../../domain/shared/domain-error.js'
import { absoluteMs, idleMs, validate } from '../../../domain/identity/permissions.js'
import { positions, selectPosition, type ActivePosition, type Position } from '../../../domain/identity/positions.js'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { WebDependencies, WebPrincipal } from '../../ports/workstations.js'
import type { Store } from '../../ports/identity.js'
import { trustedStation } from './workstations.js'

type Context = Awaited<ReturnType<typeof trustedStation>>
type AccountRef = { id: string; employeeId: string | null; version: number }
export type WebCredential = {
  fingerprint: string
  digest: string
  subject?: string
  action?: string | readonly string[]
}

export async function activePosition(
  d: WebDependencies,
  tx: Tx,
  { devices }: Pick<Context, 'devices'>,
  account: AccountRef,
  requested: Position | undefined
) {
  const grants = await devices.positions(account.id, account.employeeId)
  const employee = account.employeeId ? await d.employee(tx, account.employeeId) : null
  if (account.employeeId && employee?.employeeId !== account.employeeId) throw new DomainError('INVALID_EMPLOYEE_LINK')
  const role = requested ?? positions.find((position) => grants.some((g) => g.position === position))
  if (!role) throw new DomainError('FORBIDDEN')
  const medicalStaff = grants.some((g) => g.position === role && g.medicalStaff)
  return selectPosition(account.id, grants, role, employee && { ...employee, accountId: account.id, medicalStaff })
}

type Occupant = Pick<ActivePosition, 'accountId' | 'employeeId'> & { position: Position | 'MANAGEMENT' }

async function audit(store: Store, actor: Occupant, stationId: string, event: string, at: number) {
  await store.audit(
    {
      event,
      at,
      actor: actor.accountId,
      entity: stationId,
      reason: event,
      before: null,
      after: { station: stationId, employeeId: actor.employeeId, position: actor.position }
    },
    []
  )
}

// A login or position change replaces the previous occupant of this workstation only.
async function replace(
  d: WebDependencies,
  ctx: Context,
  account: AccountRef,
  actor: Occupant,
  expires: number,
  event: string
) {
  const { station, devices, store } = ctx
  const now = await devices.now()
  const until = Math.min(expires, station.expires, now + absoluteMs)
  if (until <= now) throw new DomainError('UNAUTHENTICATED')
  const ended = await devices.endSessions(station.id)
  const token = d.secrets.random()
  await devices.issue({
    user: actor.accountId,
    position: actor.position,
    stationId: station.id,
    version: account.version,
    epoch: station.epoch,
    digest: d.secrets.digest(token),
    expires: until
  })
  await audit(store, actor, station.id, event, now)
  return { ended, token, expires: until, position: actor.position }
}

function issued(d: WebDependencies, result: Awaited<ReturnType<typeof replace>> | null) {
  if (!result) throw new DomainError('UNAUTHENTICATED')
  const { ended, ...response } = result
  for (const entry of ended) d.revokeStreams(entry.user, entry.session)
  return response
}

export class WebLogin {
  constructor(private readonly d: WebDependencies) {}
  async execute(fingerprint: string, username: string, password: string, position: Position | undefined) {
    const d = this.d
    const result = await d.uow.run(async (tx) => {
      const ctx = await trustedStation(d, tx, fingerprint, true)
      const user = await ctx.store.account('username', username)
      const matches = await d.secrets.verify(password, user?.hash ?? '')
      if (!user || !user.active || user.locked) return null
      // Persist failed attempts even though the request will be rejected.
      await ctx.store.loginAttempt(user.id, matches, d.failureLimit, d.cooldownMs)
      if (!matches || (user.limited && (!user.until || user.now >= user.until))) return null
      // No client-selected management position. Existing clinical grants never
      // contribute to this session, nor can a legacy team lead enter it.
      const manager = !position && user.roles.length === 1 && (user.roles[0] === 'OWNER' || user.roles[0] === 'ADMIN')
      const actor = manager
        ? { accountId: user.id, employeeId: null, position: 'MANAGEMENT' as const }
        : await activePosition(d, tx, ctx, user, position)
      const expires = user.limited ? user.until! : user.now + absoluteMs
      const session = await replace(d, ctx, user, actor, expires, 'WEB_LOGIN')
      return { ...session, requiresPasswordChange: user.limited }
    })
    const session = issued(d, result)
    if (!result?.requiresPasswordChange) {
      if (session.position === 'MANAGEMENT') return { token: session.token, expires: session.expires, management: true }
      return session
    }
    return { token: session.token, expires: session.expires, requiresPasswordChange: true }
  }
}

async function current(
  d: WebDependencies,
  tx: Tx,
  credential: WebCredential,
  exclusive: boolean,
  options: { exit?: string; allowLimited?: boolean } = {}
) {
  const { exit, allowLimited } = options
  const ctx = await trustedStation(d, tx, credential.fingerprint, exclusive)
  const session = await ctx.devices.current(credential.digest, ctx.station.id, ctx.station.epoch)
  if (!session || (credential.subject && credential.subject !== session.id) || session.stationId !== ctx.station.id)
    throw new DomainError('UNAUTHENTICATED')
  validate(session, undefined, allowLimited)
  if (session.completionExitId && exit !== 'logout' && exit !== session.completionExitId)
    throw new DomainError('UNAUTHENTICATED')
  const actor = await activePosition(d, tx, ctx, session, session.position)
  if (credential.action && actor.actions) {
    const required = typeof credential.action === 'string' ? [credential.action] : credential.action
    const granted = actor.actions
    if (!required.every((action) => granted.includes(action))) throw new DomainError('FORBIDDEN')
  }
  return { ctx, session, actor }
}

// One transaction retains the locks while the caller checks the object assignment
// and writes. A background read (including a heartbeat) never touches last_seen_at.
export class WithWebSession {
  constructor(private readonly d: WebDependencies) {}
  async prepareExit(
    credential: WebCredential,
    key: string,
    work: (tx: Tx, actor: ActivePosition, stationId: string) => Promise<void>
  ) {
    const { id, sessionId } = await this.d.uow.run(async (tx) => {
      const { ctx, actor, session } = await current(this.d, tx, credential, true)
      await work(tx, actor, session.stationId)
      validate({ ...session, now: await ctx.devices.now() })
      await ctx.devices.prepareExit(session.sessionId, key)
      return session
    })
    this.d.revokeStreams(id, sessionId)
  }
  async finishExit<T>(
    credential: WebCredential,
    key: string,
    work: (tx: Tx, actor: ActivePosition, stationId: string) => Promise<T>
  ) {
    const { session, result } = await this.d.uow.run(async (tx) => {
      const { ctx, actor, session } = await current(this.d, tx, credential, true, { exit: key })
      const result = await work(tx, actor, session.stationId)
      validate({ ...session, now: await ctx.devices.now() })
      await ctx.store.revoke(session.id, session.sessionId)
      await audit(ctx.store, actor, session.stationId, 'WEB_LOGOUT', session.now)
      return { session, result }
    })
    this.d.revokeStreams(session.id, session.sessionId)
    return result
  }
  async changePassword(credential: WebCredential, password: string, next: string) {
    if (next === password || next.length < 12 || next.length > 256) throw new DomainError('INVALID_PASSWORD')
    const id = await this.d.uow.run(async (tx) => {
      const { ctx, session, actor } = await current(this.d, tx, credential, true, { allowLimited: true })
      const account = await ctx.store.account('id', session.id)
      if (!account || !(await this.d.secrets.verify(password, account.hash))) throw new DomainError('FORBIDDEN')
      const hash = await this.d.secrets.hash(next)
      validate({ ...session, now: await ctx.devices.now() }, undefined, true)
      await ctx.store.password(session.id, hash, false)
      await ctx.store.revoke(session.id)
      await audit(ctx.store, actor, ctx.station.id, 'PASSWORD_CHANGED', session.now)
      return session.id
    })
    this.d.revokeStreams(id)
  }
  // Limited sessions can see only their identity and password deadline. Never call a business callback.
  profile(credential: WebCredential, activity: boolean, importEnabled: (tx: Tx) => Promise<boolean>) {
    return this.d.uow.run(async (tx) => {
      const { ctx, actor, session } = await current(this.d, tx, credential, false, { allowLimited: true })
      const info = {
        id: session.id,
        displayName: session.displayName,
        expires: session.expires,
        idleUntil: Math.min(session.expires, (activity ? session.now : session.lastActivity) + idleMs),
        requiresPasswordChange: session.limited
      }
      if (session.limited)
        return {
          ...info,
          roles: [],
          positions: [],
          idleUntil: Math.min(session.expires, session.lastActivity + idleMs)
        }
      const positions = (await ctx.devices.positions(session.id, session.employeeId)).map((g) => g.position)
      const workbook = actor.workbook && !(await importEnabled(tx)) ? { workbook: [] } : {}
      validate({ ...session, now: await ctx.devices.now() })
      if (activity) await ctx.store.touch(session.sessionId)
      return { ...actor, ...workbook, ...info, roles: [actor.position], positions }
    })
  }
  execute<T>(
    credential: WebCredential,
    activity: boolean,
    work: (
      tx: Tx,
      actor: ActivePosition,
      session: Pick<WebPrincipal, 'sessionId' | 'stationId' | 'expires' | 'displayName' | 'lastActivity'> & {
        positions: Position[]
      }
    ) => Promise<T>
  ) {
    return this.d.uow.run(async (tx) => {
      const { ctx, actor, session } = await current(this.d, tx, credential, false)
      const result = await work(tx, actor, {
        sessionId: session.sessionId,
        stationId: session.stationId,
        expires: session.expires,
        ...(session.displayName ? { displayName: session.displayName } : {}),
        lastActivity: activity ? session.now : session.lastActivity,
        positions: (await ctx.devices.positions(session.id, session.employeeId)).map((g) => g.position)
      })
      validate({ ...session, now: await ctx.devices.now() })
      if (activity) await ctx.store.touch(session.sessionId)
      return result
    })
  }
}

export class ChangeWebPosition {
  constructor(private readonly d: WebDependencies) {}
  async execute(credential: WebCredential, position: Position) {
    const d = this.d
    const result = await d.uow.run(async (tx) => {
      const { ctx, session } = await current(d, tx, credential, true)
      const actor = await activePosition(d, tx, ctx, session, position)
      return replace(d, ctx, session, actor, session.expires, 'WEB_POSITION_CHANGED')
    })
    return issued(d, result)
  }
}

export class WebLogout {
  constructor(private readonly d: WebDependencies) {}
  async execute(credential: WebCredential) {
    const ended = await this.d.uow.run(async (tx) => {
      const { ctx, session, actor } = await current(this.d, tx, credential, true, {
        exit: 'logout',
        allowLimited: true
      })
      await ctx.store.revoke(session.id, session.sessionId)
      await audit(ctx.store, actor, session.stationId, 'WEB_LOGOUT', session.now)
      return session
    })
    this.d.revokeStreams(ended.id, ended.sessionId)
  }
}
