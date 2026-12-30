import { createHash } from 'node:crypto'
import { expect, it, vi } from 'vitest'
import { ClinicalRecordPeriods } from '../../src/backend/application/use-cases/treatments/record-periods.js'
import { RecordExports, type PreparePeriod } from '../../src/backend/application/use-cases/reporting/record-exports.js'
import type { PeriodSource } from '../../src/backend/application/ports/clinical/flow.js'
import type { PeriodDependencies, PeriodFile, PeriodOperation } from '../../src/backend/application/ports/reporting.js'
import type { PeriodContent } from '../../src/backend/application/contracts/reporting.js'
import type { PeriodPolicyVersion } from '../../src/backend/application/contracts/resources.js'
import type { TransactionContext } from '../../src/backend/domain/shared/transaction-context.js'
import { addDays } from '../../src/backend/domain/shared/clinic-date.js'

const key = { patientId: 'patient', courseId: 'course' }
const date = (n: number) => addDays('2026-12-01', n - 1)
const at = (n: number) => Date.parse(date(n) + 'T10:00:00+07:00')
const service = (n: number, i: number) => ({
  ...key,
  id: 'method-' + i,
  kind: 'TREATMENT' as const,
  completedAt: at(n) + i,
  version: 1
})
const policy = { effectiveAt: at(1) - 3600000, days: 7, basis: 'CALENDAR' as const, version: 1 }
const signal = new AbortController().signal
const actor = 'records'
const proof = (out: { exportId: string; sha256: string }) => ({
  exportId: out.exportId,
  sha256: out.sha256,
  proof: 'trusted'
})

function fixture() {
  const days = [1, 2, 2, 4, 5, 6, 7, 8, 9, 14, 16, 17]
  const source: PeriodSource = {
    ...key,
    startedAt: at(1),
    closedOn: null,
    missing: [],
    corrections: [],
    services: days.map(service),
    presentDays: days.map(date)
  }
  const files: PeriodFile[] = [],
    audit: string[] = []
  const state = { epoch: 'epoch', revision: '1', now: at(18) }
  const auth = { session: 'session', blocked: null as PeriodOperation | null }
  const tx = {} as TransactionContext
  const course = vi.fn(async () => source)
  const policies = vi.fn(async (): Promise<PeriodPolicyVersion[]> => [policy])
  const write = vi.fn(async (data: PeriodContent) => new TextEncoder().encode(JSON.stringify(data)))
  const d: PeriodDependencies = {
    uow: {
      async run(work) {
        const before = structuredClone(files),
          length = audit.length
        try {
          return await work(tx)
        } catch (error) {
          files.splice(0, files.length, ...before)
          audit.splice(length)
          throw error
        }
      }
    },
    read: async (work) => work(tx),
    state: async () => ({ ...state }),
    clinical: new ClinicalRecordPeriods({ course }, { periodPolicies: policies }),
    async authorize(_tx, user, target, action) {
      if (
        user !== actor ||
        target.patientId !== key.patientId ||
        target.courseId !== key.courseId ||
        auth.blocked === action
      )
        throw new Error('FORBIDDEN')
      return { sessionId: auth.session }
    },
    archive: {
      async reconciledEpochs(_tx, epoch) {
        return [epoch]
      },
      async history(_tx, course, epochs) {
        const rows = files.filter(
          (f) => f.courseId === course.courseId && f.patientId === course.patientId && epochs.includes(f.epoch)
        )
        return [...new Set(rows.map((f) => f.start))].map((start) => ({
          latest: rows.findLast((f) => f.start === start)!,
          confirmed: rows.findLast((f) => f.start === start && f.saved) ?? null
        }))
      },
      issued: async (_tx, id) => files.find((f) => f.id === id) ?? null,
      byRequest: async (_tx, user, id) => files.find((f) => f.actor === user && f.requestId === id) ?? null,
      async insert(_tx, file) {
        files.push(file)
      },
      async confirm(_tx, id) {
        const index = files.findIndex((f) => f.id === id)
        files[index] = { ...files[index]!, saved: true }
      }
    },
    async record(_tx, event) {
      audit.push(event.event)
    },
    trustedPeriodSave: (input) => input.proof === 'trusted',
    write,
    id: () => String(files.length + 1),
    sha256: (data) => createHash('sha256').update(data).digest('hex')
  }
  const api = new RecordExports(d)
  const list = () => api.list(actor, key)
  const request = async (i: number, requestId = 'request-' + i): Promise<PreparePeriod> => {
    const { start, end, epoch, contentId } = (await list())[i]!
    return { ...key, start, end, epoch, contentId, requestId }
  }
  const save = async (i: number, id?: string) => {
    const file = await api.issue(actor, await request(i, id), signal)
    await api.confirm(actor, key, proof(file))
    return file
  }
  return { api, list, request, save, files, audit, source, state, auth, write, d, course, policies }
}

it('POS-26-S1 catches up deterministically without inventing visits, services or receipts', async () => {
  const f = fixture()
  f.state.now = at(7) + 60000
  const initial = await f.list()
  expect(initial).toHaveLength(1)
  expect(initial[0]).toMatchObject({
    start: date(1),
    end: date(7),
    delivery: 'READY',
    status: 'DUE',
    presentDays: [1, 2, 4, 5, 6, 7].map(date)
  })
  expect(initial[0]!.services).toHaveLength(7)
  f.source.services = [...f.source.services, f.source.services[0]!].reverse()
  expect(await f.list()).toEqual(initial)
  f.state.now = at(18)
  const catchup = await f.list()
  expect(catchup.map((p) => p.end)).toEqual([date(7), date(14)])
  expect(catchup[0]).toEqual(initial[0])
  expect(await f.list()).toEqual(catchup)
  expect(f.files).toHaveLength(0)
  expect(f.audit).toHaveLength(0)
})

it('POS-26-S1 reports actual omissions separately from absences and bars incomplete exports', async () => {
  const f = fixture()
  f.source.missing = [{ day: date(4), code: 'UNCHECKED_STEP' }]
  const list = await f.list()
  expect(list[0]!.missing).toEqual(f.source.missing)
  expect(list[1]!.missing).toEqual([])
  await expect(f.api.issue(actor, await f.request(0), signal)).rejects.toThrow('INCOMPLETE_EXPORT')
  expect(f.write).not.toHaveBeenCalled()
  f.source.services = [...f.source.services, { ...f.source.services[0]!, version: 2 }]
  await expect(f.list()).rejects.toThrow('HISTORY_REVIEW')
  f.source.services = [{ ...service(1, 1), patientId: 'wrong' }]
  await expect(f.list()).rejects.toThrow('HISTORY_REVIEW')
})

function moveAcrossPeriods(f: ReturnType<typeof fixture>) {
  f.state.revision = '2'
  const moved = f.source.services[6]!
  f.source.services = f.source.services.map((row) =>
    row === moved ? { ...row, version: 2, completedAt: at(9) + 100 } : row
  )
  f.source.corrections = [
    {
      ...key,
      epoch: 'epoch',
      revision: '2',
      executionId: moved.id,
      sessionId: 's',
      version: 5,
      visitId: 'v',
      from: date(7),
      to: date(9)
    }
  ]
}

it('POS-26-S2 flags both outstanding workbooks even before any receiver attests to saving', async () => {
  const f = fixture()
  const first = await f.api.issue(actor, await f.request(0), signal)
  const second = await f.api.issue(actor, await f.request(1), signal)
  const statuses = async () => (await f.list()).map((p) => p.delivery)
  expect(await statuses()).toEqual(['AWAITING_CONFIRMATION', 'AWAITING_CONFIRMATION'])
  moveAcrossPeriods(f)
  expect(await statuses()).toEqual(['REISSUE', 'REISSUE'])
  expect(await f.api.download(actor, key, first.exportId, signal)).toEqual(first)
  await expect(f.api.confirm(actor, key, proof(second))).rejects.toThrow('STALE_REVISION')
  expect(await statuses()).toEqual(['REISSUE', 'REISSUE'])
  await f.api.issue(actor, await f.request(0, 'replace'), signal)
  expect(await statuses()).toEqual(['AWAITING_CONFIRMATION', 'REISSUE'])
  expect(f.files.every((file) => !file.saved)).toBe(true)
})

it('POS-24-S5 withholds bytes if desk access is withdrawn during an archive read', async () => {
  const f = fixture()
  const original = await f.api.issue(actor, await f.request(0), signal)
  vi.spyOn(f.d.archive, 'issued').mockImplementationOnce(async () => {
    f.auth.blocked = 'DOWNLOAD'
    return f.files[0]!
  })
  await expect(f.api.download(actor, key, original.exportId, signal)).rejects.toThrow('FORBIDDEN')
  expect(f.audit).toEqual(['RECORD_PERIOD_ISSUED'])
  expect(f.files[0]?.saved).toBe(false)
})

it('POS-26-S2 marks both periods after a move, keeps old bytes and clears only the newly confirmed interval', async () => {
  const f = fixture()
  const first = await f.save(0),
    second = await f.save(1)
  const original = structuredClone(f.files)
  moveAcrossPeriods(f)
  const changed = await f.list()
  expect(changed.map((p) => p.delivery)).toEqual(['REISSUE', 'REISSUE'])
  expect(changed.map((p) => p.services.length)).toEqual([6, 4])
  expect(await f.api.download(actor, key, first.exportId, signal)).toEqual(first)
  await expect(f.api.confirm(actor, key, proof(second))).rejects.toThrow('STALE_REVISION')
  expect(await f.list()).toEqual(changed)
  expect(f.files).toEqual(original)
  const next = await f.api.issue(actor, await f.request(0, 'again'), signal)
  expect((await f.list())[0]!.delivery).toBe('REISSUE')
  await f.api.confirm(actor, key, proof(next))
  expect((await f.list()).map((p) => p.delivery)).toEqual(['SAVED', 'REISSUE'])
  expect(f.files.slice(0, 2)).toEqual(original)
  expect(await f.api.download(actor, key, first.exportId, signal)).toEqual(first)
  expect((await f.list())[0]!.delivery).toBe('SAVED')
})

it('POS-26-S2 invalidates only affected files even if service IDs stay unchanged', async () => {
  const f = fixture()
  await f.save(0)
  await f.save(1)
  f.state.revision = '100'
  expect((await f.list()).map((p) => p.delivery)).toEqual(['SAVED', 'SAVED'])
  const event = {
    ...key,
    epoch: 'epoch',
    revision: '2',
    executionId: 'method-1',
    sessionId: 's',
    version: 5,
    visitId: 'v',
    from: date(2),
    to: date(2)
  }
  f.source.corrections = [
    { ...event, epoch: 'old' },
    { ...event, courseId: 'other' }
  ]
  expect((await f.list()).map((p) => p.delivery)).toEqual(['SAVED', 'SAVED'])
  f.source.corrections = [event, event]
  expect((await f.list()).map((p) => p.delivery)).toEqual(['REISSUE', 'SAVED'])
  await f.save(0, 'updated')
  expect((await f.list()).map((p) => p.delivery)).toEqual(['SAVED', 'SAVED'])
})

it('8.18 inherits confirmed metadata only, rejects old commands and keeps new corrections after recovery', async () => {
  const f = fixture()
  const original = await f.save(0)
  const request = await f.request(1)
  await f.save(1)
  const previous = structuredClone(f.files)
  f.state.epoch = 'recovered'
  f.auth.session = 'renewed'
  f.d.archive.reconciledEpochs = async () => ['recovered', 'epoch']
  const statuses = async () => (await f.list()).map((row) => row.delivery)
  expect(await statuses()).toEqual(['SAVED', 'SAVED'])
  await expect(f.api.download(actor, key, original.exportId, signal)).rejects.toThrow('FORBIDDEN')
  await expect(f.api.confirm(actor, key, proof(original))).rejects.toThrow('FORBIDDEN')
  await expect(f.api.issue(actor, request, signal)).rejects.toThrow('STALE_REVISION')
  f.state.revision = '3'
  const correction = {
    ...key,
    epoch: 'unrelated',
    revision: '2',
    executionId: 'method-1',
    sessionId: 's',
    version: 2,
    visitId: 'v',
    from: date(2),
    to: date(2)
  }
  f.source.corrections = [correction]
  expect(await statuses()).toEqual(['SAVED', 'SAVED'])
  f.source.corrections = [...f.source.corrections, { ...correction, epoch: 'epoch' }]
  expect(await statuses()).toEqual(['REISSUE', 'SAVED'])
  await f.save(0, 'renewed-request')
  expect(await statuses()).toEqual(['SAVED', 'SAVED'])
  expect(f.files.slice(0, 2)).toEqual(previous)
  f.source.corrections = [...f.source.corrections, { ...correction, epoch: 'recovered', revision: '3', version: 3 }]
  expect(await statuses()).toEqual(['REISSUE', 'SAVED'])
})

it('POS-26-S3 issues a three-day final file, retries interruption and accepts one trusted acknowledgement', async () => {
  const f = fixture()
  f.source.closedOn = date(17)
  const tail = (await f.list())[2]!
  expect(tail).toMatchObject({ start: date(15), end: date(17), status: 'FINAL', presentDays: [date(16), date(17)] })
  expect(tail.services).toHaveLength(2)
  const request = await f.request(2)
  const out = await f.api.issue(actor, request, signal)
  const cancel = new AbortController()
  cancel.abort()
  await expect(f.api.download(actor, key, out.exportId, cancel.signal)).rejects.toThrow()
  expect((await f.list())[2]!.delivery).toBe('AWAITING_CONFIRMATION')
  expect(await f.api.issue(actor, request, signal)).toEqual(out)
  expect(f.write).toHaveBeenCalledOnce()
  expect(await f.api.download(actor, key, out.exportId, signal)).toEqual(out)
  for (const invalid of [{ proof: 'untrusted' }, { sha256: 'other' }]) {
    await expect(f.api.confirm(actor, key, { ...proof(out), ...invalid })).rejects.toThrow('FORBIDDEN')
  }
  expect(f.files[0]!.saved).toBe(false)
  await f.api.confirm(actor, key, proof(out))
  await f.api.confirm(actor, key, proof(out))
  expect(f.files).toHaveLength(1)
  expect(f.audit).toEqual(['RECORD_PERIOD_ISSUED', 'RECORD_PERIOD_SAVED'])
  await expect(f.api.issue(actor, await f.request(0, request.requestId), signal)).rejects.toThrow(
    'IDEMPOTENCY_KEY_REUSED'
  )
})

it('POS-26-S3 rechecks authorization for each operation, replay, wrong object, other session and recovery', async () => {
  const f = fixture()
  const request = await f.request(0)
  const out = await f.api.issue(actor, request, signal)
  const retry = () => f.api.issue(actor, request, signal)
  const download = () => f.api.download(actor, key, out.exportId, signal)
  const confirm = () => f.api.confirm(actor, key, proof(out))
  for (const [op, run] of [
    ['LIST', f.list],
    ['ISSUE', retry],
    ['DOWNLOAD', download],
    ['DOWNLOAD', retry],
    ['CONFIRM', confirm]
  ] as const) {
    f.auth.blocked = op
    await expect(run()).rejects.toThrow('FORBIDDEN')
  }
  f.auth.blocked = null
  await expect(f.api.list(actor, { ...key, courseId: 'other' })).rejects.toThrow('FORBIDDEN')
  await expect(f.api.download('other', key, out.exportId, signal)).rejects.toThrow('FORBIDDEN')
  f.auth.session = 'replaced'
  await expect(download()).rejects.toThrow('FORBIDDEN')
  f.auth.session = 'session'
  f.state.epoch = 'restored'
  await expect(confirm()).rejects.toThrow('FORBIDDEN')
  await expect(retry()).rejects.toThrow('STALE_REVISION')
  expect(f.files[0]!.saved).toBe(false)
})

it('POS-26-S3 rejects changes during file generation and rolls back on audit failure', async () => {
  const f = fixture()
  const request = await f.request(0)
  f.write.mockImplementationOnce(async () => {
    f.auth.blocked = 'ISSUE'
    return new Uint8Array([1])
  })
  await expect(f.api.issue(actor, request, signal)).rejects.toThrow('FORBIDDEN')
  f.auth.blocked = null
  f.write.mockImplementationOnce(async () => {
    f.source.services = f.source.services.slice(1)
    return new Uint8Array([1])
  })
  await expect(f.api.issue(actor, request, signal)).rejects.toThrow('STALE_REVISION')
  const current = await f.request(0)
  const record = f.d.record
  f.d.record = async () => {
    throw new Error('audit error')
  }
  await expect(f.api.issue(actor, current, signal)).rejects.toThrow('audit error')
  expect(f.files).toEqual([])
  f.d.record = record
  const out = await f.api.issue(actor, current, signal)
  f.d.record = async () => {
    throw new Error('audit error')
  }
  await expect(f.api.confirm(actor, key, proof(out))).rejects.toThrow('audit error')
  expect(f.files[0]!.saved).toBe(false)
  f.files[0]!.bytes[0] = 0
  await expect(f.api.download(actor, key, out.exportId, signal)).rejects.toThrow('INCOMPLETE_EXPORT')
})

it('POS-26-S3 cancellation and revoked download rights prevent the initial issue and any acknowledgement', async () => {
  const f = fixture()
  const request = await f.request(0)
  f.auth.blocked = 'DOWNLOAD'
  await expect(f.api.issue(actor, request, signal)).rejects.toThrow('FORBIDDEN')
  expect(f.write).not.toHaveBeenCalled()
  f.auth.blocked = null
  const cancel = new AbortController()
  f.write.mockImplementationOnce(async () => {
    cancel.abort()
    return new Uint8Array([1])
  })
  await expect(f.api.issue(actor, request, cancel.signal)).rejects.toThrow()
  f.write.mockImplementationOnce(async () => {
    f.auth.blocked = 'DOWNLOAD'
    return new Uint8Array([1])
  })
  await expect(f.api.issue(actor, request, signal)).rejects.toThrow('FORBIDDEN')
  expect(f.files).toEqual([])
  expect(f.audit).toEqual([])
})

it('POS-26-S1/S3 closes at the exact boundary and does not add an empty tail, even after years of catch-up', async () => {
  const f = fixture()
  const count = 7000
  f.source.services = Array.from({ length: count }, (_, i) => service(i + 1, i))
  f.source.presentDays = Array.from({ length: count }, (_, i) => date(i + 1))
  f.source.closedOn = date(count)
  f.state.now = at(count + 1)
  const periods = await f.list()
  expect(periods).toHaveLength(1000)
  expect(periods.at(-1)).toMatchObject({ status: 'DUE', end: date(count) })
  expect(new Set(periods.flatMap((p) => p.services.map((s) => s.id))).size).toBe(count)
  f.policies.mockResolvedValue([{ ...policy, days: 2147483647 }])
  const final = await f.list()
  expect(final).toHaveLength(1)
  expect(final[0]).toMatchObject({ status: 'FINAL', end: date(count) })
})

it('POS-26-S4/S5 keeps the opening version, exam-only days, true treatment days and previous boundaries', async () => {
  const f = fixture()
  f.policies.mockResolvedValue([
    { ...policy, basis: 'TREATMENT' },
    { ...policy, effectiveAt: at(3), version: 2, days: 4 }
  ])
  f.source.services = [...f.source.services, { ...service(3, 42), kind: 'EXAM' }]
  f.source.presentDays = [...f.source.presentDays, date(3)]
  const rows = await f.list()
  expect(rows.map((p) => [p.policy.version, p.end])).toEqual([
    [1, date(8)],
    [2, date(12)],
    [2, date(16)]
  ])
  expect(rows[0]!.services).toHaveLength(9)
  await f.save(0)
  f.source.services = f.source.services.filter((x) => x.completedAt < at(7) || x.completedAt >= at(8))
  expect((await f.list())[0]).toMatchObject({ end: date(8), delivery: 'REISSUE' })
})

it('POS-26-S4/S5 separates a planned closure from actual services and keeps the opening version until the next period', async () => {
  const f = fixture()
  const revised = { ...policy, basis: 'TREATMENT' as const, version: 2, effectiveAt: at(1) + 1 }
  const later = { ...revised, version: 3, days: 2, effectiveAt: at(1) + 2 }
  f.policies.mockResolvedValue([policy, revised, later])
  f.state.now = at(6)
  expect(await f.list()).toEqual([])
  f.state.now = at(9) + 100
  const rows = await f.list()
  expect(rows.map((p) => [p.start, p.end, p.policy.version])).toEqual([
    [date(1), date(7), 1],
    [date(8), date(9), 3]
  ])
  expect(rows[0]!.services).toHaveLength(7)
  expect(rows[0]!.presentDays).not.toContain(date(3))
  // A different opening time on the same clinic date must not reuse the morning policy.
  f.source.startedAt = later.effectiveAt
  f.source.services = f.source.services.slice(1)
  f.source.presentDays = f.source.presentDays.slice(1)
  expect((await f.list())[0]).toMatchObject({ policy: { version: 3 }, end: date(4) })
})

it('POS-26-S5 applies an edit at the next Vietnamese midnight, not at the time of a later lookup', async () => {
  const f = fixture()
  const boundary = Date.parse(date(8) + 'T00:00:00+07:00')
  f.policies.mockResolvedValue([
    policy,
    { ...policy, version: 2, effectiveAt: boundary, days: 3 },
    { ...policy, version: 3, effectiveAt: boundary + 1, days: 2 }
  ])
  expect((await f.list()).slice(0, 3).map((p) => [p.start, p.end, p.policy.version])).toEqual([
    [date(1), date(7), 1],
    [date(8), date(10), 2],
    [date(11), date(12), 3]
  ])
  f.policies.mockResolvedValue([{ ...policy, version: 2, effectiveAt: boundary }])
  await expect(f.list()).rejects.toThrow('INVALID_PERIOD_POLICY')
})
