import { Worker } from 'node:worker_threads'
import type { Executor, Job, Output } from '../../../application/ports/clinical/scheduling.js'
import { DomainError } from '../../../domain/shared/domain-error.js'

interface Message {
  best?: Output
  output?: Output
  error?: string
}

export class SchedulingExecutor implements Executor {
  private running = 0
  constructor(
    private readonly capacity: number,
    private readonly entry = new URL(
      import.meta.url.endsWith('.ts')
        ? '../../../../../dist/backend/infrastructure/workers/scheduling/entry.js'
        : './entry.js',
      import.meta.url
    )
  ) {
    if (!Number.isSafeInteger(capacity) || capacity < 1) throw new DomainError('INVALID_CAPACITY')
  }

  async run(job: Job, signal: AbortSignal): Promise<Output> {
    signal.throwIfAborted()
    if (this.running >= this.capacity) throw new DomainError('DISPATCH_BUSY')
    const worker = new Worker(this.entry, { workerData: job, env: {}, execArgv: [] })
    this.running++
    let timer: ReturnType<typeof setTimeout> | undefined
    let cancel: () => void = () => {}
    try {
      return await new Promise<Output>((resolve, reject) => {
        let best: Output | undefined
        cancel = () => reject(new DomainError('CANCELLED'))
        signal.addEventListener('abort', cancel, { once: true })
        worker.once('error', () => reject(new DomainError('WORKER_ERROR')))
        worker.once('exit', () => reject(new DomainError('WORKER_EXITED')))
        worker.on('message', (message: Message) => {
          if (signal.aborted) return cancel()
          if (message.best) best = message.best
          if (message.output) resolve(message.output)
          if (message.error) reject(new DomainError(message.error))
        })
        timer = setTimeout(() => {
          if (!best || best.type !== job.type) return reject(new DomainError('NO_FEASIBLE_PLAN_WITHIN_BUDGET'))
          best.result.termination = 'BEST_FOUND_TIME_LIMIT'
          resolve(best)
        }, job.snapshot.policy.budgetMs)
      })
    } finally {
      clearTimeout(timer)
      signal.removeEventListener('abort', cancel)
      await worker.terminate()
      this.running--
    }
  }
}
