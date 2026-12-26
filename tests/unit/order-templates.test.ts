import {expect,it,vi} from 'vitest'
import {ChangeCondition} from '../../src/backend/application/use-cases/resources/conditions.js'
import type {Conditions} from '../../src/backend/application/ports/conditions.js'
import type {TreatmentCatalog} from '../../src/backend/application/contracts/resources.js'
import {secondaryDiagnosisSnapshots,selectedTemplate,treatmentProgram} from '../../src/backend/application/use-cases/treatments/orders.js'
import type {ConditionGroup,TemplateVersion,TreatmentTemplate} from '../../src/backend/domain/resources/conditions.js'
import {nextBasis} from '../../src/backend/domain/clinical/order-draft.js'
import {harness} from './catalog-harness.js'

const code=(id:string,version=1,logicalCode=id)=>({id,version,code:logicalCode,name:logicalCode})
const catalog:TreatmentCatalog={
  diagnoses:[code('primary'),code('secondary',2),code('primary-duplicate',2,'primary')],
  methods:['a','b','c','d'].map(procedureId=>({...code(procedureId+'-1'),procedureId,totalMinutes:15,steps:[]})),
  packages:[{...code('pack'),procedureIds:['a','b','c'],defaultSessions:10}],
  templates:[{id:'template-v2',groupId:'group',version:2,available:true,fields:[],sessions:10,
    procedures:['a-1','b-1','c-1'],diagnoses:['primary']}],
}

it('POS-25-S2 checks the signed number of items, including a list edited from a package or a template',()=>{
  const input={packageId:'pack',procedures:['a','b','d'],primaryGroupId:'group',templateId:'template-v2'}
  const program=treatmentProgram(catalog,input,3)
  expect(program.procedureIds).toEqual(['a','b','d'])
  expect(catalog.packages[0]!.procedureIds).toEqual(['a','b','c'])
  expect(selectedTemplate(catalog,input)).toEqual({id:'template-v2',groupId:'group',version:2})
  expect(()=>selectedTemplate(catalog,{...input,templateId:'template-v1'})).toThrow('STALE_REVISION')
  expect(()=>treatmentProgram(catalog,input,2)).toThrow('ORDER_PROCEDURE_LIMIT')
  expect(()=>treatmentProgram(catalog,{packageId:'pack'},2)).toThrow('ORDER_PROCEDURE_LIMIT')
  expect(treatmentProgram(catalog,{procedures:['a','b','c','d']},null).procedureIds).toHaveLength(4)
})

it('POS-25-S2 validates secondary diagnosis versions without changing the primary or the course source',()=>{
  const [primary,secondary]=catalog.diagnoses
  expect(secondaryDiagnosisSnapshots(catalog,primary!,[secondary!.id])).toEqual([secondary])
  for(const ids of [[primary!.id],['primary-duplicate'],[secondary!.id,secondary!.id]]){
    expect(()=>secondaryDiagnosisSnapshots(catalog,primary!,ids)).toThrow('INVALID_COMMAND')
  }
  expect(()=>secondaryDiagnosisSnapshots(catalog,primary!,['retired'])).toThrow('STALE_REVISION')
  const previous={orderId:'a',version:2},signed={orderId:'b',version:1}
  expect(nextBasis(previous,{...previous,duration:'VISIT'},signed)).toEqual(previous)
  expect(nextBasis(previous,{...previous,duration:'COURSE'},signed)).toEqual(signed)
  expect(()=>nextBasis(previous,{...previous,version:1,duration:'VISIT'},signed)).toThrow('STALE_REVISION')
})

it('POS-25-S1 a validated replacement closes one current version and rejection leaves it intact',async()=>{
  const h=harness()
  h.permissions.add('clinical:approve')
  let group:ConditionGroup={id:'group',code:'TEST',name:'Nhóm mẫu',version:1,active:true,notes:''}
  const draft:TreatmentTemplate={fields:[],sessions:10,notes:'',procedures:['a-1'],diagnoses:[]}
  let versions:TemplateVersion[]=[{...draft,id:'v1',groupId:group.id,version:1,startedAt:'1',endedAt:null}]
  const closed=vi.fn(async()=>{versions=versions.map(v=>v.endedAt?v:{...v,endedAt:'2'})})
  const publish=vi.fn(async(_tx:unknown,groupId:string,t:TreatmentTemplate)=>{
    const version=versions.length+1
    const next={...t,id:'v'+version,version,groupId,startedAt:'2',endedAt:null}
    versions.push(next)
    return next
  })
  const conditions=new ChangeCondition(h.deps,{
    groups:async()=>[group],templates:async()=>versions,update:async()=>group={...group,version:group.version+1},
    withdraw:closed,publish,
  } as Partial<Conditions> as Conditions)
  for(const m of catalog.methods){
    h.revisions.push({kind:'procedures',id:m.id,code:m.code,version:1,rowVersion:1,procedureId:m.procedureId,
      status:'ACTIVE',approvedAt:1,endedAt:null,data:{name:m.name,totalMinutes:15,steps:[],requiredDeviceType:null}})
  }
  const request={kind:'publish' as const,id:group.id,version:group.version,template:{...draft,procedures:['a-1','a-1']}}
  const original=structuredClone(versions[0])
  await expect(conditions.execute(h.who(),request)).rejects.toThrow('INVALID_DATA')
  expect(closed).not.toHaveBeenCalled()
  expect(publish).not.toHaveBeenCalled()
  await conditions.execute(h.who(),{...request,template:{...draft,procedures:['b-1']}})
  expect(versions.filter(v=>!v.endedAt).map(v=>v.id)).toEqual(['v2'])
  expect(versions[0]).toEqual({...original,endedAt:'2'})
  await expect(conditions.execute(h.who(),request)).rejects.toThrow('STALE_REVISION')
  expect(versions).toHaveLength(2)
})
