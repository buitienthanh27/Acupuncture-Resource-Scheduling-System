import { it, expect } from 'vitest'
import { randomUUID } from 'node:crypto'
import { mkdtemp, writeFile, unlink, rmdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  diskStatus,
  minute,
  monitor,
  notice,
  operationalStatus,
  type Incident
} from '../../src/backend/domain/identity/operations.js'
import { OperationalStatusReader } from '../../src/backend/infrastructure/repositories/identity/status.js'

it('OPS-10 checks the next generation independently from a decimal GB limit', () => {
  const disk = { freeBytes: 20e9, requiredBytes: 19e9, missing: false }
  expect(diskStatus(disk, 20)).toBe('OK')
  expect(diskStatus({ ...disk, freeBytes: 20e9 - 1 }, 20)).toBe('LOW')
  expect(diskStatus({ ...disk, freeBytes: 25e9, requiredBytes: 30e9 }, 20)).toBe('NO_SPACE')
  expect(diskStatus({ ...disk, requiredBytes: null }, 20)).toBe('UNKNOWN')
  expect(diskStatus({ ...disk, missing: true }, 20)).toBe('MISSING')
  expect(diskStatus(disk, null)).toBe('UNKNOWN')
})

it('OPS-03/06 resets after recovery, alerts after 180 seconds then +15 and +30 min, stops only reminders on acknowledgement', () => {
  let current: Incident | undefined
  const mailbox = []
  for (let tick = 0; tick <= 68; tick++) {
    const now = tick * 30000
    const { incident, notify } = monitor('app', tick === 1 ? 'UP' : 'DOWN', now, current, null)
    current = incident
    if (notify) mailbox.push([tick, notice('app', now, notify).recipient])
  }
  expect(mailbox).toEqual([
    [8, 'ADMIN'],
    [38, 'ADMIN'],
    [68, 'BACKUP']
  ])
  expect(monitor('app', 'DOWN', 35 * minute, current, null, true).incident?.acknowledged).toBe(true)
  expect(monitor('app', 'UP', 36 * minute, current, null).incident).toBeUndefined()
  const acknowledged = monitor('backup', 'DOWN', 0, undefined, null).incident
  const ack = monitor('backup', 'DOWN', minute, acknowledged, null, true).incident
  expect(monitor('backup', 'DOWN', 20 * minute, ack, null)).toMatchObject({
    incident: { acknowledged: true },
    notify: 0
  })
})
it('OPS-06 maintenance expires, backup and WAL still alert, no immediate escalation', () => {
  const maintenance = { start: 0, end: 40 * minute }
  let c: Incident | undefined
  for (let t = 0; t < 40 * minute; t += 30000) {
    const r = monitor('postgres', 'DOWN', t, c, maintenance)
    expect(r.notify).toBe(0)
    c = r.incident
  }
  expect(monitor('postgres', 'DOWN', maintenance.end, c, maintenance).notify).toBe(1)
  expect(monitor('backup', 'DOWN', 100, undefined, maintenance).notify).toBe(1)
  expect(monitor('wal', 'DOWN', 100, undefined, maintenance).notify).toBe(1)
})
it('OPS-03 status reader rejects mismatched data, future and malformed samples and strips private fields', async () => {
  const dataset = randomUUID(),
    epoch = randomUUID(),
    now = Date.now()
  const folder = await mkdtemp(join(tmpdir(), 'clinic-status-'))
  const reader = new OperationalStatusReader(folder),
    file = join(folder, 'status.json')
  const read = () => reader.read(dataset, epoch, now)
  expect(await read()).toBeNull()
  try {
    await writeFile(file, '{')
    expect(await read()).toBeNull()
    const sample = {
      asOf: now,
      datasetId: dataset,
      epoch,
      disk: { freeBytes: 1, requiredBytes: 2, missing: false, path: 'SECRET' },
      app: 'UP',
      postgres: 'UP',
      backup: 'DOWN',
      offsite: 'UNKNOWN',
      wal: 'UNKNOWN',
      walAt: null,
      maintenance: null,
      generations: [],
      incidents: {},
      patient: 'SECRET'
    }
    await writeFile(file, JSON.stringify(sample))
    expect(await reader.read(randomUUID(), epoch, now)).toBeNull()
    expect(await reader.read(dataset, randomUUID(), now)).toBeNull()
    expect(await reader.read(dataset, epoch, now - 1)).toBeNull()
    const data = await read()
    expect(data?.app).toBe('UP')
    expect(JSON.stringify(data)).not.toContain('SECRET')
    expect(operationalStatus(now + 61000, epoch, 1, 2, data)).toMatchObject({
      stale: true,
      space: 'STALE',
      app: 'STALE',
      disk: null
    })
  } finally {
    await unlink(file)
    await rmdir(folder)
  }
})

it('OPS-05 fails closed on a corrupt marker and retains a valid start time across restarts', async () => {
  const { pendingRestore } = await import('../../src/backend/infrastructure/repositories/identity/recovery.js')
  const folder = await mkdtemp(join(tmpdir(), 'clinic-restore-')),
    file = join(folder, 'restore.json')
  try {
    expect(await pendingRestore(folder)).toBeNull()
    await writeFile(file, '{}')
    await expect(pendingRestore(folder)).rejects.toThrow('Invalid restore ledger')
    const item = { datasetId: randomUUID(), epoch: randomUUID(), startedAt: Date.now(), point: Date.now() - 2000 }
    await writeFile(file, JSON.stringify(item))
    expect(await pendingRestore(folder)).toEqual(item)
    expect(await pendingRestore(folder)).toEqual(item)
  } finally {
    await unlink(file)
    await rmdir(folder)
  }
})
