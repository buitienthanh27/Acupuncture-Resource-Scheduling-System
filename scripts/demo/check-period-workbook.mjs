import assert from 'node:assert/strict'
import { test } from 'node:test'
import { unzipSync, zipSync, strFromU8, strToU8 } from 'fflate'
import { periodWorkbook } from '../../dist/backend/infrastructure/excel/daily-workbook.js'
import { checkPeriodWorkbook } from './period-workbook-check.mjs'

const key = { patientId: 'TEST-P1', courseId: 'TEST-C1' }
const sample = {
  ...key,
  start: '2026-03-01',
  end: '2026-03-03',
  presentDays: ['2026-03-01', '2026-03-03'],
  policy: { days: 7, version: 2, basis: 'TREATMENT' },
  status: 'FINAL',
  missing: [],
  services: [
    { ...key, id: 'TEST-B', version: 2, kind: 'TREATMENT', completedAt: Date.parse('2026-03-02T00:01:00+07:00') },
    { ...key, id: 'TEST-A', version: 1, kind: 'EXAM', completedAt: Date.parse('2026-03-01T23:59:00+07:00') }
  ]
}
const bytes = await periodWorkbook(sample, new AbortController().signal)

test('Excel kỳ · ngày có mặt, khám và hoàn tất qua nửa đêm đúng giờ Việt Nam', () => {
  checkPeriodWorkbook(bytes, sample, key)
})

test('Từ chối sai người, sai đợt, sai phiên bản, sai ngày và dữ liệu chưa đủ', () => {
  for (const diff of [
    { patientId: 'TEST-P2' },
    { courseId: 'TEST-C2' },
    { policy: { ...sample.policy, version: 3 } },
    { start: '2026-03-02' },
    { presentDays: ['2026-03-02', '2026-03-03'] },
    { services: sample.services.map((s) => ({ ...s, patientId: 'TEST-P2' })) },
    { services: sample.services.map((s) => ({ ...s, version: 4 })) },
    { missing: [{ day: sample.start, code: 'UNCHECKED_STEP' }] }
  ]) {
    assert.throws(() => checkPeriodWorkbook(bytes, { ...sample, ...diff }, { ...key, ...diff }))
  }
})

test('Từ chối tệp lỗi, dữ liệu thừa, sai giờ hoặc thiếu trang', () => {
  const files = unzipSync(bytes)
  const data = 'xl/worksheets/sheet1.xml'
  const changed = strFromU8(files[data]).replace('00:01:00', '00:02:00')
  for (const file of [
    new Uint8Array(0),
    zipSync({ ...files, 'xl/worksheets/sheet3.xml': files[data] }),
    zipSync({ ...files, [data]: strToU8(changed) }),
    zipSync({ [data]: files[data] })
  ]) {
    assert.throws(() => checkPeriodWorkbook(file, sample, key))
  }
})
