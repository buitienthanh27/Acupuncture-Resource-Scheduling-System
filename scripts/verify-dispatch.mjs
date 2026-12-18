// Run after npm run build. No database, live patient input or wall-clock data in the fixture.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { SchedulingExecutor } from '../dist/backend/infrastructure/workers/scheduling/executor.js'
import { RunCapacitySimulation, ReadSimulationComparison } from '../dist/backend/application/use-cases/scheduling/simulate.js'
import { validateSchedule } from '../dist/backend/domain/scheduling/validate.js'
import { solve } from '../dist/backend/domain/scheduling/solve.js'
import { forecast } from '../dist/backend/domain/scheduling/forecast.js'

const asOf = Date.UTC(2026,11,18,1)
const time = minutes => asOf + minutes * 60_000
const policy = { id:'POL', version:1, exam:10, between:1, cleanup:2, transition:1, move:1,
  candidates:10000, horizon:120, budgetMs:2000, sequence:'FIXED', tieBreakMode:'CONTINUITY',
  waitAlertBypasses:2, waitAlertMinutes:30 }
const employee = id => ({ id,version:1,employment:'ACTIVE',duty:'ON_DUTY',pending:null,
  canTreat:true,canExamine:false,monitorLimit:null,
  qualifications:[{procedureId:'P',skills:['DIRECT'],start:time(-60),end:null}] })
const program = { packageId:'PK',packageVersion:1,orderFlexible:false,packageFlexible:false,
  items:[{id:'I',versionId:'V',procedureId:'P',device:null,dependsOn:[],
    steps:[{stepKind:'DIRECT',durationMinutes:15,allowCloseoutHandoff:false}]}] }
const queue = ['S1','S2'].map((id,i)=>({ ...program,id,patient:id,orderId:id,version:1,courseVersion:1,
  orderVersion:1,diagnosisVersion:1,guard:'ELIGIBLE',bypasses:0,prior:['A'],previousPrimary:'A',
  waitUntil:null,needsExam:false,queued:time(i-5),windowKey:'AM' }))
const snapshot = { asOf, shiftEnd:time(17),effectiveCutoff:time(-3),accepting:false,recovery:false,
  mode:'RECOMMEND_ONLY',autoResumeRequired:false,epoch:'test',revision:'1',configVersion:1,
  windowKey:'AM',policy,employees:[employee('A')],machines:[],holds:[],queue,
  beds:['G1','G2'].map(id=>({id,version:1,kind:'TREATMENT_BED',admin:'ACTIVE',state:'READY'})) }
const digest = value => createHash('sha256').update(value).digest('hex')
const model = new RunCapacitySimulation({ digest, executor:new SchedulingExecutor(1),
  require:async(actor,permission)=>{assert.equal(actor,'fixture');assert.equal(permission,'simulations:run')} })
const scenario = { dataset:'SYNTHETIC',seed:'pairV1',snapshot,horizon:snapshot.shiftEnd }
async function run(input) {
  const result = await model.execute('fixture',input,new AbortController().signal)
  const { snapshot:s, horizon:h } = input
  assert.equal(result.manifest.termination,'BEST_FOUND')
  assert.equal(validateSchedule(s,result.schedule,h),null)
  const online = solve(s)
  assert.deepEqual(result.schedule,online.schedule)
  assert.equal(forecast(s,null,[]).feasible,result.metrics.completedWithinH)
  assert.equal(result.manifest.exploredCount,online.exploredCount)
  return result
}
const before = await run(scenario)
const after = await run({...scenario,snapshot:{...snapshot,employees:[employee('A'),employee('B')]}})
const comparison = new ReadSimulationComparison().execute(before,after)
assert.equal(comparison.completedDelta,1)
assert.equal(comparison.waitingDelta,-17*60_000)
console.log(JSON.stringify({ units:'UTC milliseconds', assumptions:'Synthetic, one active shift. Both orders verified. No current guard block. No initial exam.',
  before,after,comparison },null,2))
