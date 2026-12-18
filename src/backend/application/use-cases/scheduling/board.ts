import type { TransactionContext } from '../../../domain/shared/transaction-context.js'
import type { ReadSnapshotContext } from '../../../domain/shared/read-snapshot-runner.js'
import type { SchedulingDeps } from '../../ports/clinical/scheduling.js'
import { cohort } from '../../../domain/scheduling/model.js'
import { monitorPeak, mergeBusy } from '../../../domain/scheduling/availability.js'
import { readInputs, type ReadDependencies } from './inputs.js'

// Read labels and load in the same snapshot. Do not expose the chart, phone, birth date or order evidence.
export class ReadDispatchBoard {
  constructor(private readonly deps:SchedulingDeps, private readonly ports:ReadDependencies,
    private readonly transaction:(context:ReadSnapshotContext)=>TransactionContext) {}

  async execute(actor:string) {
    await this.deps.require(actor,'board:read')
    return this.deps.reader.runner.run(async context=>{
      const tx=this.transaction(context)
      const {orders,clinical}=this.ports
      const {snapshot:s,programs}=await readInputs(this.ports,tx)
      const desk=await orders.resources.desk(tx,actor)
      const roster=await orders.resources.roster(tx)
      const history=await orders.resources.historyOptions(tx)
      const active=await clinical.active(tx)
      const records=await orders.desk.forTransaction(tx).queue()
      const queue=cohort(s)
      const visits=records.filter(r=>r.windowKey===s.windowKey || active.some(a=>a.visit===r.id)).map(r=>{
        const v=queue.find(x=>x.id===r.id)
        return { id:r.id, name:r.displayName, code:r.internalCode, version:r.version,
          state:r.state, queued:r.queuedAt??r.arrivedAt, arrived:r.arrivedAt,
          completed:r.completed,total:r.total,bypasses:r.bypassCount,examDesk:r.examDeskId,examiner:r.examinerId,due:r.due,
          guard:v?.guard??'MISSING',waitUntil:v?.waitUntil??null,prior:v?.prior??[],
          items:v?.items.map(i=>({id:i.id,name:history.methods.find(m=>m.id===i.versionId)?.name??'Thủ thuật',
            device:i.device,minutes:i.steps.reduce((sum,x)=>sum+x.durationMinutes,0)}))??[] }
      }).sort((a,b)=>a.queued-b.queued || a.id.localeCompare(b.id))
      const employees=roster.employees.filter(e=>e.employment==='ACTIVE'||active.some(a=>a.employees.includes(e.id))).map(e=>{
        const direct=s.holds.filter(h=>h.kind==='STAFF_DIRECT' && h.id===e.id)
        const current=direct.filter(h=>h.start<=s.asOf && (h.end===null || h.end>s.asOf))
        return {...e,busy:current.length>0,busyUntil:current.some(h=>h.end===null)?null:
          Math.max(s.asOf,...current.map(h=>h.end!)),load:Math.ceil(mergeBusy(direct,s.asOf,s.shiftEnd)/60000),
          monitors:monitorPeak(s.holds,e.id,{start:s.asOf,end:s.asOf+1})}
      })
      const {tieBreakMode,waitAlertMinutes,waitAlertBypasses}=s.policy
      const {preferences}=await orders.resources.configuration(tx)
      return {actorId:actor,revision:s.revision,configVersion:s.configVersion,recoveryEpoch:s.epoch,
        asOf:s.asOf,windowKey:s.windowKey,start:desk.snapshot!.start,shiftEnd:s.shiftEnd,
        extended:!!desk.snapshot!.extension,cutoff:s.effectiveCutoff,accepting:s.accepting,gate:desk.gate,
        mode:s.mode,autoResumeRequired:s.autoResumeRequired,visits,active,employees,
        beds:roster.beds.filter(b=>b.admin!=='RETIRED').sort((a,b)=>a.sortOrder-b.sortOrder||a.code.localeCompare(b.code)),
        machines:roster.machines.filter(m=>m.admin!=='RETIRED').map(m=>({...m,occupied:s.holds.some(h=>
          h.kind==='MACHINE'&&h.id===m.id && h.start<=s.asOf && (h.end===null||h.end>s.asOf))})),
        preferences:{...preferences,tieBreakMode,waitAlertMinutes,waitAlertBypasses},
        packages:programs.map(p=>({id:p.packageId,name:history.packages.find(x=>x.id===p.packageId)?.name??'Gói điều trị',
          minutes:p.items.flatMap(i=>i.steps).reduce((sum,x)=>sum+x.durationMinutes,0)})),
        cleanup:s.policy.cleanup,between:s.policy.between,exam:s.policy.exam }
    })
  }
}
