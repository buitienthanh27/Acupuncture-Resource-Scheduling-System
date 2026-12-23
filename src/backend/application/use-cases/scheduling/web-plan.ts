import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { WebClinic } from '../../ports/clinical/flow.js'
import type { Selection } from '../../ports/clinical/scheduling.js'
import type { WriteDependencies } from './commit.js'
import { readInputs } from './inputs.js'
import { cohort, type Hold } from '../../../domain/scheduling/model.js'
import { solve } from '../../../domain/scheduling/solve.js'
import { gapFinder,requiredMinutes } from '../../../domain/scheduling/gaps.js'
import { requireFact as check } from '../../../domain/clinical/intake.js'
import { allocateGroup, lockQueue } from './commit.js'

export class WebPlan {
  constructor(private readonly d:WriteDependencies,private readonly web:WebClinic){}
  async preview(tx:Tx) {
    const {snapshot:s,programs}=await readInputs(this.d,tx)
    const queue=cohort(s)
    const confirmed=new Set(await this.web.store.measured(tx,queue.map(v=>v.id)))
    const guiding=new Set(await this.web.store.awaitingGuidance(tx,queue.map(v=>v.id)))
    for(const v of queue) if(v.guard==='ELIGIBLE' && (guiding.has(v.id) || !confirmed.has(v.id) ||
      await this.web.store.usedToday(tx,v.patient,s.asOf)))v.guard='CLINICAL_HOLD'
    const linked=new Set(await this.web.clinicians(tx,'TECHNICIAN'))
    const windows=new Map((await this.web.availability(tx,s.windowKey)).map(w=>[w.id,w]))
    const holds:Hold[]=[...s.holds]
    s.employees=s.employees.filter(e=>{
      const w=windows.get(e.id)
      if(!linked.has(e.id)||!w?.treat)return false
      const block=(start:number,end:number)=>{
        if(start>=end)return
        for(const kind of ['STAFF_DIRECT','MONITOR'] as const)
          holds.push({kind,id:e.id,start,end,phase:'PLANNED',stepId:'hours-'+e.id+'-'+start})
      }
      if(w.start!==null)block(s.asOf,w.start)
      if(w.end!==null)block(w.end,s.shiftEnd)
      return true
    })
    // A closed personal window is unavailable even for staff with multiple monitoring slots.
    for(const e of s.employees){
      const w=windows.get(e.id)!
      e.qualifications=e.qualifications.map(q=>({...q,start:Math.max(q.start,w.start??s.asOf),
        end:Math.min(q.end??s.shiftEnd,w.end??s.shiftEnd)})).filter(q=>q.start<q.end)
    }
    s.holds=holds
    const gaps=gapFinder(s,programs)
    const result=solve(s,s.shiftEnd,undefined,false,gaps.score)
    const gap=result.termination==='BEST_FOUND'&&result.schedule.length+result.skipped.length===queue.length &&
      !result.skipped.some(x=>x.reason==='WAIT_REVIEW')?gaps.find(result.schedule,true):null
    const shortfalls=result.skipped.flatMap(x=>{
      const visit=queue.find(v=>v.id===x.visit)
      if(x.reason!=='NO_SLOT'||!visit||visit.needsExam||visit.runWithDirect)return []
      const minutes= Math.ceil(requiredMinutes(s,visit)-(s.shiftEnd-s.asOf)/60000)
      return minutes>0?[{visit:x.visit,minimumMissingMinutes:minutes}]:[]
    })
    const immediate=result.schedule.filter(p=>p.start===s.asOf)
    const selection:Selection={
      revision:s.revision,windowKey:s.windowKey,mode:s.mode,asOf:s.asOf,source:'RECOMMENDED_APPROVED',
      expected:queue.map(v=>({visit:v.id,version:v.version,courseVersion:v.courseVersion,orderId:v.orderId,orderVersion:v.orderVersion})),
      schedule:immediate,exceptions:[],
    }
    const proposal=this.d.orders.digest(JSON.stringify([s.epoch,s.configVersion,s.revision,s.windowKey,selection.expected,
      immediate.map(p=>[p.visit,p.bed,p.parts.map(x=>[x.kind,x.item,x.employee,x.equipment,x.start-s.asOf,x.busyUntil-s.asOf])])]))
    return {snapshot:s,selection,summary:{proposal,asOf:s.asOf,gap,shortfalls,revision:s.revision,immediate,skipped:result.skipped,
      future:result.schedule.filter(p=>p.start>s.asOf),termination:result.termination}}
  }
  async commit(tx:Tx,actor:string,revision:string,proposal:string){
    const first=await this.preview(tx)
    check(first.summary.revision===revision && first.summary.proposal===proposal,'STALE_REVISION')
    check(first.selection.schedule.length,'NO_IMMEDIATE_SLOT')
    await lockQueue(this.d,tx,{...first.selection,operation:'COMMIT'})
    const fresh=await this.preview(tx)
    check(fresh.summary.revision===revision && fresh.summary.proposal===proposal,'STALE_REVISION')
    return allocateGroup(this.d,tx,fresh.selection,fresh.snapshot,actor,'APPROVED_WEB_PLAN')
  }
}
