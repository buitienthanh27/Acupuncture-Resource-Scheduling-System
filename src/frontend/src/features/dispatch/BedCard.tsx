import {memo} from 'react'
import {Equipment,Icon} from '../resources/Art'
import {management,mounted,usage,type Bed} from '../resources/resources'
import {hour} from '../intake/desk'
import {current,cleanedAt,deadline,forBed,pending,timer,usageOf} from './careState'
import {methods,person,titleOf,who,type Board,type Plan} from './dispatch'
import s from './Coordination.module.css'

const symbols={free:'ready',suggested:'arrow',held:'time',live:'work',late:'alert',clean:'clean',off:'lock',fault:'alert'} as const

type CardProps={
  code:string;zone:string;status:string;tone:keyof typeof symbols;name:string;detail:string;staff:string;time:string
  exam:boolean;machine:boolean;state:Bed['state'];occupied:boolean;highlight:boolean;disabled:boolean;id:string;onOpen:(id:string)=>void
}

// Keep the grid stable. Only update cards whose displayed values or controls changed.
export const BedCard=memo(function BedCard(p:CardProps){
  return <button type="button" className={s.card} data-bed={p.code} data-tone={p.tone} data-highlight={p.highlight}
    aria-disabled={p.disabled} onClick={p.disabled?undefined:()=>p.onOpen(p.id)}
    title={[p.code,p.zone,p.status,p.name,p.detail,p.staff,p.time].filter(Boolean).join(' · ')}>
    <span className={s.line}>
      <strong>{p.code}</strong>{p.zone&&<span className={s.zone}>{p.zone}</span>}
      <span className={s.state} key={p.status}><Icon name={symbols[p.tone]}/>{p.status}</span>
    </span>
    <span className={s.identity}>
      {!p.occupied&&<Equipment bed={{kind:p.exam?'EXAM_DESK':'TREATMENT_BED',state:p.state}} machine={p.machine}/>}
      <span><b>{p.name}</b>{p.detail&&<span>{p.detail}</span>}</span>
    </span>
    {(p.staff||p.time)&&<span className={s.line}><span>{p.staff}</span><strong>{p.time}</strong></span>}
  </button>
})

export function stationView(b:Board,bed:Bed,now:number,stale:boolean,plan?:Plan,fault?:string){
  const a=forBed(b,bed.id)
  const use=a&&usageOf(a,bed.id),exam=bed.kind==='EXAM_DESK'
  const treating=a?.bed===bed.id&&a.status!=='AWAITING_CLEANUP'
  const step=treating?current(a):undefined
  const next=treating&&a?pending(a):undefined
  const cleaning=!!use?.vacated||bed.state==='CLEANING'||a?.status==='AWAITING_CLEANUP'
  const cleanDue=cleanedAt(use)
  const v=a?person(b,a.visit):exam?b.visits.find(x=>x.examDesk===bed.id&&x.state==='IN_INITIAL_EXAM'):undefined
  const machine=mounted(b,bed)
  const offered=!stale&&!a&&!v&&bed.admin==='ACTIVE'&&bed.state==='READY'?plan:undefined
  const suggested=offered&&person(b,offered.visit)
  const direct=offered?.parts.find(p=>p.kind==='DIRECT'||p.kind==='SETUP_DIRECT')
  const due=step?.status==='PAUSED'||cleaning?null:deadline(step)??(a?.status==='IN_PROGRESS'&&!a.steps?a.finish:exam?v?.due:null)
  const late=!!due&&now>=due
  const cleanReady=!!cleanDue&&now>=cleanDue
  const issue=fault?.split(' · ')[0]||(use?.pausedAt?'Dừng vệ sinh':step?.status==='PAUSED'?'Tạm dừng':
    step&&!step.employee?'Thiếu giám sát':a?.review?'Xét lại lịch':'')
  const off=bed.admin!=='ACTIVE'
  const status=stale?'Chờ đồng bộ':issue|| (late?'Quá giờ':cleanReady?'Chờ xác nhận sạch':
    use?.cleaning?'Đang vệ sinh':use?.vacated?'Chờ dọn':off?management[bed.admin]:
    exam&&v?'Đang khám':offered?'Đề xuất':usage[bed.state])
  const tone:keyof typeof symbols=stale?'off':issue?'fault':late||cleanReady?'late':off?'off':cleaning?'clean':
    offered?'suggested':bed.state==='RESERVED'?'held':v||a||bed.state==='IN_TREATMENT'?'live':'free'
  const staff=cleaning?use?.cleaner:step?step.employee:next?.employee??a?.primary??v?.examiner??direct?.employee
  const time=stale?'':due?timer(due,now):cleanDue&&!cleanReady?timer(cleanDue,now):
    offered?'Dự kiến '+hour(offered.start):use?.cleaning?'Từ '+hour(use.cleaning):step?.start?'Từ '+hour(step.start):
    a&&!cleaning?'Dự kiến '+hour(a.start):''
  const info=machine?machine.code+(machine.admin!=='ACTIVE'?' · '+management[machine.admin]:''):'Không gắn máy'
  return {code:bed.code,zone:bed.zone==='MAIN'?'':bed.zone,exam,state:bed.state,machine:!!machine,occupied:!!(a||v||offered),
    status,tone,name:v?titleOf(v):suggested?titleOf(suggested):bed.name,
    detail:cleaning?(use?.cleaning?'Vệ sinh giường':'Chờ vệ sinh'):step?.name??next?.name??(exam?'Khám đầu':v?methods(v):suggested?methods(suggested):info),
    staff:staff?who(b,staff):'',time}
}
