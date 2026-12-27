// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest'
import {act,cleanup,fireEvent,render,screen} from '@testing-library/react'
import {Technician,TechnicianExit,canExitWithStep} from '../../src/frontend/src/features/clinical/Technician'
import {Running} from '../../src/frontend/src/features/clinical/Workspace'
import type {Detail,Job,Step} from '../../src/frontend/src/features/clinical/types'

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
