import {useState} from 'react'
import useDueVisits from '../../hooks/useDueVisits'
import {keyText,type Station,type Job} from '../../features/clinical/types'
import {EmptyState} from '../../shared/ui/Workspace'
import {navigateResults} from '../../utils/navigateResults'
import s from '../../features/clinical/Clinical.module.css'

type Props={station?:Station|undefined;jobs:readonly Job[];doctor:boolean;target:Job|undefined;busy:boolean;pick:(id:string)=>void}

export default function AssignedQueue({jobs,station,doctor,target,busy,pick}:Props){
  const [query,search]=useState('')
  const [pendingOnly,toggle]=useState(false)
  const due=useDueVisits(doctor?undefined:station)
  const pending=jobs.filter(job=>job.pending||due.has(job.visitId)||job.status==='DETAIL_REQUESTED')
  const source=pendingOnly?pending:jobs
  const term=keyText(query)
  const visible=term?source.filter(job=>keyText(job.patientName+' '+job.patientCode).includes(term)):source
  return <section className={s.list+' '+s.assigned} aria-label="Danh sách công việc" onKeyDown={navigateResults}>
    <div className={s.head}><h2>{doctor?'Việc tại bàn khám':'Được phân công'}</h2>
      <b>{term||pendingOnly?visible.length+'/':''}{jobs.length}</b></div>
    {(pending.length>0||pendingOnly)&&<button className={s.backlog} aria-pressed={pendingOnly}
      onClick={()=>toggle(!pendingOnly)} disabled={busy}>Tồn cuối ngày · {pending.length}</button>}
    {(jobs.length>1||query)&&<input data-lookup type="search" className={s.search} aria-label="Tìm trong việc được giao"
      placeholder="Tên hoặc mã" autoComplete="off" value={query} onChange={e=>search(e.target.value)}/>}
    <div className={s.scroll}>{visible.map(j=><button data-open-result className={s.row} key={j.visitId} aria-current={j===target}
      disabled={busy} onClick={()=>pick(j.visitId)}>
      <strong>{j.patientName}</strong><small>{j.patientCode}</small>
      <span>{due.has(j.visitId)&&j.status!=='PAUSED'?'Kiểm tra bước đến hạn':j.next}</span>{j.kind!=='RECORD'&&<small>{j.pending==='TREATMENT'||due.has(j.visitId)?'Chưa xác nhận':!doctor&&j.reminder?'Đến hạn':j.measured?'Đã đo':'Chờ đo'}</small>}
    </button>)}
    {!visible.length&&(jobs.length?<EmptyState title="Không tìm thấy lượt phù hợp." reset={()=>{search('');toggle(false)}}/>:
      <p className={s.empty} role="status">Chưa có công việc tại vị trí này.</p>)}</div>
  </section>
}
