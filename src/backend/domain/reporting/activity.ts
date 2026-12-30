const hour = 3600000
const day = 24 * hour
export const dayStart = (date: string) => Date.parse(date + 'T00:00:00+07:00')

// At most 24 columns, anchored at the requested start. The final interval may be shorter.
export function activity(from: number, to: number) {
  const duration = to - from
  const step =
    [hour / 12, hour / 4, hour / 2, hour, 2 * hour, 4 * hour, 6 * hour, 12 * hour, day].find(
      (width) => duration <= 24 * width
    ) ?? Math.ceil(duration / (24 * day)) * day
  const counts = Array<number>(Math.ceil(duration / step)).fill(0)
  return {
    series: { from, to, step, counts },
    add(time: number, value = 1) {
      if (time >= from && time < to) {
        const index = Math.floor((time - from) / step)
        counts[index] = counts[index]! + value
      }
    }
  }
}
