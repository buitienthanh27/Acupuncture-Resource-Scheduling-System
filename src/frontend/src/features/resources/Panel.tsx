import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import type { Controls } from './useAdministration'
import { Icon } from './Art'
import s from './Resources.module.css'

export const format = new Intl.DateTimeFormat('vi-VN',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Ho_Chi_Minh'})
export const matchText=(value:string,query:string)=>{
  const norm=(t:string)=>t.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('đ','d')
  return norm(value).includes(norm(query))
}
export function Search({query,set,label,children}:{query:string;set(v:string):void;label:string;children:ReactNode}) {
  return <div className={s.filters}><label><Icon name="search"/><input type="search" placeholder={label}
    aria-label={label} value={query} onChange={e=>set(e.target.value)}/></label>{children}</div>
}
export function Summary({rows}:{rows:[string,ReactNode][]}) {
  return <div className={s.summary}>{rows.map(([k,v])=><p key={k}>{k}<strong>{v}</strong></p>)}</div>
}
export function Feedback({ui}:{ui:Controls}) {
  return ui.issue ? <div role="alert" className={s.warning}><Icon name="alert"/><span>{ui.issue.text}</span>
    {ui.issue.reload && <button type="button" disabled={ui.busy} onClick={ui.reload}>Tải lại để đối chiếu</button>}</div> : null
}
export function Comparison({rows}:{rows:[string,ReactNode,ReactNode][]}) {
  return <div className={s.compare}><table><thead><tr><th>Nội dung</th><th>Hiện tại</th><th>Đề xuất</th></tr></thead>
    <tbody>{rows.map(([k,a,b])=><tr key={k} data-change={a!==b}><th>{k}</th><td>{a}</td><td>{b}</td></tr>)}</tbody></table></div>
}
interface PanelProps {
  title:string; subtitle:string; close():void; children:ReactNode; ui:Controls
  action?:string|undefined; commit?(reason:string):void; invalid?:boolean; wide?:boolean; danger?:boolean
  extra?:ReactNode; stale?:boolean
}
export function Panel({title,subtitle,children,close,ui,action,commit,invalid,wide,danger,extra,stale}:PanelProps) {
  const ref=useRef<HTMLDialogElement>(null)
  const id=useId()
  const [reason,setReason]=useState('')
  const [accepted,accept]=useState<string>()
  const blocked=ui.busy || invalid || ui.issue?.reload || (stale && accepted!==ui.revision)
  useEffect(()=>{
    const node=ref.current!
    const source=document.activeElement as HTMLElement|null
    const media=window.matchMedia?.('(max-width: 1200px)')
    function open(){
      if(node.open) node.close?.()
      if((wide || media?.matches) && node.showModal) node.showModal()
      else node.setAttribute('open','')
      node.querySelector('button')?.focus()
    }
    open()
    media?.addEventListener('change',open)
    return ()=>{
      media?.removeEventListener('change',open)
      node.close?.()
      if(source?.isConnected) source.focus({preventScroll:true})
    }
  },[wide])
  useEffect(()=>{
    if(ui.issue) ref.current?.querySelector<HTMLElement>('[role=alert]')?.scrollIntoView?.({block:'nearest'})
  },[ui.issue])
  return <dialog ref={ref} className={s.drawer} data-wide={!!wide} aria-labelledby={id}
    onCancel={e=>{e.preventDefault();if(!ui.busy) close()}}
    onKeyDown={e=>{
      if(e.key==='Escape'&&!e.nativeEvent.isComposing){e.preventDefault();if(!ui.busy) close()}
      if(e.key==='Tab' && e.currentTarget.matches(':modal')) {
        const all=e.currentTarget.querySelectorAll<HTMLElement>('button:enabled,input:enabled,select:enabled,textarea:enabled')
        const a=all[0],b=all[all.length-1]
        if(a && b && e.target===(e.shiftKey?a:b)){e.preventDefault();(e.shiftKey?b:a).focus()}
      }
    }}>
    <form onSubmit={e=>{e.preventDefault();if(!blocked && reason.trim() && action) commit?.(reason.trim())}}>
      <div className={s.panelHead}><div><h2 id={id}>{title}</h2><small>{subtitle}</small></div>
        <button type="button" aria-label="Đóng ngăn" disabled={ui.busy} onClick={close}><Icon name="close"/></button></div>
      <div className={s.body}><Feedback ui={ui}/>
        <fieldset disabled={ui.busy}>{children}
          {action && <label className={s.field}>Lý do
            <textarea required rows={2} maxLength={255} value={reason} onChange={e=>setReason(e.target.value)}/>
          </label>}
          {stale && <label className={s.warning}><input type="checkbox" checked={accepted===ui.revision}
            onChange={e=>accept(e.target.checked?ui.revision:undefined)}/>Tôi đã đối chiếu dữ liệu mới với bản nháp</label>}
        </fieldset>
      </div>
      <footer><button disabled={ui.busy} type="button" onClick={close}>{action?'Hủy':'Đóng'}</button>{extra}
        {action && <button className={danger?s.danger:s.primary} type="submit" disabled={!!blocked || !reason.trim()}>
          <Icon name="check"/>{ui.busy?'Đang xử lý…':action}</button>}</footer>
    </form>
  </dialog>
}
