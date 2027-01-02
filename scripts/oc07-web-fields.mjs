// Structural inventory only. Never read rendered values, browser storage or an API.
import { readFileSync, readdirSync } from 'node:fs'
import ts from 'typescript'

const root = 'src/frontend/src/'
const positions = [
  [
    'Bệnh nhân',
    /^(features\/intake|pages\/(HistoryImport|PaperDesk)|components\/(BookCheckIn|PatientImageActions|PatientQrReader|HistoryDetail))/
  ],
  [
    'Hồ sơ',
    /^(pages\/MedicalRecords|components\/(AssignRecordCheck|CourseRecord|CopyField|ExecutionReview|RecordDiffViewer))/
  ],
  [
    'Hệ thống',
    /^(features\/(account|ops|reports\/Audit)|components\/(RecordDeskEditor|WorkflowSwitches|WorkstationHeader)|app\/Tools)/
  ],
  [
    'Báo cáo',
    /^(features\/reports|pages\/ServiceValues|components\/(DailyStaffSummary|ReportCharts|AllocationReview))/
  ],
  ['Danh mục', /^(features\/resources|components\/StaffingReason)/],
  [
    'Khám và điều trị',
    /^(features\/clinical\/(Doctor|CourseOverrun|OrderVerification|ReviewQueue|Technician|CompletionExitStatus)|components\/(BookFields|BookTransfer|CourseClosure|Order|SecondaryDiagnoses|EarlyCompletionReason|TemplatePicker))/
  ],
  [
    'Điều phối',
    /^(features\/(dispatch|clinical\/(Dispatch|Guidance|IssuePanel|PaperCourse|ProxyCompletion|ShiftHours|Timeline))|components\/(Dispatch|IntakeGate|VisitInterruption|WorkPreferences|RemainderPlan))/
  ]
]
const controls = new Set(['input', 'textarea', 'select', 'SearchSelect', 'LocalDateField', 'ToggleSwitch', 'ChoiceBar'])
const records = []
const compact = (s) => s?.replace(/\s+/g, ' ').trim() ?? ''
function fieldLabel(node) {
  for (let p = node.parent; p; p = p.parent) {
    if (ts.isFunctionLike(p)) break
    if (!ts.isJsxElement(p) || p.openingElement.tagName.getText() !== 'label') continue
    const label = compact(
      p.children
        .filter(ts.isJsxText)
        .map((v) => v.text)
        .join(' ')
    )
    if (label) return label
    const text = p.children.find((v) => ts.isJsxExpression(v) && v.expression)
    return compact(text?.getText())
  }
  return ''
}

function formBinding(node, file) {
  for (let p = node.parent; p && !ts.isFunctionDeclaration(p); p = p.parent) {
    if (!ts.isJsxElement(p) || p.openingElement.tagName.getText() !== 'form') continue
    const submit = p.openingElement.attributes.properties.find(
      (a) => ts.isJsxAttribute(a) && a.name.getText() === 'onSubmit'
    )
    if (submit) return 'onSubmit · dòng ' + (file.getLineAndCharacterOfPosition(submit.getStart()).line + 1)
    break
  }
  return ''
}

for (const path of readdirSync(root, { recursive: true })
  .map((s) => s.replaceAll('\\', '/'))
  .sort()) {
  if (!path.endsWith('.tsx')) continue
  const file = ts.createSourceFile(
    path,
    readFileSync(root + path, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX
  )
  if (file.parseDiagnostics.length) throw Error('TSX parse error in ' + path)
  const area = positions.find(([, re]) => re.test(path))?.[0] ?? 'Dùng chung'
  function scan(node, name) {
    if (ts.isFunctionDeclaration(node) && node.name) name = node.name.text
    const add = (...cells) =>
      records.push([area, path, String(file.getLineAndCharacterOfPosition(node.getStart()).line + 1), name, ...cells])
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tag = node.tagName.getText()
      const attrs = Object.fromEntries(
        node.attributes.properties
          .filter(ts.isJsxAttribute)
          .map((a) => [a.name.getText(), compact(a.initializer?.getText()) || 'true'])
      )
      const attr = (...keys) => keys.map((k) => attrs[k]).find(Boolean) ?? ''
      if (controls.has(tag)) {
        add(
          'Nhập',
          tag,
          attr('aria-label', 'label', 'aria-labelledby') || fieldLabel(node) || attr('placeholder', 'name', 'id'),
          attr('checked', 'aria-checked', 'value', 'defaultChecked', 'defaultValue'),
          attr('onChange', 'onInput', 'onSelect', 'choose', 'onValue', 'onClick') ||
            (attrs.readOnly ? 'Chỉ đọc' : formBinding(node, file)),
          attr('disabled', 'readOnly', 'busy'),
          attr('required'),
          attr('name'),
          attr('type'),
          attr('accept'),
          attr('ref'),
          node.attributes.properties
            .filter(ts.isJsxSpreadAttribute)
            .map((a) => compact(a.getText()))
            .join(' ')
        )
      }
    } else if (ts.isJsxExpression(node) && node.expression && !ts.isJsxAttribute(node.parent)) {
      // Skip structural expressions (e.g. map, ternaries containing JSX). Their children are indexed separately.
      const value = compact(node.expression.getText())
      if (!/<[A-Za-z/]|<>/.test(value) && !ts.isStringLiteral(node.expression)) {
        const target = ts.isJsxElement(node.parent) ? node.parent.openingElement.tagName.getText() : ''
        add('Hiển thị', target, '', value, '', '', '', '', '', '', '', '')
      }
    }
    ts.forEachChild(node, (n) => scan(n, name))
  }
  scan(file, '')
}
const cell = (value) => '"' + (/^[=+@-]/.test(value) ? "'" : '') + value.replaceAll('"', '""') + '"'
const rows = records.map((r) => r.map(cell).join(','))
process.stdout.write(
  '\uFEFFModule,Tệp TSX,Dòng,Hàm,Loại,Điều khiển,Nhãn tại chỗ,Giá trị hoặc biểu thức,Thao tác ghi,Khóa tại chỗ,Bắt buộc tại chỗ,Tên trong form,Kiểu,Tệp nhận,Ref,Thuộc tính truyền vào\n' +
    rows.join('\n') +
    '\n'
)
