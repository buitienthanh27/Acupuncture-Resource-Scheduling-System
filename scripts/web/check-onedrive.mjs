import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash, generateKeyPairSync, randomUUID } from 'node:crypto'
import { mkdir, mkdtempDisposable, readFile, readdir, rename, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import test from 'node:test'
import { clinicDate } from '../../dist/backend/domain/shared/clinic-date.js'
import { sealArchive, verifyArchive } from '../../dist/backend/infrastructure/repositories/identity/archive.js'
import { fakeOneDrive, organization } from '../demo/onedrive-fixture.mjs'
import { oneDrive } from './onedrive-graph.mjs'
import { fetchSnapshot, pushSnapshot } from './onedrive.mjs'

const hash = (data) => createHash('sha256').update(data).digest('hex')
const data = Buffer.from('sample ciphertext')
const name = 'cf-block-' + hash(data) + '.bin'
async function workspace(t, options) {
  const { path, remove } = await mkdtempDisposable(join(tmpdir(), 'cf-graph-'))
  t.after(remove)
  return { dir: path, ...(await fakeOneDrive(path, options)) }
}

test('Graph · only organization app folder and pinned HTTPS host, token stays on Graph', async (t) => {
  const options = { driveId: 'wrong' }
  const { remote, store, stats } = await workspace(t, options)
  assert.throws(() => oneDrive({ ...organization, downloadHost: 'example.com' }, async () => ''))
  await assert.rejects(remote.get('../' + name, 100))
  await assert.rejects(remote.get(name, 100), /REMOTE_DRIVE/)
  assert.equal(stats.attempts, 0)
  delete options.driveId
  options.minimal = true
  options.webUrl = 'https://another.sharepoint.com/personal/test/Documents/Apps/ClinicFlow'
  await assert.rejects(remote.get(name, 100), /REMOTE_DRIVE/)
  delete options.webUrl
  await writeFile(join(store, name), data)
  for (const redirect of [
    'http://test-my.sharepoint.com/x',
    'https://test-my.sharepoint.com.example.org/x',
    'https://other.sharepoint.com/x',
    'https://anonymous@test-my.sharepoint.com/x',
    '/relative'
  ]) {
    options.redirect = redirect
    await assert.rejects(remote.get(name, 100), /REMOTE_REDIRECT/)
  }
  assert.equal(stats.reads, 0)
  delete options.redirect
  await assert.rejects(remote.get(name, 1), /REMOTE_SIZE/)
  assert.deepEqual(await remote.get(name, 100), data)
})
test('Graph · quota and access denied fail closed, retry budget and Retry-After are enforced', async (t) => {
  const options = { status: 403 }
  const { remote, stats } = await workspace(t, options)
  await assert.rejects(remote.putChecked(name, data), /REMOTE_ACCESS/)
  options.status = 507
  await assert.rejects(remote.putChecked(name, data), /REMOTE_QUOTA/)
  options.status = 503
  await assert.rejects(remote.putChecked(name, data), /REMOTE_RETRY/)
  assert.deepEqual(stats.waits, [2000, 2000, 4000])
  options.status = 429
  options.wait = '90'
  await assert.rejects(remote.putChecked(name, data), /REMOTE_RETRY/)
  assert.equal(stats.writes, 0)
  options.wait = '5'
  options.once = true
  await remote.putChecked(name, data)
  assert.equal(stats.waits.at(-1), 5000)
  assert.equal(stats.writes, 1)
})
for (const event of [{ lost: true }, { conflict: 409 }, { conflict: 412 }]) {
  test(
    'Graph · verifies a lost response or concurrent writer without overwriting ' + (event.conflict ?? 'timeout'),
    async (t) => {
      const { remote, stats, store } = await workspace(t, event)
      await remote.putChecked(name, data)
      await remote.putChecked(name, data)
      await assert.rejects(remote.putChecked(name, Buffer.alloc(data.length)), /REMOTE_MISMATCH/)
      assert.equal(stats.writes, 1)
      assert.deepEqual(await readFile(join(store, name)), data)
    }
  )
}

const secure = { mode: 0o700 }
test('8.8 · CLI rejects credentials under backup storage without disclosing configuration', async (t) => {
  const { dir } = await workspace(t)
  const target = join(dir, 'target')
  await mkdir(target, secure)
  const secretFile = join(target, 'invalid-placement')
  const config = join(dir, 'config.json')
  const settings = {
    ...organization,
    systemId: '1',
    epoch: randomUUID(),
    datasetId: randomUUID(),
    keyRef: 'a'.repeat(64),
    target,
    secretFile
  }
  await writeFile(secretFile, 'example-invalid-secret', { mode: 0o600 })
  await writeFile(config, JSON.stringify(settings), { mode: 0o600 })
  const run = spawnSync(process.execPath, ['scripts/web/onedrive.mjs', '--push', config], {
    encoding: 'utf8',
    timeout: 5000
  })
  assert.equal(run.status, 1)
  assert.equal(run.stdout, '')
  assert.deepEqual(JSON.parse(run.stderr), { status: 'FAILED', code: 'UNSAFE_DIRECTORY' })
})
const segment = (i) => '0000000100000000' + i.toString(16).toUpperCase().padStart(8, '0')
test('8.8 · encrypted pair, continuous WAL, integrity, isolated restore after loss of source', async (t) => {
  const { remote, store, dir, stats } = await workspace(t)
  const target = join(dir, 'copies')
  const sink = join(dir, 'receive')
  const datasetId = randomUUID(),
    epoch = randomUUID(),
    systemId = '12345'
  const cfg = { datasetId, epoch, systemId, target }
  const wal = join(target, 'wal-' + systemId + '-' + epoch)
  const base = join(target, 'daily-' + epoch)
  for (const folder of [target, base, wal, sink]) await mkdir(folder, secure)
  await writeFile(join(target, 'dataset.id'), datasetId, { mode: 0o600 })
  const pair = generateKeyPairSync('rsa', { modulusLength: 3072 })
  const key = pair.publicKey.export({ type: 'spki', format: 'pem' })
  const secret = pair.privateKey.export({ type: 'pkcs8', format: 'pem' })
  const now = Date.now()
  const plaintext = 'ClinicFlow SYNTHETIC ONLY'
  for (const days of [2, 1, 0]) {
    const at = now - days * 86400000
    const folder = join(base, clinicDate(at))
    await mkdir(folder, secure)
    const clock = t.mock.method(Date, 'now', () => at)
    try {
      const archive = await sealArchive(
        Readable.from([Buffer.from(plaintext + days)]),
        Promise.resolve(),
        folder,
        key,
        datasetId,
        epoch,
        'CLINICFLOW-BASE-1'
      )
      cfg.keyRef = JSON.parse(await readFile(archive, 'utf8')).keyRef
    } finally {
      clock.mock.restore()
    }
    if (days === 2) await assert.rejects(pushSnapshot(cfg, remote), /TWO_BASES_REQUIRED/)
  }
  await assert.rejects(pushSnapshot(cfg, remote), /WAL_REQUIRED/)
  assert.equal(stats.writes, 0)
  async function addSegment(i) {
    const folder = join(wal, segment(i))
    await mkdir(folder, secure)
    const source = Buffer.alloc(1024 * 1024, i)
    const file = await sealArchive(
      Readable.from([source]),
      Promise.resolve(),
      folder,
      key,
      datasetId,
      epoch,
      'CLINICFLOW-WAL-1',
      segment(i)
    )
    const raw = await readFile(file)
    const { id } = JSON.parse(raw)
    await writeFile(join(folder, 'receipt.json'), JSON.stringify({ id, input: hash(source), manifest: hash(raw) }), {
      mode: 0o600
    })
  }
  await addSegment(1)
  await addSegment(3)
  await assert.rejects(pushSnapshot(cfg, remote), /WAL_GAP/)
  assert.ok((await readdir(store)).every((f) => f.endsWith('.bin')))
  await addSegment(2)
  await assert.rejects(pushSnapshot({ ...cfg, keyRef: '0'.repeat(64) }, remote), /WRONG_GENERATION/)
  await assert.rejects(pushSnapshot({ ...cfg, datasetId: randomUUID() }, remote), /DATASET_MISMATCH/)
  const old = join(base, clinicDate(now - 86400000))
  const moved = join(base, '.retired-demo')
  let rotated = false
  const changing = {
    putChecked: async (key, value) => {
      await remote.putChecked(key, value)
      if (!rotated && key.includes('block-') && value.length === 1024 * 1024) {
        await rename(old, moved)
        rotated = true
      }
    }
  }
  await assert.rejects(pushSnapshot(cfg, changing), /GENERATION_CHANGED/)
  assert.ok((await readdir(store)).every((f) => f.endsWith('.bin')))
  await rename(moved, old)
  const receipt = await pushSnapshot(cfg, remote)
  assert.deepEqual(receipt.dates, [clinicDate(now - 86400000), clinicDate(now)])
  assert.equal(receipt.segments, 3)
  const catalogue = join(store, 'cf-snapshot-' + receipt.snapshot + '.json')
  const raw = await readFile(catalogue)
  const index = JSON.parse(raw)
  for (const f of await readdir(store)) {
    const bytes = await readFile(join(store, f))
    assert.ok(!bytes.includes(plaintext) && !bytes.includes('PRIVATE KEY') && !bytes.includes(dir))
  }
  await assert.rejects(fetchSnapshot(cfg, remote, receipt.snapshot, base), /UNSAFE_DIRECTORY/)
  await assert.rejects(
    fetchSnapshot({ ...cfg, epoch: randomUUID() }, remote, receipt.snapshot, sink),
    /SOURCE_MISMATCH/
  )
  await rename(target, join(dir, 'offline'))
  const fetchCopy = () => fetchSnapshot(cfg, remote, receipt.snapshot, sink)
  const block = join(store, 'cf-block-' + index.wal[1].blocks[0] + '.bin')
  for (const f of [catalogue, block]) {
    const good = await readFile(f)
    await writeFile(f, Buffer.alloc(good.length))
    await assert.rejects(fetchCopy(), /REMOTE_MISMATCH/)
    await writeFile(f, good)
  }
  assert.deepEqual(await readdir(sink), [])
  const { output, status } = await fetchCopy()
  assert.equal(status, 'CIPHERTEXT_VERIFIED')
  for (const entry of index.bases) {
    const file = join(output, 'daily-' + epoch, entry.date, entry.id + '.json')
    const proof = await verifyArchive(file, datasetId, secret)
    assert.equal(proof.id, entry.id)
  }
  assert.deepEqual(await readdir(join(output, 'wal-' + systemId + '-' + epoch)), [1, 2, 3].map(segment))
})
