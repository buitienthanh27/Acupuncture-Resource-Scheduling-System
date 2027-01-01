import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import { compare, reviewProbe, statistics, summarize } from './nfr.mjs'

const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')
const encode = (v) => Buffer.from(JSON.stringify(v))

// Test-only values. These are not performance targets for a clinic.
function fixture() {
  const first = {
    environment: 'target',
    modified: false,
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

test('8.11/16/19 · require both masks and both stream closures after revocation, separate from measurement', () => {
  const run = {
    ...fixture().first,
    environment: 'local',
    browser: 'test-chrome',
    fixture: 'oc07-station-v1',
    scenario: { rights: true, interrupt: false, upgrade: false, renew: false, headed: true },
    samples: {
      'server/dispatch/revoke': [8],
      'browser/dispatch/revoke-to-mask': [22],
      'server/rights/patch': [10],
      'browser/rights/stream-end': [12, 15],
      'browser/rights/hide': [14, 17],
      'browser/rights/reconnect': [38]
    }
  }
  const result = reviewProbe(encode(run))
  assert.equal(result.flows['browser/rights/hide'].ok, 2)
  assert.equal(result.environment, 'local')
  assert.equal(result.releaseDecision, null)
  for (const name of ['browser/rights/hide', 'browser/rights/stream-end']) {
    const partial = structuredClone(run)
    partial.samples[name].pop()
    assert.throws(() => summarize(partial), /INCOMPLETE_STATION_FLOW/)
  }
  run.scenario.interrupt = true
  assert.throws(() => summarize(run), /UNEXPECTED_STATION_FLOW/)
  run.samples['browser/guide/offline-mask'] = [30]
  run.samples['browser/guide/reconnect'] = [130]
  assert.equal(summarize(run)['browser/guide/reconnect'].ok, 1)
  run.scenario.rights = false
  assert.throws(() => summarize(run), /UNEXPECTED_STATION_FLOW/)
})

function loadFixture() {
  const { first } = fixture()
  const labels = [
    'rotate',
    'load-station',
    'load-portal',
    'load-reports',
    'load-writes',
    'committed-base',
    'committed-restore',
    'restore-1',
    'restore-2'
  ]
  const stages = Object.fromEntries(
    labels.map((name, i) => [name, { elapsedMs: 150, samples: 3, volumeDeltaBytes: i * 1000, nodeRssBytes: 9000 - i }])
  )
  return {
    ...first,
    environment: 'local',
    fixture: 'oc07-load-v2',
    resources: {
      stages,
      copies: [1, 2].map((ordinal) => ({ ordinal, elapsedMs: 390, archiveBytes: 123, clusterBytes: 140 })),
      workspace: { source: 155, retainedPair: 252, firstTwoBaseRuns: 500, twoRestoreWorkspace: 1760 }
    }
  }
}

test('8.12/24 · keep observed storage, process RSS, timings and disk assumptions separate', () => {
  const run = loadFixture()
  const output = reviewProbe(encode(run))
  assert.equal(output.releaseDecision, null)
  assert.equal(output.baseline, sha(encode(run)))
  assert.deepEqual(output.resources.sampledPeak, {
    backupVolumeDeltaBytes: 5000,
    restoreVolumeDeltaBytes: 8000,
    nodeRssBytes: 9000
  })
  assert.deepEqual(output.resources.copies, run.resources.copies)
  assert.deepEqual(
    output.planningOnly.map((s) => [s.bytesPerVisit, s.years, s.visits, s.dataGB, s.twoBasesGB, s.diskGB]),
    [
      [50000, 5, 180000, 9, 18, 114],
      [50000, 10, 360000, 18, 36, 174],
      [100000, 5, 180000, 18, 36, 174],
      [100000, 10, 360000, 36, 72, 294]
    ]
  )
  const legacy = reviewProbe(encode({ ...fixture().first, fixture: 'oc07-load-v1', environment: 'local' }))
  assert.equal(legacy.resources, undefined)
  assert.equal(legacy.planningOnly, undefined)
})

test('8.24 · refuse partial volume samples, missing or repeated restores, impossible elapsed times', () => {
  for (const [mutate, error] of [
    [(r) => delete r.stages['load-reports'], /MISSING_RESOURCE_STAGE/],
    [(r) => (r.stages['restore-2'].samples = 1), /INVALID_RESOURCE_SAMPLE/],
    [(r) => (r.stages['load-writes'].volumeDeltaBytes = -1), /INVALID_RESOURCE_SAMPLE/],
    [(r) => (r.stages.rotate.nodeRssBytes = null), /INVALID_RESOURCE_SAMPLE/],
    [(r) => r.copies.pop(), /TWO_RESTORE_RESULTS_REQUIRED/],
    [(r) => (r.copies[1] = r.copies[0]), /RESTORE_ORDER/],
    [(r) => (r.copies[0].elapsedMs = 10), /RESTORE_INTERVAL/],
    [(r) => delete r.workspace.retainedPair, /INVALID_RESOURCE_SAMPLE/]
  ]) {
    const run = loadFixture()
    mutate(run.resources)
    assert.throws(() => reviewProbe(encode(run)), error)
  }
})

test('1.6A · do not judge against a baseline with no successful observation', () => {
  const { first, second, approval } = fixture()
  first.samples['api/search'] = ['timeout', 'error']
  approval.baseline = sha(encode(first))
  second.approval = sha(encode(approval))
  assert.throws(
    () => compare(encode(first), encode(approval), second.approval, encode(second)),
    /NO_SUCCESSFUL_BASELINE/
  )
})

test('8.11/12 · reject a resource-only drill with no station or report samples', () => {
  const run = { ...loadFixture(), fixture: 'oc07-load-v3' }
  assert.throws(() => reviewProbe(encode(run)), /INCOMPLETE_LOAD_FLOW/)
  run.samples['station/first/worklist'] = Array(20).fill(1)
  run.samples['station/repeat/worklist'] = Array(120).fill(1)
  run.samples['station/backup/worklist'] = Array(19).fill(1)
  assert.throws(() => reviewProbe(encode(run)), /INCOMPLETE_LOAD_FLOW station\/backup/)
})

test('8.12 · validate all 20 sessions and separate denials, retries and contention from success', () => {
  const run = { ...loadFixture(), samples: {}, fixture: 'oc07-load-v3' }
  const put = (key, n) => (run.samples[key] = Array(n).fill(12))
  put('station/first/worklist', 20)
  put('station/repeat/worklist', 120)
  put('station/backup/worklist', 40)
  put('station/revoke/stream', 1)
  for (const [phase, n] of [
    ['cold', 1],
    ['repeated', 10],
    ['backup', 3]
  ]) {
    for (const group of ['portal', 'reports']) {
      put(group + '/' + phase + '/search', n * 4)
      put(group + '/' + phase + '/forecast', n)
      put(group + '/' + phase + '/plan', n)
      put(group + '/' + phase + '/list', n * (group === 'reports' ? 12 : 14))
    }
    for (const key of ['day', 'listExits', 'course', 'kpi']) put('reports/' + phase + '/' + key, 2 * n)
    for (const key of ['services', 'servicesDenied']) put('reports/' + phase + '/' + key, n)
  }
  put('writes/auth/login/200', 6)
  put('writes/flow/200', 2)
  put('writes/ALLOCATE/200', 2)
  put('writes/ALLOCATE/409', 2)
  put('writes/CHECK_IN/200', 4)
  put('writes/CREATE_PATIENT/200', 40)
  for (const key of ['services/200', 'services/403', 'daily-executions/200', 'discharges/200', 'kpis/200'])
    put('writes/reports/' + key, 1)
  assert.equal(Object.keys(reviewProbe(encode(run)).flows).length, 57)
  for (const key of Object.keys(run.samples)) {
    const partial = structuredClone(run)
    delete partial.samples[key]
    assert.throws(() => summarize(partial), /INCOMPLETE_LOAD_FLOW/, key)
  }
  run.samples['reports/backup/servicesDenied'].pop()
  assert.throws(() => summarize(run), /INCOMPLETE_LOAD_FLOW/)
})

test('1.6A · changing environment alone cannot qualify local samples as an independent target run', () => {
  for (const data of [
    { modified: true },
    { modified: undefined },
    { modified: 0 },
    { modified: null },
    { fixture: 'oc07-load-v3' },
    { fixture: 'oc07-load-v1' },
    { fixture: 'oc07-load-v2' },
    { fixture: 'oc07-station-v1' }
  ]) {
    const { second, check } = fixture()
    Object.assign(second, data)
    assert.throws(check, /TARGET_REQUIRED/)
  }
})
