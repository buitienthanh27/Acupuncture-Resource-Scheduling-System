import { useMemo } from 'react'
import type { Bed, Slot } from '../features/clinical/types'

export type Opening = {
  key: string
  zone: string
  start: number
  end: number
  minutes: number
  packageId: string
  requiredMinutes: number
  options: Slot[]
}

// Different people, beds or machines can cover the same opening. Keep each tuple
// intact. Neither the number of tuples nor the number of openings is a patient count.
export function groupOpenings(slots: Slot[], beds: Bed[], room: string) {
  const stations = new Map(beds.filter((b) => !room || b.zone === room).map((b) => [b.id, b]))
  const byWindow = new Map<string, Opening>()
  const seen = new Set<string>()
  let longest = 0
  for (const slot of slots) {
    const bed = stations.get(slot.bed)
    if (!bed) continue
    const { start, end, packageId, packageVersion, requiredMinutes } = slot
    const key = JSON.stringify([bed.zone, start, end, packageId, packageVersion, requiredMinutes])
    const option = JSON.stringify([key, bed.id, slot.employee, slot.machine])
    if (seen.has(option)) continue
    seen.add(option)
    const existing = byWindow.get(key)
    if (existing) existing.options.push(slot)
    else {
      const minutes = Math.floor((end - start) / 60000)
      longest = Math.max(longest, minutes)
      byWindow.set(key, { key, zone: bed.zone, start, end, minutes, packageId, requiredMinutes, options: [slot] })
    }
  }
  const openings = [...byWindow.values()].sort(
    (a, b) => a.start - b.start || b.minutes - a.minutes || a.zone.localeCompare(b.zone, 'vi')
  )
  const codes = new Intl.Collator('vi', { numeric: true })
  for (const group of openings)
    group.options.sort((a, b) => codes.compare(stations.get(a.bed)!.code, stations.get(b.bed)!.code))
  return { openings, longest }
}

export default function useDispatchGaps(slots: Slot[] | undefined, beds: Bed[], room: string) {
  return useMemo(() => groupOpenings(slots ?? [], beds, room), [slots, beds, room])
}
