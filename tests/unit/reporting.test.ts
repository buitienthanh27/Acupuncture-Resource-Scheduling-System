import { ConfirmDailySave } from '../../src/backend/application/use-cases/reporting/confirm-save.js'
import { expect, it, vi } from 'vitest'
import { strFromU8, unzipSync } from 'fflate'
import { participation } from '../../src/backend/domain/reporting/daily.js'
import { PreviewDailyTreatment } from '../../src/backend/application/use-cases/reporting/daily-export.js'
import { GetCourseOverruns, GetPendingExports } from '../../src/backend/application/use-cases/reporting/lists.js'
import { settings } from '../../src/backend/config/settings.js'

import { prepare, sample, date, part, start } from '../reporting-profile.js'

it('RPT-02 combines only effective direct intervals, without turning monitor or missing history into direct time', () => {
  const monitor = { ...part, role: 'MONITOR', direct: false, end: start + 600000 }
  const result = participation(
    [monitor, part, { ...part, start: start + 60000 }, { ...part, start: start + 240000, end: start + 300000 }],
    false
  )
  expect(result).toMatchObject({ actualStartedAt: start, actualEndedAt: monitor.end, actualDirectMinutes: 3 })
  expect(participation([monitor], false).actualDirectMinutes).toBe(0)
  expect(participation([part], true).actualDirectMinutes).toBeNull()
  expect(() => participation([{ ...part, end: 0 }], false)).toThrow('INVALID_REPORT_SOURCE')
})
it('RPT-02 string cells retain special prefixes and versioned names even when the employee has left', async () => {
  const { runExport, record } = prepare()
  const { bytes } = await runExport()
  const files = unzipSync(bytes)
  const sheet = strFromU8(files['xl/worksheets/sheet1.xml']!)
  for (const prefix of ['=1+1', '+Nguyễn &amp; Đào', '-D', '@x', 'Bản cũ', 'Nhân viên'])
    expect(sheet).toContain('t="inlineStr"><is><t xml:space="preserve">' + prefix + '</t>')
  expect(sheet).not.toMatch(/Bản khác|<f[ >]|hyperlink/)
  expect(record).toHaveBeenCalledOnce()
  expect(JSON.stringify(record.mock.calls)).not.toContain('Nguyễn')
  const wrong = prepare([{ ...sample, procedureId: 'other' }])
  await expect(wrong.runExport()).rejects.toThrow('INVALID_REPORT_SOURCE')
  expect(wrong.record).not.toHaveBeenCalled()
})
it('7.46 counts completions across pages, excluding patients with only interruptions but keeping their rows', async () => {
  const rows = Array.from({ length: 51 }, (_, i) => ({
    ...sample,
    procedureExecutionId: String(i),
    patientCode: i === 50 ? 'B' : 'A'
  }))
  rows.push({ ...sample, procedureExecutionId: 'stopped', patientCode: 'C', executionStatus: 'INTERRUPTED' })
  const { d } = prepare(rows)
  const preview = new PreviewDailyTreatment({ ...d, limit: 60 })
  for (const page of [1, 2]) {
    const result = await preview.execute('desk', { date }, new AbortController().signal, page)
    expect(result).toMatchObject({
      patients: 3,
      rowCount: 52,
      distinctExecutions: 52,
      completedPatients: 2,
      completedExecutions: 51
    })
    expect(result.rows).toHaveLength(page === 1 ? 50 : 2)
  }
})
it('RPT-02 limit applies after grouping, never silently truncates, and abort prevents issuance', async () => {
  expect(settings({ CLINICFLOW_EXPORT_MAX_ROWS: '3' }).exportMaxRows).toBe(3)
  expect(() => settings({ CLINICFLOW_EXPORT_MAX_ROWS: '0' })).toThrow()
  const many = prepare([sample, { ...sample, procedureExecutionId: 'other' }])
  const write = vi.spyOn(many.d.writer, 'write')
  const result = await new PreviewDailyTreatment(many.d).execute('desk', { date }, new AbortController().signal, 1)
  expect(result).toMatchObject({ limited: true, rows: [], employees: [{ id: 'a' }], procedures: [{ id: 'p' }] })
  expect(result).not.toHaveProperty('rowCount')
  await expect(many.runExport()).rejects.toThrow('EXPORT_LIMIT_EXCEEDED')
  expect(write).not.toHaveBeenCalled()
  expect(many.record).not.toHaveBeenCalled()
  const cancelled = prepare()
  const encode = cancelled.d.writer.write.bind(cancelled.d.writer)
  cancelled.d.writer.write = (data, signal) => {
    const result = encode(data, signal)
    cancelled.abort.abort()
    return result
  }
  await expect(cancelled.runExport()).rejects.toMatchObject({ name: 'AbortError' })
  expect(cancelled.record).not.toHaveBeenCalled()
})
it('RPT-02/03/04 denies missing permission before any data read and binds issuance to the same session', async () => {
  const { runExport, d, record, access } = prepare()
  const read = vi.spyOn(d.clinical, 'participants')
  access.mockRejectedValueOnce(new Error('FORBIDDEN'))
  await expect(runExport()).rejects.toThrow('FORBIDDEN')
  expect(read).not.toHaveBeenCalled()
  access.mockResolvedValueOnce({ sessionId: 'desk' }).mockResolvedValueOnce({ sessionId: 'other' })
  await expect(runExport()).rejects.toThrow('UNAUTHENTICATED')
  expect(record).not.toHaveBeenCalled()
  await new GetCourseOverruns(d).execute('actor', { limit: 1 })
  expect(access).toHaveBeenLastCalledWith(expect.anything(), 'actor', 'reports:read', false)
  await new GetPendingExports(d).execute('actor')
  expect(access).toHaveBeenLastCalledWith(expect.anything(), 'actor', 'reports:daily-execution:export', false)
})

it('RPT-04 rejects a prior epoch, old signature and mismatched revision, then records an intact full-day save once', async () => {
  const { d, record } = prepare()
  const input = { exportId: 'id', sha256: 'hash', proof: 'test' }
  const issued = {
    actor: 'actor',
    sessionId: 'desk',
    epoch: 'old',
    day: date,
    sha256: 'hash',
    revision: '18',
    correctionRevision: '17',
    employeeId: null,
    procedureId: null,
    saved: false
  }
  d.issued = async () => issued
  const save = () => new ConfirmDailySave(d).execute('actor', input)
  await expect(save()).rejects.toThrow('FORBIDDEN')
  d.trusted = () => true
  await expect(save()).rejects.toThrow('FORBIDDEN')
  issued.epoch = 'epoch'
  await expect(save()).rejects.toThrow('STALE_REVISION')
  expect(record).not.toHaveBeenCalled()
  d.corrections = async () => '17'
  await save()
  issued.saved = true
  await save()
  expect(record).toHaveBeenCalledOnce()
})
