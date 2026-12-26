import BookReply from './components/BookReply'
import {CourseRecord} from '../../components/CourseRecord'
import type {Control,Detail,Job} from '../../features/clinical/types'
import {Icon} from '../../features/resources/Art'
import {LoadingSkeleton} from '../../shared/ui/Workspace'
import RecordPatientHeader from './components/RecordPatientHeader'
import RecordQueue from './components/RecordQueue'
import s from '../../features/clinical/Clinical.module.css'
import r from './MedicalRecords.module.css'

interface Props {
  jobs: Job[]
  selected: string
  target: Job|undefined
  source: Detail|undefined
  detailError: boolean
  viewer: string
  busy: boolean
  control: Control
  draft: (dirty:boolean)=>void
  pick: (id:string)=>void
}

export default function MedicalRecords({jobs,selected,target,source,detailError,viewer,busy,control,draft,pick}:Props){
  return <div className={s.split+' '+r.recordColumns} data-selected={!!target}>
    <RecordQueue jobs={jobs} selected={selected} busy={busy} pick={pick}/>
    <section className={s.panel} aria-label="Chi tiết hồ sơ">
      {!target?<div className={s.empty}><Icon name="book"/>
        <h2>{selected?'Lượt không còn trong danh sách':'Chọn hồ sơ'}</h2>
        <p>{selected?'Kiểm tra lại phân công trước khi tiếp tục.':'Chọn người bệnh để xem thông tin và bước tiếp theo.'}</p>
      </div>:<>
        <RecordPatientHeader job={target} busy={busy} back={()=>pick('')}/>
        {source&&source.visitId===target.visitId?source.assistance?
          <BookReply data={source} job={target} item={source.assistance} control={control} draft={draft}
            key={target.visitId+'-'+source.assistance.version}/>:<CourseRecord
          key={[target.visitId,source.recordId,source.recordVersion,source.query?.id,source.courseVersion,source.closure?.requestReason,source.closure?.reviewedAt].join(':')}
          data={source} job={target} viewer={viewer} control={control} draft={draft}/>:
          !detailError&&<LoadingSkeleton label="Đang tải hồ sơ…"/>}
      </>}
    </section>
  </div>
}
