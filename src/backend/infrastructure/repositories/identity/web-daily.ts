import { randomUUID } from 'node:crypto'
import { lstat, mkdir, mkdtemp, open, readdir, realpath, rename, rmdir, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import type { Pool } from 'pg'
import { z } from 'zod'
import { clinicDate } from '../../../domain/shared/clinic-date.js'
import { inspectArchive } from './archive.js'
import { measureTarget } from './monitor.js'

type Job = {
  target: string
  datasetId: string
  epoch: string
  requiredBytes: number
  retryAtMidnight?: boolean
  createVerifiedBase: (staging: string) => Promise<void>
  // Must verify authenticated decryption, not just a ciphertext checksum.
  verify: (manifest: string) => Promise<{ id: string; format: string; at: number; size: number }>
}

async function directory(path: string) {
  const info = await lstat(path, { bigint: true })
  if (!info.isDirectory()) throw Error('UNSAFE_DIRECTORY')
  return info
}

async function sync(path: string, folder = false) {
  // A Windows directory handle cannot be fsynced through node:fs.
  if (folder && process.platform === 'win32') return
  const handle = await open(path, folder ? 'r' : 'r+')
  try {
    await handle.sync()
  } finally {
    await handle.close()
  }
}

// Only remove files which the archive writer can create, in our own unpublished stage.
async function discard(stage: string) {
  await directory(stage)
  for (const name of await readdir(stage)) {
    if (!/^[0-9a-f-]{36}\.(json|enc)(\.part)?$/.test(name)) throw Error('UNSAFE_FILE')
    const file = join(stage, name)
    if (!(await lstat(file)).isFile()) throw Error('UNSAFE_FILE')
    await unlink(file)
  }
  await rmdir(stage)
}
// Detect a change between full verification and rotation without rereading
// both multi-GB archives for each retiring generation.
async function identity(file: string) {
  const stat = await lstat(file, { bigint: true })
  if (!stat.isFile()) throw Error('UNSAFE_FILE')
  return [stat.dev, stat.ino, stat.size, stat.mtimeNs, stat.ctimeNs].join(':')
}

async function inspect(folder: string, date: string, job: Job) {
  await directory(folder)
  const names = await readdir(folder)
  const manifest = names.find((name) => /^[0-9a-f-]{36}\.json$/.test(name))
  if (!manifest || names.some((name) => ![manifest, manifest.slice(0, -5) + '.enc', 'PIN'].includes(name)))
    throw Error('INVALID_INVENTORY')
  for (const name of names) if (!(await lstat(join(folder, name))).isFile()) throw Error('UNSAFE_FILE')
  const file = join(folder, manifest)
  const payload = join(folder, manifest.slice(0, -5) + '.enc')
  const before = await Promise.all([identity(file), identity(payload)])
  const unchanged = async () => {
    await directory(folder)
    if ((await identity(file)) !== before[0] || (await identity(payload)) !== before[1])
      throw Error('GENERATION_CHANGED')
  }
  const { m } = await inspectArchive(file, job.datasetId)
  if (m.epoch !== job.epoch || m.format !== 'CLINICFLOW-BASE-1' || clinicDate(m.at) !== date)
    throw Error('WRONG_GENERATION')
  const proof = await job.verify(file)
  if (proof.id !== m.id || proof.at !== m.at || proof.size !== m.size || proof.format !== m.format)
    throw Error('INVALID_PROOF')
  await unchanged()
  return { date, folder, id: m.id, file, pinned: names.includes('PIN'), unchanged }
}

// Separate namespace from OC-06 backups, upgrades, WAL and offsite storage.
// A service start and cron use the same entry point. No backdating missed days.
export async function webDaily(pool: Pool, job: Job) {
  const { datasetId, epoch, requiredBytes } = job
  z.uuid().parse(datasetId)
  z.uuid().parse(epoch)
  if (!Number.isSafeInteger(requiredBytes) || requiredBytes <= 0) throw Error('INVALID_SIZE')
  const client = await pool.connect()
  let dropped = false
  const lost = () => {
    dropped = true
  }
  client.on('error', lost)
  try {
    const lock = await client.query('SELECT pg_try_advisory_lock(hashtextextended($1,0)) AS acquired', [datasetId])
    if (!lock.rows[0].acquired) return { status: 'BUSY' } as const
    const check = async () => {
      if (dropped) throw Error('LOCK_LOST')
      const source = await client.query(
        'SELECT 1 FROM clinic_operational_state WHERE id=1 AND dataset_id=$1 AND recovery_epoch=$2 AND NOT recovery_review_required',
        [datasetId, epoch]
      )
      if (dropped) throw Error('LOCK_LOST')
      if (source.rowCount !== 1) throw Error('SOURCE_CHANGED')
    }
    await check()
    const target = await realpath(job.target)
    const space = await measureTarget(target, datasetId, requiredBytes)
    if (space.missing || space.freeBytes === null) throw Error('TARGET')
    const root = join(target, 'daily-' + epoch)
    await mkdir(root, { recursive: true, mode: 0o700 })
    const initial = await directory(root)
    const checkBoundTarget = async () => {
      const now = await directory(root)
      if (now.dev !== initial.dev || now.ino !== initial.ino || (await realpath(job.target)) !== target)
        throw Error('TARGET')
      const latest = await measureTarget(target, datasetId, requiredBytes)
      if (latest.missing || latest.freeBytes === null) throw Error('TARGET')
      await check()
      return latest.freeBytes
    }
    const publish = (date: string) => publishDay(job, target, root, date, checkBoundTarget)
    try {
      return await publish(clinicDate(Date.now()))
    } catch (error) {
      // Cron may already have returned BUSY. Keep the same session lock and original target for one fresh attempt.
      if (!job.retryAtMidnight || !(error instanceof Midnight)) throw error
      await checkBoundTarget()
      return await publish(error.date)
    }
  } finally {
    client.off('error', lost)
    // Dedicated connection, also releases the session lock after any exception.
    client.release(true)
  }
}

class Midnight extends Error {
  constructor(readonly date: string) {
    super('DAY_CHANGED')
  }
}

async function publishDay(
  job: Job,
  target: string,
  root: string,
  date: string,
  checkBoundTarget: () => Promise<number>
) {
  const recheck = async () => {
    const freeBytes = await checkBoundTarget()
    const today = clinicDate(Date.now())
    if (today < date) throw Error('CLOCK_ROLLBACK')
    if (today > date) throw new Midnight(today)
    return freeBytes
  }
  const entries = []
  const inventory = (await readdir(root)).sort()
  // A crashed writer may leave unowned files. Alert without deleting or counting them.
  const pendingCleanup = inventory.some((name) => /^\.(partial|retired)-/.test(name))
  for (const day of inventory) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) continue
    if (day > date) throw Error('CLOCK_ROLLBACK')
    entries.push(await inspect(join(root, day), day, job))
  }
  const current = entries.some((entry) => entry.date === date)
  if (!current) {
    if ((await recheck()) < job.requiredBytes) throw Error('SPACE')
    const stage = await mkdtemp(join(root, '.partial-'))
    const folder = join(root, date)
    const original = await directory(stage)
    try {
      await job.createVerifiedBase(stage)
      await recheck()
      const verified = await inspect(stage, date, job)
      await sync(join(stage, verified.id + '.enc'))
      await sync(verified.file)
      await sync(stage, true)
      // An older survivor may have been damaged during a long base backup.
      const previous = entries.at(-1)
      if (previous && (await inspect(previous.folder, previous.date, job)).id !== previous.id)
        throw Error('WRONG_GENERATION')
      await recheck()
      // Revalidating the previous generation may outlast the first check of this stage.
      await verified.unchanged()
      await rename(stage, folder)
    } catch (error) {
      const currentStage = await directory(stage)
      if (currentStage.dev === original.dev && currentStage.ino === original.ino) await discard(stage)
      throw error
    }
    entries.push(await inspect(folder, date, job))
  }
  // A failed directory flush must stop rotation, including a retry after a crash.
  await sync(root, true)
  await sync(target, true)
  await recheck()
  const survivors = entries.slice(-2)
  const confirmPair = () => Promise.all(survivors.map((entry) => entry.unchanged()))
  await confirmPair()
  for (const old of entries.slice(0, -2)) {
    if (old.pinned) continue
    const fresh = await inspect(old.folder, old.date, job)
    if (fresh.pinned || fresh.id !== old.id) continue
    await recheck()
    if ((await readdir(old.folder)).includes('PIN')) continue
    // Withdraw the entire pair first. Interrupted cleanup cannot expose half a generation.
    const retired = join(root, '.retired-' + randomUUID())
    await confirmPair()
    await rename(old.folder, retired)
    await unlink(join(retired, old.id + '.json'))
    await unlink(join(retired, old.id + '.enc'))
    await rmdir(retired)
  }
  await recheck()
  const keep = survivors.map(({ date, folder, id, file, pinned }) => ({ date, folder, id, file, pinned }))
  return { status: current ? 'CURRENT' : 'CREATED', insufficient: keep.length < 2, pendingCleanup, keep } as const
}
