import SearchSelect from '../../components/SearchSelect'
import type { Catalog, Procedure, Step, Package, Policy, Kind, Revision } from './catalog'
import { useState } from 'react'
import { Icon } from './Art'
import s from './Resources.module.css'

export const types:Record<Kind,string>={procedures:'thủ thuật',packages:'gói điều trị','diagnosis-codes':'mã bệnh',policies:'chính sách'}
const steps={DIRECT:'Trực tiếp',SETUP_DIRECT:'Thiết lập máy',MACHINE_RUN:'Chạy máy và giám sát',CLOSEOUT:'Kết thúc'}
const policyLabels={
  exam:'Khám đầu (phút)',between:'Đệm giữa thủ thuật (phút)',cleanup:'Vệ sinh cuối lượt (phút)',transition:'Nhân viên chuyển việc (phút)',
  move:'Di chuyển máy (phút)',uses:'Số lần tối đa mỗi thủ thuật',returnDays:'Số ngày sau khi hoàn tất thủ thuật thay thế',
  reviewAfter:'Số buổi liên tiếp trước khi rà soát mã bệnh',horizon:'Khoảng lập kế hoạch (phút)',
  budgetMs:'Thời gian tính (50–2.000 ms)',candidates:'Số phương án tối đa',
}
type Key=keyof typeof policyLabels
const keys=Object.keys(policyLabels) as Key[]
const groups:[string,Key[]][]=[
  ['Định mức thời gian',['exam','between','cleanup','transition','move']],
  ['Giới hạn thủ thuật',['uses','returnDays']],
  ['Rà soát mã bệnh',['reviewAfter']],
  ['Tính toán nâng cao',['horizon','budgetMs','candidates']]
]
const clinicalModes={CATEGORY:'Theo nhóm bệnh',PROCEDURE:'Theo số lần thủ thuật',BOTH:'Kết hợp cả hai'}
export function VersionSummary({kind,entries}:{kind:Kind;entries:Record<string,string>}){
  const sections:[string,string[]][]=kind==='policies'?
    [['Kiểm điều kiện điều trị',['Chế độ kiểm','Ngày nhắc rà nhóm','Số mục thủ thuật tối đa']],
      ...groups.map(([title,fields]):[string,string[]]=>[title,fields.map(k=>policyLabels[k])]),
      ['Trình tự thủ thuật',['Thứ tự','Đồng thời']]]:
    [['Nội dung phiên bản',Object.keys(entries)]]
  return <div className={s.versionSummary}>{sections.map(([title,fields])=>
    <section key={title}><h3>{title}</h3><dl>{fields.map(k=>
      <div key={k}><dt>{k}</dt><dd>{entries[k]}</dd></div>)}</dl>
    </section>)}</div>
}
type Form = { [K in Kind]:Pick<Revision<K>,'kind'|'data'> }[Kind]
const direct=():Step=>({stepOrder:1,stepKind:'DIRECT',allowCloseoutHandoff:false,durationMinutes:0})
export function blank(kind:Kind):Form {
  switch(kind) {
    case 'procedures':return {kind,data:{name:'',requiredDeviceType:null,steps:[direct()],totalMinutes:0}}
    case 'packages':return {kind,data:{name:'',procedureIds:[],defaultSessions:null,sequence:'FIXED',concurrentPairs:[]}}
    case 'policies':return {kind,data:{exam:0,between:0,cleanup:0,transition:0,move:0,uses:0,returnDays:0,reviewAfter:0,
      horizon:0,budgetMs:0,candidates:0,sequence:'FIXED',concurrentPairs:[]}}
    case 'diagnosis-codes':return {kind,data:{name:''}}
  }
}
const active=(data:Catalog)=>data.procedures.filter(p=>p.status==='ACTIVE')
const byId=(data:Catalog,id:string)=>active(data).find(p=>p.procedureId===id)
const title=(data:Catalog,id:string)=>byId(data,id)?.data.name??'Thủ thuật không còn hiệu lực'
const order=(v:Package|Policy)=>v.sequence==='FIXED'?'Cố định':'Linh hoạt theo chỉ định'
export function values(f:Form,data:Catalog):Record<string,string> {
  const entries:Record<string,string>={}
  if('name' in f.data) entries['Tên']=f.data.name
  if(f.kind==='procedures'){
    entries['Thiết bị']=f.data.requiredDeviceType??'Không cần máy'
    entries['Thời lượng']=f.data.totalMinutes+' phút'
    for(const st of f.data.steps) entries['Bước '+st.stepOrder]=steps[st.stepKind]+' · '+st.durationMinutes+' phút'+
      (st.requiresDoctor?' · Bác sĩ trực tiếp':'')+(st.allowCloseoutHandoff?' · Cho bàn giao':'')
  }
  if(f.kind==='packages'){
    entries['Thủ thuật']=f.data.procedureIds.map(id=>title(data,id)).join(' → ')
    entries['Số buổi']=String(f.data.defaultSessions??'Chưa xác định')
  }
  if(f.kind==='policies'){
    for(const k of keys) entries[policyLabels[k]]=String(f.data[k])
    entries['Chế độ kiểm']=f.data.clinicalLimitMode?clinicalModes[f.data.clinicalLimitMode]:'Theo cấu hình hiện tại'
    entries['Số mục thủ thuật tối đa']=String(f.data.maxOrderProcedures??'Chưa đặt')
    entries['Ngày nhắc rà nhóm']=String(f.data.categoryReviewDay??'Chưa cấu hình')
  }
  if('sequence' in f.data){
    entries['Thứ tự']=order(f.data)
    entries['Đồng thời']=f.data.concurrentPairs.map(pair=>pair.map(id=>title(data,id)).join(' + ')).join(', ')||'Không'
  }
  return entries
}
export function problem(f:Form,data:Catalog) {
  if(f.kind==='procedures') {
    const {steps:list,requiredDeviceType}=f.data
    if(!list.length || list.some(st=>!(st.durationMinutes>0))) return 'Nhập thời lượng dương cho từng bước.'
    const device=list.some(st=>st.stepKind!=='DIRECT')
    if(device && !requiredDeviceType?.trim()) return 'Nhập loại thiết bị cần sử dụng.'
    if(!device && requiredDeviceType) return 'Bước trực tiếp không dùng máy. Xóa loại thiết bị hoặc thêm quy trình máy.'
    for(let i=0;i<list.length;i++) {
      if(list[i]?.stepKind==='DIRECT') continue
      if(list[i]?.stepKind!=='SETUP_DIRECT'||list[i+1]?.stepKind!=='MACHINE_RUN'||list[i+2]?.stepKind!=='CLOSEOUT')
        return 'Máy cần đủ ba bước theo thứ tự thiết lập, chạy máy, kết thúc.'
      i+=2
    }
  }
  if(f.kind==='packages'){
    if(!f.data.procedureIds.length) return 'Chọn ít nhất một thủ thuật đã duyệt.'
    if(f.data.procedureIds.some(id=>!byId(data,id))) return 'Gói có thủ thuật không còn hiệu lực.'
    if(f.data.defaultSessions!==null && f.data.defaultSessions<=0) return 'Số buổi cần lớn hơn 0 hoặc để trống.'
  }
  if(f.kind==='policies'){
    const p=f.data
    if(p.maxOrderProcedures!=null&&(!Number.isInteger(p.maxOrderProcedures)||p.maxOrderProcedures<1))
      return 'Số mục thủ thuật tối đa cần là số nguyên dương hoặc để trống.'
    if(!(p.cleanup>0)) return 'Vệ sinh cuối lượt phải lớn hơn 0.'
    if(keys.some(k=>!Number.isInteger(p[k])||p[k]<(k==='transition'?0:1)) || p.budgetMs<50 || p.budgetMs>2000)
      return 'Kiểm tra định mức, giới hạn và thời gian tính.'
  }
  if('concurrentPairs' in f.data && f.data.concurrentPairs.flat().some(id=>!byId(data,id)))
    return 'Cặp đồng thời có thủ thuật đã ngừng dùng.'
  return ''
}

function move<T>(list:T[],index:number,delta:number) {
  const result=list.slice()
  const [item]=result.splice(index,1)
  if(delta) result.splice(index+delta,0,item!)
  return result
}
function Position({i,n,change}:{i:number;n:number;change(v:number):void}) {
  return <div className={s.inline} data-edit>
    {n>1 && <><button type="button" disabled={!i} aria-label={'Đưa lên '+(i+1)} onClick={()=>change(-1)}>↑</button>
      <button type="button" disabled={i===n-1} aria-label={'Đưa xuống '+(i+1)} onClick={()=>change(1)}>↓</button></>}
    <button type="button" aria-label={'Bỏ bước '+(i+1)} onClick={()=>change(0)}><Icon name="close"/></button>
  </div>
}
function Timeline({parts}:{parts:[string,number][]}) {
  const total=parts.reduce((sum,p)=>sum+p[1],0)
  return <div className={s.preview}>
    <h3>Thời lượng tuần tự · {total} phút</h3>
    <div className={s.timeline} aria-hidden="true">{parts.map(([,n],i)=>
      <i key={i} style={{flex:Math.max(n,0)}}/>)}</div>
    {parts.map(([label,n],i)=><p key={i}><span>{i+1}. {label}</span><strong>{n} phút</strong></p>)}
    <small>Chưa gồm thời gian chuyển và dọn cuối lượt.</small>
  </div>
}
function ProcedureForm({p,set,data}:{p:Procedure;set(p:Procedure):void;data:Catalog}) {
  function update(list:Step[]) {
    const items=list.map((step,i)=>({...step,stepOrder:i+1,requiresDoctor:step.stepKind==='DIRECT'&&!!step.requiresDoctor,allowCloseoutHandoff:step.stepKind==='CLOSEOUT' && step.allowCloseoutHandoff}))
    set({...p,steps:items,totalMinutes:items.reduce((acc,v)=>acc+v.durationMinutes,0)})
  }
  return <div className={s.split}><div className={s.stack}>
    <label className={s.field}>Loại thiết bị (để trống nếu trực tiếp)
      <input maxLength={32} list="device-types" value={p.requiredDeviceType??''}
        onChange={e=>set({...p,requiredDeviceType:e.target.value||null})}/></label>
    <datalist id="device-types">{[...new Set(data.procedures.map(r=>r.data.requiredDeviceType))].map(d=>d&&<option key={d}>{d}</option>)}</datalist>
    {p.steps.map((step,i)=>{
      const patch=(delta:Partial<Step>)=>update(p.steps.map((v,j)=>j===i?{...v,...delta}:v))
      return <div className={s.block} key={i}>
        <div className={s.heading}><strong>Bước {i+1}</strong><Position i={i} n={p.steps.length} change={v=>update(move(p.steps,i,v))}/></div>
        <div className={s.row}><label className={s.field}>Kỹ năng
          <select value={step.stepKind} onChange={e=>patch({stepKind:e.target.value as Step['stepKind']})}>
            {Object.entries(steps).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
          <label className={s.field}>Phút<input type="number" min={1} required value={step.durationMinutes||''}
            onChange={e=>patch({durationMinutes:+e.target.value})}/></label></div>
        {step.stepKind==='DIRECT' && <label className={s.choice}><input type="checkbox" checked={!!step.requiresDoctor}
          onChange={e=>patch({requiresDoctor:e.target.checked})}/>Bắt buộc bác sĩ trực tiếp thực hiện</label>}
        {step.stepKind==='CLOSEOUT' && <label className={s.choice}><input type="checkbox" checked={step.allowCloseoutHandoff}
          onChange={e=>patch({allowCloseoutHandoff:e.target.checked})}/>Cho phép bàn giao khi kết thúc</label>}
      </div>
    })}
    <button type="button" onClick={()=>update([...p.steps,direct()])}><Icon name="plus"/>Thêm bước</button>
  </div><Timeline parts={p.steps.map(st=>[steps[st.stepKind],st.durationMinutes])}/></div>
}
function SequenceForm({p,set,data}:{p:Package|Policy;set(v:Pick<Policy,'sequence'|'concurrentPairs'>):void;data:Catalog}) {
  const ids=[...new Set('procedureIds' in p?p.procedureIds:active(data).map(r=>r.procedureId))]
  const [a,left]=useState(''),[b,right]=useState('')
  const choices=(value:string,pick:(v:string)=>void,label:string)=><SearchSelect aria-label={label} value={value}
    onChange={e=>pick(e.target.value)}><option value="">{label}</option>
    {ids.map(id=><option value={id} key={id}>{title(data,id)}</option>)}</SearchSelect>
  const valid=a && b && a!==b && ids.includes(a) && ids.includes(b) && !p.concurrentPairs.some(pair=>pair.includes(a)&&pair.includes(b))
  return <div className={s.stack}>
    <label className={s.field}>Thứ tự thực hiện<select value={p.sequence}
      onChange={e=>set({sequence:e.target.value as Policy['sequence'],concurrentPairs:p.concurrentPairs})}>
      <option value="FIXED">Cố định</option><option value="FLEXIBLE">Linh hoạt khi chỉ định cho phép</option></select></label>
    <h3>Cặp chồng pha · Máy → Trực tiếp</h3>
    {p.concurrentPairs.map((pair,i)=><div key={i} className={s.heading}>{pair.map(id=>title(data,id)).join(' → ')}
      <button type="button" onClick={()=>set({sequence:p.sequence,concurrentPairs:move(p.concurrentPairs,i,0)})}>Bỏ cặp</button></div>)}
    {ids.length>1 && <div className={s.inline}>{choices(a,left,'Thủ thuật chạy máy')}{choices(b,right,'Thủ thuật chèn')}
      <button type="button" disabled={!valid} onClick={()=>{set({sequence:p.sequence,concurrentPairs:[...p.concurrentPairs,[a,b]]})
        left('');right('')}}>Thêm cặp</button></div>}
    <small>Chỉ áp dụng khi chỉ định cho phép và có đủ nguồn lực. Mặc định thực hiện tuần tự.</small>
  </div>
}
function PackageForm({p,set,data}:{p:Package;set(p:Package):void;data:Catalog}){
  const update=(procedureIds:string[])=>set({...p,procedureIds,concurrentPairs:p.concurrentPairs.filter(pair=>pair.every(id=>procedureIds.includes(id)))})
  return <>
    <div className={s.split}><div className={s.stack}>
      <label className={s.field}>Số buổi mặc định (có thể để trống)<input type="number" min="1" value={p.defaultSessions??''}
        onChange={e=>set({...p,defaultSessions:e.target.value?+e.target.value:null})}/></label>
      <label className={s.field}>Thêm thủ thuật<SearchSelect value="" onChange={e=>update([...p.procedureIds,e.target.value])}>
        <option value="" disabled>Chọn thủ thuật đã duyệt</option>
        {active(data).map(r=><option key={r.id} value={r.procedureId}>{r.data.name} · {r.data.totalMinutes} phút</option>)}</SearchSelect></label>
      {p.procedureIds.map((id,i)=><div className={s.heading} key={i}><strong>{i+1}. {title(data,id)}</strong>
        <Position i={i} n={p.procedureIds.length} change={delta=>update(move(p.procedureIds,i,delta))}/></div>)}
    </div><Timeline parts={p.procedureIds.map(id=>[title(data,id),byId(data,id)?.data.totalMinutes??0])}/></div>
    <SequenceForm p={p} data={data} set={v=>set({...p,...v})}/>
  </>
}
function PolicyForm({p,set,data}:{p:Policy;set(p:Policy):void;data:Catalog}) {
  return <>
    {data.policies.some(policy=>policy.data.clinicalLimitMode!=null)&&<section className={s.block}>
      <h3>Kiểm điều kiện điều trị</h3>
      <label className={s.field}>Chế độ kiểm<select value={p.clinicalLimitMode??'BOTH'}
        onChange={e=>set({...p,clinicalLimitMode:e.target.value as keyof typeof clinicalModes})}>
        {Object.entries(clinicalModes).map(([value,label])=><option key={value} value={value}>{label}</option>)}
      </select></label>
      <label className={s.field}>Số mục thủ thuật tối đa<input type="number" min={1} value={p.maxOrderProcedures??''}
        onChange={e=>set({...p,maxOrderProcedures:e.target.value?e.target.valueAsNumber:null})}/></label>
      <small>Rà chuỗi mã bệnh áp dụng ở cả ba chế độ.</small>
    </section>}
    {groups.map(([label,list])=><section key={label} className={s.block}><h3>{label}</h3>
      <div className={s.twos}>{list.map(k=><label key={k} className={s.field}>{policyLabels[k]}
        <input type="number" required min={k==='transition'?0:k==='budgetMs'?50:1} max={k==='budgetMs'?2000:undefined}
          value={Number.isNaN(p[k])?'':p[k]} onChange={e=>set({...p,[k]:e.target.valueAsNumber})}/></label>)}</div>
      {list.includes('cleanup') && <small>Đệm dành cho chuyển tiếp giữa hai thủ thuật cùng lượt. Vệ sinh tính riêng sau thủ thuật cuối, trước khi dùng lại giường.</small>}
      {list.includes('reviewAfter')&&<>
        {(p.categoryReviewDay!=null||data.policies.some(policy=>policy.data.categoryReviewDay!=null))&&
          <label className={s.field}>Ngày lịch nhắc rà nhóm bệnh chính
            <input type="number" min="1" required value={Number.isNaN(p.categoryReviewDay)?'':p.categoryReviewDay??''}
              onChange={e=>set({...p,categoryReviewDay:e.target.valueAsNumber})}/></label>}
        <small>Tính từ ngày xác nhận nhóm bệnh chính. Mốc này độc lập với số buổi rà mã bệnh.</small>
      </>}
    </section>)}
    <SequenceForm p={p} data={data} set={v=>set({...p,...v})}/>
  </>
}
export function Definition({form,set,data}:{form:Form;set(v:Form):void;data:Catalog}) {
  switch(form.kind){
    case 'procedures':return <ProcedureForm p={form.data} data={data} set={v=>set({kind:'procedures',data:v})}/>
    case 'packages':return <PackageForm p={form.data} data={data} set={v=>set({kind:'packages',data:v})}/>
    case 'policies':return <PolicyForm p={form.data} data={data} set={v=>set({kind:'policies',data:v})}/>
    case 'diagnosis-codes':return <p className={s.hint}>Tên mới giữ nguyên mã, lịch sử và bộ đếm rà soát.</p>
  }
}
