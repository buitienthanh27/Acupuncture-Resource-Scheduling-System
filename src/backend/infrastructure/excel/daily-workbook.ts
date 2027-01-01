import { setImmediate } from 'node:timers/promises'
import { DomainError } from '../../domain/shared/domain-error.js'
import type { ValueReport } from '../../application/use-cases/reporting/service-report.js'
import { strToU8, zip, type Zippable } from 'fflate'
import type { AggregateTable, DailySnapshot, KpiWriterPort, XlsxWriterPort } from '../../application/ports/reporting.js'
import type { DailyRow } from '../../domain/reporting/daily.js'
import type { DischargeRow, PeriodContent } from '../../application/contracts/reporting.js'

const columns = [
  'reportDate',
  'patientCode',
  'patientName',
  'employeeCode',
  'employeeName',
  'methodCode',
  'methodName',
  'diagnosisCode',
  'diagnosisName',
  'actualStartedAt',
  'actualEndedAt',
  'rolesPerformed',
  'actualDirectMinutes',
  'sessionId',
  'procedureExecutionId',
  'executionStatus',
  'isBackfill'
] as const satisfies readonly (keyof DailyRow)[]
const ns = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const bookType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.'
const timezone = 'Asia/Ho_Chi_Minh'
const local = new Intl.DateTimeFormat('sv-SE', {
  timeZone: timezone,
  dateStyle: 'short',
  timeStyle: 'medium',
  hourCycle: 'h23'
})
function serial(time: number) {
  // Excel stores local wall time as days since 1899-12-30, without an offset.
  const stamp = local.format(time).replace(' ', 'T') + 'Z'
  return (Date.parse(stamp) + (time % 1000)) / 86400000 + 25569
}
function text(value: string) {
  return (
    value
      .replace(/_x[\da-f]{4}_/gi, (s) => '_x005F_' + s.slice(1))
      // Keep tabs, line breaks and printable text, including supplementary Unicode characters.
      .replace(/[^\t\n\r\u0020-\ufffd\u{10000}-\u{10ffff}]/gu, '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
  )
}
function row(i: number, values: readonly (string | number | boolean | null)[], daily = false) {
  return (
    '<row r="' +
    i +
    '"' +
    (i === 1 ? ' ht="23" customHeight="1"' : '') +
    '>' +
    values
      .map((v, j) => {
        const cell = '<c r="' + String.fromCharCode(65 + j) + i + '"'
        if (v === null) return cell + '/>'
        if (typeof v === 'boolean') return cell + ' t="b"><v>' + Number(v) + '</v></c>'
        if (typeof v === 'number') {
          const date = daily && (j === 9 || j === 10)
          return cell + ' s="' + (date ? 2 : daily ? 3 : 0) + '"><v>' + (date ? serial(v) : v) + '</v></c>'
        }
        // An inline string has no formula or hyperlink relationship, even for "=..." input.
        return (
          cell + ' s="' + (i === 1 ? 1 : 0) + '" t="inlineStr"><is><t xml:space="preserve">' + text(v) + '</t></is></c>'
        )
      })
      .join('') +
    '</row>'
  )
}
function sheet(widths: number[]) {
  return (
    '<worksheet xmlns="' +
    ns +
    '"><sheetViews><sheetView workbookViewId="0">' +
    '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' +
    '<cols>' +
    widths
      .map((w, i) => '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>')
      .join('') +
    '</cols><sheetData>'
  )
}
const styles = `<styleSheet xmlns="${ns}">
<numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy-mm-dd hh:mm:ss"/></numFmts>
<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FF104D48"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="4"><xf xfId="0"/><xf xfId="0" fontId="1" fillId="2" applyFont="1" applyFill="1"/>
<xf xfId="0" numFmtId="164" applyNumberFormat="1"/><xf xfId="0" numFmtId="2" applyNumberFormat="1"/></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`
function relationships(entries: string[][]) {
  return (
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    entries
      .map(
        ([type, target], i) =>
          '<Relationship Id="rId' + (i + 1) + '" Type="' + rel + '/' + type + '" Target="' + target + '"/>'
      )
      .join('') +
    '</Relationships>'
  )
}
function archive(files: Zippable, signal: AbortSignal) {
  return new Promise<Uint8Array>((resolve, reject) => {
    signal.throwIfAborted()
    const stop = zip(files, { level: 3 }, (error, data) => {
      signal.removeEventListener('abort', abort)
      if (error) reject(error)
      else resolve(data)
    })
    function abort() {
      stop()
      reject(signal.reason)
    }
    signal.addEventListener('abort', abort, { once: true })
  })
}
function shifts(item: DailyRow) {
  return item.staff
    .map(
      (person) =>
        person.employeeCode +
        ' · ' +
        person.employeeName +
        ' · ' +
        (item.isBackfill
          ? 'Thiếu giờ riêng'
          : person.periods.map((p) => p.role + ' ' + local.format(p.start) + ' – ' + local.format(p.end)).join(', '))
    )
    .join(' | ')
}

export class DailyWorkbook implements XlsxWriterPort {
  async discharges(items: DischargeRow[], details: DailyRow[], signal: AbortSignal) {
    const lines = [
      sheet([40, 18, 30, 14, 12, 18, 18, 18, 24, 24, 34, 34, 15, 15, 30, 30]),
      row(1, [
        'Mã đợt nội bộ',
        'Mã bệnh nhân',
        'Họ tên',
        'Năm sinh',
        'Đợt',
        'Ngày vào',
        'Hoàn thiện',
        'Ngày ra',
        'Trạng thái',
        'Mốc lọc',
        'Bệnh chính',
        'Bệnh kèm',
        'Đã làm',
        'Được duyệt',
        'Bác sĩ',
        'Người xác nhận ra viện'
      ])
    ]
    for (const [i, r] of items.entries()) {
      if (i % 250 === 0) await setImmediate(undefined, { signal })
      lines.push(
        row(i + 2, [
          r.courseId,
          r.patientCode,
          r.patientName,
          r.birthYear,
          r.courseNo,
          r.admitted,
          r.checked,
          r.discharged,
          r.discharged ? 'Đã ra viện' : 'Chờ ra viện',
          r.discharged ? 'Ngày ra viện' : 'Ngày hoàn thiện',
          r.diagnosis,
          r.secondary.join(', '),
          r.completed,
          r.total,
          r.doctor,
          r.recordedBy
        ])
      )
    }
    lines.push('</sheetData><autoFilter ref="A1:P' + (items.length + 1) + '"/></worksheet>')
    const second = [
      sheet([40, 18, 28, 16, 18, 24, 24, 24, 90, 18, 40]),
      row(1, [
        'Mã đợt nội bộ',
        'Mã bệnh nhân',
        'Họ tên',
        'Ngày',
        'Mã thủ thuật',
        'Thủ thuật',
        'Bắt đầu',
        'Kết thúc',
        'Nhân viên và giờ tham gia',
        'Kết quả',
        'Mã lượt'
      ])
    ]
    for (const [i, e] of details.entries()) {
      if (i % 250 === 0) await setImmediate(undefined, { signal })
      second.push(
        row(i + 2, [
          e.courseId,
          e.patientCode,
          e.patientName,
          e.reportDate,
          e.methodCode,
          e.methodName,
          local.format(e.actualStartedAt),
          local.format(e.actualEndedAt),
          shifts(e),
          e.executionStatus === 'COMPLETED' ? 'Hoàn tất' : 'Gián đoạn',
          e.visitId
        ])
      )
    }
    second.push('</sheetData><autoFilter ref="A1:K' + (details.length + 1) + '"/></worksheet>')
    return workbook('Tổng hợp ra viện', lines, [], signal, second.join(''))
  }
  async write(data: DailySnapshot, signal: AbortSignal) {
    signal.throwIfAborted()
    const lines = [
      sheet([16, 18, 28, 20, 28, 18, 30, 19, 28, 24, 24, 36, 24, 40, 40, 21, 15, 90, 40, 40]),
      row(1, [...columns, 'Nhân viên và giờ tham gia', 'Mã đợt nội bộ', 'Mã lượt'])
    ]
    for (const [i, item] of data.rows.entries()) {
      if (i % 250 === 0) await setImmediate(undefined, { signal })
      lines.push(row(i + 2, [...columns.map((c) => item[c]), shifts(item), item.courseId, item.visitId], true))
    }
    lines.push('</sheetData><autoFilter ref="A1:T' + (data.rows.length + 1) + '"/></worksheet>')
    const meta = [
      ['Field', 'Value'],
      ['reportDate', data.filter.date],
      ['timezone', timezone],
      ['generatedAt', local.format(data.generatedAt)],
      ['revision', data.revision],
      ['rowCount', data.rows.length],
      ['distinctExecutions', data.distinctExecutions],
      ['employeeId', data.filter.employeeId ?? 'ALL'],
      ['procedureId', data.filter.procedureId ?? 'ALL'],
      [
        'actualStartedAt / actualEndedAt',
        'Khoảng từ lúc bắt đầu đến lúc kết thúc tham gia, có thể gián đoạn. Ngày báo cáo theo kết thúc thủ thuật.'
      ],
      ['actualDirectMinutes', 'Tổng phút trực tiếp, loại thời gian tạm dừng, giám sát và vệ sinh.'],
      ['isBackfill', 'Lịch sử dùng giờ của thủ thuật. Để trống số phút trực tiếp khi thiếu giờ riêng từng người.']
    ]
    return workbook('Executions', lines, meta, signal)
  }
}

// Internal reconciliation extract only. Do not infer treatment names or personnel
// from the current catalog, or include fields outside this authorized period.
export function periodWorkbook(content: PeriodContent, signal: AbortSignal) {
  signal.throwIfAborted()
  const lines = [
    sheet([18, 18, 24, 42, 16]),
    row(1, ['Ngày', 'Giờ hoàn tất', 'Nghiệp vụ', 'Mã lần thực hiện', 'Phiên bản'])
  ]
  const events = [...content.services].sort((a, b) => a.completedAt - b.completedAt || a.id.localeCompare(b.id))
  const present = new Set(content.presentDays)
  const days = new Map<string, typeof events>()
  for (const event of events) {
    const day = local.format(event.completedAt).slice(0, 10)
    if (!days.has(day)) days.set(day, [])
    days.get(day)!.push(event)
  }
  for (const day of [...new Set([...present, ...days.keys()])].sort()) {
    if (present.has(day)) lines.push(row(lines.length, [day, '', 'Có mặt', '', '']))
    for (const event of days.get(day) ?? []) {
      lines.push(
        row(lines.length, [
          day,
          local.format(event.completedAt).slice(11),
          event.kind === 'EXAM' ? 'Khám' : 'Thủ thuật',
          event.id,
          event.version
        ])
      )
    }
  }
  lines.push('</sheetData><autoFilter ref="A1:E' + (lines.length - 1) + '"/></worksheet>')
  return workbook(
    'Đối chiếu kỳ',
    lines,
    [
      ['Phạm vi', 'Hồ sơ nội bộ'],
      ['Mã bệnh nhân nội bộ', content.patientId],
      ['Mã đợt', content.courseId],
      ['Từ ngày', content.start],
      ['Đến ngày', content.end],
      ['Ngày có mặt', present.size],
      ['Cơ sở tính', content.policy.basis === 'CALENDAR' ? 'Ngày lịch' : 'Ngày điều trị'],
      ['Độ dài kỳ', content.policy.days],
      ['Phiên bản chính sách', content.policy.version],
      ['Loại kỳ', content.status === 'FINAL' ? 'Kỳ cuối' : 'Đến hạn'],
      ['Múi giờ', timezone]
    ],
    signal
  )
}
export class KpiWorkbook implements KpiWriterPort {
  async write(table: AggregateTable, signal: AbortSignal) {
    signal.throwIfAborted()
    const lines = [sheet([22, 45, 24, 16]), row(1, ['Nguồn', 'Chỉ số', 'Giá trị', 'Đơn vị'])]
    for (const [i, item] of table.rows.entries()) lines.push(row(i + 2, item))
    lines.push('</sheetData><autoFilter ref="A1:D' + (table.rows.length + 1) + '"/></worksheet>')
    return workbook(
      'KPI',
      lines,
      [
        ['Phạm vi', 'Thời gian tại phòng khám'],
        ['Múi giờ', timezone],
        ['Từ', local.format(table.from)],
        ['Đến (không bao gồm)', local.format(table.to)],
        ['Tạo lúc', local.format(table.generatedAt)],
        ['Phiên bản dữ liệu', table.revision],
        ['Mã nhóm', 'Gói và thủ thuật dùng số thay thế chỉ trong tệp này.'],
        ['Chưa đủ dữ liệu', 'Không có căn cứ tính hoặc mẫu số bằng 0. Giá trị này khác với số 0 đã đo được.']
      ],
      signal
    )
  }
}

function workbook(
  name: 'Đối chiếu kỳ' | 'KPI' | 'Tổng hợp ra viện' | 'Executions',
  lines: string[],
  meta: (string | number)[][],
  signal: AbortSignal,
  detail?: string
) {
  return packageSheets(
    [
      { name, xml: lines.join('') },
      {
        name: detail ? 'Chi tiết thủ thuật' : 'Metadata',
        xml:
          detail ?? sheet([36, 116]) + meta.map((values, i) => row(i + 1, values)).join('') + '</sheetData></worksheet>'
      }
    ],
    signal
  )
}

function packageSheets(sheets: { name: string; xml: string }[], signal: AbortSignal) {
  const files = sheets.map((_, i) => 'worksheets/sheet' + (i + 1) + '.xml')
  const overrides = [
    ['workbook.xml', 'sheet.main'],
    ['styles.xml', 'styles'],
    ...files.map((path) => [path, 'worksheet'])
  ]
  return archive(
    {
      '[Content_Types].xml': strToU8(
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
          '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
          '<Default Extension="xml" ContentType="application/xml"/>' +
          overrides
            .map(([path, type]) => '<Override PartName="/xl/' + path + '" ContentType="' + bookType + type + '+xml"/>')
            .join('') +
          '</Types>'
      ),
      '_rels/.rels': strToU8(relationships([['officeDocument', 'xl/workbook.xml']])),
      'xl/workbook.xml': strToU8(
        '<workbook xmlns="' +
          ns +
          '" xmlns:r="' +
          rel +
          '"><sheets>' +
          sheets
            .map(
              ({ name }, i) => '<sheet name="' + text(name) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'
            )
            .join('') +
          '</sheets></workbook>'
      ),
      'xl/_rels/workbook.xml.rels': strToU8(
        relationships([...files.map((path) => ['worksheet', path]), ['styles', 'styles.xml']])
      ),
      'xl/styles.xml': strToU8(styles),
      ...Object.fromEntries(sheets.map((s, i) => ['xl/' + files[i], strToU8(s.xml)]))
    },
    signal
  )
}

// Excel rounds numbers past 15 significant digits. Preserve larger đồng amounts as inline text.
function money(value: string | null) {
  if (value === null) return null
  return value.length <= 15 ? Number(value) : value
}

export function serviceWorkbook(report: ValueReport, signal: AbortSignal) {
  type Cell = string | number | null
  const sheets: { name: string; xml: string }[] = []
  function add(name: string, header: string[], rows: Cell[][]) {
    signal.throwIfAborted()
    if (rows.length > 1048575) throw new DomainError('EXPORT_LIMIT_EXCEEDED')
    const lines = [sheet(header.map((s, i) => (i === 0 ? 26 : Math.max(21, s.length + 4)))), row(1, header)]
    for (const [i, cells] of rows.entries()) {
      if (cells.some((cell) => typeof cell === 'string' && cell.length > 32767))
        throw new DomainError('EXPORT_LIMIT_EXCEEDED')
      lines.push(row(i + 2, cells))
    }
    sheets.push({ name, xml: lines.join('') + '</sheetData></worksheet>' })
  }
  const labels = ['Số dòng', 'Có giá', 'Thiếu giá', 'Giá trị đã biết (đ)']
  const values = (t: ValueReport['totals']) => [t.count, t.priced, t.missing, money(t.knownVnd)]
  const show = report.people !== undefined
  add(
    'Tổng quan',
    ['Phạm vi', 'Từ ngày', 'Đến ngày', ...labels, ...(show ? ['Chưa phân bổ (đ)'] : [])],
    [
      ['Tất cả', report.from, report.to, ...values(report.totals), ...(show ? [money(report.unassignedVnd!)] : [])],
      ['Công khám', report.from, report.to, ...values(report.byKind.EXAM)],
      ['Thủ thuật', report.from, report.to, ...values(report.byKind.PROCEDURE)],
      ['Máy tính riêng', report.from, report.to, ...values(report.byKind.MACHINE)]
    ]
  )
  add(
    'Theo ngày',
    ['Ngày hoàn thành', ...labels],
    report.days.map((x) => [x.day, ...values(x.totals)])
  )
  add(
    'Theo thủ thuật',
    ['Mã thủ thuật', ...labels],
    report.methods.map((x) => [x.service, ...values(x.totals)])
  )
  if (report.people)
    add(
      'Theo nhân viên',
      ['Mã nhân viên', 'Công khám (đ)', 'Thủ thuật (đ)', 'Tổng giá trị (đ)'],
      report.people.map((x) => [x.employeeId, money(x.examVnd), money(x.procedureVnd), money(x.totalVnd)])
    )
  const identity = ['Ngày hoàn thành', 'Dịch vụ', 'Mã lần thực hiện']
  add(
    'Chi tiết thực hiện',
    [...identity, 'Giá trị (đ)', ...(show ? ['Người tham gia', 'Người được phân bổ'] : [])],
    report.details.map((x) => [
      x.day,
      x.service,
      x.id,
      money(x.amountVnd),
      ...(show ? [x.people!.join(', '), x.recipients!.join(', ')] : [])
    ])
  )
  add(
    'Thiếu đơn giá',
    identity,
    report.details.filter((x) => x.amountVnd === null).map((x) => [x.day, x.service, x.id])
  )
  add(
    'Lịch sử điều chỉnh',
    ['Ngày', 'Dịch vụ', 'Trước (đ)', 'Sau (đ)', 'Người ghi', 'Lý do'],
    report.changes.map((x) => [x.day, x.service, money(x.beforeVnd), money(x.afterVnd), x.actor, x.reason])
  )
  return packageSheets(sheets, signal)
}
