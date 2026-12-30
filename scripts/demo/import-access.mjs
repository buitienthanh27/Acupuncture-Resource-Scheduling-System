import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'

export async function importAccess(browser, local) {
  const admin = await browser.newContext({ baseURL: local.origin })
  async function login(ctx, username, position) {
    const response = await ctx.request.post('/api/v1/auth/login', {
      headers: { Origin: local.origin },
      data: { username, password: local.password, ...(position ? { position } : {}) }
    })
    assert.equal(response.status(), 200)
    return (await response.json()).csrfToken
  }
  const token = await login(admin, 'admin')
  async function manage(method, path = '', data, expected = 200) {
    const result = await admin.request.fetch('/api/v1/role-templates' + path, {
      method,
      headers: { Origin: local.origin, 'X-CSRF-Token': token },
      data
    })
    assert.equal(result.status(), expected, await result.text())
    return result.json()
  }
  async function assign(username, position, grants) {
    const { options, members } = await manage('GET')
    const actions = options[position].filter((a) => !a.startsWith('HISTORY_') && !a.startsWith('PAPER_') && !/^(ENTRY_|PERIOD_)/.test(a))
    const template = await manage(
      'POST',
      '',
      { name: username + ' · ' + position, position, actions: [...actions, ...grants] },
      201
    )
    const member = members.find((m) => m.username === username && m.position === position)
    assert.ok(member)
    await manage('POST', '/' + template.id + '/assign', {
      userId: member.userId,
      expectedVersion: template.version,
      expectedUserVersion: member.version
    })
    // The template is a ceiling. It must never grant workbook access by itself.
    const tmp = await browser.newContext({ baseURL: local.origin })
    const afterTemplate = await login(tmp, username, position)
    await denied(request(tmp, afterTemplate, 'template'))
    await denied(request(tmp, afterTemplate, 'preview', {}))
    const me = await (await tmp.request.get('/api/v1/auth/me')).json()
    assert.equal(me.delivery,undefined)
    await denied(tmp.request.get('/api/v1/intake/paper/print', { headers: { 'X-ClinicFlow-Viewer': me.id } }))
    await tmp.close()
    const url = '/api/v1/system/accounts'
    const response = await admin.request.get(url)
    const { accounts } = await response.json()
    const subject = accounts.find((a) => a.username === username)
    const { id, displayName, employeeId, version, active } = subject
    const saved = await admin.request.patch(url + '/' + id, {
      headers: { Origin: local.origin, 'X-CSRF-Token': token },
      data: {
        username,
        displayName,
        employeeId,
        expectedVersion: version,
        active,
        roles: [],
        grants: subject.grants.map((g) =>
          g.position !== position ? g : { ...g, permissions: [...new Set([...g.permissions, ...grants])] }
        )
      }
    })
    assert.equal(saved.status(), 200, await saved.text())
    return () => manage('PATCH', '/' + template.id, { expectedVersion: template.version, name: template.name, actions })
  }
  const request = (ctx, token, op, data, key = randomUUID()) =>
    ctx.request.fetch('/api/v1/intake/history/' + op, {
      method: op === 'template' ? 'GET' : 'POST',
      headers: { Origin: local.origin, 'X-CSRF-Token': token, 'Idempotency-Key': key },
      data,
      timeout: 90000
    })
  async function denied(promise) {
    const response = await promise
    assert.ok([401, 403].includes(response.status()), String(response.status()))
    assert.match(response.headers()['cache-control'] ?? '', /no-store/)
    assert.doesNotMatch(await response.text(), /groups|reviewers|packages|XL725-|Người bệnh/)
  }
  return { admin, login, manage, assign, denied, request }
}
