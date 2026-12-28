// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest'
import {act,cleanup,fireEvent,render,screen} from '@testing-library/react'
import {Technician,TechnicianExit,canExitWithStep} from '../../src/frontend/src/features/clinical/Technician'
import {Running} from '../../src/frontend/src/features/clinical/Workspace'
import {GuideAssignment} from '../../src/frontend/src/features/clinical/Guidance'
import {Dispatch} from '../../src/frontend/src/features/clinical/Dispatch'
import {request} from '../../src/frontend/src/features/resources/api'
import type {Board,BoardVisit,Detail,Job,Step} from '../../src/frontend/src/features/clinical/types'

vi.mock('../../src/frontend/src/features/resources/api',()=>({request:vi.fn()}))

afterEach(()=>{cleanup();vi.useRealTimers()})
const job:Job={id:'i',visitId:'v',visitVersion:1,version:1,status:'IN_PROGRESS',kind:'PHASE',
  patientName:'Mẫu',patientCode:'CF-TEST',services:[],measured:true,reminder:false,next:'Kiểm tra'}
const step:Step={kind:'MACHINE_RUN',method:'Điện châm',id:'run',status:'IN_PROGRESS',started:10000,finished:null,
  deadline:70000,planned:9000,minutes:1,pauseId:null,resumeApproved:false,latest:null,earliest:null,canStart:false,canFinish:false}
const data:Detail={visitId:'v',visitVersion:1,examVersion:1,deskId:null,state:'IN_TREATMENT',bedCode:'G07',
  completed:0,total:10,measured:true,sessionVersion:2,sessionStatus:'IN_PROGRESS',cleanAfter:null,epoch:'ep',
  configVersion:1,now:69000,position:'TECHNICIAN',canMeasure:false,actions:null,
  steps:[step,{...step,id:'direct',method:'Cứu',kind:'DIRECT',started:40000,deadline:100000,canFinish:true}]}

it('Từng pha giữ mốc máy chủ, quá giờ chỉ nhắc kiểm tra và chỉ gửi bước được chọn',()=>{
  vi.useFakeTimers()
  const send=vi.fn()
  const {rerender}=render(<Technician data={data} job={job} control={{busy:false,refresh:vi.fn(),send}}/>)
  const machine=screen.getByRole('timer',{name:/Điện châm/})
  const direct=screen.getByRole('timer',{name:'Cứu'})
  expect(machine.textContent).toBe('00:01')
  expect(direct.textContent).toBe('00:31')
  act(()=>vi.advanceTimersByTime(2000))
  expect(machine.textContent).toBe('+00:01')
  expect(direct.textContent).toBe('00:29')
  expect(screen.getByText('Đến hạn · Kiểm tra thực tế')).toBeTruthy()
  fireEvent.click(screen.getByRole('button',{name:'Hoàn tất Chạy máy'}))
  expect(send).not.toHaveBeenCalled()
  rerender(<Technician data={{...data,now:80000}} job={job} control={{busy:false,refresh:vi.fn(),send}}/>)
  expect(direct.textContent).toBe('00:20')
  rerender(<Technician data={{...data,now:101000}} job={job} control={{busy:false,refresh:vi.fn(),send}}/>)
  fireEvent.click(screen.getByRole('button',{name:'Hoàn tất Trực tiếp'}))
  expect(send).toHaveBeenCalledExactlyOnceWith(expect.anything(),{action:'COMPLETE_STEP',visitId:'v',
    sessionVersion:2,stepId:'direct'},expect.any(String))
})

it('Không có quyền ghi vẫn thấy đồng hồ nhưng không hiện nút ghi hoặc báo sự cố',()=>{
  render(<Technician data={{...data,actions:['READ_DETAIL']}} job={job} control={{busy:false,refresh:vi.fn(),send:vi.fn()}}/>)
  expect(screen.getAllByRole('timer')).toHaveLength(2)
  expect(screen.queryAllByRole('button')).toHaveLength(0)
})

it('Hết đếm vệ sinh chỉ mở nút cho người đủ quyền, không tự trả giường',()=>{
  vi.useFakeTimers()
  const send=vi.fn()
  const view=(actions:string[])=><Technician data={{...data,actions,steps:[],sessionStatus:'AWAITING_CLEANUP',
    cleanAfter:data.now+1200}} job={job} control={{busy:false,refresh:vi.fn(),send}}/>
  const {rerender}=render(view(['CLEAN']))
  const clean=screen.getByRole('button',{name:'Xác nhận sạch'}) as HTMLButtonElement
  expect(clean.disabled).toBe(true)
  expect(screen.getByRole('timer',{name:'Chờ xác nhận sạch'}).textContent).toBe('00:02')
  rerender(view(['READ_DETAIL']))
  act(()=>vi.advanceTimersByTime(2000))
  expect(screen.queryByRole('timer')).toBeNull()
  expect(clean.disabled).toBe(true)
  rerender(view(['CLEAN']))
  expect(clean.disabled).toBe(false)
  expect(send).not.toHaveBeenCalled()
  fireEvent.click(clean)
  expect(send).toHaveBeenCalledExactlyOnceWith(expect.anything(),{action:'CLEAN',visitId:'v',sessionVersion:2},expect.any(String))
})

function dispatchFixture(){
  const visit:BoardVisit={visitId:'v',state:'QUEUED_FOR_BED',version:3,since:1,measured:true,screeningPending:false,
    guiding:false,guidanceDone:false,desk:null,doctor:null,examVersion:1,bed:null,sessionStatus:null,treatmentOutcome:null,
    itemNames:{},methods:['Cứu'],signedPair:false,issues:[],sessionVersion:null,phases:[]}
  const board:Board={outstanding:[],start:0,end:120,cutoff:90,accepting:true,visits:[visit],plan:null,mayChangeMode:false,
    mayResumeAuto:false,mayInterrupt:false,technicians:[],doctors:[],desks:[],beds:[],staff:[],machines:[],programs:[],
    epoch:'ep',configVersion:1,now:10,position:'DISPATCH',canMeasure:false,actions:['ASSIGN_GUIDE','REFERRAL_TARGETS']}
  return {board,visit}
}

it('Giường trống có thời gian dự kiến chưa giữ chỗ, chỉ cho phân sau khi có phương án ngay',()=>{
  const {board,visit}=dispatchFixture()
  const send=vi.fn()
  const place={bed:'b',visit:visit.visitId,start:60010,release:960010,parts:[
    {kind:'DIRECT',employee:'t',equipment:null,item:'i',start:60010,end:960010,busyUntil:960010}]}
  const view=(now:boolean)=><Dispatch viewer="desk" recorder="desk" draft={vi.fn()} preview={vi.fn()}
    control={{busy:false,refresh:vi.fn(),send}} jobs={[{...job,kind:'VISIT',visitVersion:visit.version}]}
    data={{...board,actions:['ALLOCATE'],staff:[{id:'t',name:'KTV mẫu'}],now:now?place.start:board.now,
      beds:[{id:'b',code:'G01',zone:'P1',admin:'ACTIVE',state:'READY'}],end:1200000,cutoff:1000000,
      plan:{preference:'CONTINUITY',assignments:[],mode:'RECOMMEND_ONLY',autoPaused:false,options:[],revision:now?'2':'1',
        proposal:'p',asOf:now?place.start:board.now,immediate:now?[place]:[],future:now?[]:[place],
        skipped:[],shortfalls:[],gap:null,termination:'BEST_FOUND'}}}/>
  vi.stubGlobal('matchMedia',()=>({matches:false}))
  const original=HTMLElement.prototype.scrollIntoView
  HTMLElement.prototype.scrollIntoView=vi.fn()
  try{
    const {rerender}=render(view(false))
    fireEvent.click(screen.getByRole('button',{name:/CF-TEST.*Dự kiến/}))
    expect(screen.getByText('Giường trống')).toBeTruthy()
    expect(screen.getByText(/Dự kiến · chưa giữ/)).toBeTruthy()
    expect(screen.queryByRole('button',{name:'Phân giường G01'})).toBeNull()
    rerender(view(true))
    expect(screen.queryByText(/Dự kiến · chưa giữ/)).toBeNull()
    expect(screen.getByRole('button',{name:'Phân giường G01'})).toBeTruthy()
    expect(send).not.toHaveBeenCalled()
  }finally{
    HTMLElement.prototype.scrollIntoView=original
    vi.unstubAllGlobals()
  }
})

it('Tìm hướng dẫn không dấu, bỏ lựa chọn cũ khi đổi từ khóa và chỉ gửi đúng ID sau khi xác nhận',async()=>{
  const {board,visit}=dispatchFixture()
  const targets=['Mẫu An','Mẫu Hà','Mẫu Sơn','Mẫu Bảo','Mẫu Hải'].map((name,i)=>({name,id:'user-'+i,inProgress:i}))
  vi.mocked(request).mockResolvedValue({desk:'GUIDE',epoch:'ep',configVersion:1,targets,assignments:[]})
  const send=vi.fn().mockResolvedValue(true)
  render(<GuideAssignment board={board} visit={visit} caption="CF-TEST" viewer="desk" quick done={vi.fn()}
    control={{busy:false,send,refresh:vi.fn()}}/>)
  const input=await screen.findByRole('searchbox')
  const submit=screen.getByRole('button',{name:'Xác nhận giao'}) as HTMLButtonElement
  fireEvent.click(screen.getByRole('radio',{name:/Mẫu An/}))
  expect(submit.disabled).toBe(false)
  fireEvent.change(input,{target:{value:'mau son'}})
  expect(submit.disabled).toBe(true)
  expect(screen.getAllByRole('radio')).toHaveLength(1)
  fireEvent.click(screen.getByRole('radio',{name:/Mẫu Sơn/}))
  expect(send).not.toHaveBeenCalled()
  fireEvent.click(submit)
  expect(send).toHaveBeenCalledExactlyOnceWith(board,{action:'ASSIGN_GUIDE',visitId:'v',visitVersion:3,recipientId:'user-2',current:null},expect.any(String))
})

it('Đổi lượt xem từ thanh việc khác, tách nhắc quá hạn và máy tạm dừng',()=>{
  const select=vi.fn()
  render(<Running server={data.now} select={select} disabled={false} timers={[
    {visitId:'a',stepId:'x',method:'Điện châm',bed:'G03',end:68000,paused:false},
    {visitId:'b',stepId:'y',method:'Điện châm',bed:'G04',end:68000,paused:true}
  ]}/>)
  expect(screen.getByRole('button',{name:/G04.*Đã dừng/})).toBeTruthy()
  fireEvent.click(screen.getByRole('button',{name:/G03.*Đến hạn/}))
  expect(select).toHaveBeenCalledExactlyOnceWith('a')
})

it('Không có nút rời máy ở thanh công việc và chỉ xét bước đang chạy có thể hoàn tất',()=>{
  render(<Technician data={data} job={job} control={{busy:false,refresh:vi.fn(),send:vi.fn()}}/>)
  expect(screen.queryByRole('button',{name:/đăng xuất/i})).toBeNull()
  expect(canExitWithStep(data)).toBe(true)
  expect(canExitWithStep({...data,actions:['READ_DETAIL']})).toBe(false)
  expect(canExitWithStep({...data,position:'DOCTOR'})).toBe(false)
  expect(canExitWithStep({...data,sessionStatus:'AWAITING_CLEANUP'})).toBe(false)
  expect(canExitWithStep({...data,steps:[step,{...step,status:'PAUSED',canFinish:true}]})).toBe(false)
})

function exitActions(original:Detail){
  const confirm=vi.fn(),logout=vi.fn(),cancel=vi.fn()
  const view=(detail:Detail,stale=false)=><TechnicianExit data={detail} original={original} patientCode={job.patientCode}
    stale={stale} busy={false} refresh={vi.fn()} cancel={cancel} logout={logout} confirm={confirm}/>
  const {rerender}=render(view(original))
  return {confirm,logout,cancel,update:(next:Detail,stale=false)=>rerender(view(next,stale))}
}

it('Chỉ đăng xuất không cần lý do, không ghi pha và không hỏi lần hai',()=>{
  const {logout,confirm}=exitActions(data)
  expect(screen.getAllByRole('alertdialog')).toHaveLength(1)
  expect(screen.queryByRole('textbox')).toBeNull()
  fireEvent.click(screen.getByRole('button',{name:'Chỉ đăng xuất'}))
  expect(logout).toHaveBeenCalledTimes(1)
  expect(confirm).not.toHaveBeenCalled()
})

it('Hoàn tất sớm chỉ hỏi căn cứ sau khi chọn, xác nhận chính xác pha chèn',()=>{
  const {confirm,logout}=exitActions(data)
  fireEvent.click(screen.getByRole('button',{name:/Hoàn tất sớm và đăng xuất/}))
  const send=screen.getByRole('button',{name:'Xác nhận và đăng xuất'})
  fireEvent.change(screen.getByRole('textbox'),{target:{value:'   '}})
  fireEvent.click(send)
  expect(confirm).not.toHaveBeenCalled()
  fireEvent.change(screen.getByRole('textbox'),{target:{value:' Đã thực hiện xong '}})
  fireEvent.click(send)
  expect(confirm).toHaveBeenCalledExactlyOnceWith(data,{action:'COMPLETE_STEP',stepId:'direct',visitId:'v',
    sessionVersion:2,earlyReason:'Đã thực hiện xong'})
  expect(logout).not.toHaveBeenCalled()
})

it('Hai công đoạn hợp lệ phải chọn đích danh, đúng hạn không đòi lý do',()=>{
  const ready={...data,now:102000,steps:[{...step,canFinish:true},data.steps![1]!]}
  const {confirm}=exitActions(ready)
  const send=screen.getByRole('button',{name:'Xác nhận và đăng xuất'})
  fireEvent.click(send)
  expect(confirm).not.toHaveBeenCalled()
  fireEvent.change(screen.getByRole('combobox'),{target:{value:'run'}})
  expect(screen.queryByRole('textbox')).toBeNull()
  fireEvent.click(send)
  expect(confirm).toHaveBeenCalledExactlyOnceWith(ready,{action:'COMPLETE_STEP',stepId:'run',visitId:'v',sessionVersion:2})
})

it('Đổi quyền, đổi lượt hoặc bản cũ chỉ còn cho đăng xuất riêng',()=>{
  const {confirm,logout,update}=exitActions(data)
  for(const state of [{visitId:'v2'},{sessionVersion:3},{visitVersion:2},{configVersion:2},{epoch:'e2'},{actions:[]}]){
    update({...data,...state})
    expect(screen.getByRole('alert').textContent).toContain('đã thay đổi')
    fireEvent.click(screen.getByRole('button',{name:'Xác nhận và đăng xuất'}))
  }
  update(data,true)
  expect(screen.getByRole('alert')).toBeTruthy()
  fireEvent.click(screen.getByRole('button',{name:'Chỉ đăng xuất'}))
  expect(confirm).not.toHaveBeenCalled()
  expect(logout).toHaveBeenCalledTimes(1)
})
