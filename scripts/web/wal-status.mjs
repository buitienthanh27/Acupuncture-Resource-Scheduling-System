// Operator-only snapshot. Does not connect to SQL, perform a backup or acknowledge any WAL.
import { lstat, readdir, statfs } from 'node:fs/promises'
import { join } from 'node:path'
import { isolatedDirectory } from './backup-paths.mjs'
import { walName, walSource, walOverhead } from './wal.mjs'

function ageLimit(value) {
  if (!/^[1-9][0-9]*$/.test(String(value)) || !Number.isSafeInteger(Number(value) * 1000)) {
    throw Error('INVALID_AGE')
  }
  return Number(value)
}

async function queue(folder, names, directory) {
  let count = 0
  let oldest = 0
  for (const name of names) {
    const item = await lstat(join(folder, name)).catch((error) => {
      // PostgreSQL can finish a segment or publish a pending folder during the scan.
      if (error.code !== 'ENOENT') throw error
    })
    if (!item) continue
    if (!(directory ? item.isDirectory() : item.isFile())) throw Error('INVALID_QUEUE')
    const age = Date.now() - item.mtimeMs
    if (age < -1000) throw Error('CLOCK_ROLLBACK')
    oldest = Math.max(oldest, age)
    count++
  }
  return { count, oldestSeconds: count ? Math.floor(oldest / 1000) : null }
}

async function volume(path, capacity) {
  const { bsize, bavail } = await capacity(path, { bigint: true })
  if (bsize <= 0n || bavail < 0n) throw Error('SPACE')
  return bsize * bavail
}

export async function sampleWal({ data, root, segmentBytes }, limit, capacity = statfs) {
  const maxSeconds = ageLimit(limit)
  const wal = join(data, 'pg_wal')
  const status = join(wal, 'archive_status')
  for (const folder of [wal, status]) if (!(await lstat(folder)).isDirectory()) throw Error('INVALID_QUEUE')
  await isolatedDirectory(root)
  const ready = (await readdir(status)).filter((name) => name.endsWith('.ready'))
  for (const name of ready) walName.parse(name.slice(0, -6))
  const waiting = await queue(status, ready, false)
  const archived = await readdir(root, { withFileTypes: true })
  const pending = await queue(
    root,
    archived.filter((f) => f.name.startsWith('.pending-')).map((f) => f.name),
    true
  )
  const published = archived.filter((f) => f.isDirectory() && /^[0-9A-F]{24}$/.test(f.name)).length
  const dataFree = await volume(data, capacity)
  const targetFree = await volume(root, capacity)
  const shared = (await lstat(data, { bigint: true })).dev === (await lstat(root, { bigint: true })).dev
  const alerts = []
  if (!published) alerts.push('NO_SEGMENTS')
  if (waiting.oldestSeconds >= maxSeconds) alerts.push('ARCHIVE_DELAY')
  if (pending.oldestSeconds >= maxSeconds) alerts.push('UNPUBLISHED')
  const bytes = BigInt(segmentBytes)
  if (dataFree < bytes) alerts.push('PGDATA_SPACE')
  if (targetFree < bytes + walOverhead) alerts.push('ARCHIVE_SPACE')
  if (shared && (dataFree < 2n * bytes + walOverhead || targetFree < 2n * bytes + walOverhead))
    alerts.push('SHARED_SPACE')
  return {
    status: alerts.length ? 'ATTENTION' : 'OBSERVED',
    alerts,
    maxSeconds,
    waiting,
    pending,
    published,
    disk: { shared, dataFreeBytes: dataFree.toString(), archiveFreeBytes: targetFree.toString(), segmentBytes }
  }
}

async function main([settings, limit, ...extra]) {
  if (extra.length || !settings) throw Error('CONFIG_REQUIRED')
  const maxSeconds = ageLimit(limit)
  const { root, data, control } = await walSource(settings)
  const segmentBytes = Number(/^Bytes per WAL segment:\s+([0-9]+)\s*$/m.exec(control)?.[1])
  if (segmentBytes < 2 ** 20 || segmentBytes > 2 ** 30 || !Number.isInteger(Math.log2(segmentBytes)))
    throw Error('WAL_SIZE')
  return sampleWal({ root, data, segmentBytes }, maxSeconds)
}

if (import.meta.main) {
  main(process.argv.slice(2))
    .then((result) => {
      console.log(JSON.stringify(result))
      if (result.alerts.length) process.exitCode = 2
    })
    .catch((error) => {
      const known = [
        'CONFIG_REQUIRED',
        'INVALID_AGE',
        'INVALID_QUEUE',
        'CLOCK_ROLLBACK',
        'SPACE',
        'WAL_SIZE',
        'CLUSTER_MISMATCH',
        'DATASET_MISMATCH',
        'KEY_MISMATCH',
        'UNSAFE_DIRECTORY',
        'UNSAFE_FILE'
      ]
      console.error(
        JSON.stringify({
          status: 'FAILED',
          code: known.includes(error.message) ? error.message : 'WAL_STATUS_UNAVAILABLE'
        })
      )
      process.exitCode = 1
    })
}
