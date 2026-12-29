import { it, expect } from 'vitest'
import { api, auth } from './clinic-api.js'
import { reserve } from './execution-fixture.js'
const url = '/api/v1/reports/kpis'
const period = () => ({
  from: new Date(Date.now() - 86400000).toISOString(),
  to: new Date(Date.now() + 86400000).toISOString()
})
it('RPT-01/02 interruption before treatment is preserved, without an execution or a counted visit', async () => {
  const { command, bed } = await reserve()
  await command(bed + 'contact', 1).expect(200)
  const result = await command('interrupt', 2, { decision: 'PRESERVE' }).expect(200)
  expect(result.body.value.counted).toBe(false)
  const metrics = (await auth(api.get(url).query(period())).expect(200)).body
  expect(metrics.actual).toMatchObject({ normal: 0, interruptedPreserved: 1 })
  const { daily } = await import('./report-fixture.js')
  const day = new Date(result.body.value.at + 7 * 3600000).toISOString().slice(0, 10)
  expect((await daily(day)).rows).toHaveLength(0)
})
