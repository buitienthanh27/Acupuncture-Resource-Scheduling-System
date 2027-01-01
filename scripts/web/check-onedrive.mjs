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
import { appendWal, checkSpace, recoverySpace, fetchSnapshot, pushSnapshot, verifyRange } from './onedrive.mjs'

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
  const required = { first: segment(1), last: segment(3) }
  const verify = (window, source = remote) => verifyRange(cfg, source, receipt.snapshot, window)
  await t.test('8.10 · refuse bad bounds before contacting storage', async () => {
    const attempts = stats.attempts
    for (const bad of [
      null,
      undefined,
      { first: segment(3), last: segment(2) },
      { first: segment(1), last: '000000020000000000000003' },
      { first: segment(1) + '.00000010.backup', last: segment(3) },
      { first: segment(1), last: 'not-a-segment' }
    ]) {
      await assert.rejects(verify(bad), /INVALID_WAL_RANGE/)
    }
    assert.equal(stats.attempts, attempts)
  })
  await t.test('8.10 · a valid snapshot can start too late or end before the requested transaction', async () => {
    const reads = stats.reads
    const writes = stats.writes
    for (const missing of [
      { ...required, first: segment(0) },
      { ...required, last: segment(4) }
    ]) {
      await assert.rejects(verify(missing), /WAL_RANGE_MISSING/)
      await assert.rejects(checkSpace(cfg, remote, receipt.snapshot, sink, missing), /WAL_RANGE_MISSING/)
      await assert.rejects(fetchSnapshot(cfg, remote, receipt.snapshot, sink, undefined, missing), /WAL_RANGE_MISSING/)
    }
    assert.equal(stats.reads, reads + 6)
    assert.equal(stats.writes, writes)
    assert.deepEqual(await readdir(sink), [])
  })
  await t.test('8.24 · reject a mixed recovery epoch before downloading any payload', async () => {
    const mixed = structuredClone(index)
    const entry = mixed.wal.at(-1)
    entry.manifest = JSON.stringify({ ...JSON.parse(entry.manifest), epoch: randomUUID() })
    const bytes = Buffer.from(JSON.stringify(mixed))
    const receiver = {
      get(key) {
        assert.equal(key, 'cf-snapshot-' + hash(bytes) + '.json')
        return bytes
      }
    }
    await assert.rejects(checkSpace(cfg, receiver, hash(bytes), sink, required), /SOURCE_MISMATCH/)
    await assert.rejects(fetchSnapshot(cfg, receiver, hash(bytes), sink, undefined, required), /SOURCE_MISMATCH/)
    assert.deepEqual(await readdir(sink), [])
  })
  await t.test('8.8 · a valid block from another base cannot satisfy the file checksum', async () => {
    const wrong = structuredClone(index)
    wrong.bases[0].blocks = wrong.bases[1].blocks
    const bytes = Buffer.from(JSON.stringify(wrong))
    const source = { get: (key, max) => (key.includes('snapshot-') ? bytes : remote.get(key, max)) }
    await assert.rejects(verifyRange(cfg, source, hash(bytes), required), /REMOTE_MISMATCH/)
    wrong.wal[1].name = segment(5)
    const gap = Buffer.from(JSON.stringify(wrong))
    await assert.rejects(verifyRange(cfg, { get: () => gap }, hash(gap), required), /WAL_GAP/)
  })
  for (const f of await readdir(store)) {
    const bytes = await readFile(join(store, f))
    assert.ok(!bytes.includes(plaintext) && !bytes.includes('PRIVATE KEY') && !bytes.includes(dir))
  }
  await assert.rejects(fetchSnapshot(cfg, remote, receipt.snapshot, base), /UNSAFE_DIRECTORY/)
  await assert.rejects(
    fetchSnapshot({ ...cfg, epoch: randomUUID() }, remote, receipt.snapshot, sink),
    /SOURCE_MISMATCH/
  )
  await t.test(
    '8.24 · capacity accounts for allocation, rejects short space before reading payload and creating output',
    async () => {
      const before = stats.reads
      const room = recoverySpace(index, { bsize: 4096n, bavail: 2n ** 53n })
      assert.equal(room.availableBytes, (4096n * 2n ** 53n).toString())
      const blocks = BigInt(room.requiredBytes) / 4096n
      assert.ok(blocks * 4096n > 3n * 1024n ** 2n)
      assert.equal(recoverySpace(index, { bsize: 4096n, bavail: blocks }).requiredBytes, room.requiredBytes)
      await assert.rejects(
        fetchSnapshot(cfg, remote, receipt.snapshot, sink, async () => ({ bsize: 4096n, bavail: blocks - 1n })),
        /SPACE/
      )
      assert.equal(stats.reads, before + 1)
      const estimate = await checkSpace(cfg, remote, receipt.snapshot, sink)
      assert.equal(estimate.status, 'CIPHERTEXT_SPACE_OK')
      assert.ok(BigInt(estimate.availableBytes) >= BigInt(estimate.requiredBytes))
      assert.equal(stats.reads, before + 2)
      assert.deepEqual(await readdir(sink), [])
      const malformed = structuredClone(index)
      malformed.bases[0].blocks.push('0'.repeat(64))
      assert.throws(() => recoverySpace(malformed, { bsize: 4096n, bavail: blocks }), /INVALID_SNAPSHOT/)
    }
  )

  await t.test(
    '8.24 · estimate two encrypted bases after five and ten years without allocating multi-GB buffers',
    () => {
      // The approved planning assumptions in Docs/architecture/08-web-vps.md. No plaintext or live server volumes.
      const scenarios = [
        [5, 50000, 18],
        [5, 100000, 36],
        [10, 50000, 36],
        [10, 100000, 72]
      ]
      for (const [years, bytesPerVisit, pairGB] of scenarios) {
        const size = years * 120 * 300 * bytesPerVisit
        const model = structuredClone(index)
        for (const entry of model.bases) {
          entry.manifest = JSON.stringify({ ...JSON.parse(entry.manifest), size })
          entry.blocks = Array(Math.ceil(size / (8 * 1024 * 1024))).fill('0'.repeat(64))
        }
        const disk = (gb) => ({ bsize: 4096n, bavail: (BigInt(gb) * 1000000000n) / 4096n })
        const { requiredBytes } = recoverySpace(model, disk(100))
        const lower = BigInt(pairGB) * 1000000000n + 3n * 1024n * 1024n
        assert.ok(BigInt(requiredBytes) > lower && BigInt(requiredBytes) < lower + 1024n * 1024n)
        if (pairGB > 50) assert.throws(() => recoverySpace(model, disk(50)), /SPACE/)
        else assert.equal(recoverySpace(model, disk(50)).requiredBytes, requiredBytes)
      }
    }
  )

  await t.test('8.8 · a full retry repairs only a missing block and preserves the independent receipt', async () => {
    const key = 'cf-block-' + index.wal.find((e) => e.name === receipt.last).blocks.at(-1) + '.bin'
    const block = join(store, key)
    const offline = join(dir, 'offline-boundary')
    const writes = stats.writes
    await rename(block, offline)
    await assert.rejects(verify(required), /REMOTE_MISMATCH/)
    assert.deepEqual(await pushSnapshot(cfg, remote), receipt)
    assert.equal(stats.writes, writes + 1)
    assert.deepEqual(await readFile(block), await readFile(offline))
    assert.deepEqual(await readFile(catalogue), raw)
    assert.equal((await verify(required)).status, 'CIPHERTEXT_RANGE_VERIFIED')
  })

  await t.test('8.8 · append checks the receipt, dates, WAL boundary and missing segment', async (trial) => {
    const append = () => appendWal(cfg, remote, receipt.snapshot)
    const writes = stats.writes
    const idleReads = stats.reads
    const idle = await append()
    assert.equal(stats.reads - idleReads, 1)
    assert.equal(idle.status, 'WAL_UNCHANGED')
    assert.equal(idle.snapshot, receipt.snapshot)
    assert.equal(stats.writes, writes)
    await assert.rejects(appendWal(cfg, remote, '0'.repeat(64)), /REMOTE_MISMATCH/)
    await assert.rejects(appendWal({ ...cfg, systemId: '54321' }, remote, receipt.snapshot), /SOURCE_MISMATCH/)
    await rename(old, moved)
    await assert.rejects(append(), /GENERATION_CHANGED/)
    await rename(moved, old)
    const anchor = join(wal, segment(3), 'receipt.json')
    const saved = await readFile(anchor)
    await writeFile(anchor, JSON.stringify({ ...JSON.parse(saved), input: 'a'.repeat(64) }))
    await assert.rejects(append(), /WAL_MISMATCH/)
    await writeFile(anchor, saved)
    await rename(join(wal, segment(2)), join(dir, 'missing'))
    await assert.rejects(append(), /WAL_GAP/)
    await rename(join(dir, 'missing'), join(wal, segment(2)))
    assert.equal(stats.writes, writes)
    await addSegment(5)
    await assert.rejects(append(), /WAL_GAP/)
    assert.equal(stats.writes, writes)
    assert.deepEqual(
      (await readdir(store)).filter((f) => f.endsWith('.json')),
      ['cf-snapshot-' + receipt.snapshot + '.json']
    )
    await addSegment(4)
    // An intact local archive cannot prove the linking segment still exists at the receiver.
    const link = index.wal.find((e) => e.name === receipt.last)
    const object = 'cf-block-' + link.blocks.at(-1) + '.bin'
    for (const fault of ['missing', 'damaged', 'interrupted']) {
      await trial.test('8.8 · do not extend a remote WAL boundary that is ' + fault, async () => {
        const broken = {
          ...remote,
          async get(name, max) {
            if (name !== object) return remote.get(name, max)
            if (fault === 'missing') return null
            if (fault === 'interrupted') throw Error('REMOTE_RETRY')
            const bytes = await remote.get(name, max)
            bytes[bytes.length - 1] ^= 1
            return bytes
          }
        }
        await assert.rejects(
          appendWal(cfg, broken, receipt.snapshot),
          fault === 'interrupted' ? /REMOTE_RETRY/ : /REMOTE_MISMATCH/
        )
        assert.equal(stats.writes, writes)
        assert.deepEqual(await readFile(catalogue), raw)
      })
    }
    const reads = stats.reads
    const next = await append()
    assert.equal(next.status, 'WAL_APPENDED')
    assert.equal(next.added, 2)
    assert.equal(next.segments, 5)
    // Receipt, remote boundary, two new WAL objects and the new catalogue, no older payloads.
    assert.equal(stats.reads - reads, 4 + link.blocks.length)
    assert.deepEqual(await readFile(catalogue), raw)
    const after = stats.writes
    assert.deepEqual(await append(), next)
    const throughFive = { first: segment(2), last: segment(5) }
    await assert.rejects(verify(throughFive), /WAL_RANGE_MISSING/)
    const priorBlock = 'cf-block-' + index.wal[0].blocks[0] + '.bin'
    const missingOld = { get: (name, max) => (name === priorBlock ? null : remote.get(name, max)) }
    await assert.rejects(verifyRange(cfg, missingOld, next.snapshot, throughFive), /REMOTE_MISMATCH/)
    const checked = await verifyRange(cfg, remote, next.snapshot, throughFive)
    assert.deepEqual(checked.required, throughFive)
    assert.equal(checked.segments, 5)
    assert.equal((await pushSnapshot(cfg, remote)).snapshot, next.snapshot)
    assert.equal(stats.writes, after)
    const downloadDir = join(dir, 'full-recovery')
    await mkdir(downloadDir, secure)
    const { output } = await fetchSnapshot(cfg, remote, next.snapshot, downloadDir)
    assert.deepEqual(await readdir(join(output, 'wal-' + systemId + '-' + epoch)), [1, 2, 3, 4, 5].map(segment))
  })

  for (const fault of ['first base', 'earlier WAL receipt']) {
    await t.test('8.24 · reject a change to the ' + fault + ' during download', async () => {
      const receive = join(dir, fault)
      await mkdir(receive, secure)
      const lastBlock = 'cf-block-' + index.wal.at(-1).blocks.at(-1) + '.bin'
      const changing = {
        async get(key, max) {
          if (key === lastBlock) {
            const [stage] = await readdir(receive)
            const partial = join(receive, stage, '.partial')
            if (fault === 'first base') {
              const base = index.bases[0]
              const path = join(partial, 'daily-' + epoch, base.date, base.id + '.enc')
              const bytes = await readFile(path)
              bytes[0] ^= 1
              await writeFile(path, bytes)
            } else {
              const path = join(partial, 'wal-' + systemId + '-' + epoch, segment(1), 'receipt.json')
              const previous = JSON.parse(await readFile(path))
              await writeFile(path, JSON.stringify({ ...previous, input: '0'.repeat(64) }))
            }
          }
          return remote.get(key, max)
        }
      }
      await assert.rejects(
        fetchSnapshot(cfg, changing, receipt.snapshot, receive),
        fault === 'first base' ? /ARCHIVE_DAMAGED/ : /WAL_MISMATCH/
      )
      assert.deepEqual(await readdir(receive), [])
      assert.deepEqual(await readFile(catalogue), raw)
    })
  }
  await t.test('8.8 · interrupted downloads preserve existing directories and all prior receipts', async () => {
    const unrelated = join(sink, 'received-ABC123')
    await mkdir(unrelated, secure)
    const unreliable = {
      get: async (key, max) => {
        if (key.includes('block-')) throw Object.assign(Error('disk full'), { code: 'ENOSPC' })
        return remote.get(key, max)
      }
    }
    await assert.rejects(fetchSnapshot(cfg, unreliable, receipt.snapshot, sink), { code: 'ENOSPC' })
    assert.deepEqual(await readdir(sink), ['received-ABC123'])
    await rename(unrelated, join(dir, 'unchanged'))
    assert.deepEqual(await readFile(catalogue), raw)
  })
  await rename(target, join(dir, 'offline'))
  await t.test('8.8 · after source loss the independently pinned snapshot is verifiable without writing', async () => {
    const writes = stats.writes
    const point = { first: segment(2), last: segment(2) }
    const checked = await verify(point)
    assert.deepEqual(checked, {
      ...receipt,
      status: 'CIPHERTEXT_RANGE_VERIFIED',
      required: point,
      verifiedBytes: String(3 * 1024 * 1024 + 2 * Buffer.byteLength(plaintext + '0'))
    })
    assert.equal(stats.writes, writes)
    assert.deepEqual(await readdir(sink), [])
  })
  const fetchCopy = () => fetchSnapshot(cfg, remote, receipt.snapshot, sink)
  const block = join(store, 'cf-block-' + index.wal[1].blocks[0] + '.bin')
  for (const f of [catalogue, block]) {
    const good = await readFile(f)
    await writeFile(f, Buffer.alloc(good.length))
    await assert.rejects(verify(required), /REMOTE_MISMATCH/)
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
