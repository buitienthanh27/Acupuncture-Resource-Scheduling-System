import {useEffect,useId,useRef,useState,type RefObject,type SyntheticEvent} from 'react'
import {createPortal} from 'react-dom'
import s from './Confirmation.module.css'

export type Ask = (decision:Decision)=>void
type Decision = {title:string; message:string; details?:React.ReactNode; compact?:boolean; action:string; run:()=>void; danger?:boolean; cancel?:string}

// Native modal backdrops target the dialog itself. A drag starting in content must never dismiss it.
export function useOutside(ref:RefObject<HTMLDialogElement|null>, dismiss:()=>void){
  const start=useRef(false)
  function outside(e:React.MouseEvent<HTMLDialogElement>){
    const box=ref.current!.getBoundingClientRect()
    return e.target===ref.current && (e.clientX<box.left||e.clientX>=box.right||e.clientY<box.top||e.clientY>=box.bottom)
  }
  return {
    onPointerDown:(e:React.PointerEvent<HTMLDialogElement>)=>{start.current=e.isPrimary&&e.button===0&&outside(e)},
    onPointerCancel:()=>{start.current=false},
    onClick:(e:React.MouseEvent<HTMLDialogElement>)=>{
      const close=start.current&&outside(e)
      start.current=false
      if(close){e.stopPropagation();dismiss()}
    },
    onCancel:(e:SyntheticEvent)=>{e.preventDefault();e.stopPropagation();dismiss()},
  }
}

export function Confirmation({value,cancel,accept,blocked}:{value:Decision;cancel:()=>void;accept:()=>void;blocked:boolean}){
  const ref=useRef<HTMLDialogElement>(null)
  const label=useId(),description=useId()
  const handlers=useOutside(ref,cancel)
  useEffect(()=>{
    const modal=ref.current!
    const source=document.activeElement
    if(modal.showModal)modal.showModal()
    else modal.open=true
    modal.querySelector<HTMLButtonElement>('footer button')?.focus()
    return ()=>{
      modal.close?.()
      if(source instanceof HTMLElement&&source.isConnected)source.focus({preventScroll:true})
    }
  },[])
  return createPortal(<dialog ref={ref} {...handlers} className={s.confirm} data-expanded={!!value.details&&!value.compact} role="alertdialog"
    aria-labelledby={label} aria-describedby={description} onKeyDown={e=>{
      e.stopPropagation()
      if(e.key==='Escape'){e.preventDefault();cancel()}
      if(e.key==='Tab'){
        const controls=ref.current!.querySelectorAll<HTMLElement>('button:enabled,input:enabled,textarea:enabled,select:enabled,a[href]')
        const first=controls[0],last=controls[controls.length-1]
        if(first&&last&&document.activeElement===(e.shiftKey?first:last)){
          e.preventDefault()
          const destination=e.shiftKey?last:first
          destination.focus()
        }
      }
    }}>
    <h2 id={label}>{value.title}</h2>
    <p id={description}>{value.message}</p>
    {value.details}
    <footer><button type="button" onClick={cancel}>{value.cancel??'Quay lại'}</button>
      <button type="button" className={value.danger?s.danger:s.primary} disabled={blocked} onClick={accept}>{value.action}</button>
    </footer>
  </dialog>,document.body)
}

export function useConfirmation(busy=false,scope?:string){
  const [pending,ask]=useState<Decision & {scope:string|undefined}>()
  // A decision captures its command. Never offer it for a different target or revision.
  const value=pending?.scope===scope?pending:undefined
  useEffect(()=>{if(pending&&!value)ask(undefined)},[pending,value])
  const submitted=useRef(false)
  function cancel(){if(!busy)ask(undefined)}
  function accept(){
    if(!value||busy||submitted.current)return
    submitted.current=true
    ask(undefined)
    value.run()
  }
  return {ask:(next:Decision)=>{if(!busy&&!value){submitted.current=false;ask({...next,scope})}},
    modal:value&&<Confirmation value={value} blocked={busy} cancel={cancel} accept={accept}/>}
}

export function useDrawer(ref:RefObject<HTMLDialogElement|null>,busy:boolean,close:()=>void,restored=false){
  const [dirty,mark]=useState(restored)
  const {modal,ask}=useConfirmation(busy)
  function leave(){
    if(busy||modal)return
    if(!dirty)return close()
    ask({title:'Bỏ thay đổi chưa lưu?',message:'Những thông tin vừa nhập sẽ mất nếu bạn đóng cửa sổ này.',
      cancel:'Tiếp tục nhập',action:'Bỏ thay đổi',danger:true,run:close})
  }
  const handlers=useOutside(ref,leave)
  return {leave,dirty,mark,ask,modal,bind:{...handlers,
    onChangeCapture:(e:SyntheticEvent)=>{
      if(e.target instanceof HTMLElement && e.target.closest('dialog')===ref.current && !e.target.closest('[data-no-dirty]'))mark(true)
    },
    onClickCapture:(e:SyntheticEvent)=>{
      if(e.target instanceof Element&&e.target.closest('[data-edit]'))mark(true)
    },
  }}
}

export function DeskModal({title,children,dismiss}:{title:string;children:React.ReactNode;dismiss?:()=>void}){
  const ref=useRef<HTMLDialogElement>(null),label=useId()
  const outside=useOutside(ref,()=>dismiss?.())
  useEffect(()=>{
    const node=ref.current!,source=document.activeElement
    if(node.showModal)node.showModal()
    else node.open=true
    node.querySelector('button')?.focus()
    return ()=>{node.close?.();if(source instanceof HTMLElement&&source.isConnected)source.focus()}
  },[])
  return createPortal(<dialog ref={ref} {...outside} className={s.confirm} aria-labelledby={label}>
    <h2 id={label}>{title}</h2>{children}
  </dialog>,document.body)
}
