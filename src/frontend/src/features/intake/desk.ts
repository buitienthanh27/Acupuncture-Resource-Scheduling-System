import type { Version } from '../resources/api'
export const states = {
  WAITING_INITIAL_EXAM: 'Chờ khám',
  IN_INITIAL_EXAM: 'Đang khám',
  PENDING_EXTERNAL: 'Chờ xác minh',
  PENDING_ORDER_DETAILS: 'Chờ bổ sung',
  QUEUED_FOR_BED: 'Chờ giường',
  TEMPORARILY_ABSENT: 'Tạm vắng',
  ALLOCATED: 'Đã giữ giường',
  IN_TREATMENT: 'Đang điều trị'
}
export interface Course {
  id: string
  number: number
  version: number
  total: number | null
  completed: number
  status: string
}
export interface Identity {
  displayName: string
  internalCode: string
  birthYear: number | null
  phoneTail: string | null
}
export interface Person extends Identity {
  id: string
  version: number
  active: boolean
  historyReviewRequired: boolean
  course: Course | null
  lastAt: number | null
  deferred: { id: string; key: string } | null
}
export interface Visit extends Identity {
  reservedSessionId?: string | null
  bedId?: string | null
  bedCode?: string | null
  used?: boolean
  id: string
  patientId: string
  version: number
  state: keyof typeof states
  windowKey: string
  courseId: string
  courseVersion: number
  completed: number
  total: number | null
  acknowledged: boolean
  arrivedAt: number
  queuedAt: number | null
  bypassCount: number
  examId: string | null
  started: number | null
  due: number | null
  examinerId: string | null
  examDeskId: string | null
}
interface Resource {
  id: string
  name: string
  code: string
  available: boolean
}
export interface Desk extends Version {
  now: number
  gate: 'OPEN' | 'PAUSED'
  opened: boolean
  accepting: boolean
  window: { key: string; start: number; end: number; cutoff: number; until: number | null } | null
  people: Person[]
  queue: Visit[]
  examMinutes: number | null
  examiners: Resource[]
  desks: Resource[]
  holds: { id: string; start: number; end: number | null; kind: string; plannedExamId: string | null }[]
}
export type Choice =
  | { kind: 'profile' | 'arrive' | 'course'; person: Person }
  | { kind: 'visit'; visit: Visit }
  | { kind: 'new' | 'gate' | 'csv' }
export type Mutation = { path: string; data: object; reason: string; message: string; method?: 'PATCH' | 'POST' }
export interface Preview {
  rows: number
  previewId: string | null
  problems: { code: string; line: number }[]
}
export function rights(roles: string[]) {
  const has = (...allowed: string[]) => roles.some((r) => allowed.includes(r))
  const lead = has('OWNER', 'ADMIN', 'TEAM_LEAD')
  return { lead, write: lead, clinical: lead, presence: lead, manage: has('OWNER', 'ADMIN') }
}
const formatter = (opt: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('vi-VN', { ...opt, timeZone: 'Asia/Ho_Chi_Minh', hourCycle: 'h23' })
export const date = formatter({ day: '2-digit', month: '2-digit', year: 'numeric' }).format
export const hour = formatter({ hour: '2-digit', minute: '2-digit' }).format
export const clock = formatter({ hour: '2-digit', minute: '2-digit', second: '2-digit' }).format
export function localDay(at: number) {
  return new Date(at + 7 * 3600000).toISOString().slice(0, 10)
}
export function gateState(d: Pick<Desk, 'window' | 'accepting' | 'gate' | 'opened'>, now: number) {
  const w = d.window
  const cutoff = w?.until ?? w?.cutoff
  const available = !!w && d.accepting && now < w.end && now < (cutoff ?? 0)
  const label =
    !w || now >= w.end
      ? 'Ngoài giờ'
      : !d.opened
        ? 'Chưa mở nhận'
        : d.gate === 'PAUSED'
          ? 'Tạm ngừng nhận'
          : !available
            ? 'Đã hết giờ nhận'
            : w.until
              ? 'Đang gia hạn'
              : 'Đang nhận bệnh nhân'
  return { available, label, cutoff }
}
export function progress(p: Person) {
  return !p.course
    ? 'Chưa mở'
    : p.course.total === null
      ? 'Chờ xác nhận'
      : p.course.completed + '/' + p.course.total + ' buổi'
}
export function badge(p: Person, v: Visit | undefined) {
  if (v) return states[v.state]
  if (!p.active) return 'Ngừng sử dụng'
  if (p.historyReviewRequired) return 'Cần đối chiếu'
  if (p.deferred) return 'Đã hẹn lại'
  if (p.course?.total && p.course.completed >= p.course.total) return 'Đủ số buổi'
  return p.course?.total ? 'Tái khám' : 'Cần khám đầu'
}
export function waiting(at: number, now: number) {
  return Math.max(0, Math.floor((now - at) / 60000)) + ' phút'
}
export const messages: Record<string, string> = {
  HISTORY_REVIEW: 'Chưa xác minh đủ lịch sử. Cần đối chiếu trước khi duyệt.',
  DIAGNOSIS_REVIEW: 'Cần quyết định và căn cứ phù hợp với mã đã chọn cho lượt hiện tại.',
  PROCEDURE_LIMIT: 'Chỉ định vượt giới hạn của thủ thuật. Đọc lại lịch sử và điều kiện hiện tại.',
  SOURCE_REQUIRED: 'Cần xác minh nguồn của y lệnh ngoài.',
  STALE_REVISION: 'Dữ liệu đã thay đổi. Tải lại và đối chiếu trước khi xác nhận.',
  ACTIVE_VISIT: 'Bệnh nhân đã có lượt hoạt động. Hãy kiểm tra lượt hiện tại.',
  INTAKE_CLOSED: 'Cửa nhận đang đóng. Kiểm tra lại giờ nhận và tình trạng ca.',
  OUTSIDE_WINDOW: 'Đã qua ca của lượt này. Kiểm tra lại thời gian và ca đang mở.',
  INVALID_EXTENSION: 'Thời hạn phải sau giờ ngừng nhận và không quá giờ hết ca.',
  EXAM_TOO_LATE: 'Không còn đủ thời gian khám và thời gian đệm trong ca này.',
  RESOURCE_CONFLICT: 'Bàn hoặc người khám đã có việc. Vui lòng đối chiếu lại.',
  EXAMINER_UNAVAILABLE: 'Người khám chưa sẵn sàng. Kiểm tra trực và các việc đang làm.',
  INVALID_PHONE: 'Số điện thoại không hợp lệ.',
  INVALID_YEAR: 'Năm sinh không hợp lệ.',
  INVALID_GENDER: 'Giới tính sai định dạng.',
  INVALID_CSV_ROW: 'Kiểm tra số cột và dữ liệu của dòng.',
  INVALID_PATIENT: 'Kiểm tra mã bệnh nhân và họ tên.',
  IDENTITY_CONFLICT: 'Mã hồ sơ hoặc mã tham chiếu đã tồn tại.',
  REVIEW_DUPLICATE: 'Trùng họ tên và số điện thoại. Đối chiếu hồ sơ trước khi tiếp tục.',
  INVALID_CSV: 'Tệp trống hoặc sai mẫu. Hãy kiểm tra tiêu đề và các cột.',
  STALE_PREVIEW: 'Tệp hoặc hồ sơ đã thay đổi. Xem trước lại để đối chiếu.',
  COURSE_WORK_OPEN: 'Còn lượt hoạt động, phần việc hoặc kết quả chưa chốt. Chưa thể kết thúc liệu trình.',
  BED_USE_UNVERIFIED: 'Chưa xác minh tình trạng sử dụng giường. Không thể trả giường trực tiếp.',
  POLICY_UNAVAILABLE: 'Cần kiểm tra chính sách đang áp dụng.',
  INVALID_DATA: 'Kiểm tra các trường đã nhập.'
}
