import { it, expect } from 'vitest'
import { ReadWorklist } from '../../src/backend/application/use-cases/patients/worklist.js'
import type { Candidate } from '../../src/backend/application/ports/clinical/worklist.js'
import type { TransactionContext } from '../../src/backend/domain/shared/transaction-context.js'
import type { WorkViewer } from '../../src/backend/application/contracts/worklist.js'

const tx = {} as TransactionContext
const actor: WorkViewer = { accountId:'A',employeeId:'T1',position:'TECHNICIAN' }
const base: Candidate = { id:'1', visitId:'V', visitVersion:1, measured:false, kind:'PHASE', patientName:'Example', patientCode:'P',
  status:'IN_PROGRESS', phase:'DIRECT', version:1, assignee:'T1', services:['Example'], reminder:true }
const read = new ReadWorklist({ async read(context){
  expect(context).toBe(tx)
  const extra = { ...base, privateNotes:'restricted', phone:'hidden' }
  return [extra,{...base,id:'2',assignee:'T2'},{...base,id:'3',reminder:false},
    {...base,id:'4',kind:'VISIT',assignee:null,reminder:false},
    {...base,id:'5',kind:'RECORD',assignee:'A',reminder:false}]
} })

it('POS-01-S2 POS-06-S3 validates scope again even if a reader returns an extra row or column',async()=>{
  const visible = await read.execute(tx,actor,{})
  expect(visible.items.map(r=>r.id)).toEqual(['1','3'])
  expect(JSON.stringify(visible)).not.toMatch(/restricted|assignee|phone/)
  expect((await read.execute(tx,actor,{reminders:true})).items.map(r=>r.id)).toEqual(['1'])
  expect((await read.execute(tx,{...actor,employeeId:null},{})).items).toEqual([])
  await expect(read.execute(tx,actor,{id:'2'})).rejects.toThrow('WORK_NOT_FOUND')
  expect((await read.execute(tx,{...actor,position:'DISPATCH'},{reminders:true})).items.map(r=>r.id)).toEqual(['1','2'])
})

it('POS-01-S1 switching position cannot combine any other job or broaden record access',async()=>{
  const records = {...actor,position:'RECORDS'} as const
  const visible = await read.execute(tx,records,{})
  expect(visible.items).toMatchObject([{id:'5',services:[],phase:null}])
  await expect(read.execute(tx,records,{reminders:true})).rejects.toThrow('FORBIDDEN')
  await expect(read.execute(tx,records,{id:'1'})).rejects.toThrow('WORK_NOT_FOUND')
  expect((await read.execute(tx,{...records,accountId:'B'},{})).items).toEqual([])
  expect((await read.execute(tx,{...actor,position:'RECEPTION'},{})).items).toMatchObject([{id:'4',services:[],phase:null}])
})

it('POS-30-S2 keeps acknowledged overdue work visible without treating an active course as a discharge',async()=>{
  const queue=new ReadWorklist({async read(){return [
    {...base,reminder:false,unconfirmed:true},
    {...base,id:'other',assignee:'T2',unconfirmed:true},
    {...base,id:'open',kind:'RECORD',assignee:'A',closedCourse:false,reminder:false},
    {...base,id:'closed',kind:'RECORD',assignee:'A',closedCourse:true,reminder:false},
    {...base,id:'done',kind:'RECORD',assignee:'A',closedCourse:true,recordReview:'VERIFIED',reminder:false},
  ]}})
  expect((await queue.execute(tx,actor,{})).items).toMatchObject([{id:'1',pending:'TREATMENT',reminder:false}])
  const doctor={...actor,position:'DOCTOR' as const,mayCompleteRecord:true}
  expect((await queue.execute(tx,{...doctor,mayCompleteRecord:false},{})).items).toEqual([])
  const result=await queue.execute(tx,doctor,{})
  expect(result.items.map(i=>i.pending)).toEqual([undefined,'RECORD','DISCHARGE'])
})
