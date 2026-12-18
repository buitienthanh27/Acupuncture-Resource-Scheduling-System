import express,{type RequestHandler,type Router} from 'express'
import {z} from 'zod'
import type {RecordRetroactiveSession} from '../../application/use-cases/patients/record-retroactive-session.js'
import type {Identity} from '../../application/ports/clinical/intake.js'
import type {PreviewTreatmentHistory,ConfirmTreatmentHistory} from '../../application/use-cases/patients/history-import.js'
import type {SheetRow} from '../../domain/clinical/history-import.js'
import {requireFact} from '../../domain/clinical/intake.js'

export interface HistoryApi{
  paper:RecordRetroactiveSession
  preview:PreviewTreatmentHistory;confirm:ConfirmTreatmentHistory
  template(actor:string):Promise<Buffer>
  read(file:Buffer):Promise<SheetRow[]>
  digest(file:string):string
  authorize(actor:string,operation:'print:operational'|'backfill:write'|'history:preview'|'history:verify'|'history:confirm'):Promise<void>
}
const mapping=z.strictObject({employeeId:z.uuid(),
  data:z.array(z.strictObject({row:z.int().nonnegative(),id:z.uuid(),status:z.enum(['ACTIVE','COMPLETED']),courseId:z.uuid().nullable()})),
  steps:z.array(z.strictObject({row:z.int().nonnegative(),employeeId:z.uuid()}))})
const digest=z.string().regex(/^[0-9a-f]{64}$/)
const envelope=z.strictObject({file:z.base64().min(4).max(14*1024*1024)})
const write=envelope.extend({reason:z.string().trim().min(1).max(255),expectedRecoveryEpoch:z.uuid(),
  expectedConfigVersion:z.int32().positive(),decisions:z.array(z.strictObject({
    token:digest,group:digest,acknowledgeOverrun:z.boolean(),mapping:mapping.optional()})).min(1)})
const field=z.string().trim().min(1).max(100)
const local=z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)
const paperVisit=z.strictObject({
  patientId:z.uuid(),courseId:z.uuid(),reference:field.toUpperCase(),diagnosis:field,sourceRef:field,originalConfirmer:field,
  outcome:z.enum(['Hoàn tất','Gián đoạn tính buổi','Gián đoạn bảo lưu']),
  items:z.array(z.strictObject({method:field,start:local,end:local,outcome:z.enum(['Hoàn tất','Gián đoạn']),
    people:z.array(z.strictObject({code:field,role:z.enum(['Trực tiếp','Giám sát','Cả hai'])})).min(1)})).min(1)
})
const paper=z.union([
  z.strictObject({op:z.literal('preview'),visit:paperVisit}),
  write.omit({file:true}).extend({op:z.enum(['verify','confirm']),visit:paperVisit,decisions:write.shape.decisions.length(1)})
])

export function mountHistory(router:Router,auth:RequestHandler,api:HistoryApi){
  router.get('/ops/print-sheet',auth,async(req,res)=>{
    z.strictObject({}).parse(req.query)
    await api.authorize(res.locals.actor,'print:operational')
    res.set('Cache-Control','private, no-store').json({format:'A4',template:'CLINICFLOW-PAPER-1',lines:6})
  })
  const backfill='/ops/retroactive-sessions'
  router.get(backfill+'/options',auth,async(req,res)=>{
    const {patientId}=z.strictObject({patientId:z.uuid()}).parse(req.query)
    res.set('Cache-Control','private, no-store').json(await api.paper.options(res.locals.actor,patientId))
  })
  router.post(backfill,auth,express.json({limit:'128kb'}),async(req,res)=>{
    const actor=res.locals.actor
    const body=paper.parse(req.body)
    const command=body.op==='preview'?undefined:{verify:body.op==='verify',decision:body.decisions[0]!,user:{
      actor,key:z.string().min(1).max(128).parse(req.get('Idempotency-Key')),
      epoch:body.expectedRecoveryEpoch,expectedConfigVersion:body.expectedConfigVersion,reason:body.reason}}
    res.set('Cache-Control','private, no-store').json(await api.paper.execute(actor,body.visit,command))
  })
  const base='/intake/history/'
  router.get(base+'template',auth,async(_req,res)=>{
    const file=await api.template(res.locals.actor)
    res.attachment('ClinicFlow-History-v1.xlsx').send(file)
  })
  for(const op of ['preview','verify','confirm'] as const){
    router.post(base+op,auth,async(_req,res,next)=>{
      await api.authorize(res.locals.actor,'history:'+op as 'history:preview'|'history:verify'|'history:confirm')
      next()
    },express.json({limit:'16mb'}),async(req,res)=>{
      const actor=res.locals.actor
      const preview=op==='preview'||op==='verify'&&req.body?.decisions===undefined
      const {file}=preview?envelope.parse(req.body):write.parse(req.body)
      const bytes=Buffer.from(file,'base64')
      requireFact(bytes.toString('base64')===file,'INVALID_WORKBOOK')
      const input={rows:await api.read(bytes),digest:api.digest(file)}
      if(preview){
        res.json(await api.preview.execute(actor,input,op==='verify'))
        return
      }
      const body=write.parse(req.body)
      const user:Identity={actor,key:z.string().min(1).max(128).parse(req.get('Idempotency-Key')),
        epoch:body.expectedRecoveryEpoch,expectedConfigVersion:body.expectedConfigVersion,reason:body.reason}
      res.json(await api.confirm.execute(user,input,body.decisions,op==='verify'))
    })
  }
}
