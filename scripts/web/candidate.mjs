// Local G5 -> G6 handoff. Compare against a digest held OUTSIDE the candidate.
// Do not execute a script shipped inside the directory under review.
import { createHash } from 'node:crypto'
import { lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { loadWebMigrations } from '../web-migrations.mjs'

const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')
function files(root, prefix = '') {
  const dir = join(root, prefix)
  if (!lstatSync(dir).isDirectory()) throw Error('EXPECTED_DIRECTORY')
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (!/^[a-zA-Z0-9_.-]+$/.test(entry.name)) throw Error('UNEXPECTED_NAME')
    const path = prefix + entry.name
    if (entry.isDirectory()) return files(root, path + '/')
    if (!entry.isFile()) throw Error('UNEXPECTED_ENTRY')
    return path
  })
}
const digest = (rows) => sha(rows.map((row) => row.sha256 + '  ' + row.path + '\n').join(''))
function inventory(paths, read, destination) {
  const items = paths.sort().map((path) => {
    const bytes = read(path)
    if (destination) {
      const file = join(destination, path)
      mkdirSync(dirname(file), { recursive: true })
      writeFileSync(file, bytes, { flag: 'wx' })
    }
    return { path, size: bytes.length, sha256: sha(bytes) }
  })
  return { sha256: digest(items), bytes: items.reduce((n, it) => n + it.size, 0), files: items.length, items }
}

function components(result) {
  const subset = (name) =>
    digest(
      result.items
        .filter((it) => it.path.startsWith('dist/' + name + '/'))
        .map((it) => ({ ...it, path: it.path.slice('dist/'.length) }))
    )
  return { ...result, web: subset('web'), backend: subset('backend') }
}

export function inspectCandidate(folder, expected) {
  if (!/^[a-f0-9]{64}$/.test(expected ?? '')) throw Error('EXPECTED_SHA256')
  const { items, ...summary } = inventory(files(folder), (path) => readFileSync(join(folder, path)))
  if (!items.length || summary.sha256 !== expected) throw Error('CANDIDATE_MISMATCH')
  return components({ items, ...summary })
}

export function verifyCandidate(folder, expected) {
  const { files, bytes, sha256 } = inspectCandidate(folder, expected)
  return { files, bytes, sha256 }
}

export async function buildInventory(destination) {
  const backend = files('dist/backend').sort()
  const compiled = files('src/backend')
    .filter((n) => n.endsWith('.ts') && !n.endsWith('.d.ts'))
    .map((n) => n.slice(0, -3) + '.js')
    .sort()
  if (!compiled.length || JSON.stringify(backend) !== JSON.stringify(compiled)) throw Error('BACKEND_INVENTORY')
  const web = files('dist/web')
  const entry = ['index.html', 'licenses/be-vietnam-pro.txt']
  const asset = /^assets\/[a-zA-Z0-9_.-]+-[a-zA-Z0-9_-]{8}\.(?:css|js|svg|woff2?)$/
  if (
    !entry.every((n) => web.includes(n)) ||
    !web.some((n) => n.endsWith('.js')) ||
    web.some((n) => !entry.includes(n) && !asset.test(n))
  )
    throw Error('WEB_INVENTORY')
  const { sql } = await loadWebMigrations()
  const migrations = new Map(
    Object.entries(sql).map(([name, text]) => [
      'src/backend/infrastructure/database/migrations/' + name + '.sql',
      Buffer.from(text)
    ])
  )
  const paths = [
    'package.json',
    'package-lock.json',
    'scripts/web-migrations.mjs',
    'Docs/requirements/templates/ClinicFlow-History-v1.xlsx',
    'scripts/web/uat.mjs',
    'scripts/web/physical-base.mjs',
    'scripts/web/backup.mjs',
    'scripts/web/backup-paths.mjs',
    'scripts/web/wal.mjs',
    'scripts/web/wal-status.mjs',
    'scripts/web/onedrive.mjs',
    'scripts/web/onedrive-graph.mjs',
    'scripts/web/clinicflow-backup.crontab.example',
    ...backend.map((n) => 'dist/backend/' + n),
    ...web.map((n) => 'dist/web/' + n),
    ...migrations.keys()
  ]
  if (destination) mkdirSync(destination)
  const result = inventory(
    paths,
    (path) => {
      if (!lstatSync(path).isFile()) throw Error('EXPECTED_FILE')
      return migrations.get(path) ?? readFileSync(path)
    },
    destination
  )
  return components(result)
}

if (import.meta.main) console.info(verifyCandidate(process.argv[2], process.argv[3]))
