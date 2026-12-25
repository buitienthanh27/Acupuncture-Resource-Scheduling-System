import {useEffect,useState,type FormEvent} from 'react'
import {useConfirmation} from '../Confirmation'
import medicalRecordApi from '../../apis/medical-record.api'
import type {ClosureWorkRow as Row} from '../../types/medical-record.type'
import {Action} from './Workspace'
import {ClosureDetails,ClosureFields,dateLabel} from './ClosureFields'
import type {ClosureOutcome,Control,Detail} from './types'
import s from './Clinical.module.css'
import r from '../../components/CourseRecord/CourseRecord.module.css'

const labels={OPEN:'Có thể đối chiếu để kết thúc',PAPER:'Đã ghi theo giấy',CORRECTION_REQUESTED:'Hồ sơ yêu cầu sửa',REVIEW_PENDING:'Chờ Hồ sơ kiểm lại'}

export function PaperCourse({viewer,control,draft,leave}:{viewer:string;control:Control;
  draft:(value:boolean)=>void;leave:(next:()=>void)=>void}){
  const [code,change]=useState('')
  const [search,query]=useState({code:'',revision:0})
  const [rows,setRows]=useState<Row[]>()
  const [selected,select]=useState<Row>()
  const [detail,setDetail]=useState<Detail>()
  const [error,fail]=useState('')
  useEffect(()=>{
    if(!search.code)return
    const abort=new AbortController()
    void medicalRecordApi.getClosureWork(viewer,search.code,abort.signal).then(setRows).catch(()=>{if(!abort.signal.aborted)fail('Chưa tra được đợt. Kiểm tra kết nối và quyền rồi thử lại.')})
    return ()=>abort.abort()
  },[search,viewer])
  const visitId=selected?.visitId
  useEffect(()=>{
    if(!visitId)return
    const abort=new AbortController()
    void medicalRecordApi.getVisit(viewer,visitId,abort.signal)
      .then(setDetail).catch(()=>{if(!abort.signal.aborted)fail('Chưa mở được đợt này. Hãy tra lại theo mã bệnh nhân.')})
    return ()=>abort.abort()
  },[visitId,viewer])
  function start(event:FormEvent){
    event.preventDefault()
    if(!code.trim())return
    leave(()=>{select(undefined);setDetail(undefined);setRows(undefined);fail('');query({code:code.trim(),revision:search.revision+1})})
  }
  function pick(row?:Row){
    if(row?.visitId===visitId)return
    leave(()=>{fail('');setDetail(undefined);select(row);draft(false)})
  }
  function refresh(){
    select(undefined);setDetail(undefined);draft(false)
    setRows(undefined)
    query({...search,revision:search.revision+1})
  }
  return <div className={s.split} data-selected={!!selected}>
    <section className={s.list} aria-label="Đợt theo giấy kết thúc">
      <div className={s.head}><h2>Tra cứu theo mã bệnh nhân</h2></div>
      <form className={r.paperSearch} onSubmit={start}>
        <label>Mã bệnh nhân<input value={code} onChange={e=>change(e.target.value)} maxLength={32} disabled={control.busy}/></label>
        <Action type="submit" busy={control.busy} disabled={!code.trim()}>Tìm đợt</Action>
      </form>
      {search.code&&!rows&&!error&&<p className={s.empty} role="status">Đang tải các đợt…</p>}
      {rows?.length===0&&<p className={s.empty}>Không tìm thấy đợt phù hợp trong phạm vi quyền.</p>}
      <div className={s.scroll}>{rows?.map(row=><button type="button" className={s.row} key={row.visitId}
        aria-current={row.visitId===visitId} disabled={control.busy} onClick={()=>pick(row)}>
        <strong>{row.patientName}</strong><small>{row.patientCode}</small>
        <span>{labels[row.status]}{row.discharged?' · Đã ra viện':''}</span>
        <small>Đợt {row.courseNo} · {dateLabel(row.startedOn)} · {row.completed}{row.total!==null?'/'+row.total:''} buổi</small>
      </button>)}</div>
    </section>
    <section className={s.panel}>
      {error&&<p className={s.warning} role="alert">{error}</p>}
      {!selected?<p className={s.empty}>Chọn đợt để đối chiếu với giấy bác sĩ ký.</p>:<>
        <div className={s.head}><button className={s.back} disabled={control.busy} onClick={()=>pick()}>Quay lại</button>
          <h2>{selected.patientName}</h2><small>{selected.patientCode} · Đợt {selected.courseNo}</small></div>
        {detail?.visitId===selected.visitId?<PaperForm key={detail.visitId+':'+detail.courseVersion}
          data={detail} patient={selected.patientName} control={control} draft={draft} saved={()=>refresh()}/>:
          !error&&<p className={s.empty} role="status">Đang tải đợt…</p>}
      </>}
    </section>
  </div>
}

function PaperForm({data,patient,control,draft,saved}:{data:Detail;patient:string;control:Control;
  draft:(value:boolean)=>void;saved:()=>void}){
  const {busy,send}=control
  const {closure}=data
  const mayComplete=data.total!==null&&data.completed>=data.total
  const [outcome,choose]=useState<ClosureOutcome>(closure?.outcome??(mayComplete?'COMPLETE':'EARLY_STOP'))
  const [destination,place]=useState(closure?.destination??'')
  const [decision,note]=useState(closure?.decision??'')
  const [signedBy,signer]=useState(closure?.signedBy??'')
  const [signedOn,date]=useState(closure?.signedOn??'')
  const [recipient,assign]=useState('')
  const [reason,explain]=useState('')
  const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}).format(data.now)
  const [originalSeen,verify]=useState(false)
  const {ask,modal}=useConfirmation(busy)
  const correcting=!!data.mayCorrectClosurePaper&&!!closure
  const editing=!!data.mayCloseWithPaper||correcting&&
    (!!closure.requestReason||closure.revision===1||closure.reviewedAt!==null)
  const changed=!!closure&&(decision.trim()!==closure.decision||signedBy!==closure.signedBy||signedOn!==closure.signedOn||
    outcome!==closure.outcome||destination.trim()!==(closure.destination??''))
  useEffect(()=>{draft(!!(changed||(!closure&&(decision||signedBy||signedOn||destination))||recipient||reason||originalSeen))},
    [draft,changed,closure,decision,signedBy,signedOn,destination,recipient,reason,originalSeen])
  const valid=editing&&!!data.courseId&&!!data.courseVersion&&!!decision.trim()&&!!signedBy&&!!signedOn&&originalSeen&&
    (correcting?changed&&!!reason.trim():!!recipient)
  const title=correcting?'Gửi đính chính cho Hồ sơ':'Ghi kết thúc theo giấy'
  function submit(){
    if(!valid)return
    const fields={visitId:data.visitId,visitVersion:data.visitVersion,courseId:data.courseId,courseVersion:data.courseVersion,
      decision:decision.trim(),outcome,signedBy,signedOn,originalSeen:true,...(destination.trim()?{destination:destination.trim()}:{} )}
    ask({title:title+'?',message:patient+'. '+(correcting?
      'Hồ sơ sẽ đối chiếu phần sửa. Giữ mốc và người đã ghi ra viện nếu có.':
      'Giao hồ sơ cho người đã chọn, giữ số buổi thực hiện. Việc ghi ra viện thực hiện riêng.'),
      action:title,run:()=>{void send(data,correcting?{...fields,action:'CORRECT_CLOSURE_PAPER',revision:closure.revision,reason:reason.trim()}:
        {...fields,action:'CLOSE_WITH_PAPER',recordRecipient:recipient},correcting?'Đã gửi đính chính cho Hồ sơ.':'Đã kết thúc đợt theo giấy.').then(ok=>{if(ok)saved()})}})
  }
  return <>
    <div className={s.body}><div className={r.content}>
      <div className={s.strip}><strong>Đã thực hiện {data.completed}{data.total!==null?' / '+data.total:''} buổi</strong>
        {data.discharged&&<span>Đã ghi ra viện</span>}</div>
      {closure&&<section className={r.exchange}><h3>Giấy đang lưu</h3><ClosureDetails value={closure}/>
        {closure.requestReason&&<p>Hồ sơ yêu cầu sửa · {closure.requestReason}</p>}</section>}
      {editing?<>
        <ClosureFields outcome={outcome} destination={destination} busy={busy} mayComplete={mayComplete}
          change={(next,value)=>{choose(next);place(value)}}/>
        <label>Căn cứ trên giấy<textarea value={decision} onChange={e=>note(e.target.value)} maxLength={255} rows={3} disabled={busy}/></label>
        <label>Bác sĩ ký<select value={signedBy} onChange={e=>signer(e.target.value)} disabled={busy}>
          <option value="">Chọn bác sĩ trên giấy</option>{data.signers?.map(person=><option key={person.id} value={person.id}>{person.name}</option>)}
        </select></label>
        <label>Ngày bác sĩ ký<input type="date" max={today} value={signedOn} onChange={e=>date(e.target.value)} disabled={busy}/></label>
        {!correcting&&<label>Người nhận hồ sơ<select value={recipient} onChange={e=>assign(e.target.value)} disabled={busy}>
          <option value="">Chọn người phụ trách</option>{data.recipients?.map(person=><option key={person.id} value={person.id}>{person.name}</option>)}
        </select></label>}
        {correcting&&<label>Lý do đính chính<textarea value={reason} onChange={e=>explain(e.target.value)} maxLength={500} rows={3} disabled={busy}/></label>}
        <label className={r.checkbox}><input type="checkbox" checked={originalSeen} onChange={e=>verify(e.target.checked)} disabled={busy}/>
          Tôi đã đối chiếu bản giấy gốc</label>
      </>:<p role="status">Đang chờ người được giao Hồ sơ kiểm lại phần đính chính.</p>}
    </div></div>
    {editing&&<footer className={s.foot}><Action busy={busy} disabled={!valid} onClick={submit}>{title}</Action></footer>}
    {modal}
  </>
}
