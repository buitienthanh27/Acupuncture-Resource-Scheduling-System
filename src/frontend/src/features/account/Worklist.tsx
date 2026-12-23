import {useEffect,useState} from 'react'
import {Clinical} from '../clinical/Clinical'
import type {Job} from '../clinical/types'
import {Feedback} from '../../shared/ui/Feedback'
import {Link,useLocation,useNavigate,useOutletContext} from 'react-router'
import {request} from '../resources/api'
import type {Session} from '../resources/resources'
import {Frame,useLogout,write} from './Session'
import {Icon} from '../resources/Art'
import view from './SignIn.module.css'
import mark from '../../app/mark.svg'
import s from '../resources/Resources.module.css'

const names:Record<string,string>={RECEPTION:'Tiếp nhận',DISPATCH:'Điều phối',GUIDE:'Hướng dẫn',
  DOCTOR:'Bàn khám',TECHNICIAN:'Thực hiện thủ thuật',RECORDS:'Hồ sơ'}
const tasks:Record<string,string>={VISIT:'Tiếp nhận',EXAM:'Khám',GUIDANCE:'Hướng dẫn',PHASE:'Điều trị',RECORD:'Hồ sơ'}


export function Worklist(){
  const user=useOutletContext<Session>()
  const {logout,modal,busy,error}=useLogout(user)
  const navigate=useNavigate(),location=useLocation()
  const choosing=!!location.state?.choose&&(user.positions?.length??0)>1
  const [items,set]=useState<Job[]>()
  const [failed,fail]=useState(false)
  const [switching,change]=useState(false)
  const [attempt,retry]=useState(0)
  useEffect(()=>{
    if(choosing)return
    let live=true,seq=0
    const read=async()=>{
      const current=++seq
      try{
        const data=await request<{position:string;items:Job[]}>('worklist',{headers:{'X-ClinicFlow-Viewer':user.id}})
        if(!live||seq!==current)return
        if(data.position!==user.position)throw new Error()
        set(data.items)
        fail(false)
      }catch{if(live&&seq===current){set(undefined);fail(true)}}
    }
    const events=new EventSource('/api/v1/auth/events')
    events.onmessage=event=>{
      try{
        const signal=JSON.parse(event.data)
        if(['ready','invalidate','resync_required'].includes(signal.type))void read()
      }catch{++seq;set(undefined);fail(true)}
    }
    events.onerror=()=>{if(live){++seq;set(undefined);fail(true);window.dispatchEvent(new Event('focus'))}}
    // The ready event also arrives on reconnect, so there is no gap before subscribing.
    return ()=>{live=false;events.close()}
  },[user,attempt,choosing])
  async function switchTo(position:string){
    if(position===user.position){navigate('/worklist',{replace:true});return}
    change(true)
    set(undefined)
    try{
      await write('auth/active-role',{position},user)
      // Reloading the same URL can preserve React Router's initial role chooser.
      window.history.replaceState(null,'','/worklist')
      window.location.reload()
    }catch{window.dispatchEvent(new Event('focus'));change(false);fail(true)}
  }
  if(choosing)return <Frame note="Vị trí">
    <h1>Chọn vị trí làm việc</h1><p>{user.displayName}</p>
    <div className={view.positions}>
      {user.positions?.map(p=><button key={p} disabled={busy||switching} aria-label={'Chọn '+names[p]} onClick={()=>void switchTo(p)}>
        <Icon name={p==='DOCTOR'?'work':p==='RECORDS'?'book':'person'}/>{names[p]}<Icon name="arrow"/>
      </button>)}
    </div>
    {failed&&<p role="alert">Chưa chuyển được vị trí. Kiểm tra lại quyền truy cập.</p>}
    <button disabled={busy||switching} onClick={logout}>Đăng xuất</button>{modal}
  </Frame>
  if(['DOCTOR','DISPATCH','TECHNICIAN','GUIDE','RECORDS'].includes(user.position!))return <Feedback>
    <Clinical user={user} items={items} failed={failed} refresh={()=>retry(n=>n+1)} locking={busy||switching}
      logout={logout} account={modal} error={error} changeRole={switchTo} names={names}/>
  </Feedback>
  return <div className={s.shell+' '+view.work}>
    <header className={s.bar}><strong><img src={mark} alt=""/>ClinicFlow</strong>
      <div><Link to="/change-password" title="Thông tin tài khoản và đổi mật khẩu">{user.displayName}</Link><button disabled={busy||switching} onClick={logout}>Đăng xuất</button></div>
    </header>
    <main className={s.main} style={{display:'flex',flexDirection:'column'}}>
      <div className={s.heading}><h1>{names[user.position!]}</h1>
        {user.positions?.filter(p=>p!==user.position).map(p=>
          <button key={p} disabled={switching||busy} onClick={()=>void switchTo(p)}>Chuyển sang {names[p]}</button>)}
      </div>
      {error&&<p role="alert">{error}</p>}
      <section className={s.sheet} style={{flex:1}}>
        {switching?<p role="status">Đang chuyển vị trí…</p>:failed?<div className={s.empty} role="alert">Chưa cập nhật được công việc.
          <button onClick={()=>retry(n=>n+1)}>Tải lại</button></div>
        :!items?<p className={s.empty} role="status">Đang tải…</p>
        :<><table><caption>Công việc tại vị trí hiện tại</caption><thead><tr>
          <th>Bệnh nhân</th><th>Công việc</th><th>Thủ thuật</th><th>Huyết áp</th>
        </tr></thead><tbody>{items.map(r=><tr key={r.id}>
          <td><strong>{r.patientName}</strong><small>{r.patientCode}</small></td>
          <td>{tasks[r.kind]}{r.reminder&&<small className={s.amber}>Đến hạn</small>}</td>
          <td>{r.services.join(' · ')||'—'}</td><td>{r.measured?'Đã đo':'Chưa xác nhận'}</td>
        </tr>)}</tbody></table>
        {!items.length&&<p role="status" className={s.empty}>Chưa có công việc tại vị trí này.</p>}</>}
      </section>
    </main>{modal}
  </div>
}
