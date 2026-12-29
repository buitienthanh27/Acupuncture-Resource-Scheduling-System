import type { BoardVisit } from './types'

export function bucket(v: BoardVisit) {
  switch (v.state) {
    case 'WAITING_INITIAL_EXAM':
      return 0
    case 'PENDING_ORDER_DETAILS':
    case 'PENDING_EXTERNAL':
      return 1
    case 'QUEUED_FOR_BED':
      return v.measured && !v.screeningPending ? 3 : 2
    case 'ALLOCATED':
      return 4
    default:
      return -1
  }
}
