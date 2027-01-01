// OC-07 · synthetic completion events through the public service port, then the actual report API.
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { unzipSync } from 'fflate'
import { sheetRows } from './period-workbook-check.mjs'
import { PgUnitOfWork } from '../../dist/backend/infrastructure/database/pg-unit-of-work.js'
import { PgServiceLedger } from '../../dist/backend/infrastructure/repositories/reporting/service-ledger.js'
import { PgServiceRates } from '../../dist/backend/infrastructure/repositories/resources/service-rates.js'
import { serviceCompletion } from '../../dist/backend/application/use-cases/reporting/service-completion.js'
import { clinicDate } from '../../dist/backend/domain/shared/clinic-date.js'

const minute = 60000

export async function seedHandoffValues(db) {
  const uow = new PgUnitOfWork(db.pool)
  const ledger = new PgServiceLedger(uow.resolve)
  const capture = serviceCompletion(new PgServiceRates(uow.resolve, (tx, start) => ledger.policies(tx, start)), ledger)
  const midnight = Date.parse(clinicDate(Date.now()) + 'T00:00:00+07:00') - 86400000
  const day = clinicDate(midnight)
  const { cases, workers } = await uow.run(async (tx) => {
    const client = uow.resolve(tx)
    const {
      rows: [seed]
    } = await client.query(`SELECT
      (SELECT id FROM users WHERE username='owner') AS actor,
      (SELECT id FROM procedures WHERE code='MOXIBUSTION') AS method,
      ARRAY(SELECT id FROM visits ORDER BY id LIMIT 7) AS visits
      WHERE current_schema() ~ '^cf_demo_[0-9a-f]{32}$'`)
    assert.ok(seed?.actor && seed.method && seed.visits.length === 7)
    const { rows: workers } = await client.query(`SELECT id,code||' · '||full_name AS name FROM employees
        WHERE code IN ('CF7-T1','CF7-T2','CF7-T3','CF7-T4') ORDER BY code`)
    assert.equal(workers.length, 4)
    const [a, b, c, recorder] = workers.map((w) => w.id)
    for (const version of [1, 2]) {
      const from = midnight - (2 - version) * 86400000
      await client.query(
        `INSERT INTO service_prices(id,kind,procedure_id,version,effective,amount_vnd,created_by)
        VALUES(uuidv4(),'PROCEDURE',$1,$2,tstzrange($3,$4,'[)'),$5,$6)`,
        [
          seed.method,
          version,
          new Date(from),
          version === 1 ? new Date(midnight) : null,
          version === 1 ? '100001' : '90000',
          seed.actor
        ]
      )
      await client.query(
        'INSERT INTO service_share_policies(version,mode,phases,changed_at,actor) VALUES($1,$2,$3,$4,$5)',
        [version, version === 1 ? 'A' : 'C', { [seed.method]: 'DIRECT' }, new Date(from - 3600000), seed.actor]
      )
    }
    const cases = []
    function add(offset, segments, breaks, finisher, shares) {
      const start = midnight + offset * minute
      const phaseId = randomUUID()
      const at = (n) => start + n * minute
      const work = segments.map(([employeeId, begin, end, main = true, role = 'DIRECT']) => ({
        employeeId,
        start: at(begin),
        end: at(end),
        phaseId: main ? phaseId : randomUUID(),
        role
      }))
      const completedAt = Math.max(...work.map((w) => w.end))
      work.push({ employeeId: recorder, start, end: completedAt, phaseId, role: 'RECORDER' })
      const source = {
        kind: 'PROCEDURE',
        id: randomUUID(),
        status: 'COMPLETED',
        procedureId: seed.method,
        visitId: seed.visits[cases.length],
        actualStart: start,
        completedAt,
        work,
        primary: finisher ? { phaseId, finishedBy: finisher } : null,
        gaps: breaks.map(([begin, end]) => ({ phaseId, start: at(begin), end: at(end) }))
      }
      cases.push({ source, shares: shares.map(([employeeId, amountVnd]) => ({ employeeId, amountVnd })) })
    }
    // Before midnight, return to the first technician. Remainder goes by first effective participation, not UUID.
    add(
      -20,
      [
        [c, 0, 5],
        [b, 5, 10],
        [a, 10, 15],
        [c, 15, 20]
      ],
      [],
      c,
      [
        [c, '33334'],
        [b, '33334'],
        [a, '33333']
      ]
    )
    // The supervisor really worked. The recorder, transporter and cleaner did not perform either phase.
    add(
      -1,
      [
        [b, 0, 2],
        [c, 2, 6, false, 'SUPERVISION'],
        [b, 6, 8, false],
        [recorder, 0, 1, false, 'TRANSPORT'],
        [recorder, 7, 8, false, 'CLEANUP'],
        [a, 0, 8, false, 'ASSIGNED']
      ],
      [],
      b,
      [
        [b, '50001'],
        [c, '50000']
      ]
    )
    // Exact midnight starts policy C. A returns for six minutes. A separate phase does not determine the winner.
    add(
      0,
      [
        [a, 0, 8],
        [b, 8, 20],
        [a, 20, 26],
        [c, 26, 46, false]
      ],
      [],
      a,
      [[a, '90000']]
    )
    // Two overlapping pauses form one five-minute gap. A has nine effective minutes, B has ten.
    add(
      60,
      [
        [a, 0, 14],
        [b, 14, 24],
        [c, 24, 26]
      ],
      [
        [2, 5],
        [4, 7]
      ],
      c,
      [[b, '90000']]
    )
    add(
      90,
      [
        [a, 0, 10],
        [b, 10, 20],
        [c, 20, 22]
      ],
      [],
      c,
      []
    )
    add(
      120,
      [
        [a, 0, 10],
        [b, 10, 20]
      ],
      [],
      b,
      [[b, '90000']]
    )
    add(150, [[c, 0, 20]], [], null, [])
    for (const status of ['PLANNED', 'RUNNING', 'INTERRUPTED']) {
      await capture.completed(tx, { ...cases[0].source, status, completedAt: null })
    }
    assert.equal((await client.query('SELECT count(*)::int AS n FROM service_value_entries')).rows[0].n, 0)
    for (const { source } of cases.slice(1)) {
      await capture.completed(tx, source)
      await capture.completed(tx, source)
    }
    return { cases, workers }
  })
  // Two simultaneous writes of the same three-technician execution must use one ledger entry.
  const { source } = cases[0]
  const finish = () => uow.run((tx) => capture.completed(tx, source))
  await Promise.all([finish(), finish()])
  const wrongWorker = structuredClone(source)
  wrongWorker.work[0].employeeId = workers[3].id
  await assert.rejects(
    uow.run((tx) => capture.completed(tx, wrongWorker)),
    { code: 'STALE_REVISION' }
  )
  await assert.rejects(
    uow.run((tx) => capture.completed(tx, { ...source, visitId: cases[1].source.visitId })),
    { code: 'STALE_REVISION' }
  )
  const { rows } = await db.pool.query('SELECT source_id,basis,allocation,revision FROM service_value_entries')
  assert.equal(rows.length, cases.length)
  return { cases, workers, rows, day }
}

export function verifyHandoffValues({ cases, workers, rows, day }, report) {
  assert.equal(report.details.length, cases.length)
  const names = new Map(workers.map((w) => [w.id, w.name]))
  for (const [index, { source, shares }] of cases.entries()) {
    const row = rows.find((r) => r.source_id === source.id)
    assert.equal(row.revision, 1)
    assert.deepEqual(row.basis.source, source)
    assert.equal(row.basis.day, day)
    assert.equal(row.basis.policy.mode, index >= 2 ? 'C' : 'A')
    assert.equal(row.basis.price.version, index >= 2 ? 2 : 1)
    assert.deepEqual(row.allocation, { shares, unassignedVnd: shares.length ? '0' : '90000' })
    const detail = report.details.find((d) => d.id === source.id)
    assert.equal(detail.amountVnd, index >= 2 ? '90000' : '100001')
    assert.deepEqual(
      detail.recipients,
      shares.map((s) => names.get(s.employeeId))
    )
    assert.ok(!detail.people.includes(workers[3].name))
    if (index === 1) assert.deepEqual(detail.people, [workers[1].name, workers[2].name])
  }
  assert.equal(report.totals.knownVnd, '650002')
  assert.equal(report.unassignedVnd, '180000')
  assert.deepEqual(
    new Map(report.people.map((w) => [w.employeeId, w.totalVnd])),
    new Map(workers.slice(0, 3).map((w, i) => [w.name, ['123333', '263335', '83334'][i]]))
  )
  return names
}

export async function checkHandoffs(db, station) {
  const owner = await station('owner')
  const sample = await seedHandoffValues(db)
  const { cases, workers, day } = sample
  const view = await owner.valueResponse(day, day)
  assert.equal(view.status(), 200)
  const { report, snapshotId } = await view.json()
  const names = verifyHandoffValues(sample, report)
  assert.deepEqual(await owner.values(day, day), report)
  const file = await owner.post('reports/services/export', { from: day, to: day, snapshotId })
  assert.equal(file.status(), 200)
  const bytes = await file.body()
  const sheets = unzipSync(bytes)
  assert.deepEqual(sheetRows(sheets['xl/worksheets/sheet1.xml'])[1].slice(3), ['7', '7', '0', '650002', '180000'])
  const details = sheetRows(sheets['xl/worksheets/sheet5.xml']).slice(1)
  assert.equal(details.length, cases.length)
  for (const { source, shares } of cases) {
    const detail = details.find((row) => row[2] === source.id)
    assert.equal(detail[5], shares.map((s) => names.get(s.employeeId)).join(', '))
    assert.ok(!detail[4].includes(workers[3].name))
  }
  if (process.env.CLINICFLOW_SHOTS) {
    await mkdir(process.env.CLINICFLOW_SHOTS, { recursive: true })
    await writeFile(join(process.env.CLINICFLOW_SHOTS, 'handoffs.xlsx'), bytes)
  }
  console.log(
    '1.17 · seven services, 650002 known = 470002 attributed + 180000 pending. A/C, replay, mismatched visit, pauses and ties OK.'
  )
}
