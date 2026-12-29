import type { Placement } from '../../features/clinical/types'

// A release is a projection for the bed. It never completes a phase or clears a hold.
export function treatmentEnd(p: Placement) {
  return p.treatmentEnd ?? (p.parts.length ? Math.max(...p.parts.map((part) => part.end)) : null)
}
