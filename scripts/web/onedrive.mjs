// 8.8 · independent export of the web backup generations. Never runs inside archive_command.
import { createHash } from 'node:crypto'
import {
  lstat,
  mkdir,
  mkdtemp,
  open,
  readFile,
  readdir,
  realpath,
  rename,
  rm,
  statfs,
  writeFile
} from 'node:fs/promises'
import { basename, dirname, isAbsolute, join } from 'node:path'
import { z } from 'zod'
import { clinicDate } from '../../dist/backend/domain/shared/clinic-date.js'
import {
  inspectArchive,
  parseArchiveManifest
} from '../../dist/backend/infrastructure/repositories/identity/archive.js'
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
  const size = JSON.parse(segments[0].manifest).size
  check(
    segments.every((entry) => JSON.parse(entry.manifest).size === size),
    'WAL_SIZE'
  )
  return checkSequence(
    segments.map((entry) => entry.name),
    size
  )
}

function checkSequence(names, size) {
  let previous
  check(
    Number.isSafeInteger(size) && size >= 2 ** 20 && size <= 2 ** 30 && Number.isInteger(Math.log2(size)),
    'WAL_SIZE'
  )
  const count = 2 ** 32 / size
  for (const name of names) {
    const segment = parseInt(name.slice(16), 16)
    const pos = parseInt(name.slice(8, 16), 16) * count + segment
    check(segment < count, 'WAL_SIZE')
    if (previous) check(previous.timeline === name.slice(0, 8) && previous.pos + 1 === pos, 'WAL_GAP')
    previous = { timeline: name.slice(0, 8), pos }
  }
  return { first: names[0], last: names.at(-1), segments: names.length }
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

async function checkGenerations({ baseDir, dates }, bases) {
  for (const [i, entry] of bases.entries()) {
    check(entry.date === dates[i], 'GENERATION_CHANGED')
    const folder = await isolatedDirectory(join(baseDir, entry.date))
    const manifest = join(folder, entry.id + '.json')
    await regular(manifest)
    check(
      (await lstat(manifest)).size <= 16384 && (await readFile(manifest, 'utf8')) === entry.manifest,
      'GENERATION_CHANGED'
    )
  }
}

async function sendWal(cfg, remote, walDir, name) {
  const info = await readSegment(join(walDir, name), cfg, name)
  return { name, input: info.receipt.input, ...(await upload(remote, info)) }
}

async function publish(cfg, remote, bases, wal) {
  const range = walRange(wal)
  const current = await inventory(cfg)
  await checkGenerations(current, bases)
  const descriptor = Buffer.from(JSON.stringify(index.parse({ version: 1, binding: scope(cfg), bases, wal })))
  check(descriptor.length <= maxIndex, 'INDEX_LIMIT')
  const id = digest(descriptor)
  // Publish last. Nothing overwrites the old independently held receipt.
  await remote.putChecked(snapshotName(id), descriptor)
  return { snapshot: id, dates: current.dates, ...range }
}

export async function pushSnapshot(cfg, remote) {
  scope(cfg)
  const { baseDir, dates, walDir, names } = await inventory(cfg)
  const bases = [],
    wal = []
  for (const date of dates) {
    const info = await base(join(baseDir, date), date, cfg)
    bases.push({ date, ...(await upload(remote, info)) })
  }
  for (const name of names) wal.push(await sendWal(cfg, remote, walDir, name))
  return { status: 'COPY_VERIFIED', ...(await publish(cfg, remote, bases, wal)) }
}

function requiredWindow(first, last) {
  const segment = /^(?!00000000)[0-9A-F]{24}$/
  check(
    typeof first === 'string' &&
      typeof last === 'string' &&
      segment.test(first) &&
      segment.test(last) &&
      first.slice(0, 8) === last.slice(0, 8) &&
      first <= last,
    'INVALID_WAL_RANGE'
  )
  return { first, last }
}

async function readSnapshot(cfg, remote, id, window) {
  const required = window === undefined ? undefined : requiredWindow(window?.first, window?.last)
  const raw = await download(remote, snapshotName(id), id, maxIndex)
  const data = index.parse(JSON.parse(raw.toString()))
  check(JSON.stringify(data.binding) === JSON.stringify(scope(cfg)), 'SOURCE_MISMATCH')
  check(data.bases[0].date < data.bases[1].date)
  check(
    data.wal.every(({ name }, i) => !i || name > data.wal[i - 1].name),
    'WAL_GAP'
  )
  const range = walRange(data.wal)
  if (required) {
    // A continuous archive can still be too old or start too late for the requested point.
    const names = new Set(data.wal.map((entry) => entry.name))
    check(names.has(required.first) && names.has(required.last), 'WAL_RANGE_MISSING')
    range.required = required
  }
  return { data, range }
}

function checkWalEntry(entry, { m, receipt }) {
  check(
    receipt.id === entry.id && receipt.input === entry.input && JSON.stringify(m) === entry.manifest,
    'WAL_MISMATCH'
  )
}

// Reuse only a digest-pinned catalogue. Check the boundary and new objects.
// Full pushes and restores continue to verify every remote block.
export async function appendWal(cfg, remote, id) {
  const { data, range } = await readSnapshot(cfg, remote, id)
  const current = await inventory(cfg)
  await checkGenerations(current, data.bases)
  const previous = new Map(data.wal.map((entry) => [entry.name, entry]))
  const present = new Set(current.names)
  check(
    data.wal.every(({ name }) => present.has(name)),
    'WAL_GAP'
  )
  const boundary = await readSegment(join(current.walDir, range.last), cfg, range.last)
  const last = previous.get(range.last)
  checkWalEntry(last, boundary)
  // Detect missing frames before sending any of the new blocks.
  checkSequence(
    current.names.filter((name) => name.length === 24),
    boundary.m.size
  )
  // A local match alone cannot establish that the remote chain still joins here.
  // Idle polls keep their catalogue-only read. Check the entire last segment before any new write.
  if (current.names.length > previous.size) await verifyPayload(last, remote, boundary.m.sha256)
  const wal = []
  for (const name of current.names) {
    const known = previous.get(name)
    if (!known && name.length === 24) check(name > range.last, 'WAL_GAP')
    wal.push(known ?? (await sendWal(cfg, remote, current.walDir, name)))
  }
  const added = wal.length - previous.size
  if (!added) {
    await checkGenerations(await inventory(cfg), data.bases)
    return { status: 'WAL_UNCHANGED', snapshot: id, dates: current.dates, added, ...range }
  }
  return { status: 'WAL_APPENDED', added, ...(await publish(cfg, remote, data.bases, wal)) }
}

async function download(remote, name, sha, max) {
  const data = await remote.get(name, max)
  check(data && data.length <= max && digest(data) === sha, 'REMOTE_MISMATCH')
  return data
}

function payloadSize(entry) {
  const { size } = JSON.parse(entry.manifest)
  check(
    Number.isSafeInteger(size) && size > 0 && Math.ceil(size / blockBytes) === entry.blocks.length,
    'INVALID_SNAPSHOT'
  )
  return size
}

function receiptBytes(entry) {
  return JSON.stringify({ id: entry.id, input: entry.input, manifest: digest(entry.manifest) })
}

// Estimate allocated bytes for encrypted files and metadata only. Decrypting and
// launching PostgreSQL need a separate workspace.
export function recoverySpace(data, { bsize, bavail }) {
  check(bsize > 0n && bavail >= 0n, 'SPACE')
  const allocated = (size) => ((BigInt(size) + bsize - 1n) / bsize) * bsize
  let required = 4n * bsize + allocated(Buffer.byteLength(data.binding.datasetId))
  for (const entry of [...data.bases, ...data.wal]) {
    required += bsize + allocated(payloadSize(entry)) + allocated(Buffer.byteLength(entry.manifest))
    if ('input' in entry) required += allocated(Buffer.byteLength(receiptBytes(entry)))
  }
  const available = bsize * bavail
  check(available >= required, 'SPACE')
  return { requiredBytes: required.toString(), availableBytes: available.toString() }
}

async function readPayload(entry, remote, consume) {
  let remaining = payloadSize(entry)
  for (const hash of entry.blocks) {
    const size = Math.min(remaining, blockBytes)
    const bytes = await download(remote, blockName(hash), hash, size)
    check(bytes.length === size, 'REMOTE_SIZE')
    await consume(bytes)
    remaining -= size
  }
}

async function verifyPayload(entry, remote, expected) {
  const full = createHash('sha256')
  await readPayload(entry, remote, (bytes) => full.update(bytes))
  check(full.digest('hex') === expected, 'REMOTE_MISMATCH')
}

function entryManifest(entry, cfg) {
  const m = parseArchiveManifest(entry.manifest, cfg.datasetId, entry.id + '.json')
  check(m.epoch === cfg.epoch && m.keyRef === cfg.keyRef, 'SOURCE_MISMATCH')
  if ('date' in entry) {
    check(m.format === 'CLINICFLOW-BASE-1' && !m.source && clinicDate(m.at) === entry.date, 'WRONG_GENERATION')
  } else {
    check(m.format === 'CLINICFLOW-WAL-1' && m.source === entry.name, 'WAL_MISMATCH')
  }
  return m
}

// An independent check after loss of the source. No upload, staging, private key or PostgreSQL required.
export async function verifyRange(cfg, remote, id, required) {
  check(required !== undefined, 'INVALID_WAL_RANGE')
  const { data, range } = await readSnapshot(cfg, remote, id, required)
  let verified = 0n
  for (const entry of [...data.bases, ...data.wal]) {
    const m = entryManifest(entry, cfg)
    await verifyPayload(entry, remote, m.sha256)
    verified += BigInt(m.size)
  }
  return {
    status: 'CIPHERTEXT_RANGE_VERIFIED',
    snapshot: id,
    dates: data.bases.map((entry) => entry.date),
    ...range,
    verifiedBytes: verified.toString()
  }
}

async function recover(folder, entry, remote) {
  await mkdir(folder, { mode: 0o700 })
  const fd = await open(join(folder, entry.id + '.enc'), 'wx', 0o600)
  try {
    await readPayload(entry, remote, (bytes) => fd.writeFile(bytes))
    await fd.sync()
  } finally {
    await fd.close()
  }
  await writeFile(join(folder, entry.id + '.json'), entry.manifest, privateFile)
  if ('input' in entry) await writeFile(join(folder, 'receipt.json'), receiptBytes(entry), privateFile)
}

// The fingerprint must come from the operator's independent receipt. Fetch never decrypts or starts PostgreSQL.
async function prepareRecovery(cfg, remote, id, destination, capacity, required) {
  const sink = await isolatedDirectory(path.parse(destination))
  if (cfg.target) {
    const origin = await realpath(cfg.target).catch((e) => {
      if (e.code !== 'ENOENT') throw e
    })
    if (origin) check(!within(origin, sink) && !within(sink, origin), 'UNSAFE_DIRECTORY')
  }
  const { data, range } = await readSnapshot(cfg, remote, id, required)
  for (const entry of [...data.bases, ...data.wal]) entryManifest(entry, cfg)
  const space = recoverySpace(data, await capacity(sink, { bigint: true }))
  return { data, range, sink, space }
}

export async function checkSpace(cfg, remote, id, destination, required) {
  const { space, range } = await prepareRecovery(cfg, remote, id, destination, statfs, required)
  return { status: 'CIPHERTEXT_SPACE_OK', snapshot: id, ...range, ...space }
}

export async function fetchSnapshot(cfg, remote, id, destination, capacity = statfs, required) {
  const { data, range, sink } = await prepareRecovery(cfg, remote, id, destination, capacity, required)
  const stage = await mkdtemp(join(sink, 'received-'))
  const owner = await lstat(stage, { bigint: true })
  const root = join(stage, '.partial')
  try {
    await mkdir(root, { mode: 0o700 })
    for (const name of [daily(cfg), walRoot(cfg)]) await mkdir(join(root, name), { mode: 0o700 })
    const bases = join(root, daily(cfg))
    const segments = join(root, walRoot(cfg))
    for (const entry of data.bases) await recover(join(bases, entry.date), entry, remote)
    for (const entry of data.wal) await recover(join(segments, entry.name), entry, remote)

    // Read back once after the last download. Compare with the pinned index, not just the files beside each other.
    for (const entry of data.bases) {
      const { m } = await base(join(bases, entry.date), entry.date, cfg)
      check(JSON.stringify(m) === entry.manifest, 'GENERATION_CHANGED')
    }
    for (const entry of data.wal) {
      checkWalEntry(entry, await readSegment(join(segments, entry.name), cfg, entry.name))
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

async function main([mode, config, id, ...args]) {
  const receiving = ['--fetch', '--check-space'].includes(mode)
  const destination = receiving ? args.shift() : undefined
  check(
    (mode === '--push' && id === undefined && !args.length) ||
      (mode === '--append-wal' && id && !args.length) ||
      (mode === '--verify-range' && id && args.length === 2) ||
      (receiving && id && destination && [0, 2].includes(args.length)),
    'CONFIG_REQUIRED'
  )
  const required = args.length ? { first: args[0], last: args[1] } : undefined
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
  if (mode === '--push') return pushSnapshot(cfg, remote)
  if (mode === '--append-wal') return appendWal(cfg, remote, id)
  if (mode === '--verify-range') return verifyRange(cfg, remote, id, required)
  if (mode === '--check-space') return checkSpace(cfg, remote, id, destination, required)
  return fetchSnapshot(cfg, remote, id, destination, statfs, required)
}

if (import.meta.main) {
  main(process.argv.slice(2))
    .then((result) => console.info(JSON.stringify(result)))
    .catch((error) => {
      const known = [
        'CONFIG_REQUIRED',
        'SPACE',
        'INVALID_SNAPSHOT',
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
        'INVALID_WAL_RANGE',
        'WAL_RANGE_MISSING',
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
        JSON.stringify({
          status: 'FAILED',
          code: error.code === 'ENOSPC' ? 'SPACE' : known.includes(error.message) ? error.message : 'TRANSFER_FAILED'
        })
      )
      process.exitCode = 1
    })
}
