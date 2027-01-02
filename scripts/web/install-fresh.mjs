// Operator tooling for a dedicated, NEW database. Never imported by the HTTP application.
import { randomUUID, X509Certificate } from 'node:crypto'
import { z } from 'zod'
import { base, batchSha256, loadWebMigrations, physicalTables, workstation } from '../web-migrations.mjs'
import { initializeCatalog } from '../../dist/backend/infrastructure/database/initialize-catalog.js'
import { PgUnitOfWork } from '../../dist/backend/infrastructure/database/pg-unit-of-work.js'
import { secrets } from '../../dist/backend/infrastructure/security/argon.js'
import { account } from '../../dist/backend/presentation/routers/web-admin.js'
import * as catalog from '../../dist/backend/presentation/schemas/catalog.js'
import { conditionChange } from '../../dist/backend/presentation/schemas/conditions.js'
import { composeWebAccess } from '../../dist/backend/bootstrap/web-access.js'
import { verifyImagesDisabled, verifyRuntime } from './uat.mjs'

export const installation = z
  .strictObject({
    origin: z.url().refine((origin) => {
      const url = URL.parse(origin)
      return (
        url?.origin === origin &&
        url.protocol === 'https:' &&
        !url.port &&
        /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(url.hostname) &&
        !/(^|\.)(uat[.-]|shbagents?\.site$|localhost$|local$|invalid$|example$)/.test(url.hostname)
      )
    }),
    datasetId: z.uuidv4(),
    epoch: z.uuidv4(),
    migrationBatch: z.literal(batchSha256)
  })
  .refine((v) => v.datasetId !== v.epoch)

export function newInstallation(origin) {
  return installation.parse({ origin, datasetId: randomUUID(), epoch: randomUUID(), migrationBatch: batchSha256 })
}

export async function installFresh(pool, input) {
  const cfg = installation.parse(input)
  const { sql } = await loadWebMigrations()
  const client = await pool.connect()
  try {
    const result = await client.query(`SELECT current_database()='clinicflow' AND
      current_user='clinicflow_install' AND session_user=current_user AND
      current_setting('server_version_num')::int/10000=18 AND NOT pg_is_in_recovery() AND
      (SELECT pg_get_userbyid(datdba) FROM pg_database WHERE datname=current_database())=current_user AND
      NOT EXISTS (SELECT FROM pg_namespace WHERE nspname NOT IN ('public','information_schema') AND nspname !~ '^pg_') AND
      NOT EXISTS (SELECT FROM pg_class WHERE relnamespace='public'::regnamespace) AND
      NOT EXISTS (SELECT FROM pg_extension WHERE extname NOT IN ('plpgsql','btree_gist','pg_trgm')) AND
      NOT has_schema_privilege('clinicflow_web','public','CREATE') AND
      NOT has_database_privilege('clinicflow_web',current_database(),'CREATE,TEMP') AND
      (SELECT count(*)=2 FROM pg_roles WHERE rolname IN ('clinicflow_install','clinicflow_web')
        AND rolcanlogin AND NOT (rolsuper OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls)
        AND NOT EXISTS (SELECT FROM pg_auth_members WHERE member=pg_roles.oid)) AS fresh`)
    if (result.rows[0]?.fresh !== true) throw Error('NEW_DATABASE_REQUIRED')
    // 001 owns its transaction. All application objects and ACLs are installed together.
    await client.query('SET search_path=public')
    await client.query(sql['001_extensions'])
    await client.query('BEGIN')
    await client.query("SET LOCAL lock_timeout='5s'")
    await client.query('CREATE SCHEMA clinicflow')
    await client.query('SET LOCAL search_path=clinicflow,public')
    await client.query("SELECT set_config('clinicflow.runtime_role','clinicflow_web',true)")
    await initializeCatalog(client, sql['010_resources_catalog'], cfg.datasetId, cfg.epoch)
    for (const name of [...base.slice(2), ...workstation]) await client.query(sql[name])
    await client.query('REVOKE ALL ON patient_identity_images, patient_image_events FROM PUBLIC, clinicflow_web')
    const {
      rows: [check]
    } = await client.query(
      `SELECT
      (SELECT count(*) FROM pg_class WHERE relnamespace='clinicflow'::regnamespace AND relkind IN ('r','p'))::int AS tables,
      NOT EXISTS (SELECT FROM users) AND NOT EXISTS (SELECT FROM patients) AND NOT EXISTS (SELECT FROM visits) AND
      NOT EXISTS (SELECT FROM treatment_sessions) AND NOT EXISTS (SELECT FROM workstations) AND
      EXISTS (SELECT FROM clinic_operational_state WHERE id=1 AND dataset_id=$1 AND recovery_epoch=$2
        AND intake_gate_status='PAUSED' AND dispatch_mode <> 'AUTO_ASSIGN') AS empty`,
      [cfg.datasetId, cfg.epoch]
    )
    if (!check.empty || check.tables !== physicalTables) throw Error('INSTALLATION_MISMATCH')
    await client.query('COMMIT')
    return check
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {})
    throw error
  } finally {
    client.release(true)
  }
}

export async function checkRuntime(pool, input) {
  const cfg = installation.parse(input)
  await loadWebMigrations()
  await verifyRuntime(pool, 'clinicflow', 'clinicflow_web')
  await verifyImagesDisabled(pool)
  const check = await pool.query(
    `SELECT 1 FROM clinic_operational_state WHERE id=1
    AND dataset_id=$1 AND recovery_epoch=$2 AND NOT has_database_privilege(current_database(),'TEMP')
    AND NOT has_table_privilege('audit_logs','DELETE,UPDATE,TRUNCATE')`,
    [cfg.datasetId, cfg.epoch]
  )
  if (check.rowCount !== 1) throw Error('INSTALLATION_BINDING_REFUSED')
  return cfg
}

// Closed list of initial configuration commands. Validation, locks and audits belong
// to the same use cases as the catalog. No retire, replacement or automatic approval.
const setupRequest = z.strictObject({
  key: z.uuidv4(),
  kind: z.enum([
    'room',
    'bed',
    'machine',
    'employee',
    'mount',
    'group',
    'detail',
    'publish',
    'draft',
    'approve',
    'calendar',
    'preferences',
    'qualifications',
    'limit',
    'duty'
  ]),
  request: z.unknown()
})
const family = z.enum(Object.keys(catalog.definitions))
const initialApproval = catalog.transition.extend({
  family,
  replaces: z.null(),
  approver: z.string().trim().min(1).max(120),
  affected: z.array(catalog.id).max(0),
  id: catalog.id
})

async function configure(setup, actor, profile) {
  const { key, kind, request } = setupRequest.parse(profile)
  const envelope = (kind === 'employee' ? catalog.createEmployeeEnvelope : catalog.envelope).parse(request)
  const stamp = {
    key,
    actor,
    reason: envelope.reason,
    epoch: envelope.expectedRecoveryEpoch,
    expectedConfigVersion: envelope.expectedConfigVersion
  }
  const data = envelope.data
  switch (kind) {
    case 'room':
    case 'group':
    case 'detail':
    case 'publish':
      return setup.conditions.execute(stamp, conditionChange.parse({ ...data, kind }))
    case 'bed':
      return setup.beds.execute(stamp, { create: catalog.bed.parse(data) })
    case 'employee':
      return setup.employees.execute(stamp, { create: catalog.employee.parse(data) })
    case 'machine':
      return setup.machines.execute(stamp, { create: catalog.defined(catalog.machine.parse(data)) })
    case 'mount': {
      const { bedId, ...swap } = z.looseObject({ bedId: catalog.id, remove: z.null(), install: catalog.id }).parse(data)
      return setup.mount.execute(stamp, { bedId, ...catalog.swap.parse(swap) })
    }
    case 'qualifications':
      return setup.qualifications.execute(stamp, catalog.term.extend({ id: catalog.id }).parse(data))
    case 'limit':
      return setup.limit.execute(stamp, catalog.limit.extend({ id: catalog.id }).parse(data))
    case 'duty':
      return setup.duty.execute(stamp, catalog.duty.extend({ id: catalog.id }).parse(data))
    case 'calendar':
    case 'preferences':
      return setup[kind].execute(stamp, catalog[kind].parse(data))
    case 'draft': {
      const { family: name, definition } = z.strictObject({ family, definition: z.unknown() }).parse(data)
      return setup[name].execute(stamp, catalog.definitions[name].parse(definition))
    }
    case 'approve': {
      const { family: name, ...transition } = initialApproval.parse(data)
      return setup[name].execute(stamp, { ...transition, action: 'publish' })
    }
  }
}

async function reviewSetup(setup, actor) {
  const read = (query) => setup.read.execute(actor, query)
  const definitions = await read({ catalog: true, drafts: true })
  const { rooms, groups, details, templates } = await setup.directory.execute(actor)
  const { beds, machines } = await read({ stations: true })
  const employees = await read({ resource: 'employees' })
  const schedule = await read({ schedule: true })
  if (
    definitions.revision !== schedule.revision ||
    definitions.configVersion !== schedule.configVersion ||
    definitions.recoveryEpoch !== schedule.recoveryEpoch
  )
    throw Error('STALE_REVISION')
  return { definitions, rooms, groups, details, templates, beds, machines, employees, schedule }
}

// Explicit, local Owner handover. No account or station is created by migrations or on restart.
export async function operator(pool, input, credentials, command) {
  const cfg = await checkRuntime(pool, input)
  const { username, password } = z
    .strictObject({
      username: z.string().trim().min(1).max(64),
      password: z.string().min(1).max(256)
    })
    .parse(credentials)
  const web = composeWebAccess(
    new PgUnitOfWork(pool),
    { kind: 'HOST', origin: cfg.origin, datasetId: cfg.datasetId, protocol: 1 },
    { failureLimit: 5, cooldownMs: 60000, attemptsPerMinute: 20 }
  )
  const admin = web.administration
  try {
    await web.checkHost(cfg.epoch, 'inspect')
    if (command.action === 'owner') {
      const displayName = z.string().trim().min(1).max(120).parse(command.displayName)
      return await admin.initialize.execute({ username, displayName }, password, cfg.datasetId)
    }
    const session = await admin.login.execute(username, password)
    const digest = secrets.digest(session.token)
    try {
      if (command.action === 'account') return await admin.accounts.execute(digest, account.parse(command.profile))
      if (['version', 'catalog', 'resource'].includes(command.action)) {
        const setup = await admin.setupResources(digest)
        const { actor, expectedConfigVersion, expectedRecoveryEpoch } = setup.binding
        if (command.action === 'version') return { expectedConfigVersion, expectedRecoveryEpoch }
        if (command.action === 'catalog') return await reviewSetup(setup, actor)
        const result = await configure(setup, actor, command.profile)
        const row = result.value.row ?? result.value.employee ?? result.value.station ?? result.value
        return {
          id: row.id,
          procedureId: row.procedureId,
          version: row.version,
          rowVersion: row.rowVersion,
          status: row.status,
          pending: result.pending,
          configVersion: result.configVersion,
          revision: result.revision
        }
      }
      if (!['register', 'revoke'].includes(command.action)) throw Error('UNKNOWN_OPERATOR_COMMAND')
      const cert = new X509Certificate(command.certificate)
      const fingerprint = cert.fingerprint256.replaceAll(':', '').toLowerCase()
      if (command.action === 'revoke') return await admin.revoke.execute(digest, fingerprint)
      if (cert.ca || !(cert.validFromDate <= new Date() && cert.validToDate > new Date()))
        throw Error('INVALID_STATION_CERT')
      return await admin.register.execute(digest, fingerprint, cert.validToDate.getTime())
    } finally {
      await admin.logout.execute(digest)
    }
  } finally {
    web.events.close()
  }
}
