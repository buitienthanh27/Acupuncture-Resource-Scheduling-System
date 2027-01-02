import { createHash } from 'node:crypto'
import { unzipSync, strFromU8 } from 'fflate'
import { it, expect, describe } from 'vitest'
import type { ServiceEvent } from '../../src/backend/application/contracts/reporting.js'
import type { ServicePrice } from '../../src/backend/application/contracts/resources.js'
import type { ServiceRecord } from '../../src/backend/application/ports/reporting.js'
import type { TransactionContext as Tx } from '../../src/backend/domain/shared/transaction-context.js'
import {
  participants,
  policyAt,
  priceAt,
  recipients,
  distribute,
  vnd
} from '../../src/backend/domain/reporting/valuation.js'
import { serviceCompletion } from '../../src/backend/application/use-cases/reporting/service-completion.js'
import { serviceReport, issueServiceReport } from '../../src/backend/application/use-cases/reporting/service-report.js'
import {
  serviceAdjustments,
  type ValueAdjustmentStore
} from '../../src/backend/application/use-cases/reporting/service-adjustments.js'
import { serviceWorkbook } from '../../src/backend/infrastructure/excel/daily-workbook.js'
import { allowed } from '../../src/backend/domain/identity/permissions.js'

const day = '2026-12-20'
const midnight = Date.parse(day + 'T00:00:00+07:00')
const minute = 60000
const tx = {} as Tx
const key = { kind: 'PROCEDURE', procedureId: 'X' } as const
const price: ServicePrice = { ...key, id: 'price', version: 1, amountVnd: '80000', from: midnight, until: null }
const part = (employeeId: string, start: number, end: number, phaseId = 'main') => ({
  employeeId,
  start: midnight + start * minute,
  end: midnight + end * minute,
  phaseId,
  role: 'DIRECT' as const
})
const activeWork = [part('An', 0, 8), { ...part('Binh', 8, 20), role: 'SUPERVISION' as const }, part('An', 20, 26)]
const work = [...activeWork, { ...part('Chi', 1, 21, 'aux'), role: 'RECORDER' as const }]
const job = {
  ...key,
  id: 'job',
  actualStart: midnight,
  completedAt: midnight + 46 * minute,
  visitId: 'visit',
  status: 'COMPLETED',
  work,
  gaps: [],
  primary: { phaseId: 'main', finishedBy: 'An' }
} as const satisfies ServiceEvent
const exam = {
  kind: 'EXAM',
  id: 'exam',
  visitId: job.visitId,
  status: 'RESULT_SAVED',
  actualStart: midnight,
  completedAt: job.completedAt,
  finishedBy: 'Binh',
  work: [part('An', 0, 4), part('Binh', 4, 6)],
  gaps: []
} as const satisfies ServiceEvent
const line: ServiceRecord = {
  key,
  price,
  day,
  version: 1,
  source: job,
  recipients: ['An', 'Binh'],
  policy: { mode: 'A', version: 0, from: null }
}
const snapshot = (records: ServiceRecord[], allocation = true, services = true, limit = 1000) => ({
  async access(
    t: Tx,
    actor: string,
    permission: 'reports:service-values:read' | 'reports:read' | 'audit:read' | 'reports:daily-execution:export'
  ) {
    expect(t).toBe(tx)
    if (!allowed([actor === 'admin' ? 'ADMIN' : 'TEAM_LEAD'], permission)) throw Error('FORBIDDEN')
    return { sessionId: 'session' }
  },
  limit,
  async settings() {
    return { services, allocation, revision: '1', history: true, drafts: true, simulation: true, qr: true }
  },
  async load() {
    return {
      records,
      machines: [],
      changes: [{ day, service: 'X', beforeVnd: '0', afterVnd: '80000', actor: 'owner', reason: '=HYPERLINK("test")' }]
    }
  }
})

describe('POS-20, POS-21', () => {
  it('selects the exact service version at the real start even across local midnight', () => {
    const old = { ...price, id: 'old', from: midnight - 2 * minute, until: midnight, amountVnd: '0' }
    expect(priceAt(key, midnight - 1, [price, old])).toBe(old)
    expect(priceAt(key, midnight, [old, price])).toBe(price)
    expect(priceAt({ kind: 'EXAM' }, midnight, [price])).toBeNull()
    expect(priceAt({ ...key, procedureId: 'Y' }, midnight, [price])).toBeNull()
    expect(() => priceAt(key, midnight, [price, price])).toThrow('INVALID_REPORT_SOURCE')
    for (const value of ['-1', '0.5', '00', ' 1', '9223372036854775808']) expect(() => vnd(value)).toThrow()
  })
  it('pins the local next-day rule independent of execution or export date', () => {
    const versions = [
      { mode: 'C', version: 2, changedAt: midnight - 1 },
      { mode: 'A', version: 1, changedAt: midnight - minute }
    ] as const
    expect(policyAt(midnight - 1, versions).mode).toBe('A')
    expect(policyAt(midnight, versions)).toEqual({ mode: 'C', version: 2, from: midnight })
    expect(policyAt(midnight, []).version).toBe(0)
  })
  it('splits once per direct or supervising person before filtering, with deterministic remainder', () => {
    const input = { ...job, work: [part('Z', 1, 4), part('B', 0, 1), part('A', 0, 1), part('B', 3, 4)] as const }
    const ids = recipients(input, midnight, job.completedAt, 'A')
    expect(ids).toEqual(['A', 'B', 'Z'])
    expect(distribute('100001', ids).shares.map((s) => s.amountVnd)).toEqual(['33334', '33334', '33333'])
    expect(distribute('100001', ['An', 'Binh']).shares.filter((s) => s.employeeId === 'Binh')).toEqual([
      { employeeId: 'Binh', amountVnd: '50000' }
    ])
    for (const count of [0, 1, 2, 3, 7, 12])
      for (const amount of ['0', '1', '100001', '9223372036854775807']) {
        const split = distribute(
          amount,
          Array.from({ length: count }, (_, i) => String(i))
        )
        expect(split.shares.reduce((n, a) => n + BigInt(a.amountVnd), BigInt(split.unassignedVnd!))).toBe(
          BigInt(amount)
        )
      }
  })
  it('C sums 8+6 vs 12 minutes and excludes other phases, pauses, gaps and duplicate intervals', () => {
    const info = {
      ...job,
      work: [...activeWork, part('An', 2, 4), part('Chi', 26, 46, 'other')]
    }
    expect(participants(info, midnight, job.completedAt).map((p) => p.primaryMs / minute)).toEqual([14, 12, 0])
    expect(recipients(info, midnight, job.completedAt, 'C')).toEqual(['An'])
    const gaps = [part('An', 1, 3), part('An', 2, 3)]
    const tie = { ...info, gaps, primary: { phaseId: 'main', finishedBy: 'Binh' } }
    expect(recipients(tie, midnight, job.completedAt, 'C')).toEqual(['Binh'])
    expect(recipients({ ...tie, primary: null }, midnight, job.completedAt, 'C')).toEqual([])
    expect(
      recipients({ ...tie, primary: { phaseId: 'main', finishedBy: 'Chi' } }, midnight, job.completedAt, 'C')
    ).toEqual([])
    expect(recipients({ ...tie, gaps: [part('An', 0, 26)] }, midnight, job.completedAt, 'C')).toEqual([])
    expect(
      recipients({ ...tie, work: [{ ...part('A', 1, 4), role: 'DIRECT' }] }, midnight, job.completedAt, 'C')
    ).toEqual(['A'])
  })
  it('ignores unfinished work and records one exam for the actual finishing doctor despite supplements', async () => {
    const entries: ServiceRecord[] = []
    const log: string[] = []
    const writer = serviceCompletion(
      {
        async rates(t, k, start) {
          expect(t).toBe(tx)
          expect(start).toBe(midnight)
          return { prices: [{ ...price, ...k }], policies: [] }
        }
      },
      {
        async insert(t, r, allocation) {
          expect(t).toBe(tx)
          expect(allocation.shares.map((x) => x.amountVnd)).toEqual(
            r.key.kind === 'EXAM' ? ['80000'] : ['40000', '40000']
          )
          const previous = entries.find((x) => x.key.kind === r.key.kind && x.source.id === r.source.id)
          if (previous) return previous.source.visitId === r.source.visitId ? 'REPLAY' : 'CONFLICT'
          entries.push(r)
          return 'CREATED'
        },
        async logCreation(t, row) {
          expect(t).toBe(tx)
          log.push(row.source.id)
        }
      }
    )
    for (const status of ['PLANNED', 'RUNNING', 'INTERRUPTED'] as const) await writer.completed(tx, { ...job, status })
    for (const status of ['WAITING', 'DRAFT', 'SUPPLEMENT'] as const) await writer.completed(tx, { ...exam, status })
    expect(entries).toHaveLength(0)
    for (const e of [job, exam, exam, { ...exam, status: 'SUPPLEMENT' } as const]) await writer.completed(tx, e)
    expect(log).toEqual(['job', 'exam'])
    expect(entries.map((x) => x.recipients)).toEqual([['An', 'Binh'], ['Binh']])
    expect(entries[1]?.source.work).toHaveLength(2)
    await expect(writer.completed(tx, { ...job, visitId: 'wrong' })).rejects.toThrow('STALE_REVISION')
    const report = await serviceReport(snapshot(entries), tx, 'admin', day, day)
    expect(report.details.find((x) => x.id === 'exam')).toMatchObject({ people: ['An', 'Binh'], recipients: ['Binh'] })
    expect(report.people?.find((p) => p.employeeId === 'Binh')).toEqual({
      employeeId: 'Binh',
      examVnd: '80000',
      procedureVnd: '40000',
      totalVnd: '120000'
    })
  })
  it('keeps the source date and unassigned value, never an assumed principal from incomplete history', async () => {
    const rows: ServiceRecord[] = []
    const writer = serviceCompletion(
      {
        async rates(_tx, _key, start) {
          expect(start).toBe(midnight - minute)
          return {
            prices: [{ ...price, from: midnight - minute, until: midnight }],
            policies: [{ mode: 'C', version: 2, changedAt: midnight - 86400001 }]
          }
        }
      },
      {
        async insert(_tx, entry) {
          rows.push(entry)
          return 'CREATED'
        },
        async logCreation() {}
      }
    )
    await writer.completed(tx, { ...job, primary: null, actualStart: midnight - minute })
    expect(rows[0]).toMatchObject({ day, recipients: [], price: { id: 'price' }, policy: { version: 2 } })
    const report = await serviceReport(snapshot(rows), tx, 'admin', day, day)
    expect(report.unassignedVnd).toBe('80000')
    expect(report.people).toEqual([])
  })
  it('rolls back the inserted source when journal logging fails in the clinical transaction', async () => {
    const stored: ServiceRecord[] = []
    const pending: ServiceRecord[] = []
    const writer = serviceCompletion(
      {
        async rates() {
          return { prices: [], policies: [] }
        }
      },
      {
        async insert(t, r) {
          expect(t).toBe(tx)
          pending.push(r)
          return 'CREATED'
        },
        async logCreation(t, r) {
          expect(t).toBe(tx)
          expect(r.price).toBeNull()
          throw Error('AUDIT_FAILED')
        }
      }
    )
    const run = async () => {
      await writer.completed(tx, job)
      stored.push(...pending)
    }
    await expect(run()).rejects.toThrow('AUDIT_FAILED')
    expect(pending).toHaveLength(1)
    expect(stored).toHaveLength(0)
  })
})
describe('POS-22 and POS-24 service report', () => {
  it('W8 and POS-31 keep a separately priced machine out of employee shares and procedure counts', async () => {
    const base = snapshot([line])
    const machine = {
      kind: 'MACHINE',
      machineId: 'M1',
      executionId: job.id,
      useId: 'usage',
      completedAt: job.completedAt,
      pricing: { kind: 'SEPARATE', priceId: 'rate', version: 3 },
      amountVnd: '12000'
    } as const
    const read = async (duplicate: boolean) => {
      const data = await base.load()
      return serviceReport(
        { ...base, load: async () => ({ ...data, machines: duplicate ? [machine, machine] : [machine] }) },
        tx,
        'admin',
        day,
        day
      )
    }
    const result = await read(false)
    expect(result.byKind.MACHINE).toMatchObject({ count: 1, knownVnd: '12000' })
    expect(result.byKind.PROCEDURE.count).toBe(1)
    expect(result.totals.knownVnd).toBe('92000')
    expect(result.people?.map((p) => p.totalVnd)).toEqual(['40000', '40000'])
    expect(result.unassignedVnd).toBe('12000')
    await expect(read(true)).rejects.toThrow('INVALID_REPORT_SOURCE')
    const data = await base.load()
    const missing = { ...machine, pricing: { kind: 'MISSING' as const }, amountVnd: null }
    const incomplete = await serviceReport(
      { ...base, load: async () => ({ ...data, machines: [missing] }) },
      tx,
      'admin',
      day,
      day
    )
    expect(incomplete.byKind.MACHINE).toEqual({ count: 1, priced: 0, missing: 1, knownVnd: '0' })
    expect(incomplete.totals).toMatchObject({ knownVnd: '80000', missing: 1 })
  })
  it('refuses a recorder or incomplete source in the stored report and preserves the handoff in C', async () => {
    const row = { ...line, policy: { mode: 'C' as const, version: 1, from: midnight }, recipients: ['An'] }
    const report = await serviceReport(snapshot([row]), tx, 'admin', day, day)
    expect(report.details[0]).toMatchObject({ people: ['An', 'Binh'], recipients: ['An'] })
    for (const bad of [
      { ...row, recipients: ['Chi'] },
      { ...row, source: { ...job, status: 'RUNNING' as const } }
    ])
      await expect(serviceReport(snapshot([bad]), tx, 'admin', day, day)).rejects.toThrow('INVALID_REPORT_SOURCE')
  })
  it('keeps the same identifier in different catalogs separate in details, totals and allocations', async () => {
    const source = snapshot([line])
    const names = {
      employees: new Map([
        ['An', 'KTV A'],
        ['X', 'KTV X']
      ]),
      procedures: new Map([
        ['An', 'Thủ thuật A'],
        ['X', 'Thủ thuật X']
      ]),
      machines: new Map([
        ['An', 'Máy A'],
        ['X', 'Máy X']
      ])
    }
    const result = await serviceReport(
      { ...source, load: async () => ({ ...(await source.load()), names }) },
      tx,
      'admin',
      day,
      day
    )
    expect(result.methods[0]?.service).toBe('Thủ thuật X')
    expect(result.details[0]).toMatchObject({
      service: 'Thủ thuật X',
      people: ['KTV A', 'Binh'],
      recipients: ['KTV A', 'Binh']
    })
    expect(result.people?.map((p) => p.employeeId)).toEqual(['KTV A', 'Binh'])
    expect(result.totals.knownVnd).toBe('80000')
  })
  it('counts zero and missing separately, protects the same service against duplicate or wrong-day inputs', async () => {
    const records = [
      line,
      { ...line, source: { ...job, id: '0' }, price: { ...price, amountVnd: '0' } },
      { ...line, source: { ...job, id: '1' }, price: null }
    ]
    const report = await serviceReport(snapshot(records), tx, 'admin', day, day)
    expect(report.totals).toEqual({ count: 3, priced: 2, missing: 1, knownVnd: '80000' })
    expect(report.methods[0]?.totals).toEqual(report.totals)
    for (const input of [[line, line], [{ ...line, day: '2026-12-19' }]]) {
      await expect(serviceReport(snapshot(input), tx, 'admin', day, day)).rejects.toThrow('INVALID_REPORT_SOURCE')
    }
    await expect(serviceReport(snapshot(records, true, true, 2), tx, 'admin', day, day)).rejects.toThrow(
      'EXPORT_LIMIT_EXCEEDED'
    )
  })
  it('writes all seven sheets with two unique executions, escaped text and no invented staff rows', async () => {
    const other = {
      ...line,
      price: { ...price, amountVnd: '70000' },
      source: { ...job, id: 'second', work: [part('Binh', 0, 8)] },
      recipients: ['Binh']
    }
    const report = await serviceReport(snapshot([line, other]), tx, 'admin', day, day)
    const file = unzipSync(await serviceWorkbook(report, new AbortController().signal))
    const xml = (key: string) => strFromU8(file['xl/' + key + '.xml']!)
    expect(xml('workbook').match(/<sheet name/g)).toHaveLength(7)
    expect(xml('worksheets/sheet1')).toContain('<v>150000</v>')
    expect(xml('worksheets/sheet4')).toContain('<v>110000</v>')
    expect(xml('worksheets/sheet5').match(/<row /g)).toHaveLength(3)
    expect(xml('worksheets/sheet5')).toContain('An, Binh')
    expect(xml('worksheets/sheet7')).toContain('=HYPERLINK')
    expect(xml('worksheets/sheet7')).not.toContain('<f')
    const large = await serviceReport(
      snapshot([{ ...line, price: { ...price, amountVnd: '9223372036854775807' } }]),
      tx,
      'admin',
      day,
      day
    )
    const bytes = unzipSync(await serviceWorkbook(large, new AbortController().signal))
    expect(strFromU8(bytes['xl/worksheets/sheet5.xml']!)).toContain('>9223372036854775807</t>')
    const cancel = new AbortController()
    cancel.abort()
    expect(() => serviceWorkbook(report, cancel.signal)).toThrow()
  })
  it('blocks daily-only access and both disabled combinations, omits individual shares when allocation is off', async () => {
    await expect(serviceReport(snapshot([line]), tx, 'desk', day, day)).rejects.toThrow('FORBIDDEN')
    for (const allocation of [false, true])
      await expect(serviceReport(snapshot([line], allocation, false), tx, 'admin', day, day)).rejects.toThrow(
        'FORBIDDEN'
      )
    const report = await serviceReport(snapshot([line], false), tx, 'admin', day, day)
    expect(JSON.stringify(report)).not.toMatch(/Binh|people|unassignedVnd/)
    const files = unzipSync(await serviceWorkbook(report, new AbortController().signal))
    expect(
      Object.values(files)
        .map((f) => strFromU8(f))
        .join('')
    ).not.toMatch(/Theo nhân viên|Binh|Người được phân bổ|Chưa phân bổ/)
    expect(strFromU8(files['xl/workbook.xml']!).match(/<sheet name/g)).toHaveLength(6)
  })
})

describe('POS-24-S5 and LAN-04-S5 service file handoff', () => {
  function exportFixture() {
    const controller = new AbortController()
    const base = snapshot([line])
    const change = {
      services: true,
      allocation: true,
      sessionId: 'original',
      epoch: '1',
      settings: '1',
      revision: '1',
      allowed: true
    }
    const issued: unknown[] = []
    const run = (duringWrite: () => void, missing = false, expectedSnapshot?: string) =>
      issueServiceReport(
        {
          ...base,
          load: snapshot([{ ...line, price: missing ? null : price }]).load,
          async access(t, actor, p, lock) {
            expect(t).toBe(tx)
            expect(actor).toBe('admin')
            expect(p).toBe('reports:service-values:read')
            if (!change.allowed) {
              expect(lock).toBe(true)
              throw Error('FORBIDDEN')
            }
            return { sessionId: change.sessionId }
          },
          async settings() {
            return {
              ...(await base.settings()),
              services: change.services,
              allocation: change.allocation,
              revision: change.settings
            }
          },
          async state() {
            return { revision: change.revision, epoch: change.epoch, now: midnight }
          },
          async read(work) {
            return work(tx)
          },
          uow: {
            async run(work) {
              return work(tx)
            }
          },
          async write(report, signal) {
            const bytes = await serviceWorkbook(report, signal)
            duringWrite()
            return bytes
          },
          id: () => 'file',
          sha256: (bytes) => createHash('sha256').update(bytes).digest('hex'),
          async issue(t, entry) {
            expect(t).toBe(tx)
            issued.push(entry)
          }
        },
        'admin',
        day,
        day,
        controller.signal,
        expectedSnapshot
      )
    return { change, issued, run, controller }
  }
  it.each([
    [{ services: false }, 'FORBIDDEN'],
    [{ allocation: false }, 'FORBIDDEN'],
    [{ allowed: false }, 'FORBIDDEN'],
    [{ epoch: '2' }, 'UNAUTHENTICATED'],
    [{ sessionId: 'another' }, 'UNAUTHENTICATED'],
    [{ revision: '2' }, 'STALE_REVISION'],
    [{ settings: '2' }, 'STALE_REVISION']
  ] as const)('withholds bytes and receipt after %o even before a station receives SSE', async (patch, error) => {
    const f = exportFixture()
    await expect(f.run(() => Object.assign(f.change, patch))).rejects.toThrow(error)
    expect(f.issued).toEqual([])
  })
  it('binds web downloads to visible data and settings while tolerating unrelated activity before the click', async () => {
    const f = exportFixture()
    const { snapshotId } = await f.run(() => {})
    f.change.revision = 'next'
    const file = await f.run(() => {}, false, snapshotId)
    expect(file.revision).toBe('next')
    expect(file.snapshotId).toBe(snapshotId)
    const unexpected = () => {
      throw Error('rendered a stale report')
    }
    await expect(f.run(unexpected, true, snapshotId)).rejects.toThrow('STALE_REVISION')
    f.change.settings = 'new'
    await expect(f.run(unexpected, false, snapshotId)).rejects.toThrow('STALE_REVISION')
    expect(f.issued).toHaveLength(2)
  })
  it('rejects a cancelled export and marks an incomplete file as issued only', async () => {
    const f = exportFixture()
    await expect(f.run(() => f.controller.abort())).rejects.toThrow()
    expect(f.issued).toEqual([])
    const ok = exportFixture()
    const { bytes } = await ok.run(() => {}, true)
    expect(ok.issued).toMatchObject([{ complete: false, sha256: createHash('sha256').update(bytes).digest('hex') }])
    expect(JSON.stringify(ok.issued)).not.toMatch(/Binh|amountVnd|saved/)
  })
})
function adjustmentFixture() {
  const candidates = Array.from(
    { length: 10 },
    (_, i) => ({ ...line, source: { ...job, id: String(i) } }) as ServiceRecord
  )
  const periods = [
    { id: 'month', from: '2026-12-01', to: '2026-12-31', revision: '1' },
    { id: 'today', from: day, to: day, revision: '1' },
    { id: 'yesterday', from: '2026-12-19', to: '2026-12-19', revision: '1' }
  ]
  const committed: string[] = []
  let transaction: string[] = []
  const config = { fail: false, enabled: true, complete: true, revision: '2', manager: true }
  const values: ValueAdjustmentStore = {
    async select(t) {
      expect(t).toBe(tx)
      return { rows: candidates, price, periods }
    },
    async change(t, r) {
      expect(t).toBe(tx)
      transaction.push(r.reason ?? 'fill')
      expect(r.changes[0]?.shares).toHaveLength(2)
    },
    async mark(t, impacts) {
      expect(t).toBe(tx)
      transaction.push(...impacts.map((p) => p.id))
      if (config.fail) throw Error('REMINDER_FAILED')
    },
    async receipt() {
      return {
        actor: 'admin',
        sessionId: 'session',
        periodId: 'today',
        revision: config.revision,
        epoch: 'epoch',
        sha256: 'digest',
        saved: false,
        complete: config.complete
      }
    },
    async clear(t, _id, period, revision) {
      expect(t).toBe(tx)
      if (revision !== '2') return false
      transaction.push('clear/' + period)
      return true
    }
  }
  const service = serviceAdjustments({
    access: snapshot([]).access,
    async canManagePrices(t, actor, lock) {
      expect(t).toBe(tx)
      expect(typeof lock).toBe('boolean')
      return config.manager && actor === 'admin'
    },
    async state() {
      return { epoch: 'epoch', now: midnight, revision: '1' }
    },
    async enabled() {
      return config.enabled
    },
    read: async (work) => work(tx),
    uow: {
      async run(work) {
        transaction = []
        const result = await work(tx)
        committed.push(...transaction)
        return result
      }
    },
    sha256: (bytes) => createHash('sha256').update(bytes).digest('hex'),
    trusted: (a) => a.proof === 'ok',
    values
  })
  const query = {
    type: 'CORRECT',
    from: midnight,
    until: midnight + 1,
    priceId: 'price',
    version: 1,
    amountVnd: '70000'
  } as const
  return { service, query, config, candidates, committed, periods }
}
describe('POS-22 price review and reminders', () => {
  it('rechecks catalog privileges after preview and rejects incomplete or mismatched service evidence', async () => {
    const { service, query, config, candidates, committed } = adjustmentFixture()
    const preview = await service.preview('admin', query)
    config.manager = false
    await expect(service.confirm('admin', query, preview.token, 'Kiểm giá')).rejects.toThrow('FORBIDDEN')
    await expect(service.preview('admin', query)).rejects.toThrow('FORBIDDEN')
    config.manager = true
    for (const source of [
      { ...job, status: 'INTERRUPTED' as const },
      { ...job, procedureId: 'Y' },
      { ...job, actualStart: midnight + 1 }
    ]) {
      candidates[0] = { ...line, source }
      await expect(service.preview('admin', query)).rejects.toThrow('INVALID_REPORT_SOURCE')
    }
    expect(committed).toEqual([])
  })
  it('previews ten corrections, rejects missing reason and changed targets and rolls back the whole batch', async () => {
    const { service, query, config, committed, candidates } = adjustmentFixture()
    const preview = await service.preview('admin', query)
    expect(preview).toMatchObject({ count: 10, beforeVnd: '800000', afterVnd: '700000', deltaVnd: '-100000' })
    expect(committed).toHaveLength(0)
    const apply = (reason = 'Giá sai') => service.confirm('admin', query, preview.token, reason)
    await expect(apply(' ')).rejects.toThrow('REASON_REQUIRED')
    config.enabled = false
    await expect(apply()).rejects.toThrow('FORBIDDEN')
    config.enabled = true
    candidates[0] = { ...line, source: { ...job, id: 'other' } }
    await expect(apply()).rejects.toThrow('STALE_REVISION')
    candidates[0] = { ...line, source: { ...job, id: '0' } }
    config.fail = true
    await expect(apply()).rejects.toThrow('REMINDER_FAILED')
    expect(committed).toHaveLength(0)
    config.fail = false
    await apply()
    expect(committed).toEqual(['Giá sai', 'month', 'today'])
  })
  it('fills only missing prices in the effective range and never overwrites zero or a different service', async () => {
    const { service, query, candidates, committed } = adjustmentFixture()
    candidates[0] = { ...candidates[0]!, price: null }
    candidates[1] = { ...candidates[1]!, price: { ...price, amountVnd: '0' } }
    candidates[2] = {
      ...line,
      price: null,
      source: { ...job, id: '2', actualStart: query.until, work: [part('An', 1, 3), part('Binh', 3, 6)] }
    }
    candidates[3] = {
      ...line,
      price: null,
      key: { ...key, procedureId: 'Y' },
      source: { ...job, id: '3', procedureId: 'Y' }
    }
    const fill = { ...query, type: 'FILL', amountVnd: '80000' } as const
    const preview = await service.preview('admin', fill)
    expect(preview).toMatchObject({ count: 1, deltaVnd: '80000' })
    await service.confirm('admin', fill, preview.token)
    expect(committed).toEqual(['fill', 'month', 'today'])
    candidates[0] = line
    await expect(service.confirm('admin', fill, preview.token)).rejects.toThrow('STALE_REVISION')
  })
  it('requires trusted proof for the current complete export, clearing only that period', async () => {
    const { service, config, committed } = adjustmentFixture()
    const att = { exportId: 'file', sha256: 'digest', proof: 'ok' }
    await expect(service.confirmSave('admin', { ...att, proof: 'download' })).rejects.toThrow('FORBIDDEN')
    config.complete = false
    await expect(service.confirmSave('admin', att)).rejects.toThrow('INCOMPLETE_EXPORT')
    config.complete = true
    config.revision = '1'
    await expect(service.confirmSave('admin', att)).rejects.toThrow('STALE_REVISION')
    expect(committed).toEqual([])
    config.revision = '2'
    await service.confirmSave('admin', att)
    expect(committed).toEqual(['clear/today'])
  })
})
