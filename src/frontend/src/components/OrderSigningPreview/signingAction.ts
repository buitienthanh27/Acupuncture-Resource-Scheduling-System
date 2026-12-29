import type { Duration } from '../../types/order-draft.type'

export function signingAction(duration?: Duration | '') {
  return duration === 'VISIT' ? 'Ký riêng buổi này' : duration === 'COURSE' ? 'Ký đến hết đợt' : 'Ký chỉ định'
}
