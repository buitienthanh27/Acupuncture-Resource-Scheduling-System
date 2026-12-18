import {Link,useInRouterContext} from 'react-router'
import {useEffect,useRef,useState,type ReactNode} from 'react'
import mark from '../../app/mark.svg'
import {AccountMenu} from '../account/Session'
import {useOutside} from '../Confirmation'
import {canManage,type Session} from './resources'
import {Icon} from './Art'
import s from './Sidebar.module.css'

const sectionsByGroup=[
  ['Vận hành',[['board','Điều phối','grid','/board'],['intake','Tiếp nhận','person','/intake'],['resources','Nguồn lực','bed','/resources']]],
  ['Phân tích',[['daily','Báo cáo','chart','/reports/daily'],['reports','Mô phỏng','sim','/reports']]],
  ['Quản trị',[['catalog','Danh mục','book','/catalog'],['accounts','Tài khoản','users','/users'],['audit','Nhật ký','audit','/audit']]]
] as const

const restrictedSections=[
  ['all','Tất cả','list'],['stations','Nguồn lực','bed'],['history','Lịch sử','book'],
  ['users','Tài khoản','users'],['exports','Báo cáo','chart'],['pending','Chưa khớp','audit']
] as const

type SidebarProps={
  recoveryTab?:string;exitReview?():void
  user:Session|undefined;readOnly:boolean;busy:boolean;refresh():void
  catalog?:boolean;intake?:boolean;board?:boolean;reports?:boolean;accounts?:boolean;daily?:boolean;audit?:boolean;ops?:boolean
}
let desktopFolded=false
function compactScreen(){return window.matchMedia?.('(max-width: 1239px)').matches??false}

export function Sidebar(props:SidebarProps){
  const {user,readOnly,busy,refresh}=props
  const [compact,size]=useState(compactScreen)
  const [folded,fold]=useState(desktopFolded)
  const [overlay,open]=useState(false)
  const dialog=useRef<HTMLDialogElement>(null)
  const toggle=useRef<HTMLButtonElement>(null)
  const handlers=useOutside(dialog,()=>open(false))
  const small=compact?!overlay:folded
  const manager=user&&canManage(user)
  const current=props.ops?'ops':props.audit?'audit':props.accounts?'accounts':props.daily?'daily':
    props.reports?'reports':props.board?'board':props.intake?'intake':props.catalog?'catalog':'resources'
  useEffect(()=>{
    const mq=window.matchMedia?.('(max-width: 1239px)')
    function resize(){size(compactScreen());open(false)}
    mq?.addEventListener('change',resize)
    return ()=>mq?.removeEventListener('change',resize)
  },[])
  useEffect(()=>{
    if(!overlay)return
    const node=dialog.current!
    node.showModal()
    node.querySelector<HTMLElement>('[aria-current=page]')?.focus()
    return ()=>{node.close();toggle.current?.focus({preventScroll:true})}
  },[overlay])
  function expand(){
    if(compact)open(!overlay)
    else{desktopFolded=!folded;fold(desktopFolded)}
  }
  const label=small?'Mở rộng menu':'Thu gọn menu'
  const content=<div className={s.panel} data-small={small}>
    <div className={s.brand}><img src={mark} alt="ClinicFlow"/><strong aria-hidden="true">ClinicFlow</strong></div>
    <nav aria-label="Phân hệ" onClick={e=>{if(overlay&&e.target instanceof Element&&e.target.closest('a'))open(false)}}>
      {props.recoveryTab?<div>
        <span>Đối chiếu</span>
        {restrictedSections.filter(([id])=>id!=='users'||user?.roles.includes('OWNER')).map(([id,title,icon])=><Jump key={id} active={props.recoveryTab===id}
          to={'/ops/recovery?tab='+id}><Icon name={icon}/><span>{title}</span></Jump>)}
      </div>:sectionsByGroup.map(([group,items])=><div key={group}>
        <span>{group==='Quản trị'&&!manager?'Tra cứu':group}</span>
        {items.map(([id,title,icon,to])=>{
          if((id==='audit'||id==='accounts')&&!manager)return null
          if((id==='daily'||id==='reports')&&!user?.roles.some(r=>['OWNER','ADMIN','TEAM_LEAD'].includes(r)))return null
          return <Jump key={id} to={to} active={current===id}><Icon name={icon}/><span>{title}</span>
            {id==='catalog'&&user&&!manager&&<small aria-hidden="true">Chỉ xem</small>}</Jump>
        })}
      </div>)}
    </nav>
    <div className={s.actions}>
      <button ref={toggle} type="button" onClick={expand} aria-expanded={!small} aria-label={label} title={label}>
        <Icon name={small?'expand':'fold'}/><span>{label}</span>
      </button>
      {user&&<button type="button" onClick={refresh} disabled={busy} aria-label={busy?'Đang cập nhật':'Tải lại'} title={busy?'Đang cập nhật':'Tải lại'}>
        <Icon name="reload"/>
      </button>}
    </div>
    {props.exitReview?<button type="button" className={s.exit} onClick={props.exitReview}>Đăng xuất</button>:user&&<AccountMenu user={user} readOnly={readOnly} small={small} active={!!props.ops}/>}
  </div>
  return <aside className={s.side} data-small={compact||folded} aria-label="Điều hướng chính">
    {overlay?<dialog className={s.overlay} ref={dialog} aria-label="Điều hướng mở rộng" {...handlers}>{content}</dialog>:content}
  </aside>
}

export const sections = { stations:'Giường và máy',staff:'Nhân viên',calendar:'Lịch làm việc',procedures:'Thủ thuật',
  packages:'Gói điều trị','diagnosis-codes':'Mã bệnh',policies:'Chính sách',preferences:'Tùy chọn điều phối' }
export type Section = keyof typeof sections
function Jump({ to,active,children }:{to:string;active:boolean;children:ReactNode}) {
  const router = useInRouterContext()
  return router ? <Link to={to} aria-current={active?'page':undefined}>{children}</Link> :
    <a href={to} aria-current={active?'page':undefined}>{children}</a>
}
export function ResourceLinks({current}:{current:Section}) {
  return <><Jump to="/resources" active={current==='stations'}>Giường và máy</Jump>
    <Jump to="/resources?tab=staff" active={current==='staff'}>Nhân viên</Jump>
    <Jump to="/resources?tab=calendar" active={current==='calendar'}>Lịch làm việc</Jump></>
}
export function CatalogLinks({current}:{current:Section}) {
  return <>{(['procedures','packages','diagnosis-codes','policies','preferences'] as const).map(k=>
    <Jump key={k} to={'/catalog?tab='+k} active={k===current}>{sections[k]}</Jump>)}</>
}
