import type { WorkViewer } from './worklist.js'

export interface FlowActor extends WorkViewer {
  canMeasure?:boolean
  actions?:readonly string[]
  stationId:string
  mayCompleteRecord:boolean
  mayRecordDischarge:boolean
  mayCloseCourse:boolean
  mayApproveResume:boolean
  mayChangeMode?:boolean
  mayResumeAuto?:boolean
  mayInterrupt?:boolean
  mayAckOverrun?:boolean
  mayReviewCategory:boolean
  mayConfirmForOther:boolean
}
export type Stamp={key:string;expectedRecoveryEpoch:string;expectedConfigVersion:number}
type Visit={visitId:string;visitVersion:number}
type RecordVisit=Visit & {courseId:string}
type Exam=Visit & {examVersion:number}
type Session={visitId:string;sessionVersion:number}
export type ManualRequest={
  revision:string;choice:{visit:string;bed:string;employee:string|null;machine:string|null;
    monitor:string|null;closer:string|null;mover:string|null}
}
export type WorkflowChange=Stamp & (
  | {action:'CREATE_PATIENT';internalCode:string;displayName:string;birthYear?:number|undefined;phone?:string|undefined}
  | {action:'CHECK_IN';patientId:string;patientVersion:number;courseId:string|null;courseVersion:number|null;
      windowKey:string;present:true;deferredFrom?:string|undefined}
  | {action:'INTAKE_GATE';windowKey:string;gate:'OPEN'|'PAUSED'}
  | (Exam & {action:'ASSIGN_EXAM';examinerId?:string|undefined;deskId?:string|undefined})
  | (Exam & {action:'START_EXAM'})
  | (Exam & {action:'FINISH_PENDING';result:string})
  | (Exam & {action:'SIGN_ORDER';result?:string|undefined;historyRevision:string;packageId:string;
      diagnosisId:string;total:number;source:string;primaryGroupId?:string|undefined;overlapRuleId?:string|undefined;runWithDirect?:[string,string]|undefined;procedures?:string[]|undefined})
  | (Visit & {action:'DEFER'})
  | (Visit & {action:'REUSE_ORDER';matchedBook:true;sourceOrderId:string;sourceVersion:number})
  | {action:'DISPATCH_MODE';revision:string;mode:'AUTO_ASSIGN'|'RECOMMEND_ONLY'}
  | {action:'RESUME_AUTO';revision:string}
  | (ManualRequest & {action:'MANUAL';proposal:string;reason:string})
  | {action:'ALLOCATE';revision:string;proposal:string}
  | (Visit & {action:'APPROVE_DAY';day:string;total:number;reason:string})
  | (Visit & {action:'ACK_OVERRUN';courseVersion:number;completed:number;total:number;reason:string})
  | (Session & {action:'REPORT_ISSUE';stepId:string;category:'REFUSED'|'DEVICE'|'HANDOFF'|'STOP'|'TIME';reason:string})
  | (Session & {action:'ACK_ISSUE';issueId:string})
  | (Session & {action:'INTERRUPT';decision:'COUNT'|'PRESERVE';reason:string})
  | (Session & {action:'HANDOFF';stepId:string;recipientId:string;reason:string})
  | (Session & {action:'SUPPLEMENT';orderVersion:number;appendVersionIds:string[];source:string})
  | (Session & {action:'ASSIGN_REMAINDER';proposal:string;targetBedId:string;transferred:boolean;reason:string})
  | (Session & {action:'CLEAN_OLD';reservationId:string})
  | (Session & {action:'COMPLETE_STEP';stepId:string;earlyReason?:string|undefined})
  | (Session & {action:'START_STEP'|'PAUSE_STEP';stepId:string})
  | (Session & {action:'PROXY_COMPLETE';stepId:string;employeeId:string;effectiveAt:number;
      source:'STAFF_REPORT'|'DIRECT_OBSERVATION';reason:string})
  | (Session & {action:'RESUME_STEP';stepId:string;pauseId:string})
  | (Session & {action:'APPROVE_RESUME';stepId:string;pauseId:string;source:string})
  | (Session & {action:'BED_CONTACT'|'VACATE'|'CLEAN'})
  | (RecordVisit & {action:'CLOSE_COURSE';courseVersion:number;recordRecipient:string;decision:string})
  | (RecordVisit & {action:'REQUEST_DETAIL';recordId:string;recordVersion:number;reason:string})
  | (RecordVisit & {action:'SUBMIT_DETAIL';queryId:string;reply:string})
  | (RecordVisit & {action:'COMPLETE_RECORD'|'DISCHARGE';recordId:string;recordVersion:number;queryId?:string|undefined;confirmed:true})
)
export interface FlowApi<Tx> {
  read(tx:Tx,actor:FlowActor,visitId?:string):Promise<unknown>
  manual(tx:Tx,actor:FlowActor,input:ManualRequest):Promise<unknown>
  search(tx:Tx,actor:FlowActor,term:string):Promise<unknown>
  change(tx:Tx,actor:FlowActor,input:WorkflowChange):Promise<{receipt:unknown;changed:boolean}>
}
