export type RecordRecipient={id:string;name:string}
export type ClosureOutcome='COMPLETE'|'EARLY_STOP'|'TRANSFER'
export type ClosureSummary={outcome:ClosureOutcome;decision:string;destination:string|null;signer:string;signedOn:string}
export type ClosureDocument=ClosureSummary & {source:'DOCTOR'|'SIGNED_PAPER';revision:number;signedBy:string;
  recorder:string;recordedAt:number;correctionReason:string|null;requestReason:string|null;reviewedAt:number|null;previous?:ClosureSummary|null}
export type RecordData={
  courseId?:string;courseVersion?:number;recipients?:RecordRecipient[]
  recordId?:string;recordVersion?:number;decision?:string|null;verified?:boolean;discharged?:boolean
  closure?:ClosureDocument|null;mayCloseWithPaper?:boolean;mayCorrectClosurePaper?:boolean;signers?:RecordRecipient[]
  mayCompleteRecord?:boolean;mayRecordDischarge?:boolean;mayCloseCourse?:boolean
  query?:{id:string;reason:string;reply:string|null}|null
  earlier?:{id:string;reason:string;reply:string;requestedAt:number;repliedAt:number}[]
}
export type ClosureWorkRow={visitId:string;patientName:string;patientCode:string;courseNo:number;startedOn:string;completed:number;total:number|null;
  status:'OPEN'|'PAPER'|'CORRECTION_REQUESTED'|'REVIEW_PENDING';discharged:boolean}
