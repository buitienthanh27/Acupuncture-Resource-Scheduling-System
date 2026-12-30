// Local transport only. No access to an actual account or its credentials.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { oneDrive } from '../web/onedrive-graph.mjs'
import { fetchSnapshot, pushSnapshot } from '../web/onedrive.mjs'

export const organization = {
  tenantId: randomUUID(),
  clientId: randomUUID(),
  driveId: 'b!demo',
  downloadHost: 'test-my.sharepoint.com'
}
export async function fakeOneDrive(dir, options = {}) {
  const store = join(dir, 'fake-graph')
  await mkdir(store, { mode: 0o700 })
  const stats = { writes: 0, reads: 0, attempts: 0, waits: [] }
  const { tenantId, clientId, driveId, downloadHost } = organization
  const request = async (url, init) => {
    const { origin, pathname, searchParams } = new URL(url)
    assert.equal(init.redirect, 'manual')
    if (origin === 'https://login.microsoftonline.com') {
      assert.equal(pathname, '/' + tenantId + '/oauth2/v2.0/token')
      assert.equal(init.method, 'POST')
      assert.equal(init.body.get('client_id'), clientId)
      assert.equal(init.body.get('client_secret'), 'dummy')
      assert.equal(init.body.get('grant_type'), 'client_credentials')
      assert.equal(init.body.get('scope'), 'https://graph.microsoft.com/.default')
      return Response.json({ access_token: 'test', expires_in: 3600 })
    }
    const isDownload = origin === 'https://' + downloadHost
    if (isDownload) assert.equal(init.headers, undefined)
    else {
      assert.equal(origin, 'https://graph.microsoft.com')
      assert.equal(init.headers.Authorization, 'Bearer test')
      const root = '/v1.0/drives/' + driveId
      if (pathname === root + '/special/approot')
        return Response.json({
          id: 'root',
          folder: {},
          parentReference: options.minimal ? undefined : { driveId: options.driveId ?? driveId },
          webUrl: options.webUrl ?? 'https://' + downloadHost + '/personal/test/Documents/Apps/ClinicFlow',
          specialFolder: { name: 'approot' }
        })
      assert.ok(pathname.startsWith(root + '/items/root:/') && pathname.endsWith(':/content'))
    }
    const name = isDownload ? pathname.slice(1) : pathname.split('/').at(-2).slice(0, -1)
    assert.match(name, /^cf-(block-[0-9a-f]{64}\.bin|snapshot-[0-9a-f]{64}\.json)$/)
    const path = join(store, name)
    stats.attempts++
    if (options.status) {
      const status = options.status
      if (options.once) options.status = undefined
      return new Response(null, { status, headers: { 'Retry-After': options.wait ?? '2' } })
    }
    if (init.method === 'PUT') {
      assert.ok(!isDownload)
      assert.equal(init.headers['If-None-Match'], '*')
      assert.equal(searchParams.get('@microsoft.graph.conflictBehavior'), 'fail')
      await writeFile(path, init.body, { flag: 'wx', mode: 0o600 })
      stats.writes++
      if (options.lost && stats.writes === 1) throw new TypeError('lost acknowledgement')
      return new Response(null, { status: options.conflict ?? 201 })
    }
    if (isDownload) {
      stats.reads++
      return new Response(await readFile(path))
    }
    const exists = existsSync(path)
    if (!exists) return new Response(null, { status: 404 })
    return new Response(null, {
      status: 302,
      headers: { Location: options.redirect ?? 'https://' + downloadHost + '/' + name }
    })
  }
  const remote = oneDrive(organization, async () => 'dummy', { request, sleep: async (ms) => stats.waits.push(ms) })
  return { remote, store, stats }
}

export async function exerciseMirror(dir, segment) {
  const cfg = JSON.parse(await readFile(join(dir, 'wal-config.json'), 'utf8'))
  const { remote, stats } = await fakeOneDrive(dir, { lost: true })
  const receipt = await pushSnapshot(cfg, remote)
  assert.ok(receipt.first <= segment && receipt.last >= segment)
  const writes = stats.writes
  assert.deepEqual(await pushSnapshot(cfg, remote), receipt)
  assert.equal(stats.writes, writes)
  const sink = join(dir, 'recovery')
  await mkdir(sink, { mode: 0o700 })
  const { output, status } = await fetchSnapshot(cfg, remote, receipt.snapshot, sink)
  assert.equal(status, 'CIPHERTEXT_VERIFIED')
  assert.equal(stats.reads, 3 * writes)
  console.info(
    '8.8 · Microsoft Graph mock · verified 2 bases, WAL segments',
    receipt.segments,
    'objects',
    writes,
    'readbacks',
    stats.reads
  )
  return output
}
