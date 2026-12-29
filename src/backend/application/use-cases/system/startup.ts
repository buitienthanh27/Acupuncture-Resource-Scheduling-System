import { type Probe, withinBudget } from './readiness.js'

export type Binding = 'invalid' | 'handover' | 'established'
export interface Installation {
  binding: Binding
  recovery: boolean
  autoResumeRequired: boolean
}

export interface StartupPorts {
  inspect(signal: AbortSignal): Promise<Installation>
  requireAutoConfirmation(): Promise<void>
  enableAutoEvaluation(): void
}

export type StartupResult =
  | { status: 'STARTING'; retryAllowed: boolean }
  | { status: 'BLOCKED' | 'SETUP_REQUIRED' | 'RECOVERY_REQUIRED' | 'READY' }

// One launch, one retry budget. An authenticated first read starts the retry loop.
export class ReadStartup {
  private deadline = 0
  private retryTimer: ReturnType<typeof setTimeout> | undefined
  private pending: Promise<StartupResult> | undefined
  private terminal: StartupResult | undefined
  private readonly cancelled = new AbortController()

  constructor(
    private readonly database: Probe,
    private readonly ports: StartupPorts,
    private readonly unclean: boolean,
    private readonly now: () => number = () => performance.now()
  ) {}

  async afterRecovery() {
    // Only a committed release may invalidate the cached decision. Still verify installation and DB.
    if (this.pending) await this.pending
    if (this.terminal?.status === 'RECOVERY_REQUIRED') {
      this.terminal = undefined
      this.deadline = 0
    }
    return this.read()
  }

  cancel() {
    clearTimeout(this.retryTimer)
    this.cancelled.abort()
  }

  read(manualRetry = false): Promise<StartupResult> {
    if (this.cancelled.signal.aborted) return Promise.resolve({ status: 'BLOCKED' })
    if (this.terminal) return Promise.resolve(this.terminal)
    if (this.pending) return this.pending
    clearTimeout(this.retryTimer)
    const now = this.now()
    if (!this.deadline || (manualRetry && now >= this.deadline)) this.deadline = now + 30_000
    this.pending = this.attempt(this.deadline - now)
      .then((result) => {
        if (result.status !== 'STARTING') this.terminal = result
        else if (!result.retryAllowed && !this.cancelled.signal.aborted) {
          this.retryTimer = setTimeout(
            () => {
              void this.read().catch(() => {
                this.terminal = { status: 'BLOCKED' }
              })
            },
            Math.min(1000, this.deadline - this.now())
          )
        }
        return result
      })
      .finally(() => {
        this.pending = undefined
      })
    return this.pending
  }

  private async attempt(remaining: number): Promise<StartupResult> {
    const signal = this.cancelled.signal
    let state: Installation | undefined
    const connected = await withinBudget(
      async (attemptSignal) => {
        if (!(await this.database(attemptSignal)) || attemptSignal.aborted) return false
        state = await this.ports.inspect(attemptSignal)
        return true
      },
      Math.min(3000, remaining),
      signal
    )
    if (signal.aborted) return { status: 'BLOCKED' }
    if (!connected || !state) return { status: 'STARTING', retryAllowed: this.now() >= this.deadline }
    if (state.binding === 'invalid') return { status: 'BLOCKED' }
    if (state.recovery) return { status: 'RECOVERY_REQUIRED' }
    if (state.binding === 'handover') return { status: 'SETUP_REQUIRED' }
    if (this.unclean) await this.ports.requireAutoConfirmation()
    if (!this.unclean && !state.autoResumeRequired && !signal.aborted) this.ports.enableAutoEvaluation()
    return { status: 'READY' }
  }
}
