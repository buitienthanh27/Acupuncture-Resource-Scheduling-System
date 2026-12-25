import type {ClosureOutcome,ClosureSummary} from './types'

export const outcomes:Record<ClosureOutcome,string>={
  COMPLETE:'Hoàn tất liệu trình',EARLY_STOP:'Kết thúc sớm',TRANSFER:'Chuyển viện',
}

export function ClosureFields({outcome,destination,busy,mayComplete,change}:{outcome:ClosureOutcome;destination:string;
  busy:boolean;mayComplete:boolean;change:(outcome:ClosureOutcome,destination:string)=>void}){
  return <>
    <label>Hình thức kết thúc<select value={outcome} disabled={busy}
      onChange={event=>change(event.target.value as ClosureOutcome,'')}>
      {Object.entries(outcomes).map(([value,name])=><option key={value} value={value}
        disabled={value==='COMPLETE'&&!mayComplete}>{name}</option>)}
    </select></label>
    {outcome==='TRANSFER'&&<label>Nơi chuyển đến (tùy chọn)<input value={destination} maxLength={120} disabled={busy}
      onChange={e=>change(outcome,e.target.value)}/></label>}
  </>
}

export function dateLabel(value:string){
  const [year,month,day]=value.split('-')
  return day+'/'+month+'/'+year
}
export function ClosureDetails({value}:{value:ClosureSummary}){
  return <>
    <p>{outcomes[value.outcome]} · {value.signer} · ký ngày {dateLabel(value.signedOn)}</p>
    <p>{value.decision}</p>
    {value.destination&&<p>Nơi chuyển đến {value.destination}</p>}
  </>
}
