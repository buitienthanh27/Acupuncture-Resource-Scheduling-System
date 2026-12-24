import { createHmac, randomBytes, randomUUID } from 'node:crypto'
import { PgPatientIdentities } from '../infrastructure/repositories/clinical/patient-identity.js'
import type { TransactionContext as Tx } from '../domain/shared/transaction-context.js'
import type { FlowActor,FlowApi } from '../application/contracts/clinical-flow.js'
import type { WebClinic } from '../application/ports/clinical/flow.js'
import type { OrderDependencies } from '../application/ports/clinical/orders.js'
import type { ReferralDependencies } from '../application/ports/clinical/referrals.js'
import type { Dependencies } from '../application/ports/identity.js'
import type { PgUnitOfWork } from '../infrastructure/database/pg-unit-of-work.js'
import { PgVisitScope } from '../infrastructure/repositories/clinical/visits.js'
import { PgPatientScope } from '../infrastructure/repositories/clinical/patients.js'
import { PgOrders } from '../infrastructure/repositories/clinical/orders.js'
import { PgSharedReviews } from '../infrastructure/repositories/clinical/shared-reviews.js'
import { PgDeskScope } from '../infrastructure/repositories/clinical/desk.js'
import { PgAllocation } from '../infrastructure/repositories/clinical/allocation.js'
import { PgExecution } from '../infrastructure/repositories/clinical/execution.js'
import { PgClinicalReader } from '../infrastructure/repositories/clinical/scheduling.js'
import { PgDispatchCatalog } from '../infrastructure/repositories/resources/scheduling.js'
import type { PgCatalogScope } from '../infrastructure/repositories/resources/pg-catalog.js'
import { PgWorkingTime } from '../infrastructure/repositories/resources/working-time.js'
import { PgRecipients } from '../infrastructure/repositories/identity/recipients.js'
import { PgFlow } from '../infrastructure/repositories/clinical/flow.js'
import { requireFact as check } from '../domain/clinical/intake.js'
import { ResourcePorts } from '../application/use-cases/resources/read-catalog.js'
import {PgConditions} from '../infrastructure/repositories/resources/pg-conditions.js'
import { WebPlan } from '../application/use-cases/scheduling/web-plan.js'
import { VisitWorkflow, requireFlowAction } from '../application/use-cases/patients/visit-workflow.js'
import { flowCommand, intakeResult } from '../application/use-cases/patients/intake-result.js'
import { intakeSteps } from '../application/use-cases/patients/intake-steps.js'
import { patientActivity } from '../application/use-cases/patients/patient-activity.js'
import { authorizeReview,SharedReviews } from '../application/use-cases/treatments/shared-reviews.js'

export function webEligibility(uow:PgUnitOfWork):Pick<WebClinic,'store'|'availability'|'clinicians'>{
  const db=uow.resolve
  const hours=new PgWorkingTime(db)
  return {store:new PgFlow(db),availability:(tx,key)=>hours.availability(tx,key),
    clinicians:(tx,position)=>new PgRecipients(db(tx)).linked(position)}
}

export function clinicalFlow(uow:PgUnitOfWork,identity:Dependencies,catalog:PgCatalogScope,
  referrals:ReferralDependencies):FlowApi<Tx>{
  const db=uow.resolve
  const clinical=new PgClinicalReader(db)
  const dispatch=new PgDispatchCatalog(db)
  const eligibility=webEligibility(uow)
  // Reviews are transient. After an API restart the desk must review again.
  const reviewKey=randomBytes(32)
  const web:WebClinic={
    sealReview:value=>createHmac('sha256',reviewKey).update(value).digest('base64url'),
    ...eligibility,
    identities:new PgPatientIdentities(db),
    records:(tx,id)=>referrals.candidates(tx,'RECORDS',id),

  }
  // Inner commands join the authenticated transaction. Their audit writes persist
  // with it. Only the outer command notifies listeners, after WithWebSession commits.
  function bind(tx:Tx,a:FlowActor){
    const store=identity.scope.forTransaction(tx)
    const allowed:Record<FlowActor['position'],readonly string[]>={
      RECEPTION:['patients:read','intake:write','visits:cancel'],
      DISPATCH:['intake:gate','visits:cancel','execution:any',...a.mayAckOverrun?['course:ack-overrun']:[]],
      DOCTOR:['exam:start','exam:complete','diagnosis:confirm','order:verify','course:confirm-total',
        ...a.mayReviewCategory?['category:review']:[],...a.actions?.includes('REVIEW_DIAGNOSIS')?['diagnosis:review']:[],
        ...a.mayCloseCourse?['course:close']:[],...a.mayApproveResume?['execution:approve-resume']:[]],
      TECHNICIAN:['execution:any','cleanup:confirm'],
      GUIDE:a.mayConfirmForOther?['execution:any']:[],RECORDS:[],
    }
    const security:OrderDependencies['security']={
      async require(ctx,id,permission){
        check(tx===ctx && a.accountId===id && allowed[a.position].includes(permission),'FORBIDDEN')
      },
      claim:(ctx,cmd)=>identity.scope.forTransaction(ctx).claim(cmd),
      remember:(ctx,cmd,result)=>identity.scope.forTransaction(ctx).remember(cmd,result),
      record:(ctx,event)=>identity.scope.forTransaction(ctx).audit(event,[]),
    }
    const common={uow:{run:<T>(fn:(t:Tx)=>Promise<T>)=>fn(tx)},uid:randomUUID,publish:()=>{},notifyFailure:()=>{}}
    const resources=new ResourcePorts({...common,clinical,catalog,datasetId:identity.datasetId,
      security:{...security,
        async require(ctx,id,permission){
          // Only completion of a previously approved pending leave during release.
          check(ctx===tx && a.accountId===id && (a.position==='TECHNICIAN'||a.position==='DISPATCH'||a.mayConfirmForOther)
            && permission==='employees:duty','FORBIDDEN')
        },
        record:(ctx,event)=>identity.scope.forTransaction(ctx).audit(event,[]),
      }},new PgConditions(db))
    const orders:OrderDependencies={...common,resources,windows:resources,security,digest:identity.secrets.digest,
      revisions:{advance:(ctx,id,config=false)=>catalog.forTransaction(ctx).advance(id,config)},
      orders:new PgOrders(db),visits:new PgVisitScope(db),patients:new PgPatientScope(db),desk:new PgDeskScope(db)}
    const deps={orders,clinical,catalog:dispatch,controls:dispatch,allocations:new PgAllocation(db)}
    return {plan:new WebPlan(deps,web),flow:new VisitWorkflow(deps,web,new PgExecution(db),resources),store,resources,
      reviews:new SharedReviews(orders,web.store,new PgSharedReviews(db))}
  }
  return {
    async read(tx,actor,id){
      const {flow,reviews}=bind(tx,actor)
      const result=await flow.read(tx,actor,id)
      if(id&&actor.position==='RECEPTION')return {...result,reviewStatus:await reviews.deskStatus(tx,id)}
      if(!id||actor.position!=='DOCTOR'||!('options' in result)||!result.options)return result
      const v=await flow.scoped(tx,actor,id,false)
      const clinicalReview=await reviews.detail(tx,actor,v)
      return {...result,clinicalReview}
    },
    reviews:(tx,actor)=>bind(tx,actor).reviews.list(tx,actor),
    async manual(tx,actor,input){
      check(actor.position==='DISPATCH'&&(!actor.actions||actor.actions.includes('READ_DETAIL')),'FORBIDDEN')
      const {summary}=await bind(tx,actor).plan.preview(tx,input)
      return {proposal:summary.proposal,plan:summary.immediate[0]}
    },
    search:(tx,actor,term,page)=>bind(tx,actor).flow.search(tx,actor,term,page),
    duplicates:(tx,actor,input)=>bind(tx,actor).flow.duplicates(tx,actor,input),
    today:(tx,actor,input)=>bind(tx,actor).flow.today(tx,actor,input),
    book:(tx,actor,query)=>bind(tx,actor).flow.book(tx,actor,query),
    async activity(tx,actor,query){
      check(!(await catalog.forTransaction(tx).operations(false)).recovery,'RECOVERY_REQUIRED')
      return patientActivity(tx,actor,query,web.identities,bind(tx,actor).resources)
    },
    intakeSteps,
    async intakeResult(tx,actor,input){
      requireFlowAction(actor,input)
      const state=await catalog.forTransaction(tx).operations(true)
      return intakeResult(identity.scope.forTransaction(tx),state,actor,input)
    },
    async change(tx,actor,input){
      requireFlowAction(actor,input)
      const {flow,store,reviews}=bind(tx,actor)
      const resources=catalog.forTransaction(tx)
      const state=await resources.operations(true)
      check(!state.recovery && input.expectedRecoveryEpoch===state.epoch,'STALE_REVISION')
      if(input.action==='DECIDE_CLINICAL_REVIEW')authorizeReview(actor,input)
      const visit=input.action==='DECIDE_CLINICAL_REVIEW'?await reviews.subjectVisit(tx,input):
        'visitId' in input?await flow.scoped(tx,actor,input.visitId,true,'stepId' in input?input.stepId:undefined):null
      if(visit && 'courseId' in input)check(visit.courseId===input.courseId,'WORK_NOT_FOUND')
      const command=flowCommand(actor,input)
      const prior=await store.claim(command)
      if(prior)return {receipt:prior,changed:false}
      check(state.configVersion===input.expectedConfigVersion,'STALE_REVISION')
      if(input.action==='REUSE_ORDER'||input.action==='DEFER'){
        const review=await reviews.deskStatus(tx,input.visitId)
        check(input.action==='DEFER'?review?.status!=='DECLINED':!review,'CLINICAL_REVIEW_PENDING')
      }
      const approved=input.action==='SIGN_ORDER'?await reviews.forSigning(tx,actor,input):null
      const departureReason=input.action==='REVIEW_DEPARTURE'?await reviews.departure(tx,visit!,input):null
      const value=input.action==='OPEN_CLINICAL_REVIEW'?await reviews.open(tx,actor,visit!,input):
        input.action==='DECIDE_CLINICAL_REVIEW'?await reviews.decide(tx,actor,visit!,input):
        await flow.execute(tx,actor,input,visit,{actor:actor.accountId,key:randomUUID(),epoch:state.epoch,
          expectedConfigVersion:state.configVersion,reason:departureReason?
            Array.from(departureReason).slice(0,255).join(''):input.action},approved??undefined)
      if(approved)await reviews.consume(tx,approved)
      const current=await resources.operations(false)
      const revision=state.revision===current.revision?await resources.advance(actor.accountId,false):
        {revision:current.revision,configVersion:current.configVersion}
      const receipt={...revision,pending:false,value}
      const changedMode=input.action==='DISPATCH_MODE'||input.action==='RESUME_AUTO'
      const modeData=changedMode?value as {before:unknown;mode:string;autoPaused:boolean}:null
      const entity=input.action==='MANUAL'?input.choice.visit:visit?.visitId??('patientId' in input?input.patientId:state.snapshot?.key??input.key)
      const identityEdit=input.action==='SUPPLEMENT_IDENTITY'||input.action==='CORRECT_PATIENT_NUMBER'
      await store.audit({actor:actor.accountId,entity,entityType:changedMode?'dispatch':identityEdit?'patient':
        visit||input.action==='MANUAL'?'visit':'intake',event:'WEB_'+input.action,
        at:current.now,reason:departureReason??('reason' in input?input.reason:undefined)??
          (input.action==='COMPLETE_STEP'&&input.earlyReason?input.earlyReason:input.action),
        before:identityEdit?{version:input.patientVersion}:visit?{version:visit.version,status:visit.state}:modeData?.before??null,
        after:{position:actor.position,station:actor.stationId,revision:receipt.revision,
          ...input.action==='SUPPLEMENT_IDENTITY'?{birthPrecision:input.birthDate?'DAY':input.birthYear?'YEAR':'UNCHANGED',
            numberAdded:!!input.nationalId,version:input.patientVersion+1}:
          input.action==='CORRECT_PATIENT_NUMBER'?{version:input.patientVersion+1}:
          modeData?{mode:modeData.mode,autoPaused:modeData.autoPaused}:
          input.action==='MANUAL'?{assigned:(value as {assigned:unknown}).assigned,source:'MANUAL_OVERRIDE'}:
          input.action==='COMPLETE_STEP'?{employeeId:actor.employeeId,stepId:input.stepId,early:(value as {early:boolean}).early}:
          input.action==='ASSIGN_REMAINDER'||input.action==='CLEAN_OLD'?{result:value}:
          input.action==='SUPPLEMENT'?{employeeId:actor.employeeId,previousOrderVersion:input.orderVersion,
            added:input.appendVersionIds,source:input.source}:
          input.action==='HANDOFF'?{stepId:input.stepId,recipientId:input.recipientId}:
          input.action==='PROXY_COMPLETE'?{employeeId:input.employeeId,stepId:input.stepId,source:input.source,
            effectiveAt:input.effectiveAt,recordedAt:current.now}:
          input.action==='DECIDE_CLINICAL_REVIEW'?{id:input.reviewId,outcome:input.outcome,kind:input.part,employeeId:actor.employeeId}:
          {employeeId:actor.employeeId}}},[])
      await store.remember(command,receipt)
      return {receipt,changed:true}
    },
  }
}
