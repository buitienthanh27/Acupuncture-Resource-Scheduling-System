import { generateKeyPairSync } from 'node:crypto'
import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { expect, it, vi } from 'vitest'
import { sealArchive, verifyArchive } from '../../src/backend/infrastructure/repositories/identity/archive.js'
import { webDaily } from '../../src/backend/infrastructure/repositories/identity/web-daily.js'
import { fixture } from './catalog-fixture.js'

it('LAN-05-S7 keeps the new Vietnam day when cron finds catch-up busy across midnight', async () => {
  const db = fixture(2)
  const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 3072 })
  const pub = publicKey.export({ type: 'spki', format: 'pem' }).toString()
  const secret = Buffer.from(privateKey.export({ type: 'pkcs8', format: 'pem' }))
  const target = await mkdtemp(join(tmpdir(), 'cf-rollover-'))
  const root = join(target, 'daily-' + db.epoch)
  const inventory = async () => (await readdir(root)).sort()
  const job = {
    target,
    datasetId: db.dataset,
    epoch: db.epoch,
    requiredBytes: 128,
    verify: (file: string) => verifyArchive(file, db.dataset, secret),
    async createVerifiedBase(stage: string) {
      await sealArchive(
        Readable.from([Buffer.alloc(64)]),
        Promise.resolve(),
        stage,
        pub,
        db.dataset,
        db.epoch,
        'CLINICFLOW-BASE-1'
      )
    }
  }
  const run = (overrides: Partial<typeof job> = {}) =>
    webDaily(db.pool, { retryAtMidnight: true, ...job, ...overrides })
  const time = (utc: string) => vi.setSystemTime(Date.parse('2030-01-' + utc + 'Z'))
  try {
    await db.create()
    await writeFile(join(target, 'dataset.id'), db.dataset)
    vi.useFakeTimers({ toFake: ['Date'] })
    time('01T10:00:00')
    await run()
    time('02T10:00:00')
    await run()
    time('03T16:59:59')
    const createVerifiedBase = vi.fn(async (stage: string) => {
      if (createVerifiedBase.mock.calls.length === 1) time('03T17:00:00')
      await expect(run()).resolves.toEqual({ status: 'BUSY' })
      await job.createVerifiedBase(stage)
    })
    await expect(run({ createVerifiedBase })).resolves.toMatchObject({
      status: 'CREATED',
      keep: [{ date: '2030-01-02' }, { date: '2030-01-04' }]
    })
    expect(await inventory()).toEqual(['2030-01-02', '2030-01-04'])
    await expect(run({ createVerifiedBase })).resolves.toMatchObject({ status: 'CURRENT' })
    expect(createVerifiedBase).toHaveBeenCalledTimes(2)

    // Even the existing CURRENT path can spend midnight verifying large copies.
    time('04T16:59:59')
    const verify = vi.fn(job.verify).mockImplementationOnce(async (file) => {
      const proof = await job.verify(file)
      time('04T17:00:00')
      await expect(run()).resolves.toEqual({ status: 'BUSY' })
      return proof
    })
    await expect(run({ verify })).resolves.toMatchObject({ status: 'CREATED' })
    const pair = ['2030-01-04', '2030-01-05']
    expect(await inventory()).toEqual(pair)

    // A second change, rollback, loss of the bound source or a verifier error must never loop.
    time('06T16:59:59')
    const unstable = vi.fn(async (stage: string) => {
      await job.createVerifiedBase(stage)
      time(unstable.mock.calls.length === 1 ? '06T17:00:00' : '07T17:00:00')
    })
    await expect(run({ createVerifiedBase: unstable })).rejects.toThrow('DAY_CHANGED')
    expect(unstable).toHaveBeenCalledTimes(2)
    const backwards = vi.fn(async (stage: string) => {
      await job.createVerifiedBase(stage)
      time('06T16:59:59')
    })
    await expect(run({ createVerifiedBase: backwards })).rejects.toThrow('CLOCK_ROLLBACK')
    expect(backwards).toHaveBeenCalledTimes(1)
    const broken = vi.fn(async () => {
      throw Error('DAY_CHANGED')
    })
    await expect(run({ verify: broken })).rejects.toThrow('DAY_CHANGED')
    expect(broken).toHaveBeenCalledTimes(1)
    const sourceLost = vi.fn(async (stage: string) => {
      await job.createVerifiedBase(stage)
      time('06T17:00:00')
      await db.pool.query('UPDATE clinic_operational_state SET recovery_review_required = TRUE WHERE id = 1')
    })
    await expect(run({ createVerifiedBase: sourceLost })).rejects.toThrow('SOURCE_CHANGED')
    expect(sourceLost).toHaveBeenCalledTimes(1)
    expect(await inventory()).toEqual(pair)
  } finally {
    vi.useRealTimers()
    secret.fill(0)
    await db.close()
    await rm(target, { recursive: true })
  }
}, 20000)
