import assert from 'node:assert/strict'
import { test } from 'node:test'
import { unzipSync, zipSync, strFromU8, strToU8 } from 'fflate'
import { periodWorkbook } from '../../dist/backend/infrastructure/excel/daily-workbook.js'
import { checkPeriodWorkbook } from './period-workbook-check.mjs'
import { checkPeriodAttribution } from './period-values.mjs'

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

test('Kỳ 3 · phát hiện tráo giá hoặc người dù tổng vẫn là 170.000 đồng', () => {
  const direct = { execution: 'A', method: 'MASSAGE', title: 'Xoa bóp', worker: 'T1' }
  const machine = { execution: 'B', method: 'ELECTRO_ACUPUNCTURE', title: 'Điện châm', worker: 'T2' }
  const phases = [direct, machine, machine, machine]
  const a = { id: 'A', service: 'Xoa bóp', amountVnd: '80000', people: ['T1'], recipients: ['T1'] }
  const b = { id: 'B', service: 'Điện châm', amountVnd: '90000', people: ['T2'], recipients: ['T2'] }
  const totals = [
    { employeeId: 'T1', procedureVnd: '80000' },
    { employeeId: 'T2', procedureVnd: '90000' }
  ]
  const check = (details, people = totals) => checkPeriodAttribution({ people }, details, phases)
  check([b, a])
  assert.throws(
    () =>
      check([
        { ...a, amountVnd: '90000' },
        { ...b, amountVnd: '80000' }
      ]),
    assert.AssertionError
  )
  assert.throws(
    () =>
      check([
        { ...a, recipients: ['T2'] },
        { ...b, recipients: ['T1'] }
      ]),
    assert.AssertionError
  )
  assert.throws(() => check([a, { ...b, people: ['T2', 'T2', 'T2'] }]), assert.AssertionError)
  assert.throws(
    () =>
      check(
        [a, b],
        [
          { ...totals[0], procedureVnd: '90000' },
          { ...totals[1], procedureVnd: '80000' }
        ]
      ),
    assert.AssertionError
  )
})
