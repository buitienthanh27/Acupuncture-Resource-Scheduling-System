import { Link, useInRouterContext } from 'react-router'
import type { ReactNode } from 'react'
import mark from '../../app/mark.svg'
import { roles, type Session } from './resources'
import { Icon } from './Art'
import s from './Resources.module.css'

export const sections = { stations:'Giường và máy',staff:'Nhân viên',calendar:'Lịch làm việc',procedures:'Thủ thuật',
  packages:'Gói điều trị','diagnosis-codes':'Mã bệnh',policies:'Chính sách',preferences:'Tùy chọn điều phối' }
export type Section = keyof typeof sections
function Jump({ to,active,children }:{to:string;active:boolean;children:ReactNode}) {
  const router = useInRouterContext()
  return router ? <Link to={to} aria-current={active?'page':undefined}>{children}</Link> :
    <a href={to} aria-current={active?'page':undefined}>{children}</a>
}
export function TopBar({user,readOnly,busy,refresh,catalog=false,intake=false,board=false,reports=false}:{
  user:Session|undefined;readOnly:boolean;busy:boolean;refresh():void;catalog?:boolean;intake?:boolean;board?:boolean;reports?:boolean
}) {
  return <header className={s.bar}>
    <strong><img src={mark} alt="" />ClinicFlow</strong>
    <nav aria-label="Phân hệ"><Jump to="/board" active={board}>Điều phối</Jump><Jump to="/intake" active={intake}>Tiếp nhận</Jump>
      <Jump to="/resources" active={!catalog&&!intake&&!board&&!reports}>Nguồn lực</Jump>
      <Jump to="/catalog" active={catalog}>Danh mục</Jump>
      {user?.roles.some(r=>['OWNER','ADMIN','TEAM_LEAD'].includes(r)) && <Jump to="/reports" active={reports}>Mô phỏng</Jump>}</nav>
    <div>{user && <button type="button" onClick={refresh} disabled={busy}><Icon name="history" />
      {busy ? 'Đang cập nhật' : 'Tải lại'}</button>}
      {user && <span>{user.roles.map(r=>roles[r]).join(' · ')}{readOnly && ' · Chỉ xem'}</span>}</div>
  </header>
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
