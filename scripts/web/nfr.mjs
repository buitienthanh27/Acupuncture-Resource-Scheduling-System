// OC-07 LAN-06-S3. Compare one approved workload, never issue a release decision.
import { execFileSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { diskScenarios, reviewResources } from './load-resources.mjs'

const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')
const digest = /^[a-f0-9]{64}$/
const code = /^[a-zA-Z0-9][a-zA-Z0-9._/-]{0,119}$/
const validId = (value) => typeof value === 'string' && code.test(value)
const validDigest = (value) => typeof value === 'string' && digest.test(value)
const nonNegative = (value) => Number.isFinite(value) && value >= 0

function requireValue(ok, message) {
  if (!ok) throw Error(message)
}

function timestamp(value) {
  const ms = Date.parse(value)
  requireValue(Number.isFinite(ms) && new Date(ms).toISOString() === value, 'INVALID_UTC')
  return ms
}

export function statistics(samples) {
  requireValue(Array.isArray(samples) && samples.length > 0, 'MISSING_SAMPLES')
  const sorted = []
  let errors = 0
  let timeouts = 0
  for (const sample of samples) {
    if (sample === 'error') errors++
    else if (sample === 'timeout') timeouts++
    else {
      requireValue(nonNegative(sample), 'INVALID_SAMPLE')
      sorted.push(sample)
    }
  }
  sorted.sort((a, b) => a - b)
  const percentile = (q) => sorted[Math.ceil(q * sorted.length) - 1] ?? null
  return { ok: sorted.length, errors, timeouts, p50: percentile(0.5), p95: percentile(0.95) }
}

function flows(input) {
  requireValue(input && typeof input === 'object' && !Array.isArray(input), 'INVALID_FLOWS')
  const keys = Object.keys(input).sort()
  requireValue(keys.length && keys.every(validId), 'INVALID_FLOWS')
  return keys
}

function checkStation(run) {
  const scenario = run.scenario
  requireValue(
    typeof run.browser === 'string' &&
      run.browser.length > 0 &&
      ['upgrade', 'rights', 'interrupt', 'headed', 'renew'].every((key) => typeof scenario?.[key] === 'boolean'),
    'MISSING_STATION_SCENARIO'
  )
  const required = { 'server/dispatch/revoke': 1, 'browser/dispatch/revoke-to-mask': 1 }
  if (scenario.interrupt) {
    required['browser/guide/offline-mask'] = 1
    required['browser/guide/reconnect'] = 1
  }
  if (scenario.rights) {
    required['server/rights/patch'] = 1
    required['browser/rights/stream-end'] = 2
    required['browser/rights/hide'] = 2
    required['browser/rights/reconnect'] = 1
  } else {
    required['browser/dispatch/send-to-visible'] = 1
  }
  requireValue(flows(run.samples).length === Object.keys(required).length, 'UNEXPECTED_STATION_FLOW')
  for (const [name, count] of Object.entries(required)) {
    const values = run.samples[name]
    requireValue(
      Array.isArray(values) && values.length === count && values.every(nonNegative),
      'INCOMPLETE_STATION_FLOW ' + name
    )
  }
}

// These counts describe the synthetic HTTP drill, never a threshold for the customer VPS.
export function checkLoadSamples(samples) {
  const expect = (name, count) => {
    const values = samples?.[name]
    requireValue(
      Array.isArray(values) &&
        values.length > 0 &&
        (count === undefined || values.length === count) &&
        values.every(nonNegative),
      'INCOMPLETE_LOAD_FLOW ' + name
    )
  }
  const rounds = (name, size, max) => {
    const n = samples?.[name]?.length / size
    requireValue(Number.isInteger(n) && n >= 1 && n <= max, 'INCOMPLETE_LOAD_FLOW ' + name)
    return n
  }
  expect('station/first/worklist', 20)
  expect('station/repeat/worklist', 120)
  expect('station/backup/worklist', rounds('station/backup/worklist', 20, 30) * 20)
  expect('station/revoke/stream', 1)
  for (const group of ['portal', 'reports']) {
    const hasReports = group === 'reports'
    const batch = { search: 4, plan: 1, forecast: 1, list: hasReports ? 12 : 14 }
    if (hasReports) Object.assign(batch, { day: 2, listExits: 2, course: 2, kpi: 2, services: 1, servicesDenied: 1 })
    const phases = { cold: 1, repeated: 10, backup: rounds(group + '/backup/plan', 1, 40) }
    for (const [phase, n] of Object.entries(phases)) {
      for (const [key, count] of Object.entries(batch)) expect([group, phase, key].join('/'), n * count)
    }
  }
  expect('writes/auth/login/200', 6)
  expect('writes/flow/200', 2)
  // Original request plus one replay for each of two contenders. Only one allocation commits.
  expect('writes/ALLOCATE/200', 2)
  expect('writes/ALLOCATE/409', 2)
  expect('writes/CHECK_IN/200', 4)
  expect('writes/CREATE_PATIENT/200', 40)
  for (const key of ['services/200', 'services/403', 'daily-executions/200', 'discharges/200', 'kpis/200']) {
    expect('writes/reports/' + key)
  }
}

export function summarize(run) {
  requireValue(['local', 'target'].includes(run?.environment) && validId(run.id), 'INVALID_RUN')
  requireValue(validDigest(run.build) && validDigest(run.profile), 'MISSING_PROFILE')
  requireValue(timestamp(run.started) < timestamp(run.ended), 'INVALID_INTERVAL')
  requireValue(run.integrity === true, 'STOP_DATA_INTEGRITY')
  if (run.environment === 'target') {
    requireValue(run.modified === false && !/^oc07-(load|station)-v/.test(run.fixture ?? ''), 'TARGET_REQUIRED')
  }
  if (run.fixture === 'oc07-load-v3') checkLoadSamples(run.samples)
  if (['oc07-load-v2', 'oc07-load-v3'].includes(run.fixture)) reviewResources(run.resources)
  if (run.fixture === 'oc07-station-v1') checkStation(run)
  return Object.fromEntries(flows(run.samples).map((name) => [name, statistics(run.samples[name])]))
}

// Keep the approved file digest separately, before the independent second run.
// Returning results per flow avoids hiding a slow operation in the overall average.
export function compare(firstBytes, approvalBytes, pinned, secondBytes) {
  requireValue(validDigest(pinned) && sha(approvalBytes) === pinned, 'APPROVAL_CHANGED')
  const first = JSON.parse(firstBytes)
  const approval = JSON.parse(approvalBytes)
  const second = JSON.parse(secondBytes)
  const baseline = summarize(first)
  const measured = summarize(second)
  requireValue(first.environment === 'target' && second.environment === 'target', 'TARGET_REQUIRED')
  requireValue(first.build === second.build && first.profile === second.profile, 'REPEAT_BASELINE')
  requireValue(
    first.id !== second.id && !Object.hasOwn(first, 'approval') && second.approval === pinned,
    'INDEPENDENT_RUN_REQUIRED'
  )
  const approvedAt = timestamp(approval.approvedAt)
  requireValue(timestamp(first.ended) < approvedAt && approvedAt < timestamp(second.started), 'APPROVAL_ORDER')
  requireValue(approval.baseline === sha(firstBytes) && validId(approval.reviewer), 'APPROVAL_MISMATCH')
  const keys = flows(approval.limits)
  requireValue(
    [baseline, measured].every((x) => flows(x).join('|') === keys.join('|')),
    'FLOW_MISMATCH'
  )
  const checks = keys.map((name) => {
    requireValue(baseline[name].ok > 0, 'NO_SUCCESSFUL_BASELINE ' + name)
    const { minSuccess, maxErrorRate, p95Ms } = approval.limits[name]
    requireValue(Number.isSafeInteger(minSuccess) && minSuccess > 0, 'INVALID_MINIMUM')
    requireValue(nonNegative(maxErrorRate) && maxErrorRate <= 1 && Number.isFinite(p95Ms) && p95Ms > 0, 'INVALID_LIMIT')
    const result = measured[name]
    const { ok, errors, timeouts, p95 } = result
    const issues = []
    if (ok < minSuccess) issues.push('INSUFFICIENT_SAMPLES')
    if ((errors + timeouts) / (ok + errors + timeouts) > maxErrorRate) issues.push('ERROR_RATE')
    if (p95 !== null && p95 > p95Ms) issues.push('LATENCY')
    return { name, baseline: baseline[name], limit: approval.limits[name], result, issues }
  })
  return { checks, releaseDecision: null }
}

export function reviewProbe(bytes) {
  const run = JSON.parse(bytes)
  const result = {
    baseline: sha(bytes),
    environment: run.environment,
    build: run.build,
    profile: run.profile,
    flows: summarize(run),
    releaseDecision: null
  }
  if (['oc07-load-v2', 'oc07-load-v3'].includes(run.fixture)) {
    result.resources = reviewResources(run.resources)
    result.planningOnly = diskScenarios()
  }
  return result
}

export async function localProbe(options = {}) {
  const { buildInventory } = await import('./candidate.mjs')
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8', windowsHide: true }).trim()
  const build = (await buildInventory()).sha256
  const revision = git('rev-parse', 'HEAD')
  const modified = Boolean(git('status', '--porcelain'))
  const configuration = {
    revision,
    modified,
    node: process.version,
    platform: process.platform,
    fixture: options.browser ? 'oc07-station-v1' : 'oc07-load-v3',
    ...(options.browser ? { browser: options.browser, scenario: options.scenario } : {})
  }
  const samples = Object.create(null)
  const run = {
    id: randomUUID(),
    environment: 'local',
    ...configuration,
    profile: sha(JSON.stringify(configuration)),
    build,
    started: new Date().toISOString(),
    samples
  }
  return {
    record(name, values) {
      requireValue(validId(name), 'INVALID_FLOW_NAME')
      requireValue(!Object.hasOwn(samples, name), 'DUPLICATE_FLOW')
      samples[name] = [...values]
    },
    async save(root, resources) {
      requireValue((await buildInventory()).sha256 === build && git('rev-parse', 'HEAD') === revision, 'BUILD_CHANGED')
      const data = { ...run, ended: new Date().toISOString(), integrity: true }
      if (!options.browser) data.resources = reviewResources(resources)
      summarize(data)
      const file = join(root, (options.browser ? 'oc07-station-' : 'oc07-load-') + run.id + '.json')
      writeFileSync(file, JSON.stringify(data, null, 2), { flag: 'wx', mode: 0o600 })
      return file
    }
  }
}

if (import.meta.main) {
  const args = process.argv.slice(2)
  requireValue(args.length === 1 || args.length === 4, 'EXPECTED_RUN_OR_COMPARISON')
  const first = readFileSync(args[0])
  const report =
    args.length === 1 ? reviewProbe(first) : compare(first, readFileSync(args[1]), args[2], readFileSync(args[3]))
  console.log(JSON.stringify(report, null, 2))
  if (report.checks?.some((check) => check.issues.length)) process.exitCode = 1
}
