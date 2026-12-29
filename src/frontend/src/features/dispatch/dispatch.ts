import { ApiError, request, type Version } from '../resources/api'
import type { Bed, Machine, Session } from '../resources/resources'
import type { Preferences } from '../resources/administration'
import { hour, states } from '../intake/desk'

export type Mode = 'RECOMMEND_ONLY' | 'AUTO_ASSIGN'
export interface Patient {
  id: string
  name: string
  code: string
  version: number
  state: keyof typeof states
  queued: number
  arrived: number
  completed: number
  total: number | null
  bypasses: number
  examDesk: string | null
  examiner: string | null
  due: number | null
  patientId?: string
  courseId?: string
  courseVersion?: number
  acknowledged?: boolean
  guard: string
  waitUntil: number | null
  prior: string[]
  items: { id: string; name: string; device: string | null; minutes: number }[]
}
export interface Employee {
  id: string
  name: string
  code: string
  canTreat: boolean
  canExamine: boolean
  employment: string
  duty: string
  pending: string | null
  busy: boolean
  busyUntil: number | null
  load: number
  monitors: number
  monitorLimit: number | null
}
export interface BedUse {
  id: string
  bed: string
  held: number
  contact: number | null
  vacated: number | null
  cleaning: number | null
  cleaner: string | null
  minimum: number | null
  pausedMs: number
  pausedAt: number | null
  confirmed: number | null
}
export interface Step {
  id: string
  kind: string
  name: string
  execution: string
  item?: string
  procedure: string
  device: string | null
  status: string
  employee: string | null
  machine: string | null
  start: number | null
  end: number | null
  due: number
  planned: number
  pauseId?: string
  resumeApproved: boolean
  acknowledged: boolean
  recipients: string[]
  segments: { kind: string; start: number; end: number | null; employeeId?: string; machineId?: string }[]
}
export interface Active {
  actualStart?: number | null
  actualEnd?: number | null
  transferTarget?: string
  transferVersion?: number
  verified?: boolean
  orderVersion?: number
  orderChanged?: boolean
  outcome?: string | null
  counted?: boolean | null
  steps?: Step[]
  beds?: BedUse[]
  incidents?: { id: string; kind: string; at: number; resource: string }[]
  moves?: { move: string; kind: string; resource: string; phase: string; start: number; end: number | null }[]
  id: string
  visit: string
  bed: string
  version: number
  source: string
  status: string
  start: number
  finish: number
  primary: string
  employees: string[]
  contact: boolean
  review: boolean
}
export interface Board extends Version {
  asOf: number
  windowKey: string
  start: number
  shiftEnd: number
  baseCutoff?: number
  cutoff: number
  extended: boolean
  mode: Mode
  autoResumeRequired: boolean
  accepting: boolean
  gate: string
  employees: Employee[]
  visits: Patient[]
  active: Active[]
  beds: Bed[]
  machines: Machine[]
  methods?: { id: string; procedureId: string; name: string; totalMinutes: number }[]
  preferences: Preferences
  packages: { id: string; name: string; minutes: number }[]
  cleanup: number
  between: number
  exam: number
}
export interface Phase {
  item: string
  kind: string
  employee: string
  equipment: string | null
  start: number
  end: number
  busyUntil: number
}
export interface Plan {
  visit: string
  bed: string
  start: number
  treatmentEnd: number
  release: number
  parts: Phase[]
}
interface Stamp {
  revision: string
  epoch: string
  windowKey: string
  configVersion: number
  asOf: number
}
export interface Evaluation extends Stamp {
  mode: Mode
  earlier: string[]
  proposal: { schedule: Plan[] } | null
  signature: string | null
  schedule: Plan[]
  skipped: { visit: string; reason: string }[]
  termination: string
  exploredCount: number
}
export interface Profile {
  mix: { packageId: string; weight: number }[]
  initialExamRatio: number
}
export interface Forecast extends Stamp {
  waiting: number
  feasible: number
  unserved: number
  unknown: number
  additionalNew: number | null
  conditional: boolean
  details: { visit: string; start: number | null; release: number | null; status: string }[]
  profile: Profile | null
  status: string
  termination: string
  allocation: { packageId: string; count: number; exams: number }[]
}
export type Panel =
  | 'notices'
  | 'correct'
  | 'excess'
  | 'replace'
  | 'recommend'
  | 'manual'
  | 'wait'
  | 'staff'
  | 'settings'
  | 'mode'
  | 'resume'
  | 'capacity'
  | 'profile'
  | 'bed'
export type Intent = {
  keepBed?: string
  path: string
  data: object
  reason: string
  method?: 'PATCH' | 'POST'
  message: string
}
export const modeName = (m: Mode) => (m === 'AUTO_ASSIGN' ? 'Tự động' : 'Gợi ý')
export const who = (b: Board, id: string) => b.employees.find((e) => e.id === id)?.name ?? 'Chưa rõ'
export const bedName = (b: Board, id: string) => b.beds.find((e) => e.id === id)?.code ?? 'Giường'
export const device = (b: Board, id: string | null) => b.machines.find((e) => e.id === id)?.code
export const person = (b: Board, id: string) => b.visits.find((v) => v.id === id)
export const phase: Record<string, string> = {
  EXAM: 'Khám đầu',
  MOVE: 'Chuyển máy',
  SETUP_DIRECT: 'Chuẩn bị',
  MACHINE_RUN: 'Chạy máy',
  CLOSEOUT: 'Kết thúc',
  DIRECT: 'Thực hiện'
}
export const reasons: Record<string, string> = {
  WAIT_REVIEW: 'Chờ đến hẹn xét lại',
  MISSING: 'Chưa đủ chỉ định',
  OVER_LIMIT: 'Cần xác nhận vượt liệu trình',
  CLINICAL_HOLD: 'Cần xác nhận chuyên môn',
  NO_SLOT: 'Chưa có lịch phù hợp trong ca'
}
export const issue = (v: Patient) => reasons[v.guard] ?? states[v.state]
export const methods = (v: Patient) => v.items.map((x) => x.name).join(' + ') || issue(v)
export const working = (e: Employee) => e.employment === 'ACTIVE' && e.duty === 'ON_DUTY' && !e.pending
export function availability(e: Employee) {
  if (!working(e)) return e.pending ? 'Chờ bàn giao' : e.duty === 'ON_BREAK' ? 'Tạm nghỉ' : 'Nghỉ'
  return e.busy ? (e.busyUntil ? 'Bận đến ' + hour(e.busyUntil) : 'Đang bận') : 'Trống trực tiếp'
}
export const monitor = (e: Employee) => (e.monitorLimit === null ? 'Chưa duyệt' : e.monitors + '/' + e.monitorLimit)
export const minutes = (n: number) => Math.round(n / 60000) + ' phút'
export const alertDue = (b: Board, v: Patient, now: number) =>
  v.bypasses >= b.preferences.waitAlertBypasses || now - v.queued >= b.preferences.waitAlertMinutes * 60000
export function sameVersion(b: Board, v: Stamp) {
  return (
    v.epoch === b.recoveryEpoch &&
    v.revision === b.revision &&
    v.configVersion === b.configVersion &&
    v.windowKey === b.windowKey
  )
}
export const stamp = (b: Board) => ({ revision: b.revision, windowKey: b.windowKey })
export const titleOf = (v: Patient) => v.name + ' · ' + v.code
export const timed = (stop?: string) => stop === 'BEST_FOUND_TIME_LIMIT' || stop === 'CANDIDATE_LIMIT'
export const problems: Record<string, string> = {
  OUTSIDE_WINDOW: 'Chưa có ca đang mở. Kiểm tra ca tại quầy tiếp nhận.',
  RECOVERY_REQUIRED: 'Đang đối chiếu sau phục hồi. Chỉ tiếp tục sau khi kiểm tra giường, máy và nhân viên.',
  UNAUTHENTICATED: 'Phiên đã hết hạn hoặc đổi người trực. Vui lòng đăng nhập lại.',
  FORBIDDEN: 'Tài khoản không có quyền thực hiện thao tác này.',
  STALE_REVISION: 'Dữ liệu đã thay đổi. Hãy tính lại trước khi xác nhận.',
  EMPLOYEE_UNAVAILABLE: 'Nhân viên đã bận hoặc không đủ điều kiện trong khung giờ này. Hãy chọn người khác.',
  BED_AWAITING_CLEANUP: 'Giường đang vệ sinh. Chờ xác nhận sạch rồi tính lại.',
  BED_NOT_READY: 'Giường chưa sẵn sàng. Kiểm tra tình trạng và chọn lại giường.',
  RETRY_REQUIRED: 'Có thay đổi đồng thời. Tải lại để kiểm tra trước khi thử lại.',
  RESOURCE_CONFLICT: 'Không xếp được lịch này. Kiểm tra khoảng bận, kỹ năng, giám sát, thiết bị và giờ kết thúc.',
  UNPROVEN_PRIORITY: 'Chưa đủ căn cứ về lượt chờ trước. Hãy tính lại.',
  NOT_ELIGIBLE: 'Lượt chưa đủ điều kiện. Kiểm tra chỉ định và thời hạn đặt chờ.',
  RECHECK_REQUIRED: 'Chưa thể thay người đúng giờ. Giữ nguyên giường và kiểm tra tình trạng thực tế.',
  QUEUE_PRIORITY: 'Có lượt trước đủ điều kiện. Cần xem xét và ghi lý do cho từng ngoại lệ.',
  NO_FEASIBLE_PLAN_WITHIN_BUDGET: 'Chưa tìm được phương án trong thời gian cho phép. Hãy thử lại.',
  DISPATCH_BUSY: 'Máy đang tính yêu cầu khác. Vui lòng thử lại.',
  INVALID_ACTUAL_TIME: 'Kiểm tra thứ tự, giờ thực tế, thời gian chuyển bước và các khoảng đã ghi.',
  INVALID_CLEANUP: 'Kiểm tra lúc rời giường, người dọn và thời gian vệ sinh thực tế.',
  PROCEDURE_LIMIT: 'Chỉ định vượt giới hạn thủ thuật. Kiểm tra lịch sử và điều kiện sử dụng lại.',
  HISTORY_REVIEW: 'Cần đối chiếu lịch sử trước khi tiếp tục.',
  INVALID_STEP: 'Bước này chưa thể thực hiện. Đối chiếu tiến trình và tải lại.',
  INVALID_HANDOFF: 'Không đủ điều kiện bàn giao. Kiểm tra người đang làm và người nhận.',
  INCOMPLETE_ORDER: 'Còn bước cần hoàn tất trước khi kết thúc buổi.',
  BED_USE_UNVERIFIED: 'Kiểm tra lại việc sử dụng giường trước khi xác nhận.',
  INVALID_DATA: 'Dữ liệu chưa hợp lệ. Kiểm tra các trường và kích thước kịch bản.',
  INVALID_WAIT: 'Giờ xét lại phải nằm trong ca và sau giờ hiện tại.',
  INVALID_PROFILE: 'Kiểm tra lại cơ cấu gói và tỷ lệ khám đầu.',
  UNPAIRED_SCENARIOS: 'Hai kịch bản cần cùng kỳ, cùng tập khách và chỉ thay đổi một điều kiện.',
  CATALOG_UNAVAILABLE: 'Chưa xác minh được máy hoặc dữ liệu tại quầy.'
}
export const problem = (error: unknown) =>
  error instanceof ApiError
    ? (problems[error.code] ?? 'Chưa thể thực hiện. Tải lại để kiểm tra tình trạng mới nhất.')
    : 'Chưa nhận được phản hồi. Kiểm tra kết nối và tải lại.'
export async function compute<T>(user: Session, path: string, data: object, signal: AbortSignal) {
  const result = await request<{ value: T }>(path, {
    method: 'POST',
    signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
    body: JSON.stringify(data),
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': user.csrfToken }
  })
  return result.value
}
