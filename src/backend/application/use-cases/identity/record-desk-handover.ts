import { DomainError } from '../../../domain/shared/domain-error.js'
import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { requireRecordRecipient } from '../../../domain/identity/positions.js'
import type { RecordDeskJobs } from '../../contracts/referrals.js'
import type { SettingsStore } from '../../contracts/resources.js'
import type { WebDependencies } from '../../ports/workstations.js'
import { authenticated } from './accounts.js'
import { activePosition } from './web-sessions.js'

interface Handover {
  expectedRecoveryEpoch:string
  expectedConfigVersion:number
  confirmed:readonly {visitId:string;id:string;version:number;recipientId:string}[]
}

// Transaction step for 4.41. The caller owns the settings change, receipt and post-commit event.
// Never expose this as a standalone transfer endpoint or switch the draft feature here.
export class RecordDeskHandover {
  constructor(private readonly d:WebDependencies,private readonly settings:SettingsStore<Tx>,private readonly jobs:RecordDeskJobs<Tx>){}
  async stage(tx:Tx,hash:string,input:Handover){
    const store=this.d.scope.forTransaction(tx)
    const state=await this.settings.read(tx,true)
    const actor=await authenticated(this.d,store,hash,{permission:'users:manage'})
    if(state.epoch!==input.expectedRecoveryEpoch||state.version!==input.expectedConfigVersion)
      throw new DomainError('STALE_REVISION')
    const pending=await this.jobs.openRecords(tx)
    const byVisit=new Map(input.confirmed.map(item=>[item.visitId,item]))
    if(byVisit.size!==pending.length||byVisit.size!==input.confirmed.length)
      throw new DomainError('RECORD_RECIPIENT_REQUIRED')
    for(const job of pending){
      const item=byVisit.get(job.visitId)
      if(!item||job.id!==item.id||job.version!==item.version)throw new DomainError('STALE_REVISION')
    }
    // A grant at RECORDS is not a grant at DOCTOR, even for the same account.
    const devices=this.d.stations.forTransaction(tx)
    for(const id of [...new Set(input.confirmed.map(item=>item.recipientId))].sort()){
      if(!id)throw new DomainError('RECORD_RECIPIENT_REQUIRED')
      const user=await store.account('id',id)
      if(!user?.active||user.limited||user.locked)throw new DomainError('RECORD_RECIPIENT_REQUIRED')
      const recipient=await activePosition(this.d,tx,{devices},user,'DOCTOR')
      requireRecordRecipient(false,recipient)
      if(recipient.actions&&!recipient.actions.includes('READ_DETAIL'))throw new DomainError('RECORD_RECIPIENT_REQUIRED')
    }
    for(const before of pending){
      const {recipientId}=byVisit.get(before.visitId)!
      const after=await this.jobs.transferRecord(tx,before,recipientId,actor.id)
      await store.audit({actor:actor.id,event:'TRANSFER_RECORD',entityType:'visit',entity:before.visitId,
        reason:'RECORD_DESK_DISABLED',at:0,before,after:{...after,position:'DOCTOR'}},actor.roles)
    }
    return pending.length
  }
}
