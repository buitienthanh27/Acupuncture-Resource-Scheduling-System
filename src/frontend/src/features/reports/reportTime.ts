const zone = 'Asia/Ho_Chi_Minh'
export const dateFormat = new Intl.DateTimeFormat('sv-SE', { timeZone: zone })
const full = new Intl.DateTimeFormat('vi-VN', {
  timeZone: zone,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23'
})
export const day = (date: string) => date.split('-').reverse().join('/')
export const time = (ms: number) => full.format(ms)
export const clock = new Intl.DateTimeFormat('vi-VN', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
  timeZone: zone
})
export function span(start: number, end: number) {
  return dateFormat.format(start) === dateFormat.format(end)
    ? clock.format(start) + ' – ' + clock.format(end)
    : time(start) + ' – ' + time(end)
}
