// 8.8 · independent export of the web backup generations. Never runs inside archive_command.
import { createHash } from 'node:crypto'
import { lstat, mkdir, mkdtemp, open, readFile, readdir, realpath, rename, rm, writeFile } from 'node:fs/promises'
import { basename, dirname, isAbsolute, join } from 'node:path'
import { z } from 'zod'
import { clinicDate } from '../../dist/backend/domain/shared/clinic-date.js'
import { inspectArchive } from '../../dist/backend/infrastructure/repositories/identity/archive.js'
import { isolatedDirectory, regular, within } from './backup-paths.mjs'
import { readSegment, walName } from './wal.mjs'
import { oneDrive, account } from './onedrive-graph.mjs'

const path = z.string().refine(isAbsolute)
const hex = z.hash('sha256')
const binding = z.strictObject({
  datasetId: z.uuid(),
  epoch: z.uuid(),
  systemId: z.string().regex(/^[0-9]{1,20}$/),
  keyRef: hex
})
const settings = z.strictObject({ ...binding.shape, ...account, target: path, secretFile: path })
const blockBytes = 8 * 1024 * 1024
const maxIndex = 16 * 1024 * 1024
const file = z.strictObject({ id: z.uuid(), manifest: z.string().max(16384), blocks: z.array(hex).nonempty() })
const index = z.strictObject({
  version: z.literal(1),
  binding,
  bases: z.array(file.extend({ date: z.iso.date() })).length(2),
  wal: z.array(file.extend({ name: walName, input: hex })).nonempty()
})
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')
const snapshotName = (id) => 'cf-snapshot-' + hex.parse(id) + '.json'
const blockName = (id) => 'cf-block-' + hex.parse(id) + '.bin'
const walRoot = (cfg) => 'wal-' + cfg.systemId + '-' + cfg.epoch
const daily = (cfg) => 'daily-' + cfg.epoch
const privateFile = { mode: 0o600, flag: 'wx' }
const check = (ok, code = 'INVALID_SNAPSHOT') => {
  if (!ok) throw Error(code)
}
const scope = (cfg) =>
  binding.parse({ datasetId: cfg.datasetId, epoch: cfg.epoch, systemId: cfg.systemId, keyRef: cfg.keyRef })

async function inventory(cfg) {
  const target = await isolatedDirectory(cfg.target)
  const marker = join(target, 'dataset.id')
  await regular(marker)
  check((await readFile(marker, 'utf8')).trim() === cfg.datasetId, 'DATASET_MISMATCH')
  const baseDir = await isolatedDirectory(join(target, daily(cfg)))
  const walDir = await isolatedDirectory(join(target, walRoot(cfg)))
  const dates = (await readdir(baseDir))
    .filter((v) => z.iso.date().safeParse(v).success)
    .sort()
    .slice(-2)
  check(dates.length === 2, 'TWO_BASES_REQUIRED')
  const names = (await readdir(walDir))
    .filter((v) => !v.startsWith('.pending-'))
    .map((v) => walName.parse(v))
    .sort()
  check(
    names.some((n) => n.length === 24),
    'WAL_REQUIRED'
  )
  return { baseDir, dates, walDir, names }
}

// PostgreSQL segment number rolls over within each logical 4 GiB log file.
// This verifies the supplied window. Only an actual replay proves coverage of a base.
function walRange(entries) {
  const segments = entries.filter((e) => e.name.length === 24)
  check(segments.length > 0, 'WAL_REQUIRED')
  let previous
  const size = JSON.parse(segments[0].manifest).size
  check(
    Number.isSafeInteger(size) && size >= 2 ** 20 && size <= 2 ** 30 && Number.isInteger(Math.log2(size)),
    'WAL_SIZE'
  )
  const count = 2 ** 32 / size
  for (const { name, manifest } of segments) {
    const segment = parseInt(name.slice(16), 16)
    const pos = parseInt(name.slice(8, 16), 16) * count + segment
    check(segment < count && JSON.parse(manifest).size === size, 'WAL_SIZE')
    if (previous) check(previous.timeline === name.slice(0, 8) && previous.pos + 1 === pos, 'WAL_GAP')
    previous = { timeline: name.slice(0, 8), pos }
  }
  return { first: segments[0].name, last: segments.at(-1).name, segments: segments.length }
}

async function base(folder, date, cfg) {
  await isolatedDirectory(folder)
  const files = await readdir(folder)
  const name = files.find((f) => /^[0-9a-f-]{36}\.json$/.test(f))
  check(name && files.every((f) => [name, name.slice(0, -5) + '.enc', 'PIN'].includes(f)), 'INVALID_INVENTORY')
  const manifest = join(folder, name)
  await regular(manifest)
  await regular(join(folder, name.slice(0, -5) + '.enc'))
  const { m } = await inspectArchive(manifest, cfg.datasetId)
  check(
    m.format === 'CLINICFLOW-BASE-1' &&
      m.epoch === cfg.epoch &&
      m.keyRef === cfg.keyRef &&
      !m.source &&
      clinicDate(m.at) === date,
    'WRONG_GENERATION'
  )
  return { m, manifest }
}

async function upload(remote, { m, manifest, receipt }) {
  // Preserve the exact bytes covered by the WAL receipt. Never relay arbitrary JSON or extra fields.
  const raw = await readFile(manifest, 'utf8')
  check(raw === JSON.stringify(m) && (!receipt || receipt.manifest === digest(raw)), 'GENERATION_CHANGED')
  const payload = manifest.slice(0, -5) + '.enc'
  const expected = await lstat(payload, { bigint: true })
  check(expected.isFile(), 'UNSAFE_FILE')
  const fd = await open(payload, 'r')
  const blocks = []
  const full = createHash('sha256')
  try {
    const stat = await fd.stat({ bigint: true })
    check(stat.ino === expected.ino && stat.dev === expected.dev && stat.size === BigInt(m.size), 'GENERATION_CHANGED')
    for (let pos = 0; pos < m.size;) {
      const part = Buffer.alloc(Math.min(blockBytes, m.size - pos))
      let filled = 0
      while (filled < part.length) {
        const { bytesRead } = await fd.read(part, filled, part.length - filled, pos + filled)
        check(bytesRead > 0, 'GENERATION_CHANGED')
        filled += bytesRead
      }
      full.update(part)
      const id = digest(part)
      await remote.putChecked(blockName(id), part)
      blocks.push(id)
      pos += part.length
    }
    check(full.digest('hex') === m.sha256, 'GENERATION_CHANGED')
  } finally {
    await fd.close()
  }
  return { id: m.id, manifest: raw, blocks }
}

export async function pushSnapshot(cfg, remote) {
  const identity = scope(cfg)
  const { baseDir, dates, walDir, names } = await inventory(cfg)
  const bases = [],
    wal = []
  for (const date of dates) {
    const info = await base(join(baseDir, date), date, cfg)
    bases.push({ date, ...(await upload(remote, info)) })
  }
  for (const name of names) {
    const info = await readSegment(join(walDir, name), cfg, name)
    wal.push({ name, input: info.receipt.input, ...(await upload(remote, info)) })
  }
  const range = walRange(wal)
  // A daily rotation may have completed during a long transfer. WAL may grow independently.
  const current = await inventory(cfg)
  check(
    dates.every((date, i) => date === current.dates[i]),
    'GENERATION_CHANGED'
  )
  const descriptor = Buffer.from(JSON.stringify(index.parse({ version: 1, binding: identity, bases, wal })))
  check(descriptor.length <= maxIndex, 'INDEX_LIMIT')
  const id = digest(descriptor)
  // No catalog entry until every ciphertext block has been read back. No deletion or in-place rotation.
  await remote.putChecked(snapshotName(id), descriptor)
  return { status: 'COPY_VERIFIED', snapshot: id, dates, ...range }
}

async function download(remote, name, sha, max) {
  const data = await remote.get(name, max)
  check(data && data.length <= max && digest(data) === sha, 'REMOTE_MISMATCH')
  return data
}

async function recover(folder, entry, remote) {
  await mkdir(folder, { mode: 0o700 })
  const fd = await open(join(folder, entry.id + '.enc'), 'wx', 0o600)
  try {
    for (const hash of entry.blocks) await fd.writeFile(await download(remote, blockName(hash), hash, blockBytes))
    await fd.sync()
  } finally {
    await fd.close()
  }
  await writeFile(join(folder, entry.id + '.json'), entry.manifest, privateFile)
  if ('input' in entry)
    await writeFile(
      join(folder, 'receipt.json'),
      JSON.stringify({
        id: entry.id,
        input: entry.input,
        manifest: digest(entry.manifest)
      }),
      privateFile
    )
}

// The fingerprint must come from the operator's independent receipt. Fetch never decrypts or starts PostgreSQL.
export async function fetchSnapshot(cfg, remote, id, destination) {
  const sink = await isolatedDirectory(path.parse(destination))
  if (cfg.target) {
    const origin = await realpath(cfg.target).catch((e) => {
      if (e.code !== 'ENOENT') throw e
    })
    if (origin) check(!within(origin, sink) && !within(sink, origin), 'UNSAFE_DIRECTORY')
  }
  const raw = await download(remote, snapshotName(id), id, maxIndex)
  const data = index.parse(JSON.parse(raw.toString()))
  check(JSON.stringify(data.binding) === JSON.stringify(scope(cfg)), 'SOURCE_MISMATCH')
  check(data.bases[0].date < data.bases[1].date)
  const range = walRange(data.wal)
  const stage = await mkdtemp(join(sink, 'received-'))
  const owner = await lstat(stage, { bigint: true })
  const root = join(stage, '.partial')
  try {
    await mkdir(root, { mode: 0o700 })
    for (const name of [daily(cfg), walRoot(cfg)]) await mkdir(join(root, name), { mode: 0o700 })
    for (const entry of data.bases) {
      const folder = join(root, daily(cfg), entry.date)
      await recover(folder, entry, remote)
      await base(folder, entry.date, cfg)
    }
    for (const entry of data.wal) {
      const folder = join(root, walRoot(cfg), entry.name)
      await recover(folder, entry, remote)
      await readSegment(folder, cfg, entry.name)
    }
    await writeFile(join(root, 'dataset.id'), cfg.datasetId, privateFile)
    const output = join(stage, 'snapshot')
    await rename(root, output)
    return { status: 'CIPHERTEXT_VERIFIED', snapshot: id, output, ...range }
  } catch (error) {
    const active = await lstat(stage, { bigint: true })
    if (
      active.ino === owner.ino &&
      active.dev === owner.dev &&
      dirname(stage) === sink &&
      /^received-[a-zA-Z0-9]{6}$/.test(basename(stage)) &&
      (await realpath(stage)) === stage
    ) {
      await rm(stage, { recursive: true, force: true })
    }
    throw error
  }
}

async function main([mode, config, id, destination, ...extra]) {
  check(
    !extra.length && ((mode === '--push' && !id && !destination) || (mode === '--fetch' && id && destination)),
    'CONFIG_REQUIRED'
  )
  await regular(path.parse(config), true)
  const cfg = settings.parse(JSON.parse(await readFile(config, 'utf8')))
  await regular(cfg.secretFile, true)
  check((await lstat(cfg.secretFile)).size <= 4096, 'CONFIG_REQUIRED')
  const target = await realpath(cfg.target).catch((e) => {
    if (e.code !== 'ENOENT') throw e
  })
  for (const item of [config, cfg.secretFile]) {
    const folder = await isolatedDirectory(dirname(item))
    check(!target || !within(target, folder), 'UNSAFE_DIRECTORY')
    if (destination) check(!within(await realpath(destination), folder), 'UNSAFE_DIRECTORY')
  }
  check((await realpath(config)) !== (await realpath(cfg.secretFile)), 'CONFIG_REQUIRED')
  const { tenantId, clientId, driveId, downloadHost } = cfg
  const remote = oneDrive({ tenantId, clientId, driveId, downloadHost }, () => readFile(cfg.secretFile, 'utf8'))
  return mode === '--push' ? pushSnapshot(cfg, remote) : fetchSnapshot(cfg, remote, id, destination)
}

if (import.meta.main) {
  main(process.argv.slice(2))
    .then((result) => console.info(JSON.stringify(result)))
    .catch((error) => {
      const known = [
        'CONFIG_REQUIRED',
        'UNSAFE_DIRECTORY',
        'UNSAFE_FILE',
        'REMOTE_MISMATCH',
        'REMOTE_SIZE',
        'REMOTE_DRIVE',
        'REMOTE_REDIRECT',
        'REMOTE_RETRY',
        'REMOTE_ACCESS',
        'REMOTE_QUOTA',
        'REMOTE_REJECTED',
        'GENERATION_CHANGED',
        'WAL_REQUIRED',
        'WAL_SIZE',
        'WAL_GAP',
        'WAL_MISMATCH',
        'WRONG_GENERATION',
        'TWO_BASES_REQUIRED',
        'ARCHIVE_DAMAGED',
        'SOURCE_MISMATCH',
        'DATASET_MISMATCH',
        'INDEX_LIMIT',
        'INVALID_INVENTORY'
      ]
      console.error(
        JSON.stringify({ status: 'FAILED', code: known.includes(error.message) ? error.message : 'TRANSFER_FAILED' })
      )
      process.exitCode = 1
    })
}
