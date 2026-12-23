// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest'
import {act,cleanup,fireEvent,render,screen} from '@testing-library/react'
import {Technician} from '../../src/frontend/src/features/clinical/Technician'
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
