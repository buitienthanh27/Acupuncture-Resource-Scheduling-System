// @vitest-environment jsdom
import {afterEach,expect,it,vi} from 'vitest'
import {cleanup,fireEvent,render,screen,within} from '@testing-library/react'
import {CourseRecord,coursePath,doctorTask} from '../../src/frontend/src/features/clinical/CourseRecord'
import type {Detail,Job} from '../../src/frontend/src/features/clinical/types'

afterEach(cleanup)
const item:Job={id:'r',version:2,kind:'RECORD',visitId:'v',visitVersion:7,status:'ASSIGNED',patientCode:'BN-01',
  patientName:'Bệnh nhân thử',services:[],measured:true,reminder:false,next:'Đối chiếu hồ sơ'}
const data:Detail={visitId:'v',visitVersion:7,examVersion:1,deskId:null,state:'COMPLETED',decision:'Kết thúc theo sổ',
  completed:1,total:10,sessionVersion:2,sessionStatus:'COMPLETED',cleanAfter:null,epoch:'ep',configVersion:1,now:69000,
  measured:true,canMeasure:false,position:'RECORDS',actions:null,courseId:'c',recordId:'r',recordVersion:2,
  mayCompleteRecord:true,mayRecordDischarge:false,verified:false}
const query={id:'q',reason:'Thiếu thông tin',reply:null}
const action=(name:string)=>screen.queryByRole('button',{name})
function view(changes:Partial<Detail>,send=vi.fn()){
  return <CourseRecord data={{...data,...changes}} job={item} viewer="test" draft={vi.fn()}
    control={{busy:false,refresh:vi.fn(),send}}/>
}

it('Giữ đúng quyền và đúng phân công khi có người thay, thiếu căn cứ hoặc đang chờ trả lời',()=>{
  const {rerender}=render(view({actions:['READ_DETAIL']}))
  for(const changes of [{recordId:'other'},{recordVersion:3},{decision:null},{query},{mayCompleteRecord:false},{actions:['READ_DETAIL']}]){
    rerender(view(changes))
    for(const name of ['Yêu cầu bổ sung','Hoàn thiện hồ sơ','Ghi nhận ra viện'])expect(action(name)).toBeNull()
  }
  rerender(view({verified:true}))
  expect(action('Ghi nhận ra viện')).toBeNull()
  rerender(view({verified:true,mayRecordDischarge:true,actions:['READ_DETAIL','COMPLETE_RECORD']}))
  expect(action('Ghi nhận ra viện')).toBeNull()
  rerender(view({verified:true,mayRecordDischarge:true,actions:['READ_DETAIL','DISCHARGE']}))
  expect(action('Ghi nhận ra viện')).not.toBeNull()
  expect(action('Hoàn thiện hồ sơ')).toBeNull()
})

it('Xác nhận đúng phiên bản trả lời, không tự ghi ra viện kể cả khi có cả hai quyền',()=>{
  const send=vi.fn()
  render(view({query:{...query,reply:'Đã bổ sung'},mayRecordDischarge:true},send))
  fireEvent.click(screen.getByRole('button',{name:'Hoàn thiện hồ sơ'}))
  expect(send).not.toHaveBeenCalled()
  const dialog=screen.getByRole('alertdialog')
  fireEvent.click(within(dialog).getByRole('button',{name:'Xác nhận hoàn thiện'}))
  expect(send).toHaveBeenCalledTimes(1)
  const command=send.mock.calls[0]![1]
  expect(command).toEqual({action:'COMPLETE_RECORD',courseId:'c',visitId:'v',visitVersion:7,recordId:'r',recordVersion:2,queryId:'q',confirmed:true})
  expect(coursePath(command)).toBe('courses/c/issues/q/verify')
  expect(coursePath({...command,queryId:undefined})).toBe('courses/c/complete-record')
})

it('Từ chối lý do trắng, xác nhận và gửi duy nhất nội dung đã cắt khoảng trắng',()=>{
  const send=vi.fn()
  render(view({},send))
  fireEvent.click(screen.getByRole('button',{name:'Yêu cầu bổ sung'}))
  const input=screen.getByRole('textbox')
  fireEvent.change(input,{target:{value:'   '}})
  expect(action('Gửi yêu cầu')?.hasAttribute('disabled')).toBe(true)
  fireEvent.change(input,{target:{value:'  Đối chiếu sổ  '}})
  fireEvent.click(screen.getByRole('button',{name:'Gửi yêu cầu'}))
  fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button',{name:'Gửi yêu cầu'}))
  expect(send).toHaveBeenCalledTimes(1)
  expect(send.mock.calls[0]![1]).toEqual({action:'REQUEST_DETAIL',reason:'Đối chiếu sổ',visitId:'v',visitVersion:7,
    courseId:'c',recordId:'r',recordVersion:2})
})

it('Bàn khám yêu cầu cả quyền kết thúc và hành động bổ sung, giữ việc duyệt chạy lại độc lập',()=>{
  const doctor={...data,position:'DOCTOR',mayCloseCourse:true,actions:['CLOSE_COURSE']}
  expect(doctorTask(doctor,'DETAIL_REQUESTED')).toBeNull()
  expect(doctorTask({...doctor,actions:null,mayCloseCourse:false},'COMPLETED')).toBeNull()
  expect(doctorTask({...doctor,actions:['CLOSE_COURSE','SUBMIT_DETAIL']},'DETAIL_REQUESTED')?.kind).toBe('RECORD')
  expect(doctorTask({...doctor,mayCloseCourse:false},'PAUSED')?.kind).toBe('PHASE')
})

it('Giữ trao đổi cũ ở phần thu gọn và chỉ xác nhận câu trả lời mới nhất',()=>{
  const send=vi.fn()
  const earlier=[{id:'old',reason:'Lý do cũ',reply:'Trả lời cũ',requestedAt:1000,repliedAt:2000}]
  render(view({query:{...query,reply:'Trả lời mới'},earlier},send))
  const older=screen.getByText('Trả lời cũ').closest('details')
  expect(older?.open).toBe(false)
  expect(screen.getByText('Trả lời mới').closest('details')).toBeNull()
  fireEvent.click(screen.getByText('Trao đổi trước đó (1)'))
  expect(older?.open).toBe(true)
  fireEvent.click(screen.getByRole('button',{name:'Hoàn thiện hồ sơ'}))
  fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button',{name:'Xác nhận hoàn thiện'}))
  expect(send.mock.calls[0]![1].queryId).toBe(query.id)
})
