import type { Catalog, Step, Package, Policy, Kind, Revision } from './catalog'

export const types: Record<Kind, string> = {
  procedures: 'thủ thuật',
  packages: 'gói điều trị',
  'diagnosis-codes': 'mã bệnh',
  policies: 'chính sách'
}
export const steps = {
  DIRECT: 'Trực tiếp',
  SETUP_DIRECT: 'Thiết lập máy',
  MACHINE_RUN: 'Chạy máy và giám sát',
  CLOSEOUT: 'Kết thúc'
}
export const policyLabels = {
  exam: 'Khám đầu (phút)',
  between: 'Đệm giữa thủ thuật (phút)',
  cleanup: 'Vệ sinh cuối lượt (phút)',
  transition: 'Nhân viên chuyển việc (phút)',
  move: 'Di chuyển máy (phút)',
  uses: 'Số lần tối đa mỗi thủ thuật',
  returnDays: 'Số ngày sau khi hoàn tất thủ thuật thay thế',
  reviewAfter: 'Số buổi liên tiếp trước khi rà soát mã bệnh',
  horizon: 'Khoảng lập kế hoạch (phút)',
  budgetMs: 'Thời gian tính (50–2.000 ms)',
  candidates: 'Số phương án tối đa'
}
type Key = keyof typeof policyLabels
const keys = Object.keys(policyLabels) as Key[]
export const groups: [string, Key[]][] = [
  ['Định mức thời gian', ['exam', 'between', 'cleanup', 'transition', 'move']],
  ['Giới hạn thủ thuật', ['uses', 'returnDays']],
  ['Rà soát mã bệnh', ['reviewAfter']],
  ['Tính toán nâng cao', ['horizon', 'budgetMs', 'candidates']]
]
export const clinicalModes = { CATEGORY: 'Theo nhóm bệnh', PROCEDURE: 'Theo số lần thủ thuật', BOTH: 'Kết hợp cả hai' }
export type Form = { [K in Kind]: Pick<Revision<K>, 'kind' | 'data'> }[Kind]
export const direct = (): Step => ({
  stepOrder: 1,
  stepKind: 'DIRECT',
  allowCloseoutHandoff: false,
  durationMinutes: 0
})
export function blank(kind: Kind): Form {
  switch (kind) {
    case 'procedures':
      return { kind, data: { name: '', requiredDeviceType: null, steps: [direct()], totalMinutes: 0 } }
    case 'packages':
      return {
        kind,
        data: { name: '', procedureIds: [], defaultSessions: null, sequence: 'FIXED', concurrentPairs: [] }
      }
    case 'policies':
      return {
        kind,
        data: {
          exam: 0,
          between: 0,
          cleanup: 0,
          transition: 0,
          move: 0,
          uses: 0,
          returnDays: 0,
          reviewAfter: 0,
          horizon: 0,
          budgetMs: 0,
          candidates: 0,
          sequence: 'FIXED',
          concurrentPairs: []
        }
      }
    case 'diagnosis-codes':
      return { kind, data: { name: '' } }
  }
}
export const active = (data: Catalog) => data.procedures.filter((p) => p.status === 'ACTIVE')
export const byId = (data: Catalog, id: string) => active(data).find((p) => p.procedureId === id)
export const title = (data: Catalog, id: string) => byId(data, id)?.data.name ?? 'Thủ thuật không còn hiệu lực'
const order = (v: Package | Policy) => (v.sequence === 'FIXED' ? 'Cố định' : 'Linh hoạt theo chỉ định')
export function values(f: Form, data: Catalog): Record<string, string> {
  const entries: Record<string, string> = {}
  if ('name' in f.data) entries['Tên'] = f.data.name
  if (f.kind === 'procedures') {
    entries['Thiết bị'] = f.data.requiredDeviceType ?? 'Không cần máy'
    entries['Thời lượng'] = f.data.totalMinutes + ' phút'
    for (const st of f.data.steps)
      entries['Bước ' + st.stepOrder] =
        steps[st.stepKind] +
        ' · ' +
        st.durationMinutes +
        ' phút' +
        (st.requiresDoctor ? ' · Bác sĩ trực tiếp' : '') +
        (st.allowCloseoutHandoff ? ' · Cho bàn giao' : '')
  }
  if (f.kind === 'packages') {
    entries['Thủ thuật'] = f.data.procedureIds.map((id) => title(data, id)).join(' → ')
    entries['Số buổi'] = String(f.data.defaultSessions ?? 'Chưa xác định')
  }
  if (f.kind === 'policies') {
    for (const k of keys) entries[policyLabels[k]] = String(f.data[k])
    entries['Chế độ kiểm'] = f.data.clinicalLimitMode
      ? clinicalModes[f.data.clinicalLimitMode]
      : 'Theo cấu hình hiện tại'
    entries['Số mục thủ thuật tối đa'] = String(f.data.maxOrderProcedures ?? 'Chưa đặt')
    entries['Ngày nhắc rà nhóm'] = String(f.data.categoryReviewDay ?? 'Chưa cấu hình')
  }
  if ('sequence' in f.data) {
    entries['Thứ tự'] = order(f.data)
    entries['Đồng thời'] =
      f.data.concurrentPairs.map((pair) => pair.map((id) => title(data, id)).join(' + ')).join(', ') || 'Không'
  }
  return entries
}
export function problem(f: Form, data: Catalog) {
  if (f.kind === 'procedures') {
    const { steps: list, requiredDeviceType } = f.data
    if (!list.length || list.some((st) => !(st.durationMinutes > 0))) return 'Nhập thời lượng dương cho từng bước.'
    const device = list.some((st) => st.stepKind !== 'DIRECT')
    if (device && !requiredDeviceType?.trim()) return 'Nhập loại thiết bị cần sử dụng.'
    if (!device && requiredDeviceType)
      return 'Bước trực tiếp không dùng máy. Xóa loại thiết bị hoặc thêm quy trình máy.'
    for (let i = 0; i < list.length; i++) {
      if (list[i]?.stepKind === 'DIRECT') continue
      if (
        list[i]?.stepKind !== 'SETUP_DIRECT' ||
        list[i + 1]?.stepKind !== 'MACHINE_RUN' ||
        list[i + 2]?.stepKind !== 'CLOSEOUT'
      )
        return 'Máy cần đủ ba bước theo thứ tự thiết lập, chạy máy, kết thúc.'
      i += 2
    }
  }
  if (f.kind === 'packages') {
    if (!f.data.procedureIds.length) return 'Chọn ít nhất một thủ thuật đã duyệt.'
    if (f.data.procedureIds.some((id) => !byId(data, id))) return 'Gói có thủ thuật không còn hiệu lực.'
    if (f.data.defaultSessions !== null && f.data.defaultSessions <= 0) return 'Số buổi cần lớn hơn 0 hoặc để trống.'
  }
  if (f.kind === 'policies') {
    const p = f.data
    if (p.maxOrderProcedures != null && (!Number.isInteger(p.maxOrderProcedures) || p.maxOrderProcedures < 1))
      return 'Số mục thủ thuật tối đa cần là số nguyên dương hoặc để trống.'
    if (!(p.cleanup > 0)) return 'Vệ sinh cuối lượt phải lớn hơn 0.'
    if (
      keys.some((k) => !Number.isInteger(p[k]) || p[k] < (k === 'transition' ? 0 : 1)) ||
      p.budgetMs < 50 ||
      p.budgetMs > 2000
    )
      return 'Kiểm tra định mức, giới hạn và thời gian tính.'
  }
  if ('concurrentPairs' in f.data && f.data.concurrentPairs.flat().some((id) => !byId(data, id)))
    return 'Cặp đồng thời có thủ thuật đã ngừng dùng.'
  return ''
}
