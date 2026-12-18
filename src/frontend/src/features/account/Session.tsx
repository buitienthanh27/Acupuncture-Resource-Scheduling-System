import {useEffect,useMemo,useRef,useState,type ReactNode} from 'react'
import {Link,Navigate,Outlet,useInRouterContext,useLocation,useNavigate} from 'react-router'
import {ApiError,request} from '../resources/api'
import {roles,type Session} from '../resources/resources'
import {useConfirmation} from '../Confirmation'
import mark from '../../app/mark.svg'
import base from '../resources/Resources.module.css'
import s from './Desk.module.css'

export function Frame({children,note,wide=false}:{children:ReactNode;note:string;wide?:boolean}){
  return <div className={base.shell}><header className={base.bar}>
    <strong><img src={mark} alt=""/>ClinicFlow</strong><div>{note}</div>
  </header><main className={s.center}><section className={s.card} data-wide={wide}>{children}</section></main></div>
}

export function write<T>(path:string,body:object,user?:Session,method='POST'){
  return request<T>(path,{method,headers:{'Content-Type':'application/json',...user?{'X-CSRF-Token':user.csrfToken}:{}},
    body:JSON.stringify(body)})
}
export function useLogout(user:Session){
  const [busy,setBusy]=useState(false)
  const [error,show]=useState('')
  const navigate=useNavigate()
  const {ask,modal}=useConfirmation(busy)
  const logout=()=>ask({title:'Đăng xuất khỏi ClinicFlow?',message:'Ca làm việc và các lượt điều trị vẫn được giữ nguyên.',
    action:'Đăng xuất',cancel:'Ở lại',run:()=>{
      setBusy(true)
      void write('auth/logout',{},user).then(()=>navigate('/login',{replace:true})).catch(e=>{
        if(e instanceof ApiError&&e.status===401)navigate('/login',{replace:true})
        else {show('Chưa xác nhận được đăng xuất. Hãy thử lại.');setBusy(false)}
      })
    }})
  return {logout,modal,busy,error}
}

function AccountOptions({user,readOnly,small,active}:{user:Session;readOnly:boolean;small:boolean;active:boolean}){
  const ref=useRef<HTMLDetailsElement>(null)
  const {logout,modal,error,busy}=useLogout(user)
  useEffect(()=>{
    function close(e:Event){
      if(ref.current&&e.target instanceof Node&&!ref.current.contains(e.target))ref.current.open=false
    }
    document.addEventListener('pointerdown',close)
    document.addEventListener('focusin',close)
    return ()=>{document.removeEventListener('pointerdown',close);document.removeEventListener('focusin',close)}
  },[])
  const roleName=user.roles.map(r=>roles[r]).join(' · ')
  const label=roleName+(readOnly?' · Chỉ xem':'')
  return <><details ref={ref} className={s.account} data-small={small} data-active={active} onKeyDown={e=>{
    if(e.key==='Escape'&&ref.current?.open){e.preventDefault();e.stopPropagation();ref.current.open=false;ref.current.querySelector('summary')?.focus()}
  }}>
    <summary title={(user.displayName||roleName)+' · '+label} aria-label="Tài khoản người trực"><span className={s.avatar} aria-hidden="true">{(user.displayName||roleName).trim().split(/\s+/).slice(0,2).map(v=>v[0]).join('').toUpperCase()}</span><span><b>{user.displayName||label}</b>
      {user.displayName&&<small>{label}</small>}</span><span aria-hidden="true">⌄</span></summary>
    <section>
      <b>{user.displayName||roleName}</b><small>{roleName}</small>
      <Link to="/ops/status">Tình trạng hệ thống</Link>
      <Link to="/change-password">Đổi mật khẩu</Link>
      {user.roles.includes('OWNER')&&<Link to="/recovery-code">Thay mã khôi phục</Link>}
      <button type="button" disabled={busy} onClick={logout}>Đăng xuất</button>
    </section>
  </details>{modal}{error&&<p role="alert" className={s.alert}>{error}</p>}</>
}
export function AccountMenu({user,readOnly,small,active}:{user:Session;readOnly:boolean;small:boolean;active:boolean}){
  if(!useInRouterContext())return <span>{user.roles.map(r=>roles[r]).join(' · ')}{readOnly && ' · Chỉ xem'}</span>
  return <AccountOptions user={user} readOnly={readOnly} small={small} active={active}/>
}

export interface DeskSession extends Session {profile:{current:{id:string;code:string}|undefined}}
export function Guard(){
  const profile=useRef<{id:string;code:string}|undefined>(undefined)
  const [who,set]=useState<Session>()
  const [state,change]=useState<'checking'|'ready'|'expired'|'lost'>('checking')
  const [attempt,retry]=useState(0)
  const context=useMemo(()=>who?{...who,profile}:undefined,[who])
  const location=useLocation()
  useEffect(()=>{
    let live=true,running=false,recheck=false,lastActivity=0
    let current:Session|undefined,timer:number|undefined
    function hide(next:'lost'|'expired'){
      if(!live)return
      live=false
      profile.current=undefined
      set(undefined)
      change(next)
    }
    function expired(){hide('expired')}
    async function verify(active=false){
      if(!live)return
      if(running){recheck=true;return}
      running=true
      try{
        const next=active&&current?await write<Session>('auth/activity',{},current):await request<Session>('auth/me')
        if(!live)return
        const delay=Math.min(next.expires,next.idleUntil)-Date.now()
        if(!next.csrfToken||!(delay>0)||current&&(current.recovery!==next.recovery||current.id!==next.id||current.csrfToken!==next.csrfToken||
          current.roles.join()!==next.roles.join()||current.requiresPasswordChange!==next.requiresPasswordChange))return expired()
        window.clearTimeout(timer)
        timer=window.setTimeout(expired,delay)
        if(!current)set(next)
        current=next
        change('ready')
      }catch(e){hide(e instanceof ApiError&&[401,403].includes(e.status)?'expired':'lost')}
      finally{
        running=false
        if(recheck){recheck=false;void verify()}
      }
    }
    const passive=()=>void verify()
    const active=()=>{
      if(current&&Date.now()-lastActivity>30000){
        lastActivity=Date.now()
        void verify(true)
      }
    }
    const tick=window.setInterval(passive,10000)
    window.addEventListener('focus',passive)
    window.addEventListener('clinicflow-expired',expired)
    window.addEventListener('pointerdown',active)
    window.addEventListener('keydown',active)
    passive()
    return ()=>{
      live=false
      window.clearTimeout(timer)
      window.clearInterval(tick)
      window.removeEventListener('focus',passive)
      window.removeEventListener('clinicflow-expired',expired)
      window.removeEventListener('pointerdown',active)
      window.removeEventListener('keydown',active)
    }
  },[attempt])
  if(state==='ready'&&who){
    if(who.recovery&&location.pathname!=='/ops/recovery')return <Navigate to="/ops/recovery" replace/>
    if(!who.recovery&&location.pathname==='/ops/recovery')return <Navigate to="/board" replace/>
    if(who.requiresPasswordChange&&location.pathname!=='/change-password')return <Navigate to="/change-password" replace/>
    return <Outlet context={context}/>
  }
  return <Frame note="Quầy điều phối">
    {state==='checking'?<p role="status">Đang kiểm tra phiên…</p>:state==='lost'?<>
      <h1>Chưa thể kiểm tra phiên</h1><p>Dữ liệu tại quầy đã được ẩn. Kiểm tra dịch vụ trên máy rồi thử lại.</p>
      <button className={base.primary} onClick={()=>{change('checking');retry(n=>n+1)}}>Thử lại</button>
    </>:<>
      <h1>Cần đăng nhập lại</h1><p>Phiên đã hết hạn hoặc quyền truy cập đã thay đổi. Dữ liệu tại quầy đã được ẩn.</p>
      <Link replace className={s.action} to="/login">Đăng nhập lại</Link>
    </>}
  </Frame>
}
