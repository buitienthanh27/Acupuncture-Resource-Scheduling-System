import { periodWorkbook } from '../../src/backend/infrastructure/excel/daily-workbook.js'
import { ConfirmDailySave } from '../../src/backend/application/use-cases/reporting/confirm-save.js'
import { expect, it, vi } from 'vitest'
import { strFromU8, unzipSync } from 'fflate'
import { activity, dayStart } from '../../src/backend/domain/reporting/activity.js'
import { participation, staffContributions, dailyActivity } from '../../src/backend/domain/reporting/daily.js'
import { PreviewDailyTreatment } from '../../src/backend/application/use-cases/reporting/daily-export.js'
import { GetCourseOverruns, GetPendingExports } from '../../src/backend/application/use-cases/reporting/lists.js'
import { settings } from '../../src/backend/config/settings.js'

import { prepare, sample, date, part, start } from '../reporting-profile.js'

it('RPT-02 biểu đồ tính một lần cho mỗi thủ thuật, tách nhập bù, bỏ lần dừng và giữ mốc nửa đêm Việt Nam', () => {
  const origin = dayStart(date)
  const event = {
    sessionId: 's',
    procedureExecutionId: 'e',
    employeeId: 'a',
    procedureId: 'm',
    finishedAt: origin,
    isBackfill: false,
    executionStatus: 'COMPLETED' as const
  }
  const result = dailyActivity(date, [
    event,
    { ...event, employeeId: 'b' },
    { ...event, procedureExecutionId: 'h', isBackfill: true },
    { ...event, sessionId: 'other', finishedAt: origin + 86400000 - 1 },
    { ...event, procedureExecutionId: 'z', executionStatus: 'INTERRUPTED' }
  ])
  expect(result.methods).toEqual([{ id: 'm', count: 3 }])
  expect(result.backfill).toBe(1)
  expect(result.completed.counts).toEqual([1, ...Array(22).fill(0), 1])
})
it('RPT-01 chia kỳ dài thành tối đa 24 cột, loại đúng mốc cuối và giữ cột ngắn cuối', () => {
  const end = 31 * 86400000
  const chart = activity(0, end)
  for (const t of [-1, 0, end - 1, end]) chart.add(t)
  expect(chart.series.counts).toEqual([1, ...Array(14).fill(0), 1])
})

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
it('POS-31 counts once per participating employee, even on return, and separates backfill', () => {
  const second = { ...sample, employeeId: 'b' }
  const people = [
    sample,
    second,
    sample,
    { ...sample, sessionId: 'another', isBackfill: true },
    { ...second, procedureExecutionId: 'stopped', executionStatus: 'INTERRUPTED' as const }
  ]
  expect(staffContributions(people)).toEqual([
    { employeeId: 'a', completed: 2, backfill: 1 },
    { employeeId: 'b', completed: 1, backfill: 0 }
  ])
  expect(staffContributions(people, 'b')).toEqual([{ employeeId: 'b', completed: 1, backfill: 0 }])
  expect(staffContributions(people, 'unknown')).toEqual([])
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
      completedExecutions: 51,
      contributions: [{ employeeId: 'a', completed: 51, backfill: 0 }]
    })
    expect(result.activity?.completed.counts.reduce((sum, value) => sum + value, 0)).toBe(51)
    expect(result.activity?.methods).toEqual([{ id: 'p', count: 51 }])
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
  expect(result).not.toHaveProperty('contributions')
  expect(result).not.toHaveProperty('activity')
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

it('POS-26-S3 Excel nội bộ tách ngày đến và giờ thực hiện, giữ phiên bản, không thêm buổi', async () => {
  const key = { patientId: 'patient-mock', courseId: 'course-mock' }
  const bytes = await periodWorkbook(
    {
      ...key,
      start: '2026-03-02',
      end: '2026-03-04',
      status: 'FINAL',
      policy: { basis: 'TREATMENT', days: 7, version: 12 },
      presentDays: ['2026-03-02'],
      missing: [],
      services: [
        { ...key, id: 'mock-step', kind: 'TREATMENT', completedAt: Date.parse('2026-03-02T17:01:00Z'), version: 13 },
        { ...key, id: 'mock-exam', kind: 'EXAM', completedAt: Date.parse('2026-03-02T16:40:00Z'), version: 14 }
      ]
    },
    new AbortController().signal
  )
  const files = unzipSync(bytes)
  const table = strFromU8(files['xl/worksheets/sheet1.xml']!)
  const metadata = strFromU8(files['xl/worksheets/sheet2.xml']!)
  expect(table.match(/<row /g)).toHaveLength(4)
  expect(table).toMatch(/Có mặt.*23:40:00.*Khám.*mock-exam.*2026-03-03.*00:01:00.*Thủ thuật.*mock-step/s)
  expect(table).not.toMatch(/2026-03-04|<f[ >]|hyperlink/)
  for (const text of ['patient-mock', 'course-mock', 'Ngày điều trị', 'Kỳ cuối', 'Asia/Ho_Chi_Minh', '2026-03-04'])
    expect(metadata).toContain(text)
})
