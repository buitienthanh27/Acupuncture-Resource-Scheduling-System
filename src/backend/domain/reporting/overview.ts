import { activity } from './activity.js'
import type { MeasurementWindow } from './kpis.js'

interface Arrival {
  visit: string
  patient: string
  arrived: number
  state: string | null
  measured: boolean
  queued: number | null
}

interface Bed {
  id: string
  admin: string
  state: string
}

// One current row per visit. Its arrival determines the period, its state determines the live queue.
export function visitOverview(rows: readonly Arrival[], window: MeasurementWindow) {
  const groups = { exam: 0, verification: 0, measurement: 0, placement: 0, reserved: 0 }
  const patients = new Set<string>()
  const visits = new Set<string>()
  const admission = activity(window.from, window.to)
  let arrivals = 0,
    absent = 0,
    longestMinutes: number | null = null
  for (const row of rows) {
    if (row.arrived > window.asOf || visits.has(row.visit)) continue
    visits.add(row.visit)
    if (row.arrived >= window.from && row.arrived < window.to) {
      arrivals++
      admission.add(row.arrived)
      patients.add(row.patient)
    }
    switch (row.state) {
      case 'TEMPORARILY_ABSENT':
        absent++
        continue
      case 'WAITING_INITIAL_EXAM':
        groups.exam++
        continue
      case 'PENDING_ORDER_DETAILS':
      case 'PENDING_EXTERNAL':
        groups.verification++
        continue
      case 'QUEUED_FOR_BED':
        if (row.measured) groups.placement++
        else groups.measurement++
        break
      case 'ALLOCATED':
        groups.reserved++
        break
      default:
        continue
    }
    if (row.queued !== null && row.queued <= window.asOf)
      longestMinutes = Math.max(longestMinutes ?? 0, (window.asOf - row.queued) / 60000)
  }
  return {
    arrivals,
    admission: admission.series,
    patients: patients.size,
    waiting: { groups, absent, longestMinutes, total: Object.values(groups).reduce((sum, n) => sum + n, 0) }
  }
}

// Count physical states. A bed being withdrawn stays in use until released.
export function bedOverview(rows: readonly Bed[]) {
  const beds = { active: 0, treating: 0, ready: 0, reserved: 0, cleaning: 0 }
  for (const bed of rows) {
    if (bed.admin !== 'ACTIVE' && !(bed.admin === 'DRAINING' && bed.state !== 'READY')) continue
    beds.active++
    if (bed.state === 'READY') beds.ready++
    if (bed.state === 'RESERVED') beds.reserved++
    if (bed.state === 'CLEANING') beds.cleaning++
    if (bed.state === 'IN_TREATMENT') beds.treating++
  }
  return beds
}
