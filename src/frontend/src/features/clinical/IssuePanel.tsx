import {useState} from 'react'
import {useConfirmation} from '../Confirmation'
import {Action} from './Workspace'
import {can,issueNames,label,time,type Board,type BoardVisit,type Control,type Issue} from './types'
import s from './Clinical.module.css'
import w from './Work.module.css'

export function IssuePanel({data,control,v,issue}:{data:Board;control:Control;v:BoardVisit;issue:Issue}){
  const {ask,modal}=useConfirmation(control.busy)
  const [recipientId,setRecipient]=useState(''),[reason,note]=useState(''),[decision,setDecision]=useState('')
  const [failed,fail]=useState(false)
  const step=v.phases.find(x=>x.id===issue.stepId)
  const handoff=step?.status==='IN_PROGRESS'&&step.employee===issue.employee&&can(data,'HANDOFF')
  const stop=data.mayInterrupt&&can(data,'INTERRUPT')&&v.sessionStatus==='IN_PROGRESS'
  const stamp={visitId:v.visitId,sessionVersion:v.sessionVersion}
  async function send(action:string,fields:Record<string,string>,notice:string){
    fail(false)
    if(await control.send(data,{action,...stamp,...fields},notice)){
      setRecipient('');note('');setDecision('')
    }else fail(true)
  }
  const receiver=data.technicians.find(t=>t.id===recipientId&&t.id!==step?.employee)
  return <section className={w.issue}>
    <strong>{issueNames[issue.category]} · {time(issue.at)}</strong>
    <small>{data.staff.find(p=>p.id===issue.employee)?.name} · {step?.method} · {label[step?.kind??'']}</small>
    <p>{issue.reason}</p>
    {!issue.ackAt?<>
      <small>Nhận báo cáo giữ nguyên phân công và giường.</small>
      {can(data,'ACK_ISSUE')&&<Action busy={control.busy} onClick={()=>void send('ACK_ISSUE',{issueId:issue.id},'Đã nhận báo cáo.')}>Nhận xử lý</Action>}
    </>:<>
      <strong>Đã nhận lúc {time(issue.ackAt)}</strong>
      {step&&step.employee!==issue.employee&&<p>Đã bàn giao cho {data.staff.find(p=>p.id===step.employee)?.name}</p>}
      {(handoff||stop)&&<details>
        <summary>Xử lý lượt điều trị</summary>
        <fieldset disabled={control.busy} className={s.fields}>
          <label>Lý do xử lý<textarea value={reason} maxLength={300} onChange={e=>note(e.target.value)}/></label>
          {handoff&&step&&<>
            <label>Người nhận bàn giao<select value={recipientId} onChange={e=>setRecipient(e.target.value)}>
              <option value="">Chọn nhân viên</option>
              {data.technicians.filter(t=>t.id!==step.employee).map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
            </select></label>
            <button disabled={!receiver||!reason.trim()} onClick={()=>ask({title:'Bàn giao công đoạn?',
              message:'Giữ nguyên giường và giờ bắt đầu. '+step.method+' · '+label[step.kind]+' sẽ chuyển sang '+receiver?.name+'. Kiểm tra lại người trực tiếp thực hiện.',
              action:'Bàn giao',run:()=>void send('HANDOFF',{recipientId,stepId:step.id,reason},'Đã bàn giao công đoạn.')})}>Bàn giao công đoạn</button>
          </>}
          {stop&&<>
            <label>Nếu dừng cả lượt<select value={decision} onChange={e=>setDecision(e.target.value)}>
              <option value="">Chọn cách tính buổi</option><option value="PRESERVE">Bảo lưu buổi</option><option value="COUNT">Tính buổi</option>
            </select></label>
            <button disabled={!reason.trim()||!decision} onClick={()=>ask({title:'Dừng toàn bộ lượt điều trị?',
              message:'Dừng các công đoạn của lượt và '+(decision==='COUNT'?'tính buổi.':'bảo lưu buổi.')+' Giường vẫn cần xác nhận vệ sinh.',
              danger:true,action:'Dừng cả lượt',run:()=>void send('INTERRUPT',{decision,reason},'Đã ghi nhận dừng lượt.')})}>Dừng cả lượt</button>
          </>}
        </fieldset>
      </details>}
    </>}
    {failed&&<p role="alert">Chưa xác nhận được thay đổi. Kiểm tra phân công, lịch và quyền hiện tại.</p>}
    {modal}
  </section>
}
