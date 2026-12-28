import PatientSummaryPanel from '../../components/PatientSummaryPanel'
import SearchSelect from '../../components/SearchSelect'
import DispatchGaps,{TimeBudget} from '../../components/DispatchGaps'
import useDispatchGaps from '../../hooks/useDispatchGaps'
import WorkPreferences from '../../components/WorkPreferences'
import StaffingReason from '../../components/StaffingReason'
import {useEffect,useRef,useState} from 'react'
import {useEditorState} from '../account/EditorMemory'
import {useConfirmation} from '../Confirmation'
import {navigateResults} from '../../utils/navigateResults'
import {Icon} from '../resources/Art'
import w from './Work.module.css'
import {GuideAssignment} from './Guidance'
import {CourseOverrun} from './CourseOverrun'
import {IssuePanel} from './IssuePanel'
import {ProxyCompletion} from './ProxyCompletion'
import VisitInterruption from '../../components/VisitInterruption'
import {Action,duration,Sheet,useClock} from './Workspace'
import {Equipment,Status,StatusBadge} from '../resources/Art'
import b from '../resources/Resources.module.css'
import {can,issueNames,keyText,label,time,type Board,type BoardVisit,type Control,type Job,type Placement} from './types'
import {DispatchMode,ManualAssignment} from './DispatchActions'
import type {Preview} from './types'
import {Timeline} from './Timeline'
import s from './Clinical.module.css'

const groups=['Chờ khám','Chờ xác minh','Chờ đo / bác sĩ','Chờ phân giường','Đã phân']
const screens=['Bảng điều phối','Lịch tài nguyên','Phòng thủ thuật']
const reasons:Record<string,string>={MISSING_DEVICE:'Thiếu máy phù hợp',DOCTOR_NEEDED:'Chưa xếp được · Cần bác sĩ trực tiếp',
  CLINICAL_HOLD:'Cần kiểm tra chỉ định',NO_SLOT:'Chưa có lịch phù hợp',
  MISSING:'Thiếu dữ kiện',OVER_LIMIT:'Vượt số buổi',WAIT_REVIEW:'Chờ xét lại'}
export function bucket(v:BoardVisit){
  switch(v.state){
    case 'WAITING_INITIAL_EXAM':return 0
    case 'PENDING_ORDER_DETAILS':case 'PENDING_EXTERNAL':return 1
    case 'QUEUED_FOR_BED':return v.measured&&!v.screeningPending?3:2
    case 'ALLOCATED':return 4
    default:return -1
  }
}
function cleanup(v:BoardVisit){
  if(v.sessionStatus!=='AWAITING_CLEANUP')return null
  return v.cleanupStage==='CLEANING'?'Đang vệ sinh':v.cleanupStage==='VACATED'?'Chờ vệ sinh':
    v.cleanupStage==='WAITING'?'Chờ trả giường':'Cần kiểm tra giường'
}
function next(v:BoardVisit,board:Board){
  const stage=cleanup(v)
  if(stage)return (v.treatmentOutcome?.startsWith('INTERRUPTED')?'Đã dừng · ':'')+stage
  if(v.state==='TEMPORARILY_ABSENT')return 'Tạm vắng'
  if(v.overrun&&!v.overrun.approved)return 'Chờ xác nhận vượt số buổi'
  if(v.state==='WAITING_INITIAL_EXAM')return v.desk?'Đã giao bàn và bác sĩ':'Chờ ghép bàn và bác sĩ'
  if(v.state==='PENDING_ORDER_DETAILS')return 'Chờ bổ sung chỉ định'
  if(v.state==='PENDING_EXTERNAL')return 'Chờ xác minh'
  if(v.state==='IN_TREATMENT')return 'Đang điều trị'
  if(v.state==='ALLOCATED')return 'Chờ bắt đầu'
  if(!v.measured)return 'Chờ đo huyết áp'
  if(v.screeningPending)return 'Đã đo · Chờ bác sĩ xác nhận'
  if(v.guiding)return 'Chờ hướng dẫn xong'
  const plan=board.plan
  if(plan?.immediate.some(p=>p.visit===v.visitId))return 'Có thể phân ngay'
  const future=plan?.future.find(p=>p.visit===v.visitId)
  if(future)return 'Dự kiến '+time(future.start)
  const short=plan?.shortfalls.find(p=>p.visit===v.visitId)
  if(short)return 'Thiếu ít nhất '+short.minimumMissingMinutes+' phút'
  return reasons[plan?.skipped.find(p=>p.visit===v.visitId)?.reason??'']??'Chưa có phương án'
}

function Assignment({v,data,control}:{v:BoardVisit;data:Board;control:Control}){
  const [examinerId,person]=useState(v.doctor??''),[deskId,desk]=useState(v.desk??'')
  const {ask,modal}=useConfirmation(control.busy)
  if(!can(data,'ASSIGN_EXAM')||!v.examVersion)return null
  return <div className={s.line}>
    <SearchSelect aria-label="Bác sĩ khám" value={examinerId} onChange={e=>person(e.target.value)}>
      <option value="">Tự tìm bác sĩ</option>{data.doctors.map(d=><option key={d.id} value={d.id}
        disabled={d.accepting===false}>{d.name}{d.accepting===false?' · Không nhận khám':''}</option>)}</SearchSelect>
    <SearchSelect aria-label="Bàn khám" value={deskId} onChange={e=>desk(e.target.value)}>
      <option value="">Tự tìm bàn</option>{data.desks.map(d=><option key={d.id} value={d.id}>{d.code}</option>)}</SearchSelect>
    <button className={b.primary} disabled={control.busy} onClick={()=>{
      const run=()=>void control.send(data,{action:'ASSIGN_EXAM',visitId:v.visitId,visitVersion:v.version,examVersion:v.examVersion,
        ...(examinerId?{examinerId}:{}),...(deskId?{deskId}:{})},'Đã giao lượt khám.')
      if(v.desk)ask({title:'Đổi phân công khám?',message:'Kiểm tra lại bác sĩ và bàn trước khi bàn giao.',action:'Đổi phân công',run})
      else run()
    }}>{v.desk?'Đổi phân công':'Giao khám'}</button>{modal}
  </div>
}

function TimeLeft({server,end}:{server:number;end:number}){
  const now=useClock(server)
  return <b data-due={end<=now}>{end<=now?'Quá dự kiến '+duration(now-end)+' · Kiểm tra bước':'Còn '+duration(end-now)}</b>
}

export function Dispatch({viewer,recorder,data,jobs,control,preview,draft}:{viewer:string;recorder:string;data:Board;jobs:Job[];control:Control;preview:Preview;draft:(v:boolean)=>void}){
  const [screen,tab]=useState(0),[filter,group]=useState(3),[query,search]=useState(''),[room,zone]=useState('')
  const [selection,choose]=useState(''),[axis,scale]=useState('bed')
  const stage=useRef<HTMLDivElement>(null)
  const [manual,setManual]=useEditorState('dispatch-manual-visit','')
  const [drawer,open]=useState<'visit'|'guide'|'gaps'|'alerts'|'absent'|'due'|'tasks'|null>(null)
  const manageTasks=can(data,'WORK_PREFERENCES')&&!!data.tasks
  const [proxyStep,chooseProxy]=useState<string|null>(null)
  function inspect(id:string){choose(id);open('visit')}
  useEffect(()=>{
    if(screen!==1&&selection)stage.current?.querySelector('button[aria-current=true]')?.scrollIntoView({block:'nearest'})
  },[selection,screen,room])
  function select(id:string){
    choose(id)
    if(!id||!stage.current)return
    if(selection===id)open('visit')
    if(window.matchMedia('(max-width:760px)').matches)stage.current.scrollIntoView({block:'start'})
  }
  const {ask,modal}=useConfirmation(control.busy)
  const {plan}=data
  const byId=new Map(jobs.filter(j=>j.kind==='VISIT').map(j=>[j.visitId,j]))
  const reminders=new Set(jobs.filter(j=>j.reminder).map(j=>j.visitId))
  const all=data.visits.filter(v=>byId.has(v.visitId))
  const absent=all.filter(v=>v.state==='TEMPORARILY_ABSENT')
  const waiting=all.filter(v=>bucket(v)>=0)
  const plans=[...plan?.immediate??[],...plan?.future??[]]
  const proposal=(v:BoardVisit)=>plans.find(p=>p.visit===v.visitId)
  const bed=(id:string|null)=>data.beds.find(x=>x.id===id)
  const name=(id:string)=>data.staff.find(x=>x.id===id)?.name??'Chưa giao'
  const caption=(id:string)=>{const j=byId.get(id);return j?j.patientCode+' · '+j.patientName:'Đang cập nhật'}
  const beds=data.beds.filter(x=>!room||x.zone===room).sort((a,b)=>a.zone.localeCompare(b.zone,'vi')||a.code.localeCompare(b.code,'vi',{numeric:true}))
  const matches=(v:BoardVisit)=>keyText([caption(v.visitId),...v.methods].join(' ')).includes(keyText(query))
  const queue=waiting.filter(v=>bucket(v)===filter&&matches(v))
  const active=all.find(v=>v.visitId===selection)
  const guideEligible=active?.state==='QUEUED_FOR_BED'&&active.methods.length>0&&can(data,'REFERRAL_TARGETS')
  const firstGuide=guideEligible&&!active.guiding&&!active.guidanceDone&&can(data,'ASSIGN_GUIDE')
  const immediate=plan?.immediate??[]
  const ready=immediate.length>0 && immediate.every(p=>{
    const v=all.find(x=>x.visitId===p.visit)
    return v && v.measured && !v.guiding && v.version===byId.get(p.visit)?.visitVersion
  })
  const hasOverlap=(p:Placement)=>p.parts.some(d=>d.kind==='DIRECT'&&p.parts.some(r=>r.kind==='MACHINE_RUN'&&d.start<r.end&&d.end<=r.end))
  const location=(id:string|null)=>[bed(id)?.zone,bed(id)?.code].filter(Boolean).join(' / ')
  const resource=(id:string|null)=>data.machines.find(m=>m.id===id)?.code
  const resources=(p:Placement)=>[location(p.bed),
    ...new Set(p.parts.map(part=>resource(part.equipment))),team(p.parts)].filter(Boolean).join(' · ')
  const phaseName=(p:{kind:string;equipment:string|null})=>[label[p.kind]??p.kind,resource(p.equipment)].filter(Boolean).join(' · ')
  function allocate(){
    if(!ready||!plan)return
    ask({title:'Phân '+immediate.length+' lượt ngay?',message:'Đối chiếu từng lượt trước khi giữ giường. Chỉ phân người, chưa bắt đầu điều trị.'+
      (plan.future.length?' Còn '+plan.future.length+' lượt dự kiến sau, chưa giữ chỗ.':''),
      details:<ol className={w.group} aria-label="Các lượt phân ngay">
        {immediate.map(p=><li key={p.visit}>
          <strong>{caption(p.visit)}</strong><b>{location(p.bed)}</b>
          {p.parts.toSorted((a,b)=>a.start-b.start).map((part,i)=><div key={i}>
            <span>{all.find(v=>v.visitId===p.visit)?.itemNames[part.item]} · {phaseName(part)}</span>
            <span>{name(part.employee)}</span><time>{time(part.start)} – {time(part.end)}</time>
          </div>)}
        </li>)}
      </ol>,action:'Xác nhận phân giường',
      run:()=>void control.send(data,{action:'ALLOCATE',revision:plan.revision,proposal:plan.proposal},
        'Đã phân '+immediate.length+' lượt. Chờ nhân viên bắt đầu.')})
  }
  const {openings,longest}=useDispatchGaps(screen===1?plan?.gap?.slots:undefined,data.beds,room)
  const blocked=queue.filter(v=>[1,2].includes(bucket(v))||v.guiding||bucket(v)===3&&!proposal(v)).length
  const current=active&&proposal(active)
  const [showQueue,toggleQueue]=useState(false)
  const archived=data.outstanding.filter(v=>!all.some(a=>a.visitId===v.visitId))
  const alerts=all.filter(v=>v.issues.some(i=>!i.ackAt))
  const alertCount=alerts.length+archived.length
  const selectedPlan=current??(!active?immediate[0]:undefined)
  const team=(items:{employee:string}[])=>[...new Set(items.map(x=>x.employee))].map(name).join(', ')
  const automatic=plan?.mode==='AUTO_ASSIGN'&&!plan.autoPaused
  const target=active?.visitId??selectedPlan?.visit
  const categoryNotice=plan?.categoryNotices?.find(n=>n.visitId===target)
  const details=current?.parts.map(p=>({...p,method:active?.itemNames[p.item]}))??active?.phases??[]
  const employees=new Set(details.map(x=>x.employee))
  const tail=current&&details.length?Math.round((current.release-Math.max(...details.map(x=>x.end)))/60000):0
  return <>
    <div className={s.nav}>
      <div className={w.tabs}>
        {screens.map((t,i)=><button key={t} aria-pressed={screen===i} onClick={()=>tab(i)}>{t}</button>)}
        <i aria-hidden="true" style={{transform:'translateX('+screen*100+'%)'}}/>
      </div>
      {plan&&<DispatchMode plan={plan} data={data} control={control}/>}
      {manageTasks&&<button onClick={()=>open('tasks')}>Nhận việc</button>}
      {!!absent.length&&<button onClick={()=>open('absent')}>Tạm vắng · {absent.length}</button>}
      {!!alertCount&&<button className={w.alerts} onClick={()=>open('alerts')}>Cần nhận · {alertCount} lượt</button>}
      <span>{time(data.start)} – {time(data.end)} · Ngừng nhận {time(data.cutoff)}</span>
    </div>
    {drawer==='tasks'&&manageTasks&&<WorkPreferences key={data.windowKey} data={data} control={control} close={()=>open(null)}/>}
    {screen===1&&<button className={w.toggle} aria-expanded={showQueue} onClick={()=>toggleQueue(!showQueue)}>
      {showQueue?'Ẩn hàng chờ':'Hàng chờ · '+waiting.length+' lượt'}</button>}
    <div className={s.metrics+(screen===1&&!showQueue?' '+w.fold:'')} aria-label="Năm nhóm đang chờ">
      {groups.map((t,i)=><button key={t} aria-pressed={filter===i} onClick={()=>{group(i);search('');choose('')}}>
        <span>{t}</span><strong>{waiting.filter(v=>bucket(v)===i).length}</strong>
      </button>)}
    </div>
    <div className={s.board+' '+w.dispatch}>
      <section className={s.list+(screen===1&&!showQueue?' '+w.fold:'')} aria-label="Hàng chờ" onKeyDown={navigateResults}>
        <div className={s.head}><div><h2>Đang xem {queue.length}/{waiting.length}</h2>{filter===3&&<small>{queue.filter(v=>immediate.some(p=>p.visit===v.visitId)).length} xếp ngay · {blocked} vướng</small>}</div>
          {!!reminders.size&&<button onClick={()=>open('due')}>{reminders.size} đến hạn</button>}</div>
        <input className={s.search} data-lookup type="search" aria-label="Tìm trong hàng chờ" value={query} placeholder="Tên, mã hoặc thủ thuật" onChange={e=>search(e.target.value)}/>
        <div className={s.scroll}>
          {queue.map(v=><div className={s.queueItem} key={v.visitId}>
            <button data-open-result className={s.row} aria-current={v===active} onClick={()=>select(v.visitId)}>
              <span className={s.patientLine}><strong>{byId.get(v.visitId)?.patientName}</strong>
                <small>{Math.max(0,Math.floor((data.now-v.since)/60000))} phút</small></span>
              <span className={s.patientLine}>{byId.get(v.visitId)?.patientCode}<small>{next(v,data)}</small></span>
              {v.methods.length>0&&<span className={s.wide}>{v.methods.join(' · ')}</span>}
            </button>
            <button className={s.inspect} aria-label={'Chi tiết lượt của '+byId.get(v.visitId)?.patientName}
              aria-description={byId.get(v.visitId)?.patientCode} title="Mở chi tiết lượt"
              onClick={()=>inspect(v.visitId)}><Icon name="arrow"/></button>
          </div>)}
          {!queue.length&&<p className={s.empty}>{query?'Không tìm thấy lượt phù hợp.':'Chưa có lượt trong nhóm này.'}</p>}
        </div>
      </section>
      <section className={s.panel}>
        <div className={s.head+(screen===1?' '+s.scheduleHead:'')}>
          <h2>{screen===1?'Lịch trong ca':screen===2?'Phòng thủ thuật':'Sơ đồ giường'}</h2>
          <SearchSelect aria-label="Lọc phòng" value={room} onChange={e=>zone(e.target.value)}>
            <option value="">Tất cả phòng</option>
            {[...new Set(data.beds.map(x=>x.zone).filter(Boolean))].sort().map(x=><option key={x}>{x}</option>)}
          </SearchSelect>
          {screen===1&&<select aria-label="Trục thời gian" value={axis} onChange={e=>scale(e.target.value)}>
            <option value="bed">Giường</option><option value="staff">Nhân viên</option><option value="machine">Máy</option>
          </select>}
          {screen===1&&<button onClick={()=>open('gaps')}>Khoảng trống{longest?' · '+longest+' phút':''}</button>}
        </div>
        <div className={w.stage} ref={stage}>
          {screen===1?<Timeline data={data} beds={beds} all={all} plans={plans} caption={caption} axis={axis} select={inspect} selection={selection}/>:
            <div className={w.bedGrid}>
              {beds.map(x=>{
                const occupied=all.find(v=>v.bed===x.id)
                const stage=occupied&&cleanup(occupied)
                const suggestion=!occupied&&(immediate.find(p=>p.bed===x.id)??(current?.bed===x.id?current:null))
                const id=occupied?.visitId||(suggestion?suggestion.visit:'')
                const live=occupied?.phases.filter(p=>['IN_PROGRESS','PAUSED'].includes(p.status))??[]
                const due=occupied?.issues.some(i=>!i.ackAt)
                const machine=data.machines.find(m=>m.location===x.id)
                const machineLabel=machine?machine.code+(machine.admin==='ACTIVE'?'':' · '+(machine.admin==='MAINTENANCE'?'Bảo trì':'Tạm ngừng')):'Không gắn máy'
                const art=<Equipment bed={{kind:'TREATMENT_BED',state:x.state}} machine={!!machine}/>
                return <button key={x.id} className={w.tile} aria-current={!!id&&id===selection} disabled={!id}
                  data-state={due||reminders.has(id)?'alert':occupied?'live':suggestion?'plan':'empty'} onClick={()=>inspect(id)}>
                  <span className={w.bedTop}>
                    {id&&art}<strong>{x.code}</strong>
                    {stage?<b className={w.cleanup}>{stage}</b>:x.admin!=='ACTIVE'&&!occupied?<b>Tạm ngừng</b>:
                      suggestion&&x.state==='READY'&&!immediate.includes(suggestion)?
                        <StatusBadge state={x.state}><Icon name="ready"/>Giường trống</StatusBadge>:<Status bed={x}/>}
                  </span>
                  {!id&&<span className={w.bedArt}>{art}
                    <small data-off={!!machine&&machine.admin!=='ACTIVE'}>{x.zone} · {machineLabel}</small>
                  </span>}
                  {due&&<b data-due>Chờ nhận báo cáo KTV</b>}
                  {id&&<strong>{suggestion?(immediate.includes(suggestion)?'Đề xuất · ':'Dự kiến · '):''}{caption(id)}</strong>}
                  {occupied&&!live.length&&!stage&&<small>{next(occupied,data)}</small>}
                  {stage&&occupied?.treatmentOutcome?.startsWith('INTERRUPTED')&&<small>Đã dừng điều trị</small>}
                  {occupied?.state==='ALLOCATED'&&occupied.phases[0]&&<small>
                    {team(occupied.phases)} · {time(Math.min(...occupied.phases.map(p=>p.plannedStart)))} – {time(Math.max(...occupied.phases.map(p=>p.plannedEnd)))}
                  </small>}
                  {suggestion&&<small>{team(suggestion.parts)} · {time(suggestion.start)} – {time(suggestion.release)}</small>}
                  {live.map(p=><span key={p.id}><small>{p.method}{screen===2?' · '+name(p.employee):''}</small>
                    {p.status==='PAUSED'?<b>Đã dừng</b>:<TimeLeft server={data.now} end={p.end}/>}</span>)}
                  {id&&(screen===2||machine&&machine.admin!=='ACTIVE')&&<small data-off={machine&&machine.admin!=='ACTIVE'}>{x.zone} · {machineLabel}</small>}
                </button>
              })}
              {!beds.length&&<p className={s.empty}>Chưa có giường trong phòng này.</p>}
            </div>}
        </div>
        <footer className={w.reviewBar} data-revision={plan?.revision} aria-busy={control.busy}>
          {active?.state==='WAITING_INITIAL_EXAM'?<><strong>{caption(active.visitId)}</strong><Assignment key={selection+active.examVersion} v={active} data={data} control={control}/>
            {active.overrun&&<button onClick={()=>inspect(active.visitId)}>Xem chi tiết</button>}</>:<>
            {selectedPlan?<div className={w.proposal}>
              <button type="button" aria-label="Xem chi tiết" aria-description={caption(selectedPlan.visit)}
                title="Xem chi tiết" onClick={()=>inspect(selectedPlan.visit)}>
                <strong>{caption(selectedPlan.visit)}</strong><Icon name="arrow"/>
                <span>{resources(selectedPlan)}</span>
                <small>{immediate.includes(selectedPlan)?'Đề xuất ngay':'Dự kiến · chưa giữ'} · <time>{time(selectedPlan.start)} – {time(selectedPlan.release)}</time>{hasOverlap(selectedPlan)?' · Kết hợp':''}{plan?.termination==='CANDIDATE_LIMIT'?' · Đã giới hạn tìm kiếm':''}</small>
              </button>
            </div>:
              <div><strong>{active?caption(selection):plan?'Chưa có lượt phân ngay':'Kiểm tra ca và chính sách'}</strong>
                <small>{active?next(active,data):plan?'Tính lúc '+time(plan.asOf)+' · '+plan.future.length+' lượt xếp sau':''}</small></div>}
            {active&&!selectedPlan&&<button onClick={()=>inspect(active.visitId)}>Xem chi tiết</button>}
            {firstGuide&&<button disabled={control.busy} onClick={()=>open('guide')}>Giao hướng dẫn</button>}
            {can(data,'ALLOCATE')&&target&&plan?.options.some(o=>o.visit===target)&&
              <button disabled={control.busy} onClick={()=>setManual(target)}>Phân thủ công</button>}
            {!automatic&&can(data,'ALLOCATE')&&immediate.length>0&&(!active||current&&immediate.includes(current))&&
              <Action busy={control.busy} disabled={!ready} onClick={allocate}>{immediate.length===1?'Phân giường '+bed(immediate[0]!.bed)?.code:
                'Phân '+immediate.length+' lượt'}</Action>}
          </>}
        </footer>
      </section>
    </div>
    {manual&&<ManualAssignment key={manual} data={data} visit={manual} caption={caption(manual)} control={control}
      preview={preview} draft={draft} close={()=>setManual('')}/>}
    {(drawer==='due'||drawer==='absent')&&<Sheet title={drawer==='due'?'Đến hạn kiểm tra':'Tạm vắng'} dismiss={()=>open(null)}>
      {(drawer==='due'?all.filter(v=>reminders.has(v.visitId)):absent).map(v=><button key={v.visitId}
        onClick={()=>inspect(v.visitId)}>{caption(v.visitId)} {location(v.bed)}</button>)}
    </Sheet>}
    {drawer==='alerts'&&<Sheet title="Báo cáo từ kỹ thuật viên" busy={control.busy} dismiss={()=>open(null)}>
      {alerts.map(v=><button key={v.visitId} onClick={()=>inspect(v.visitId)}>{location(v.bed)} · {caption(v.visitId)} · {v.issues.filter(i=>!i.ackAt).length} báo cáo</button>)}
      {archived.map(v=><section className={w.issue} key={v.visitId}>
        <strong>{v.bedCode} · Đã kết thúc điều trị</strong>
        {v.issues.map(i=><div className={w.slot} key={i.id}>
          <strong>{issueNames[i.category]} · {new Date(i.at).toLocaleDateString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})} · {time(i.at)}</strong>
          <p>{i.reason}</p>
          {can(data,'ACK_ISSUE')&&<Action busy={control.busy} onClick={()=>void control.send(data,{visitId:v.visitId,
            sessionVersion:v.sessionVersion,action:'ACK_ISSUE',issueId:i.id},'Đã nhận báo cáo.')}>Nhận xử lý</Action>}
        </div>)}
      </section>)}
      {!alertCount&&<p>Đã nhận hết báo cáo.</p>}
    </Sheet>}
    {drawer==='gaps'&&<Sheet title="Khoảng có thể xếp" dismiss={()=>open(null)}>
      <DispatchGaps data={data} openings={openings} room={room}/>
    </Sheet>}
    {drawer==='guide'&&<Sheet title="Giao hướng dẫn" dismiss={()=>open(null)} busy={control.busy}>
      {active&&firstGuide?<GuideAssignment key={active.visitId} quick board={data} visit={active} viewer={viewer}
        caption={caption(active.visitId)} control={control} done={()=>open(null)}/>:
        <p role="alert">Lượt hoặc quyền đã thay đổi. Kiểm tra lại hàng chờ.</p>}
    </Sheet>}
    {drawer==='visit'&&<Sheet title={active?caption(selection):'Lượt đã thay đổi'} dismiss={()=>open(null)} busy={control.busy}>
      {!active?<p>Kiểm tra lại danh sách hiện tại.</p>:<>
        <div className={s.line}><strong>{[location(current?.bed??active.bed),next(active,data)].filter(Boolean).join(' · ')}</strong>
          {can(data,'READ_DETAIL')&&<PatientSummaryPanel visitId={active.visitId} code={byId.get(active.visitId)?.patientCode??''}/>}
        </div>
        {plan&&<TimeBudget plan={plan} visit={active.visitId}/>}
        <CourseOverrun key={active.visitId+'/'+active.overrun?.courseVersion} visit={active} data={data}
          control={control} caption={caption(active.visitId)}/>
        {categoryNotice&&<p className={s.info}>{categoryNotice.status==='DUE'?
          'Nhắc bác sĩ rà nhóm bệnh · Ngày '+categoryNotice.day:'Bác sĩ cần đối chiếu mốc nhóm bệnh.'}</p>}
        {active.reviewStatus&&<p className={s.info}>{active.reviewStatus.status==='DECLINED'?'Bác sĩ không phê duyệt':
          active.reviewStatus.status==='READY'?'Đã duyệt · Chờ ký chỉ định':'Chờ xử lý duyệt chuyên môn'}</p>}
        {active.reviewStatus?.status==='DECLINED'&&active.state==='PENDING_ORDER_DETAILS'&&can(data,'DEFER')&&
          <button disabled={control.busy} onClick={()=>{
            const review=active.reviewStatus!
            ask({title:'Xác nhận người bệnh đã ra về?',message:caption(active.visitId)+' · Kết thúc lượt này và giữ kết quả khám.',
              action:'Xác nhận đã ra về',run:()=>void control.send(data,{action:'REVIEW_DEPARTURE',visitId:active.visitId,
                visitVersion:active.version,reviewId:review.id,reviewVersion:review.version,confirmed:true},'Đã ghi nhận người bệnh ra về.')})
          }}>Người bệnh đã ra về</button>}
        {(guideEligible||active.guiding||active.guidanceDone)&&can(data,'REFERRAL_TARGETS')&&
          <GuideAssignment key={'guide/'+active.visitId} board={data} visit={active} viewer={viewer}
            caption={caption(active.visitId)} control={control} done={()=>open(null)}/>}
        {active.issues.toReversed().map(i=><IssuePanel key={i.id} data={data} control={control} v={active}
          patient={caption(active.visitId)} issue={i}/>)}
        <VisitInterruption key={'interrupt/'+active.visitId} data={data} visit={active} control={control} patient={caption(active.visitId)}>
        {current&&<span>{time(current.start)} – {time(current.release)} · Dự kiến {Math.ceil((current.release-current.start)/60000)} phút</span>}
        {current&&plan&&<StaffingReason plan={plan} placement={current}/>}
        {active.signedPair&&<p className={s.info}>{current?(hasOverlap(current)?'Kết hợp trong pha máy':'Phương án tuần tự'):'Có chỉ định kết hợp'}</p>}
        {employees.size===1&&<strong>{name(details[0]!.employee)}</strong>}
        {details.toSorted((a,b)=>a.start-b.start).map((p,i)=><div key={'id' in p?p.id:i} className={w.slot}>
          <strong>{p.method} · {phaseName(p)}</strong>
          <small>Kế hoạch · {time('plannedStart' in p?p.plannedStart:p.start)} – {time('plannedEnd' in p?p.plannedEnd:p.end)}{employees.size>1?' · '+name(p.employee):''}</small>
          {'actualStart' in p&&p.actualStart!==null&&<span>Thực tế · {time(p.actualStart)} – {p.actualEnd?time(p.actualEnd):p.status==='PAUSED'?'Tạm dừng':'Đang làm'}
            {p.actualEnd&&p.actualEnd-p.actualStart<p.plannedEnd-p.plannedStart?' · Hoàn tất sớm':''}</span>}
          {'id' in p&&p.status==='IN_PROGRESS'&&active.sessionStatus==='IN_PROGRESS'&&data.mayConfirmForOther&&
            can(data,'PROXY_COMPLETE')&&!(p.kind==='MACHINE_RUN'&&active.phases.some(x=>x.kind==='DIRECT'&&['IN_PROGRESS','PAUSED'].includes(x.status)))&&
            <div><button disabled={control.busy} aria-label={'Ghi thay '+p.method+' · '+phaseName(p)}
              onClick={()=>chooseProxy(p.id)}>Ghi thay</button></div>}
        </div>)}
        {tail>0&&<small>Đệm cuối lượt · {tail} phút</small>}
        </VisitInterruption>
        {proxyStep&&data.mayConfirmForOther&&can(data,'PROXY_COMPLETE')&&
          <ProxyCompletion key={active.visitId+'/'+proxyStep} data={data} visit={active} stepId={proxyStep}
            viewer={viewer} recorder={recorder} caption={caption(active.visitId)} location={location(active.bed)}
            control={control} close={()=>chooseProxy(null)}/>}
      </>}
    </Sheet>}
    {modal}
  </>
}
