import { DueReminders } from '../application/use-cases/treatments/reminders.js'

export class ReminderLoop {
  private timer?: ReturnType<typeof setTimeout>
  private readonly rules = new DueReminders()
  private enabled = false
  private changed = false
  private active: Promise<void> | undefined
  constructor(
    private readonly read: () => Promise<{
      now: number
      minutes: number
      pending: { alarm: string; deadline: number }[]
    }>,
    private readonly notify: () => void,
    private readonly failure: () => void
  ) {}
  start() {
    if (!this.enabled) {
      this.enabled = true
      this.refresh()
    }
  }
  refresh() {
    if (!this.enabled) return
    clearTimeout(this.timer)
    if (this.active) {
      this.changed = true
      return
    }
    this.timer = setTimeout(() => {
      this.active = this.check().finally(() => {
        this.active = undefined
        if (this.changed) {
          this.changed = false
          this.refresh()
        }
      })
    }, 0)
  }
  private async check() {
    // A periodic read also recovers a lost invalidation after commit.
    let wake = 30000
    try {
      const { now, minutes, pending } = await this.read()
      if (!this.enabled || this.changed) return
      const result = this.rules.execute(now, minutes, pending)
      if (result.notify) this.notify()
      wake = Math.min(wake, result.delay)
    } catch {
      this.failure()
    }
    if (this.enabled) this.timer = setTimeout(() => this.refresh(), Math.max(1, wake))
  }
  stop() {
    this.enabled = false
    clearTimeout(this.timer)
    return this.active
  }
}
