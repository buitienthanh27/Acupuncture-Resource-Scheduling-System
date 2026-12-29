import type { Session } from '../resources/resources'
import type { Group, Mapping } from '../../types/history.type'

export function historyRights(user: Session) {
  const has = (key: string) => user.workbook?.includes('HISTORY_' + key) === true
  const position = ['RECEPTION', 'RECORDS', 'DOCTOR'].includes(user.position ?? '')
  const write = position && has('UPLOAD') && has('PREVIEW')
  const template = position && has('TEMPLATE')
  return {
    visible: write || template,
    template,
    write,
    lead: write && has('CONFIRM'),
    errors: write && has('ERRORS'),
    clinical: write && user.position === 'DOCTOR' && !!user.employeeId && has('VERIFY')
  }
}
export function issueText(p: Group['problems'][number]) {
  if (p.code === 'INVALID_CELL' && p.length !== undefined) {
    if (!p.length) return 'Để trống. Điền ' + p.field.toLocaleLowerCase('vi') + ' theo chứng từ rồi tải lại tệp.'
    return p.length + ' ký tự, tối đa ' + p.limit + '. Kiểm tra giá trị trong tệp gốc rồi tải lại.'
  }
  return problems[p.code] ?? 'Cần đối chiếu'
}
export function initial(g: Group): Mapping {
  return (
    g.verified ?? {
      employeeId: '',
      steps: [],
      data: g.courses
        .filter((c) => c.linked)
        .map((c) => ({
          row: c.row,
          id: c.packageId!,
          courseId: c.linked,
          status: c.status === 'ACTIVE' ? 'ACTIVE' : 'COMPLETED'
        }))
    }
  )
}
export const problems: Record<string, string> = {
  EXTERNAL_CODE_CONFLICT: 'Mã trùng tham chiếu ngoài. Đối chiếu đúng người và dùng mã nội bộ ClinicFlow.',
  DUPLICATE_INTERVAL: 'Đã có điều trị trùng giờ. Đối chiếu lượt đã ghi trước khi tiếp tục.',
  INVALID_WORKBOOK: 'Tệp không đúng mẫu Excel v1 hoặc có liên kết ngoài. Hãy dùng mẫu tại quầy.',
  STALE_PREVIEW: 'Dữ liệu đã thay đổi. Đối chiếu lại trước khi ghi.',
  VERIFICATION_REQUIRED: 'Chưa có xác minh chuyên môn cho dữ liệu này.',
  INVALID_CELL: 'Thiếu hoặc quá dài',
  UNKNOWN_CODE: 'Chưa khớp mã hoặc phiên bản danh mục',
  TEXT_ID: 'Nhập mã ở dạng văn bản để giữ số 0',
  INVALID_TIME: 'Kiểm tra ngày giờ bắt đầu và kết thúc',
  FORMULA: 'Cần dán giá trị thuần, không dùng công thức',
  INVALID_TOTAL: 'Tổng buổi phải là số nguyên dương',
  INVALID_ROLE: 'Kiểm tra vai trò thực hiện',
  INVALID_OUTCOME: 'Kiểm tra kết quả',
  EXECUTION_CONFLICT: 'Cùng mã lần thực hiện nhưng khác dữ kiện',
  VISIT_CONFLICT: 'Thông tin cùng buổi không khớp',
  NAME_CONFLICT: 'Mã và họ tên cần đối chiếu',
  SOURCE_CONFLICT: 'Nguồn trùng hoặc xung đột',
  COURSE_CONFLICT: 'Liệu trình không khớp',
  DUPLICATE_ROW: 'Người phục vụ đã có trong lần này',
  OPEN_COURSE_CONFLICT: 'Sẽ có hai liệu trình mở',
  PRIMARY_REQUIRED: 'Chọn đúng người chính trong buổi',
  OVER_CONFIRM: 'Cần đối chiếu riêng số vượt',
  EXAMINER_UNAVAILABLE: 'Kiểm tra người xác minh',
  PACKAGE_REQUIRED: 'Đối chiếu gói và phiên bản',
  DUPLICATE: 'Đã có trong lịch sử',
  GROUP_CONFLICT: 'Nhóm chưa ghi. Đối chiếu lại dữ kiện.',
  HISTORY_MISMATCH: 'Phiên bản thủ thuật không còn khớp',
  POLICY_UNAVAILABLE: 'Thiếu chính sách đã duyệt.'
}
export function canMap(g: Group, m?: Mapping) {
  return (
    !!m?.employeeId &&
    g.courses.every((c) => m.data.some((d) => d.row === c.row && !!d.id && d.status)) &&
    g.visits
      .filter((v) => !v.duplicate && !v.primary)
      .every((v) => m.steps.some((p) => p.row === v.row && v.people.some((i) => i.id === p.employeeId)))
  )
}
export function totals(g: Group, m?: Mapping) {
  return g.courses.map((c) => {
    const chosen = m?.data.find((d) => d.row === c.row)
    const prior = g.available.find((a) => a.id === chosen?.courseId)?.completed ?? c.prior
    return { ...c, prior, after: prior + c.after - c.prior, over: Math.max(0, prior + c.after - c.prior - c.total) }
  })
}
export function encodeFile(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error())
    reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '')
    reader.readAsDataURL(file)
  })
}
export function groupFailed(status?: string) {
  return !!status && status !== 'VERIFIED' && status !== 'IMPORTED'
}
export function errorsCsv(groups: Group[], status: Record<string, string>) {
  const cell = (v: string | number) =>
    '"' +
    String(v)
      .replace(/^[\s]*[=+@-]/, (s) => "'" + s)
      .replaceAll('"', '""') +
    '"'
  const rows = groups.flatMap((g) => {
    const code = status[g.group]
    const issues =
      code && groupFailed(code) ? [...g.problems, { line: g.visits[0]?.line ?? 0, field: 'Nhóm', code }] : g.problems
    return issues.map((p) => [g.code, p.line, p.field, issueText(p)].map(cell).join(','))
  })
  return rows.length ? '\uFEFFMã bệnh nhân,Dòng,Trường,Lý do\r\n' + rows.join('\r\n') : ''
}
