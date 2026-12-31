import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync } from 'node:fs'
import { mkdir, mkdtempDisposable, readdir, utimes, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import test from 'node:test'
import { zipSync } from 'fflate'
import { reviewGithub } from './review-github.mjs'
import { buildInventory, verifyCandidate } from './candidate.mjs'
import { bundle } from './bundle-uat.mjs'
import { fingerprint, requiredChecks, verifyLocalHandoff } from './local-handoff.mjs'
import { localChecks } from './local-checks.mjs'
import { cleanHandoff, reconcileQueue, reviewLocal } from './review-local.mjs'
import { batchSha256, localProfiles } from '../web-migrations.mjs'
import { sampleWal } from './wal-status.mjs'

test('8.23 · read-only WAL status distinguishes queued work, old partials and pressure on a shared volume', async (t) => {
  const { path, remove } = await mkdtempDisposable(join(tmpdir(), 'cf-wal-observe-'))
  t.after(remove)
  const data = join(path, 'data')
  const root = join(path, 'archive')
  const status = join(data, 'pg_wal', 'archive_status')
  const segment = '000000010000000000000007'
  const pending = join(root, '.pending-abc123')
  const ready = join(status, segment + '.ready')
  await mkdir(status, { recursive: true, mode: 0o700 })
  await mkdir(root, { mode: 0o700 })
  const sample = (limit, blocks = 2000n) =>
    sampleWal({ data, root, segmentBytes: 2 ** 20 }, limit, async () => ({ bsize: 4096n, bavail: blocks }))
  assert.deepEqual((await sample(60)).alerts, ['NO_SEGMENTS'])
  await mkdir(join(root, '000000010000000000000006'))
  await writeFile(join(status, '000000010000000000000006.done'), '')
  await writeFile(ready, '')
  await mkdir(pending)
  const current = await sample(60)
  assert.equal(current.published, 1)
  assert.equal(current.status, 'OBSERVED')
  assert.equal(current.waiting.count, 1)
  assert.equal(current.pending.count, 1)
  assert.equal(current.disk.shared, true)
  assert.deepEqual((await sample(60, 400n)).alerts, ['SHARED_SPACE'])
  assert.deepEqual((await sample(60, 2n)).alerts, ['PGDATA_SPACE', 'ARCHIVE_SPACE', 'SHARED_SPACE'])
  const then = new Date(Date.now() - 120000)
  await utimes(ready, then, then)
  await utimes(pending, then, then)
  const before = await readdir(path, { recursive: true })
  const delayed = await sample(60)
  assert.deepEqual(delayed.alerts, ['ARCHIVE_DELAY', 'UNPUBLISHED'])
  assert.ok(delayed.waiting.oldestSeconds >= 120)
  assert.equal(delayed.status, 'ATTENTION')
  assert.ok(!JSON.stringify(delayed).includes(segment))
  assert.deepEqual(await readdir(path, { recursive: true }), before)
  await assert.rejects(sample(0), /INVALID_AGE/)
  await assert.rejects(sample('1.5'), /INVALID_AGE/)
  const future = new Date(Date.now() + 60000)
  await utimes(ready, future, future)
  await assert.rejects(sample(60), /CLOCK_ROLLBACK/)
})

test('G5 keeps distinct clinical scenarios and never benchmarks the server during the browser suite', () => {
  const plan = new Map(localChecks('npm'))
  assert.equal(plan.size, 28)
  assert.deepEqual([...plan.keys()], requiredChecks)
  const clinical = ['--env-file=.env', 'scripts/oc07-clinical-smoke.mjs']
  const scenarios = {
    'book-switch': ['--book-draft', '--switch-drafts'],
    'readiness-mouse': ['--workspace-readiness'],
    'readiness-touch': ['--workspace-readiness', '--touch-dispatch'],
    'verify-order': ['--verify-order'],
    'record-check': ['--record-check'],
    'period-review': ['--record-recheck', '--midnight', '--period-review'],
    summary: ['--summary'],
    'legacy-entry': ['--record-recheck', '--legacy-entry'],
    'legacy-midnight': ['--record-recheck', '--legacy-entry', '--midnight']
  }
  for (const [name, flags] of Object.entries(scenarios)) assert.deepEqual(plan.get(name), [...clinical, ...flags])
  assert.deepEqual(plan.get('three-periods'), [
    '--env-file=.env',
    'scripts/oc07-shared-calendar.mjs',
    '--three-periods'
  ])
  assert.ok([...plan.values()].every((args) => !args.includes('--load')))
})

test('G6 local copy binds runtime, SQL, backup and web assets to one external fingerprint', (t) => {
  const dir = mkdtempSync('tmp/check-copy-')
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return exercise(join(dir, 'candidate'))
})

async function handoffFixture(t) {
  const dir = mkdtempSync('tmp/check-handoff-')
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const { items, ...candidate } = await buildInventory(join(dir, 'candidate'))
  const manifest = join(dir, 'inventory.json')
  writeFileSync(manifest, JSON.stringify(items))
  const time = new Date().toISOString()
  const evidence = {
    scope: 'local-only',
    started: time,
    finished: time,
    passed: true,
    candidate,
    batchSha256,
    structure: localProfiles.web.structure,
    revision: { head: '1'.repeat(40), sourceSha256: '2'.repeat(64), modified: true },
    checks: requiredChecks.map((name) => ({ name, exit: 0, signal: null, ms: 1 }))
  }
  const save = (patch) => {
    const bytes = JSON.stringify({ ...evidence, ...patch })
    writeFileSync(join(dir, 'checks.json'), bytes)
    return fingerprint(bytes)
  }
  const head = evidence.revision.head
  const pinned = save({ revision: { head, modified: false, sourceSha256: fingerprint(head) } })
  return { dir, items, candidate, manifest, evidence, save, head, pinned }
}

test('LAN-06-S1 compares the delivered archive itself with a clean G5 and two independent digests', async (t) => {
  const { dir, head, pinned, candidate, items } = await handoffFixture(t)
  const delivery = join(dir, 'delivery')
  const digest = await bundle(delivery, head)
  const metadata = join(delivery, 'inventory.json')
  const info = JSON.parse(readFileSync(metadata, 'utf8'))
  const review = (...args) => reviewLocal(dir, pinned, head, ...args)
  const result = review(delivery, digest)
  assert.equal(result.deliverySha256, digest)
  assert.equal(result.releaseDecision, null)
  assert.throws(() => review(delivery), /EXPECTED_DELIVERY/)
  assert.throws(() => review(delivery, digest, 'extra'), /EXPECTED_DELIVERY/)
  assert.throws(() => review(delivery, 'f'.repeat(64)), /DIGEST_MISMATCH/)
  for (const patch of [
    { revision: 'b'.repeat(40) },
    { sha256: 'b'.repeat(64) },
    { migrationBatch: 'unapproved' },
    { inventory: { ...candidate, files: candidate.files + 1 } },
    { items: items.slice(1) }
  ]) {
    writeFileSync(metadata, JSON.stringify({ ...info, ...patch }))
    assert.throws(() => review(delivery, digest), /DELIVERY_MISMATCH/)
  }
  // A self-consistent tar digest and a copied inventory cannot replace the G5 files.
  writeFileSync(join(delivery, 'app/dist/web/index.html'), 'different build')
  execFileSync('tar', ['-czf', '../other.tar.gz', '-T', '-'], {
    cwd: join(delivery, 'app'),
    input: items.map(({ path }) => path + '\n').join('')
  })
  const other = readFileSync(join(delivery, 'other.tar.gz'))
  writeFileSync(join(delivery, 'clinicflow.tar.gz'), other)
  writeFileSync(metadata, JSON.stringify({ ...info, sha256: fingerprint(other) }))
  assert.throws(() => review(delivery, fingerprint(other)), /CANDIDATE_MISMATCH/)
})

test('9.4 binds the GitHub ZIP to the successful push, exact attempt and G5 files without granting release', async (t) => {
  const { dir, pinned, head } = await handoffFixture(t)
  const handoff = cleanHandoff(dir, pinned, head)
  const delivery = join(dir, 'delivery')
  const tarDigest = await bundle(delivery, head)
  const files = {
    'clinicflow.tar.gz': readFileSync(join(delivery, 'clinicflow.tar.gz')),
    'inventory.json': readFileSync(join(delivery, 'inventory.json'))
  }
  const zip = zipSync(files)
  const repository = { full_name: 'buitienthanh27/Acupuncture-Resource-Scheduling-System' }
  const run = {
    id: 123,
    head_sha: head,
    head_branch: 'main',
    event: 'push',
    repository,
    head_repository: repository,
    path: '.github/workflows/clinicflow.yml',
    run_attempt: 2,
    status: 'completed',
    conclusion: 'success'
  }
  const artifact = {
    id: 678,
    workflow_run: { id: run.id, head_sha: head, head_branch: 'main' },
    name: 'clinicflow-' + head + '-2',
    expired: false
  }
  const check = (change = {}, patch = {}, bytes = zip) =>
    reviewGithub(
      handoff,
      123,
      { ...run, ...change },
      {
        total_count: 1,
        artifacts: [{ ...artifact, digest: 'sha256:' + fingerprint(bytes), size_in_bytes: bytes.length, ...patch }]
      },
      bytes
    )
  const result = check()
  assert.equal(result.deliverySha256, tarDigest)
  assert.equal(result.zipSha256, fingerprint(zip))
  assert.equal(result.artifactId, 678)
  assert.equal(result.releaseDecision, null)
  for (const patch of [
    { id: 999 },
    { head_sha: 'b'.repeat(40) },
    { event: 'pull_request' },
    { head_branch: 'other' },
    { repository: {} },
    { head_repository: {} },
    { path: 'other.yml' },
    { status: 'in_progress' },
    { conclusion: 'failure' }
  ]) {
    assert.throws(() => check(patch), /UNEXPECTED_GITHUB_RUN/)
  }
  assert.throws(
    () => reviewGithub(handoff, 123, run, { total_count: 2, artifacts: [artifact, artifact] }, zip),
    /UNEXPECTED_GITHUB_ARTIFACT/
  )
  assert.throws(() => check({ run_attempt: 3 }), /UNEXPECTED_GITHUB_ARTIFACT/)
  assert.throws(() => check({}, { expired: true }), /UNEXPECTED_GITHUB_ARTIFACT/)
  assert.throws(() => check({}, { workflow_run: { ...artifact.workflow_run, id: 999 } }), /UNEXPECTED_GITHUB_ARTIFACT/)
  assert.throws(() => check({}, { digest: 'sha256:' + tarDigest }), /ZIP_DIGEST_MISMATCH/)
  assert.throws(() => check({}, { size_in_bytes: 1 }), /ZIP_DIGEST_MISMATCH/)
  assert.throws(() => check({}, {}, zipSync({ 'inventory.json': files['inventory.json'] })), /INVALID_ZIP_CONTENTS/)
  assert.throws(() => check({}, {}, zipSync({ ...files, 'extra.txt': new Uint8Array([1]) })), /INVALID_ZIP_CONTENTS/)
  const wrong = Buffer.from(JSON.stringify({ ...JSON.parse(files['inventory.json']), revision: 'f'.repeat(40) }))
  assert.throws(() => check({}, {}, zipSync({ ...files, 'inventory.json': wrong })), /DELIVERY_MISMATCH/)
})

test('Local handoff refuses incomplete, unrelated or altered evidence even if all candidate files are present', async (t) => {
  const { dir, items, candidate, manifest, evidence, save, head, pinned } = await handoffFixture(t)
  const verify = (proof) => verifyLocalHandoff(dir, proof)
  assert.equal(reviewLocal(dir, pinned, head).releaseDecision, null)
  assert.throws(() => reviewLocal(dir, pinned, 'abcdef'), /EXPECTED_COMMIT/)
  assert.throws(() => reviewLocal(dir, pinned, 'b'.repeat(40)), /WRONG_COMMIT/)
  assert.throws(
    () => reviewLocal(dir, save({ revision: { head, modified: true, sourceSha256: fingerprint(head) } }), head),
    /SOURCE_NOT_CLEAN/
  )
  assert.throws(
    () => reviewLocal(dir, save({ revision: { ...evidence.revision, modified: false } }), head),
    /SOURCE_NOT_CLEAN/
  )
  const original = save({})
  assert.deepEqual(verify(original).candidate, candidate)
  assert.throws(() => verify(''), /EXPECTED_CHECKS_SHA256/)
  const { checks } = evidence
  for (const invalid of [
    checks.slice(1),
    checks.slice(0, 18),
    checks.filter((check) => check.name !== 'readiness-touch'),
    checks.filter((check) => check.name !== 'legacy-entry'),
    checks.filter((check) => check.name !== 'station-rights'),
    [...checks, checks[0]],
    checks.toReversed(),
    checks.with(1, { ...checks[1], exit: 1 }),
    checks.with(2, { ...checks[2], signal: 'SIGTERM' })
  ]) {
    assert.throws(() => verify(save({ checks: invalid })), /INVALID_STEPS/)
  }
  assert.throws(() => verify(save({ passed: false })), /INCOMPLETE_LOCAL_RUN/)
  assert.throws(() => verify(original), /CHECKS_MISMATCH/)
  assert.throws(() => verify(save({ scope: 'production' })), /INCOMPLETE_LOCAL_RUN/)
  assert.throws(() => verify(save({ revision: {} })), /INCOMPLETE_LOCAL_RUN/)
  assert.throws(() => verify(save({ batchSha256: 'old' })), /SCHEMA_MISMATCH/)
  assert.throws(() => verify(save({ structure: 'old' })), /SCHEMA_MISMATCH/)
  assert.throws(
    () => verify(save({ candidate: { ...candidate, web: candidate.backend } })),
    /INVALID_CANDIDATE_SUMMARY/
  )
  assert.throws(() => verify(save({ candidate: { ...candidate, sha256: '0'.repeat(64) } })), /CANDIDATE_MISMATCH/)
  writeFileSync(manifest, JSON.stringify(items.slice(1)))
  assert.throws(() => verify(save({})), /INVENTORY_MISMATCH/)
})

async function exercise(root) {
  const { items, sha256, files, bytes } = await buildInventory(root)
  const verify = () => verifyCandidate(root, sha256)
  assert.deepEqual(verify(), { sha256, files, bytes })
  // A clean Windows clone must package the same runtime bytes as GitHub on Linux.
  const scripts = items.map((item) => item.path).filter((path) => path.startsWith('scripts/'))
  const attributes = execFileSync('git', ['check-attr', 'eol', '--', ...scripts], { encoding: 'utf8' })
  assert.deepEqual(
    attributes.trim().split(/\r?\n/),
    scripts.map((path) => path + ': eol: lf')
  )
  for (const path of scripts) assert.ok(!readFileSync(join(root, path)).includes('\r\n'), path + ' must use LF')
  // The backend resolves the blank workbook relative to the compiled module.
  // A test against the repository alone will miss an incomplete handoff.
  const workbook = await import(pathToFileURL(join(root, 'dist/backend/infrastructure/excel/history-workbook.js')))
  assert.deepEqual(
    await workbook.historyTemplate(),
    readFileSync('Docs/requirements/templates/ClinicFlow-History-v1.xlsx')
  )
  const wal = await import(pathToFileURL(join(root, 'scripts/web/wal.mjs')))
  assert.equal(typeof wal.archiveWal, 'function')
  assert.equal(typeof wal.restoreWal, 'function')
  const health = await import(pathToFileURL(join(root, 'scripts/web/wal-status.mjs')))
  assert.equal(typeof health.sampleWal, 'function')
  const mirror = await import(pathToFileURL(join(root, 'scripts/web/onedrive.mjs')))
  assert.equal(typeof mirror.pushSnapshot, 'function')
  assert.equal(typeof mirror.appendWal, 'function')
  assert.equal(typeof mirror.checkSpace, 'function')
  assert.equal(typeof mirror.verifyRange, 'function')
  assert.equal(typeof mirror.fetchSnapshot, 'function')
  assert.equal((await buildInventory()).sha256, sha256)
  assert.throws(() => verifyCandidate(root, ''), /EXPECTED_SHA256/)
  assert.throws(() => verifyCandidate(root, '0'.repeat(64)), /CANDIDATE_MISMATCH/)
  const extra = join(root, 'dist/web/extra.js')
  writeFileSync(extra, '')
  assert.throws(verify, /CANDIDATE_MISMATCH/)
  unlinkSync(extra)
  const file = items.find((it) => it.path === 'dist/web/index.html')
  writeFileSync(join(root, file.path), Buffer.alloc(file.size))
  assert.throws(verify, /CANDIDATE_MISMATCH/)
  unlinkSync(join(root, file.path))
  assert.throws(verify, /CANDIDATE_MISMATCH/)
}

test('9.4 reconciles each open ID exactly once, including multi-digit task numbers', () => {
  const tasks = '- [ ] 8.1 First\r\n- [x] 8.2 Done\r\n- [ ] 8.10 Last'
  const line = '| Thiết bị | 8.1, 8.10 | Ghi nhận |'
  assert.deepEqual(reconcileQueue(tasks, line), {
    total: 3,
    complete: 1,
    remaining: 2,
    groups: [{ group: 'Thiết bị', count: 2, ids: ['8.1', '8.10'] }]
  })
  assert.throws(() => reconcileQueue('', line), /TASKS_NOT_FOUND/)
  assert.throws(() => reconcileQueue(tasks + '\n' + tasks, line), /DUPLICATE_TASK 8.1/)
  assert.throws(() => reconcileQueue(tasks, line + '\n' + line), /DUPLICATE_QUEUE 8.1/)
  assert.throws(() => reconcileQueue(tasks, line.replace(', 8.10', '')), /MISSING_TASK 8.10/)
  assert.throws(() => reconcileQueue(tasks, line.replace('8.10', '8.2')), /NOT_OPEN 8.2/)
})
