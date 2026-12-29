import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import test from 'node:test'
import { buildInventory, verifyCandidate } from './candidate.mjs'
import { fingerprint, requiredChecks, verifyLocalHandoff } from './local-handoff.mjs'
import { reconcileQueue, reviewLocal } from './review-local.mjs'
import { batchSha256, localProfiles } from '../web-migrations.mjs'

test('G6 local copy binds runtime, SQL, backup and web assets to one external fingerprint', (t) => {
  const dir = mkdtempSync('tmp/check-copy-')
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  return exercise(join(dir, 'candidate'))
})
test('Local handoff refuses incomplete, unrelated or altered evidence even if all candidate files are present', async (t) => {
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
  const verify = (proof) => verifyLocalHandoff(dir, proof)
  const head = evidence.revision.head
  const pinned = save({ revision: { head, modified: false, sourceSha256: fingerprint(head) } })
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
