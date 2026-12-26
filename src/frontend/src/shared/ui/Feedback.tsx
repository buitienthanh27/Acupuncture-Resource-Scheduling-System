import {useLocation} from 'react-router'
import {createContext,useCallback,useContext,useEffect,useRef,useState,type ReactNode} from 'react'
import {Icon} from '../../features/resources/Art'
import s from './Feedback.module.css'

const noToast=()=>{}
const Notify=createContext<(message:string)=>void>(noToast)
export const useNotify=()=>useContext(Notify)

// Only confirmed success can disappear. Keep follow-up actions visible in the workspace.
export function useSaveNotice(){
  const toast=useNotify()
  const [notice,setNotice]=useState('')
  const show=useCallback((message:string,success=false)=>{
    if(success&&toast!==noToast){
      setNotice('')
      toast(message)
    }else setNotice(message)
  },[toast])
  return [notice,show] as const
}
type Notice={id:number;message:string}
const compact=()=>window.matchMedia('(max-width: 680px)').matches||!!document.querySelector('[data-clinical-workspace]')

function Status({notice,remove}:{notice:Notice;remove:(id:number)=>void}){
  const [hover,over]=useState(false),[focus,inside]=useState(false)
  useEffect(()=>{
    if(hover||focus)return
    const timer=window.setTimeout(()=>remove(notice.id),3000)
    return ()=>window.clearTimeout(timer)
  },[notice,remove,hover,focus])
  return <div className={s.toast} role="status" onPointerEnter={()=>over(true)} onPointerLeave={()=>over(false)}
    onFocus={()=>inside(true)} onBlur={()=>inside(false)}>
    <Icon name="ready"/><span>{notice.message}</span>
    <button type="button" aria-label="Đóng thông báo" onClick={()=>remove(notice.id)}><Icon name="close"/></button>
  </div>
}
export function Feedback({children}:{children:ReactNode}){
  const [queue,update]=useState<Notice[]>([])
  const [paused,pause]=useState(false)
  const [small,size]=useState(false)
  const seq=useRef(0)
  const {key}=useLocation()
  useEffect(()=>{update(values=>values.length?[]:values)},[key])
  const notify=useCallback((message:string)=>{
    const next={id:++seq.current,message}
    const limit=compact()?1:2
    update(values=>values.some(v=>v.message===message)?values:[...values,next].slice(-limit))
  },[])
  const remove=useCallback((id:number)=>update(values=>values.filter(v=>v.id!==id)),[])
  useEffect(()=>{
    if(!queue.length)return
    const mq=window.matchMedia('(max-width: 680px)')
    const sync=()=>{pause(!!document.querySelector('dialog[open]'));size(compact())}
    const watcher=new MutationObserver(sync)
    watcher.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open']})
    mq.addEventListener('change',sync)
    sync()
    return ()=>{watcher.disconnect();mq.removeEventListener('change',sync)}
  },[queue.length])
  return <Notify.Provider value={notify}>{children}
    {!paused&&queue.length>0&&<div className={s.stack} data-toast-stack>
      {queue.slice(small?-1:-2).map(n=><Status key={n.id} notice={n} remove={remove}/>)}
    </div>}
  </Notify.Provider>
}
