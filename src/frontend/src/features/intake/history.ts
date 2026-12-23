import {clientHeaders} from '../account/client'
import { ApiError,session } from '../resources/api'
import type { Session } from '../resources/resources'

export type CourseMap={id:string;row:number;courseId:string|null;status:'ACTIVE'|'COMPLETED'}
export interface Mapping {employeeId:string;data:CourseMap[];steps:{row:number;employeeId:string}[]}
interface PastVisit {row:number;line:number;ref:string;course:string;code:string;version:number;retired:boolean;source:string
  duplicate:boolean;people:{id:string;code:string}[];primary:string
  items:{method:string;ref:string;version:number;start:number;end:number;outcome:string}[]}
export interface Group {
  group:string;token:string;code:string;name:string;source:string;existing:boolean;unresolved:boolean;rows:number
  problems:{line:number;field:string;code:string}[];pending:number;visits:PastVisit[]
  courses:{ref:string;row:number;total:number;prior:number;after:number;over:number;linked:string|null;packageId:string|null;status:string|null}[]
  available:{id:string;number:number;total:number;completed:number;packageId:string;status:string}[]
  methods:{code:string;before:number;after:number;last:number;alternative:number|null}[]
  consecutiveBefore:number;consecutiveAfter:number;verified:Mapping|null
}
export interface ImportPreview{
  actorId:string;configVersion:number;epoch:string;groups:Group[];policy:{uses:number;days:number;reviewAfter:number}
  packages:{id:string;code:string;name:string;version:number}[];reviewers:{id:string;code:string;name:string}[]
}
export interface ImportDecision{group:string;token:string;acknowledgeOverrun:boolean;mapping?:Mapping}
export const problems:Record<string,string>={
  DUPLICATE_INTERVAL:'Đã có điều trị trùng giờ. Đối chiếu lượt đã ghi trước khi tiếp tục.',
  INVALID_WORKBOOK:'Tệp không đúng mẫu Excel v1 hoặc có liên kết ngoài. Hãy dùng mẫu tại quầy.',
  STALE_PREVIEW:'Dữ liệu đã thay đổi. Đối chiếu lại trước khi ghi.',VERIFICATION_REQUIRED:'Chưa có xác minh chuyên môn cho dữ liệu này.',
  INVALID_CELL:'Thiếu hoặc quá dài',UNKNOWN_CODE:'Chưa khớp mã hoặc phiên bản danh mục',TEXT_ID:'Nhập mã ở dạng văn bản để giữ số 0',
  INVALID_TIME:'Kiểm tra ngày giờ bắt đầu và kết thúc',FORMULA:'Cần dán giá trị thuần, không dùng công thức',
  INVALID_TOTAL:'Tổng buổi phải là số nguyên dương',INVALID_ROLE:'Kiểm tra vai trò thực hiện',INVALID_OUTCOME:'Kiểm tra kết quả',
  EXECUTION_CONFLICT:'Cùng mã lần thực hiện nhưng khác dữ kiện',VISIT_CONFLICT:'Thông tin cùng buổi không khớp',
  NAME_CONFLICT:'Mã và họ tên cần đối chiếu',SOURCE_CONFLICT:'Nguồn trùng hoặc xung đột',COURSE_CONFLICT:'Liệu trình không khớp',
  DUPLICATE_ROW:'Người phục vụ đã có trong lần này',OPEN_COURSE_CONFLICT:'Sẽ có hai liệu trình mở',
  PRIMARY_REQUIRED:'Chọn đúng người chính trong buổi',OVER_CONFIRM:'Cần đối chiếu riêng số vượt',
  EXAMINER_UNAVAILABLE:'Kiểm tra người xác minh',PACKAGE_REQUIRED:'Đối chiếu gói và phiên bản',
  DUPLICATE:'Đã có trong lịch sử',GROUP_CONFLICT:'Nhóm chưa ghi. Đối chiếu lại dữ kiện.',
  HISTORY_MISMATCH:'Phiên bản thủ thuật không còn khớp',POLICY_UNAVAILABLE:'Thiếu chính sách đã duyệt.'
}
export function canMap(g:Group,m?:Mapping){
  return !!m?.employeeId&&g.courses.every(c=>m.data.some(d=>d.row===c.row&&!!d.id&&d.status))&&
    g.visits.filter(v=>!v.duplicate&&!v.primary).every(v=>m.steps.some(p=>p.row===v.row&&v.people.some(i=>i.id===p.employeeId)))
}
export function totals(g:Group,m?:Mapping){
  return g.courses.map(c=>{
    const chosen=m?.data.find(d=>d.row===c.row)
    const prior=g.available.find(a=>a.id===chosen?.courseId)?.completed??c.prior
    return {...c,prior,after:prior+c.after-c.prior,over:Math.max(0,prior+c.after-c.prior-c.total)}
  })
}
export function encodeFile(file:File){
  return new Promise<string>((resolve,reject)=>{
    const reader=new FileReader()
    reader.onerror=()=>reject(new Error())
    reader.onload=()=>resolve(String(reader.result).split(',')[1]??'')
    reader.readAsDataURL(file)
  })
}
export async function requestHistory<T>(user:Session,operation:string,data:object,key:string){
  const active=await session(user)
  if(active.id!==user.id||active.csrfToken!==user.csrfToken)throw new ApiError(401,'UNAUTHENTICATED')
  const response=await fetch('/api/v1/intake/history/'+operation,{method:'POST',cache:'no-store',credentials:'same-origin',
    headers:clientHeaders({'Content-Type':'application/json','X-CSRF-Token':active.csrfToken,'Idempotency-Key':key}),body:JSON.stringify(data),
    signal:AbortSignal.timeout(180000)})
  const result=await response.json()
  if(!response.ok)throw new ApiError(response.status,result?.error?.code??'INVALID_WORKBOOK')
  const latest=await session()
  if(latest.id!==user.id||latest.csrfToken!==user.csrfToken)throw new ApiError(401,'UNAUTHENTICATED')
  return result as T
}
export function errorsCsv(groups:Group[],status:Record<string,string>){
  const cell=(v:string|number)=>'"'+String(v).replace(/^[\s]*[=+@-]/,s=>"'"+s).replaceAll('"','""')+'"'
  const rows=groups.flatMap(g=>{
    const code=status[g.group]
    const issues=code&&problems[code]?[...g.problems,{line:g.visits[0]?.line??0,field:'Nhóm',code}]:g.problems
    return issues.map(p=>[g.code,p.line,p.field,problems[p.code]??'Cần đối chiếu'].map(cell).join(','))
  })
  return rows.length?'data:text/csv;charset=utf-8,'+encodeURIComponent('\uFEFFMã bệnh nhân,Dòng,Trường,Lý do\r\n'+rows.join('\r\n')):''
}
