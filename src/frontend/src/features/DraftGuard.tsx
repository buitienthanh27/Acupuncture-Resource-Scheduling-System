import {createContext,useContext,useLayoutEffect,useState,type ReactNode} from 'react'
import {useBlocker} from 'react-router'
import {Confirmation,DeskModal} from './Confirmation'

type State='clean'|'editing'|'writing'
const Draft=createContext<((state:State)=>void)|null>(null)

// Only page-level edits need a route blocker. Native drawers already own their dismissal.
export function useDraft(dirty:boolean,busy:boolean){
  const report=useContext(Draft)
  useLayoutEffect(()=>{
    report?.(busy?'writing':dirty?'editing':'clean')
    return ()=>report?.('clean')
  },[dirty,busy,report])
}

export function DraftGuard({children}:{children:ReactNode}){
  const [state,report]=useState<State>('clean')
  const block=useBlocker(({nextLocation})=>state!=='clean'&&nextLocation.pathname!=='/login')
  const writing=state==='writing'
  return <Draft.Provider value={report}>{children}
    {block.state==='blocked'&&(writing?<DeskModal title="Đang xử lý dữ liệu" dismiss={block.reset}><p>Chờ thao tác hoàn tất trước khi chuyển trang.</p><button onClick={block.reset}>Ở lại</button></DeskModal>:<Confirmation value={{
      title:'Bỏ thay đổi chưa lưu?',
      message:'Dữ liệu đang nhập sẽ mất nếu bạn chuyển trang.',
      action:'Bỏ thay đổi',danger:true,cancel:'Tiếp tục nhập',run:block.proceed
    }} blocked={false} cancel={block.reset} accept={block.proceed}/>)}
  </Draft.Provider>
}
