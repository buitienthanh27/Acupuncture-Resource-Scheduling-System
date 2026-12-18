import {expect,it,vi} from 'vitest'
import type {TransactionContext} from '../../src/backend/domain/shared/transaction-context.js'
import type {MetricsDependencies} from '../../src/backend/application/ports/reporting.js'
import {GetOperationalKpis} from '../../src/backend/application/use-cases/reporting/operational-kpis.js'

const m=60000,range={from:0,to:120*m}
function fixture(){
  const tx={} as TransactionContext
  const session={id:'s',packageId:'pkg',end:30*m,outcome:'NORMAL' as const,complete:true}
  const agent={id:'e',at:0,initial:true,version:1,admin:null,duty:'ON_DUTY',active:true,canTreat:true,canExamine:false}
  const run={fingerprint:'same',status:'BEST_FOUND' as const,resources:['1'],validated:true,completedWithinH:7,waitingCost:9}
  const d:MetricsDependencies={
    read:vi.fn(async<T>(work:(ctx:TransactionContext)=>Promise<T>)=>work(tx)) as MetricsDependencies['read'],
    access:vi.fn(async()=>({sessionId:'private'})),state:vi.fn(async()=>({now:200*m,epoch:'origin',revision:'12'})),
    resources:{historyOptions:async()=>({diagnoses:[],packages:[],methods:[]})},
    metrics:{read:vi.fn(async()=>({
      actual:{sessions:[session],methods:[]},history:{sessions:[{...session,id:'h'},{...session,id:'i'}],methods:[]},
      steps:[{session:'s',end:30*m,due:27*m}],bedWork:[{id:'b',start:0,end:30*m}],direct:[{id:'e',start:12*m,end:22*m}],
      exams:[],cleaning:[],waitingForCleaner:[],
      visits:[{visit:'v',queued:-5*m,started:10*m,examined:true,left:false,deferred:false},
        {visit:'old',queued:0,started:null,examined:true,left:true,deferred:true}]
    }))},
    capacity:{capacityHistory:vi.fn(async()=>({beds:['b'],employees:['e'],qualified:[{id:'e',start:10*m,end:52*m}]}))},
    timeline:{timeline:vi.fn(async()=>({beds:[{...agent,id:'b',admin:'ACTIVE'}],
      employees:[agent,{...agent,duty:'OFF_DUTY',initial:false,at:50*m,version:2}],
      visits:[{visit:'v',at:-2*m,action:'WAITING_ABSENT',version:1},{visit:'v',at:4*m,action:'WAITING_RETURN',version:2},
        {visit:'old',at:5*m,action:'DEFER',version:3}],conflicts:[]}))},
    manifest:async()=>({assumptions:{bed:{kind:'HOMOGENEOUS',minutes:30},staff:{minutes:10},toleranceMinutes:1},
      simulation:{base:run,extra:{...run,resources:['1','2'],completedWithinH:9}}})}
  return {tx,d,get:(signal=new AbortController().signal)=>new GetOperationalKpis(d).execute('user',range,signal)}
}

it('RPT-01 merges only one read snapshot and separates history, actual, departures and paired solver results',async()=>{
  const {d,get,tx}=fixture()
  const result=await get()
  expect(d.read).toHaveBeenCalledTimes(1)
  expect(d.access).toHaveBeenCalledWith(tx,'user','reports:read',false)
  expect(d.metrics.read).toHaveBeenCalledWith(tx,{...range,asOf:200*m})
  expect(d.capacity.capacityHistory).toHaveBeenCalledWith(tx,0,120*m)
  expect(d.timeline.timeline).toHaveBeenCalledWith(tx,{...range,asOf:200*m},['v','old'])
  expect(result).toMatchObject({actual:{normal:1},history:{normal:2},simulation:{completedDelta:2},
    wait:{sample:1,mean:15,absentMinutes:6},departures:{'AFTER_EXAM:SHIFT_CAPACITY_DEFERRED':1},
    directUse:{denominator:40,percent:25},bounds:{bedBound:4,staffBound:4},late:1})
  expect(JSON.stringify(result)).not.toContain('private')
})

it('RPT-01 unknown timelines, conflicts and unverified assumptions are never treated as measured zeros',async()=>{
  const {d,get}=fixture()
  delete d.manifest
  d.timeline.timeline=async()=>({beds:[],employees:[],visits:[],conflicts:null})
  expect(await get()).toMatchObject({directUse:{percent:null},bedUse:{percent:null},late:null,conflicts:null,
    simulation:null,missing:{bedTimeline:true,staffTimeline:true,exits:1},bounds:{bedBound:null,staffBound:null}})
})

it('RPT-01 cancels or denies before reading clinical rows',async()=>{
  const {d,get}=fixture()
  await expect(get(AbortSignal.abort())).rejects.toThrow()
  expect(d.access).not.toHaveBeenCalled()
  d.access=async()=>{throw Error('denied')}
  await expect(get()).rejects.toThrow('denied')
  expect(d.metrics.read).not.toHaveBeenCalled()
})
