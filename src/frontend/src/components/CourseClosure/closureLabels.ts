import type { ClosureOutcome } from '../../types/medical-record.type'

export const outcomes: Record<ClosureOutcome, string> = {
  COMPLETE: 'Hoàn tất liệu trình',
  EARLY_STOP: 'Kết thúc sớm',
  TRANSFER: 'Chuyển viện'
}

export function closureLabel(outcome: ClosureOutcome, destination: string) {
  return outcomes[outcome] + (outcome === 'TRANSFER' && destination.trim() ? ' đến ' + destination.trim() : '')
}

export function dateLabel(value: string) {
  const [year, month, day] = value.split('-')
  return day + '/' + month + '/' + year
}
