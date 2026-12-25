import {useEffect,useState} from 'react'
import {useConfirmation} from '../Confirmation'
import type {Session} from '../resources/resources'
import {completeExit,dismissExit,exitKeys,exitResult} from '../account/completion-exit'
import s from './Clinical.module.css'

type Result={key:string;status:Awaited<ReturnType<typeof exitResult>>['status']}

export function CompletionExitStatus({user,busy}:{user:Session;busy:boolean}){
  const [results,set]=useState<Result[]>([])
  const [sending,send]=useState(false)
  const [failed,fail]=useState(false)
  const {ask,modal}=useConfirmation(busy||sending)
  useEffect(()=>{
    let active=true
    void Promise.all(exitKeys().map(async key=>{
      try{return {key,...await exitResult(key,user)}}catch{return null}
    })).then(values=>{if(active)set(values.filter(r=>r!==null))})
    return ()=>{active=false}
  },[user])

  if(!results.length)return null
  function dismiss(key:string){
    dismissExit(key)
    set(old=>old.filter(x=>x.key!==key))
  }
  return <div className={s.body}>
    {results.map(({key,status})=><div className={s.info} key={key}>
      <p role="status">{status==='RECORDED'?'Công đoạn đã được ghi trước khi rời máy.':
        status==='CHANGED'?'Công đoạn đã thay đổi. Kiểm tra lại công việc hiện tại.':
        'Yêu cầu xác nhận trước khi rời máy chưa được ghi.'}</p>
      {status==='PENDING'&&<button disabled={busy||sending} onClick={()=>ask({
        title:'Gửi lại xác nhận và đăng xuất?',action:'Gửi lại và đăng xuất',
        message:'Chỉ tiếp tục nếu công đoạn đã thực sự hoàn tất. Hệ thống sẽ đối chiếu yêu cầu đã lưu.',
        run:()=>{fail(false);send(true);void completeExit(user,key).catch(()=>{send(false);fail(true)})}
      })}>Gửi lại và đăng xuất</button>}
      {status!=='PENDING'&&<button disabled={busy||sending} onClick={()=>dismiss(key)}>Đã xem</button>}
    </div>)}
    {failed&&<p role="alert">Chưa thể bảo vệ phiên trên trình duyệt này. Kiểm tra cài đặt lưu trữ.</p>}
    {modal}
  </div>
}
