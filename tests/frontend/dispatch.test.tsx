// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest'
import {cleanup,fireEvent,render,screen} from '@testing-library/react'
import {MemoryRouter} from 'react-router'
import {BoardPanels} from '../../src/frontend/src/features/dispatch/Panels'
import {CapacityStrip} from '../../src/frontend/src/features/dispatch/Capacity'
import type {BoardUI} from '../../src/frontend/src/features/dispatch/useBoard'
import type {Panel} from '../../src/frontend/src/features/dispatch/dispatch'
import {SimulationPage} from '../../src/frontend/src/features/dispatch/SimulationPage'
import {defaults,pair,start} from '../../src/frontend/src/features/dispatch/simulation'

afterEach(()=>{cleanup();vi.unstubAllGlobals()})
const minute=60000
const user={id:'u',csrfToken:'token',roles:['TEAM_LEAD'],expires:Date.now()+900000,idleUntil:Date.now()+900000}
const version={revision:'1',windowKey:'AM',configVersion:1,epoch:'ep',asOf:start}
const first={name:'An Mẫu',code:'BN-01',id:'p',state:'QUEUED_FOR_BED',queued:start-minute,bypasses:2,
  version:1,completed:2,total:10,prior:['old'],items:[{id:'i',name:'Thủ thuật mẫu',minutes:15,device:null}]}
const free={employment:'ACTIVE',duty:'ON_DUTY',canTreat:true,id:'new',name:'Người trống',monitorLimit:2,monitors:0}
const plan={visit:'p',bed:'g',start,treatmentEnd:start+15*minute,release:start+17*minute,
  parts:[{kind:'DIRECT',employee:'new',start,end:start+15*minute,item:'i'}]}
const evalResult={...version,schedule:[plan],proposal:{schedule:[plan]},earlier:[],signature:'signed',termination:'BEST_FOUND'}
const profile={mix:[{packageId:'pk',weight:100}],initialExamRatio:.2}
const forecast={...version,waiting:10,feasible:5,unserved:2,unknown:3,additionalNew:0,conditional:true,
  termination:'BEST_FOUND_TIME_LIMIT',details:[],allocation:[],profile}
function model(panel:Panel){
  return {panel,user,board:{...version,recoveryEpoch:'ep',actorId:'u',accepting:true,cutoff:start+40*minute,
    shiftEnd:start+60*minute,mode:'RECOMMEND_ONLY',preferences:{tieBreakMode:'CONTINUITY',waitAlertMinutes:30,waitAlertBypasses:2},
    visits:[first],active:[],employees:[free,{...free,id:'old',name:'Người cũ',busy:true,busyUntil:start+10*minute}],
    beds:[{id:'g',code:'G1',kind:'TREATMENT_BED',admin:'ACTIVE',state:'READY'}],machines:[],
    packages:[{id:'pk',name:'Gói mẫu',minutes:15}]},
    now:start,bed:'g',selected:'p',open:vi.fn(),access:{presence:true,lead:true},evalResult,profile,forecast,
    send:vi.fn(),setProfile:vi.fn()} as unknown as BoardUI
}
const button=(name:string|RegExp)=>screen.getByRole('button',{name}) as HTMLButtonElement
const fill=(label:RegExp,value:string)=>fireEvent.change(screen.getByLabelText(label),{target:{value}})
const draw=(ui:BoardUI)=>render(<MemoryRouter><BoardPanels ui={ui}/></MemoryRouter>)
it('DSP-10 explains the available choice before continuity and displays each step and cleanup',()=>{
  const ui=model('recommend')
  draw(ui)
  expect(screen.getByText(/Không chờ người cũ đang bận/)).toBeTruthy()
  expect(screen.getByText(/Bận đến 08:10/)).toBeTruthy()
  expect(screen.getByText(/Vệ sinh giường · Người trống/)).toBeTruthy()
  expect(screen.getByText('Người trống')).toBeTruthy()
  expect(ui.send).not.toHaveBeenCalled()
})
it('DSP-06 no force override after a conflict or stale preview even with a reason',async()=>{
  const ui=model('manual')
  ui.handle=vi.fn()
  const fetch=vi.fn().mockResolvedValueOnce(Response.json({error:{code:'RESOURCE_CONFLICT'}},{status:409}))
    .mockResolvedValueOnce(Response.json({value:{...evalResult,revision:'2'}}))
    .mockResolvedValueOnce(Response.json({value:evalResult}))
  vi.stubGlobal('fetch',fetch)
  draw(ui)
  fill(/Lý do xếp tay/,'Thực hiện tại quầy')
  const confirm=button('Xác nhận phân công')
  fireEvent.click(button('Kiểm tra lịch'))
  await screen.findByText(/Không xếp được lịch này/)
  expect(confirm.disabled).toBe(true)
  fireEvent.click(button('Kiểm tra lịch'))
  await vi.waitFor(()=>expect(ui.handle).toHaveBeenCalledWith(expect.objectContaining({code:'STALE_REVISION'})))
  expect(confirm.disabled).toBe(true)
  fireEvent.click(button('Kiểm tra lịch'))
  await screen.findByText(/Kết thúc điều trị/)
  expect(confirm.disabled).toBe(false)
  fill(/Nhân viên trực tiếp/,'old')
  expect(confirm.disabled).toBe(true)
  expect(ui.send).not.toHaveBeenCalled()
})
it('DSP-11 separates unknown, missed, served and advisory zero on a limited run',()=>{
  const ui=model('capacity')
  render(<MemoryRouter><CapacityStrip ui={ui}/><BoardPanels ui={ui}/></MemoryRouter>)
  expect(screen.getByRole('region').textContent).toMatch(/Đang chờ10Kịp ca5Chưa xếp kịp2Chưa đủ dữ liệu3Ước nhận thêm0/)
  expect(screen.getByText(/cửa tiếp nhận vẫn mở/)).toBeTruthy()
  expect(screen.getByText(/3 lượt chưa đủ dữ liệu. Đã chạm/)).toBeTruthy()
  expect(screen.getByText(/Khám đầu 20%/)).toBeTruthy()
  expect(ui.send).not.toHaveBeenCalled()
})
it('DSP-11 accepts a complete mix and initial exam ratio as a read-only profile',()=>{
  const ui=model('profile')
  draw(ui)
  fill(/Tỷ lệ \(%\)/,'99')
  expect(button('Tính lại dự báo').disabled).toBe(true)
  fill(/Tỷ lệ \(%\)/,'100')
  fill(/Tỷ lệ cần khám/,'50')
  fireEvent.click(button('Tính lại dự báo'))
  expect(ui.setProfile).toHaveBeenCalledWith({...profile,initialExamRatio:.5})
  expect(ui.send).not.toHaveBeenCalled()
})
it('DSP-16 Leader must enter reason and time within this shift',()=>{
  const ui=model('wait')
  draw(ui)
  fill(/Giờ xét lại/,'09:00')
  fill(/Lý do đặt chờ/,'Xét lại tại quầy')
  expect(button('Xác nhận đặt chờ').disabled).toBe(true)
  fireEvent.click(button('Sau 5 phút'))
  fireEvent.click(button('Xác nhận đặt chờ'))
  expect(ui.send).toHaveBeenCalledWith(expect.objectContaining({path:'visits/p/wait',
    data:{reviewAt:start+5*minute,expectedVersion:1,revision:'1',windowKey:'AM'}}))
})
it('DSP-15 only an unused Auto reservation with an absent employee allows a reasoned recheck',()=>{
  const ui=model('bed')
  ui.board.mode='AUTO_ASSIGN'
  ui.board.employees[1]!.duty='OFF_DUTY'
  const session={id:'s',visit:'p',bed:'g',source:'AUTO_ASSIGN',status:'RESERVED',employees:['old'],
    version:2,start,finish:start+minute,primary:'old',contact:true,review:false}
  ui.board.active=[session]
  const view=draw(ui)
  expect(screen.queryByRole('checkbox')).toBeNull()
  session.contact=false
  view.rerender(<MemoryRouter><BoardPanels ui={ui}/></MemoryRouter>)
  const check=button(/Xác minh/)
  expect(check.disabled).toBe(true)
  fireEvent.click(screen.getByRole('checkbox'))
  expect(check.disabled).toBe(true)
  fill(/Lý do thay/,'Nhân viên xin nghỉ')
  fireEvent.click(check)
  expect(ui.send).toHaveBeenCalledWith(expect.objectContaining({path:'dispatch/recheck-staff',
    data:expect.objectContaining({departed:'old',session:'s',verifiedUnused:true})}))
})
it('DSP-05/17 a mode change does not approve the earlier proposal or resume after a crash',()=>{
  const ui=model('mode')
  draw(ui)
  expect(button('Chuyển sang Tự động').disabled).toBe(true)
  fill(/Lý do/,'Ca mới')
  fireEvent.click(button('Chuyển sang Tự động'))
  expect(ui.send).toHaveBeenCalledTimes(1)
  expect(ui.send).toHaveBeenCalledWith(expect.objectContaining({path:'dispatch/mode',method:'PATCH',
    data:{revision:'1',windowKey:'AM',mode:'AUTO_ASSIGN'}}))
})
it('DSP-05 cannot resume before reconciliation and reason',()=>{
  const ui=model('resume')
  ui.board.autoResumeRequired=true
  ui.board.mode='AUTO_ASSIGN'
  draw(ui)
  fill(/Lý do/,'Đã kiểm tra')
  expect(button('Tiếp tục tự động').disabled).toBe(true)
  fireEvent.click(screen.getByRole('checkbox'))
  fireEvent.click(button('Tiếp tục tự động'))
  expect(ui.send).toHaveBeenCalledWith(expect.objectContaining({path:'dispatch/resume-auto'}))
})
it('SIM-03/04/05 pairs one change, distinguishes horizon, cleanup, timeout, wait and theoretical bounds',async()=>{
  const scenarios=pair(defaults,'staff')
  const run=(base:typeof scenarios.before)=>({manifest:{...base,termination:'CANDIDATE_LIMIT'},
    schedule:[],skipped:[],metrics:{completedWithinH:1,drainEnd:start+16*minute,waitingCost:26*minute,
      meanServedWait:null,pendingWait:21*minute,bedUtilization:.5,packages:{},methods:{},cleanupMinutes:2}})
  const fetch=vi.fn().mockResolvedValueOnce(Response.json(user)).mockResolvedValueOnce(Response.json({value:{
    before:run(scenarios.before),after:run(scenarios.after),comparison:{stops:['CANDIDATE_LIMIT'],completedDelta:0,waitingDelta:0}}}))
  vi.stubGlobal('fetch',fetch)
  render(<MemoryRouter><SimulationPage/></MemoryRouter>)
  fireEvent.click(await screen.findByRole('button',{name:'Chạy mô phỏng'}))
  await screen.findByText(/Đã chạm giới hạn/)
  expect(screen.getByText(/Hoàn tất đến 08:17/)).toBeTruthy()
  expect(screen.getByText('08:16')).toBeTruthy()
  expect(screen.getByText(/trung bình của lượt đã xếp N\/A/)).toBeTruthy()
  fireEvent.click(button('Giới hạn'))
  expect(screen.getByText(/Trần theo giường · 2 lượt/)).toBeTruthy()
  const [url,request]=fetch.mock.calls[1]!
  expect(url).toBe('/api/v1/simulations/compare')
  expect(JSON.parse(request.body)).toEqual(scenarios)
  expect(scenarios.before.snapshot.queue).toEqual(scenarios.after.snapshot.queue)
  expect(scenarios.after.snapshot.employees).toHaveLength(2)
  fill(/Lượt đang chờ/,'4')
  expect(screen.queryByText(/Trần theo giường/)).toBeNull()
})
it('SIM-04 cancels work without posting another command',async()=>{
  const fetch=vi.fn().mockResolvedValueOnce(Response.json(user)).mockImplementationOnce((_,init)=>
    new Promise((_,reject)=>init.signal.addEventListener('abort',()=>reject(new Error('cancelled')))))
  vi.stubGlobal('fetch',fetch)
  render(<MemoryRouter><SimulationPage/></MemoryRouter>)
  fireEvent.click(await screen.findByRole('button',{name:'Chạy mô phỏng'}))
  fireEvent.click(button('Hủy mô phỏng'))
  await screen.findByRole('button',{name:'Chạy mô phỏng'})
  expect(fetch.mock.calls[1]![1].signal.aborted).toBe(true)
  expect(fetch).toHaveBeenCalledTimes(2)
})
