import type { AutoDispatch } from '../application/use-cases/scheduling/auto.js'
import type { StartupPorts } from '../application/use-cases/system/startup.js'
import { DomainError } from '../domain/shared/domain-error.js'

// One local dispatcher per verified host. Coalesce invalidations received during a search.
export class AutoLoop {
  private readonly control = new AbortController()
  private timer: ReturnType<typeof setTimeout> | undefined
  private active: Promise<void> | undefined
  private dirty = false
  private enabled = false
  constructor(
    private readonly useCase: Pick<AutoDispatch, 'execute'>,
    private readonly installation: Pick<StartupPorts, 'inspect'>,
    private readonly failure: () => void
  ) {}

  start() {
    if (!this.enabled && !this.control.signal.aborted) {
      this.enabled = true
      this.changed()
    }
  }
  changed() {
    if (!this.enabled || this.control.signal.aborted) return
    clearTimeout(this.timer)
    this.dirty = true
    if (!this.active) this.timer = setTimeout(() => this.tick(), 0)
  }
  private tick(timerDue = false) {
    if (this.control.signal.aborted || this.active) return
    this.dirty = false
    this.active = this.run(timerDue).finally(() => {
      this.active = undefined
      if (this.dirty) this.changed()
    })
  }
  private async run(timerDue: boolean) {
    const signal = this.control.signal
    try {
      const state = await this.installation.inspect(AbortSignal.any([signal, AbortSignal.timeout(3000)]))
      if (state.binding !== 'established' || state.recovery || state.autoResumeRequired || signal.aborted) return
      const wake = await this.useCase.execute(signal, timerDue)
      if (!signal.aborted && wake.length)
        this.timer = setTimeout(() => this.tick(true), Math.max(1, Math.min(...wake) - Date.now()))
    } catch (error) {
      if (signal.aborted) return
      if (
        error instanceof DomainError &&
        ['OUTSIDE_WINDOW', 'RECOVERY_REQUIRED', 'POLICY_UNAVAILABLE'].includes(error.code)
      )
        return
      this.failure()
    }
  }
  stop() {
    this.control.abort()
    clearTimeout(this.timer)
    return this.active
  }
}
