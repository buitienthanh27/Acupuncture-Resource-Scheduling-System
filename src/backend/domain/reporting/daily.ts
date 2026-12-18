import {DomainError} from '../shared/domain-error.js'

export interface DailyRow {
  reportDate:string; patientCode:string; patientName:string; employeeCode:string; employeeName:string
  methodCode:string; methodName:string; diagnosisCode:string; diagnosisName:string
  actualStartedAt:number; actualEndedAt:number; rolesPerformed:string; actualDirectMinutes:number|null
  sessionId:string; procedureExecutionId:string; executionStatus:'INTERRUPTED'|'COMPLETED'; isBackfill:boolean
}

// Work may resume after a pause, a handoff, or a station transfer. The two
// timestamps bound participation. Only the union of hands-on intervals is labor.
export function participation(parts:readonly {start:number;end:number;role:string;direct:boolean}[],history:boolean){
  const sorted=parts.slice().sort((a,b)=>a.start-b.start)
  const roles=new Set<string>()
  let actualEndedAt=0,through=0,direct=0
  if(!sorted.length)throw new DomainError('INVALID_REPORT_SOURCE')
  for(const part of sorted){
    if(!Number.isFinite(part.start)||!Number.isFinite(part.end)||part.start>part.end||!part.role)
      throw new DomainError('INVALID_REPORT_SOURCE')
    roles.add(part.role)
    actualEndedAt=Math.max(actualEndedAt,part.end)
    if(part.direct){
      direct+=Math.max(0,part.end-Math.max(through,part.start))
      through=Math.max(through,part.end)
    }
  }
  return {actualStartedAt:sorted[0]!.start,actualEndedAt,rolesPerformed:[...roles].join(', '),
    actualDirectMinutes:history?null:direct/60000}
}
