import { it, expect, vi } from 'vitest'
import { generateKeyPairSync, randomUUID } from 'node:crypto'
import { mkdir, mkdtemp, writeFile, readFile, readdir, rm, unlink, rmdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import type { Pool } from 'pg'
import { webDaily } from '../../src/backend/infrastructure/repositories/identity/web-daily.js'
import { sealArchive, verifyArchive } from '../../src/backend/infrastructure/repositories/identity/archive.js'

it('LAN-05-S6/S7 switches at 17:00 UTC, rejects unproven or broken generations and leaves pins and WAL alone', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'cf-web-daily-'))
  const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 3072 })
  const publicPem = publicKey.export({ type: 'spki', format: 'pem' }).toString()
  const secret = Buffer.from(privateKey.export({ type: 'pkcs8', format: 'pem' }))
  const datasetId = randomUUID(),
    epoch = randomUUID()
  const release = vi.fn()
  let sourceOk = true
  const pool = {
    connect: async () => ({
      on: vi.fn(),
      off: vi.fn(),
      release,
      query: async () => ({ rows: [{ acquired: true }], rowCount: sourceOk ? 1 : 0 })
    })
  } as unknown as Pool
  const root = join(dir, 'daily-' + epoch)
  const published = async () => (await readdir(root)).filter((n) => /^20/.test(n)).sort()
  const job = {
    target: dir,
    datasetId,
    epoch,
    requiredBytes: 100,
    verify: (file: string) => verifyArchive(file, datasetId, secret),
    async createVerifiedBase(stage: string) {
      await sealArchive(
        Readable.from([Buffer.alloc(128)]),
        Promise.resolve(),
        stage,
        publicPem,
        datasetId,
        epoch,
        'CLINICFLOW-BASE-1'
      )
    }
  }
  try {
    await writeFile(join(dir, 'dataset.id'), datasetId)
    await writeFile(join(dir, 'test.wal'), 'keep')
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(Date.parse('2030-01-01T16:59:59Z'))
    await expect(webDaily(pool, job)).resolves.toMatchObject({ status: 'CREATED', insufficient: true })
    const pin = join(root, '2030-01-01', 'PIN')
    await writeFile(pin, 'keep')
    vi.setSystemTime(Date.parse('2030-01-01T17:00:00Z'))
    await expect(webDaily(pool, job)).resolves.toMatchObject({ status: 'CREATED', insufficient: false })
    const old = await published()
    expect(old).toEqual(['2030-01-01', '2030-01-02'])
    vi.setSystemTime(Date.parse('2030-01-05T01:20:00Z'))
    await expect(
      webDaily(pool, {
        ...job,
        verify: async (file) =>
          file.includes('.partial-') ? { ...(await job.verify(file)), id: randomUUID() } : job.verify(file)
      })
    ).rejects.toThrow('INVALID_PROOF')
    await expect(
      webDaily(pool, {
        ...job,
        createVerifiedBase: async (folder) => {
          await job.createVerifiedBase(folder)
          sourceOk = false
        }
      })
    ).rejects.toThrow('SOURCE_CHANGED')
    sourceOk = true
    expect(await published()).toEqual(old)
    await expect(webDaily(pool, job)).resolves.toMatchObject({
      status: 'CREATED',
      keep: [{ date: '2030-01-02' }, { date: '2030-01-05' }]
    })
    expect(await published()).toEqual([...old, '2030-01-05'])
    const orphan = join(root, '.partial-interrupted')
    await mkdir(orphan)
    await writeFile(join(orphan, 'unknown'), 'keep')
    await expect(webDaily(pool, job)).resolves.toMatchObject({
      status: 'CURRENT',
      pendingCleanup: true,
      insufficient: false
    })
    expect(await readFile(join(orphan, 'unknown'), 'utf8')).toBe('keep')
    const latest = join(root, '2030-01-05')
    const enc = (await readdir(latest)).find((n) => n.endsWith('.enc'))!
    await writeFile(join(latest, enc), Buffer.alloc(1))
    await expect(webDaily(pool, job)).rejects.toThrow('ARCHIVE_DAMAGED')
    expect(await published()).toEqual([...old, '2030-01-05'])
    expect(await readFile(pin, 'utf8')).toBe('keep')
    expect(await readFile(join(dir, 'test.wal'), 'utf8')).toBe('keep')
    expect(release).toHaveBeenCalledTimes(7)
  } finally {
    vi.useRealTimers()
    secret.fill(0)
    await rm(dir, { recursive: true })
  }
}, 20000)

it('LAN-05-S6 cannot publish on lock loss, target replacement, midnight or publication conflict', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'cf-daily-faults-'))
  const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 3072 })
  const pub = publicKey.export({ type: 'spki', format: 'pem' }).toString()
  const secret = Buffer.from(privateKey.export({ type: 'pkcs8', format: 'pem' }))
  const datasetId = randomUUID(),
    epoch = randomUUID()
  const root = join(dir, 'daily-' + epoch)
  let disconnect = () => {}
  const release = vi.fn()
  const pool = {
    connect: async () => ({
      on: (_event: string, report: () => void) => {
        disconnect = report
      },
      off: vi.fn(),
      release,
      query: async () => ({ rows: [{ acquired: true }], rowCount: 1 })
    })
  } as unknown as Pool
  const marker = join(dir, 'dataset.id')
  const job = {
    target: dir,
    datasetId,
    epoch,
    requiredBytes: 100,
    verify: (file: string) => verifyArchive(file, datasetId, secret),
    async createVerifiedBase(stage: string) {
      await sealArchive(
        Readable.from([Buffer.alloc(64)]),
        Promise.resolve(),
        stage,
        pub,
        datasetId,
        epoch,
        'CLINICFLOW-BASE-1'
      )
    }
  }
  const next = '2030-01-03'
  const failed = (fault: () => Promise<void> | void) =>
    webDaily(pool, {
      ...job,
      async createVerifiedBase(stage) {
        await job.createVerifiedBase(stage)
        await fault()
      }
    })
  try {
    await writeFile(marker, datasetId)
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(Date.parse('2030-01-01T00:00:00Z'))
    await webDaily(pool, job)
    vi.setSystemTime(Date.parse('2030-01-02T00:00:00Z'))
    await webDaily(pool, job)
    vi.setSystemTime(Date.parse(next + 'T16:59:59Z'))
    await expect(failed(() => disconnect())).rejects.toThrow('LOCK_LOST')
    await expect(failed(() => writeFile(marker, randomUUID()))).rejects.toThrow('TARGET')
    await writeFile(marker, datasetId)
    await expect(
      failed(() => {
        vi.setSystemTime(Date.parse(next + 'T17:00:00Z'))
      })
    ).rejects.toThrow('DAY_CHANGED')
    expect((await readdir(root)).sort()).toEqual(['2030-01-01', '2030-01-02'])
    vi.setSystemTime(Date.parse(next + 'T16:59:59Z'))
    const previous = join(root, '2030-01-02')
    const payload = join(
      previous,
      (await readdir(previous)).find((name) => name.endsWith('.enc'))!
    )
    const original = await readFile(payload)
    await expect(failed(() => writeFile(payload, Buffer.alloc(1)))).rejects.toThrow('ARCHIVE_DAMAGED')
    expect((await readdir(root)).sort()).toEqual(['2030-01-01', '2030-01-02'])
    await writeFile(payload, original)
    // A second read of yesterday's backup can take minutes. Damage today's
    // sealed copy in that window, before the daily folder should exist.
    let stagedPayload = ''
    const publication = webDaily(pool, {
      ...job,
      async verify(file) {
        const proof = await job.verify(file)
        if (file.includes('.partial-')) stagedPayload = file.replace(/\.json$/, '.enc')
        else if (stagedPayload && file.startsWith(previous)) await writeFile(stagedPayload, Buffer.alloc(1))
        return proof
      }
    })
    await expect(publication).rejects.toThrow('GENERATION_CHANGED')
    expect((await readdir(root)).sort()).toEqual(['2030-01-01', '2030-01-02'])
    expect(await readFile(payload)).toEqual(original)
    const conflict = join(root, next)
    await expect(
      failed(async () => {
        await mkdir(conflict)
        await writeFile(join(conflict, 'PIN'), 'keep')
      })
    ).rejects.toThrow()
    expect(await readFile(join(conflict, 'PIN'), 'utf8')).toBe('keep')
    expect((await readdir(root)).sort()).toEqual(['2030-01-01', '2030-01-02', next])
    expect(release).toHaveBeenCalledTimes(8)
    // The newly published copy can take minutes to verify. Damage the other
    // survivor during that interval, after the pre-publication check.
    await unlink(join(conflict, 'PIN'))
    await rmdir(conflict)
    const oldest = join(root, '2030-01-01')
    const inventory = await readdir(oldest)
    await expect(
      webDaily(pool, {
        ...job,
        async verify(file) {
          const proof = await job.verify(file)
          if (file.startsWith(conflict)) await writeFile(payload, Buffer.alloc(1))
          return proof
        }
      })
    ).rejects.toThrow('GENERATION_CHANGED')
    expect(await readdir(oldest)).toEqual(inventory)
    expect((await readdir(root)).sort()).toEqual(['2030-01-01', '2030-01-02', next])
    await writeFile(payload, original)
    await expect(webDaily(pool, job)).resolves.toMatchObject({ status: 'CURRENT', insufficient: false })
    expect((await readdir(root)).sort()).toEqual(['2030-01-02', next])
    expect(release).toHaveBeenCalledWith(true)
  } finally {
    vi.useRealTimers()
    secret.fill(0)
    await rm(dir, { recursive: true })
  }
}, 20000)
