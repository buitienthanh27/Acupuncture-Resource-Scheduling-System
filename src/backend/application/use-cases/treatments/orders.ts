import { phaseApproval } from '../../../domain/clinical/phase-approval.js'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { confirmDiagnosis,diagnosisReview,evaluateOrder,type ClinicalReview } from '../../../domain/clinical/history.js'
import { exam,queue,requireFact,type Course,type Visit } from '../../../domain/clinical/intake.js'
import type { OrderDependencies,Pair } from '../../ports/clinical/orders.js'
import type { Identity } from '../../ports/clinical/intake.js'
import { execute,current,type VisitTarget } from '../patients/desk-actions.js'

type State=Awaited<ReturnType<OrderDependencies['windows']['current']>>
async function evaluate(d:OrderDependencies,tx:Tx,actor:string,v:Visit,course:Course,state:State,includeTemplates=false){
  requireFact(v.state==='PENDING_EXTERNAL'||v.state==='PENDING_ORDER_DETAILS'||v.state==='IN_INITIAL_EXAM','INVALID_EXAM_TRANSITION')
  const {policy,version}=await d.resources.configuration(tx)
  requireFact(policy&&state.configVersion===version,'POLICY_UNAVAILABLE')
  const chart=await d.orders.chart(tx,v.patientId)
  const catalog=await d.resources.treatmentOptions(tx,includeTemplates)
  if(chart.current&&!chart.current.code){
    const records=await d.resources.historyOptions(tx)
    const record=records.diagnoses.find(r=>r.id===chart.current?.catalogId)
    requireFact(record,'HISTORY_REVIEW')
    chart.current={...chart.current,code:record.code}
  }
  const historyRevision=d.digest(JSON.stringify([actor,state.epoch,version,v.id,v.version,course.version,chart]))
  const target={patientId:v.patientId,visitId:v.id,primaryCode:'',catalogId:'',historyRevision}
  const review=diagnosisReview(chart.diagnoses,target,null,policy.reviewAfter,state.now)
  return {chart,catalog,historyRevision,target,policy,review}
}

export class ReadOrderOptions {
  constructor(private readonly d:OrderDependencies){}
  execute(actor:string,patientId:string,visitId:string){
    const d=this.d
    return d.uow.run(async tx=>{
      await d.security.require(tx,actor,'diagnosis:confirm')
      const patient=await d.patients.forTransaction(tx).get(patientId,true)
      requireFact(patient?.active,'PATIENT_UNAVAILABLE')
      const visits=d.visits.forTransaction(tx)
      const course=await visits.openCourse(patientId),visit=await visits.active(patientId)
      requireFact(visit&&visit.id===visitId&&course&&course.id===visit.courseId,'STALE_REVISION')
      const state=await d.windows.current(tx,true)
      requireFact(!state.recovery,'RECOVERY_REQUIRED')
      const {chart,catalog,historyRevision,policy,review}=await evaluate(d,tx,actor,visit,course,state,true)
      const history={...chart.history,reviewRequired:patient.historyReviewRequired||chart.history.reviewRequired}
      const packages=catalog.packages.map(pkg=>{
        const available=pkg.procedureIds.length>0&&pkg.procedureIds.every(id=>catalog.methods.some(m=>m.procedureId===id))
        const conditions=available?evaluateOrder(history,pkg.procedureIds.map((procedureId,i)=>({
          procedureId,orderItemId:'preview/'+i})),policy,state.now):[]
        const approved=(pkg.concurrentPairs??[]).flatMap(([a,b])=>{
          const machine=catalog.methods.find(m=>m.procedureId===a)
          const direct=catalog.methods.find(m=>m.procedureId===b)
          if(!machine||!direct||!policy.concurrentPairs.some(([x,y])=>x===a&&y===b))return []
          return (catalog.phaseRules??[]).filter(r=>r.machineVersionId===machine.id&&r.directVersionId===direct.id)
            .map(r=>({primaryGroupId:r.groupId,overlapRuleId:r.id,runWithDirect:[a,b],allowSameEmployee:r.allowSameEmployee}))
        })
        // No pair is authorized by the package alone. Only offer choices for the selected primary group.
        const phaseOptions=Object.groupBy(approved,r=>r.primaryGroupId)
        return {...pkg,available,conditions,phaseOptions,allowedPairs:[]}
      })
      const current=chart.current
      return {actorId:actor,visitId,version:visit.version,courseVersion:course.version,configVersion:state.configVersion,
        epoch:state.epoch,historyRevision,packages,methods:catalog.methods,diagnoses:catalog.diagnoses,
        primaryGroups:catalog.primaryGroups??[],templates:catalog.templates??[],
        buffers:{between:policy.between,transition:policy.transition,cleanup:policy.cleanup},
        policyVersion:policy.version,returnDays:policy.returnDays,reviewAfter:policy.reviewAfter,
        reviewRequired:review.required,consecutive:review.consecutive,lastCode:chart.diagnoses[0]?.primaryCode??null,
        timeline:chart.diagnoses.map(({visitId,primaryCode,catalogVersion,source,employeeId,completedAt})=>({
          visitId,primaryCode,catalogVersion,source,employeeId,completedAt})),
        previous:current&&{code:current.code,employeeId:current.employeeId,from:current.effectiveFrom,source:current.source}}
    })
  }
}

interface OrderInput extends VisitTarget {
  historyRevision:string;packageId:string;total:number;employeeId:string;diagnosisId:string
  source:string;clinicalReason:string;allowReorder:boolean;externalVerified:boolean
  exam?:{examId:string;result:string}|undefined
  confirmTotal?:true
  procedures?:readonly string[]
  primaryGroupId?:string;overlapRuleId?:string
  runWithDirect?:Pair
  review:null|{decision:'CONTINUE'|'ADJUST';reason:string;source:string}
}
export class ConfirmOrder {
  constructor(private readonly d:OrderDependencies){}
  execute(user:Identity,input:OrderInput){
    const d=this.d
    return execute(d,user,input,'ORDER_CONFIRMED','order:verify',async({tx,course,visit,repo})=>{
      if(input.confirmTotal)requireFact(course.status==='PENDING_INITIAL_EXAM','STALE_REVISION')
      const v=current(input,visit),external=v.state==='PENDING_EXTERNAL'
      requireFact(input.externalVerified===external&&(!external||input.source.length<=64),'SOURCE_REQUIRED')
      requireFact(!!input.exam===(v.state==='IN_INITIAL_EXAM'),'INVALID_EXAM_TRANSITION')
      const held=input.exam?await repo.running(v):null
      if(held)requireFact(held.id===input.exam?.examId&&input.exam.result.trim(),'STALE_REVISION')
      if(!held&&!external&&course.status==='PENDING_INITIAL_EXAM'){
        requireFact(!await d.visits.forTransaction(tx).needsExam(course.id),'INVALID_EXAM_TRANSITION')
      }
      const person=await d.patients.forTransaction(tx).get(input.patientId,true)
      requireFact(person?.active&&!person.historyReviewRequired,'HISTORY_REVIEW')
      const resources=await d.resources.lockAndRead(tx,{employees:held?[...new Set([input.employeeId,held.examinerId])]:[input.employeeId],beds:held?[held.examDeskId]:[],machines:[]})
      requireFact(resources.employees.some(e=>e.id===input.employeeId&&e.canExamine&&e.employment==='ACTIVE'),'EXAMINER_UNAVAILABLE')
      return async state=>{
        requireFact(state.windowKey===v.windowKey,'OUTSIDE_WINDOW')
        await d.security.require(tx,user.actor,'diagnosis:confirm')
        if(course.status==='PENDING_INITIAL_EXAM')await d.security.require(tx,user.actor,'course:confirm-total')
        if(held)await d.security.require(tx,user.actor,'exam:complete')
        const {chart,catalog,policy,target,historyRevision,review}=await evaluate(d,tx,user.actor,v,course,state)
        requireFact(input.historyRevision===historyRevision,'STALE_REVISION')
        const selected=catalog.packages.find(p=>p.id===input.packageId)
        const pkg=selected && input.procedures?{...selected,procedureIds:[...input.procedures]}:selected
        requireFact(!input.procedures || (new Set(input.procedures).size===input.procedures.length &&
          !input.allowReorder),'INVALID_COMMAND')
        const code=catalog.diagnoses.find(c=>c.id===input.diagnosisId)
        requireFact(pkg&&pkg.procedureIds.length&&code&&await d.resources.activeDiagnosis(tx,code.id),'STALE_REVISION')
        requireFact(!input.allowReorder||pkg.sequence==='FLEXIBLE','REORDER_FORBIDDEN')
        requireFact(course.status==='PENDING_INITIAL_EXAM'||course.total===input.total,'STALE_REVISION')
        const items=[]
        for(const procedureId of pkg.procedureIds){
          const method=catalog.methods.find(m=>m.procedureId===procedureId)
          requireFact(method&&await d.resources.procedurePair(tx,procedureId,method.id,false),'STALE_REVISION')
          items.push({orderItemId:d.uid(),procedureId,procedureVersionId:method.id,requestedOrder:items.length+1,method,dependsOn:[]})
        }
        requireFact(!input.primaryGroupId||catalog.primaryGroups?.some(g=>g.id===input.primaryGroupId),'INVALID_DATA')
        requireFact(!!input.runWithDirect===!!input.overlapRuleId,'INVALID_DATA')
        let runWithDirect:Pair|undefined
        if(input.runWithDirect){
          const [a,b]=input.runWithDirect
          const [machine,direct]=items
          const rule=phaseApproval(catalog,policy.concurrentPairs,pkg,items,input)
          requireFact(items.length===2&&a!==b&&machine?.procedureId===a&&direct?.procedureId===b&&
            machine.method.steps.map(s=>s.stepKind).join(',')==='SETUP_DIRECT,MACHINE_RUN,CLOSEOUT'&&
            direct.method.steps.length===1&&direct.method.steps[0]?.stepKind==='DIRECT'&&
            rule && !input.allowReorder,'INVALID_DATA')
          runWithDirect=[machine.orderItemId,direct.orderItemId]
        }
        requireFact(evaluateOrder(chart.history,items,policy,state.now).every(r=>r.allowed),'PROCEDURE_LIMIT')
        const subject={...target,primaryCode:code.code,catalogId:code.id}
        let decision:ClinicalReview|null=null
        if(review.required){
          await d.security.require(tx,user.actor,'diagnosis:review')
          requireFact(input.review&&input.review.decision===(code.code===chart.diagnoses[0]?.primaryCode?'CONTINUE':'ADJUST'),
            'DIAGNOSIS_REVIEW')
          decision={...input.review,...subject,actor:user.actor,reviewedAt:state.now}
        }else requireFact(input.review===null,'STALE_REVISION')
        requireFact(diagnosisReview(chart.diagnoses,subject,decision,policy.reviewAfter,state.now).allowed,'DIAGNOSIS_REVIEW')
        const {confirmed}=confirmDiagnosis(chart.current,{id:d.uid(),patientId:v.patientId,catalogId:code.id,code:code.code,
          actor:user.actor,employeeId:input.employeeId,effectiveFrom:state.now,effectiveTo:null,
          source:input.source,reason:input.clinicalReason},state.now)
        const active:Course=course.status==='ACTIVE'?course:{...course,status:'ACTIVE',total:input.total,packageId:pkg.id}
        const completed=held?exam(v,'END_INCOMPLETE',course.id):v
        const next=queue(completed,active,state.now,{visitId:v.id,verified:true,externalVerified:external,
          procedureIds:pkg.procedureIds,reorderPermission:input.allowReorder})
        if(held&&input.exam){
          requireFact(state.now>=held.started,'INVALID_CLOCK')
          await repo.finish(completed,held,state.now,user.actor,input.exam.result.trim())
        }
        const orderId=d.uid()
        await d.orders.save(tx,{...(runWithDirect?{runWithDirect}:{}),visit:next.visit,orderId,pkg,items,sequence:next.sequence,policyVersion:policy.version,
          ...(input.primaryGroupId?{primaryGroupId:input.primaryGroupId}:{}),...(input.overlapRuleId?{overlapRuleId:input.overlapRuleId}:{}),
          diagnosis:confirmed,previousId:confirmed.supersedesId,code,review:decision,total:input.total,external})
        return {orderId,visitId:v.id,courseId:course.id,status:next.visit.state,version:next.visit.version,
          total:input.total,sequence:next.sequence,policyVersion:policy.version,diagnosisId:confirmed.id,reviewed:!!decision}
      }
    })
  }
}
