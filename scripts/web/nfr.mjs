// OC-07 LAN-06-S3. Compare one approved workload, never issue a release decision.
import { execFileSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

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

export function summarize(run) {
  requireValue(['local', 'target'].includes(run?.environment) && validId(run.id), 'INVALID_RUN')
  requireValue(validDigest(run.build) && validDigest(run.profile), 'MISSING_PROFILE')
  requireValue(timestamp(run.started) < timestamp(run.ended), 'INVALID_INTERVAL')
  requireValue(run.integrity === true, 'STOP_DATA_INTEGRITY')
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

export async function localProbe() {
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
    fixture: 'oc07-load-v1'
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
    async save(root) {
      requireValue((await buildInventory()).sha256 === build && git('rev-parse', 'HEAD') === revision, 'BUILD_CHANGED')
      const data = { ...run, ended: new Date().toISOString(), integrity: true }
      summarize(data)
      const file = join(root, 'oc07-load-' + run.id + '.json')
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
    args.length === 1
      ? { baseline: sha(first), flows: summarize(JSON.parse(first)), releaseDecision: null }
      : compare(first, readFileSync(args[1]), args[2], readFileSync(args[3]))
  console.log(JSON.stringify(report, null, 2))
  if (report.checks?.some((check) => check.issues.length)) process.exitCode = 1
}
