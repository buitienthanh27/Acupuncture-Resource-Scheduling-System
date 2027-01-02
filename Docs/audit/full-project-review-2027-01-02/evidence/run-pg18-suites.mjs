import { randomUUID } from 'node:crypto'
import { execFile, spawn, spawnSync } from 'node:child_process'
import { promisify } from 'node:util'
import { createServer } from 'node:net'
import { mkdtemp, realpath, writeFile, readFile, unlink, rm } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { createRequire } from 'node:module'

const repoRoot = await realpath('.')
const requireFromRepo = createRequire(resolve(repoRoot, 'package.json'))
const { Client } = requireFromRepo('pg')
const evidenceDir = resolve(repoRoot, 'Docs/audit/full-project-review-2027-01-02/evidence')

const windows = process.platform === 'win32'
const bin = await realpath(process.env.CLINICFLOW_DRILL_BIN || 'tmp/pgsql/bin')
const tool = (name) => join(bin, name + (windows ? '.exe' : ''))
const tmpRoot = await realpath('tmp')
const dir = await mkdtemp(join(tmpRoot, 'cf-pg18-suites-'))
const dataDir = join(dir, 'pgdata')
const user = 'clinicflow_dev',
  database = 'clinicflow_test',
  password = randomUUID()

const env = { ...process.env, PGCONNECT_TIMEOUT: '6', PGPASSWORD: password }
for (const key of Object.keys(env)) {
  if (key.startsWith('PG') && !['PGPASSWORD', 'PGCONNECT_TIMEOUT'].includes(key)) delete env[key]
}
const run = (name, args) => promisify(execFile)(name, args, { env, windowsHide: true, timeout: 90000 })
const serverEnv = { ...env }
delete serverEnv.PGPASSWORD

async function getFreePort() {
  const probe = createServer()
  await new Promise((ok, fail) => probe.once('error', fail).listen(0, '127.0.0.1', ok))
  const port = probe.address().port
  await new Promise((ok) => probe.close(ok))
  return port
}

async function query(port, dbName, sql) {
  const c = new Client({ host: '127.0.0.1', port, user, password, database: dbName })
  await c.connect()
  try {
    return (await c.query(sql)).rows
  } finally {
    await c.end()
  }
}

let pgStarted = false
try {
  const pwFile = join(dir, 'pw.txt')
  await writeFile(pwFile, password + '\n', { mode: 0o600 })
  try {
    await run(tool('initdb'), [
      '-D',
      dataDir,
      '-U',
      user,
      '--auth=scram-sha-256',
      '--pwfile=' + pwFile,
      '--locale=C',
      '--encoding=UTF8'
    ])
  } finally {
    await unlink(pwFile)
  }

  const pgPort = await getFreePort()
  const starter = spawn(
    tool('pg_ctl'),
    ['start', '-D', dataDir, '-l', dataDir + '.log', '-o', `-p ${pgPort} -h 127.0.0.1 -c autovacuum=off`, '-w', '-t', '30'],
    { env: serverEnv, windowsHide: true, stdio: 'ignore' }
  )
  await new Promise((ok, fail) => {
    starter.once('error', fail)
    starter.once('exit', (code) => (code === 0 ? ok() : fail(new Error('PG_START_FAILED'))))
  })
  pgStarted = true
  await query(pgPort, 'postgres', 'CREATE DATABASE clinicflow_test')
  await query(pgPort, database, 'CREATE EXTENSION btree_gist')
  await query(pgPort, database, 'CREATE EXTENSION pg_trgm')

  const childEnv = {
    ...process.env,
    NODE_ENV: 'test',
    CLINICFLOW_DB_HOST: '127.0.0.1',
    CLINICFLOW_DB_PORT: String(pgPort),
    CLINICFLOW_DB_NAME: database,
    CLINICFLOW_TEST_DB: database,
    CLINICFLOW_DB_USER: user,
    CLINICFLOW_DB_PASSWORD: password,
    CLINICFLOW_APP_SECRET: randomUUID() + randomUUID()
  }

  const vitestCli = join(repoRoot, 'node_modules', 'vitest', 'vitest.mjs')
  const pgSuites = [
    'tests/integration/oc07-web-access.test.ts',
    'tests/integration/scheduling-contention.test.ts',
    'tests/integration/execution-midnight.test.ts',
    'tests/integration/discharges.test.ts',
    'tests/integration/daily-executions.test.ts'
  ]
  const pgRun = spawnSync(process.execPath, [vitestCli, 'run', '--exclude=tmp/**', ...pgSuites], {
    cwd: repoRoot,
    env: childEnv,
    encoding: 'utf8',
    timeout: 240000
  })
  const logText = (pgRun.stdout || '') + '\n' + (pgRun.stderr || '')
  await writeFile(join(evidenceDir, 'pg18-integration-sample.log'), logText, 'utf8')
  console.log('PG18 Vitest status:', pgRun.status)
  console.log(logText.slice(-900))

  const qaPath = join(evidenceDir, 'live-qa-results.json')
  const qa = JSON.parse(await readFile(qaPath, 'utf8'))
  const idx = qa.findIndex((t) => t.id === 'TC-PG18-01')
  if (idx >= 0) {
    qa[idx].actualResult = `Exit code = ${pgRun.status}. Đã chạy trực tiếp trên PostgreSQL 18.7 thật với realpath canonical cwd. Log: evidence/pg18-integration-sample.log`
    qa[idx].status = pgRun.status === 0 ? 'VERIFIED PASS' : 'VERIFIED FAIL'
    await writeFile(qaPath, JSON.stringify(qa, null, 2), 'utf8')
  }
} finally {
  if (pgStarted) {
    try {
      await run(tool('pg_ctl'), ['stop', '-D', dataDir, '-m', 'fast', '-w', '-t', '30'])
    } catch {}
  }
  try {
    await rm(dir, { recursive: true, force: true })
  } catch {}
}
