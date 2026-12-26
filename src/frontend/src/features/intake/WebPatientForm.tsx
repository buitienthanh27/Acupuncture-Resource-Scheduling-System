import LocalDateField from '../../components/LocalDateField'
import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import usePatientFieldErrors from '../../hooks/usePatientFieldErrors'
import type {PatientDraft as Draft} from '../../types/patient.type'
import {useDrawer} from '../Confirmation'
import {useEditorState} from '../account/EditorMemory'
import {ApiError} from '../resources/api'
import type {Session} from '../resources/resources'
import {deskPost,deskProblem,displayDay,localDay,type DeskState,type Review} from './web-desk'
import base from '../resources/Resources.module.css'
import s from './WebDesk.module.css'

const empty:Draft={displayName:'',phone:'',birthYear:'',birthDate:'',unknown:false}

export function WebPatientForm({user,state,term,arrive,busy,close,save,lookup,canLookup,canReceive}:{
  user:Session;state:DeskState;term:string;arrive:boolean;busy:boolean;close:()=>void;
  save:(draft:object,arrive:boolean)=>Promise<boolean>;lookup:(id:string)=>void;canLookup:boolean;canReceive:boolean
}){
  const ref=useRef<HTMLDialogElement>(null),running=useRef(false)
  const nameField=useRef<HTMLInputElement>(null)
  const [draft,set,restored]=useEditorState<Draft>('patients-create-draft',{...empty,displayName:/\p{L}/u.test(term)?term:''})
  const [number,setNumber]=useState('')
  const [review,setReview]=useState<Review|null>(null),[seen,setSeen]=useState(0)
  const [matchedNumber,foundNumber]=useState(false)
  const [notice,report]=useState(''),[loading,wait]=useState(false)
  const [fileOnly,setFileOnly]=useEditorState('patients-create-file-only',!arrive)
  const drawer=useDrawer(ref,busy||loading,close,restored)
  useEffect(()=>{
    const dialog=ref.current!,trigger=document.activeElement
    dialog.showModal()
    nameField.current?.focus({preventScroll:true})
    return ()=>{dialog.close();if(trigger instanceof HTMLElement&&trigger.isConnected)trigger.focus()}
  },[])
  const reviewPanel=useRef<HTMLElement>(null)
  useLayoutEffect(()=>{
    if(!review?.items.length||loading)return
    reviewPanel.current?.focus({preventScroll:true})
    reviewPanel.current?.scrollIntoView({block:'start'})
  },[review,loading])
  function resetReview(){
    setReview(null);setSeen(0);foundNumber(false);report('')
  }
  function edit<K extends keyof Draft>(key:K,value:Draft[K]){
    set(current=>({...current,[key]:value}))
    resetReview()
  }
  const identity={displayName:draft.displayName.trim(),phone:draft.phone.trim()||undefined,
    birthYear:!draft.unknown && !draft.birthDate && draft.birthYear?Number(draft.birthYear):undefined,
    birthDate:!draft.unknown && draft.birthDate?draft.birthDate:undefined,nationalId:number||undefined}
  const today=localDay.format(state.now)
  const {field,errors,touched,prefix,invalid:missing}=usePatientFieldErrors(draft,number,today)
  const error=(key:keyof typeof errors)=>touched[key]&&errors[key]?
    <span className={s.fieldError} id={prefix+key} role="alert">{errors[key]}</span>:null
  async function prepare(cursor?:string){
    if(running.current||missing)return
    running.current=true
    wait(true);report('')
    try{
      const next=await deskPost<Review>(user,'patients/duplicate-review',{...identity,cursor})
      setReview(next);setSeen(count=>(cursor?count:0)+next.items.length)
      foundNumber(previous=>(!!cursor&&previous)||next.items.some(row=>row.numberMatched))
      return next
    }catch(e){
      if(e instanceof ApiError&&[403,409].includes(e.status)){setReview(null);setSeen(0);foundNumber(false)}
      report(deskProblem(e))
    }finally{running.current=false;wait(false)}
  }
  function write(proof?:string|null){
    const submit=async()=>{
      const saved=await save({...identity,identityChecked:true,unknownYear:draft.unknown||undefined,
        reviewProof:proof??undefined},!fileOnly)
      if(saved)drawer.mark(false)
      else if(proof){setReview(null);setSeen(0)}
    }
    if(seen)drawer.ask({title:'Xác nhận người bệnh khác',
      message:`Đã mở ${seen.toLocaleString('vi-VN')} hồ sơ để đối chiếu. Xác nhận thông tin đang nhập thuộc về một người khác.`,
      action:fileOnly?'Lưu hồ sơ':'Tạo và tiếp nhận',run:()=>void submit()})
    else void submit()
  }
  const closed=!fileOnly&&(!state.accepting||!state.windowKey)
  return <dialog ref={ref} {...drawer.bind} className={s.drawer} aria-labelledby="web-patient-title">
    <form onSubmit={e=>{
      e.preventDefault()
      if(busy||loading||missing||closed||matchedNumber||review?.cursor)return
      if(review?.proof||!canLookup){write(review?.proof);return}
      void prepare().then(value=>{if(value?.proof&&!value.items.length)write(value.proof)})
    }}>
      <header className={s.panelHeader}>
        <div><h2 id="web-patient-title">{fileOnly?'Tạo hồ sơ bệnh nhân':'Tạo và tiếp nhận'}</h2>
          <p>{fileOnly?'Lưu vào Danh sách bệnh nhân':'Lưu hồ sơ và ghi nhận có mặt tại quầy'}</p></div>
        <button type="button" onClick={drawer.leave} disabled={busy||loading}>Đóng</button>
      </header>
      <div className={s.drawerBody}>
        {restored&&<p role="status" className={s.subtle}>Đã khôi phục nháp. Nhập lại số căn cước nếu cần và đối chiếu trước khi lưu.</p>}
        <fieldset hidden={!!review&&seen>0} disabled={busy||loading}>
          <div><label>Họ và tên<input ref={nameField} {...field('name')} required maxLength={120}
            value={draft.displayName} onChange={e=>edit('displayName',e.target.value)}/></label>{error('name')}</div>
          <div><label>Điện thoại <small>Không bắt buộc</small><input {...field('phone')} type="tel" maxLength={30}
            value={draft.phone} onChange={e=>edit('phone',e.target.value)}/></label>{error('phone')}</div>
          <label className={s.check}><input type="checkbox" checked={draft.unknown} onChange={e=>edit('unknown',e.target.checked)}/> Chưa rõ năm sinh</label>
          {!draft.unknown&&<div><div className={s.fields}>
            <label>Ngày sinh<LocalDateField {...field('birth')} type="date" min="1900-01-01" max={today} disabled={!!draft.birthYear} value={draft.birthDate} onValue={value=>edit('birthDate',value)}/></label>
            <label>Năm sinh<input {...field('birth')} type="number" min={1900} max={today.slice(0,4)} disabled={!!draft.birthDate} value={draft.birthYear} onChange={e=>edit('birthYear',e.target.value)}/></label>
          </div>{error('birth')}</div>}
          {canLookup&&<div><label>Số căn cước <small>Không bắt buộc</small><input {...field('number')} inputMode="numeric" autoComplete="off"
            value={number} pattern="[0-9]{12}" maxLength={12} onChange={e=>{setNumber(e.target.value);resetReview()}}/></label>{error('number')}</div>}
        </fieldset>
        <section ref={reviewPanel} className={s.reviewPanel} tabIndex={-1} aria-label="Đối chiếu hồ sơ nghi trùng">
          {notice&&<p role="alert" className={s.warning}>{notice}</p>}
          {matchedNumber&&<p role="status" className={s.warning}>Số căn cước đã có hồ sơ. Kiểm tra thông tin và chọn hồ sơ đã có.</p>}
          {review&&seen>0&&<>
            <div className={s.reviewSummary}>
              <button type="button" disabled={loading||busy} onClick={()=>{
                resetReview()
                requestAnimationFrame(()=>nameField.current?.focus())
              }}>Sửa thông tin</button>
              <small>Thông tin đang nhập</small>
              <strong>{identity.displayName}</strong>
              <span>{identity.birthDate?displayDay(identity.birthDate):identity.birthYear??'Chưa rõ năm sinh'}
                {identity.phone&&' · •••• '+identity.phone.slice(-4)}</span>
            </div>
            <h3>Hồ sơ cần đối chiếu</h3>
            <p role="status">Đã mở {seen.toLocaleString('vi-VN')} hồ sơ{review.cursor?' · Còn hồ sơ':' · Đã đến trang cuối'}</p>
            <ul className={s.reviewList}>{review.items.map(p=>{
              const entered=identity.birthDate?.slice(0,4)??identity.birthYear
              const known=p.birthDate?.slice(0,4)??p.birthYear
              const differs=identity.birthDate&&p.birthDate?identity.birthDate!==p.birthDate:
                !!entered&&!!known&&String(entered)!==String(known)
              return <li key={p.id}>
              <div><strong>{p.displayName}</strong><small>{p.internalCode} · {p.birthDate?displayDay(p.birthDate):p.birthYear??'Chưa rõ năm sinh'}
                {p.phoneTail&&` · •••• ${p.phoneTail}`}</small>
                {p.numberMatched&&<small className={s.match}>Trùng số căn cước</small>}
                {differs&&<small className={s.mismatch}>Thông tin ngày sinh khác</small>}</div>
              <button type="button" disabled={busy||loading} onClick={()=>drawer.ask({
                title:'Mở hồ sơ đã có?',message:'Nháp tạo mới sẽ được bỏ.',
                action:'Mở hồ sơ',run:()=>lookup(p.internalCode)})}>Chọn hồ sơ</button>
            </li>})}</ul>
            {seen>review.items.length&&<button type="button" disabled={loading||busy} onClick={()=>void prepare()}>Về trang đầu</button>}
          </>}
        </section>
        {closed&&<div className={s.warning}><p>Ca đã ngừng nhận. Anh/chị có thể lưu hồ sơ để tiếp nhận sau.</p>
          <button type="button" disabled={busy||loading} onClick={()=>setFileOnly(true)}>Chuyển sang chỉ lưu hồ sơ</button></div>}
      </div>
      <footer className={s.panelHeader}>
        <button type="button" disabled={busy||loading} onClick={drawer.leave}>Hủy</button>
        {review?.cursor&&<button type="button" className={base.primary} disabled={loading||busy}
          onClick={()=>void prepare(review.cursor!)}>Xem trang tiếp</button>}
        <button type="submit" className={review?.cursor?'':base.primary} disabled={busy||loading||missing||closed||matchedNumber||!!review?.cursor}>
          {loading?'Đang đối chiếu…':busy?'Đang lưu…':review?.proof||!canLookup?(fileOnly?'Lưu hồ sơ':'Tạo và tiếp nhận'):'Kiểm tra và lưu'}
        </button>
        {fileOnly&&arrive&&canReceive&&state.accepting&&<button type="button" disabled={busy||loading} onClick={()=>setFileOnly(false)}>Quay lại tiếp nhận</button>}
      </footer>
    </form>
    {drawer.modal}
  </dialog>
}
