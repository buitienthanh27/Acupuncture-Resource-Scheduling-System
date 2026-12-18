import {expect,it} from 'vitest'
import {api,auth,post,runtime} from './clinic-api.js'
import {prepare,packageId} from './scheduling-fixture.js'

// A repeatable local measurement, not a target-PC NFR threshold or a proof of optimality.
it('DSP-09/11 local API timings include actual PostgreSQL reads and worker startup',async()=>{
  await prepare()
  const profile={initialExamRatio:0,mix:[{packageId,weight:1}]}
  const read=()=>auth(api.get('/api/v1/dispatch/board')).expect(200)
  const evaluate=()=>auth(post('/dispatch/evaluate')).send({}).expect(200)
  const forecast=()=>auth(post('/dispatch/shift-capacity/evaluate')).send({profile}).expect(200)
  const b=(await read()).body.value
  expect(b.visits).toHaveLength(1)
  const samples={board:[] as number[],evaluate:[] as number[],forecast:[] as number[]}
  const runs=process.env.CLINICFLOW_PROFILE==='1'?20:2
  for(let n=0;n<=runs;n++){
    for(const [name,fn] of [['board',read],['evaluate',evaluate],['forecast',forecast]] as const){
      const start=performance.now()
      const response=await fn()
      if(n)samples[name].push(Math.round((performance.now()-start)*10)/10)
      expect(response.body.value.revision).toBe(b.revision)
      if(name==='evaluate')expect(response.body.value.proposal.schedule).toHaveLength(1)
      if(name==='forecast')expect(response.body.value.waiting).toBe(1)
    }
  }
  expect((await runtime.query("SELECT FROM resource_reservations")).rowCount).toBe(0)
  if(runs===20)console.info('CLINICFLOW_PROFILE',JSON.stringify({node:process.version,
    postgres:(await runtime.query("SHOW server_version")).rows[0].server_version,
    staff:b.employees.length,beds:b.beds.filter((x:{kind:string})=>x.kind==='TREATMENT_BED').length,
    machines:b.machines.length,waiting:b.visits.length,warmup:1,samples}))
},45000)
