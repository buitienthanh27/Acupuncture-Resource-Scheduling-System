import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import { requireFact as check } from '../../../domain/clinical/intake.js'
import {
  checkDraftReady,
  checkDraftVersion,
  procedureDiff,
  validateEntry
} from '../../../domain/clinical/order-draft.js'
import type { FlowActor, WorkflowChange } from '../../contracts/clinical-flow.js'
import type { DraftStore, DraftRevision } from '../../ports/clinical/order-drafts.js'
import type { FlowStore, FlowVisit } from '../../ports/clinical/flow.js'
import type { OrderDependencies } from '../../ports/clinical/orders.js'

type Change = Extract<WorkflowChange, { action: 'REQUEST_DRAFT' | 'RECALL_DRAFT' | 'SUBMIT_DRAFT' | 'CLARIFY_DRAFT' }>
const has = (a: FlowActor, key: string) => !a.actions || (a.actions.includes(key) && a.actions.includes('READ_DETAIL'))
const open = (v: FlowVisit) =>
  !!v.examId &&
  !!v.examinerId &&
  !v.sessionId &&
  ['IN_INITIAL_EXAM', 'PENDING_ORDER_DETAILS'].includes(v.state) &&
  ['PENDING_INITIAL_EXAM', 'ACTIVE'].includes(v.courseStatus)

export class OrderDrafts {
  constructor(
    private readonly orders: OrderDependencies,
    private readonly visits: FlowStore,
    private readonly drafts: DraftStore,
    private readonly enabled: (tx: Tx) => Promise<boolean>,
    private readonly targets: (tx: Tx, id?: string) => Promise<{ id: string; name: string }[]>
  ) {}
  async queue(tx: Tx, a: FlowActor) {
    return a.position === 'RECORDS' && has(a, 'SUBMIT_DRAFT') ? this.drafts.pending(tx, a.accountId) : []
  }
  async subject(tx: Tx, a: FlowActor, id: string, lock: boolean) {
    check(a.position === 'RECORDS' && has(a, 'SUBMIT_DRAFT'), 'FORBIDDEN')
    const v = await this.visits.visit(tx, id, lock)
    const row = await this.drafts.current(tx, id)
    check(v && row && row.examId === v.examId && row.recipientId === a.accountId, 'WORK_NOT_FOUND')
    return { v, row }
  }
  async detail(tx: Tx, a: FlowActor, id: string) {
    const { v, row } = await this.subject(tx, a, id, false)
    check(open(v) && row.status === 'REQUESTED', 'WORK_NOT_FOUND')
    const { methods, packages, diagnoses, primaryGroups } = await this.orders.resources.treatmentOptions(tx)
    return {
      visitId: id,
      visitVersion: v.version,
      examVersion: v.examVersion,
      state: v.state,
      total: v.total,
      assistance: {
        version: row.version,
        doctor: row.doctor,
        entry: row.content.entry,
        configVersion: row.content.configVersion,
        catalog: {
          diagnoses,
          primaryGroups: primaryGroups ?? [],
          packages: packages.map(({ id, name, code, procedureIds, defaultSessions }) => ({
            id,
            name,
            code,
            procedureIds,
            defaultSessions
          })),
          methods: methods.map(({ procedureId, name, totalMinutes }) => ({ procedureId, name, totalMinutes }))
        }
      }
    }
  }
  async physician(tx: Tx, a: FlowActor, v: FlowVisit) {
    if (!has(a, 'SIGN_ORDER') || !open(v)) return {}
    const row = await this.drafts.current(tx, v.visitId)
    const requestable = has(a, 'REQUEST_DRAFT') && (await this.enabled(tx))
    const recipients = requestable ? (await this.targets(tx)).filter((e) => e.id !== a.accountId) : []
    if (row) check(row.examId === v.examId && row.doctorId === a.accountId, 'WORK_NOT_FOUND')
    return {
      draftRecipients: recipients,
      bookDraft: row && {
        version: row.version,
        status: row.status,
        recipient: row.recipient,
        at: row.at,
        ...row.content,
        changes: procedureDiff(row.content.before.procedures, row.content.entry.procedures)
      }
    }
  }
  async change(tx: Tx, a: FlowActor, v: FlowVisit, i: Change) {
    check(open(v) && v.version === i.visitVersion && v.examVersion === i.examVersion && v.examId, 'STALE_REVISION')
    const row = await this.drafts.current(tx, v.visitId)
    checkDraftVersion(row, i.draftVersion)
    const actorId = a.accountId
    const key = { visitId: v.visitId, examId: v.examId, actorId, version: i.draftVersion + 1 }
    let next: DraftRevision
    if (i.action === 'REQUEST_DRAFT' || i.action === 'RECALL_DRAFT') {
      check(
        a.position === 'DOCTOR' && a.employeeId === v.examinerId && has(a, 'SIGN_ORDER') && has(a, 'REQUEST_DRAFT'),
        'FORBIDDEN'
      )
      check(!row || (row.doctorId === actorId && row.examId === v.examId), 'WORK_NOT_FOUND')
      if (i.action === 'REQUEST_DRAFT') {
        check(await this.enabled(tx), 'FORBIDDEN')
        check(row?.status !== 'REQUESTED', 'STALE_REVISION')
        check(
          i.recipientId !== actorId && (await this.targets(tx, i.recipientId)).some((e) => e.id === i.recipientId),
          'RECIPIENT_UNAVAILABLE'
        )
        validateEntry(i.entry, false, v.total, await this.orders.resources.treatmentOptions(tx))
        next = {
          ...key,
          doctorId: actorId,
          recipientId: i.recipientId,
          status: 'REQUESTED',
          content: { before: i.entry, entry: i.entry, configVersion: i.expectedConfigVersion }
        }
      } else {
        check(row && row.status !== 'RECALLED', 'STALE_REVISION')
        next = { ...key, doctorId: actorId, recipientId: row.recipientId, status: 'RECALLED', content: row.content }
      }
    } else {
      check(
        a.position === 'RECORDS' && has(a, 'SUBMIT_DRAFT') && row?.recipientId === actorId && row.examId === v.examId,
        'WORK_NOT_FOUND'
      )
      check(row.status === 'REQUESTED', 'STALE_REVISION')
      const base = { ...key, doctorId: row.doctorId, recipientId: actorId }
      if (i.action === 'CLARIFY_DRAFT') {
        next = { ...base, status: 'UNCLEAR', content: { ...row.content, reason: i.reason } }
      } else {
        check(i.originalSeen && row.content.configVersion === i.expectedConfigVersion, 'STALE_REVISION')
        validateEntry(i.entry, true, v.total, await this.orders.resources.treatmentOptions(tx))
        next = { ...base, status: 'SUBMITTED', content: { ...row.content, entry: i.entry } }
      }
    }
    await this.drafts.append(tx, next)
    return { visitId: v.visitId, version: next.version, status: next.status, recipientId: next.recipientId }
  }
  async checkSignature(tx: Tx, a: FlowActor, v: FlowVisit, configVersion: number, version?: number) {
    const row = await this.drafts.current(tx, v.visitId)
    checkDraftVersion(row, version)
    if (!row) return
    check(a.position === 'DOCTOR' && has(a, 'SIGN_ORDER'), 'FORBIDDEN')
    check(row.doctorId === a.accountId && row.examId === v.examId, 'WORK_NOT_FOUND')
    checkDraftReady(row, configVersion)
    return row.status === 'SUBMITTED' ? row.version : undefined
  }
}
