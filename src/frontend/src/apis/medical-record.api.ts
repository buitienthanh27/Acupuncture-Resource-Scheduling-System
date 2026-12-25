import {request} from '../utils/http'
import type {Detail} from '../features/clinical/types'
import type {ClosureWorkRow,RecordRecipient} from '../types/medical-record.type'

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
