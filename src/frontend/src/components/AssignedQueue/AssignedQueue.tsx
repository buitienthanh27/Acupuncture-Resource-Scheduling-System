import {useState} from 'react'
import {keyText,type Job} from '../../features/clinical/types'
import {EmptyState} from '../../shared/ui/Workspace'
import {navigateResults} from '../../utils/navigateResults'
import s from '../../features/clinical/Clinical.module.css'

type Props={jobs:readonly Job[];doctor:boolean;target:Job|undefined;busy:boolean;pick:(id:string)=>void}

export default function AssignedQueue({jobs,doctor,target,busy,pick}:Props){
  const [query,search]=useState('')
  const term=keyText(query)
  const visible=term?jobs.filter(job=>keyText(job.patientName+' '+job.patientCode).includes(term)):jobs
  return <section className={s.list} aria-label="Danh sách công việc" onKeyDown={navigateResults}>
    <div className={s.head}><h2>{doctor?'Việc tại bàn khám':'Được phân công'}</h2>
      <b>{term?visible.length+'/':''}{jobs.length}</b></div>
    {(jobs.length>1||query)&&<input data-lookup type="search" className={s.search} aria-label="Tìm trong việc được giao"
      placeholder="Tên hoặc mã người bệnh" autoComplete="off" value={query} onChange={e=>search(e.target.value)}/>}
    <div className={s.scroll}>{visible.map(j=><button data-open-result className={s.row} key={j.visitId} aria-current={j===target}
      disabled={busy} onClick={()=>pick(j.visitId)}>
      <strong>{j.patientName}</strong><small>{j.patientCode}</small>
      <span>{j.next}</span>{j.kind!=='RECORD'&&<small>{!doctor&&j.reminder?'Đến hạn':j.measured?'Đã đo':'Chờ đo'}</small>}
    </button>)}
    {!visible.length&&(jobs.length?<EmptyState title="Không tìm thấy lượt phù hợp." reset={()=>search('')}/>:
      <p className={s.empty} role="status">Chưa có công việc tại vị trí này.</p>)}</div>
  </section>
}
