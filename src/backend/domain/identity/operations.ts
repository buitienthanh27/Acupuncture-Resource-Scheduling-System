export const minute = 60_000
export const cadence = 30_000
export type Signal = 'UP' | 'DOWN' | 'UNKNOWN'
export type Channel = 'app' | 'postgres' | 'backup' | 'wal' | 'offsite' | 'disk'
export type Incident = {
  since: number
  last: number
  firstAlert?: number | undefined
  acknowledged: boolean
  sent: number
}
export type Maintenance = { start: number; end: number }
export interface Disk {
  freeBytes: number | null
  requiredBytes: number | null
  missing: boolean
}
export type Generation = {
  completedAt: number
  verifiedAt: number | null
  size: number
  uploaded: boolean
  catchUp: boolean
}
export type Sample = {
  asOf: number
  datasetId: string
  epoch: string
  disk: Disk
  backup: Signal
  wal: Signal
  offsite: Signal
  walAt: number | null
  generations: Generation[]
  app: Signal
  postgres: Signal
  incidents: Partial<Record<Channel, Incident>>
  maintenance: Maintenance | null
}
export function diskStatus(disk: Disk | null, gb: number | null) {
  if (disk?.missing) return 'MISSING'
  if (!disk || disk.freeBytes === null) return 'UNKNOWN'
  if (disk.requiredBytes !== null && disk.freeBytes < disk.requiredBytes) return 'NO_SPACE'
  if (gb !== null && BigInt(disk.freeBytes) < BigInt(gb) * 1_000_000_000n) return 'LOW'
  if (gb === null || disk.requiredBytes === null) return 'UNKNOWN'
  return 'OK'
}
export function operationalStatus(
  now: number,
  epoch: string,
  gb: number | null,
  version: number,
  sample: Sample | null
) {
  const stale = sample !== null && now - sample.asOf > 2 * cadence
  const valid = sample && !stale && sample.epoch === epoch && sample.asOf <= now ? sample : null
  const state = (s: Signal | undefined) => (valid ? (s ?? 'UNKNOWN') : stale ? 'STALE' : 'UNKNOWN')
  const disk = valid?.disk ?? null
  return {
    now,
    epoch,
    minimumFreeGB: gb,
    version,
    observedAt: sample?.asOf ?? null,
    stale,
    disk,
    space: stale ? 'STALE' : diskStatus(disk, gb),
    app: state(valid?.app),
    postgres: state(valid?.postgres),
    wal: state(valid?.wal),
    offsite: state(valid?.offsite),
    backup: state(valid?.backup),
    walAt: valid?.walAt ?? null,
    maintenance: valid?.maintenance ?? null,
    incidents: valid?.incidents ?? {},
    generations: sample?.generations ?? []
  }
}

export const channels: Channel[] = ['app', 'postgres', 'backup', 'wal', 'offsite', 'disk']
export function notice(channel: Channel, at: number, level: number) {
  const label = {
    app: 'Ứng dụng',
    postgres: 'Cơ sở dữ liệu',
    backup: 'Sao lưu',
    wal: 'Nhật ký phục hồi',
    offsite: 'Lưu trữ ngoài máy',
    disk: 'Ổ sao lưu'
  }[channel]
  return {
    title: 'ClinicFlow · ' + label,
    body: 'Cần kiểm tra tại quầy. ' + new Date(at).toISOString(),
    recipient: level === 3 ? 'BACKUP' : 'ADMIN'
  }
}
// Consecutive failures require uninterrupted sampling. Maintenance only suppresses expected service outages.
export function monitor(
  channel: Channel,
  signal: Signal,
  now: number,
  old: Incident | undefined,
  maintenance: Maintenance | null,
  acknowledge = false
) {
  if (signal === 'UP') return { incident: undefined, notify: 0 }
  const service = channel === 'app' || channel === 'postgres'
  if (signal === 'UNKNOWN') return { incident: old && old.sent ? old : undefined, notify: 0 }
  const prior = old && old.last <= now && (old.sent > 0 || now - old.last <= 2 * cadence) ? old : undefined
  const incident: Incident = {
    ...prior,
    since: prior?.since ?? now,
    last: now,
    sent: prior?.sent ?? 0,
    acknowledged: prior?.acknowledged ?? false
  }
  if (acknowledge && incident.sent) incident.acknowledged = true
  const start = incident.since + (service ? 3 * minute : 0)
  const planned = service && maintenance && maintenance.start <= now && now < maintenance.end
  const first = prior?.firstAlert ?? now
  const level = now < start ? 0 : now >= first + 30 * minute ? 3 : now >= first + 15 * minute ? 2 : 1
  const notify = !planned && !incident.acknowledged && level > incident.sent ? level : 0
  if (notify) {
    incident.sent = notify
    incident.firstAlert = first
  }
  return { incident, notify }
}
