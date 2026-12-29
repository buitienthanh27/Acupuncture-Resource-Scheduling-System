import { readFile, statfs, appendFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { channels, diskStatus, monitor, notice, type Sample, type Signal } from '../../../domain/identity/operations.js'
import { OperationalStatusReader } from './status.js'

export async function measureTarget(path: string, dataset: string, requiredBytes: number | null) {
  try {
    if ((await readFile(join(path, 'dataset.id'), 'utf8')).trim() !== dataset) throw new Error('Unbound target')
    const stats = await statfs(path, { bigint: true })
    const available = stats.bavail * stats.bsize
    return {
      missing: false,
      requiredBytes,
      freeBytes: available >= 0n && available <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(available) : null
    }
  } catch {
    return { missing: true, requiredBytes, freeBytes: null }
  }
}
const ms = z.int().nonnegative()
const stamp = z.object({
  id: z.uuid().optional(),
  datasetId: z.uuid(),
  epoch: z.uuid(),
  completedAt: ms,
  size: ms.positive(),
  verifiedAt: ms.nullable(),
  uploaded: z.boolean(),
  catchUp: z.boolean()
})
const archive = z.object({
  datasetId: z.uuid(),
  epoch: z.uuid(),
  asOf: ms,
  walAt: ms.nullable(),
  requiredBytes: ms.positive().nullable(),
  failed: z.boolean(),
  generations: z.array(stamp)
})
export async function measureBackups(dir: string, target: string, datasetId: string, epoch: string, now: number) {
  const out: Pick<Sample, 'backup' | 'disk' | 'walAt' | 'offsite' | 'generations' | 'wal'> = {
    backup: 'UNKNOWN',
    wal: 'UNKNOWN',
    offsite: 'UNKNOWN',
    generations: [],
    walAt: null,
    disk: { missing: false, freeBytes: null, requiredBytes: null }
  }
  let required: number | null = null
  try {
    const v = archive.parse(JSON.parse(await readFile(join(dir, 'archive.json'), 'utf8')))
    if (
      v.datasetId !== datasetId ||
      v.epoch !== epoch ||
      v.asOf > now ||
      v.generations.some(
        (g) =>
          g.datasetId !== datasetId ||
          g.epoch !== epoch ||
          g.completedAt > v.asOf ||
          (g.verifiedAt !== null && (g.verifiedAt < g.completedAt || g.verifiedAt > v.asOf))
      )
    )
      throw new Error('Unverified inventory')
    const replication = await readFile(join(dir, 'replication.json'), 'utf8')
      .then((raw) =>
        z
          .object({
            provider: z.literal('cloudinary'),
            datasetId: z.uuid(),
            epoch: z.uuid(),
            asOf: ms,
            walAt: ms.nullable(),
            uploaded: z.array(z.uuid()),
            failed: z.boolean()
          })
          .parse(JSON.parse(raw))
      )
      .catch(() => null)
    let watermarkAt = v.asOf,
      transferFailed = false
    if (replication && replication.datasetId === datasetId && replication.epoch === epoch && replication.asOf <= now) {
      const confirmed = new Set(replication.uploaded)
      for (const g of v.generations) if (g.id) g.uploaded = confirmed.has(g.id)
      watermarkAt = replication.asOf
      transferFailed = replication.failed
      v.walAt = replication.walAt
    }
    out.generations = v.generations.sort((a, b) => b.completedAt - a.completedAt).slice(0, 500)
    if (v.walAt !== null && v.walAt <= watermarkAt) {
      out.walAt = v.walAt
      out.wal = transferFailed || now - v.walAt > 15 * 60_000 ? 'DOWN' : 'UP'
    }
    const day = Math.floor((now + 7 * 3600000) / 86400000)
    const latest = out.generations[0]
    if (v.failed || (latest && (!latest.verifiedAt || Math.floor((latest.completedAt + 7 * 3600000) / 86400000) < day)))
      out.backup = 'DOWN'
    else if (latest) out.backup = out.generations.filter((g) => g.verifiedAt !== null).length >= 2 ? 'UP' : 'UNKNOWN'
    if (latest) out.offsite = transferFailed ? 'DOWN' : latest.uploaded ? 'UP' : 'DOWN'
    // Keep the last known size estimate between nightly jobs. Free space is measured on each poll.
    required = v.requiredBytes
  } catch {
    /* Missing or unauthenticated evidence stays unknown. */
  }
  out.disk = await measureTarget(target, datasetId, required)
  if (out.disk.missing) out.backup = 'DOWN'
  return out
}

export async function writeSnapshot(path: string, data: unknown) {
  const file = path + '.' + randomUUID() + '.part'
  await writeFile(file, JSON.stringify(data), { flag: 'wx', mode: 0o600 })
  await rename(file, path)
}
type SnapshotInput = Omit<Sample, 'incidents'>
export async function observe(
  dir: string,
  input: SnapshotInput,
  gb: number | null,
  ack: (code: string, since: number) => Promise<boolean>,
  send: (message: ReturnType<typeof notice>) => Promise<void>
) {
  const { datasetId, epoch, asOf, maintenance } = input
  const previous = await new OperationalStatusReader(dir).read(datasetId, epoch, asOf)
  const incoming: Sample = { ...input, incidents: {} }
  const alerts = []
  for (const channel of channels) {
    const old = previous?.incidents[channel]
    const space = diskStatus(input.disk, gb)
    const signal: Signal =
      channel === 'disk' ? (space === 'OK' ? 'UP' : space === 'UNKNOWN' ? 'UNKNOWN' : 'DOWN') : input[channel]
    const { incident, notify } = monitor(
      channel,
      signal,
      asOf,
      old,
      maintenance,
      !!old?.sent && (await ack(channel, old.since))
    )
    if (incident) incoming.incidents[channel] = incident
    if (notify) alerts.push(notice(channel, asOf, notify))
  }
  if (alerts.length)
    await appendFile(join(dir, 'alerts.ndjson'), alerts.map((x) => JSON.stringify(x) + '\n').join(''), { mode: 0o600 })
  await writeSnapshot(join(dir, 'status.json'), incoming)
  for (const alert of alerts) await send(alert)
  return incoming
}
