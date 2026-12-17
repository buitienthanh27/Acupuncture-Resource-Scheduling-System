import { expect, it, vi } from 'vitest'
import { allowed, validate, roles, absoluteMs, idleMs, type Permission,
  type Role, type Principal } from '../../src/backend/modules/identity-audit-reporting/domain/services/permissions.js'
import { auditSnapshot } from '../../src/backend/modules/identity-audit-reporting/domain/services/audit.js'
import { Login, Logout, ManageUser, IssueTemporaryPassword, ResetTemporaryPassword, ChangeOwnPassword,
  ValidateSession } from '../../src/backend/modules/identity-audit-reporting/application/use-cases/accounts.js'
import { TransactionSecurity } from '../../src/backend/modules/identity-audit-reporting/application/use-cases/security.js'
import type { Dependencies, Store } from '../../src/backend/modules/identity-audit-reporting/application/ports/identity.js'
import type { TransactionContext } from '../../src/backend/shared/domain/transaction-context.js'

function fixture() {
  const principal: Principal = { id: 'actor', active: true, limited: false, temporaryUntil: null, roles: ['ADMIN'],
    revoked: false, sessionId: 'session', expires: absoluteMs, lastActivity: 0, now: 1 }
  const account = { ...principal, id: 'other', roles: ['TEAM_LEAD'] as Role[], hash: 'digest', locked: false,
    version: 2, until: null as number | null }
  const audit = vi.fn(), issue = vi.fn(), touch = vi.fn(), revoke = vi.fn(), change = vi.fn()
  const store = { session: async () => principal, account: async () => account, loginAttempt: vi.fn(),
    binding: async () => ({id:'data',epoch:'epoch',recovery:false}), audit, issue, touch, revoke, password: change,
    update: vi.fn(), create: vi.fn(async () => 'target') }
  const deps: Dependencies = {
    datasetId:'data', failureLimit:5,cooldownMs:20000, revokeStreams:vi.fn(),
    uow: { run: async work => work({} as TransactionContext) },
    scope: { forTransaction: () => store as unknown as Store },
    secrets: { random: () => 'secret-value', digest: () => 'digest',
      hash: async () => 'newhash', verify: async (password, encoded) => password === 'right' && encoded === 'digest' },
  }
  return { deps, principal, account, store }
}

it('SEC-01 enforces idle, absolute, suspension, logout and exact temporary boundaries', async () => {
  const { principal, account, store, deps } = fixture()
  const login = new Login(deps)
  await expect(login.execute('name','wrong')).rejects.toThrow('UNAUTHENTICATED')
  account.limited = true
  account.until = 500
  expect((await login.execute('name','right')).expires).toBe(500)
  account.now = 500
  await expect(login.execute('name','right')).rejects.toThrow('UNAUTHENTICATED')
  expect(store.issue).toHaveBeenCalledOnce()
  const session = new ValidateSession(deps)
  await session.execute('hash')
  expect(store.touch).not.toHaveBeenCalled()
  await session.execute('hash',true)
  expect(store.touch).toHaveBeenCalledOnce()
  await new Logout(deps).execute('hash')
  expect(store.revoke).toHaveBeenCalledWith('actor','session')
  for (const change of [{ active: false }, { revoked: true }, { now: idleMs },
    { now: absoluteMs, lastActivity: absoluteMs-1 }, { limited:true, temporaryUntil: principal.now }]) {
    expect(() => validate({ ...principal, ...change })).toThrow('UNAUTHENTICATED')
  }
})

it('SEC-02 scopes independent clinical, intake, history, dispatch and queue actions across all six roles', () => {
  const matrix: [Permission[], Role[]][] = [
    [['dispatch:mode','course:ack-overrun','execution:correct','execution:ack-overdue','dispatch:preferences',
      'history:confirm'],['OWNER','ADMIN','TEAM_LEAD']],
    [['clinical:approve','qualifications:approve','employees:approve-monitor-limit',
      'incident:approve-transfer','scenario-b:approve'],['MEDICAL_LEAD']],
    [['queue:wait','queue:presence','dispatch:approve-bypass'],['TEAM_LEAD']],
    [['order:verify','course:confirm-total','diagnosis:review','history:verify','course:close',
      'diagnosis:confirm'],['EXAMINER','MEDICAL_LEAD']],
    [['users:manage','operating-calendar:manage','resources:manage'],['OWNER','ADMIN']],
    [['history:preview','intake:write'],['OWNER','ADMIN','TEAM_LEAD','FRONT_DESK']],
  ]
  for (const [actions,expected] of matrix) for (const action of actions) {
    expect(roles.filter(role => allowed([role],action)).sort()).toEqual([...expected].sort())
  }
  expect(allowed(['TEAM_LEAD','MEDICAL_LEAD'],'qualifications:approve')).toBe(true)
  expect(allowed(['ADMIN','OWNER'],'clinical:approve')).toBe(false)
})

it('SEC-03 excludes credential and clinical notes recursively and snapshots rather than retaining mutable references', () => {
  const value = { id: '1', data: { name: 'Test', password: 's', temporaryPassword: 's', notes: 's', token: 's' } }
  const safe = auditSnapshot(value)
  value.data.name = 'later'
  expect(safe).toEqual({ id:'1',data:{ name:'Test' } })
  expect(Object.isFrozen(safe)).toBe(true)
})

it('SEC-02/03 records denial outside failed work with server request identity', async () => {
  const { deps,store } = fixture()
  const guard = new TransactionSecurity(deps,()=>'hash')
  await expect(deps.uow.run(ctx => guard.require(ctx,'actor','clinical:approve'))).rejects.toThrow('FORBIDDEN')
  expect(store.audit).not.toHaveBeenCalled()
  await guard.denied('hash','request')
  expect(store.audit).toHaveBeenCalledWith(expect.objectContaining({ requestId:'request',event:'UNAUTHORIZED_ATTEMPT' }),
    ['ADMIN'])
})

it('SEC-05 only changes own password with proof, revokes after reset, never caches credentials and protects Owner', async () => {
  const { deps,principal,account,store } = fixture()
  const data = { username:'user',displayName:'Test',employeeId:'employee',roles:['TEAM_LEAD'] as Role[] }
  const user = new ManageUser(deps)
  await user.execute('key','other',2,data,true)
  expect(store.update).toHaveBeenCalledOnce()
  expect(store.revoke).toHaveBeenCalledWith('other')
  await new IssueTemporaryPassword(deps).execute('key',data)
  await new ResetTemporaryPassword(deps).execute('key','other',2)
  expect(store.password).toHaveBeenCalledWith('other','newhash',true)
  account.roles = ['OWNER']
  await expect(user.execute('key','other',2,data,true)).rejects.toThrow('FORBIDDEN')
  await expect(new ResetTemporaryPassword(deps).execute('key','other',2)).rejects.toThrow('FORBIDDEN')
  principal.limited = true
  principal.temporaryUntil = 100
  const change = new ChangeOwnPassword(deps)
  await expect(change.execute('key','wrong','new-example-secret')).rejects.toThrow('UNAUTHENTICATED')
  await change.execute('key','right','new-example-secret')
  expect(store.password).toHaveBeenCalledWith('actor','newhash',false)
  expect(JSON.stringify(store.audit.mock.calls)).not.toMatch(/secret-value|newhash|new-example-secret/)
})
