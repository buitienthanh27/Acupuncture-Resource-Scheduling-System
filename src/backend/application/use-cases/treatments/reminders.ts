// One local desk. Group reminders per check without transferring identifiers to Windows.
export class DueReminders {
  private last = new Map<string, number>()
  execute(now: number, minutes: number, pending: { alarm: string; deadline: number }[]) {
    const active = new Map<string, number>()
    let notify = false,
      next = Infinity
    for (const { alarm, deadline } of pending) {
      const previous = this.last.get(alarm)
      const due = previous === undefined ? deadline : previous + minutes * 60000
      if (due <= now) {
        notify = true
        active.set(alarm, now)
        next = Math.min(next, now + minutes * 60000)
      } else {
        if (previous !== undefined) active.set(alarm, previous)
        next = Math.min(next, due)
      }
    }
    this.last = active
    return { notify, delay: next - now }
  }
}
