import type { TransactionContext as Tx } from '../../../../shared/domain/transaction-context.js'
import { exam,nextSession,requireFact,waitingChange,type Course,type Visit } from '../../domain/services/intake.js'
import type { Authorization,Identity } from '../ports/intake.js'
import type { DeskDependencies,DeskStore } from '../ports/desk.js'

interface Target { patientId:string; courseId:string; courseVersion:number }
export interface VisitTarget extends Target {visitId:string;version:number}
interface Entry {tx:Tx;repo:DeskStore;course:Course;visit:Visit|null}
type State=Awaited<ReturnType<DeskDependencies['windows']['current']>>
type Output={version:number;status:string;[key:string]:unknown}
type Save=(state:State)=>Promise<Output>
type Access=Parameters<Authorization['require']>[2]

export async function execute(d:DeskDependencies,user:Identity,input:Target,operation:string,permission:Access,
  prepare:(entry:Entry)=>Promise<Save>){
  requireFact(user.actor && user.reason.trim() && user.key,'INVALID_COMMAND')
  const action={...user,operation,payload:input}
  const result=await d.uow.run(async tx=>{
    await d.security.require(tx,user.actor,permission)
    const initial=await d.windows.current(tx,false)
    requireFact(!initial.recovery && initial.epoch===user.epoch,'RECOVERY_REQUIRED')
    const replay=await d.security.claim(tx,action)
    if(replay) return {receipt:replay,changed:false}
    const patient=await d.patients.forTransaction(tx).get(input.patientId,true)
    requireFact(patient?.active,'PATIENT_UNAVAILABLE')
    const visits=d.visits.forTransaction(tx)
    const course=await visits.openCourse(patient.id)
    requireFact(course && input.courseId===course.id && input.courseVersion===course.version,'STALE_REVISION')
    const visit=await visits.active(patient.id)
    const save=await prepare({tx,repo:d.desk.forTransaction(tx),course,visit})
    const state=await d.windows.current(tx,true)
    requireFact(!state.recovery && state.epoch===user.epoch,'RECOVERY_REQUIRED')
    requireFact(state.configVersion===user.expectedConfigVersion,'STALE_REVISION')
    await d.security.require(tx,user.actor,permission)
    const value=await save(state)
    const receipt={value,pending:false,...await d.revisions.advance(tx,user.actor)}
    await d.security.record(tx,{event:operation,actor:user.actor,at:state.now,reason:user.reason,
      entityType:visit?'visit':'course',entity:visit?.id??course.id,before:{version:visit?.version??course.version,
        status:visit?.state??course.status},after:value})
    await d.security.remember(tx,action,receipt)
    return {receipt,changed:true}
  })
  if(result.changed){
    try{d.publish({operation,epoch:user.epoch,revision:result.receipt.revision})}catch{d.notifyFailure()}
  }
  return result.receipt
}

export function current(input:VisitTarget,visit:Visit|null){
  requireFact(visit && visit.id===input.visitId && visit.courseId===input.courseId && visit.version===input.version,'STALE_REVISION')
  return visit
}
const status=(v:Visit)=>({visitId:v.id,courseId:v.courseId,status:v.state,version:v.version})

export class StartInitialExam {
  constructor(private readonly d:DeskDependencies){}
  execute(user:Identity,input:VisitTarget & {examId:string;examDeskId:string;examinerId:string}){
    const d=this.d
    return execute(d,user,input,'EXAM_STARTED','exam:start',async({tx,repo,course,visit})=>{
      const v=exam(current(input,visit),'START_EXAM',course.id)
      const {examDeskId,examinerId,examId}=input
      const resources=await d.resources.lockAndRead(tx,{employees:[examinerId],beds:[examDeskId],machines:[]})
      const desk=resources.beds.find(b=>b.id===examDeskId)
      const person=resources.employees.find(e=>e.id===examinerId)
      requireFact(desk?.admin==='ACTIVE' && desk.kind==='EXAM_DESK' && desk.state==='READY','RESOURCE_CONFLICT')
      requireFact(person?.employment==='ACTIVE' && person.canExamine && person.duty==='ON_DUTY' && !person.pending,'EXAMINER_UNAVAILABLE')
      return async state=>{
        const {now,snapshot}=state
        requireFact(snapshot && v.windowKey===state.windowKey && now>=snapshot.start && now<snapshot.end,'OUTSIDE_WINDOW')
        const {policy,version}=await d.resources.configuration(tx)
        requireFact(policy && version===state.configVersion,'POLICY_UNAVAILABLE')
        const due=now+policy.exam*60000
        const deskEnd=due+policy.cleanup*60000,staffEnd=due+policy.transition*60000
        requireFact(Math.max(deskEnd,staffEnd)<=snapshot.end,'EXAM_TOO_LATE')
        const {load}=await d.resources.readDuty(tx,examinerId)
        requireFact(!load.actual && !load.monitors && !load.busy.some(b=>b.start<staffEnd && (b.end===null || b.end>now)),
          'EXAMINER_UNAVAILABLE')
        const holds=await repo.holds(now)
        requireFact(!holds.some(h=>h.plannedExamId!==examId &&
          ((h.id===examinerId && h.start<staffEnd) || (h.id===examDeskId && h.start<deskEnd))),'RESOURCE_CONFLICT')
        await repo.start(v,{examinerId,examDeskId,started:now,due,policyVersion:policy.version,
          staffBuffer:policy.transition,deskBuffer:policy.cleanup},examId)
        return {...status(v),examinerId,examDeskId,policyVersion:policy.version,due}
      }
    })
  }
}

export class FinishExamPendingDetails {
  constructor(private readonly d:DeskDependencies){}
  execute(user:Identity,input:VisitTarget & {examId:string;result:string}){
    return execute(this.d,user,input,'EXAM_FINISHED_PENDING_ORDER','exam:complete',async({tx,repo,visit,course})=>{
      const v=exam(current(input,visit),'END_INCOMPLETE',course.id)
      const held=await repo.running(v)
      requireFact(held.id===input.examId && input.result.trim(),'STALE_REVISION')
      await this.d.resources.lockAndRead(tx,{employees:[held.examinerId],beds:[held.examDeskId],machines:[]})
      return async state=>{
        requireFact(state.now>=held.started,'INVALID_CLOCK')
        await repo.finish(v,held,state.now,user.actor,input.result.trim())
        return {...status(v),at:state.now,examinerId:held.examinerId,examDeskId:held.examDeskId}
      }
    })
  }
}

export class RequireInitialExam {
  constructor(private readonly d:DeskDependencies){}
  execute(user:Identity,input:VisitTarget){
    return execute(this.d,user,input,'EXTERNAL_EXAM_REQUIRED','order:verify',async({tx,repo,visit,course})=>{
      const v=exam(current(input,visit),'REQUIRE_EXAM',course.id)
      requireFact(course.status==='PENDING_INITIAL_EXAM' && await this.d.visits.forTransaction(tx).needsExam(course.id),'INVALID_EXAM_TRANSITION')
      return async state=>{
        requireFact(state.windowKey===v.windowKey,'OUTSIDE_WINDOW')
        await repo.requireExam(v,this.d.uid(),user.actor,state.now,user.reason)
        return status(v)
      }
    })
  }
}

export interface UnusedBed {sessionId:string;bedId:string;unused:true}
export class ReleaseWaitingBed {
  constructor(private readonly d:DeskDependencies){}
  execute(user:Identity,input:VisitTarget & UnusedBed & {action:'ABSENT'|'DEFER'|'CANCEL'}){
    return execute(this.d,user,input,'UNUSED_BED_'+input.action,'queue:presence',async({tx,repo,visit})=>{
      const v=current(input,visit)
      requireFact(input.unused&&v.state==='ALLOCATED','BED_USE_UNVERIFIED')
      await repo.lockUnused(v.id,input.sessionId,input.bedId)
      const resources=await this.d.resources.lockAndRead(tx,{employees:[],beds:[input.bedId],machines:[]})
      const bed=resources.beds.find(b=>b.id===input.bedId)
      requireFact(bed?.state==='RESERVED'&&bed.kind==='TREATMENT_BED','BED_USE_UNVERIFIED')
      return async state=>{
        if(input.action!=='ABSENT')await this.d.security.require(tx,user.actor,'visits:cancel')
        const next=waitingChange(v,input.action,state.windowKey??'',user.reason,true)
        await repo.releaseUnused(input.sessionId,user.actor,state.now)
        await this.d.resources.applyBedState(tx,bed.id,bed.version,'READY')
        if(input.action==='ABSENT')await repo.changePresence(next.visit)
        else await this.d.visits.forTransaction(tx).leave(next.visit,false)
        return {...status(next.visit),at:state.now,bedId:bed.id}
      }
    })
  }
}

export class ConfirmPresence {
  constructor(private readonly d:DeskDependencies){}
  execute(user:Identity,input:VisitTarget,action:'ABSENT'|'RETURN'){
    return execute(this.d,user,input,'WAITING_'+action,'queue:presence',async({repo,visit})=>{
      const v=current(input,visit)
      return async state=>{
        requireFact(state.windowKey,'OUTSIDE_WINDOW')
        const next=waitingChange(v,action,state.windowKey,user.reason,false)
        await repo.changePresence(next.visit)
        return status(next.visit)
      }
    })
  }
}

export class AcknowledgeCourseOverrun {
  constructor(private readonly d:DeskDependencies){}
  execute(user:Identity,input:VisitTarget & {completed:number;total:number}){
    return execute(this.d,user,input,'COURSE_OVERRUN_ACK','course:ack-overrun',async({repo,course,visit})=>{
      const v=current(input,visit)
      const progress=nextSession(course)
      requireFact(progress.completed===input.completed && progress.total===input.total && progress.over>0,'STALE_REVISION')
      requireFact(!['IN_TREATMENT','ALLOCATED','TEMPORARILY_ABSENT'].includes(v.state),'NOT_WAITING')
      return async state=>{
        requireFact(state.windowKey===v.windowKey,'OUTSIDE_WINDOW')
        await repo.acknowledge(v,course,user.actor,state.now,user.reason)
        return {...status(v),version:v.version+1,...progress}
      }
    })
  }
}

export class CloseCourse {
  constructor(private readonly d:DeskDependencies){}
  execute(user:Identity,input:Target){
    return execute(this.d,user,input,'COURSE_CLOSED','course:close',async({repo,course,visit})=>{
      requireFact(course.status==='ACTIVE','INACTIVE_COURSE')
      requireFact(!visit && !await repo.hasOpenWork(course.id),'COURSE_WORK_OPEN')
      return async state=>{
        await repo.close(course,user.actor,state.now)
        return {courseId:course.id,completed:course.completed,total:course.total,version:course.version+1,
          status:'COMPLETED',at:state.now,actor:user.actor}
      }
    })
  }
}
