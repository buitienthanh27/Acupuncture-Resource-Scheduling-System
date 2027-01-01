// UAT only. No migrations, fixtures, registration or implicit privileges at startup.
import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { request } from 'node:https'
import { Pool } from 'pg'
import { PgDispatchLease } from '../../dist/backend/infrastructure/database/pg-dispatch-lease.js'
import { z } from 'zod'
import { batchSha256, loadWebMigrations, physicalTables } from '../web-migrations.mjs'
import { composeWebAccess } from '../../dist/backend/bootstrap/web-access.js'
import { startWebHost } from '../../dist/backend/bootstrap/web-host.js'
import { PgUnitOfWork } from '../../dist/backend/infrastructure/database/pg-unit-of-work.js'

export const uatPool = Object.freeze({
  host: '/run/clinicflow-pg',
  port: 55439,
  max: 8,
  connectionTimeoutMillis: 5000,
  idleTimeoutMillis: 30000
})

// Only the trial operator can pin a separate www alias. Never infer it from a request.
export function trialTarget(alias) {
  const standard = z.string().regex(/^https:\/\/uat[.-][a-z0-9.-]+\.[a-z]{2,}(?::1844[34])?$/)
  if (alias !== undefined) {
    const valid = /^https:\/\/www\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.[a-z]{2,63}:18444$/
    if (!valid.test(alias) || new URL(alias).origin !== alias) throw Error('UAT_ALIAS_REFUSED')
  }
  return z.strictObject({
    environment: z.literal('synthetic-uat'),
    origin: alias === undefined ? standard : z.literal(alias),
    datasetId: z.uuid(),
    epoch: z.uuid(),
    migrationBatch: z.literal(batchSha256)
  })
}

export const target = trialTarget(process.env.CLINICFLOW_UAT_ALIAS)

// The tunnel preserves the requested port in Host/Origin. No automatic port hopping.
export function uatListenerPort(config) {
  const { origin } = target.parse(config)
  return Number(new URL(origin).port || 18444)
}

export function verifyDatabase(pool) {
  return verifyRuntime(pool, 'clinicflow_uat', 'clinicflow_uat_web')
}

export async function verifyRuntime(pool, database, user) {
  const {
    rows: [row]
  } = await pool.query(`
    SELECT current_database() AS db, current_user AS actor, current_schema() AS namespace,
      current_setting('server_version_num')::int AS version,
      (SELECT count(*)::int FROM pg_class WHERE relnamespace=current_schema()::regnamespace AND relkind IN ('r','p')) AS tables,
      (SELECT count(*) FROM pg_extension WHERE extname IN ('pg_trgm','btree_gist'))=2 AND
      NOT pg_is_in_recovery() AND current_user=session_user AND
      NOT has_schema_privilege(current_schema(),'CREATE') AND NOT has_schema_privilege('public','CREATE') AND
      NOT has_database_privilege(current_database(),'CREATE') AND
      NOT (rolsuper OR rolcreaterole OR rolcreatedb OR rolreplication OR rolbypassrls) AND
      NOT EXISTS (SELECT FROM pg_auth_members WHERE member=pg_roles.oid) AS safe
    FROM pg_roles WHERE rolname=current_user`)
  if (
    !row?.safe ||
    row.db !== database ||
    row.actor !== user ||
    row.namespace !== 'clinicflow' ||
    row.version < 180000 ||
    row.version >= 190000 ||
    row.tables !== physicalTables
  )
    throw Error('UAT_DATABASE_REFUSED')
}

// Exercise the real station gate over the listener, with a registered synthetic peer and no user session.
async function probe(endpoint, port, peer) {
  const { hostname, host } = new URL(endpoint.origin)
  const html = await new Promise((resolve, reject) => {
    const req = request(
      {
        host: '127.0.0.1',
        port,
        path: '/login',
        servername: hostname,
        agent: false,
        headers: { Host: host },
        ca: peer.ca,
        cert: peer.cert,
        key: peer.key,
        rejectUnauthorized: true,
        signal: AbortSignal.timeout(8000)
      },
      (res) => {
        let body = ''
        res.setEncoding('utf8').on('data', (chunk) => {
          body += chunk
        })
        res.on('error', reject).on('end', () => resolve(res.statusCode === 200 ? body : ''))
      }
    )
    req.on('error', reject).end()
  })
  if (
    !html.includes('name="clinicflow-dataset" content="' + endpoint.datasetId + '"') ||
    !html.includes('name="clinicflow-origin" content="' + endpoint.origin + '"')
  )
    throw Error('UAT_PROBE_FAILED')
}

// Check effective grants, including column grants and PUBLIC. Startup must never mutate ACLs.
export async function verifyImagesDisabled(pool) {
  const {
    rows: [row]
  } = await pool.query(`
    SELECT count(*) = 2 AND bool_and(
      NOT has_any_column_privilege(c.oid, 'SELECT, INSERT, UPDATE, REFERENCES')
      AND NOT has_table_privilege(c.oid, 'DELETE, TRUNCATE, TRIGGER, MAINTAIN')
    ) AS disabled
    FROM pg_class c
    WHERE c.relnamespace = current_schema()::regnamespace AND c.relkind='r'
      AND c.relname IN ('patient_identity_images', 'patient_image_events')`)
  if (row?.disabled !== true) throw Error('UAT_IMAGE_PRIVILEGES_REFUSED')
}

export const serveUat = serveStationHost

export async function serveStationHost(pool, { origin, datasetId, epoch }, server, peer, port, hooks = {}) {
  await verifyImagesDisabled(pool)
  const uow = new PgUnitOfWork(pool)
  const endpoint = { kind: 'HOST', origin, datasetId, protocol: 1 }
  const web = composeWebAccess(uow, endpoint, { failureLimit: 5, cooldownMs: 60000, attemptsPerMinute: 20 })
  await web.checkHost(epoch, 'inspect')
  await web.serveClient('dist/web')
  let ready = false
  const host = await startWebHost(
    endpoint,
    server,
    (req, res) => {
      if (!ready && (req.method !== 'GET' || req.url !== '/login')) return res.writeHead(503).end()
      web.app(req, res)
    },
    port
  )
  let stopping, background
  const lease = new PgDispatchLease(pool, datasetId, () => {
    void close().then(hooks.onLoss, hooks.onLoss)
  })
  function close() {
    ready = false
    web.events.close()
    return (stopping ??= Promise.all([host.close(), background?.stop()]).finally(() => lease.close()))
  }
  try {
    await probe(endpoint, host.port, peer)
    await lease.acquire()
    await web.checkHost(epoch, 'activate')
    const verify = () => lease.verify()
    await verify()
    if (stopping) throw Error('DISPATCH_HOST_STOPPED')
    background = web.background(
      epoch,
      verify,
      () => console.error('ClinicFlow background task failed'),
      hooks.onReminder
    )
    background.start()
    ready = true
    return { port: host.port, close }
  } catch (error) {
    await close()
    throw error
  }
}

async function main() {
  const read = (name) => readFile('/etc/clinicflow-uat/' + name, 'utf8')
  const config = target.parse(JSON.parse(await read('target.json')))
  await loadWebMigrations()
  const server = { key: await read('host.key'), cert: await read('fullchain.pem'), ca: await read('stations.pem') }
  const peer = { key: await read('probe.key'), cert: await read('probe.pem'), ca: await read('server-ca.pem') }
  const pool = new Pool({
    ...uatPool,
    user: 'clinicflow_uat_web',
    database: 'clinicflow_uat',
    options: '-c search_path=clinicflow,public'
  })
  let listener
  let stopping
  const stop = () => (stopping ??= Promise.resolve(listener?.close()).finally(() => pool.end()))
  const onLoss = () => {
    process.exitCode = 1
    void stop()
  }
  try {
    await verifyDatabase(pool)
    listener = await serveUat(pool, config, server, peer, uatListenerPort(config), { onLoss })
    process.once('SIGTERM', stop)
    process.once('SIGINT', stop)
    execFileSync('/usr/bin/systemd-notify', ['--ready'], { timeout: 5000 })
  } catch (error) {
    await stop()
    throw error
  }
}

if (import.meta.main)
  main().catch(() => {
    console.error(
      'UAT startup refused. Check host configuration, PostgreSQL, dataset, migration batch and probe station.'
    )
    process.exitCode = 1
  })
