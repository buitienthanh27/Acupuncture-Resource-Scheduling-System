// OC-07 · cross-check the isolated three-period course against actual M08 usage and Excel.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { unzipSync } from 'fflate'
import { sheetRows } from './period-workbook-check.mjs'

export async function checkCourseValues({ day, separateMachine, station, sql, move }, owner, phase) {
  const from = day(1)
  const to = day(21)
  const count = separateMachine ? 1 : 0
  const extra = separateMachine ? '12000' : '0'
  const total = separateMachine ? '422000' : '410000'
  const route = 'reports/services/export'
  const leader = await station('leader')
  const guide = await station('guide', 'GUIDE')
  const check = async (name, expectedDay) => {
    const view = await owner.valueResponse(from, to)
    assert.equal(view.status(), 200)
    const { report, snapshotId } = await view.json()
    assert.deepEqual(report, await owner.values(from, to))
    assert.deepEqual(report.byKind.MACHINE, { count, priced: count, missing: 0, knownVnd: extra })
    assert.equal(report.byKind.PROCEDURE.knownVnd, '410000')
    assert.equal(report.totals.knownVnd, total)
    assert.equal(report.totals.count, 5 + count)
    assert.equal(report.unassignedVnd, extra)
    assert.equal(
      report.people.reduce((sum, row) => sum + BigInt(row.totalVnd), 0n),
      410000n
    )
    assert.equal(report.details.find((row) => row.id === move.sourceId).day, expectedDay)
    const [entry] = await sql(
      "SELECT basis->'source'->'machines' AS pins FROM service_value_entries WHERE source_id=$1 AND kind='PROCEDURE'",
      [phase.execution]
    )
    assert.equal(entry.pins.length, count)
    const machines = report.details.filter((row) => row.service === 'Máy · M08')
    assert.equal(machines.length, count)
    if (separateMachine) {
      const [pin] = entry.pins
      assert.equal(phase.machine_id, separateMachine)
      const [price] = await sql('SELECT id FROM service_prices WHERE machine_id=$1 AND version=1', [separateMachine])
      assert.deepEqual(pin, {
        machineId: separateMachine,
        stepId: phase.step,
        actualStart: +phase.actual_started_at,
        priceId: price.id,
        version: 1,
        amountVnd: extra
      })
      assert.deepEqual(machines[0], {
        day: to,
        id: phase.step + '-' + separateMachine,
        service: 'Máy · M08',
        amountVnd: extra,
        people: [],
        recipients: []
      })
    }
    const params = { from, to, snapshotId }
    for (const forbidden of [
      await leader.post(route, params),
      await guide.valueResponse(from, to),
      await guide.post(route, params)
    ]) {
      assert.ok([403, 404].includes(forbidden.status()), 'Unexpected report access: ' + forbidden.status())
      assert.doesNotMatch(await forbidden.text(), /knownVnd|amountVnd|<worksheet|employeeId|\.xlsx/)
    }
    const response = await owner.post(route, params)
    assert.equal(response.status(), 200)
    assert.equal(response.headers()['x-report-snapshot'], snapshotId)
    const bytes = await response.body()
    const sheets = unzipSync(bytes)
    const rows = (index) => sheetRows(sheets['xl/worksheets/sheet' + index + '.xml']).slice(1)
    assert.deepEqual(rows(1)[0], ['Tất cả', from, to, String(5 + count), String(5 + count), '0', total, extra])
    assert.deepEqual(
      rows(4),
      report.people.map((p) => [p.employeeId, p.examVnd, p.procedureVnd, p.totalVnd])
    )
    assert.deepEqual(
      rows(5),
      report.details.map((d) => [d.day, d.service, d.id, d.amountVnd, d.people.join(', '), d.recipients.join(', ')])
    )
    if (process.env.CLINICFLOW_SHOTS) {
      await mkdir(process.env.CLINICFLOW_SHOTS, { recursive: true })
      await writeFile(join(process.env.CLINICFLOW_SHOTS, 'prices-' + name + '.xlsx'), bytes)
    }
    return { params, people: report.people, machines }
  }
  const before = await check('before', day(8))
  return async () => {
    const stale = await owner.post(route, before.params)
    assert.equal(stale.status(), 409)
    const after = await check('after', day(7))
    assert.notEqual(after.params.snapshotId, before.params.snapshotId)
    assert.deepEqual(after.people, before.people)
    assert.deepEqual(after.machines, before.machines)
    console.log(
      '1.17 · M08 ' + extra + ', staff 410000, total ' + total + ' before/after. Stale and denied exports blocked.'
    )
  }
}
