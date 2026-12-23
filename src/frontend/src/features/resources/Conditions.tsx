import {useLayoutEffect,useRef,useState} from 'react'
import {PhaseRules,type PhaseRule} from './PhaseRules'
import {access} from './administration'
import {writeIntent,type Version} from './api'
import type {Revision} from './catalog'
import {Feedback,format,matchText,Panel} from './Panel'
import {sameVersion,type Controls} from './useAdministration'
import {Icon} from './Art'
import {Details,DeleteEntry,type Disease,type Room} from './Directory'
import s from './Resources.module.css'
import c from './Conditions.module.css'

export interface Group {id:string;version:number;code:string;name:string;notes:string;active:boolean}
interface Template {
  id:string;groupId:string;version:number;fields:string[];notes:string;sessions:number|null
  procedures:string[];diagnoses:string[];startedAt:string;endedAt:string|null
}
export interface ConditionCatalog extends Version {
  groups:Group[];templates:Template[];procedures:Revision<'procedures'>[]
  details:Disease[];rooms:Room[];disposable:boolean
  rules:PhaseRule[];policy:Revision<'policies'>|null
  diagnoses:Revision<'diagnosis-codes'>[];packages:Revision<'packages'>[]
}
type Props={ui:Controls;data:ConditionCatalog;remember(code:string):void}
type Mode='group'|'update'|'status'|'publish'|'withdraw'|'history'
type Selection={mode:Mode;source:ConditionCatalog;group?:Group}
const lookup=(items:Revision<'diagnosis-codes'|'procedures'>[],id:string)=>{
  const a=items.find(x=>x.id===id)
  return a?a.data.name+(a.status==='ACTIVE'?'':' (bản cũ)'):'Cần đối chiếu'
}

function TemplateSummary({value,data}:{value:Template;data:ConditionCatalog}){
  return <div className={c.summary}>
    <p><b>Phiên bản {value.version}</b> · {format.format(new Date(value.startedAt))}
      {value.endedAt?' – '+format.format(new Date(value.endedAt)):' · Đang áp dụng'}</p>
    <ol>{value.procedures.map(id=><li key={id}>{lookup(data.procedures,id)}</li>)}</ol>
    {value.sessions!==null&&<p>{value.sessions} buổi dự kiến</p>}
    {value.diagnoses.map((id,n)=><p key={id}>{n?'Mã kèm':'Mã chính'} gợi ý · {lookup(data.diagnoses,id)}</p>)}
    {!!value.fields.length&&<p>Mục ghi nhận · {value.fields.join(', ')}</p>}
    {value.notes&&<p>{value.notes}</p>}
  </div>
}

function TemplateChoices({label,rows,ids,set}:{label:string;rows:Revision<'procedures'|'diagnosis-codes'>[]
  ids:string[];set:(next:string[])=>void}){
  return <div className={s.field}>
    <label>{label}<select aria-label={label} value="" onChange={e=>set([...ids,e.target.value])}>
      <option disabled value="">Chọn để thêm</option>
      {rows.filter(r=>r.status==='ACTIVE'&&!ids.includes(r.id)).map(r=>
        <option key={r.id} value={r.id}>{r.code} · {r.data.name}</option>)}
    </select></label>
    {ids.map((id,n)=><div key={id} className={c.choice}><span>{n+1}. {lookup(rows,id)}</span>
      {n>0&&<button type="button" data-edit aria-label={'Đưa lên '+lookup(rows,id)}
        onClick={()=>{const next=ids.filter(x=>x!==id);next.splice(n-1,0,id);set(next)}}>↑</button>}
      <button type="button" data-edit aria-label={'Bỏ '+lookup(rows,id)} onClick={()=>set(ids.filter(x=>x!==id))}>Bỏ</button>
    </div>)}
  </div>
}

function Edit({ui,data,selection,close,remember}:Props&{selection:Selection;close():void}){
  const {mode,source,group}=selection
  const history=source.templates.filter(t=>t.groupId===group?.id)
  const current=history.find(t=>!t.endedAt)
  const [code,setCode]=useState(group?.code??'')
  const [name,setName]=useState(group?.name??'')
  const [notes,setNotes]=useState(group?.notes??'')
  const [description,describe]=useState(current?.notes??'')
  const [fields,setFields]=useState(current?.fields.join('\n')??'')
  const [sessions,count]=useState(current?.sessions?.toString()??'')
  const [procedures,choose]=useState(current?.procedures??[])
  const [diagnoses,codes]=useState(current?.diagnoses??[])
  const editing=mode==='group'||mode==='update'
  const conflict=source.groups.some(x=>x.id!==group?.id && (x.code===code||x.name.toLowerCase()===name.trim().toLowerCase()))
  const inactive=procedures.some(id=>!source.procedures.some(p=>p.id===id&&p.status==='ACTIVE'))||
    diagnoses.some(id=>!source.diagnoses.some(p=>p.id===id&&p.status==='ACTIVE'))
  const labels=fields.split('\n').map(x=>x.trim()).filter(Boolean)
  const repeated=new Set(labels.map(x=>x.toLowerCase())).size!==labels.length
  const invalid=editing?conflict||!name.trim()||!/^[A-Z0-9_-]{1,32}$/.test(code):
    mode==='publish'&&(!procedures.length||inactive||repeated||labels.some(x=>x.length>128)||
      !!sessions&&(!Number.isSafeInteger(Number(sessions))||Number(sessions)<1))
  const titles={group:'Thêm nhóm bệnh',update:'Sửa nhóm bệnh',publish:current?'Sửa mẫu liệu trình':'Tạo mẫu liệu trình',
    withdraw:'Ngừng áp dụng mẫu',history:'Lịch sử mẫu',status:group?.active?'Ngừng dùng nhóm':'Dùng lại nhóm'}
  const target={id:group?.id,version:group?.version}
  const action=mode==='publish'?'Lưu phiên bản':mode==='update'?'Lưu thay đổi':titles[mode]
  function commit(reason:string){
    const change=mode==='group'?{kind:mode,code,name,notes}:mode==='publish'?
      {kind:mode,...target,template:{fields:labels,sessions:sessions?Number(sessions):null,procedures,diagnoses,notes:description}}:
      mode==='withdraw'?{kind:mode,...target}:{kind:'update',...target,name,notes,active:mode==='status'?!group?.active:group?.active}
    remember(code)
    ui.submit(writeIntent(source,'POST','catalog/conditions',change,reason||titles[mode]))
  }
  const stale=!sameVersion(source,data)
  return <Panel title={titles[mode]} subtitle={group?group.code+' · '+group.name:'Danh mục bệnh'} ui={ui}
    action={mode==='history'?undefined:action} close={close} commit={commit} optionalReason
    invalid={invalid||stale} danger={mode==='withdraw'||mode==='status'&&!!group?.active}>
    {stale&&<p role="alert">Danh mục đã đổi. Đóng và mở lại để xem phiên bản hiện hành.</p>}
    {editing&&<>
      <label className={s.field}>Mã nhóm<input required value={code} maxLength={32} readOnly={!!group}
        onChange={e=>setCode(e.target.value.trim().toUpperCase())}/></label>
      <small>Dùng chữ A–Z, số, gạch ngang hoặc gạch dưới.</small>
      <label className={s.field}>Tên nhóm<input required maxLength={128} value={name} onChange={e=>setName(e.target.value)}/></label>
      {conflict&&<p role="alert">Mã hoặc tên nhóm đã có trong danh mục.</p>}
      <label className={s.field}>Ghi chú<textarea maxLength={1000} value={notes} onChange={e=>setNotes(e.target.value)}/></label>
    </>}
    {mode==='status'&&<p>{group?.active?'Ngừng gợi ý nhóm và mẫu hiện hành. Các phiên bản trước được giữ lại.':
      'Nhóm sẽ có thể chọn lại. Mẫu cũ vẫn nằm trong lịch sử.'}</p>}
    {mode==='history'&&history.map(t=><TemplateSummary key={t.id} value={t} data={source}/>)}
    {mode==='withdraw'&&current&&<TemplateSummary value={current} data={source}/>}
    {mode==='publish'&&<>
      <small>Gợi ý cho bác sĩ khi lập chỉ định. Bản đã ký được giữ nguyên.</small>
      {source.packages.length>0&&<label className={s.field}>Thêm nhanh từ gói<select value="" onChange={e=>{
        const pack=source.packages.find(p=>p.id===e.target.value)
        if(!pack)return
        const ids=pack.data.procedureIds.map(id=>source.procedures.find(r=>r.status==='ACTIVE'&&r.procedureId===id)?.id)
        if(ids.every((id):id is string=>!!id))choose([...new Set([...procedures,...ids])])
        if(!sessions&&pack.data.defaultSessions)count(String(pack.data.defaultSessions))
      }}><option value="" disabled>Chọn gói</option>{source.packages.map(p=><option key={p.id} value={p.id}
        disabled={!p.data.procedureIds.every(id=>source.procedures.some(x=>x.status==='ACTIVE'&&x.procedureId===id))}>{p.data.name}</option>)}</select></label>}
      <TemplateChoices label="Thủ thuật theo thứ tự" rows={source.procedures} ids={procedures} set={choose}/>
      {!procedures.length&&<small>Chọn ít nhất một thủ thuật đang áp dụng.</small>}
      <label className={s.field}>Số buổi dự kiến<input type="number" min="1" value={sessions} onChange={e=>count(e.target.value)}/></label>
      <TemplateChoices label="Mã bệnh gợi ý" rows={source.diagnoses} ids={diagnoses} set={codes}/>
      <small>Mã đầu tiên là gợi ý chính. Các mã sau là gợi ý kèm.</small>
      {inactive&&<p role="alert">Đổi các mục đã ngừng hoặc có phiên bản mới trước khi lưu.</p>}
      <label className={s.field}>Mục ghi nhận, mỗi dòng một mục<textarea value={fields} onChange={e=>setFields(e.target.value)}/></label>
      {(repeated||labels.some(x=>x.length>128))&&<p role="alert">Mỗi mục tối đa 128 ký tự và không trùng tên.</p>}
      <label className={s.field}>Ghi chú cho bác sĩ<textarea maxLength={1000} value={description} onChange={e=>describe(e.target.value)}/></label>
    </>}
  </Panel>
}

export function Conditions({ui,data,lastGroup,remember}:Props&{lastGroup:string}){
  const [query,search]=useState('')
  const [selected,select]=useState(()=>data.groups.find(g=>g.code===lastGroup)?.id??'')
  const [selection,edit]=useState<Selection>()
  const manage=access(ui.user).manage
  const rows=data.groups.filter(g=>matchText(g.code+' '+g.name,query)||
    data.details.some(d=>d.groupId===g.id&&matchText(d.code+' '+d.name,query)))
  const group=rows.find(g=>g.id===selected)??rows[0]
  const selectedRow=useRef<HTMLButtonElement>(null)
  useLayoutEffect(()=>{
    const item=selectedRow.current
    const list=item?.parentElement
    if(!item||!list)return
    function reveal(row:HTMLElement,pane:HTMLElement){
      const r=row.getBoundingClientRect(),p=pane.getBoundingClientRect()
      if(r.bottom>p.bottom)pane.scrollTop+=Math.ceil(r.bottom-p.bottom)
      else if(r.top<p.top)pane.scrollTop-=Math.ceil(p.top-r.top)
    }
    reveal(item,list)
    const observer=new ResizeObserver(()=>reveal(item,list))
    observer.observe(list)
    return ()=>observer.disconnect()
  },[group?.id,query])
  const history=data.templates.filter(t=>t.groupId===group?.id)
  const current=history.find(t=>!t.endedAt)
  function open(mode:Mode){edit({mode,source:data,...(group&&mode!=='group'?{group}:{})})}
  return <>
    <main className={s.main+' '+c.page}>
      <div className={s.heading}><h1>Bệnh và mẫu liệu trình</h1>
        {manage&&<button className={s.primary} onClick={()=>open('group')}><Icon name="plus"/>Thêm nhóm bệnh</button>}</div>
      {!selection&&<Feedback ui={ui}/>}
      <div className={c.panes}>
        <section aria-label="Nhóm bệnh">
          <label className={c.search}>Nhóm bệnh · {rows.length}
            <input type="search" placeholder="Tìm nhóm hoặc bệnh" value={query} onChange={e=>search(e.target.value)}/></label>
          <div className={c.list}>{rows.map(g=><button key={g.id} ref={group?.id===g.id?selectedRow:null} aria-pressed={group?.id===g.id}
            onClick={()=>select(g.id)}><strong>{g.name}</strong><small>{g.code} · {data.details.filter(d=>d.groupId===g.id).length} bệnh{!g.active?' · Đã ngừng':''}</small></button>)}
            {!rows.length&&<p>{query?'Không có nhóm phù hợp.':'Chưa có nhóm bệnh.'}</p>}</div>
        </section>
        <section aria-label="Chi tiết nhóm">{group?<><div className={c.header}>
          <div><small>{group.code}{!group.active?' · Đã ngừng':''}</small><h2>{group.name}</h2></div>
          {manage&&<div className={c.actions}>
            <button onClick={()=>open('update')}>Sửa nhóm</button>
            {data.disposable&&<DeleteEntry entity="group" row={group} ui={ui} data={data}
              blocked={history.length||data.rules.some(r=>r.groupId===group.id)?'Nhóm đã có lịch sử duyệt. Hãy ngừng dùng để giữ lịch sử.':
                data.details.some(d=>d.groupId===group.id)?'Xóa hoặc chuyển các bệnh chi tiết trước khi xóa nhóm.':''}/>}

            <button onClick={()=>open('status')}>{group.active?'Ngừng dùng nhóm':'Dùng lại nhóm'}</button>
          </div>}</div>
          {group.notes&&<p>{group.notes}</p>}
          <Details ui={ui} data={data} key={group.id} group={group} remember={remember}/>
          <PhaseRules key={'rules-'+group.id} ui={ui} data={data} group={group} remember={remember}/>
          <div className={c.header}><h3>Mẫu liệu trình</h3>
            <div className={c.actions}>{history.length>0&&<button onClick={()=>open('history')}>Lịch sử mẫu</button>}
              {manage&&current&&<button onClick={()=>open('withdraw')}>Ngừng mẫu</button>}
              {manage&&group.active&&<button onClick={()=>open('publish')}>{current?'Sửa mẫu':'Tạo mẫu'}</button>}</div></div>
          {current?<TemplateSummary value={current} data={data}/>:<p>Chưa có mẫu đang áp dụng.</p>}
        </>:<p>{query?'Thử tìm bằng tên hoặc mã khác.':'Thêm nhóm bệnh trước khi tạo mẫu liệu trình.'}</p>}</section>
      </div>
    </main>
    {selection&&<Edit remember={remember} selection={selection} data={data} ui={ui} close={()=>edit(undefined)}/>}
  </>
}
