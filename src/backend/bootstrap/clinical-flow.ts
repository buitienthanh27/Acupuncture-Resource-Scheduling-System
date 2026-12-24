import { randomUUID } from 'node:crypto'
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
  const web:WebClinic={
    ...eligibility,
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
    return {plan:new WebPlan(deps,web),flow:new VisitWorkflow(deps,web,new PgExecution(db),resources),store}
  }
  return {
    read:(tx,actor,id)=>bind(tx,actor).flow.read(tx,actor,id),
    async manual(tx,actor,input){
      check(actor.position==='DISPATCH'&&(!actor.actions||actor.actions.includes('READ_DETAIL')),'FORBIDDEN')
      const {summary}=await bind(tx,actor).plan.preview(tx,input)
      return {proposal:summary.proposal,plan:summary.immediate[0]}
    },
    search:(tx,actor,term)=>bind(tx,actor).flow.search(actor,term),
    intakeSteps,
    async intakeResult(tx,actor,input){
      const state=await catalog.forTransaction(tx).operations(true)
      return intakeResult(identity.scope.forTransaction(tx),state,actor,input)
    },
    async change(tx,actor,input){
      requireFlowAction(actor,input)
      const {flow,store}=bind(tx,actor)
      const resources=catalog.forTransaction(tx)
      const state=await resources.operations(true)
      check(!state.recovery && input.expectedRecoveryEpoch===state.epoch,'STALE_REVISION')
      const visit='visitId' in input?await flow.scoped(tx,actor,input.visitId,true,
        'stepId' in input?input.stepId:undefined):null
      if(visit && 'courseId' in input)check(visit.courseId===input.courseId,'WORK_NOT_FOUND')
      const command=flowCommand(actor,input)
      const prior=await store.claim(command)
      if(prior)return {receipt:prior,changed:false}
      check(state.configVersion===input.expectedConfigVersion,'STALE_REVISION')
      const value=await flow.execute(tx,actor,input,visit,{actor:actor.accountId,key:randomUUID(),epoch:state.epoch,
        expectedConfigVersion:state.configVersion,reason:input.action})
      const current=await resources.operations(false)
      const revision=state.revision===current.revision?await resources.advance(actor.accountId,false):
        {revision:current.revision,configVersion:current.configVersion}
      const receipt={...revision,pending:false,value}
      const changedMode=input.action==='DISPATCH_MODE'||input.action==='RESUME_AUTO'
      const modeData=changedMode?value as {before:unknown;mode:string;autoPaused:boolean}:null
      const entity=input.action==='MANUAL'?input.choice.visit:visit?.visitId??('patientId' in input?input.patientId:state.snapshot?.key??input.key)
      await store.audit({actor:actor.accountId,entity,entityType:changedMode?'dispatch':visit||input.action==='MANUAL'?'visit':'intake',event:'WEB_'+input.action,
        at:current.now,reason:'reason' in input?input.reason:input.action==='COMPLETE_STEP'&&input.earlyReason?input.earlyReason:input.action,before:visit?{version:visit.version,status:visit.state}:modeData?.before??null,
        after:{position:actor.position,station:actor.stationId,revision:receipt.revision,
          ...modeData?{mode:modeData.mode,autoPaused:modeData.autoPaused}:
          input.action==='MANUAL'?{assigned:(value as {assigned:unknown}).assigned,source:'MANUAL_OVERRIDE'}:
          input.action==='COMPLETE_STEP'?{employeeId:actor.employeeId,stepId:input.stepId,early:(value as {early:boolean}).early}:
          input.action==='ASSIGN_REMAINDER'||input.action==='CLEAN_OLD'?{result:value}:
          input.action==='SUPPLEMENT'?{employeeId:actor.employeeId,previousOrderVersion:input.orderVersion,
            added:input.appendVersionIds,source:input.source}:
          input.action==='HANDOFF'?{stepId:input.stepId,recipientId:input.recipientId}:
          input.action==='PROXY_COMPLETE'?{employeeId:input.employeeId,stepId:input.stepId,source:input.source,
            effectiveAt:input.effectiveAt,recordedAt:current.now}:{employeeId:actor.employeeId}}},[])
      await store.remember(command,receipt)
      return {receipt,changed:true}
    },
  }
}
