import { it, expect, vi } from 'vitest'
import type {
  WebDependencies,
  WorkstationAccessPort,
  WebPrincipal
} from '../../src/backend/application/ports/workstations.js'
import type { Store } from '../../src/backend/application/ports/identity.js'
import type { Principal } from '../../src/backend/domain/identity/permissions.js'
import { absoluteMs, idleMs } from '../../src/backend/domain/identity/permissions.js'
import type { Station } from '../../src/backend/domain/identity/station.js'
import type { TransactionContext } from '../../src/backend/domain/shared/transaction-context.js'
import {
  RegisterWorkstation,
  RevokeWorkstation
} from '../../src/backend/application/use-cases/identity/workstations.js'
import {
  WebLogin,
  WithWebSession,
  ChangeWebPosition,
  WebLogout
} from '../../src/backend/application/use-cases/identity/web-sessions.js'

const a = 'a'.repeat(64),
  b = 'b'.repeat(64)
function fixture() {
  let now = 1,
    uid = 0,
    epoch = 'epoch',
    granted = true
  const owner: Principal = {
    id: 'owner',
    roles: ['OWNER'],
    sessionId: 'admin',
    active: true,
    limited: false,
    temporaryUntil: null,
    revoked: false,
    now,
    lastActivity: now,
    expires: absoluteMs
  }
  const sessions = new Map<string, WebPrincipal>()
  const stations = new Map<string, Station>()
  const stationStore: WorkstationAccessPort = {
    now: async () => now,
    station: async (fp) => stations.get(fp) ?? null,
    register: async (item) => {
      stations.set(item.fingerprint, item)
    },
    revoke: async (item) => {
      stations.set(item.fingerprint, item)
    },
    current: async (hash, id) => {
      const user = sessions.get(hash)
      return user?.stationId === id ? { ...user, now } : null
    },
    prepareExit: async (id, key) => {
      const user = [...sessions.values()].find((s) => s.sessionId === id)!
      user.completionExitId = key
    },
    positions: async () =>
      granted
        ? [
            { position: 'RECEPTION', permissions: [], medicalStaff: false },
            { position: 'RECORDS', permissions: ['COMPLETE_RECORD'], medicalStaff: false }
          ]
        : [],
    endSessions: async (id) => {
      const ended = []
      for (const user of sessions.values())
        if (user.stationId === id && !user.revoked) {
          user.revoked = true
          ended.push({ user: user.id, session: user.sessionId })
        }
      return ended
    },
    issue: async (row) => {
      if (row.position === 'MANAGEMENT') throw new Error('Expected a clinical position')
      sessions.set(row.digest, {
        ...owner,
        id: row.user,
        roles: [],
        position: row.position,
        employeeId: null,
        stationId: row.stationId,
        expires: row.expires,
        sessionId: 's' + ++uid,
        lastActivity: now,
        version: row.version,
        completionExitId: null
      })
    }
  }
  const audit = vi.fn(),
    touch = vi.fn(),
    revokeStreams = vi.fn()
  const store = {
    session: async (token: string) => (token === 'local' ? owner : null),
    account: async (_by: string, id: string) => ({
      id,
      hash: 'hash',
      employeeId: null,
      roles: [],
      version: 1,
      active: true,
      now
    }),
    loginAttempt: vi.fn(),
    touch,
    audit,
    binding: async () => ({ id: 'data', epoch, recovery: false }),
    revoke: async (_user: string, id: string) => {
      for (const user of sessions.values()) if (user.sessionId === id) user.revoked = true
    }
  }
  const deps: WebDependencies = {
    datasetId: 'data',
    failureLimit: 3,
    cooldownMs: 60_000,
    revokeStreams,
    uid: () => String(++uid),
    employee: async () => null,
    stations: { forTransaction: () => stationStore },
    scope: { forTransaction: () => store as unknown as Store },
    uow: { run: async (work) => work({} as TransactionContext) },
    secrets: {
      random: () => 'token' + ++uid,
      digest: (value) => value,
      verify: async (pw) => pw === 'ok',
      hash: async () => ''
    }
  }
  const register = (fp: string) => new RegisterWorkstation(deps).execute('local', fp, 2 * absoluteMs)
  const revoke = (fp: string) => new RevokeWorkstation(deps).execute('local', fp)
  const login = async (fingerprint: string, user = 'u') => {
    const result = await new WebLogin(deps).execute(fingerprint, user, 'ok', 'RECEPTION')
    return { fingerprint, digest: result.token }
  }
  const read = (credential: { fingerprint: string; digest: string }, activity = false) =>
    new WithWebSession(deps).execute(credential, activity, async (_tx, actor) => actor)
  return {
    deps,
    owner,
    sessions,
    audit,
    touch,
    revokeStreams,
    register,
    revoke,
    login,
    read,
    setTime: (time: number) => {
      now = time
    },
    removeGrants: () => {
      granted = false
    },
    restore: () => {
      epoch = 'new'
    }
  }
}

it('LAN-02-S1/S3 only local Owner approves. Revocation closes just the affected station', async () => {
  const f = fixture()
  f.owner.roles = ['ADMIN']
  await expect(f.register(a)).rejects.toThrow('FORBIDDEN')
  f.owner.roles = ['OWNER']
  await f.register(a)
  await f.register(b)
  const x = await f.login(a),
    y = await f.login(b)
  await expect(new RegisterWorkstation(f.deps).execute(x.digest, a, 100)).rejects.toThrow('UNAUTHENTICATED')
  await expect(f.read({ ...x, fingerprint: b })).rejects.toThrow('UNAUTHENTICATED')
  await f.revoke(a)
  await f.revoke(a)
  await expect(f.read(x)).rejects.toThrow('STATION_NOT_AUTHORIZED')
  await expect(f.login(a)).rejects.toThrow('STATION_NOT_AUTHORIZED')
  expect((await f.read(y)).accountId).toBe('u')
  expect(f.revokeStreams).toHaveBeenCalledExactlyOnceWith('u', f.sessions.get(x.digest)!.sessionId)
  expect(JSON.stringify(f.audit.mock.calls)).not.toContain(x.digest)
})

it('LAN-03-S1 POS-01-S1 changes one position without resetting absolute life or carrying credentials to another user', async () => {
  const f = fixture()
  await f.register(a)
  const first = await f.login(a)
  const change = new ChangeWebPosition(f.deps)
  await expect(change.execute(first, 'DOCTOR')).rejects.toThrow('FORBIDDEN')
  f.setTime(5000)
  const switched = await change.execute(first, 'RECORDS')
  expect(switched.expires).toBe(1 + absoluteMs)
  await expect(f.read(first)).rejects.toThrow('UNAUTHENTICATED')
  const next = { ...first, digest: switched.token }
  expect((await f.read(next)).mayCompleteRecord).toBe(true)
  const other = await f.login(a, 'other')
  await expect(f.read(next)).rejects.toThrow('UNAUTHENTICATED')
  expect(await f.read(other)).toMatchObject({ accountId: 'other', mayCompleteRecord: false })
  await new WebLogout(f.deps).execute(other)
  await expect(f.read(other)).rejects.toThrow('UNAUTHENTICATED')
})

it('LAN-03-S2 heartbeat never extends idle time and the absolute limit wins even after activity', async () => {
  const f = fixture()
  await f.register(a)
  const user = await f.login(a)
  f.setTime(idleMs)
  await f.read(user)
  expect(f.touch).not.toHaveBeenCalled()
  f.setTime(idleMs + 1)
  await expect(f.read(user)).rejects.toThrow('UNAUTHENTICATED')
  f.sessions.get(user.digest)!.lastActivity = absoluteMs
  f.setTime(absoluteMs + 1)
  await expect(f.read(user, true)).rejects.toThrow('UNAUTHENTICATED')
})

it('LAN-02-S3 LAN-03-S2 loads current grants on every request and rejects pre-restore identities', async () => {
  const f = fixture()
  await f.register(a)
  const user = await f.login(a)
  await f.read(user, true)
  expect(f.touch).toHaveBeenCalledOnce()
  f.removeGrants()
  await expect(f.read(user)).rejects.toThrow('FORBIDDEN')
  f.restore()
  await expect(f.read(user)).rejects.toThrow('STATION_NOT_AUTHORIZED')
})

it('LAN-03-S4 prepared exit blocks reads and other intents until the original operation ends', async () => {
  const f = fixture()
  await f.register(a)
  await f.register(b)
  const original = await f.login(a),
    otherDesk = await f.login(b)
  const session = f.sessions.get(original.digest)!
  const access = new WithWebSession(f.deps)
  const prepare = vi.fn()
  const commit = vi.fn(async () => ({ changed: true }))
  await access.prepareExit(original, 'attempt', prepare)
  expect(prepare).toHaveBeenCalledOnce()
  expect(f.revokeStreams).toHaveBeenCalledExactlyOnceWith('u', session.sessionId)
  await expect(f.read(original)).rejects.toThrow('UNAUTHENTICATED')
  await expect(access.finishExit(original, 'other-key', commit)).rejects.toThrow('UNAUTHENTICATED')
  expect(commit).not.toHaveBeenCalled()
  await expect(
    access.finishExit(original, 'attempt', async () => {
      throw new Error('write failed')
    })
  ).rejects.toThrow('write failed')
  expect(session.revoked).toBe(false)
  expect(session.completionExitId).toBe('attempt')
  expect(await access.finishExit(original, 'attempt', commit)).toEqual({ changed: true })
  await expect(access.finishExit(original, 'attempt', commit)).rejects.toThrow('UNAUTHENTICATED')
  expect(commit).toHaveBeenCalledOnce()
  expect((await f.read(otherDesk)).accountId).toBe('u')
  expect(f.audit.mock.calls.filter(([row]) => row.event === 'WEB_LOGOUT')).toHaveLength(1)
})
