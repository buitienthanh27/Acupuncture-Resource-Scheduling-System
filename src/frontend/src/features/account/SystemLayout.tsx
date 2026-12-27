import {useEditorState} from './EditorMemory'
import {useEffect,useRef,useState,type ReactNode} from 'react'
import {Link,NavLink,useOutletContext,useLocation,useNavigate} from 'react-router'
import {useNotify} from '../../shared/ui/Feedback'
import {Icon} from '../resources/Art'
import {DeskPage} from '../resources/DeskLayout'
import {canManage,type Session} from '../resources/resources'
import {ApiError} from '../resources/api'
import {useConfirmation} from '../Confirmation'
import {write} from './Session'
import ResetFilters from '../../components/ResetFilters'
import {navigateResults} from '../../utils/navigateResults'
import s from './System.module.css'

export function SystemNav({user}:{user:Session}){
  const navigate=useNavigate()
  const {pathname}=useLocation()
  const tabs=[['/users','Tài khoản'],['/role-templates','Mẫu phân quyền'],['/settings','Cấu hình nghiệp vụ'],
    ['/audit','Nhật ký'],['/sessions','Phiên đăng nhập']] as const
  const available=tabs.filter(([path])=>path!=='/sessions'||user.roles.includes('OWNER'))
  return <nav className={s.tabs} aria-label="Hệ thống">
    {available.map(([path,title])=><NavLink key={path} to={path}>{title}</NavLink>)}
    <label>Hệ thống<select aria-label="Trang hệ thống" value={pathname} onChange={e=>navigate(e.target.value)}>
      {available.map(([path,title])=><option key={path} value={path}>{title}</option>)}
    </select></label>
  </nav>
}

export function SystemPage({children,owner=false}:{children:ReactNode;owner?:boolean}){
  const user=useOutletContext<Session>()
  if(!canManage(user)||owner&&!user.roles.includes('OWNER'))return <DeskPage user={user} section="accounts" busy readOnly refresh={()=>{}}>
    <main className={s.denied}><Icon name="lock"/><h1>Không có quyền truy cập</h1><Link to="/board">Về điều phối</Link></main>
  </DeskPage>
  return children
}
const messages:Record<string,string>={
  STALE_REVISION:'Dữ liệu đã thay đổi. Tải lại và đối chiếu trước khi lưu.',
  DUPLICATE_TEMPLATE:'Tên mẫu đã tồn tại trong vị trí này.',
  RESOURCE_CONFLICT:'Tên đăng nhập hoặc liên kết nhân viên đã được sử dụng.',
  INVALID_EMPLOYEE_LINK:'Nhân viên chưa đủ điều kiện cho vị trí đã chọn.',
  RECORD_RECIPIENT_REQUIRED:'Việc chờ hoặc quyền người nhận đã đổi. Đóng và mở lại để kiểm tra.',
  FORBIDDEN:'Bạn không có quyền thực hiện thao tác này.',
  INVALID_DATA:'Kiểm tra lại thông tin vừa nhập.',
  ACTIVE_WINDOW:'Không thể thay đổi giờ của ca đang mở.',
  INVALID_WINDOW:'Kiểm tra giờ bắt đầu, kết thúc và khoảng ngừng nhận.',
  WINDOW_ALREADY_STARTED:'Không thể sửa ca đã bắt đầu.',
}
export function useSystem<T>(load:(user:Session)=>Promise<T>){
  const user=useOutletContext<Session>()
  const [data,put]=useState<T>()
  const [revision,bump]=useState(0)
  const [busy,pending]=useState(false)
  const [failure,fail]=useState('')
  const [unknown,block]=useEditorState('unconfirmed',false)
  const uncertain=unknown
  const lock=useRef(false)
  const notify=useNotify()
  const confirm=useConfirmation(busy)
  const reset=()=>{fail('');block(false)}
  const refresh=()=>{reset();put(undefined);bump(n=>n+1)}
  useEffect(()=>{
    let live=true
    void load(user).then(value=>{if(live)put(value)}).catch(()=>{if(live)fail('Chưa tải được dữ liệu. Kiểm tra kết nối và quyền truy cập.')})
    return ()=>{live=false}
  },[revision,load,user])
  async function run<R>(execute:()=>Promise<R>,success:string,done:(value:R)=>void){
    if(uncertain||lock.current)return
    lock.current=true
    pending(true)
    block(true)
    fail('')
    try{
      const value=await execute()
      done(value)
      refresh()
      if(success)notify(success)
    }catch(e){
      const known=e instanceof ApiError&&e.status<500
      const code=known?e.code:''
      block(!known||code==='STALE_REVISION')
      fail(messages[code]??(known?'Không thể lưu. Kiểm tra lại dữ liệu và quyền truy cập.':
        'Chưa xác định kết quả. Hãy kiểm tra lại dữ liệu trước khi gửi tiếp.'))
    }finally{lock.current=false;pending(false)}
  }
  const command=(path:string,body:object,method='POST')=>write<{temporaryPassword?:string}>(path,body,user,method)
  return {user,data,busy,failure,uncertain,confirm,refresh,reset,run,command,
    feedback:(failure||uncertain&&!busy)&&<p role="alert" className={s.alert}>{failure||'Chưa xác định kết quả. Đóng ngăn và kiểm tra lại trước khi gửi.'}</p>}
}
export type SystemState<T>=ReturnType<typeof useSystem<T>>
export function Shell<T>({ui,title,children,actions,drawer,editing=false}:{
  ui:SystemState<T>;title:string;children:ReactNode;actions?:ReactNode;drawer?:ReactNode;editing?:boolean
}){
  return <DeskPage section="accounts" user={ui.user} readOnly={false} busy={ui.busy||editing||!!drawer} refresh={ui.refresh}>
    <main className={s.page}><SystemNav user={ui.user}/>
      <header data-system-actions={!!ui.data&&!!actions}><h1>{title}</h1>{ui.data&&actions}</header>
      {!drawer&&ui.feedback}
      {ui.data?children:ui.failure?<button className={s.retry} onClick={ui.refresh}>Tải lại</button>:
        <div className={s.loading} role="status" aria-label="Đang tải"><span/><span/><span/></div>}
      {drawer}{ui.confirm.modal}
    </main>
  </DeskPage>
}
export function Search({value,onChange,label}:{value:string;onChange:(v:string)=>void;label:string}){
  return <label className={s.search}><Icon name="search"/><input data-lookup type="search" aria-label={label} placeholder={label}
    value={value} onChange={e=>onChange(e.target.value)}/></label>
}
export function List<T>({rows,columns,render,empty,filters,reset,resetLabel='Xóa lọc'}:{resetLabel?:string;reset?:(()=>void)|undefined;rows:T[];columns:string[];render:(item:T)=>ReactNode;empty:string;filters?:ReactNode}){
  const [page,move]=useState(0),[size,resize]=useState(15)
  const count=rows.length,current=Math.min(page,Math.max(0,Math.ceil(count/size)-1))
  const start=current*size
  const body=useRef<HTMLDivElement>(null)
  useEffect(()=>{if(body.current)body.current.scrollTop=0},[current,size])
  return <section className={s.list} onKeyDown={event=>navigateResults(event,count===1)}>
    {filters&&<div className={s.filters} onChangeCapture={()=>move(0)}>{filters}
      {reset&&<ResetFilters className={s.resetFilters} label={resetLabel} reset={()=>{move(0);reset()}}/>}</div>}
    <div className={s.body} ref={body} role="region" aria-label={columns.join(', ')} tabIndex={0}>
      <table><thead><tr>{columns.map(c=><th key={c} scope="col">{c}</th>)}</tr></thead>
        <tbody>{rows.slice(start,start+size).map(render)}</tbody>
      </table>
      {!count&&<div className={s.empty}><Icon name="search"/><p>{empty}</p></div>}
    </div>
    <footer><span>{count?start+1+'–'+Math.min(start+size,count)+' / '+count:'0 bản ghi'}</span>
      <select aria-label="Số dòng mỗi trang" value={size} onChange={e=>{resize(+e.target.value);move(0)}}>
        {[15,30,50].map(n=><option key={n} value={n}>{n} dòng</option>)}
      </select>
      <button aria-label="Trang trước" disabled={!current} onClick={()=>move(current-1)}>‹</button>
      <b>{current+1}</b><button aria-label="Trang sau" disabled={start+size>=count} onClick={()=>move(current+1)}>›</button>
    </footer>
  </section>
}
