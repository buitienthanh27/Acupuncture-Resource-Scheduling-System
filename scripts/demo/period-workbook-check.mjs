// Only inspect the synthetic workbooks created by the local rehearsal.
import assert from 'node:assert/strict'
import { unzipSync, strFromU8 } from 'fflate'
import { JSDOM } from 'jsdom'
import { clinicDate } from '../../dist/backend/domain/shared/clinic-date.js'

export function sheetRows(bytes) {
  const xml = new JSDOM(strFromU8(bytes), { contentType: 'application/xml' })
  try {
    const doc = xml.window.document
    assert.equal(doc.querySelector('f, hyperlink'), null)
    return Array.from(doc.querySelectorAll('sheetData > row'), (row, i) =>
      Array.from(row.children, (cell, j) => {
        assert.equal(cell.getAttribute('r'), String.fromCharCode(65 + j) + (i + 1))
        return cell.textContent
      })
    )
  } finally {
    xml.window.close()
  }
}

const localTime = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', timeStyle: 'medium' })

export function checkPeriodWorkbook(bytes, period, key) {
  const { start, end, presentDays, policy, services } = period
  assert.equal(period.patientId, key.patientId)
  assert.equal(period.courseId, key.courseId)
  assert.deepEqual(period.missing, [])
  const files = unzipSync(bytes)
  const sheets = Object.keys(files)
    .filter((name) => name.startsWith('xl/worksheets/'))
    .sort()
  assert.deepEqual(sheets, ['xl/worksheets/sheet1.xml', 'xl/worksheets/sheet2.xml'])
  const [events, metadata] = sheets.map((name) => sheetRows(files[name]))
  assert.deepEqual(metadata, [
    ['Phạm vi', 'Hồ sơ nội bộ'],
    ['Mã bệnh nhân nội bộ', key.patientId],
    ['Mã đợt', key.courseId],
    ['Từ ngày', start],
    ['Đến ngày', end],
    ['Ngày có mặt', String(presentDays.length)],
    ['Cơ sở tính', policy.basis === 'CALENDAR' ? 'Ngày lịch' : 'Ngày điều trị'],
    ['Độ dài kỳ', String(policy.days)],
    ['Phiên bản chính sách', String(policy.version)],
    ['Loại kỳ', period.status === 'FINAL' ? 'Kỳ cuối' : 'Đến hạn'],
    ['Múi giờ', 'Asia/Ho_Chi_Minh']
  ])
  const expected = [['Ngày', 'Giờ hoàn tất', 'Nghiệp vụ', 'Mã lần thực hiện', 'Phiên bản']]
  const sorted = [...services].sort((a, b) => a.completedAt - b.completedAt || a.id.localeCompare(b.id))
  for (const day of [...new Set([...presentDays, ...sorted.map((s) => clinicDate(s.completedAt))])].sort()) {
    assert.ok(day >= start && day <= end)
    if (presentDays.includes(day)) expected.push([day, '', 'Có mặt', '', ''])
    for (const service of sorted.filter((s) => clinicDate(s.completedAt) === day)) {
      assert.equal(service.patientId, key.patientId)
      assert.equal(service.courseId, key.courseId)
      expected.push([
        day,
        localTime.format(service.completedAt),
        service.kind === 'EXAM' ? 'Khám' : 'Thủ thuật',
        service.id,
        String(service.version)
      ])
    }
  }
  assert.deepEqual(events, expected)
}
