// Local transport only. No access to an actual account or its credentials.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { oneDrive } from '../web/onedrive-graph.mjs'
import { appendWal, checkSpace, fetchSnapshot, pushSnapshot, verifyRange } from '../web/onedrive.mjs'

export const organization = {
  tenantId: randomUUID(),
  clientId: randomUUID(),
  driveId: 'b!demo',
  downloadHost: 'test-my.sharepoint.com'
}
export async function fakeOneDrive(dir, options = {}) {
  const store = join(dir, 'fake-graph')
  await mkdir(store, { mode: 0o700 })
  const stats = { writes: 0, reads: 0, downloaded: 0, attempts: 0, waits: [] }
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
      const contents = await readFile(path)
      stats.downloaded += contents.length
      return new Response(contents)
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

// Take the full snapshot while PostgreSQL is still running, before the two test writes.
export async function startMirror(dir) {
  const cfg = JSON.parse(await readFile(join(dir, 'wal-config.json'), 'utf8'))
  const { remote, stats } = await fakeOneDrive(dir, { lost: true })
  const initial = await pushSnapshot(cfg, remote)
  return async function recoverLatest(first, segment) {
    const required = { first, last: segment }
    await assert.rejects(verifyRange(cfg, remote, initial.snapshot, required), /WAL_RANGE_MISSING/)
    const before = stats.downloaded
    const receipt = await appendWal(cfg, remote, initial.snapshot)
    assert.equal(receipt.status, 'WAL_APPENDED')
    assert.ok(initial.last < segment && receipt.last >= segment)
    const incrementalBytes = stats.downloaded - before
    const writes = stats.writes
    const beforeFull = stats.downloaded
    const full = await pushSnapshot(cfg, remote)
    assert.equal(receipt.snapshot, full.snapshot)
    assert.equal(stats.writes, writes)
    const fullBytes = stats.downloaded - beforeFull
    assert.ok(incrementalBytes < fullBytes)
    const verified = await verifyRange(cfg, remote, receipt.snapshot, required)
    assert.equal(verified.status, 'CIPHERTEXT_RANGE_VERIFIED')
    assert.deepEqual(verified.required, required)
    assert.equal(stats.writes, writes)
    const sink = join(dir, 'recovery')
    await mkdir(sink, { mode: 0o700 })
    const space = await checkSpace(cfg, remote, receipt.snapshot, sink, required)
    assert.equal(space.status, 'CIPHERTEXT_SPACE_OK')
    const { output, status } = await fetchSnapshot(cfg, remote, receipt.snapshot, sink, undefined, required)
    assert.equal(status, 'CIPHERTEXT_VERIFIED')
    console.info('8.8 · Graph mock · encrypted pair and WAL', {
      segments: receipt.segments,
      verifiedBytes: verified.verifiedBytes,
      added: receipt.added,
      incrementalBytes,
      fullBytes,
      requiredBytes: space.requiredBytes
    })
    return output
  }
}
