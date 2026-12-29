import { expect, it } from 'vitest'
import { api, auth, post, runtime } from './clinic-api.js'
import { prepare, packageId } from './scheduling-fixture.js'

// A repeatable local measurement, not a target-PC NFR threshold or a proof of optimality.
it('DSP-09/11 local API timings include actual PostgreSQL reads and worker startup', async () => {
  await prepare()
  const profile = { initialExamRatio: 0, mix: [{ packageId, weight: 1 }] }
  const read = () => auth(api.get('/api/v1/dispatch/board')).expect(200)
  const evaluate = () => auth(post('/dispatch/evaluate')).send({}).expect(200)
  const forecast = () => auth(post('/dispatch/shift-capacity/evaluate')).send({ profile }).expect(200)
  const fullProfile = process.env.CLINICFLOW_PROFILE === '1'
  const patientRows = 10000
  if (fullProfile) {
    await runtime.query(
      `INSERT INTO patients(id,internal_code,display_name)
      SELECT uuidv4(),'NFR-'||i,'Hồ sơ mẫu '||i FROM generate_series(1,$1::int) i`,
      [patientRows]
    )
  }
  const b = (await read()).body.value
  expect(b.visits).toHaveLength(1)
  const samples = { board: [] as number[], evaluate: [] as number[], forecast: [] as number[], search: [] as number[] }
  const first: Partial<Record<keyof typeof samples, number>> = {}
  const runs = fullProfile ? 20 : 2
  for (let n = 0; n <= runs; n++) {
    for (const [name, fn] of [
      ['board', read],
      ['evaluate', evaluate],
      ['forecast', forecast]
    ] as const) {
      const start = performance.now()
      const response = await fn()
      const elapsed = Math.round((performance.now() - start) * 10) / 10
      if (n) samples[name].push(elapsed)
      else first[name] = elapsed
      expect(response.body.value.revision).toBe(b.revision)
      if (name === 'evaluate') expect(response.body.value.proposal.schedule).toHaveLength(1)
      if (name === 'forecast') expect(response.body.value.waiting).toBe(1)
    }
    if (fullProfile) {
      const query = 'NFR-' + patientRows
      const start = performance.now()
      const response = await auth(api.get('/api/v1/patients')).query({ q: query }).expect(200)
      const elapsed = Math.round((performance.now() - start) * 10) / 10
      expect(response.body.value.map((row: { internalCode: string }) => row.internalCode)).toEqual([query])
      if (n) samples.search.push(elapsed)
      else first.search = elapsed
    }
  }
  expect((await runtime.query('SELECT FROM resource_reservations')).rowCount).toBe(0)
  if (fullProfile)
    console.info(
      'CLINICFLOW_PROFILE',
      JSON.stringify({
        node: process.version,
        postgres: (await runtime.query('SHOW server_version')).rows[0].server_version,
        staff: b.employees.length,
        beds: b.beds.filter((x: { kind: string }) => x.kind === 'TREATMENT_BED').length,
        machines: b.machines.length,
        waiting: b.visits.length,
        patientRows: patientRows + 1,
        first,
        samples,
        peakKiB: process.resourceUsage().maxRSS
      })
    )
}, 45000)
