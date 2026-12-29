// Install separately as root-owned /usr/local/lib/clinicflow/receive.mjs.
// Only the restricted deploy user runs this file, under flock. Never execute the archive as root.
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, statfsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'

const volume = '/srv/clinicflow-uat'
const home = join(volume, 'app')
const base = '/etc/clinicflow-uat'
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')
const limit = 32 * 1024 * 1024

export function parseCommand(command) {
  const parts = /^install ([0-9a-f]{40}) ([0-9a-f]{64}) ([1-9][0-9]{0,14})$/.exec(command)
  if (!parts || parts[0] !== command) throw Error('COMMAND_REFUSED')
  return { revision: parts[1], digest: parts[2], run: Number(parts[3]) }
}

export function extract(bytes, digest, directory, expectedBatch) {
  if (bytes.length > limit || sha(bytes) !== digest) throw Error('DIGEST_MISMATCH')
  const input = gunzipSync(bytes, { maxOutputLength: limit * 3 })
  const tar = (...args) =>
    execFileSync('tar', args, { cwd: directory, input, encoding: 'utf8', maxBuffer: 1024 * 1024 })
  const files = tar('-tf', '-').trimEnd().split(/\r?\n/)
  const types = tar('-tvf', '-').trimEnd().split(/\r?\n/)
  const allowed =
    /^(?:dist\/(?:backend|web)\/|scripts\/web\/|src\/backend\/infrastructure\/database\/migrations\/)[a-zA-Z0-9_./-]+$/
  const named = new Set([
    'package.json',
    'package-lock.json',
    'scripts/web-migrations.mjs',
    'Docs/requirements/templates/ClinicFlow-History-v1.xlsx'
  ])
  if (
    files.length !== types.length ||
    files.length !== new Set(files).size ||
    !types.every((line) => line.startsWith('-')) ||
    !files.every((path) => named.has(path) || (allowed.test(path) && !path.includes('..') && !path.includes('/.'))) ||
    ![...named, 'scripts/web/uat.mjs', 'dist/web/index.html'].every((p) => files.includes(p))
  )
    throw Error('UNSAFE_ARCHIVE')
  tar('--no-same-owner', '--no-same-permissions', '-xf', '-')
  // Compare the actual SQL bytes with the independently reviewed marker, before switching or running package code.
  const batch = files
    .filter((path) => path.endsWith('.sql'))
    .sort()
    .map((path) => ({
      name: path.split('/').at(-1).slice(0, -4),
      sha256: sha(readFileSync(join(directory, path), 'utf8').replaceAll('\r\n', '\n'))
    }))
  if (!batch.length || sha(JSON.stringify(batch)) !== expectedBatch) throw Error('DATABASE_REVIEW_REQUIRED')
}

export function activate(root, release, run, restart) {
  const active = join(root, 'current')
  const paused = join(root, 'HOLD')
  if (existsSync(paused)) throw Error('UAT_PAUSED')
  const last = join(root, 'last-run')
  if (existsSync(last) && !(Number(readFileSync(last, 'utf8')) < run)) throw Error('STALE_RUN')
  const previous = existsSync(active) ? readFileSync(active, 'utf8').trim() : null
  const next = join(root, 'next-' + run)
  writeFileSync(next, release + '\n', { flag: 'wx' })
  if (previous) writeFileSync(join(root, 'previous'), previous + '\n')
  writeFileSync(last, String(run) + '\n')
  renameSync(next, active)
  try {
    restart()
  } catch (error) {
    // A restart timeout does not prove no writes occurred. Never auto-restore a database or replay commands.
    writeFileSync(paused, 'Check active process, database and previous release before resuming.\n')
    throw error
  }
}

// Budget in decimal GB for disk, binary MiB for memory. Keep 25% free and account
// for the OS on a future dedicated VPS even when the trial volume excludes it.
export function checkBudget({ isolated, size, free, availableMiB, shared, high, max, swap, cpu }) {
  if (!isolated || !Number.isFinite(size) || !(size > 0 && size <= 50e9)) throw Error('VOLUME_REQUIRED')
  if (!(free <= size && free - 2e9 >= size / 4 && size - free + 2e9 + 8e9 <= 37.5e9)) throw Error('DISK_HEADROOM')
  if (!(availableMiB >= (shared ? 4096 : 1024))) throw Error('HOST_MEMORY_PRESSURE')
  const [quota, period] = cpu.split(/\s+/).map(Number)
  if (!(
    high > 0 &&
    high <= 2560 * 2 ** 20 &&
    max >= high &&
    max <= 3072 * 2 ** 20 &&
    swap === 0 &&
    quota > 0 &&
    period > 0 &&
    quota <= period
  ))
    throw Error('SLICE_REQUIRED')
}

export function verifiedDevice(output, device) {
  return Number.isSafeInteger(device) && device > 0 && output.trim() === String(device)
}

function preflight() {
  const slice = '/sys/fs/cgroup/clinicflow.slice'
  if (!readFileSync('/proc/self/cgroup', 'utf8').startsWith('0::/clinicflow.slice/clinicflow-deploy.service'))
    throw Error('SLICE_REQUIRED')
  const metric = (key) => readFileSync(join(slice, key), 'utf8').trim()
  const mem = readFileSync('/proc/meminfo', 'utf8')
  const mib = (key) => {
    const match = mem.match(new RegExp('^' + key + ': +([0-9]+) kB$', 'm'))
    if (!match) throw Error('MEMINFO_REQUIRED')
    return Number(match[1]) / 1024
  }
  // A mount can still be tmpfs or a partition backed by the system disk.
  const checked = execFileSync(
    '/usr/bin/python3',
    ['-I', '-B', '/usr/local/lib/clinicflow/observe.py', '--verify-volume'],
    {
      encoding: 'utf8',
      timeout: 5000,
      stdio: ['ignore', 'pipe', 'inherit']
    }
  )
  const device = statSync(volume).dev
  const { bsize, blocks, bavail } = statfsSync(volume)
  checkBudget({
    isolated:
      verifiedDevice(checked, device) &&
      device !== statSync('/srv').dev &&
      [home, join(home, 'releases'), join(home, 'tmp'), join(volume, 'pgdata')].every(
        (p) => statSync(p).dev === device
      ),
    size: bsize * blocks,
    free: bsize * bavail,
    availableMiB: mib('MemAvailable'),
    shared: mib('MemTotal') > 4096,
    high: Number(metric('memory.high')),
    max: Number(metric('memory.max')),
    swap: Number(metric('memory.swap.max')),
    cpu: metric('cpu.max')
  })
  return device
}

async function main() {
  if (process.getuid?.() === 0 || process.platform !== 'linux') throw Error('INVALID_HOST')
  const { revision, digest, run } = parseCommand(process.env.SSH_ORIGINAL_COMMAND)
  if (existsSync(join(home, 'HOLD'))) throw Error('UAT_PAUSED')
  const last = join(home, 'last-run')
  if (existsSync(last) && !(Number(readFileSync(last, 'utf8')) < run)) throw Error('STALE_RUN')
  process.umask(0o027)
  const approvedDevice = preflight()
  const marker = readFileSync(join(base, 'approved-batch'), 'utf8').trim()
  const chunks = []
  let size = 0
  for await (const chunk of process.stdin) {
    if ((size += chunk.length) > limit) throw Error('ARCHIVE_TOO_LARGE')
    chunks.push(chunk)
  }
  if (preflight() !== approvedDevice) throw Error('VOLUME_CHANGED')
  const release = join(home, 'releases', run + '-' + revision)
  mkdirSync(release)
  extract(Buffer.concat(chunks), digest, release, marker)
  execFileSync('npm', ['ci', '--omit=dev', '--ignore-scripts', '--no-audit', '--no-fund'], {
    cwd: release,
    timeout: 240000,
    stdio: ['ignore', 'ignore', 'inherit']
  })
  if (preflight() !== approvedDevice) throw Error('VOLUME_CHANGED')
  activate(home, release, run, () =>
    execFileSync('/usr/bin/sudo', ['-n', '/usr/bin/systemctl', 'restart', 'clinicflow-uat.service'], { timeout: 90000 })
  )
  console.log('Ready', revision, digest)
}

if (import.meta.main)
  main().catch((err) => {
    console.error(/^[A-Z_]+$/.test(err.message) ? err.message : 'DEPLOY_FAILED')
    process.exitCode = 1
  })
