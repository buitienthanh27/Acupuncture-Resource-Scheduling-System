import { request } from '../resources/api'
import { staffing, type Employee } from '../resources/administration'
import type { Session } from '../resources/resources'

export const positions: Record<string, string> = {
  RECEPTION: 'Tiếp nhận',
  DISPATCH: 'Điều phối',
  DOCTOR: 'Bác sĩ',
  GUIDE: 'Hướng dẫn',
  TECHNICIAN: 'Kỹ thuật viên',
  RECORDS: 'Hồ sơ'
}
export const labels: Record<string, string> = {
  READ_DETAIL: 'Xem chi tiết được giao',
  READ_SHIFT: 'Xem ca làm việc',
  LOOKUP: 'Tìm hồ sơ',
  CREATE_PATIENT: 'Tạo hồ sơ bệnh nhân',
  SUPPLEMENT_IDENTITY: 'Bổ sung lần đầu ngày sinh hoặc số căn cước',
  CORRECT_OWN_RECEPTION: 'Đánh dấu lượt do mình nhận nhầm',
  CORRECT_PATIENT_NUMBER: 'Đính chính số căn cước sau đối chiếu',
  REVIEW_DIAGNOSIS: 'Rà soát chuỗi mã bệnh khi ký chỉ định',
  REQUEST_ORDER_VERIFICATION: 'Gửi lượt quên sổ hoặc phiếu ngoài',
  VERIFY_EXTERNAL_ORDER: 'Xác minh sổ và phiếu chỉ định ngoài',
  TRACK_OPEN_COURSES: 'Theo dõi điều trị',
  ENTRY_METHOD_READ: 'Chép dữ liệu · Xem thủ thuật',
  ENTRY_METHOD_CONFIRM: 'Chép dữ liệu · Xác nhận thủ thuật',
  ENTRY_EMPLOYEE_READ: 'Chép dữ liệu · Xem mã nhân viên',
  ENTRY_EMPLOYEE_CONFIRM: 'Chép dữ liệu · Xác nhận mã nhân viên',
  ENTRY_TIME_READ: 'Chép dữ liệu · Xem thời gian',
  ENTRY_TIME_CONFIRM: 'Chép dữ liệu · Xác nhận thời gian',
  PERIOD_LIST: 'Hồ sơ theo kỳ · Xem',
  PERIOD_ISSUE: 'Hồ sơ theo kỳ · Xuất Excel',
  PERIOD_DOWNLOAD: 'Hồ sơ theo kỳ · Tải tệp',
  PAPER_PRINT: 'Phiếu giấy · In phiếu trống',
  PAPER_PREVIEW: 'Phiếu giấy · Xem trước',
  PAPER_VERIFY: 'Phiếu giấy · Xác minh chuyên môn',
  PAPER_CONFIRM: 'Phiếu giấy · Ghi phiếu đã xác minh',
  HISTORY_TEMPLATE: 'Lịch sử · Tải mẫu Excel',
  HISTORY_UPLOAD: 'Lịch sử · Tải tệp lên',
  HISTORY_PREVIEW: 'Lịch sử · Xem trước',
  HISTORY_VERIFY: 'Lịch sử · Xác minh chuyên môn',
  HISTORY_CONFIRM: 'Lịch sử · Ghi nhóm đã xác minh',
  HISTORY_ERRORS: 'Lịch sử · Tải danh sách lỗi',
  CHECK_IN: 'Tiếp nhận',
  DEFER: 'Hẹn lại',
  MEASURE: 'Xác nhận đo huyết áp',
  REUSE_ORDER: 'Dùng lại chỉ định',
  MY_HOURS: 'Chỉnh giờ làm cá nhân',
  REQUEST_DRAFT: 'Chuyển và thu hồi nháp chỉ định',
  SUBMIT_DRAFT: 'Nhập nháp theo sổ đã ký',
  WORK_PREFERENCES: 'Điều chỉnh nhận khám và nhận điều trị',
  REFERRAL_TARGETS: 'Xem người có thể nhận việc',
  INTAKE_GATE: 'Mở và ngừng tiếp nhận',
  ASSIGN_EXAM: 'Phân khám',
  DISPATCH_MODE: 'Đổi chế độ phân công',
  RESUME_AUTO: 'Cho phép tiếp tục tự động sau sự cố',
  ASSIGN_GUIDE: 'Phân hướng dẫn',
  ALLOCATE: 'Phân giường',
  ACK_OVERRUN: 'Xác nhận vượt số buổi',
  INTERRUPT: 'Xử lý gián đoạn',
  HANDOFF: 'Bàn giao',
  PROXY_COMPLETE: 'Ghi nhận thay',
  CONFIRM_FOR_OTHER: 'Ghi nhận thay',
  OVERTIME: 'Chỉnh tăng ca',
  START_EXAM: 'Bắt đầu khám',
  SIGN_ORDER: 'Ký chỉ định',
  FINISH_PENDING: 'Bổ sung kết quả',
  APPROVE_DAY: 'Duyệt ngoại lệ trong ngày',
  REVIEW_CATEGORY: 'Rà soát loại bệnh',
  APPROVE_RESUME: 'Duyệt tiếp tục điều trị',
  CLOSE_COURSE: 'Kết thúc liệu trình',
  SUBMIT_DETAIL: 'Gửi thông tin bổ sung',
  START_GUIDE: 'Nhận hướng dẫn',
  FINISH_GUIDE: 'Hoàn tất hướng dẫn',
  START_STEP: 'Bắt đầu công đoạn',
  COMPLETE_STEP: 'Hoàn tất công đoạn',
  PAUSE_STEP: 'Tạm dừng',
  RESUME_STEP: 'Tiếp tục công đoạn',
  REPORT_ISSUE: 'Báo Điều phối',
  ACK_ISSUE: 'Nhận báo cáo từ KTV',
  BED_CONTACT: 'Ghi nhận dùng giường',
  VACATE: 'Rời giường',
  CLEAN: 'Vệ sinh giường',
  TRANSFER_RECORD: 'Bàn giao hồ sơ',
  REQUEST_DETAIL: 'Yêu cầu bổ sung',
  COMPLETE_RECORD: 'Hoàn thiện hồ sơ',
  DISCHARGE: 'Ghi nhận ra viện',
  RECORD_DISCHARGE: 'Ghi nhận ra viện',
  ASSIGN_RECORD_CHECK: 'Giao kiểm hồ sơ giữa đợt',
  CLOSE_WITH_PAPER: 'Kết thúc đợt theo giấy bác sĩ ký',
  CORRECT_CLOSURE_PAPER: 'Đính chính giấy kết thúc đợt'
}
export const personalAction = (key: string) =>
  key === 'CONFIRM_FOR_OTHER' ? 'PROXY_COMPLETE' : key === 'RECORD_DISCHARGE' ? 'DISCHARGE' : key
export { match } from '../../utils/search'
export function toggle(values: string[], key: string) {
  return values.includes(key) ? values.filter((k) => k !== key) : [...values, key]
}
export interface Template {
  id: string
  version: number
  position: string
  name: string
  actions: string[]
  active: boolean
}
export interface Grant {
  position: string
  templateId: string | null
  templateVersion: number | null
  medicalStaff: boolean
  permissions: string[]
}
export interface Profile {
  username: string
  displayName: string
  roles: string[]
  employeeId: string | null
  grants: Grant[]
}
export interface Account extends Profile {
  id: string
  version: number
  active: boolean
  temporary: boolean
  expired: boolean
}
export interface Directory {
  accounts: Account[]
  personalGrants: Record<string, string[]>
  employees: Employee[]
  options: Record<string, string[]>
  members: { userId: string; position: string }[]
  templates: Template[]
}
export async function directory(user: Session, signal?: AbortSignal): Promise<Directory> {
  const options = signal ? { signal } : {}
  const [roster, access, staff] = await Promise.all([
    request<Pick<Directory, 'accounts' | 'personalGrants'> & { actorId: string }>('system/accounts', options),
    request<Pick<Directory, 'options' | 'members' | 'templates'>>('role-templates', options),
    staffing(user, signal)
  ])
  if (roster.actorId !== user.id) throw new Error('Session changed')
  return { ...roster, ...access, employees: staff.employees }
}
export const status = (a: Account) =>
  !a.active ? 'Đã khóa' : a.temporary ? (a.expired ? 'Mật khẩu tạm hết hạn' : 'Chờ đổi mật khẩu') : 'Hoạt động'
export const templateOf = (data: Directory, id: string | null) => data.templates.find((t) => t.id === id)
export function currentTemplate(grant: Grant, template: Template | undefined) {
  if (!grant.templateId) return grant.templateVersion === null
  return (
    !!template &&
    template.active &&
    template.id === grant.templateId &&
    template.position === grant.position &&
    template.version === grant.templateVersion
  )
}
export const affected = (data: Directory, id: string) =>
  data.accounts.filter((a) => a.grants.some((g) => g.templateId === id))
