import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import { compare, statistics, summarize } from './nfr.mjs'

const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')
const encode = (v) => Buffer.from(JSON.stringify(v))

// Test-only values. These are not performance targets for a clinic.
function fixture() {
  const first = {
    environment: 'target',
    id: 'probeA',
    build: sha('candidate'),
    profile: sha('device-network-workload'),
    started: '2026-01-10T00:00:00.000Z',
    ended: '2026-01-10T00:10:00.000Z',
    integrity: true,
    samples: { 'api/search': [3, 9], 'sse/recovery': [4] }
  }
  const approval = {
    reviewer: 'tester',
    approvedAt: '2026-01-10T00:20:00.000Z',
    baseline: sha(encode(first)),
    limits: {
      'api/search': { minSuccess: 2, maxErrorRate: 0, p95Ms: 15 },
      'sse/recovery': { minSuccess: 1, maxErrorRate: 0.5, p95Ms: 7 }
    }
  }
  const second = {
    ...first,
    id: 'runB',
    approval: sha(encode(approval)),
    started: '2026-01-10T00:30:00.000Z',
    ended: '2026-01-10T00:40:00.000Z',
    samples: { 'api/search': [4, 15], 'sse/recovery': [7, 'timeout'] }
  }
  const pinned = second.approval
  return { first, second, approval, check: () => compare(encode(first), encode(approval), pinned, encode(second)) }
}

test('nearest rank uses all successful observations without rounding or deleting slow results', () => {
  const values = Array.from({ length: 20 }, (_, i) => 20 - i)
  assert.deepEqual(statistics([...values, 'error', 'timeout']), { ok: 20, errors: 1, timeouts: 1, p50: 10, p95: 19 })
  assert.deepEqual(statistics(['timeout']), { ok: 0, errors: 0, timeouts: 1, p50: null, p95: null })
  assert.equal(statistics([508, 114, 77, 118, 74]).p95, 508)
  for (const invalid of [null, NaN, Infinity, -1, true, '1'])
    assert.throws(() => statistics([invalid]), /INVALID_SAMPLE/)
})

test('separate limits stay inclusive and a comparison never signs off a release', () => {
  const result = fixture().check()
  assert.deepEqual(
    result.checks.map((c) => c.issues),
    [[], []]
  )
  assert.equal(result.releaseDecision, null)
})

test('insufficient data, timeouts and missed limits remain visible per flow', () => {
  const { second, check } = fixture()
  second.samples['api/search'] = [15.01, 'timeout']
  second.samples['sse/recovery'] = ['error']
  assert.deepEqual(
    check().checks.map((c) => c.issues),
    [
      ['INSUFFICIENT_SAMPLES', 'ERROR_RATE', 'LATENCY'],
      ['INSUFFICIENT_SAMPLES', 'ERROR_RATE']
    ]
  )
  delete second.samples['sse/recovery']
  assert.throws(check, /FLOW_MISMATCH/)
})

test('no retrospective approval, no changes to an approved limit or its baseline', () => {
  const edited = fixture()
  edited.approval.limits['api/search'].p95Ms++
  assert.throws(edited.check, /APPROVAL_CHANGED/)
  const old = fixture()
  old.first.samples['api/search'].push(1)
  assert.throws(old.check, /APPROVAL_MISMATCH/)
  const early = fixture()
  early.second.started = early.approval.approvedAt
  assert.throws(early.check, /APPROVAL_ORDER/)
})

test('rejects untyped reviewers, incomplete approval and ambiguous targets even with a matching file digest', () => {
  for (const [update, expected] of [
    [(v) => (v.reviewer = ['tester']), /APPROVAL_MISMATCH/],
    [(v) => (v.limits['api/search'].minSuccess = 0), /INVALID_MINIMUM/],
    [(v) => (v.limits['api/search'].p95Ms = 0), /INVALID_LIMIT/],
    [(v) => (v.limits['sse/recovery'].maxErrorRate = 1.01), /INVALID_LIMIT/],
    [(v) => delete v.limits['sse/recovery'], /FLOW_MISMATCH/]
  ]) {
    const { first, approval, second } = fixture()
    update(approval)
    second.approval = sha(encode(approval))
    assert.throws(() => compare(encode(first), encode(approval), second.approval, encode(second)), expected)
  }
})

test('rejects development evidence, wrong package, stale workload, data errors and replay', () => {
  for (const [change, expected] of [
    [{ environment: 'local' }, /TARGET_REQUIRED/],
    [{ build: sha('other') }, /REPEAT_BASELINE/],
    [{ profile: sha('different load') }, /REPEAT_BASELINE/],
    [{ integrity: false }, /STOP_DATA_INTEGRITY/],
    [{ id: ['probeA'] }, /INVALID_RUN/],
    [{ build: [sha('candidate')] }, /MISSING_PROFILE/],
    [{ id: 'probeA' }, /INDEPENDENT_RUN_REQUIRED/],
    [{ approval: sha('not pinned') }, /INDEPENDENT_RUN_REQUIRED/]
  ]) {
    const { second, check } = fixture()
    Object.assign(second, change)
    assert.throws(check, expected)
  }
  const { first } = fixture()
  assert.throws(() => summarize({ ...first, samples: {} }), /INVALID_FLOWS/)
  assert.throws(() => summarize({ ...first, started: first.ended }), /INVALID_INTERVAL/)
})
