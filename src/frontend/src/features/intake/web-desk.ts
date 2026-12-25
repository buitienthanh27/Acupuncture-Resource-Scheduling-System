import {ApiError,request} from '../resources/api'
import type {Session} from '../resources/resources'
import type {Stamp} from '../clinical/types'

export type DeskState=Stamp & {accepting:boolean}
export type Person={
  id:string;internalCode:string;displayName:string;version:number;active:boolean;needsBirthYear:boolean;
  birthYear?:number|null;birthDate?:string;phoneTail?:string;days?:string[];numberMatched?:boolean;
  hasNumber?:boolean;
  currentVisit?:{id:string;status:string}|null
  course?:{id:string;status:string;version:number;progress?:{completed:number;total:number|null}}|null
}
export type TodayFilter='OPEN'|'COMPLETED'|'LEFT'|'RETURNING'|'ALL'
export type Arrival={
  visitId:string;patientId:string;internalCode:string;displayName:string;status:string;
  bucket:TodayFilter;version:number;measured:boolean;arrivedAt:number
}
export type Today={items:Arrival[];counts:Partial<Record<TodayFilter,number>>;present:number;patients:number;day:string}
export type Directory={items:Person[];nextCode:string|null}
export type Review={items:Person[];cursor:string|null;proof:string|null}
export type Book={status:'ACTIVE_VISIT'|'RECHECK_REQUIRED'} & {visitId?:string} | {
  status:'COMPARE_BOOK';sourceOrderId:string;sourceVersion:number;services:string[];completed:number;total:number
}
export type Activity={items:{visitId:string;day:string;status:string;arrivedAt:number;
  exam:{name:string|null;start:number;end:number|null}|null;
  procedures:{executionId:string;name:string;status:string;participants:{name:string;start:number;end:number}[]}[]}[];hasMore:boolean}
export type Visit=Stamp & {visitId:string;visitVersion:number;state:string;measured:boolean;screeningPending?:boolean;
  total?:number|null;next?:number;over?:number;overrunApproved?:boolean;
  reviewStatus?:{id:string;version:number;status:string}|null;
  orderVerification?:{kind:'FORGOT_BOOK'|'OUTSIDE_ORDER';source:string}|null;
  mayRequestOrderVerification?:boolean;
  prior?:{sourceOrderId:string;sourceVersion:number;services:(string|null)[];total:number|null;completed:number}|null}
type Saved={id?:string;internalCode?:string;visitId?:string;status?:string;requiresMeasurement?:boolean}
type Step={status:'RECORDED';receipt:{value:Saved}}|{status:'UNCONFIRMED'}|{status:'NOT_APPLIED';code:string}
export type Outcome=Step | {first:Step;second:Step}
type Command={action:string;[key:string]:unknown}
export type Submission={key:string;body:ReturnType<typeof commandBody>;label:string;internalCode:string}

export const clock=new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit'})
export const localDay=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'})
export const displayDay=(day:string)=>day.split('-').reverse().join('/')
export const states:Record<string,string>={
  WAITING_INITIAL_EXAM:'Chờ khám',IN_INITIAL_EXAM:'Đang khám',PENDING_ORDER_DETAILS:'Chờ chỉ định',
  PENDING_EXTERNAL:'Chờ xác minh sổ hoặc phiếu',QUEUED_FOR_BED:'Chờ giường',TEMPORARILY_ABSENT:'Tạm vắng',
  ALLOCATED:'Đã phân giường',IN_TREATMENT:'Đang điều trị',COMPLETED:'Hoàn tất',
  INTERRUPTED:'Đã dừng',LEFT_WAITING:'Đã rời',RETURNING:'Hẹn quay lại'
}

export function deskRead<T>(user:Session,path:string,signal?:AbortSignal){
  return request<T>(path,{headers:{'X-ClinicFlow-Viewer':user.id},...(signal&&{signal})})
}
export function deskPost<T>(user:Session,path:string,body:unknown,key?:string,signal?:AbortSignal){
  return request<T>(path,{method:'POST',headers:{'Content-Type':'application/json',
    'X-CSRF-Token':user.csrfToken,'X-ClinicFlow-Viewer':user.id,...(key&&{'Idempotency-Key':key})},
    body:JSON.stringify(body),...(signal&&{signal})})
}
export function deskStamp(source:Stamp){
  return {expectedRecoveryEpoch:source.epoch,expectedConfigVersion:source.configVersion}
}
export function commandBody(source:Stamp,command:Command,next?:Command){
  return {...deskStamp(source),command,...(next&&{next:{...next,key:crypto.randomUUID()}})}
}
export function deskProblem(error:unknown){
  const code=error instanceof ApiError?error.code:'UNAVAILABLE'
  const text:Record<string,string>={
    FORBIDDEN:'Vị trí hiện tại thiếu quyền thực hiện.',
    REVIEW_DUPLICATE:'Có hồ sơ nghi trùng. Hãy đối chiếu trước khi lưu.',
    IDENTITY_CONFLICT:'Thông tin nhận diện đã khớp một hồ sơ. Tra lại và chọn đúng người.',
    IDENTITY_UNCHANGED:'Số mới trùng số đang lưu hoặc hồ sơ chưa có số để đính chính.',
    STALE_REVISION:'Dữ liệu vừa đổi. Kiểm tra lại trước khi xác nhận.',
    RECHECK_REQUIRED:'Chỉ định cần được kiểm lại trước khi tiếp nhận theo sổ.',
    INTAKE_CLOSED:'Ca đã ngừng nhận. Có thể chỉ lưu hồ sơ trong Danh sách bệnh nhân.',
    PATIENT_UNAVAILABLE:'Hồ sơ hiện không thể tiếp nhận.',
    INVALID_PHONE:'Kiểm tra số điện thoại.',
    INVALID_YEAR:'Kiểm tra năm sinh.',
    INVALID_DATA:'Kiểm tra lại dữ liệu đã nhập.'
  }
  return text[code]??'Chưa lấy được phản hồi. Vui lòng kiểm tra kết nối và thử lại.'
}
