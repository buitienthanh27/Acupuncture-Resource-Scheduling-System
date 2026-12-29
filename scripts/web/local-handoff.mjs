// Technical comparison for the local G6 worksheet. Never issues a release decision.
// Run from a trusted checkout, with the checks.json fingerprint saved at the end of G5.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { batchSha256, localProfiles } from '../web-migrations.mjs'
import { inspectCandidate } from './candidate.mjs'

export const requiredChecks = [
  'lint',
  'typecheck',
  'test',
  'web-build',
  'candidate-check',
  'test-pg',
  'schema-check',
  'journey',
  'combined-discharge',
  'record-recheck',
  'paper-closure',
  'shared-exit',
  'web-access',
  'report-stations',
  'upgrade-stations',
  'station-rights',
  'review-race',
  'one-bed'
]
export const fingerprint = (bytes) => createHash('sha256').update(bytes).digest('hex')
const hash = (value) => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)

export function verifyLocalHandoff(folder, expected) {
  if (!hash(expected)) throw Error('EXPECTED_CHECKS_SHA256')
  const bytes = readFileSync(join(folder, 'checks.json'))
  if (fingerprint(bytes) !== expected) throw Error('CHECKS_MISMATCH')
  const result = JSON.parse(bytes)
  if (
    result.scope !== 'local-only' ||
    result.passed !== true ||
    !(Date.parse(result.finished) >= Date.parse(result.started)) ||
    !hash(result.revision?.sourceSha256) ||
    !/^[a-f0-9]{40}$/.test(result.revision?.head ?? '') ||
    typeof result.revision?.modified !== 'boolean'
  )
    throw Error('INCOMPLETE_LOCAL_RUN')
  if (
    !Array.isArray(result.checks) ||
    !isDeepStrictEqual(
      result.checks.map((c) => c.name),
      requiredChecks
    ) ||
    result.checks.some((c) => c.exit !== 0 || c.signal !== null || !Number.isSafeInteger(c.ms) || c.ms < 0)
  )
    throw Error('INVALID_STEPS')
  if (result.structure !== localProfiles.web.structure || result.batchSha256 !== batchSha256)
    throw Error('SCHEMA_MISMATCH')
  const manifest = JSON.parse(readFileSync(join(folder, 'inventory.json'), 'utf8'))
  const { items, ...verified } = inspectCandidate(join(folder, 'candidate'), result.candidate.sha256)
  if (!isDeepStrictEqual(items, manifest)) throw Error('INVENTORY_MISMATCH')
  if (!isDeepStrictEqual(verified, result.candidate)) throw Error('INVALID_CANDIDATE_SUMMARY')
  return { scope: result.scope, checks: result.checks.length, revision: result.revision, candidate: verified }
}

if (import.meta.main) console.info(verifyLocalHandoff(process.argv[2], process.argv[3]))
