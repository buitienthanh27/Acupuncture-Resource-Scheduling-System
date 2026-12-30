import { can, type Station } from '../../features/clinical/types'

export function doctorTask(station: Station, status: string) {
  if (status === 'SCREENING_REVIEW' && can(station, 'SIGN_ORDER')) return { kind: 'EXAM', next: 'Xác nhận sau đo' }
  if (status === 'DAY_LIMIT_REVIEW' && can(station, 'APPROVE_DAY'))
    return { kind: 'EXAM', next: 'Duyệt suất trong ngày' }
  if (status === 'TREATMENT_REVIEW' && can(station, 'SIGN_ORDER')) return { kind: 'PHASE', next: 'Đang điều trị' }
  if (status === 'PAUSED') return { kind: 'PHASE', next: 'Duyệt chạy lại máy' }
  if (!station.mayCloseCourse) return null
  if (status === 'DETAIL_REQUESTED' && can(station, 'SUBMIT_DETAIL'))
    return { kind: 'RECORD', next: 'Cần bổ sung hồ sơ' }
  if (['COMPLETED', 'INTERRUPTED'].includes(status) && can(station, 'CLOSE_COURSE'))
    return { kind: 'RECORD', next: 'Xem xét kết thúc đợt' }
  return null
}
