import {useEffect,useId,useRef,useState,type ReactNode,type ButtonHTMLAttributes} from 'react'
import {useOutside} from '../Confirmation'
import {Icon} from '../resources/Art'
import b from '../resources/Resources.module.css'
import w from './Work.module.css'
import type {Timer} from './types'

// Each new GET provides the clock anchor. Never count ticks or write an automatic completion.
export function useClock(server:number,period=1000){
  const [clock,update]=useState({server,now:server})
  useEffect(()=>{
    const start=performance.now()
    function sync(){update({server,now:server+performance.now()-start})}
    const timer=window.setInterval(sync,period)
    document.addEventListener('visibilitychange',sync)
    return ()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',sync)}
  },[server,period])
  return clock.server===server?clock.now:server
}

export function duration(ms:number){
  const seconds=Math.max(0,Math.ceil(ms/1000))
  return [Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':')
}

export function Running({timers,server,select,disabled}:{timers:Timer[];server:number;select:(id:string)=>void;disabled:boolean}){
  const now=useClock(server)
  return <div className={w.running} aria-label="Việc khác đang theo dõi">
    {timers.map(t=><button key={t.stepId} disabled={disabled} data-due={now>=t.end} onClick={()=>select(t.visitId)}>
      {t.bed} · {t.method} <strong>{t.paused?'Đã dừng':now>=t.end?'Đến hạn':duration(t.end-now)}</strong>
    </button>)}
  </div>
}

export function Action({busy,children,disabled,type='button',className='',...rest}:ButtonHTMLAttributes<HTMLButtonElement>&{busy:boolean}){
  return <button {...rest} type={type} className={b.primary+' '+className} disabled={busy||disabled} aria-busy={busy}>
    {busy?'Đang ghi…':children}
  </button>
}

export function Sheet({title,children,dismiss,busy=false,footer}:{title:string;children:ReactNode;dismiss:()=>void;busy?:boolean;footer?:ReactNode}){
  const ref=useRef<HTMLDialogElement>(null),id=useId()
  const outside=useOutside(ref,()=>{if(!busy)dismiss()})
  useEffect(()=>{
    const source=document.activeElement,dialog=ref.current!
    dialog.showModal()
    return ()=>{dialog.close();if(source instanceof HTMLElement&&source.isConnected)source.focus({preventScroll:true})}
  },[])
  return <dialog className={w.sheet} ref={ref} aria-labelledby={id} {...outside}>
    <header><h2 id={id}>{title}</h2>
      <button aria-label="Đóng chi tiết" disabled={busy} onClick={dismiss}><Icon name="close"/></button>
    </header>
    <div className={w.sheetBody}>{children}</div>
    {footer&&<footer className={w.sheetFoot}>{footer}</footer>}
  </dialog>
}
