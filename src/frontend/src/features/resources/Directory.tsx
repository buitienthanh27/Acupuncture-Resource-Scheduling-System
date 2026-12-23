import {useState} from 'react'
import {access} from './administration'
import {writeIntent} from './api'
import {useConfirmation} from '../Confirmation'
import type {ConditionCatalog,Group} from './Conditions'
import {Feedback,matchText,Panel} from './Panel'
import {sameVersion,type Controls} from './useAdministration'
import s from './Resources.module.css'
import c from './Conditions.module.css'

export type Disease=Group & {groupId:string}
export type Room=Omit<Group,'active'> & {stations:number}
interface Props {ui:Controls;data:ConditionCatalog}
type Target={group:Group;row?:Disease;remember(code:string):void}|{row?:Room}

export function DeleteEntry({ui,data,entity,row,blocked}:Props&{
  entity:'room'|'group'|'detail';row:Group|Room;blocked?:string
}){
  const confirm=useConfirmation()
  const title=entity==='group'?'nhóm':entity==='room'?'phòng':'bệnh'
  return <>
    <button className={c.remove} disabled={ui.busy||!!blocked} title={blocked||undefined}
      aria-label={'Xóa '+title+' '+row.name} onClick={()=>confirm.ask({
        title:'Xóa '+title+' '+row.name+'?',message:row.code+' · Xóa vĩnh viễn mục này trong bộ dữ liệu thử.',
        danger:true,action:'Xóa dữ liệu thử',run:()=>ui.submit(writeIntent(data,'POST','catalog/conditions',
          {kind:'remove',entity,id:row.id,version:row.version},'Xóa '+title+' thử '+row.code))
      })}>Xóa</button>
    {confirm.modal}
  </>
}

function EntryEditor({ui,data,close,target}:Props&{target:Target;close():void}){
  const [source]=useState(data)
  const {row}=target
  const disease='group' in target
  const [code,setCode]=useState(row?.code??'')
  const [name,setName]=useState(row?.name??'')
  const [notes,setNotes]=useState(row?.notes??'')
  const [groupId,select]=useState(disease?target.group.id:'')
  const [active,activate]=useState(row&&'active' in row?row.active:true)
  const label=disease?'bệnh chi tiết':'phòng'
  const title=(row?'Sửa ':'Thêm ')+label
  const stale=!sameVersion(source,data)
  const conflict=(disease?source.details:source.rooms).some(o=>o.id!==row?.id&&(o.code===code||
    'groupId' in o&&o.groupId===groupId&&o.name.toLowerCase()===name.trim().toLowerCase()))
  function commit(reason:string){
    const base=row?{id:row.id,version:row.version,name,notes}:{code,name,notes}
    const change=disease?{...base,kind:row?'editDetail':'detail',groupId,...(row?{active}:{})}:
      {...base,kind:row?'editRoom':'room'}
    if(disease)target.remember(source.groups.find(g=>g.id===groupId)!.code)
    ui.submit(writeIntent(source,'POST','catalog/conditions',change,reason||title))
  }
  return <Panel title={title} subtitle={row?.code??(disease?'Danh mục bệnh':'Nguồn lực')} ui={ui} close={close}
    action={row?'Lưu thay đổi':title} commit={commit} optionalReason
    invalid={stale||conflict||!name.trim()||(!row&&!/^[A-Z0-9_-]{1,32}$/.test(code))}>
    {stale&&<p role="alert">Dữ liệu đã thay đổi. Mở lại để xem phiên bản hiện tại.</p>}
    {disease&&<label className={s.field}>Nhóm bệnh<select value={groupId} onChange={e=>select(e.target.value)}>
      {source.groups.filter(g=>g.active).map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select></label>}
    <label className={s.field}>Mã {label}<input value={code} maxLength={32} required readOnly={!!row}
      onChange={e=>setCode(e.target.value.trim().toUpperCase())}/></label>
    {!row&&<small>Dùng chữ A–Z, số, gạch ngang hoặc gạch dưới.</small>}
    <label className={s.field}>Tên {label}<input required maxLength={128} value={name} onChange={e=>setName(e.target.value)}/></label>
    {conflict&&<p role="alert">{disease?'Mã đã có hoặc tên bệnh trùng trong nhóm.':'Mã phòng đã có.'}</p>}
    <label className={s.field}>Ghi chú<textarea maxLength={1000} value={notes} onChange={e=>setNotes(e.target.value)}/></label>
    {disease&&row&&<label className={s.field}>Trạng thái<select value={active?'active':'inactive'} onChange={e=>activate(e.target.value==='active')}>
      <option value="active">Đang dùng</option><option value="inactive">Ngừng dùng</option>
    </select></label>}
  </Panel>
}

export function Details({ui,data,group,remember}:Props&{group:Group;remember(code:string):void}){
  const [editing,edit]=useState<Target>()
  const rows=data.details.filter(r=>r.groupId===group.id)
  const manage=access(ui.user).manage
  return <>
    <div className={c.header}><h3>Bệnh chi tiết · {rows.length}</h3>
      {manage&&group.active&&<button onClick={()=>edit({group,remember})}>Thêm bệnh chi tiết</button>}</div>
    {!rows.length&&<p>Chưa có bệnh chi tiết.</p>}
    {rows.map(r=><div className={c.entry} key={r.id}>
      <div><strong>{r.name}</strong><small>{r.code}{!r.active?' · Đã ngừng':''}</small>{r.notes&&<p>{r.notes}</p>}</div>
      {manage&&<div className={c.actions}>
        {group.active&&<button onClick={()=>edit({group,row:r,remember})} aria-label={'Sửa bệnh '+r.name}>Sửa</button>}
        {data.disposable&&<DeleteEntry data={data} ui={ui} entity="detail" row={r}/>}</div>}
    </div>)}
    {editing&&<EntryEditor data={data} ui={ui} target={editing} close={()=>edit(undefined)}/>}
  </>
}

export function Rooms({ui,data}:Props){
  const [query,search]=useState('')
  const [editing,edit]=useState<Target>()
  const rows=data.rooms.filter(r=>matchText(r.name+' '+r.code,query))
  const manage=access(ui.user).manage
  return <main className={s.main+' '+c.page}>
    <div className={s.heading}><h1>Phòng</h1>
      {manage&&<button className={s.primary} onClick={()=>edit({})}>Thêm phòng</button>}</div>
    {!editing&&<Feedback ui={ui}/>}
    <input type="search" value={query} onChange={e=>search(e.target.value)} aria-label="Tìm phòng" placeholder="Tìm theo mã hoặc tên phòng"/>
    <section aria-label="Danh sách phòng" className={c.rooms}>
      {rows.map(r=><div key={r.id} className={c.entry}>
        <div><strong>{r.name}</strong><small>{r.code} · {r.stations} trạm</small>{r.notes&&<p>{r.notes}</p>}</div>
        {manage&&<div className={c.actions}>
          <button aria-label={'Sửa phòng '+r.name} onClick={()=>edit({row:r})}>Sửa</button>
          {data.disposable&&<DeleteEntry ui={ui} data={data} entity="room" row={r}
            blocked={r.stations?'Còn trạm liên kết với phòng.':''}/>}
        </div>}
      </div>)}
      {!rows.length&&<p>{query?'Không có phòng phù hợp.':'Chưa có phòng.'}</p>}
    </section>
    {editing&&<EntryEditor ui={ui} data={data} target={editing} close={()=>edit(undefined)}/>}
  </main>
}
