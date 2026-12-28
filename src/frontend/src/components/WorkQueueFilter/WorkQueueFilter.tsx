import s from './WorkQueueFilter.module.css'

export default function WorkQueueFilter<T extends string>({items,value,choose,busy}:{
  items:readonly {id:T;label:string;count:number}[];value:T;choose:(id:T)=>void;busy:boolean
}){
  return <div className={s.group} role="group" aria-label="Lọc công việc">
    {items.map(({id,label,count})=><button type="button" key={id} disabled={busy} aria-pressed={id===value}
      onClick={()=>choose(id)}>{label} · {count}</button>)}
  </div>
}
