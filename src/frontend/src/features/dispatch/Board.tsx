import {useState} from 'react'
import {Link} from 'react-router'
import {TopBar} from '../resources/Navigation'
import {Equipment,Icon} from '../resources/Art'
import {type Bed,type Session,management,usage,mounted} from '../resources/resources'
import {matchText} from '../resources/Panel'
import {clock,hour,waiting} from '../intake/desk'
import base from '../resources/Resources.module.css'
import {alertDue,bedName,issue,methods,minutes,modeName,person,reasons,timed,titleOf,who,working,type Patient} from './dispatch'
import {Workspace,Note} from './Workspace'
import {type BoardUI,useBoard} from './useBoard'
import {BoardPanels} from './Panels'
import {CapacityStrip} from './Capacity'
import s from './Board.module.css'

export function DispatchPage(){
  return <Workspace>{(user,expire)=><Board user={user} expire={expire}/>}</Workspace>
}
function Board({user,expire}:{user:Session;expire:()=>void}){
  const ui=useBoard(user,expire)
  const b=ui.board
  return <div className={base.shell}>
    <TopBar board user={user} readOnly={!ui.access.lead} busy={ui.busy||ui.loading} refresh={ui.reload}/>
    {b?<BoardBody ui={{...ui,board:b}}/>:
      <main className={s.empty} role="status"><Icon name={ui.error?'alert':'time'}/>
        <h2>{ui.error||'Đang đọc bảng điều phối…'}</h2>
        {!ui.loading&&<div className={s.row}><Link to="/intake">Về tiếp nhận</Link>
          <button onClick={ui.reload}>Tải lại bảng</button></div>}</main>}
  </div>
}
const tabNames=['Chờ giường','Chờ khám','Tạm vắng']
function BoardBody({ui}:{ui:BoardUI}){
  const {board:b,access,now,open,evalResult:r}=ui
  const [list,toggle]=useState(false)
  const [query,search]=useState('')
  const [tab,change]=useState(0)
  const groups=[b.visits.filter(v=>v.state==='QUEUED_FOR_BED'),
    b.visits.filter(v=>['WAITING_INITIAL_EXAM','IN_INITIAL_EXAM','PENDING_EXTERNAL','PENDING_ORDER_DETAILS'].includes(v.state)),
    b.visits.filter(v=>v.state==='TEMPORARILY_ABSENT')]
  const group=groups[tab]!
  const visible=group.filter(v=>matchText(titleOf(v)+' '+methods(v),query))
  const v=visible.find(x=>x.id===ui.selected)
  const beds=b.beds.filter(x=>x.kind==='TREATMENT_BED')
  const desks=b.beds.filter(x=>x.kind==='EXAM_DESK')
  const zones=[...new Set(beds.map(x=>x.zone))]
  const onDuty=b.employees.filter(working)
  const accepting=b.accepting&&now<b.cutoff
  const plan=r?.schedule.find(p=>p.visit===v?.id)
  const primary=plan?.parts.find(x=>x.kind==='DIRECT'||x.kind==='SETUP_DIRECT')
  const immediate=!!plan&&plan.start===r?.asOf
  const count=immediate&&b.mode==='RECOMMEND_ONLY'?r?.proposal?.schedule.length??0:0
  const disabled=ui.stale||ui.busy||ui.loading
  return <main className={s.page}>
    <div className={s.title}>
      <div><h1>Điều phối điều trị</h1><p>{hour(b.start)} – {hour(b.shiftEnd)} · {b.extended?'Gia hạn đến':'Ngừng nhận'} {hour(b.cutoff)}</p></div>
      <div className={s.clock}><strong>{clock(now)}</strong><small data-warn={!accepting}>
        {accepting?'Đang nhận bệnh':b.gate==='PAUSED'?'Tạm ngừng nhận':'Đã hết giờ nhận'}</small></div>
      <div className={s.tools}>
        {access.lead?<button disabled={ui.loading} onClick={()=>open('settings')}><Icon name="swap"/>{modeName(b.mode)}<small> · Tùy chỉnh</small></button>:
          <span>{modeName(b.mode)}</span>}
        <button disabled={ui.loading} onClick={()=>open('staff')}>Nhân viên {onDuty.length}/{b.employees.length}</button>
        <Link to="/intake"><Icon name="plus"/>Tiếp nhận</Link>
      </div>
    </div>
    {b.autoResumeRequired&&<Note warn>Tự động tạm dừng sau sự cố. Các giữ chỗ được bảo toàn.
      {access.lead&&<button disabled={ui.loading} onClick={()=>open('resume')}>Xem lại phân công</button>}</Note>}
    {ui.error&&!ui.panel?<Note warn>{ui.error} <button onClick={ui.reload}>Tính lại</button></Note>:
      ui.notice&&<Note>{ui.notice}</Note>}
    {access.lead&&<CapacityStrip ui={ui}/>}
    <div className={s.content}>
      <section className={s.queue}>
        <div className={s.between}><h2>Hàng chờ</h2><small>Cập nhật {clock(b.asOf)}</small></div>
        <div className={s.tabs}>{groups.map((g,i)=><button key={i} aria-pressed={tab===i}
          onClick={()=>{change(i);search('');ui.pick(g[0]?.id??'')}}>{tabNames[i]} <b>{g.length}</b></button>)}</div>
        <label className={s.search}><Icon name="search"/><input type="search" aria-label="Tìm trong hàng chờ"
          value={query} placeholder="Tìm tên, mã hoặc thủ thuật" onChange={e=>search(e.target.value)}/></label>
        <div className={s.overflow}>{visible.map(x=><QueueRow key={x.id} v={x} ui={ui} index={group.indexOf(x)+1}/>)}
          {!visible.length&&<div className={s.empty}>{query?'Không tìm thấy lượt phù hợp':'Chưa có lượt trong nhóm này'}</div>}</div>
        {v&&<div className={s.qfoot}>
          {access.presence&&tab===0&&<button disabled={disabled} onClick={()=>open('wait')}><Icon name="time"/>Đặt chờ</button>}
          <Link to="/intake">Mở quầy tiếp nhận <Icon name="arrow"/></Link></div>}
      </section>
      <section className={s.clinic}>
        <div className={s.between}><h2>Sơ đồ phòng điều trị</h2>
          <div className={s.row}><small>{beds.length} giường · {desks.length} bàn khám</small>
            <button aria-label="Sơ đồ" aria-pressed={!list} onClick={()=>toggle(false)}><Icon name="grid"/></button>
            <button aria-label="Danh sách" aria-pressed={list} onClick={()=>toggle(true)}><Icon name="list"/></button></div></div>
        <div className={s.map} data-list={list}>
          {zones.map(zone=><div key={zone} className={s.zone}>
            <h3>{zone&&zone!=='MAIN'?zone:'Khu điều trị'}</h3><div>{beds.filter(x=>x.zone===zone).map(bed=>
              <Station key={bed.id} bed={bed} ui={ui} highlight={!!immediate&&bed.id===plan?.bed}/>)}</div></div>)}
          {!beds.length&&<p>Chưa có giường điều trị. <Link to="/resources">Xem nguồn lực</Link></p>}
          {desks.map(x=><Station key={x.id} bed={x} ui={ui} highlight={false}/>)}
        </div>
        {access.lead&&<div className={s.proposal}>
          <div>{ui.evaluating?<strong>Đang tìm phương án…</strong>:<>
            <strong>{v?titleOf(v):'Chọn một lượt trong hàng chờ'}</strong>
            {plan?<p>{!immediate&&'Dự kiến sau · '}{bedName(b,plan.bed)} · {primary&&who(b,primary.employee)} · {hour(plan.start)} – {hour(plan.release)} · {minutes(plan.release-plan.start)}</p>:
              v&&<p>{reasons[r?.skipped.find(x=>x.visit===v.id)?.reason??'']??issue(v)}</p>}
            {r?.termination==='NO_FEASIBLE_PLAN_WITHIN_BUDGET'&&<small data-warn>Hết thời gian tìm kiếm. Hãy tính lại.</small>}
            {timed(r?.termination)&&<small>Phương án tốt nhất đã kiểm tra · Đã chạm giới hạn</small>}</>}</div>
          {ui.evaluating?<button onClick={ui.cancelEvaluate}>Hủy tính</button>:<div className={s.row}>
            {v&&tab===0&&<button disabled={disabled||v.guard!=='ELIGIBLE'||(v.waitUntil??0)>now}
              onClick={()=>open('manual')}>Xếp tay</button>}
            {count>0?<button className={base.primary} disabled={disabled} onClick={()=>open('recommend')}>
              Xem và duyệt {count} lượt</button>:<button disabled={disabled} onClick={ui.reload}>Tính lại</button>}
          </div>}
        </div>}
      </section>
    </div>
    {ui.panel&&<BoardPanels key={ui.panel} ui={ui}/>}
  </main>
}

function QueueRow({v,ui,index}:{v:Patient;ui:BoardUI;index:number}){
  const {board:b,now}=ui
  const alert=alertDue(b,v,now)
  const plan=ui.evalResult?.schedule.find(p=>p.visit===v.id)
  const warning=v.waitUntil?(v.waitUntil>now?'Xét lại lúc '+hour(v.waitUntil):'Đến hạn xét lại'):null
  return <button className={s.entry} onClick={()=>ui.pick(v.id)} aria-pressed={ui.selected===v.id}>
    <span>{String(index).padStart(2,'0')}</span>
    <div><div className={s.between}><strong>{v.name}</strong><small data-warn={alert}>{waiting(v.queued,now)}</small></div>
      <p>{v.code} · Đến {hour(v.arrived)} · {v.completed}/{v.total??'—'} buổi</p><p>{methods(v)}</p>
      {alert&&<small data-warn>Chờ lâu · Đã bị vượt {v.bypasses} lượt</small>}
      {warning&&<small data-warn>{warning}</small>}
      {plan&&<small className={s.good}>{plan.start===ui.evalResult?.asOf?'Đề xuất':'Dự kiến sau'} {bedName(b,plan.bed)} · {hour(plan.start)}</small>}</div>
  </button>
}
function Station({bed,ui,highlight}:{bed:Bed;ui:BoardUI;highlight:boolean}){
  const {board:b,now}=ui
  const a=b.active.find(x=>x.bed===bed.id)
  const exam=bed.kind==='EXAM_DESK'
  const v=a?person(b,a.visit):exam?b.visits.find(x=>x.examDesk===bed.id&&x.state==='IN_INITIAL_EXAM'):undefined
  const machine=mounted(b,bed)
  const due=a?.status==='IN_PROGRESS'?a.finish:v?.due
  const late=!!due&&now>=due
  const label=bed.admin!=='ACTIVE'?management[bed.admin]:exam&&v?'Đang khám':usage[bed.state]
  return <button disabled={ui.loading} className={s.station} data-active={highlight} data-exam={exam} data-status={bed.admin!=='ACTIVE'?'OFF':bed.state}
    onClick={()=>{ui.selectBed(bed.id);ui.open('bed')}}>
    <Equipment bed={bed} machine={!!machine}/><div>
      <div className={s.between}><strong>{bed.code}</strong>
        <small data-warn={late||a?.review||bed.admin!=='ACTIVE'}>{a?.review?'Xét lại lịch':late?'Cần xử lý':highlight?'Đề xuất':label}</small></div>
      <p>{v?titleOf(v):exam?bed.name:machine?machine.code+(machine.admin!=='ACTIVE'?' · '+management[machine.admin]:''):'Không gắn máy'}</p>
      <small>{a?who(b,a.primary):v?.examiner?who(b,v.examiner):exam?'Khám đầu':highlight?'Sẵn sàng · chọn xem':bed.name}
        {due?' · '+(late?'Quá ':'Còn ')+minutes(Math.abs(due-now)):a?' · '+hour(a.start):''}</small>
    </div>
  </button>
}
