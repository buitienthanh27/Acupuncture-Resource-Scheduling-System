import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import test from 'node:test'
import { activate, checkBudget, extract, parseCommand, verifiedDevice } from '../../deploy/uat/receive.mjs'
import { batchSha256 } from '../web-migrations.mjs'
import { bundle } from './bundle-uat.mjs'
import { verifyCandidate } from './candidate.mjs'
import { waitForSource } from './backup.mjs'

test('8.7 · retry only temporary PostgreSQL readiness failures with a bounded budget', async () => {
  const cfg = { schema: 'clinicflow' }
  const ready = { version: 180000, schema: cfg.schema, standby: false, shared: false, extra_spaces: false }
  const waits = []
  const pause = async (ms) => waits.push(ms)
  let attempts = 0
  const failing = (code) => ({
    async query() {
      attempts++
      throw Object.assign(Error('private diagnostic'), { code })
    }
  })
  for (const code of ['ECONNREFUSED', '57P03', 'ETIMEDOUT']) {
    attempts = 0
    waits.length = 0
    await assert.rejects(waitForSource(failing(code), cfg, pause), { message: 'DATABASE_NOT_READY' })
    assert.equal(attempts, 12)
    assert.deepEqual(waits, Array(11).fill(5000))
  }
  waits.length = 0
  await assert.rejects(waitForSource(failing('28P01'), cfg, pause), { code: '28P01' })
  for (const change of [{ standby: true }, { shared: true }, { schema: 'other' }, { version: 170000 }]) {
    const pool = { query: async () => ({ rows: [{ ...ready, ...change }] }) }
    await assert.rejects(waitForSource(pool, cfg, pause), /WRONG_CLUSTER/)
  }
  assert.deepEqual(waits, [])
})

test('Trial deployment requires the verified Linux block device before writing', () => {
  assert.equal(verifiedDevice('2523\n', 2523), true)
  for (const output of ['', 'non_block', '2524', '2523 extra', '2523\n2524', '2.523e3']) {
    assert.equal(verifiedDevice(output, 2523), false)
  }
  assert.equal(verifiedDevice('0', 0), false)
})

test('Trial deployment refuses shared paths, resource pressure and missing slice limits', () => {
  const ok = {
    isolated: true,
    size: 50e9,
    free: 22.5e9,
    availableMiB: 4096,
    shared: true,
    high: 2560 * 2 ** 20,
    max: 3072 * 2 ** 20,
    swap: 0,
    cpu: '100000 100000'
  }
  checkBudget(ok)
  checkBudget({ ...ok, shared: false, availableMiB: 1024 })
  for (const input of [
    { isolated: false },
    { size: 50e9 + 1 },
    { free: 22.5e9 - 1 },
    { size: 12e9, free: 4e9 },
    { free: NaN },
    { availableMiB: 4095 },
    { availableMiB: 1023, shared: false },
    { high: NaN },
    { max: Infinity },
    { swap: 1 },
    { cpu: 'max 100000' },
    { cpu: '100001 100000' }
  ]) {
    assert.throws(
      () => checkBudget({ ...ok, ...input }),
      /VOLUME_REQUIRED|DISK_HEADROOM|HOST_MEMORY_PRESSURE|SLICE_REQUIRED/
    )
  }
})

test('LAN-05-S6/S7 schedules one UTC midnight run for Vietnam and one catch-up after restart', () => {
  const schedule = readFileSync('deploy/uat/backup.cron.example', 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim().replace(/\s+/g, ' '))
    .filter((line) => line && !line.startsWith('#'))
  assert.deepEqual(schedule, [
    '0 17 * * * root /usr/bin/systemctl start clinicflow-backup@daily.service',
    '@reboot root /usr/bin/systemctl start clinicflow-backup@catch-up.service'
  ])
  const unit = readFileSync('deploy/uat/clinicflow-backup@.service', 'utf8')
  assert.match(unit, /^ExecStart=.*\/scripts\/web\/backup\.mjs \/etc\/clinicflow-uat\/backup\.json --%i\r?$/m)
})

test('Shared host uses isolated PostgreSQL, private listener, bounded units and a forced SSH command', () => {
  const config = (file) => readFileSync(join('deploy/uat', file), 'utf8').replaceAll('\r', '')
  for (const name of ['clinicflow-uat.service', 'clinicflow-pg.service', 'clinicflow-backup@.service']) {
    const service = config(name)
    assert.match(service, /^Slice=clinicflow\.slice$/m)
    assert.match(service, /^AssertPathIsMountPoint=\/srv\/clinicflow-uat$/m)
    assert.match(service, /^MemoryMax=\d+M$/m)
    assert.doesNotMatch(service, /postgresql\.service|^User=root$/m)
  }
  const limits = config('clinicflow.slice')
  assert.doesNotMatch(limits, /^CPUAccounting=/m)
  for (const line of ['CPUQuota=100%', 'MemoryHigh=2560M', 'MemoryMax=3072M', 'MemorySwapMax=0'])
    assert.ok(limits.split('\n').includes(line))
  const pg = config('postgresql.conf')
  for (const line of [
    "listen_addresses = '127.0.0.1'",
    "unix_socket_directories = '/run/clinicflow-pg'",
    'port = 55439',
    'shared_buffers = 256MB',
    'max_connections = 24',
    'fsync = on',
    'full_page_writes = on',
    'synchronous_commit = on'
  ])
    assert.ok(pg.split('\n').includes(line))
  assert.equal(JSON.parse(config('target.json.example')).origin, 'https://uat.clinic.test:18444')
  assert.doesNotMatch(config('nginx-stream.conf.example'), /^\s*listen/m)
  assert.match(
    config('authorized_keys.example'),
    /^restrict,command=".*sudo -n \/usr\/local\/lib\/clinicflow\/dispatch.sh"/
  )
  assert.match(config('dispatch.sh'), /--slice=clinicflow.slice --uid=clinicflow_deploy/)
  assert.match(config('sudoers.example'), /dispatch.sh ""/)
  assert.match(config('run.sh'), /--max-old-space-size=512/)
})

function temporary(t) {
  const root = mkdtempSync(resolve('tmp/check-delivery-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  return root
}

test('Restricted command only accepts one revision, SHA-256 and monotone run number', () => {
  const revision = 'a'.repeat(40),
    digest = 'b'.repeat(64)
  const good = 'install ' + revision + ' ' + digest + ' 42'
  assert.deepEqual(parseCommand(good), { revision, digest, run: 42 })
  for (const bad of [
    '',
    good + '\n',
    good + ' extra',
    'install HEAD ' + digest + ' 1',
    good.slice(0, -2) + '0',
    'restart'
  ])
    assert.throws(() => parseCommand(bad), /REFUSED/)
})

test('Archive from the actual build survives transfer, tampering and migration mismatch block activation', async (t) => {
  const dir = temporary(t)
  const path = join(dir, 'bundle')
  const revision = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()
  const digest = await bundle(path, revision)
  const info = JSON.parse(readFileSync(join(path, 'inventory.json'), 'utf8'))
  assert.equal(info.revision, revision)
  assert.equal(info.sha256, digest)
  const bytes = readFileSync(join(path, 'clinicflow.tar.gz'))
  const output = join(dir, 'output')
  mkdirSync(output)
  assert.throws(() => extract(bytes.subarray(1), digest, output, batchSha256), /DIGEST_MISMATCH/)
  assert.throws(() => extract(bytes, digest, output, 'unapproved'), /DATABASE_REVIEW_REQUIRED/)
  const release = join(dir, 'release')
  mkdirSync(release)
  extract(bytes, digest, release, batchSha256)
  assert.equal(verifyCandidate(release, info.inventory.sha256).files, info.items.length)
  assert.ok(info.items.every((row) => !/(\.env|\.pem|\.key|node_modules|clinicflow_test|^tmp\/)/.test(row.path)))
})

test('Unexpected configuration cannot get into the release, even with a matching archive digest', (t) => {
  const root = temporary(t)
  const target = join(root, 'output')
  mkdirSync(target)
  writeFileSync(join(root, 'unexpected.txt'), 'synthetic')
  const bytes = execFileSync('tar', ['-czf', '-', 'unexpected.txt'], { cwd: root })
  const digest = createHash('sha256').update(bytes).digest('hex')
  assert.throws(() => extract(bytes, digest, target, batchSha256), /UNSAFE_ARCHIVE/)
})

test('Activation refuses older runs, pauses on failed readiness and preserves previous pointer', (t) => {
  const dir = temporary(t)
  const first = join(dir, 'first'),
    second = join(dir, 'second')
  mkdirSync(first)
  mkdirSync(second)
  let count = 0
  const restart = () => count++
  activate(dir, first, 5, restart)
  assert.equal(readFileSync(join(dir, 'current'), 'utf8').trim(), first)
  for (const n of [4, 5]) assert.throws(() => activate(dir, second, n, restart), /STALE_RUN/)
  assert.throws(
    () =>
      activate(dir, second, 6, () => {
        throw Error('health check')
      }),
    /health check/
  )
  assert.equal(readFileSync(join(dir, 'previous'), 'utf8').trim(), first)
  assert.throws(() => activate(dir, first, 7, restart), /UAT_PAUSED/)
  assert.equal(count, 1)
})
