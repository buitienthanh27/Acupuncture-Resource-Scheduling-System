import { daily, report } from './report-fixture.js'
import { it, expect } from 'vitest'
import { mkdtemp, writeFile, readFile, unlink, rmdir } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { persistDailyFile } from '../../src/desktop/daily-save.js'
import { api, auth, runtime, sessionFor, post, id, testLaunchKey } from './clinic-api.js'
import { employee } from './scheduling-fixture.js'
import { advance, reserve, simulateTime } from './execution-fixture.js'

it('EXE-09/11 late entries retain both clocks and a correction across local midnight invalidates both saved days', async () => {
  const pkg = (await runtime.query("SELECT id FROM service_packages WHERE code='PKG_M'")).rows[0].id
  const { steps, command, bed, segment } = await reserve(pkg)
  simulateTime()
  const worker = { employeeId: employee }
  const began = (await command(steps[0] + 'start', 1, worker).expect(200)).body.value.at
  const midnight = Math.ceil((began + 7 * 3600000 + 120000) / 86400000) * 86400000 - 7 * 3600000
  const day = (ts: number) => new Date(ts + 7 * 3600000).toISOString().slice(0, 10)
  const days = [day(midnight - 1), day(midnight)]
  advance((midnight + 180000 - began) / 60000)
  const late = await command(steps[0] + 'complete', 2, { ...worker, effectiveAt: midnight - 60000 }).expect(200)
  expect(late.body.value.at).toBe(midnight - 60000)
  expect(late.body.value.recordedAt).toBeGreaterThan(midnight)
  await command('finish-treatment', 3).expect(200)
  await command(bed + 'vacate', 4, { ...worker, startCleanup: true }).expect(200)
  advance(3)
  await command('confirm-cleanup', 5, { reservationId: segment }).expect(200)
  const row = (await runtime.query('SELECT id,effective_segments FROM treatment_session_steps')).rows[0]
  const direct = row.effective_segments[0]
  const dir = await mkdtemp(join(tmpdir(), 'cf-export-'))
  const path = join(dir, 'archived.xlsx')
  const saved: string[] = []
  const confirm = (exportId: string, sha256: string, proof: string, who = auth) =>
    who(post('/reports/daily-executions/' + exportId + '/saved'))
      .set('X-ClinicFlow-Save', proof)
      .send({ sha256 })
  const save = async (file: Awaited<ReturnType<typeof daily>>, status: number, who = auth) => {
    const name = join(dir, 'report-' + saved.length + '.xlsx')
    saved.push(name)
    await persistDailyFile(name, testLaunchKey, file, async (id, sha, proof) => {
      await confirm(id, sha, proof, who).expect(status)
      if (status === 204) await confirm(id, sha, proof, who).expect(204)
    })
    expect(await readFile(name)).toEqual(file.bytes)
  }
  const issued = await daily(days[0]!)
  expect(issued.rows).toHaveLength(1)
  const bytes = issued.bytes
  await writeFile(path, bytes)
  try {
    const correction = await command('corrections', 6, {
      ...worker,
      stepId: row.id,
      segmentId: direct.id,
      start: direct.start,
      end: midnight + 60000,
      evidence: 'Test'
    }).expect(200)
    expect(correction.body.value.dates).toEqual(days)
    const marked = await runtime.query(
      "SELECT entity_id FROM audit_logs WHERE action_code='DAILY_EXPORT_INVALIDATED' ORDER BY entity_id"
    )
    expect(marked.rows.map((x) => x.entity_id)).toEqual(days)
    const stale = await daily(days[1]!)
    const admin = await sessionFor('admin95', 'ADMIN')
    const edit = {
      ...worker,
      stepId: row.id,
      segmentId: direct.id,
      start: direct.start + 1000,
      end: midnight + 60000,
      evidence: 'Chỉnh giờ bắt đầu'
    }
    await command('corrections', 7, { ...edit, evidence: '   ' }, id(), admin).expect(422)
    const requestId = id()
    const change = () => command('corrections', 7, edit, requestId, admin)
    const changedStart = await change().expect(200)
    expect((await change().expect(200)).body).toEqual(changedStart.body)
    await command('corrections', 7, edit, id(), admin).expect(409)
    expect(changedStart.body.value.dates).toEqual([days[1]])
    const empty = await daily(days[0]!)
    expect(empty.rows).toHaveLength(0)
    const next = await daily(days[1]!)
    expect(next.rows).toHaveLength(1)
    const pending = await auth(api.get(report + 'daily-executions/pending')).expect(200)
    expect(pending.body.items.map((r: { date: string }) => r.date)).toEqual(days)
    expect(pending.body.items[1].revision).toBe(changedStart.body.revision)
    expect(pending.body.items[0].revision).toBe(correction.body.revision)
    expect(JSON.stringify(pending.body.items)).not.toContain(direct.employeeId)
    const reminders = async () => (await auth(api.get(report + 'daily-executions/pending')).expect(200)).body.items
    await save(stale, 409)
    await save(await daily(days[1]!, { employeeId: employee }), 422)
    await save(next, 403, await sessionFor('otherdesk', 'TEAM_LEAD'))
    await save({ ...next, bytes: Buffer.from('incomplete') }, 403)
    await expect(
      persistDailyFile(path, testLaunchKey, next, async () => {
        throw Error('unexpected')
      })
    ).rejects.toMatchObject({ code: 'EEXIST' })
    await auth(post('/reports/daily-executions/' + next.exportId + '/saved'))
      .send({ saved: true, path: 'test' })
      .expect(403)
    await confirm(next.exportId, '0'.repeat(64), '0'.repeat(64)).expect(403)
    expect(await reminders()).toHaveLength(2)
    await save(empty, 204)
    expect(await reminders()).toMatchObject([{ date: days[1] }])
    await save(next, 204)
    expect(await reminders()).toEqual([])
    const logs = await runtime.query(
      "SELECT * FROM audit_logs WHERE action_code='DAILY_EXPORT_SAVED' AND after_state ? 'exportId'"
    )
    expect(logs.rowCount).toBe(2)
    expect(JSON.stringify(logs.rows)).not.toContain(dir)
    expect(await readFile(path)).toEqual(bytes)
  } finally {
    for (const item of saved) await unlink(item)
    await unlink(path)
    await rmdir(dir)
  }
}, 15000)
