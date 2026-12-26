import SearchSelect from '../../components/SearchSelect'
import {useRef,useState} from 'react'
import {useConfirmation} from '../Confirmation'
import {Link} from 'react-router'
import {ApiError} from '../resources/api'
import {useDraft} from '../DraftGuard'
import {IntakeTabs} from './IntakeTabs'
import {DeskPage} from '../resources/DeskLayout'
import type {Session} from '../resources/resources'
import base from '../resources/Resources.module.css'
import {useDesk} from './useDesk'
import {date,hour,rights} from './desk'
import {canMap,totals,errorsCsv,encodeFile,requestHistory,problems,type Group,type Mapping,type ImportPreview} from './history'
import s from './HistoryImport.module.css'

export function initial(g:Group):Mapping{
  return g.verified??{employeeId:'',steps:[],data:g.courses.filter(c=>c.linked).map(c=>({
    row:c.row,id:c.packageId!,courseId:c.linked,status:c.status==='ACTIVE'?'ACTIVE':'COMPLETED'}))}
}
const stamp=(n:number)=>date(n)+' '+hour(n)
export function HistoryDetail({g,preview:p,mapping:m,edit,update,courseNumber}:{courseNumber?:number;g:Group;preview:ImportPreview;mapping:Mapping;edit:boolean;update(m:Mapping):void}){
  const numbers=totals(g,m)
  return <article className={s.detail}>
    <div><small>{g.code} · {g.source} · {g.rows} dòng</small><h2>{g.name||'Chưa rõ tên'}</h2>
      <p>{g.existing?'Hồ sơ đã có':'Hồ sơ mới'} · {g.pending} buổi mới · {g.visits.filter(v=>v.duplicate).length} buổi đã có</p></div>
    {g.unresolved&&<p className={s.alert}>Hồ sơ còn thiếu căn cứ. Nhập lịch sử không tự bỏ yêu cầu đối chiếu.</p>}
    {g.problems.map((issue,i)=><p className={s.alert} key={i}>Dòng {issue.line} · {issue.field} · {problems[issue.code]}</p>)}
    {edit&&<label>Người đối chiếu chuyên môn<SearchSelect value={m.employeeId} onChange={e=>update({...m,employeeId:e.target.value})}>
      <option value="">Chọn người đối chiếu</option>{p.reviewers.map(e=><option key={e.id} value={e.id}>{e.code} · {e.name}</option>)}</SearchSelect></label>}
    {g.verified&&<p>Đã xác minh bởi {p.reviewers.find(e=>e.id===g.verified?.employeeId)?.name??'người có quyền chuyên môn'}</p>}
    {numbers.map(c=>{
      const a=m.data.find(x=>x.row===c.row)
      const change=(id:string,courseId:string|null,status:Mapping['data'][number]['status'])=>update({...m,
        data:[...m.data.filter(x=>x.row!==c.row),{id,row:c.row,courseId,status}]})
      return <div className={s.course} key={c.row}>
        <strong>Liệu trình {courseNumber??c.ref} · {c.prior}/{c.total} → {c.after}/{c.total} buổi</strong>
        {!!c.over&&<p className={s.alert}>Vượt {c.over} buổi theo chứng từ. Giữ tổng đã duyệt.</p>}
        {edit&&!c.linked&&!!g.available.length&&<label>Đối chiếu với liệu trình tại quầy<SearchSelect value={a?.courseId??''} onChange={e=>{
          const existing=g.available.find(x=>x.id===e.target.value)
          if(existing)change(existing.packageId,existing.id,existing.status==='ACTIVE'?'ACTIVE':'COMPLETED')
          else update({...m,data:m.data.filter(d=>d.row!==c.row)})
        }}><option value="">Tạo đợt lịch sử riêng</option>
          {g.available.map(x=><option key={x.id} disabled={x.total!==c.total} value={x.id}>Đợt {x.number} · {x.completed}/{x.total}</option>)}</SearchSelect></label>}
        {edit&&!a?.courseId?<><label>Gói theo hồ sơ gốc<SearchSelect value={a?.id??''} onChange={e=>{
          const pkg=e.target.value
          if(a)change(pkg,null,a.status)
          else update({...m,data:[...m.data,{row:c.row,id:pkg,courseId:null,status:'' as 'ACTIVE'}]})
        }}><option value="">Chọn đúng gói và phiên bản</option>{p.packages.map(x=><option key={x.id} value={x.id}>{x.name} · Bản {x.version}</option>)}</SearchSelect></label>
        <label>Trạng thái liệu trình<select value={a?.status??''} disabled={!a?.id} onChange={e=>change(a!.id,null,e.target.value as 'ACTIVE'|'COMPLETED')}>
          <option value="" disabled>Chọn theo chứng từ</option><option value="ACTIVE">Đang điều trị</option><option value="COMPLETED">Đã kết thúc</option>
        </select></label></>:a&&<p>{p.packages.find(x=>x.id===a.id)?.name} · {a.status==='ACTIVE'?'Đang điều trị':'Đã kết thúc'}</p>}
      </div>
    })}
    <h3>Đối chiếu lịch sử</h3>
    <div className={s.data}>
      <div><small>Chuỗi cùng mã bệnh</small><p>{g.consecutiveBefore} → {g.consecutiveAfter} lượt · Ngưỡng {p.policy.reviewAfter}</p></div>
      {g.methods.map((a,i)=><div key={i}><small>{a.code} · Tổng lần hoàn tất</small><p>{a.before} → {a.after} lần</p>
        {a.alternative&&<small>Đổi gần nhất {stamp(a.alternative)}</small>}</div>)}
    </div>
    <p>Kiểm theo chu kỳ {p.policy.uses} lần và {p.policy.days} ngày sau khi đổi. Đối chiếu lại điều kiện trước khi xếp.</p>
    <h3>Buổi và người thực hiện</h3>
    {g.visits.map(v=>{
      const primary=v.primary||m.steps.find(x=>x.row===v.row)?.employeeId
      return <div className={s.box} key={v.row}>
        <details><summary>Buổi {v.ref} · {v.items.length} lần thực hiện · {v.people.length} nhân viên {v.duplicate?'· Đã nhập':''}</summary>
          <p>Dòng {v.line} · {v.code} · Bản {v.version} {v.retired?'· Đã ngừng':''} · Chứng từ {v.source}</p>
          {v.items.map(i=><p key={i.ref}>{i.ref} · {i.method} · {stamp(i.start)} – {stamp(i.end)} · {i.outcome}</p>)}
        </details>
        {edit&&!v.primary&&!v.duplicate?<label>Người chính buổi {v.ref}<SearchSelect value={primary??''} onChange={e=>update({...m,
          steps:[...m.steps.filter(r=>r.row!==v.row),{row:v.row,employeeId:e.target.value}]})}>
          <option value="">Đối chiếu theo chứng từ</option>{v.people.map(e=><option key={e.code} value={e.id}>{e.code}</option>)}</SearchSelect></label>:
          <small>Người chính · {v.people.find(e=>e.id===primary)?.code??'Chờ xác minh'}</small>}
      </div>
    })}
  </article>
}

function ImportForm({user,expire}:{user:Session;expire():void}){
  const role=rights(user.roles)
  const [clinical,mode]=useState(role.clinical&&!role.write)
  const [file,pick]=useState<File>(),[preview,show]=useState<ImportPreview>()
  const [selected,select]=useState(''),[filter,find]=useState(''),[error,warn]=useState('')
  const [mappings,set]=useState<Record<string,Mapping>>({}),[marked,mark]=useState<string[]>([])
  const [reason,why]=useState(''),[agree,accept]=useState(false),[over,ack]=useState(false)
  const [busy,run]=useState(false),[results,report]=useState<Record<string,string>>({})
  const [bulkPkg,pkg]=useState(''),[bulkStatus,status]=useState(''),[bulkEmployee,staff]=useState('')
  const input=useRef<HTMLInputElement>(null)
  useDraft(!!file&&(!preview||marked.length>0||!!reason||!Object.keys(results).length),busy)
  const lock=useRef(false)
  const groups=preview?.groups??[]
  const ready=groups.filter(g=>!g.problems.length&&g.pending&&
    (clinical?canMap(g,mappings[g.group]??initial(g)):role.lead&&g.verified)&&!results[g.group])
  const chosen=ready.filter(g=>marked.includes(g.group))
  const focus=groups.find(g=>g.group===selected)
  const errors=errorsCsv(groups,results)
  const editable=(g:Group)=>clinical&&!g.problems.length&&g.pending>0&&!results[g.group]
  const completed=Object.values(results).filter(code=>code==='VERIFIED'||code==='IMPORTED').length
  const exceeded=chosen.some(g=>totals(g,mappings[g.group]??initial(g)).some(c=>c.over))
  function clear(){
    select('');show(undefined);warn('');set({});mark([]);report({});why('');accept(false);ack(false);find('')
    pkg('');staff('');status('')
  }
  function update(g:Group,m:Mapping){
    set(old=>({...old,[g.group]:m}));accept(false);ack(false)
  }
  async function request(commit=false){
    if(!file||lock.current)return
    lock.current=true;run(true);warn('')
    try{
      const bytes=await encodeFile(file)
      if(!commit){
        clear()
        const result=await requestHistory<ImportPreview>(user,clinical?'verify':'preview',{file:bytes},crypto.randomUUID())
        if(result.actorId!==user.id)return expire()
        if(!result.groups.length)return warn('Mẫu chưa có dữ liệu. Có thể bỏ qua và tiếp nhận ngay.')
        show(result);select(result.groups[0]!.group)
      }else if(preview&&chosen.length&&agree&&(!exceeded||over)&&reason.trim()){
        const data={file:bytes,reason:reason.trim(),expectedRecoveryEpoch:preview.epoch,expectedConfigVersion:preview.configVersion,
          decisions:chosen.map(g=>({group:g.group,token:g.token,acknowledgeOverrun:over,...(clinical&&{mapping:mappings[g.group]??initial(g)})}))}
        const r=await requestHistory<{results:{group:string;status:string}[]}>(user,clinical?'verify':'confirm',data,crypto.randomUUID())
        report({...results,...Object.fromEntries(r.results.map(x=>[x.group,x.status]))});mark([]);accept(false);ack(false);why('')
      }
    }catch(e){
      if(e instanceof ApiError&&[401,403].includes(e.status))return expire()
      warn(e instanceof ApiError&&problems[e.code]||'Chưa xác định kết quả. Xem trước lại để đối chiếu trước khi tiếp tục.')
      if(commit){mark([]);accept(false)}
    }finally{lock.current=false;run(false)}
  }
  const confirmation=useConfirmation(busy)
  return <main className={s.page}>
    <IntakeTabs current="history-import"/>
    {confirmation.modal}
    <div className={s.title}><div><h1>Nhập lịch sử điều trị</h1>
      <p>{clinical?'Đối chiếu chuyên môn':role.lead?'Xem trước và duyệt ghi':'Xem trước tại quầy'} · Tệp Excel v1</p></div>
      {!busy&&<Link to="/intake">{preview?'Trở về quầy':'Bỏ qua bước này'}</Link>}</div>
    {error&&<p className={s.alert} role="alert">{error}</p>}
    {!!Object.keys(results).length&&<p className={s.approved} role="status">{clinical?'Đã xác minh':'Đã ghi'} {completed} / {groups.length} nhóm.
      {clinical?' Bỏ chọn Đối chiếu chuyên môn và mở lại đúng tệp để ghi lịch sử.':' Mở lại tệp để đối chiếu số đã ghi.'}</p>}
    <fieldset disabled={busy} style={{border:0,padding:0,minWidth:0}}>
      <input ref={input} hidden type="file" accept=".xlsx" onChange={e=>{
        const f=e.target.files?.[0];e.target.value=''
        if(!f)return
        clear();pick(undefined)
        if(!/\.xlsx$/i.test(f.name)||f.size>10*1024*1024)return warn('Chọn tệp .xlsx tối đa 10 MB. Có thể chia theo bệnh nhân.')
        pick(f)
      }}/>
      <div className={preview?s.bar:s.intro}>
        {!preview&&<><h2>Đối chiếu trước khi ghi hồ sơ</h2><p>Nhập khi có lịch sử cũ. Có thể bổ sung sau khi phòng khám đã bắt đầu tiếp nhận.</p>
          <div className={s.data}><div><strong>Lịch sử · A–P</strong><p>Từ dòng 7, mỗi người tham gia một lần thực hiện ghi một dòng.</p></div>
            <div><strong>Hướng dẫn</strong><p>Giữ số 0 đầu mã và thời gian thực. Dán giá trị, không dán công thức.</p></div></div>
          {role.write&&<a href="/api/v1/intake/history/template" download>Tải mẫu Excel v1</a>}</>}
        {role.clinical&&role.write&&<label className={s.choice}><input type="checkbox" checked={clinical} onChange={e=>{clear();mode(e.target.checked)}}/>Đối chiếu chuyên môn</label>}
        <div className={preview?s.bar:s.drop}>
          <button onClick={()=>input.current?.click()}>{preview?'Chọn tệp khác':'Chọn tệp Excel'}</button>
          <span>{file?.name??'Tối đa 10 MB · Có thể chia tệp theo bệnh nhân'}</span>
          {file&&<button className={base.primary} onClick={()=>void request()}>{preview?'Đối chiếu lại':'Xem trước lịch sử'}</button>}
        </div>
      </div>
      {busy&&<p role="status">Đang kiểm tra từng nhóm…</p>}
      {preview&&focus&&<>
        <div className={s.summary}><span><strong>{groups.length}</strong> hồ sơ</span>
          <span><strong>{groups.filter(g=>!g.problems.length&&g.pending).length}</strong> có buổi mới hợp lệ</span>
          <span><strong>{groups.filter(g=>g.problems.length||problems[results[g.group]??'']).length}</strong> cần sửa</span>
          {errors&&<a href={errors} download="Loi-lich-su.csv">Tải danh sách lỗi</a>}</div>
        <div className={s.split}>
          <div className={s.groups}>
            <input type="search" placeholder="Tìm theo mã hoặc tên" aria-label="Lọc hồ sơ nhập" value={filter} onChange={e=>find(e.target.value)}/>
            {groups.filter(g=>(g.code+' '+g.name).toLowerCase().includes(filter.trim().toLowerCase())).map(g=>{
              const result=results[g.group]
              return <button key={g.group} aria-pressed={focus===g} onClick={()=>select(g.group)}>
                <strong>{g.code||'Thiếu mã'} · {g.name}</strong>
                <span>{result==='IMPORTED'?'Đã ghi':result==='VERIFIED'?'Đã xác minh':result?problems[result]??'Cần đối chiếu lại':
                  g.problems.length?'Cần sửa':!g.pending?'Đã có':g.verified?'Đã xác minh':'Chờ chuyên môn'}</span>
              </button>
            })}
          </div>
          <HistoryDetail g={focus} preview={preview} mapping={mappings[focus.group]??initial(focus)}
            edit={editable(focus)} update={m=>update(focus,m)}/>
        </div>
        {(clinical||role.lead)&&<div className={s.actions}>
          {clinical&&<details><summary>Đối chiếu chung cho các hồ sơ cùng gói và trạng thái</summary>
            <p>Áp dụng cho đợt mới chưa đối chiếu, một liệu trình và không cần chọn người chính. Kiểm từng nhóm trước khi ký.</p>
            <div className={s.bar}>
              <SearchSelect aria-label="Gói đối chiếu chung" value={bulkPkg} onChange={e=>pkg(e.target.value)}><option value="">Chọn gói</option>
                {preview.packages.map(o=><option key={o.id} value={o.id}>{o.name} · Bản {o.version}</option>)}</SearchSelect>
              <select aria-label="Trạng thái chung" value={bulkStatus} onChange={e=>status(e.target.value)}>
                <option value="">Chọn trạng thái</option><option value="ACTIVE">Đang điều trị</option><option value="COMPLETED">Đã kết thúc</option></select>
              <SearchSelect aria-label="Người đối chiếu chung" value={bulkEmployee} onChange={e=>staff(e.target.value)}>
                <option value="">Chọn người đối chiếu</option>{preview.reviewers.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}</SearchSelect>
              <button disabled={!bulkStatus||!bulkPkg||!bulkEmployee} onClick={()=>{
                for(const g of groups)if(editable(g)&&!g.verified&&!mappings[g.group]&&!g.existing&&g.courses.length===1&&
                  g.visits.every(v=>v.primary))update(g,{employeeId:bulkEmployee,steps:[],data:[{id:bulkPkg,
                    status:bulkStatus as 'ACTIVE'|'COMPLETED',row:0,courseId:null}]})
              }}>Áp dụng để rà soát</button>
            </div></details>}
          <div className={s.bar}>
            <button disabled={!ready.length} onClick={()=>{mark(ready.map(g=>g.group));accept(false);ack(false)}}>Chọn {ready.length} nhóm đủ điều kiện</button>
            {ready.includes(focus)&&<button onClick={()=>{mark(marked.includes(focus.group)?marked.filter(k=>k!==focus.group):[...marked,focus.group]);accept(false);ack(false)}}>
              {marked.includes(focus.group)?'Bỏ chọn':'Chọn'} {focus.code}</button>}
            {!!marked.length&&<button onClick={()=>{mark([]);accept(false);ack(false)}}>Bỏ chọn tất cả</button>}
          </div>
          <p>Đang chọn {chosen.length} nhóm · {chosen.map(g=>g.code).join(', ')}</p>
          {exceeded&&<label className={s.choice}><input type="checkbox" checked={over} onChange={e=>ack(e.target.checked)}/>Đã đối chiếu chứng từ cho các buổi vượt tổng</label>}
          <label>Lý do xác nhận<input value={reason} maxLength={255} onChange={e=>why(e.target.value)}/></label>
          <label className={s.choice}><input type="checkbox" checked={agree} onChange={e=>accept(e.target.checked)}/>
            {clinical?'Đã kiểm chứng chứng từ, người thực hiện và người chính theo từng buổi':'Đã đối chiếu số buổi và xác minh chuyên môn'}</label>
          <button disabled={!chosen.length||!reason.trim()||!agree||exceeded&&!over} className={base.primary} onClick={()=>confirmation.ask({
            title:(clinical?'Xác minh ':'Ghi lịch sử ')+chosen.length+' nhóm?',
            message:clinical?'Ghi nhận đối chiếu theo chứng từ. Lịch sử sẽ được nhập ở bước tiếp theo.':
              'Nhập các nhóm đã chọn vào hồ sơ bệnh nhân. Những nhóm có lỗi được giữ lại để sửa.',
            action:clinical?'Xác nhận đối chiếu':'Xác nhận ghi',run:()=>void request(true)})}>
            {clinical?'Xác minh':'Ghi lịch sử'} {chosen.length} nhóm</button>
        </div>}
      </>}
    </fieldset>
  </main>
}
export function HistoryImport(){
  const ui=useDesk()
  const user=ui.space?.user
  return <DeskPage section="intake" user={user} busy={ui.busy} readOnly={false} refresh={ui.reload}>
    {user?<ImportForm key={user.id} user={user} expire={ui.expire}/>:<main className={s.page}>
      <p role="status">{ui.busy?'Đang mở…':'Cần phiên đăng nhập hợp lệ để nhập lịch sử.'}</p>
      <Link to="/intake">Trở về quầy</Link></main>}
  </DeskPage>
}
