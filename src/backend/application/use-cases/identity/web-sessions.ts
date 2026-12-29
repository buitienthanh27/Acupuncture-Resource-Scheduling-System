import { DomainError } from '../../../domain/shared/domain-error.js'
import { absoluteMs, validate } from '../../../domain/identity/permissions.js'
import { positions, selectPosition, type ActivePosition, type Position } from '../../../domain/identity/positions.js'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { WebDependencies, WebPrincipal } from '../../ports/workstations.js'
import type { Store } from '../../ports/identity.js'
import { trustedStation } from './workstations.js'

type Context = Awaited<ReturnType<typeof trustedStation>>
type AccountRef = { id: string; employeeId: string | null; version: number }
export type WebCredential = { fingerprint: string; digest: string; subject?: string; action?: string }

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

async function audit(store: Store, actor: ActivePosition, stationId: string, event: string, at: number) {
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
  actor: ActivePosition,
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
      if (!matches || user.limited) return null
      const actor = await activePosition(d, tx, ctx, user, position)
      return replace(d, ctx, user, actor, user.now + absoluteMs, 'WEB_LOGIN')
    })
    return issued(d, result)
  }
}

async function current(d: WebDependencies, tx: Tx, credential: WebCredential, exclusive: boolean, exit?: string) {
  const ctx = await trustedStation(d, tx, credential.fingerprint, exclusive)
  const session = await ctx.devices.current(credential.digest, ctx.station.id, ctx.station.epoch)
  if (
    !session ||
    (credential.subject && credential.subject !== session.id) ||
    session.stationId !== ctx.station.id ||
    session.limited
  )
    throw new DomainError('UNAUTHENTICATED')
  validate(session)
  if (session.completionExitId && exit !== 'logout' && exit !== session.completionExitId)
    throw new DomainError('UNAUTHENTICATED')
  const actor = await activePosition(d, tx, ctx, session, session.position)
  if (credential.action && actor.actions && !actor.actions.includes(credential.action))
    throw new DomainError('FORBIDDEN')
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
      const { ctx, actor, session } = await current(this.d, tx, credential, true, key)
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
      const { ctx, session, actor } = await current(this.d, tx, credential, true)
      const account = await ctx.store.account('id', session.id)
      if (!account || !(await this.d.secrets.verify(password, account.hash))) throw new DomainError('FORBIDDEN')
      const hash = await this.d.secrets.hash(next)
      validate({ ...session, now: await ctx.devices.now() })
      await ctx.store.password(session.id, hash, false)
      await ctx.store.revoke(session.id)
      await audit(ctx.store, actor, ctx.station.id, 'PASSWORD_CHANGED', session.now)
      return session.id
    })
    this.d.revokeStreams(id)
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
      const { ctx, session, actor } = await current(this.d, tx, credential, true, 'logout')
      await ctx.store.revoke(session.id, session.sessionId)
      await audit(ctx.store, actor, session.stationId, 'WEB_LOGOUT', session.now)
      return session
    })
    this.d.revokeStreams(ended.id, ended.sessionId)
  }
}
