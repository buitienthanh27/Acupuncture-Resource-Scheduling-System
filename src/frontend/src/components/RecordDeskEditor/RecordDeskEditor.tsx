import {useState} from 'react'
import useRecordDesk from '../../hooks/useRecordDesk'
import {changeRecordDesk} from '../../apis/record-desk.api'
import {Drawer} from '../../features/dispatch/Workspace'
import type {SystemState} from '../../features/account/SystemLayout'
import SearchSelect from '../SearchSelect'
import s from '../../features/account/System.module.css'

type Editor=Pick<SystemState<unknown>,'user'|'busy'|'uncertain'|'run'|'confirm'|'feedback'>

export default function RecordDeskEditor({ui,close}:{ui:Editor;close:()=>void}){
  const {desk,failed,retry}=useRecordDesk()
  const [selected,set]=useState<Record<string,string>>({})
  const [repair,stay]=useState(false)
  const toDoctor=repair?!desk?.dedicated:desk?.dedicated
  const destination=toDoctor?'Bác sĩ kiêm nhiệm':'Phòng Hồ sơ'
  const disabled=ui.busy||ui.uncertain
  const missingJobs=desk?.pending.filter(job=>job.missing)??[]
  const pending=repair?missingJobs:desk?.pending??[]
  const targets=repair?desk?.current:desk?.targets
  const missing=pending.filter(job=>!selected[job.id]).length
  const choices=targets?.map(person=><option key={person.id} value={person.id}>{person.name}</option>)
  const first=pending[0]&&selected[pending[0].id]
  const common=first&&pending.every(job=>selected[job.id]===first)?first:''
  function submit(){
    if(!desk||disabled||missing)return
    ui.confirm.ask({title:repair?'Giao lại '+pending.length+' việc?':'Chuyển sang '+destination+'?',
      message:repair?'Chỉ giao lại việc thiếu người nhận hợp lệ. Giữ nơi nhận hiện tại.':(pending.length?'Bàn giao '+pending.length+' việc đang chờ theo danh sách đã chọn. ':'')+
        'Lượt mới sẽ dùng nơi nhận này. Không tự hoàn thiện hồ sơ hay ghi ra viện.',
      action:'Xác nhận chuyển',run:()=>void ui.run(()=>changeRecordDesk(ui.user.csrfToken,desk,selected,repair),
        repair?'Đã giao lại việc.':'Đã chuyển nơi nhận hồ sơ.',()=>{close();window.dispatchEvent(new Event('clinicflow-settings'))})})
  }
  return <Drawer title="Nơi hoàn thiện hồ sơ" close={close} busy={ui.busy} feedback={ui.feedback}
    footer={desk&&<button className={s.primary} disabled={disabled||!!missing} onClick={submit}>{repair?'Giao lại':'Chuyển nơi nhận'}</button>}>
    {failed?<><p role="alert">Chưa tải được việc chờ.</p><button onClick={retry}>Thử lại</button></>:
      !desk?<p role="status">Đang kiểm tra việc chờ…</p>:<div className={s.form}>
      {missingJobs.length>0&&<div className={s.between}>
        <strong>{missingJobs.length} việc thiếu người nhận hợp lệ</strong>
        <button disabled={disabled} onClick={()=>{set({});stay(!repair)}}>{repair?'Đổi nơi nhận':'Giao lại tại chỗ'}</button>
      </div>}
      <div>{!repair&&<p>Chuyển từ {desk.dedicated?'Phòng Hồ sơ':'Bác sĩ kiêm nhiệm'} sang</p>}<h3>{destination}</h3></div>
      {!pending.length?<p>Không có việc cần bàn giao.</p>:<>
        <strong role="status">{pending.length-missing}/{pending.length} việc đã chọn người nhận</strong>
        {!targets?.length?<p role="alert">Chưa có {toDoctor?'bác sĩ':'nhân viên Hồ sơ'} đủ quyền. Giữ nguyên nơi nhận hiện tại.</p>:<>
          {pending.length>1&&<label>Giao tất cả cho<SearchSelect value={common??''} disabled={disabled}
            onChange={e=>set(Object.fromEntries(pending.map(job=>[job.id,e.target.value])))}>
            <option value="">Chọn người nhận</option>{choices}</SearchSelect></label>}
          <section>{pending.map(job=><label key={job.id}>{job.code}
            <SearchSelect disabled={disabled} value={selected[job.id]??''}
              onChange={e=>set({...selected,[job.id]:e.target.value})}>
              <option value="">Chọn người nhận</option>{choices}</SearchSelect>
          </label>)}</section>
        </>}
      </>}
    </div>}
  </Drawer>
}
