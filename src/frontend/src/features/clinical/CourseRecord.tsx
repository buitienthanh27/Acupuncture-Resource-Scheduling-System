import {useEffect,useRef,useState} from 'react'
import {useEditorState} from '../account/EditorMemory'
import {useConfirmation} from '../Confirmation'
import {request} from '../resources/api'
import {Action,Sheet} from './Workspace'
import {can,type Action as Command,type Control,type Detail,type Job,type RecordRecipient,type Station} from './types'
import s from './Clinical.module.css'
import r from './CourseRecord.module.css'

export function coursePath(command:Command){
  const path='courses/'+command.courseId
  const issue=path+'/issues/'+command.queryId
  switch(command.action){
    case 'CLOSE_COURSE':return path+'/close'
    case 'REQUEST_DETAIL':return path+'/issues'
    case 'SUBMIT_DETAIL':return issue+'/resubmit'
    case 'COMPLETE_RECORD':return command.queryId?issue+'/verify':path+'/complete-record'
    case 'DISCHARGE':return path+'/discharge'
  }
}

export function doctorTask(station:Station,status:string){
  if(status==='SCREENING_REVIEW'&&can(station,'SIGN_ORDER'))return {kind:'EXAM',next:'Xác nhận sau đo'}
  if(status==='PAUSED')return {kind:'PHASE',next:'Duyệt chạy lại máy'}
  if(!station.mayCloseCourse)return null
  if(status==='DETAIL_REQUESTED'&&can(station,'SUBMIT_DETAIL'))return {kind:'RECORD',next:'Cần bổ sung hồ sơ'}
  if(status==='COMPLETED'&&can(station,'CLOSE_COURSE'))return {kind:'RECORD',next:'Xem xét kết thúc đợt'}
  return null
}

const when=new Intl.DateTimeFormat('vi-VN',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Ho_Chi_Minh'})

type Props={job:Job;data:Detail;control:Control;viewer:string;draft:(changed:boolean)=>void}

export function CourseRecord({job,data,viewer,control,draft}:Props){
  const {busy,send}=control
  const {visitId,visitVersion,courseId,courseVersion,recordId,recordVersion,query,decision,verified}=data
  const {ask,modal}=useConfirmation(busy)
  const key=['course',viewer,data.position,visitId,recordId,recordVersion,courseVersion,query?.id].join('-')
  const [form,update]=useEditorState(key,{text:'',recipient:'',returning:false})
  const [handoff,transfer]=useState(false)
  const dirty=!!(form.text||form.recipient)
  useEffect(()=>{draft(dirty)},[dirty,draft])
  const doctor=data.position==='DOCTOR'
  const waiting=query?.reply===null
  const closing=doctor&&job.status==='COMPLETED'
  const replying=doctor&&job.status==='DETAIL_REQUESTED'
  const patient=job.patientName+' · '+job.patientCode
  const recipient=data.recipients?.find(person=>person.id===form.recipient)
  const assigned=data.position==='RECORDS'&&recordId===job.id&&recordVersion===job.version
  const checking=assigned&&!verified&&!waiting&&!!decision
  const requestMore=checking&&data.mayCompleteRecord&&can(data,'REQUEST_DETAIL')
  const complete=checking&&data.mayCompleteRecord&&can(data,'COMPLETE_RECORD')
  const discharge=assigned&&verified&&decision&&!waiting&&data.mayRecordDischarge&&can(data,'DISCHARGE')
  const canTransfer=assigned&&data.mayCompleteRecord&&can(data,'REFERRAL_TARGETS')&&can(data,'TRANSFER_RECORD')
  const returning=requestMore&&form.returning
  const field=useRef<HTMLTextAreaElement>(null)
  useEffect(()=>{if(returning)field.current?.focus()},[returning])
  const text=form.text.trim()
  const ref={visitId,courseId,visitVersion}
  const record={...ref,recordId,recordVersion}
  function confirm(title:string,message:string,action:string,command:Command,success:string){
    ask({title,message:patient+'. '+message,action,run:()=>void send(data,command,success)})
  }
  function cancelRequest(){
    const run=()=>update({text:'',recipient:'',returning:false})
    if(!dirty)return run()
    ask({title:'Bỏ yêu cầu bổ sung?',message:'Lý do đang nhập sẽ bị xóa.',action:'Bỏ yêu cầu',cancel:'Tiếp tục nhập',danger:true,run})
  }
  if(!courseId||data.state!=='COMPLETED'||(!doctor&&!assigned)||(doctor&&(!data.mayCloseCourse||
    (closing?(!courseVersion||!can(data,'CLOSE_COURSE')):(!replying||!waiting||!can(data,'SUBMIT_DETAIL')))))){
    return <p role="status" className={s.empty}>Đang đối chiếu lại công việc. Nếu chưa cập nhật, hãy tải lại danh sách.</p>
  }
  return <>
    <div className={s.body}>
      <div className={r.content}>
        <div className={s.strip}><strong>{closing?'Đã điều trị xong lượt này':verified?'Đã hoàn thiện hồ sơ':waiting?'Cần bổ sung':decision?'Rà soát cuối đợt':'Chưa có quyết định kết thúc'}</strong>
          <span>Đã thực hiện <b>{data.completed}{data.total!==null?' / '+data.total:''} buổi</b></span>
        </div>
        {decision&&<section><h3>Quyết định kết thúc đợt</h3><p>{decision}</p></section>}
        {query&&<section className={r.exchange} aria-label="Trao đổi gần nhất">
          <h3>Yêu cầu bổ sung</h3><p>{query.reason}</p>
          {query.reply&&<><h3>Bác sĩ đã bổ sung</h3><p>{query.reply}</p></>}
        </section>}
        {!doctor&&data.earlier?.length?<details className={r.history}>
          <summary>Trao đổi trước đó ({data.earlier.length})</summary>
          {data.earlier.map(item=><section key={item.id} className={r.exchange}>
            <h3>Yêu cầu · {when.format(item.requestedAt)}</h3><p>{item.reason}</p>
            <h3>Bổ sung · {when.format(item.repliedAt)}</h3><p>{item.reply}</p>
          </section>)}
        </details>:null}
        {closing&&<>
          <p>Chỉ kết thúc khi có quyết định chuyên môn. Nếu còn điều trị, giữ đợt đang mở.</p>
          <label>Người nhận hồ sơ
            <select value={form.recipient} disabled={busy} onChange={e=>update({...form,recipient:e.target.value})}>
              <option value="">Chọn người phụ trách</option>
              {data.recipients?.map(person=><option value={person.id} key={person.id}>{person.name}</option>)}
            </select>
          </label>
          {!data.recipients?.length&&<p role="status">Chưa có người đủ quyền nhận hồ sơ.</p>}
        </>}
        {(closing||replying||returning)&&<label>
          {closing?'Căn cứ kết thúc đợt':replying?'Nội dung bổ sung':'Mục còn thiếu và lý do'}
          <textarea ref={field} rows={4} disabled={busy} required maxLength={closing?255:500} value={form.text}
            onChange={e=>update({...form,text:e.target.value})}/>
        </label>}
        {!doctor&&!returning&&<p role="status">{!decision?'Cần bác sĩ kết thúc đợt trước khi rà soát hồ sơ.':
          waiting?'Đang chờ bác sĩ đã ký gửi lại. Hồ sơ chưa thể hoàn thiện.':
          verified?discharge?'Đối chiếu quyết định chuyên môn trước khi ghi ra viện.':'Cần người có quyền ghi ra viện.':
          complete?'Đối chiếu hồ sơ giấy và các buổi đã thực hiện trước khi xác nhận.':'Bạn chưa có quyền hoàn thiện hồ sơ.'}</p>}
        {canTransfer&&!returning&&<div><button disabled={busy} onClick={()=>transfer(true)}>Bàn giao hồ sơ</button></div>}
      </div>
    </div>
    {(closing||replying||requestMore||complete||discharge)&&<footer className={s.foot}>
      {closing&&<Action busy={busy} disabled={!recipient||!text} onClick={()=>recipient&&confirm('Kết thúc đợt điều trị?',
        'Giao hồ sơ cho '+recipient.name+'. Bước này chưa ghi ra viện.','Kết thúc và giao hồ sơ',
        {...ref,action:'CLOSE_COURSE',courseVersion,recordRecipient:recipient.id,decision:text},'Đã kết thúc đợt và giao hồ sơ.')}>Kết thúc và giao hồ sơ</Action>}
      {replying&&query&&<Action busy={busy} disabled={!text} onClick={()=>confirm('Gửi lại hồ sơ?',
        'Người phụ trách sẽ nhận nội dung bổ sung để đối chiếu.','Gửi bổ sung',
        {...ref,action:'SUBMIT_DETAIL',queryId:query.id,reply:text},'Đã gửi lại hồ sơ.')}>Gửi bổ sung</Action>}
      {returning?<><button disabled={busy} onClick={cancelRequest}>Hủy</button>
        <Action busy={busy} disabled={!text} onClick={()=>confirm('Yêu cầu bổ sung?',
          'Chuyển lý do đến bác sĩ đã ký. Hồ sơ sẽ chờ phản hồi.','Gửi yêu cầu',
          {...record,action:'REQUEST_DETAIL',reason:text},'Đã chuyển yêu cầu đến bác sĩ.')}>Gửi yêu cầu</Action></>:
        <>{requestMore&&<button disabled={busy} onClick={()=>update({...form,returning:true})}>Yêu cầu bổ sung</button>}
          {complete&&<Action busy={busy} onClick={()=>confirm('Hoàn thiện hồ sơ?',
            'Xác nhận đã đối chiếu đủ hồ sơ. Việc ghi ra viện cần quyền riêng.','Xác nhận hoàn thiện',
            {...record,action:'COMPLETE_RECORD',confirmed:true,...(query?{queryId:query.id}:{})},'Đã hoàn thiện hồ sơ.')}>Hoàn thiện hồ sơ</Action>}
          {discharge&&<Action busy={busy} onClick={()=>confirm('Ghi nhận ra viện?',
            'Ghi ra viện theo quyết định đã đối chiếu. Hồ sơ sẽ rời danh sách.','Xác nhận ra viện',
            {...record,action:'DISCHARGE',confirmed:true},'Đã ghi nhận ra viện.')}>Ghi nhận ra viện</Action>}</>}
    </footer>}
    {handoff&&canTransfer&&<Transfer data={data} patient={patient} viewer={viewer} control={control} dismiss={()=>transfer(false)}/>}
    {modal}
  </>
}

function Transfer({data,patient,viewer,control,dismiss}:Pick<Props,'data'|'viewer'|'control'>&{patient:string;dismiss:()=>void}){
  const {ask,modal}=useConfirmation(control.busy)
  const [targets,set]=useState<RecordRecipient[]>()
  const [error,fail]=useState(false)
  const [attempt,retry]=useState(0)
  const [id,choose]=useState('')
  useEffect(()=>{
    const signal=new AbortController()
    void request<{desk:string;targets:RecordRecipient[]}>('referrals',{signal:signal.signal,headers:{'X-ClinicFlow-Viewer':viewer}})
      .then(result=>{
        if(result.desk!=='RECORDS')throw new Error()
        if(!signal.signal.aborted)set(result.targets)
      }).catch(()=>{if(!signal.signal.aborted)fail(true)})
    return ()=>signal.abort()
  },[viewer,attempt])
  const target=targets?.find(t=>t.id===id)
  return <Sheet title="Bàn giao hồ sơ" dismiss={dismiss} busy={control.busy}>
    <strong>{patient}</strong>
    {error?<div role="alert">Chưa tải được người nhận. <button onClick={()=>{fail(false);retry(n=>n+1)}}>Thử lại</button></div>:
      !targets?<p role="status">Đang tải người nhận…</p>:!targets.length?<p>Chưa có người khác đủ quyền nhận hồ sơ.</p>:
        <label>Người nhận bàn giao<select value={id} disabled={control.busy} onChange={e=>choose(e.target.value)}>
          <option value="">Chọn người nhận</option>
          {targets.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
        </select></label>}
    <Action busy={control.busy} disabled={!target} onClick={()=>target&&ask({title:'Chuyển hồ sơ cho '+target.name+'?',
      message:patient+'. Bạn sẽ mất quyền xem hồ sơ này sau khi chuyển.',action:'Xác nhận bàn giao',
      run:()=>void control.send(data,{action:'TRANSFER_RECORD',visitId:data.visitId,visitVersion:data.visitVersion,
        current:{id:data.recordId,version:data.recordVersion},recipientId:target.id},'Đã bàn giao hồ sơ.')})}>Chuyển hồ sơ</Action>
    {modal}
  </Sheet>
}
