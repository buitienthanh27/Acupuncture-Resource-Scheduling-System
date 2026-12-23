import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { FlowActor } from '../../contracts/clinical-flow.js'

export interface FlowVisit {
  patientId:string; courseId:string; courseVersion:number; visitId:string; version:number
  state:string; windowKey:string; measured:boolean; courseStatus:string; completed:number; total:number|null
  examId:string|null; examVersion:number|null; examinerId:string|null; deskId:string|null
  sessionId:string|null; sessionVersion:number|null; bedId:string|null; sessionStatus:string|null
  signerId:string|null; recipient:string|null; recordVersion:number|null; recordId:string|null
  overrunApproved:boolean
  decision:string|null; verified:boolean; discharged:boolean
  query:{id:string;reason:string;reply:string|null;signerId:string}|null
}
export interface Availability {
  id:string;exam:boolean;treat:boolean;start:number|null;end:number|null
}
export interface FlowStore {
  visit(tx:Tx,id:string,lock:boolean):Promise<FlowVisit|null>
  guideAssigned(tx:Tx,visitId:string,accountId:string):Promise<boolean>
  assigned(tx:Tx,id:string,employeeId:string,stepId?:string):Promise<boolean>
  examBusy(tx:Tx,id:string):Promise<{employee:string;desk:string}[]>
  assign(tx:Tx,v:FlowVisit,employee:string,desk:string,start:number,due:number,staffEnd:number,deskEnd:number):Promise<void>
  measured(tx:Tx,ids:string[]):Promise<string[]>
  usedToday(tx:Tx,patientId:string,now:number):Promise<boolean>
  daily(tx:Tx,patientId:string,now:number):Promise<{day:string;used:number;allowed:number}>
  approveDay(tx:Tx,v:FlowVisit,doctor:string,total:number,reason:string,now:number):Promise<void>
  deferred(tx:Tx,courseId:string,patientId:string):Promise<string|null>
  lastOrder(tx:Tx,v:FlowVisit):Promise<{visitId:string;orderId:string;version:number;diagnosisId:string;employeeId:string;signerId:string}|null>
  copyOrder(tx:Tx,v:FlowVisit,source:string,version:number,actor:string,now:number):Promise<void>
  endGuidance(tx:Tx,id:string):Promise<void>
  close(tx:Tx,v:FlowVisit,actor:FlowActor,recipient:string,decision:string):Promise<void>
  clarify(tx:Tx,v:FlowVisit,actor:FlowActor,detail:{reason:string}|{queryId:string;reply:string}):Promise<void>
  record(tx:Tx,v:FlowVisit,actor:FlowActor,discharge:boolean):Promise<void>
  followUp(tx:Tx,actor:FlowActor):Promise<{visitId:string;patientCode:string;status:string}[]>
}
export interface WebClinic {
  store:FlowStore
  availability(tx:Tx,key:string):Promise<Availability[]>
  records(tx:Tx,targetId?:string):Promise<{id:string;name:string}[]>
  clinicians(tx:Tx,position:'DOCTOR'|'TECHNICIAN'):Promise<string[]>
}
