// Rehearse G5 locally. No installation, database initialization, remote scan or deployment.
import { createHash } from 'node:crypto'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseEnv } from 'node:util'
import { buildInventory, verifyCandidate } from './web/candidate.mjs'
import { fingerprint, verifyLocalHandoff } from './web/local-handoff.mjs'
import { batchSha256, localProfiles } from './web-migrations.mjs'

const env = { ...parseEnv(readFileSync('.env', 'utf8')), ...process.env }
if (
  env.NODE_ENV === 'production' ||
  env.CLINICFLOW_DB_NAME !== 'clinicflow_test' ||
  env.CLINICFLOW_TEST_DB !== env.CLINICFLOW_DB_NAME ||
  env.CLINICFLOW_DB_USER !== 'clinicflow_dev' ||
  !env.CLINICFLOW_DB_PORT
) {
  throw new Error('Expected isolated clinicflow_test. See README.')
}
const npm = process.env.npm_execpath
if (!npm) throw new Error('Use npm run verify:local')
const git = (...args) => execFileSync('git', args, { maxBuffer: 32 * 1024 * 1024 })
function revision() {
  const scope = [
    '--',
    'src',
    'scripts',
    'deploy/uat',
    'tests',
    'Docs/requirements/templates/ClinicFlow-History-v1.xlsx',
    'package*.json',
    'tsconfig*.json',
    'eslint.config.*',
    'vitest.config.*'
  ]
  const head = git('rev-parse', 'HEAD').toString().trim()
  const diff = git('diff', '--binary', '--no-ext-diff', '--no-textconv', 'HEAD', ...scope)
  const pending = git('ls-files', '-oz', '--exclude-standard', ...scope)
    .toString()
    .split('\0')
    .filter(Boolean)
    .sort()
  const hash = createHash('sha256').update(head).update(diff)
  for (const file of pending)
    hash.update('\0' + file + '\0').update(createHash('sha256').update(readFileSync(file)).digest())
  return { head, modified: Boolean(pending.length || diff.length), sourceSha256: hash.digest('hex') }
}
mkdirSync('tmp', { recursive: true })
const folder = mkdtempSync('tmp/oc07-check-')
const result = {
  scope: 'local-only',
  started: new Date().toISOString(),
  revision: revision(),
  checks: [],
  passed: false
}
const save = () => writeFileSync(join(folder, 'checks.json'), JSON.stringify(result, null, 2) + '\n')
console.info('Local evidence', folder)
save()
function check(name, args) {
  console.info('OC-07 · ' + name)
  const start = Date.now()
  const child = spawnSync(process.execPath, args, {
    stdio: 'inherit',
    env: { ...process.env, CLINICFLOW_SHOTS: join(folder, name) }
  })
  result.checks.push({ name, ms: Date.now() - start, exit: child.status, signal: child.signal })
  save()
  if (child.status !== 0) throw new Error('Local verification stopped at ' + name)
}
for (const name of ['lint', 'typecheck', 'test', 'web:build']) {
  check(name.replace(':', '-'), [npm, 'run', name])
}
const built = await buildInventory()
check('candidate-check', [
  '--env-file=.env',
  '--test',
  'scripts/web/check-candidate.mjs',
  'scripts/web/check-uat.mjs',
  'scripts/web/check-delivery.mjs'
])
check('test-pg', [npm, 'run', 'test:pg'])
for (const name of ['schema-check', 'journey']) check(name, ['--env-file=.env', 'scripts/oc07-' + name + '.mjs'])
for (const flag of ['combined-discharge', 'record-recheck', 'paper-closure', 'shared-exit']) {
  check(flag, ['--env-file=.env', 'scripts/oc07-clinical-smoke.mjs', '--' + flag])
}
check('web-access', ['--env-file=.env', 'scripts/web-access-smoke.mjs'])
check('report-stations', ['--env-file=.env', 'scripts/oc07-team-smoke.mjs', '--overview'])
check('upgrade-stations', ['--env-file=.env', 'scripts/oc07-station-smoke.mjs', '--upgrade', '--renew', '--disconnect'])
check('station-rights', ['--env-file=.env', 'scripts/oc07-station-smoke.mjs', '--rights'])
check('review-race', [
  '--env-file=.env',
  'scripts/oc07-clinical-smoke.mjs',
  '--category-review',
  '--split-review',
  '--review-race'
])
check('one-bed', ['--env-file=.env', 'scripts/oc07-team-smoke.mjs', '--one-bed'])
const manifest = JSON.parse(readFileSync('tmp/oc07-web-manifest.json', 'utf8'))
if (manifest.structure !== localProfiles.web.structure || manifest.batchSha256 !== batchSha256)
  throw Error('SCHEMA_MISMATCH')
const target = join(folder, 'candidate')
const { items, ...candidate } = await buildInventory(target)
if (candidate.sha256 !== built.sha256) throw Error('Build changed during local verification')
verifyCandidate(target, built.sha256)
if (result.revision.sourceSha256 !== revision().sourceSha256)
  throw new Error('Source changed during local verification')
writeFileSync(join(folder, 'inventory.json'), JSON.stringify(items, null, 2) + '\n', { flag: 'wx' })
result.structure = manifest.structure
result.batchSha256 = batchSha256
result.candidate = candidate
result.passed = true
result.finished = new Date().toISOString()
save()
const proof = fingerprint(readFileSync(join(folder, 'checks.json')))
try {
  verifyLocalHandoff(folder, proof)
} catch (error) {
  result.passed = false
  save()
  throw error
}
console.info('OC-07 local checks passed', folder, 'checks.json SHA-256', proof)
