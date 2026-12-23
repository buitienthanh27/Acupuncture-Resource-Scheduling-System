import {useState,useRef} from 'react'
import {Action,Sheet} from './Workspace'
import w from './Work.module.css'
import {useEditorState} from '../account/EditorMemory'
import {useConfirmation} from '../Confirmation'
import {Icon} from '../resources/Art'
import b from '../resources/Resources.module.css'
import {can,time,type Control,type Detail,type Job,type Options} from './types'
import s from './Clinical.module.css'

type Props={data:Detail;job:Job;control:Control;draft:(active:boolean)=>void}
function Screening({data,control,job}:Props){
  const {ask,modal}=useConfirmation(control.busy)
  const bp=data.pressure
  return <div className={w.vitals}>
    <span>{data.returning?'Quay lại':data.returning===false?'Khám lần đầu':'Lượt khám'}{data.total!=null?' · '+data.completed+'/'+data.total+' buổi':''}</span>
    <Icon name={data.measured?'ready':'history'}/>
    <strong>{!data.measured?'Chưa xác nhận đo huyết áp':bp?.systolic!=null&&bp.diastolic!=null?
      'Huyết áp '+bp.systolic+'/'+bp.diastolic+' mmHg':'Đã xác nhận đo huyết áp · Không có trị số'}</strong>
    {data.measured&&bp?.at&&<small>{time(bp.at)}</small>}
    {!data.measured && data.canMeasure?<button disabled={control.busy} onClick={()=>ask({
      title:'Xác nhận đã đo huyết áp?',message:job.patientName+' · '+job.patientCode+' — Chỉ xác nhận khi đã đo ở lượt này.',
      action:'Đã đo',run:()=>void control.send(data,{action:'MEASURE',visitId:data.visitId,version:data.visitVersion,confirmed:true},'Đã ghi nhận đo huyết áp.')
    })}>Xác nhận đã đo</button>:!data.measured&&<small>Chờ nhân viên có quyền đo.</small>}
    {modal}
  </div>
}

function ApproveMachine({control,data,draft,job}:Props){
  const [source,reference]=useState('')
  const {ask,modal}=useConfirmation(control.busy)
  const step=data.steps?.find(p=>p.pauseId)
  if(!step||!can(data,'APPROVE_RESUME'))return <div className={s.empty}>Chưa thể duyệt bước này.</div>
  if(step.resumeApproved)return <p className={s.info}>Đã duyệt. Chờ người thực hiện xác nhận chạy lại máy.</p>
  return <div className={s.body}>
    <div className={s.fields}>
      <h3>{step.method} · Máy đang dừng</h3>
      <p>Kiểm tra lại người bệnh và thiết bị trước khi duyệt. Nhân viên được giao sẽ xác nhận lúc chạy lại.</p>
      <label>Căn cứ cho phép chạy lại<input value={source} maxLength={120}
        onChange={e=>{reference(e.target.value);draft(!!e.target.value)}}/></label>
      <button className={b.primary} disabled={control.busy||!source.trim()} onClick={()=>ask({
        title:'Duyệt chạy lại máy?',message:job.patientCode+' · '+step.method+' · '+source.trim(),action:'Duyệt chạy lại',
        run:()=>void control.send(data,{action:'APPROVE_RESUME',visitId:data.visitId,sessionVersion:data.sessionVersion,
          pauseId:step.pauseId,stepId:step.id,source:source.trim()},'Đã duyệt chạy lại máy.')
      })}>Duyệt chạy lại máy</button>
    </div>{modal}
  </div>
}

export function Doctor(props:Props){
  if(props.data.steps)return <ApproveMachine {...props}/>
  const {data,control}=props
  if(data.state==='WAITING_INITIAL_EXAM')return <div className={s.body}>
    <Screening {...props}/>
    <div className={s.start}><Icon name="work"/><h2>{data.deskId?'Sẵn sàng khám':'Chờ phân bàn khám'}</h2>
      <p>{data.deskId?'Bắt đầu khi người bệnh đã có mặt tại bàn.':'Điều phối cần ghép bàn và bác sĩ cho lượt này.'}</p>
      {data.deskId&&can(data,'START_EXAM')&&<button className={b.primary} disabled={control.busy}
        onClick={()=>void control.send(data,{action:'START_EXAM',visitId:data.visitId,visitVersion:data.visitVersion,
          examVersion:data.examVersion},'Đã bắt đầu khám.')}>Bắt đầu khám <Icon name="arrow"/></button>}
    </div>
  </div>
  if(!data.options)return <p className={s.empty}>Lượt đã chuyển bước. Hãy kiểm tra danh sách mới.</p>
  return <Prescription key={data.state} {...props} options={data.options}/>
}

function SheetOrFields({children,editing,busy,close}:{children:React.ReactNode;editing:boolean;busy:boolean;close:()=>void}){
  return editing?<Sheet title="Điều chỉnh liệu trình" busy={busy} dismiss={close}>
    <fieldset className={s.fields} disabled={busy}>{children}</fieldset>
  </Sheet>:<>{children}</>
}

function Prescription(props:Props & {options:Options}){
  const {control,data,options,job,draft}=props
  const {send,busy}=control
  const {ask,modal}=useConfirmation(busy)
  // The existing session provider forgets these values on expiry, role change or logout.
  // Never restore a signature choice, even if the doctor and the assignment still match.
  const [form,setForm,restored]=useEditorState('rx-'+data.visitId+'-'+data.state+'-'+data.examVersion,{
    applied:'',result:'',diagnosis:'',primary:'',packageId:'',source:'',total:data.total?.toString()??'',
    ids:[] as string[],revision:data.configVersion
  })
  const {result,diagnosis,primary,packageId,source,total,ids,revision}=form
  const update=(change:Partial<typeof form>)=>{draft(true);setForm(old=>({...old,...change}))}
  const [rule,approve]=useState('')
  const [editing,edit]=useState(false)
  const noteField=useRef<HTMLTextAreaElement>(null)
  const template=options.templates?.find(t=>t.groupId===primary)
  const suggested=template?.available?template.procedures.map(id=>options.methods.find(m=>m.id===id)?.procedureId):[]
  const matches=options.packages.filter(p=>p.available&&p.procedureIds.length===suggested.length&&
    suggested.every((id,i)=>id===p.procedureIds[i]))
  const match=matches.find(p=>p.id===packageId)??(matches.length===1?matches[0]:undefined)
  const codes=options.diagnoses.filter(d=>template?.diagnoses.includes(d.id))
  function applyTemplate(){
    if(!match||!template)return
    const run=()=>{
      update({applied:template.id,packageId:match.id,ids:[...match.procedureIds],total:String(data.total??template.sessions??match.defaultSessions??'')})
      approve('')
    }
    if(packageId)ask({title:'Thay phương án đang chọn?',message:'Đặt lại gói, số buổi đề xuất và thủ thuật. Giữ nhận định, mã bệnh và căn cứ.',action:'Áp dụng mẫu',run})
    else run()
  }
  const selected=options.packages.find(p=>p.id===packageId)
  const list=ids.map(id=>options.methods.find(m=>m.procedureId===id)!)
  const pair=selected?.phaseOptions[primary]?.find(p=>ids.length===2&&p.runWithDirect.every((v,i)=>v===ids[i]))
  const enabled=!!pair&&rule===pair.overlapRuleId
  const fresh=revision===data.configVersion && data.visitVersion===job.visitVersion && data.examVersion===job.version
  const initial=data.state==='IN_INITIAL_EXAM'
  const input={visitId:data.visitId,visitVersion:data.visitVersion,examVersion:data.examVersion}
  const selectedCode=options.diagnoses.find(d=>d.id===diagnosis)
  const selectedGroup=options.primaryGroups.find(g=>g.id===primary)
  const blocked=busy||!fresh||!selectedCode||!!primary&&!selectedGroup||!selected||!ids.length||!list.every(Boolean)||!source.trim()||
    (initial&&!result.trim())||!Number.isSafeInteger(+total)||+total<1||options.reviewRequired||!can(data,'SIGN_ORDER')
  const {between,transition}=options.buffers
  const minutes=list[0]?.steps[1]?.durationMinutes??0
  const needs=(list[1]?.totalMinutes??0)+Math.max(transition,between)
  const fits=needs<=minutes
  const resetItems=(next:string[])=>{update({ids:next,applied:''});approve('')}
  function sign(){
    if(blocked||enabled&&!fits)return
    const label=selectedCode!
    ask({title:'Ký chỉ định điều trị?',message:job.patientName+' · '+job.patientCode+' · '+label.code+' · '+(selectedGroup?selectedGroup.name+' · ':'')+total+
      ' buổi. '+list.map(m=>m.name).join(' → ')+'. '+(enabled?'Cho phép chèn khi máy chạy, nếu đủ điều kiện.':'Thực hiện tuần tự.'),
      action:'Ký chỉ định',run:()=>void send(data,{...input,action:'SIGN_ORDER',historyRevision:options.historyRevision,
        diagnosisId:diagnosis,source:source.trim(),packageId,total:+total,procedures:ids,...(initial?{result:result.trim()}:{}),
        ...(primary?{primaryGroupId:primary}:{}),...(enabled?{overlapRuleId:rule,runWithDirect:pair.runWithDirect}:{})},
        data.measured?'Đã ký và chuyển sang chờ phân giường.':'Đã ký. Chờ xác nhận đo huyết áp.')})
  }
  return <>
    <div className={s.body}>
      <Screening {...props}/>
      {restored&&fresh&&(result||source||packageId)&&<p className={s.info} role="status">Đã khôi phục nháp. Kiểm tra lại chỉ định và chọn lại cách kết hợp trước khi ký.</p>}
      {!fresh&&<div className={s.warning} role="alert">Dữ liệu đã thay đổi. Rà lại thông tin trước khi ký.
        <button onClick={()=>{update({revision:data.configVersion,primary:'',diagnosis:'',packageId:'',ids:[]});approve('');control.refresh()}}>Chọn lại danh mục</button></div>}
      {options.reviewRequired&&<p className={s.warning}>Cần rà lại mã bệnh theo lịch sử trước khi ký.</p>}
      {options.timeline.length>0&&<details className={w.history}><summary>Lịch sử đã ghi nhận · {options.timeline.length} lượt</summary>
        {options.timeline.map((row,i)=><p key={i}>{new Date(row.completedAt).toLocaleDateString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})} · {row.primaryCode}</p>)}
      </details>}
      <div className={s.form}>
        <div className={s.fields}>
          <h3>{initial?'Kết quả khám':'Bổ sung chỉ định'}</h3>
          {initial&&<label>Nhận định của bác sĩ<textarea ref={noteField} rows={3} maxLength={500} value={result}
            placeholder="Ghi nhận kết quả khám thực tế" onChange={e=>update({result:e.target.value})}/></label>}
          <label>Nhóm bệnh chính<select value={primary} onChange={e=>{update({primary:e.target.value,applied:''});approve('')}}>
            <option value="">Chưa chọn · Chỉ làm tuần tự</option>
            {options.primaryGroups.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select></label>
          {initial&&template&&template.fields.length>0&&<div className={w.quick}>
            {template.fields.map(field=><button key={field} onClick={()=>{
              const next=(result?result+'\n':'')+field+' — '
              if(next.length<=500){update({result:next});noteField.current?.focus()}
            }} disabled={result.length+field.length+4>500}>+ {field}</button>)}
          </div>}
          <label>Mã bệnh<select value={diagnosis} onChange={e=>update({diagnosis:e.target.value})}>
            <option value="">Chọn mã đã đối chiếu</option>
            {codes.length>0&&<optgroup label="Gợi ý từ mẫu">{codes.map(d=>
              <option value={d.id} key={d.id}>{d.code} · {d.name}</option>)}</optgroup>}
            {options.diagnoses.filter(d=>!codes.includes(d)).map(d=><option key={d.id} value={d.id}>{d.code} · {d.name}</option>)}
          </select></label>
          <label>Căn cứ chỉ định<input value={source} maxLength={120} onChange={e=>update({source:e.target.value})} placeholder="Sổ khám hoặc kết quả đã đối chiếu"/></label>
          {options.previous?.source&&options.previous.code===selectedCode?.code&&!source&&
            <button onClick={()=>update({source:options.previous!.source})}>Dùng lại căn cứ đã đối chiếu · {options.previous.source}</button>}
        </div>
        <div className={s.fields}>
          <div className={s.line}><h3>Liệu trình</h3>
            {selected&&<button onClick={()=>edit(true)}>Điều chỉnh liệu trình</button>}
          </div>
          {(!selected||editing)&&<SheetOrFields editing={editing} busy={busy} close={()=>edit(false)}>
          {template&&form.applied!==template.id&&<div key={template.id} className={w.template}>
            <strong>Mẫu {options.primaryGroups.find(g=>g.id===primary)?.name} · v{template.version}</strong>
            {match?<><p>{match.name} · {data.total??template.sessions??match.defaultSessions??'Chưa có số'} buổi</p>
              <button onClick={applyTemplate}>Áp dụng mẫu</button></>:<p>{!template.available?'Kiểm tra lại phiên bản thủ thuật.':matches.length?'Có nhiều gói khớp, chọn một gói bên dưới.':'Chưa có gói khớp thứ tự thủ thuật.'}</p>}
          </div>}
          <label>Gói điều trị<select value={packageId} onChange={e=>{
            const p=options.packages.find(x=>x.id===e.target.value)
            update({applied:'',packageId:e.target.value,ids:p?.procedureIds??[],total:String(data.total??p?.defaultSessions??'')})
            approve('')
          }}><option value="">Chọn gói</option>{options.packages.map(p=><option key={p.id} disabled={!p.available} value={p.id}>{p.name} · {p.code}</option>)}</select></label>
          <label>Tổng số buổi<input type="number" min={1} value={total} readOnly={data.total!=null} onChange={e=>update({applied:'',total:e.target.value})}/></label>

            {editing&&<>
              <p>Danh sách thủ thuật chỉ thay đổi cho lượt này.</p>
            {list.map((m,i)=>m&&<div key={m.id} className={s.line}>
              <span>{i+1}. {m.name}</span><small>{m.totalMinutes} phút</small>
              {editing&&<button aria-label={'Bỏ '+m.name} onClick={()=>resetItems(ids.filter(id=>id!==m.procedureId))}>Bỏ</button>}
            </div>)}
            <select aria-label="Thêm thủ thuật" value="" onChange={e=>resetItems([...ids,e.target.value])}>
              <option value="" disabled>Thêm cuối danh sách</option>
              {options.methods.filter(m=>!ids.includes(m.procedureId)).map(m=><option key={m.id} value={m.procedureId}>{m.name}</option>)}
            </select>
            <button className={b.primary} onClick={()=>edit(false)}>Xong</button>
            </>}
          </SheetOrFields>}
          {selected&&<>
            <div className={w.summary}>
              {template&&form.applied===template.id&&<small>Đã áp dụng mẫu {selectedGroup?.name} · v{template.version}</small>}
              {form.applied!==template?.id&&<small>Gói tham chiếu · {selected.name}</small>}
              <strong>{form.applied===template?.id?selected.name:'Liệu trình đã điều chỉnh'} · {total||'Chưa đặt số'} buổi</strong>
            </div>
            <ol className={w.methods}>{list.map(m=>m&&<li key={m.id}>{m.name}<small>{m.totalMinutes} phút</small></li>)}</ol>
            {!ids.length&&<p className={s.warning}>Thêm ít nhất một thủ thuật trước khi ký.</p>}
            {selected.conditions.some(c=>!c.allowed)&&<p className={s.warning}>Gói gốc có thủ thuật chạm giới hạn. Kiểm tra lại các mục trên lượt.</p>}
            {pair&&fits?<div className={s.permit}>
              <label><input type="checkbox" checked={enabled} onChange={e=>approve(e.target.checked?pair.overlapRuleId:'')}/>
                Cho phép chồng thủ thuật</label>
              <small>{list[1]?.name} khi {list[0]?.name} đang chạy máy. {enabled?'Đã chọn cho lượt này.':'Mặc định thực hiện tuần tự.'}</small>
            </div>:<p className={s.info}>{!primary?'Chọn nhóm bệnh chính để kiểm tra cặp.':pair?'Không đủ thời gian chạy máy kể cả đệm.':'Nhóm bệnh và thứ tự này chưa có cặp được phép.'} Xếp tuần tự.</p>}
          </>}
        </div>
      </div>
    </div>
    <footer className={s.foot}>
      {initial&&can(data,'FINISH_PENDING')&&<button disabled={busy||!fresh||!result.trim()} onClick={()=>ask({
        title:'Kết thúc khám, bổ sung sau?',message:'Lưu nhận định, trả bàn và chuyển lượt sang chờ bổ sung. Phần chỉ định chưa ký sẽ bị bỏ.',
        action:'Trả bàn',run:()=>void send(data,{action:'FINISH_PENDING',...input,result:result.trim()},'Đã trả bàn. Lượt đang chờ bổ sung.')
      })}>Lưu kết quả và trả bàn</button>}
      <Action busy={busy} disabled={blocked||enabled&&!fits} onClick={sign}>
        <Icon name="ready"/>{enabled?'Ký chỉ định kết hợp':'Ký chỉ định'}</Action>
    </footer>{modal}
  </>
}
