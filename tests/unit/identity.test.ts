import { expect, it, vi } from 'vitest'
import {
  allowed,
  validate,
  grants,
  roles,
  absoluteMs,
  idleMs,
  type Permission,
  type Role,
  type Principal
} from '../../src/backend/domain/identity/permissions.js'
import { auditSnapshot } from '../../src/backend/domain/identity/audit.js'
import {
  Login,
  Logout,
  ManageUser,
  IssueTemporaryPassword,
  ResetTemporaryPassword,
  ChangeOwnPassword,
  ValidateSession
} from '../../src/backend/application/use-cases/identity/accounts.js'
import { TransactionSecurity } from '../../src/backend/application/use-cases/identity/security.js'
import type { Dependencies, Store } from '../../src/backend/application/ports/identity.js'
import type { TransactionContext } from '../../src/backend/domain/shared/transaction-context.js'

function fixture() {
  const principal: Principal = {
    id: 'actor',
    active: true,
    limited: false,
    temporaryUntil: null,
    roles: ['ADMIN'],
    revoked: false,
    sessionId: 'session',
    expires: absoluteMs,
    lastActivity: 0,
    now: 1
  }
  const account = {
    ...principal,
    id: 'other',
    roles: ['TEAM_LEAD'] as Role[],
    hash: 'digest',
    locked: false,
    version: 2,
    until: null as number | null
  }
  const audit = vi.fn(),
    issue = vi.fn(),
    touch = vi.fn(),
    revoke = vi.fn(),
    change = vi.fn()
  const store = {
    session: async () => principal,
    account: async () => account,
    loginAttempt: vi.fn(),
    binding: async () => ({ id: 'data', epoch: 'epoch', recovery: false }),
    audit,
    issue,
    touch,
    revoke,
    password: change,
    update: vi.fn(),
    create: vi.fn(async () => 'target')
  }
  const deps: Dependencies = {
    datasetId: 'data',
    failureLimit: 5,
    cooldownMs: 20000,
    revokeStreams: vi.fn(),
    uow: { run: async (work) => work({} as TransactionContext) },
    scope: { forTransaction: () => store as unknown as Store },
    secrets: {
      random: () => 'secret-value',
      digest: () => 'digest',
      hash: async () => 'newhash',
      verify: async (password, encoded) => password === 'right' && encoded === 'digest'
    }
  }
  return { deps, principal, account, store }
}

it('SEC-01 enforces idle, absolute, suspension, logout and exact temporary boundaries', async () => {
  const { principal, account, store, deps } = fixture()
  const login = new Login(deps)
  await expect(login.execute('name', 'wrong')).rejects.toThrow('UNAUTHENTICATED')
  account.limited = true
  account.until = 500
  expect((await login.execute('name', 'right')).expires).toBe(500)
  account.now = 500
  await expect(login.execute('name', 'right')).rejects.toThrow('UNAUTHENTICATED')
  expect(store.issue).toHaveBeenCalledOnce()
  const session = new ValidateSession(deps)
  await session.execute('hash')
  expect(store.touch).not.toHaveBeenCalled()
  await session.execute('hash', true)
  expect(store.touch).toHaveBeenCalledOnce()
  await new Logout(deps).execute('hash')
  expect(store.revoke).toHaveBeenCalledWith('actor', 'session')
  for (const change of [
    { active: false },
    { revoked: true },
    { now: idleMs },
    { now: absoluteMs, lastActivity: absoluteMs - 1 },
    { limited: true, temporaryUntil: principal.now }
  ]) {
    expect(() => validate({ ...principal, ...change })).toThrow('UNAUTHENTICATED')
  }
})

it('OC-07 POS-01-S2 keeps all desk grants independent of the login role registry', () => {
  for (const permission of Object.keys(grants) as Permission[]) {
    expect(grants[permission]).not.toBe(roles)
    for (const role of ['RECEPTION', 'DISPATCH', 'DOCTOR', 'GUIDE', 'TECHNICIAN', 'RECORDS']) {
      expect(allowed([role as Role], permission)).toBe(false)
    }
  }
})

it('SEC-02 covers all 56 actions for three operators and denies obsolete roles', () => {
  expect(roles).toEqual(['OWNER', 'ADMIN', 'TEAM_LEAD'])
  const management: Permission[] = [
    'operating-calendar:manage',
    'employees:approve-monitor-limit',
    'dispatch:preferences',
    'resources:manage',
    'users:manage',
    'clinical:draft',
    'clinical:approve',
    'qualifications:approve',
    'scenario-b:approve',
    'audit:read',
    'ops:backup-configure',
    'reports:service-values:read'
  ]
  const actions = Object.keys(grants) as Permission[]
  expect(actions).toHaveLength(56)
  for (const action of actions) {
    expect(allowed(['OWNER'], action)).toBe(true)
    expect(allowed(['ADMIN'], action)).toBe(true)
    expect(allowed(['TEAM_LEAD'], action)).toBe(!management.includes(action))
    expect(allowed(['MEDICAL_LEAD' as Role], action)).toBe(false)
  }
})

it('POS-31-S2 rechecks the price permission after a role change or session revocation', async () => {
  const { deps, principal } = fixture()
  const security = new TransactionSecurity(deps, () => 'digest')
  const read = () => deps.uow.run((tx) => security.reportAccess(tx, principal.id, 'reports:service-values:read', false))
  await expect(read()).resolves.toEqual({ sessionId: principal.sessionId })
  for (const role of ['TEAM_LEAD', 'GUIDE', 'RECORDS', 'DOCTOR', 'RECEPTION', 'TECHNICIAN', 'DISPATCH']) {
    principal.roles = [role as Role]
    await expect(read()).rejects.toThrow('FORBIDDEN')
  }
  principal.roles = ['OWNER']
  await expect(read()).resolves.toEqual({ sessionId: principal.sessionId })
  principal.revoked = true
  await expect(read()).rejects.toThrow('UNAUTHENTICATED')
})

it('POS-22 preserves report receipts and boolean switches without amounts or employee allocations', () => {
  const receipt = {
    settingsRevision: '15',
    snapshotId: 'ab'.repeat(32),
    allocation: false,
    services: true,
    complete: true
  }
  expect(auditSnapshot({ ...receipt, knownVnd: '150000', details: [{ name: 'Test' }] })).toEqual(receipt)
  expect(
    auditSnapshot({
      settingsRevision: 'notes',
      snapshotId: 'notes',
      services: [{ name: 'Test' }],
      allocation: { employeeId: 'Test' },
      complete: 1
    })
  ).toEqual({})
})

it('POS-32 keeps only an execution count in the discharge export receipt', () => {
  for (const executions of [0, 2]) expect(auditSnapshot({ executions })).toEqual({ executions })
  for (const executions of ['2', -1, 2.5, Number.MAX_SAFE_INTEGER + 1, null, [{ name: 'Test' }], { id: 'Test' }]) {
    expect(auditSnapshot({ data: { executions } })).toEqual({ data: {} })
  }
})

it('SEC-03 excludes credential and clinical notes recursively and snapshots rather than retaining mutable references', () => {
  const value = { id: '1', data: { name: 'Test', password: 's', temporaryPassword: 's', notes: 's', token: 's' } }
  const safe = auditSnapshot(value)
  value.data.name = 'later'
  expect(safe).toEqual({ id: '1', data: { name: 'Test' } })
  expect(Object.isFrozen(safe)).toBe(true)
})

it('SEC-02/03 records denial outside failed work with server request identity', async () => {
  const { deps, store, principal } = fixture()
  principal.roles = ['TEAM_LEAD']
  const guard = new TransactionSecurity(deps, () => 'hash')
  await expect(deps.uow.run((ctx) => guard.require(ctx, 'actor', 'clinical:approve'))).rejects.toThrow('FORBIDDEN')
  expect(store.audit).not.toHaveBeenCalled()
  await guard.denied('hash', 'request')
  expect(store.audit).toHaveBeenCalledWith(
    expect.objectContaining({ requestId: 'request', event: 'UNAUTHORIZED_ATTEMPT' }),
    ['TEAM_LEAD']
  )
})

it('SEC-05 only changes own password with proof, revokes after reset, never caches credentials and protects Owner', async () => {
  const { deps, principal, account, store } = fixture()
  const data = { username: 'user', displayName: 'Test', employeeId: 'employee', roles: ['TEAM_LEAD'] as Role[] }
  const user = new ManageUser(deps)
  await user.execute('key', 'other', 2, data, true)
  expect(store.update).toHaveBeenCalledOnce()
  expect(store.revoke).toHaveBeenCalledWith('other')
  await new IssueTemporaryPassword(deps).execute('key', data)
  await new ResetTemporaryPassword(deps).execute('key', 'other', 2)
  expect(store.password).toHaveBeenCalledWith('other', 'newhash', true)
  account.roles = ['OWNER']
  await expect(user.execute('key', 'other', 2, data, true)).rejects.toThrow('FORBIDDEN')
  await expect(new ResetTemporaryPassword(deps).execute('key', 'other', 2)).rejects.toThrow('FORBIDDEN')
  principal.limited = true
  principal.temporaryUntil = 100
  const change = new ChangeOwnPassword(deps)
  await expect(change.execute('key', 'wrong', 'new-example-secret')).rejects.toThrow('UNAUTHENTICATED')
  await change.execute('key', 'right', 'new-example-secret')
  expect(store.password).toHaveBeenCalledWith('actor', 'newhash', false)
  expect(JSON.stringify(store.audit.mock.calls)).not.toMatch(/secret-value|newhash|new-example-secret/)
})
