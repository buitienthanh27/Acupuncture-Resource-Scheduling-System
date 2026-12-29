import { parentPort, workerData } from 'node:worker_threads'
import type { Job, Output } from '../../../application/ports/clinical/scheduling.js'
import { DomainError } from '../../../domain/shared/domain-error.js'
import { previewManual } from '../../../domain/scheduling/manual.js'
import { solve } from '../../../domain/scheduling/solve.js'
import { gapFinder } from '../../../domain/scheduling/gaps.js'
import { forecast } from '../../../domain/scheduling/forecast.js'
import { metrics } from '../../../domain/scheduling/simulation.js'
import { validateSchedule } from '../../../domain/scheduling/validate.js'

function execute(job: Job): Output {
  const s = job.snapshot
  if (job.type === 'forecast')
    return {
      type: job.type,
      result: forecast(s, job.profile, job.programs, (result) =>
        parentPort?.postMessage({ best: { type: job.type, result } })
      )
    }
  if (job.type === 'simulate') {
    const result = solve(s, job.horizon, (candidate) => {
      if (candidate.schedule.length && !validateSchedule(s, candidate.schedule, candidate.horizon))
        parentPort?.postMessage({ best: { type: job.type, result: candidate, metrics: metrics(s, candidate) } })
    })
    return { type: job.type, result, metrics: metrics(s, result) }
  }
  if (job.manual) return { type: job.type, ...previewManual(s, job.manual) }
  const result = solve(
    s,
    undefined,
    (candidate) => {
      if (candidate.schedule.length && !validateSchedule(s, candidate.schedule, candidate.horizon))
        parentPort?.postMessage({ best: { type: job.type, result: candidate } })
    },
    false,
    job.programs ? gapFinder(s, job.programs).score : undefined
  )
  const error = validateSchedule(s, result.schedule, result.horizon)
  if (error) throw new DomainError(error)
  return { type: job.type, result }
}

try {
  parentPort?.postMessage({ output: execute(workerData) })
} catch (error) {
  parentPort?.postMessage({ error: error instanceof DomainError ? error.code : 'WORKER_ERROR' })
}
