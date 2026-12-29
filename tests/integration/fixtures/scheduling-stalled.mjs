// Only the final reply is stalled. Exercise the real candidate and validator before the watchdog.
import { parentPort, workerData } from 'node:worker_threads'
import { metrics } from '../../../dist/backend/domain/scheduling/simulation.js'
import { solve } from '../../../dist/backend/domain/scheduling/solve.js'
import { validateSchedule } from '../../../dist/backend/domain/scheduling/validate.js'
const s = workerData.snapshot
const result = solve(s, workerData.horizon)
if (result.schedule.length && !validateSchedule(s, result.schedule, result.horizon))
  parentPort.postMessage({
    best:
      workerData.type === 'simulate'
        ? { type: 'simulate', result, metrics: metrics(s, result) }
        : { type: 'evaluate', result }
  })
parentPort.on('message', () => {})
