import { dailyBase } from '../../src/backend/infrastructure/repositories/identity/daily.js'
import { expect, it, vi } from 'vitest'
import { generateKeyPairSync, randomUUID } from 'node:crypto'
import { mkdtemp, readdir, readFile, writeFile, unlink, rmdir } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { Readable } from 'node:stream'
import {
  sealArchive,
  verifyArchive,
  inspectArchive
} from '../../src/backend/infrastructure/repositories/identity/archive.js'
import {
  measureBackups,
  measureTarget,
  observe
} from '../../src/backend/infrastructure/repositories/identity/monitor.js'
it('OPS-04/09 keeps both encrypted generations, refuses wrong dataset, damaged, incomplete and locked evidence', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'clinic-archive-'))
  try {
    const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 3072 })
    const pem = publicKey.export({ type: 'spki', format: 'pem' }).toString()
    const secret = Buffer.from(privateKey.export({ type: 'pkcs8', format: 'pem' }))
    const dataset = randomUUID(),
      epoch = randomUUID()
    const stream = () => Readable.from([Buffer.from('PGDMP'), Buffer.from('ARCHIVE_TEST_DATA')])
    const file = await sealArchive(stream(), Promise.resolve(), dir, pem, dataset, epoch)
    const second = await sealArchive(stream(), Promise.resolve(), dir, pem, dataset, epoch)
    await expect(sealArchive(stream(), Promise.reject(new Error('failure')), dir, pem, dataset, epoch)).rejects.toThrow(
      'DUMP_FAILED'
    )
    expect((await readdir(dir)).filter((n) => n.endsWith('.json'))).toHaveLength(2)
    await expect(verifyArchive(file, dataset, secret)).resolves.toHaveProperty('id')
    await expect(verifyArchive(second, dataset, secret)).resolves.toHaveProperty('id')
    await expect(verifyArchive(file, dataset, Buffer.alloc(0))).rejects.toThrow()
    await expect(inspectArchive(file, randomUUID())).rejects.toThrow('SOURCE_MISMATCH')
    const { path } = await inspectArchive(file, dataset)
    expect((await readFile(path)).includes('ARCHIVE_TEST_DATA')).toBe(false)
    await writeFile(path, 'bad')
    await expect(verifyArchive(file, dataset, secret)).rejects.toThrow('ARCHIVE_DAMAGED')
    await expect(verifyArchive(second, dataset, secret)).resolves.toHaveProperty('id')
    secret.fill(0)
  } finally {
    for (const f of await readdir(dir)) await unlink(join(dir, f))
    await rmdir(dir)
  }
}, 20000)
it('OPS-03/10 records a local alert while the desk is closed, even during maintenance', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'clinic-incident-'))
  try {
    const datasetId = randomUUID(),
      epoch = randomUUID(),
      now = Date.now()
    expect((await measureTarget(dir, datasetId, 42)).missing).toBe(true)
    await writeFile(join(dir, 'dataset.id'), datasetId)
    expect((await measureTarget(dir, datasetId, 42)).freeBytes).toBeGreaterThan(0)
    const box: string[] = []
    await observe(
      dir,
      {
        datasetId,
        epoch,
        asOf: now,
        app: 'DOWN',
        postgres: 'UP',
        backup: 'DOWN',
        offsite: 'UNKNOWN',
        wal: 'UNKNOWN',
        walAt: null,
        disk: { missing: false, freeBytes: 25e9, requiredBytes: 30e9 },
        generations: [],
        maintenance: { start: now - 1, end: now + 60000 }
      },
      20,
      async () => false,
      async (note) => {
        box.push(note.title)
      }
    )
    expect(box).toHaveLength(2)
    expect(await readFile(join(dir, 'alerts.ndjson'), 'utf8')).toContain('Ổ sao lưu')
    expect(JSON.parse(await readFile(join(dir, 'status.json'), 'utf8')).incidents.disk.sent).toBe(1)
  } finally {
    for (const f of await readdir(dir)) await unlink(join(dir, f))
    await rmdir(dir)
  }
})

it('OPS-04/09 verifies published base archives, catches up once per local day and fails closed on a lost target', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'clinic-daily-'))
  const { publicKey } = generateKeyPairSync('rsa', { modulusLength: 3072 })
  const publicPem = publicKey.export({ type: 'spki', format: 'pem' }).toString()
  const datasetId = randomUUID(),
    epoch = randomUUID()
  const job = { datasetId, epoch, target: dir, directory: dir, estimate: 512 }
  const generate = vi.fn(() =>
    sealArchive(
      Readable.from([Buffer.alloc(512)]),
      Promise.resolve(),
      dir,
      publicPem,
      datasetId,
      epoch,
      'CLINICFLOW-BASE-1'
    )
  )
  const inventory = async () => JSON.parse(await readFile(join(dir, 'archive.json'), 'utf8'))
  try {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2031-01-02T23:59:59+07:00'))
    await writeFile(join(dir, 'dataset.id'), datasetId)
    await writeFile(join(dir, 'unfinished.enc.part'), '')
    await dailyBase(job, generate)
    vi.setSystemTime(new Date('2031-01-03T00:00:05+07:00'))
    await dailyBase(job, generate)
    await dailyBase(job, generate)
    expect(generate).toHaveBeenCalledTimes(2)
    expect((await inventory()).generations.map((g: { catchUp: boolean }) => g.catchUp)).toEqual([false, true])
    const now = Date.now() + 120000
    const uploaded = (await inventory()).generations.map((g: { id: string }) => g.id)
    const receipt = { provider: 'cloudinary', datasetId, epoch, asOf: now, walAt: now - 1000, uploaded, failed: false }
    const evidence = (r: typeof receipt) => writeFile(join(dir, 'replication.json'), JSON.stringify(r))
    await evidence(receipt)
    const healthy = await measureBackups(dir, dir, datasetId, epoch, now)
    expect(healthy).toMatchObject({ wal: 'UP', offsite: 'UP', disk: { requiredBytes: 512 } })
    await evidence({ ...receipt, failed: true })
    expect(await measureBackups(dir, dir, datasetId, epoch, now)).toMatchObject({ wal: 'DOWN', offsite: 'DOWN' })
    await evidence({ ...receipt, epoch: randomUUID() })
    expect(await measureBackups(dir, dir, datasetId, epoch, now)).toMatchObject({ wal: 'UNKNOWN', offsite: 'DOWN' })
    vi.setSystemTime(new Date('2031-01-04T00:00:05+07:00'))
    await expect(dailyBase({ ...job, estimate: Number.MAX_SAFE_INTEGER }, generate)).rejects.toThrow('SPACE')
    expect(generate).toHaveBeenCalledTimes(2)
    await unlink(join(dir, 'dataset.id'))
    await expect(dailyBase(job, generate)).rejects.toThrow('TARGET')
    expect((await inventory()).failed).toBe(true)
    expect((await readdir(dir)).filter((name) => name.endsWith('.enc'))).toHaveLength(2)
  } finally {
    vi.useRealTimers()
    for (const f of await readdir(dir)) await unlink(join(dir, f))
    await rmdir(dir)
  }
}, 30000)
