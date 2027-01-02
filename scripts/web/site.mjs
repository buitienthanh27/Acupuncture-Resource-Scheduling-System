import { execFileSync } from 'node:child_process'
import { readFileSync, lstatSync } from 'node:fs'
import { join } from 'node:path'
import { verifyKit } from '../../deploy/production/verify.mjs'

const etc = '/etc/clinicflow'
function read(name, secret = false) {
  const file = join(etc, name)
  const stat = lstatSync(file)
  if (!stat.isFile() || stat.uid !== 0 || stat.mode & (secret ? 0o027 : 0o022)) throw Error('CONFIG_PERMISSIONS')
  return readFileSync(file, 'utf8')
}

export function approve(kit, pin, cfg, decision) {
  const host = new URL(cfg.origin).hostname
  if (kit.migrationBatch !== cfg.migrationBatch) throw Error('WRONG_BATCH')
  if (kit.kind === 'rehearsal' && host.endsWith('.test') && !decision) return
  if (
    kit.kind !== 'candidate' ||
    !kit.clean ||
    host.endsWith('.test') ||
    decision?.manifest !== pin ||
    decision.revision !== kit.baseRevision ||
    decision.datasetId !== cfg.datasetId ||
    decision.epoch !== cfg.epoch ||
    decision.origin !== cfg.origin ||
    decision.g6 !== 'GO' ||
    !decision.approvedBy?.trim() ||
    !decision.deploymentAuthorization?.trim()
  )
    throw Error('DEPLOYMENT_NOT_APPROVED')
}

async function main() {
  const [action, arg, value] = process.argv.slice(2)
  if (process.platform !== 'linux' || process.versions.node !== JSON.parse(readFileSync('package.json')).engines.node)
    throw Error('LINUX_AND_PINNED_NODE_REQUIRED')
  const pin = read('manifest.sha256').trim()
  const kit = verifyKit('.', pin, true, true)
  const { installFresh, installation, newInstallation, operator, checkRuntime } = await import('./install-fresh.mjs')
  if (action === 'target') {
    const cfg = newInstallation(arg)
    if (new URL(cfg.origin).hostname.endsWith('.test') !== (kit.kind === 'rehearsal')) throw Error('WRONG_TARGET')
    console.log(JSON.stringify(cfg, null, 2))
    return
  }
  const cfg = installation.parse(JSON.parse(read('target.json')))
  approve(kit, pin, cfg, kit.kind === 'candidate' ? JSON.parse(read('approval.json')) : null)
  const { Pool } = await import('pg')
  const db = new Pool({
    host: '/var/run/postgresql',
    port: 5432,
    database: 'clinicflow',
    user: action === 'install' ? 'clinicflow_install' : 'clinicflow_web',
    max: 8,
    connectionTimeoutMillis: 5000,
    options: '-c search_path=clinicflow,public'
  })
  let host, stopping
  const stop = () => (stopping ??= Promise.resolve(host?.close()).finally(() => db.end()))
  const fail = () => {
    process.exitCode = 1
    console.error('ClinicFlow service stopped. Check PostgreSQL and dispatch ownership.')
    void stop()
  }
  db.on('error', fail)
  try {
    if (action === 'install') {
      console.log(await installFresh(db, cfg))
      return
    }
    await checkRuntime(db, cfg)
    if (action === 'check') {
      console.log('Binding, database role and image restrictions verified.')
      return
    }
    if (action === 'serve') {
      const { serveStationHost } = await import('./uat.mjs')
      const server = { key: read('host.key', true), cert: read('fullchain.pem'), ca: read('stations.pem') }
      const peer = { key: read('probe.key', true), cert: read('probe.pem'), ca: read('server-ca.pem') }
      host = await serveStationHost(db, cfg, server, peer, 18445, { onLoss: fail })
      process.once('SIGTERM', stop)
      process.once('SIGINT', stop)
      if (process.env.NOTIFY_SOCKET) execFileSync('/usr/bin/systemd-notify', ['--ready'], { timeout: 5000 })
      return
    }
    if (
      !['owner', 'account', 'register', 'revoke', 'resource', 'version', 'catalog'].includes(action) ||
      !arg ||
      (!['version', 'catalog'].includes(action) && !value) ||
      !process.stdout.isTTY ||
      !process.stdin.isTTY
    )
      throw Error('OPERATOR_TERMINAL_REQUIRED')
    const ask = () =>
      execFileSync('/usr/bin/systemd-ask-password', ['--timeout=120', 'ClinicFlow password'], {
        encoding: 'utf8',
        stdio: ['inherit', 'pipe', 'inherit']
      }).replace(/\r?\n$/, '')
    const password = ask()
    if (action === 'owner' && password !== ask()) throw Error('CONFIRM_PASSWORD_MISMATCH')
    const details =
      action === 'owner'
        ? { displayName: value }
        : ['version', 'catalog'].includes(action)
          ? {}
          : ['resource', 'account'].includes(action)
            ? { profile: JSON.parse(readFileSync(value, 'utf8')) }
            : { certificate: readFileSync(value, 'utf8') }
    const result = await operator(db, cfg, { username: arg, password }, { action, ...details })
    if (result?.recoveryCode) console.log('Owner recovery code (once)', result.recoveryCode)
    else if (result?.temporaryPassword) console.log('Temporary password (once)', result.temporaryPassword)
    else if (['resource', 'version', 'catalog'].includes(action)) console.log(JSON.stringify(result))
    else console.log('Station operation complete.')
  } catch (error) {
    await stop()
    throw error
  } finally {
    if (!host) await stop()
  }
}
if (import.meta.main)
  main().catch((error) => {
    const reason = /^[A-Z0-9_]+$/.test(error.code ?? '')
      ? error.code
      : /^[A-Z0-9_]+$/.test(error.message)
        ? error.message
        : 'CONFIGURATION_OR_INPUT'
    console.error('ClinicFlow refused operation', reason)
    process.exitCode = 1
  })
