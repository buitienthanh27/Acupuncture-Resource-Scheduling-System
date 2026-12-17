import { useEffect, useId, useRef, useState } from 'react'
import {read,session,ApiError} from '../resources/api'
import { Icon } from '../resources/Art'
import { Summary } from '../resources/Panel'
import b from '../resources/Resources.module.css'
import { badge,clock,date,gateState,hour,localDay,progress,rights,states,type Choice,
  type Person,type Preview,messages } from './desk'
import { Reason,Commit,type Props } from './Controls'
import { VisitPanel } from './VisitPanel'
import s from './Intake.module.css'

export function IntakePanel({choice,...props}:Props & {choice:Choice}){
  const {ui}=props
  const panel=useRef<HTMLDialogElement>(null)
  const label=useId()
  const [dirty,setDirty]=useState(false),[discard,setDiscard]=useState(false)
  const [stage,next]=useState(choice)
  const [editing,edit]=useState(false)
  const p='person' in stage?stage.person:null
  const v='visit' in stage?stage.visit:null
  const title=editing?'Chỉnh sửa hồ sơ':stage.kind==='profile'?'Hồ sơ bệnh nhân':stage.kind==='arrive'?'Xác nhận có mặt':
    stage.kind==='new'?'Thêm bệnh nhân':stage.kind==='csv'?'Nhập hồ sơ từ CSV':stage.kind==='course'?'Liệu trình hiện tại':
    v?states[v.state]:'Cửa nhận theo ca'
  const leave=()=>{if(!ui.busy){if(dirty) setDiscard(true);else ui.close()}}
  useEffect(()=>{
    const node=panel.current!,prior=document.activeElement as HTMLElement|null
    if(node.showModal) node.showModal()
    else node.setAttribute('open','')
    return ()=>{node.close?.();prior?.focus({preventScroll:true})}
  },[])
  useEffect(()=>{
    const node=panel.current!
    node.querySelector<HTMLElement>('[data-first]')?.focus()
    node.querySelector('section')?.scrollTo?.(0,0)
  },[stage,editing])
  return <dialog ref={panel} className={s.panel} aria-labelledby={label} data-wide={stage.kind==='csv'}
    onCancel={e=>{e.preventDefault();if(discard)setDiscard(false);else leave()}}>
    <div className={b.panelHead}><div><h2 id={label}>{title}</h2>
      {(p||v)&&<small>{(p??v)!.internalCode} · {(p??v)!.displayName}</small>}</div>
      <button type="button" disabled={ui.busy||discard} aria-label="Đóng ngăn" onClick={leave}><Icon name="close"/></button></div>
    {discard&&<div className={b.warning} role="alert"><strong>Chưa lưu thay đổi</strong>
      <button onClick={()=>setDiscard(false)}>Tiếp tục nhập</button><button onClick={ui.close}>Bỏ thay đổi</button></div>}
    {ui.error&&<div className={b.warning} role="alert">{ui.error}
      {ui.blocked&&<button onClick={ui.reload}>Đóng và tải lại</button>}</div>}
    <div inert={discard||ui.busy} className={s.content} onChange={()=>setDirty(true)}>
      {stage.kind==='new'||editing?<RecordForm {...props} person={p}/>:
       stage.kind==='gate'?<Gate {...props}/>:stage.kind==='csv'?<ImportCsv {...props}/>:v?<VisitPanel {...props} visit={v}/>:
       p&&<Profile {...props} person={p} stage={stage.kind} next={next} edit={()=>edit(true)}/>}
    </div>
    <footer><button disabled={ui.busy||discard} type="button" onClick={leave}>Đóng</button>
      <small>{ui.busy?'Đang xử lý…':dirty?'Có thay đổi chưa lưu':''}</small></footer>
  </dialog>
}

function Profile({person:p,ui,user,data,stage,next,edit}:Props & {person:Person;stage:string;next(c:Choice):void;edit():void}){
  const [external,set]=useState(false)
  const [reason,why]=useState('')
  const role=rights(user.roles), gate=gateState(data,ui.now)
  const v=data.queue.find(row=>row.patientId===p.id)
  const c=p.course
  const defer=p.deferred
  const canArrive=role.write&&p.active&&!v&&gate.available
  const close=stage==='course'&&role.clinical&&c?.status==='ACTIVE'&&!v
  return <section>
    <div className={s.identity}><span>{p.internalCode}</span><h2>{p.displayName}</h2>
      <p>{p.birthYear?'Sinh năm '+p.birthYear:'Chưa có năm sinh'} · {p.phoneTail?'•••• '+p.phoneTail:'Chưa có điện thoại'}</p></div>
    <div className={s.info}><Icon name="book"/>{badge(p,v)}</div>
    {p.historyReviewRequired&&<p className={b.warning}>Cần đối chiếu lịch sử trước khi điều trị.</p>}
    <h3>{c?'Liệu trình số '+c.number:'Chưa mở liệu trình'}</h3>
    <Summary rows={[[c?.total?'Đã tính':'Tổng số buổi',progress(p)],['Buổi dự kiến',c?.total?(c.completed+1)+'/'+c.total:'Chưa xác định'],
      ['Lần hoàn tất gần nhất',p.lastAt?date(p.lastAt):'—']]}/>
    {c?.total&&<progress value={Math.min(c.completed,c.total)} max={c.total} aria-label="Tiến độ liệu trình"/>}
    {c?.total && c.completed>=c.total&&<p className={b.warning}>Dự kiến vượt {c.completed+1-c.total} buổi.
      Cần xác nhận riêng cho lượt tiếp theo trước khi xếp giường.</p>}
    {v&&<><p className={b.warning}>Đã có lượt lúc {hour(v.arrivedAt)} · {states[v.state]}. Không tạo lượt trùng.</p>
      <button onClick={()=>next({kind:'visit',visit:v})}>Xem lượt hiện tại<Icon name="arrow"/></button></>}
    {defer&&<p className={s.info}>Đã hẹn lại từ {defer.key}. Lượt mới sẽ liên kết với lượt cũ khi nhận ở ca khác.</p>}
    {stage==='profile'&&<>
      {role.write&&<button onClick={edit}>Chỉnh sửa hồ sơ</button>}
      {c&&<button onClick={()=>next({kind:'course',person:p})}>Xem liệu trình</button>}
      {role.write&&!v&&<button data-first className={b.primary} disabled={!canArrive||defer?.key===data.window?.key}
        onClick={()=>next({kind:'arrive',person:p})}>Tiếp nhận bệnh nhân<Icon name="arrow"/></button>}
      {!gate.available&&<p>{gate.label}. Kiểm tra cửa nhận trước khi tiếp nhận.</p>}
    </>}
    {stage==='course'&&<>{v&&<p>Chưa thể kết thúc khi còn lượt hoạt động.</p>}
      {close&&<form onSubmit={e=>{e.preventDefault();if(reason.trim()) void ui.send({path:'courses/'+c.id+'/close',
        data:{patientId:p.id,courseVersion:c.version},reason,message:'Đã kết thúc liệu trình · '+p.internalCode})}}>
        <p>Giữ nguyên số buổi thực tế và lịch sử đã ghi. Không tự mở liệu trình mới.</p>
        <Reason value={reason} set={why}/><Commit ui={ui} disabled={!reason.trim()}>Xác nhận kết thúc liệu trình</Commit></form>}
    </>}
    {stage==='arrive'&&<form onSubmit={e=>{
      e.preventDefault()
      if(canArrive && data.window) void ui.send({path:'intake/check-in',reason:'Xác nhận người bệnh có mặt tại quầy',
        data:{patientId:p.id,patientVersion:p.version,courseId:c?.id??null,courseVersion:c?.version??null,
          windowKey:data.window.key,present:true,external,...(defer&&{deferredFrom:defer.id})},
        message:p.internalCode+' · '+(external?'Chờ xác minh y lệnh':c?.total?'Chờ bổ sung chỉ định':'Đã ghi nhận có mặt')})
    }}>
      <label className={b.field}>Hướng tiếp nhận<select value={external?'outside':'normal'} onChange={e=>set(e.target.value==='outside')}>
        <option value="normal">{c?.total?'Tái khám cùng liệu trình':'Khám ban đầu hoặc bổ sung chỉ định'}</option>
        <option value="outside">Có y lệnh ngoài</option>
      </select></label>
      <p className={s.info}>{external?'Chờ người có quyền xác minh y lệnh. Chưa giữ bàn hoặc giường.':'Tiếp nhận không tự gán giường hoặc cộng buổi.'}</p>
      <label className={s.tick}><input type="checkbox" required/>Đã đối chiếu hồ sơ và xác nhận bệnh nhân có mặt</label>
      <Commit ui={ui} disabled={!canArrive}>Xác nhận có mặt</Commit>
    </form>}
  </section>
}

function Gate({data,ui,user}:Props){
  const [reason,why]=useState('')
  const [until,change]=useState('')
  const [mode,set]=useState<'gate'|'extend'|'revoke'>('gate')
  const role=rights(user.roles), w=data.window, gate=gateState(data,ui.now)
  if(!w||ui.now>=w.end) return <section><h2>Ngoài giờ tiếp nhận</h2><p>Ca tiếp theo cần được mở thủ công khi đến giờ.</p></section>
  const pause=data.gate==='OPEN'
  const action=mode==='extend'?'Xác nhận gia hạn':mode==='revoke'?'Thu hồi gia hạn':pause?'Tạm ngừng nhận':data.opened?'Mở nhận lại':'Mở nhận bệnh nhân'
  const end=Date.parse(localDay(w.start)+'T'+until+':00+07:00')
  const valid=mode!=='extend'||end>Math.max(w.cutoff,ui.now)&&end<=w.end
  return <section>
    <div className={s.identity}><span>{date(w.start)} · {hour(w.start)} – {hour(w.end)}</span>
      <h2>{gate.label}</h2><p>Giờ máy chủ · {clock(ui.now)}</p></div>
    <Summary rows={[[ 'Ngừng nhận ban đầu',hour(w.cutoff)],['Kết thúc ca',hour(w.end)],['Gia hạn đến',w.until?hour(w.until):'Chưa gia hạn']]}/>
    <p className={s.info}>Ngừng nhận chỉ áp dụng cho lượt mới. Gia hạn giữ nguyên giờ kết thúc ca.</p>
    {role.write&&<form onSubmit={e=>{
      e.preventDefault()
      if(!valid||!reason.trim()) return
      const path=mode==='gate'?'intake/gate':'intake/extensions'+(mode==='revoke'?'/revoke':'')
      void ui.send({method:mode==='gate'?'PATCH':'POST',path,reason,data:{windowKey:w.key,
        ...(mode==='extend'?{until:new Date(end).toISOString()}:mode==='gate'?{gate:pause?'PAUSED':'OPEN'}:{})},
        message:'Đã cập nhật cửa nhận · '+date(w.start)})
    }}>
      <label className={b.field}>Thao tác<select value={mode} onChange={e=>set(e.target.value as typeof mode)}>
        <option value="gate">{pause?'Tạm ngừng nhận':data.opened?'Mở nhận lại':'Mở nhận bệnh nhân'}</option>
        {role.lead&&pause&&<option value="extend">Gia hạn tiếp nhận</option>}
        {role.lead&&w.until&&<option value="revoke">Thu hồi gia hạn</option>}
      </select></label>
      {mode==='extend'&&<><label className={b.field}>Gia hạn đến<input type="time" required value={until} onChange={e=>change(e.target.value)}/></label>
        {until&&!valid&&<p role="alert">Chọn giờ sau {hour(Math.max(w.cutoff,ui.now))} và không quá {hour(w.end)}.</p>}</>}
      <Reason value={reason} set={why}/><Commit ui={ui} disabled={!valid||!reason.trim()}>{action}</Commit>
    </form>}
  </section>
}

interface RecordData {internalCode:string;displayName:string;phone?:string;birthYear?:number;gender?:string;
  externalRefCode?:string;notesOperational?:string;version:number}
function RecordForm({person,ui,user}:Props & {person:Person|null}){
  const [existing,fill]=useState<RecordData>(),[error,set]=useState('')
  const [tail,changeTail]=useState(''),[candidates,show]=useState<Person[]>([])
  useEffect(()=>{
    if(tail.length!==4) return
    let live=true
    const timer=setTimeout(()=>{
      void read<Person[]>('patients?q='+tail).then(async rows=>{
        const latest=await session()
        if(!live) return
        if(latest.id!==user.id||latest.csrfToken!==user.csrfToken) return ui.expire()
        show(rows.filter(r=>r.id!==person?.id&&r.phoneTail===tail))
      }).catch(e=>{if(live&&e instanceof ApiError&&[401,403].includes(e.status)) ui.expire()})
    },250)
    return ()=>{live=false;clearTimeout(timer)}
  },[tail,person?.id,user.id,user.csrfToken,ui.expire])
  useEffect(()=>{
    if(!person) return
    let live=true
    void read<RecordData>('patients/'+person.id).then(async item=>{
      const latest=await session()
      if(!live) return
      if(latest.id!==user.id || latest.csrfToken!==user.csrfToken) return ui.expire()
      if(item.version!==person.version) return set('Hồ sơ đã thay đổi. Hãy tải lại trước khi sửa.')
      fill(item)
    }).catch(e=>{
      if(!live) return
      if(e instanceof ApiError && [401,403].includes(e.status)) ui.expire()
      else set('Chưa tải được hồ sơ.')
    })
    return ()=>{live=false}
  },[person,user.id,user.csrfToken,ui.expire])
  if(person&&!existing) return <section>{error||'Đang tải hồ sơ…'}</section>
  return <section><form autoComplete="off" onSubmit={e=>{
    e.preventDefault()
    const f=new FormData(e.currentTarget)
    const value=(k:string)=>String(f.get(k)??'').trim()||undefined
    const phone=value('phone')
    if(phone&&!/^\+?\d+$/.test(phone.replace(/[ .()-]/g,''))) return set('Vui lòng kiểm tra số điện thoại.')
    const data={internalCode:value('internalCode'),displayName:value('displayName'),gender:value('gender'),
      birthYear:Number(value('birthYear'))||undefined,phone,externalRefCode:value('externalRefCode'),
      notesOperational:value('notesOperational'),expectedVersion:existing?.version}
    set('')
    void ui.send({path:'patients'+(person?'/'+person.id:''),method:person?'PATCH':'POST',data,
      reason:person?'Cập nhật thông tin hồ sơ tại quầy':'Tạo hồ sơ tại quầy',
      message:(person?'Đã cập nhật ':'Đã tạo hồ sơ ')+data.internalCode})
  }}>
    <h3>Thông tin nhận diện</h3>
    <label className={b.field}>Mã bệnh nhân *<input name="internalCode" data-first required maxLength={32}
      readOnly={!!person} defaultValue={existing?.internalCode} pattern=".*\S.*"/></label>
    <label className={b.field}>Họ và tên *<input name="displayName" required maxLength={120}
      defaultValue={existing?.displayName} pattern=".*\S.*"/></label>
    <div className={s.pair}><label className={b.field}>Năm sinh<input name="birthYear" type="number" min={1900} max={2100}
      defaultValue={existing?.birthYear}/></label>
      <label className={b.field}>Giới tính<select name="gender" defaultValue={existing?.gender??''}>
        <option value="">Chưa ghi</option><option value="FEMALE">Nữ</option><option value="MALE">Nam</option><option value="OTHER">Khác</option>
      </select></label></div>
    <label className={b.field}>Số điện thoại<input type="tel" name="phone" maxLength={32} defaultValue={existing?.phone}
      onChange={e=>{
        const next=e.target.value.replace(/\D/g,'').slice(-4)
        if(next!==tail){changeTail(next);show([])}
      }}/></label>
    {!!candidates.length&&<div className={s.compare} aria-live="polite">
      <h3>Đối chiếu hồ sơ cùng đuôi số</h3>
      <p>Cùng bốn số cuối chưa đủ để xác định một người.</p>
      {candidates.map(row=><div key={row.id}><strong>{row.internalCode} · {row.displayName}</strong>
        <span>{row.birthYear??'Chưa có năm sinh'} · •••• {row.phoneTail}</span></div>)}
      <p>Nếu đúng hồ sơ cũ, đóng ngăn này rồi tìm theo mã.</p>
    </div>}
    {error&&<p role="alert">{error}</p>}
    <h3>Thông tin bổ sung</h3>
    <label className={b.field}>Mã tham chiếu<input name="externalRefCode" maxLength={64} defaultValue={existing?.externalRefCode}/></label>
    <label className={b.field}>Ghi chú vận hành<textarea name="notesOperational" rows={2} maxLength={500} defaultValue={existing?.notesOperational}/></label>
    <Commit ui={ui}>Lưu hồ sơ</Commit>
  </form></section>
}
function ImportCsv({ui}:Props){
  const [file,choose]=useState<{name:string;csv:string}>(),[preview,show]=useState<Preview>()
  const [error,warn]=useState('')
  const readId=useRef(0)
  const picker=useRef<HTMLInputElement>(null)
  const review=useRef<HTMLHeadingElement>(null)
  useEffect(()=>{if(preview) review.current?.focus()},[preview])
  const data={path:'patients/import-csv',reason:'Nhập hồ sơ từ CSV',message:'Đã nhập hồ sơ từ CSV'}
  return <section>
    <div className={s.info}>Tệp này chỉ tạo hồ sơ bệnh nhân. Không nạp lịch sử buổi điều trị.</div>
    <a className={s.download} href="/api/v1/patients/import-csv/template" download>Tải mẫu CSV</a>
    <div className={s.upload}>
      <button type="button" disabled={ui.busy} onClick={()=>picker.current?.click()}>Chọn tệp CSV</button>
      <span>{file?.name??'Dùng mẫu UTF-8 · Tối đa 2 MB'}</span>
      <input hidden ref={picker} type="file" accept=".csv" disabled={ui.busy} onChange={async e=>{
        const next=e.currentTarget.files?.[0],id=++readId.current
        choose(undefined);show(undefined);warn('')
        if(!next) return
        if(!/\.csv$/i.test(next.name)||next.size>2*1024*1024) return warn('Chọn tệp CSV tối đa 2 MB.')
        try{
          const csv=new TextDecoder('utf-8',{fatal:true}).decode(await next.arrayBuffer())
          if(readId.current===id) choose({name:next.name,csv})
        }catch{if(readId.current===id) warn('Không đọc được tệp UTF-8.')}
        e.target.value=''
      }}/>
      {file&&<button disabled={ui.busy} onClick={()=>void ui.send({...data,data:{dryRun:true,csv:file.csv}},show)}>Xem trước dữ liệu</button>}
    </div>
    {error&&<p role="alert">{error}</p>}
    {file&&preview&&<>
      <h3 tabIndex={-1} ref={review}>Kết quả kiểm tra · {file.name}</h3>
      <Summary rows={[[ 'Tổng số dòng',preview.rows],['Hợp lệ',preview.rows-preview.problems.length],['Cần sửa',preview.problems.length]]}/>
      {preview.problems.length?<><div className={b.warning}>Chưa ghi hồ sơ nào. Sửa các dòng lỗi rồi chọn lại tệp.</div>
        <div className={s.table}><table><thead><tr><th>Dòng</th><th>Vấn đề cần sửa</th></tr></thead>
          <tbody>{preview.problems.map(p=><tr key={p.line}><td>{p.line}</td><td>{messages[p.code]??p.code}</td></tr>)}</tbody></table></div>
        <a download="Loi-ho-so.csv" className={s.download} href={'data:text/csv;charset=utf-8,'+encodeURIComponent('\uFEFFDòng,Lỗi\r\n'+
          preview.problems.map(p=>p.line+',"'+(messages[p.code]??'Không hợp lệ')+'"').join('\r\n'))}>Tải danh sách lỗi</a>
      </>:<button className={b.primary} disabled={ui.busy||ui.blocked||!preview.previewId} onClick={()=>void ui.send({...data,
        data:{dryRun:false,csv:file.csv,previewId:preview.previewId}})}>Xác nhận nhập {preview.rows} hồ sơ</button>}
    </>}
  </section>
}
