import {request} from '../utils/http'
import type {Detail} from '../features/clinical/types'
import type {ClosureWorkRow,RecordRecipient,LegacyTarget,EntryItemKey,EntryView,EntryViewer,EntryReceipt} from '../types/medical-record.type'

function entryRequest<T>(session:EntryViewer,path:string,data:object,signal:AbortSignal,key?:string){
  return request<T>('legacy-entry/'+path,{method:'POST',body:JSON.stringify(data),
    headers:{'Content-Type':'application/json','X-ClinicFlow-Viewer':session.viewer,'X-CSRF-Token':session.csrfToken,
      ...(key?{'Idempotency-Key':key}:{})},signal:AbortSignal.any([signal,AbortSignal.timeout(12000)])})
}

export function coursePath(command:{action:string;courseId?:unknown;queryId?:unknown}){
  const course='courses/'+command.courseId
  const issue=course+'/issues/'+command.queryId
  switch(command.action){
    case 'CLOSE_COURSE':return course+'/close'
    case 'CLOSE_WITH_PAPER':case 'CORRECT_CLOSURE_PAPER':case 'RETURN_CLOSURE_PAPER':case 'REVIEW_CLOSURE_PAPER':
      return course+'/closure-paper'
    case 'REQUEST_DETAIL':return course+'/issues'
    case 'SUBMIT_DETAIL':return issue+'/resubmit'
    case 'COMPLETE_RECORD':return command.queryId?issue+'/verify':course+'/complete-record'
    case 'REVIEW_EXECUTION':return course+'/review-execution'
    case 'DISCHARGE':return course+'/discharge'
  }
}

const medicalRecordApi={
  entryFields(session:EntryViewer,target:LegacyTarget,signal:AbortSignal){
    return entryRequest<EntryView>(session,'fields',target,signal)
  },
  confirmEntry(session:EntryViewer,view:EntryView,item:EntryItemKey,signal:AbortSignal){
    const {patientId,courseId,visitId,day,epoch,configVersion}=view
    const {field,sourceId,revision}=item
    return entryRequest<EntryReceipt>(session,'confirm',{patientId,courseId,visitId,day,field,sourceId,revision,
      expectedRecoveryEpoch:epoch,expectedConfigVersion:configVersion,compared:true},signal,crypto.randomUUID())
  },
  getClosureWork(viewer:string,code:string,signal:AbortSignal){
    return request<ClosureWorkRow[]>('courses/closure-work?'+new URLSearchParams({code}),{
      signal,headers:{'X-ClinicFlow-Viewer':viewer},
    })
  },
  getVisit(viewer:string,visitId:string,signal:AbortSignal){
    return request<Detail>('flow/'+visitId,{signal,headers:{'X-ClinicFlow-Viewer':viewer}})
  },
  async getTransferTargets(viewer:string,signal:AbortSignal){
    const result=await request<{desk:string;targets:RecordRecipient[]}>('referrals',{signal,headers:{'X-ClinicFlow-Viewer':viewer}})
    if(result.desk!=='RECORDS')throw new Error('Record transfer scope changed')
    return result.targets
  },
}

export default medicalRecordApi
