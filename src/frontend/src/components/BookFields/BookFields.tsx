import SearchSelect from '../SearchSelect'
import RecordDiffViewer,{type DiffField} from '../RecordDiffViewer'
import type {BookCatalog,BookEntry,Duration} from '../../types/order-draft.type'
import s from './BookFields.module.css'

export function OrderScope({value,change}:{value:Duration|'';change:(v:Duration)=>void}){
  return <fieldset className={s.scope}><legend>Áp dụng chỉ định</legend>
    {(['VISIT','COURSE'] as const).map(v=><label key={v} data-selected={value===v}>
      <input type="radio" name="order-scope" checked={value===v} onChange={()=>change(v)}/>
      {v==='VISIT'?'Chỉ buổi này':'Từ buổi này đến hết đợt'}
    </label>)}
  </fieldset>
}

export function BookComparison({catalog,before,entry}:{catalog:BookCatalog;before:BookEntry;entry:BookEntry}){
  const text=(name:keyof Omit<BookEntry,'procedures'>,e:BookEntry)=>{
    const id=e[name]
    if(!id)return null
    if(name==='source'||name==='total')return String(id)
    const list=name==='packageId'?catalog.packages:name==='diagnosisId'?catalog.diagnoses:catalog.primaryGroups
    const item=list.find(x=>x.id===id)
    return item?(name==='diagnosisId'?item.code+' · ':'')+item.name:'Mục đã thay đổi'
  }
  const labels={primaryGroupId:'Nhóm bệnh',diagnosisId:'Mã bệnh',packageId:'Gói',total:'Số buổi',source:'Căn cứ'}
  const fields:DiffField[]=(Object.keys(labels) as (keyof typeof labels)[]).map(id=>({
    id,label:labels[id],before:text(id,before),after:text(id,entry)
  }))
  for(const id of new Set([...before.procedures,...entry.procedures])){
    const title=catalog.methods.find(m=>m.procedureId===id)?.name??'Thủ thuật đã thay đổi'
    const from=before.procedures.indexOf(id),to=entry.procedures.indexOf(id)
    fields.push({id,label:from<0?'Thêm thủ thuật':to<0?'Bỏ thủ thuật':from===to?'Giữ':'Đổi thứ tự',
      before:from<0?null:(from+1)+'. '+title,after:to<0?null:(to+1)+'. '+title})
  }
  return <RecordDiffViewer compact title="Đối chiếu theo sổ" fields={fields} beforeLabel="Bác sĩ chuyển" afterLabel="Hồ sơ nhập"/>
}

type Props={catalog:BookCatalog;packageId:string;ids:string[];total:string;fixed:boolean;editing:boolean
  change:(id:string,ids:string[],total:string)=>void;finish?:()=>void}
export default function BookFields({catalog,packageId,ids,total,fixed,editing,change,finish}:Props){
  const invalid=!Number.isSafeInteger(+total)||+total<1
  const showError=invalid&&!!(total||packageId)
  return <>
    <div className={s.fieldPair}>
      <label>Gói điều trị<SearchSelect value={packageId} onChange={e=>{
        const p=catalog.packages.find(x=>x.id===e.target.value)
        change(e.target.value,p?.procedureIds??ids,fixed||!p?total:String(p.defaultSessions??''))
      }}><option value="">Không dùng gói</option>{catalog.packages.map(p=>
        <option key={p.id} disabled={'available' in p?!p.available:!p.procedureIds.every(id=>catalog.methods.some(m=>m.procedureId===id))}
          value={p.id}>{p.name} · {p.code}</option>)}</SearchSelect></label>
      <div className={s.total}>
        <label>Tổng số buổi<input type="number" min={1} value={total} readOnly={fixed}
          aria-invalid={showError} aria-describedby={showError?'rx-total-error':undefined}
          onChange={e=>change(packageId,ids,e.target.value)}/></label>
        {showError&&<span id="rx-total-error" role="alert" className={s.error}>Nhập số buổi nguyên từ 1 trở lên.</span>}
      </div>
    </div>
    {editing&&<>
      {ids.map((id,i)=>{
        const m=catalog.methods.find(m=>m.procedureId===id)
        return <div className={s.item} key={id}>
          <span>{i+1}. {m?.name??'Cần chọn lại'}</span><small>{m?.totalMinutes} phút</small>
          <button aria-label={'Bỏ '+m?.name} onClick={()=>change(packageId,ids.filter(item=>item!==id),total)}>Bỏ</button>
        </div>
      })}
      <SearchSelect aria-label="Thêm thủ thuật" value="" onChange={e=>change(packageId,[...ids,e.target.value],total)}>
        <option value="" disabled>Thêm cuối danh sách</option>
        {catalog.methods.filter(m=>!ids.includes(m.procedureId)).map(m=><option key={m.procedureId} value={m.procedureId}>{m.name}</option>)}
      </SearchSelect>
      {finish&&<button className={s.finish} disabled={invalid} onClick={finish}>Xong</button>}
    </>}
  </>
}
