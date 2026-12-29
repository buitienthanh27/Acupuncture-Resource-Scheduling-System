import type { TransactionContext as Tx } from '../../../domain/shared/transaction-context.js'
import type { HistoricalOption } from '../../contracts/resources.js'
import { DomainError } from '../../../domain/shared/domain-error.js'
import { requireFact, searchKey } from '../../../domain/clinical/intake.js'
import {
  groupSheet,
  counts,
  participants,
  firstTime,
  lastTime,
  type PastGroup,
  type SheetRow
} from '../../../domain/clinical/history-import.js'
import type { Identity } from '../../ports/clinical/intake.js'
import type {
  ImportDependencies,
  HistoryContext,
  TargetHistory,
  VerifiedMapping,
  MappedVisit,
  Evidence,
  WriteHistory
} from '../../ports/clinical/history-import.js'

interface PaperSource {
  code: string
  patientId: string
  courseId: string
  originalConfirmer: string
}
export interface ImportFile {
  rows: SheetRow[]
  digest: string
  auditDigest?: string
  paper?: PaperSource
}
function grouped(file: ImportFile, now: number) {
  const rows = groupSheet(file.rows, now)
  if (file.paper) {
    requireFact(rows.length === 1 && rows[0]!.visits.length === 1, 'INVALID_GROUP')
    rows[0]!.code = file.paper.code
  }
  return rows
}
export interface Decision {
  group: string
  token: string
  mapping?: VerifiedMapping | undefined
  acknowledgeOverrun: boolean
}
function resolve(options: HistoricalOption[], code: string, at: number) {
  const versions = options.filter((o) => o.code === code)
  const matches = versions.filter((o) => o.approvedAt <= at && (o.endedAt === null || at < o.endedAt))
  // Old data can predate this installation. A single match still requires a clinical review.
  return matches.length === 1 ? matches[0] : versions.length === 1 ? versions[0] : undefined
}
function streak(visits: { code: string | null; end: number | null }[]) {
  const ordered = visits.slice().sort((a, b) => (b.end ?? 0) - (a.end ?? 0))
  let count = 0
  for (const v of ordered) {
    if (!v.code || v.code !== ordered[0]?.code) break
    count++
  }
  return count
}
async function resources(d: ImportDependencies, tx: Tx) {
  const { employees } = await d.resources.roster(tx)
  const { policy, version } = await d.resources.configuration(tx)
  requireFact(policy, 'POLICY_UNAVAILABLE')
  return { ...(await d.resources.historyOptions(tx)), employees, policy, version }
}
type Options = Awaited<ReturnType<typeof resources>>
function mapGroup(
  d: ImportDependencies,
  g: PastGroup,
  ctx: HistoryContext,
  target: TargetHistory,
  paper?: PaperSource
) {
  const mapped: MappedVisit[] = []
  const issues = g.problems.slice()
  const person = target.person
  if (target.externalConflict)
    issues.push({ line: g.visits[0]!.line, field: 'Mã bệnh nhân', code: 'EXTERNAL_CODE_CONFLICT' })
  if (person && (!person.active || searchKey(person.name) !== searchKey(g.name)))
    issues.push({ line: g.visits[0]!.line, field: 'Mã bệnh nhân', code: 'NAME_CONFLICT' })
  for (const v of g.visits) {
    const problem = (field: string, code: string) => issues.push({ line: v.line, field, code })
    const key = d.digest(JSON.stringify([g.source, g.code, v.ref]))
    const fingerprint = d.digest(
      JSON.stringify([
        g.source,
        g.code,
        v.course,
        v.total,
        v.ref,
        v.outcome,
        v.items,
        v.diagnosis,
        v.sourceRef,
        ...(paper ? [paper.originalConfirmer] : [])
      ])
    )
    const old = target.loaded.find((r) => r.key === key)
    if (old && old.hash !== fingerprint) problem('Mã buổi', 'SOURCE_CONFLICT')
    if (g.visits.some((other) => other.course === v.course && other.total !== v.total))
      problem('Tổng buổi', 'COURSE_CONFLICT')
    const code = resolve(ctx.diagnoses, v.diagnosis, firstTime(v))
    if (!code) {
      problem('Mã bệnh', 'UNKNOWN_CODE')
      continue
    }
    const items: MappedVisit['mapped'] = []
    for (const item of v.items) {
      const method = resolve(ctx.methods, item.method, item.start)
      if (!method?.procedureId) {
        problem('Mã thủ thuật', 'UNKNOWN_CODE')
        continue
      }
      const people = []
      for (const p of item.people) {
        const employee = ctx.employees.find((e) => e.code === p.code)
        if (!employee) {
          problem('Mã nhân viên', 'UNKNOWN_CODE')
          continue
        }
        people.push({ employeeId: employee.id, role: p.role })
      }
      items.push({
        versionId: method.id,
        version: method.version,
        procedureId: method.procedureId,
        name: method.name,
        participants: people
      })
    }
    const ids = new Set(items.flatMap((m) => m.participants.map((p) => p.employeeId)))
    mapped.push({
      ...v,
      key,
      fingerprint,
      code,
      mapped: items,
      duplicate: !!old,
      primaryId: old?.primaryId ?? (ids.size === 1 ? [...ids][0]! : '')
    })
  }
  return { mapped, issues }
}
async function evaluate(
  d: ImportDependencies,
  tx: Tx,
  g: PastGroup,
  ctx: Options,
  digest: string,
  epoch: string,
  lock: boolean,
  paper?: PaperSource
) {
  const target = await d.history.inspect(tx, g.code, lock, !!d.position && !paper)
  const group = d.digest(JSON.stringify([g.source, g.code]))
  const { mapped, issues } = mapGroup(d, g, ctx, target, paper)
  if (paper) {
    requireFact(target.person?.id === paper.patientId && mapped.length <= 1, 'PATIENT_UNAVAILABLE')
    const course = target.courses.find((c) => c.id === paper.courseId)
    requireFact(course && ['ACTIVE', 'COMPLETED'].includes(course.status) && course.packageId, 'COURSE_CONFLICT')
  }
  // The same real visit may arrive with a different source and reference in an Excel import.
  for (const entry of mapped) {
    if (entry.duplicate) continue
    const start = firstTime(entry),
      end = lastTime(entry)
    if (
      target.visits.some(
        (v) =>
          (d.position || paper || v.paper) && v.start !== null && v.start < end && (v.end === null || v.end > start)
      )
    )
      issues.push({ line: entry.line, field: 'Thời gian', code: 'DUPLICATE_INTERVAL' })
  }
  const verificationKey = d.digest(JSON.stringify([epoch, digest, group, ctx.version, target, mapped]))
  const recorded = (await d.proof(tx, verificationKey)) as (Evidence & { after: { position?: string } }) | null
  // A pre-Q74 desk log is not proof of a web doctor's verification. Only
  // expose the mapping fields, never the audit payload in the preview.
  const valid = recorded && (!d.position || recorded.after.position === 'DOCTOR')
  const proof = valid
    ? {
        actor: recorded.actor,
        at: recorded.at,
        after: {
          employeeId: recorded.after.employeeId,
          data: recorded.after.data,
          steps: recorded.after.steps
        }
      }
    : null
  // The importer must see the exact evidence that will be used, even if the file did not change.
  const token = d.digest(JSON.stringify([verificationKey, proof]))
  const pending = mapped.filter((v) => !v.duplicate)
  const courses = [...new Set(mapped.map((v) => v.course))].map((ref, row) => {
    const visits = mapped.filter((v) => v.course === ref)
    const prior = target.courses.find((c) => (paper ? c.id === paper.courseId : c.ref === ref && c.source === g.source))
    if (d.position && target.courses.some((c) => c.ref === ref && c.source !== g.source))
      issues.push({ line: visits[0]!.line, field: 'Nguồn dữ liệu', code: 'SOURCE_CONFLICT' })
    const after = (prior?.completed ?? 0) + visits.filter((v) => !v.duplicate && counts(v)).length
    const total = visits[0]!.total
    if (prior && prior.total !== total)
      issues.push({ line: visits[0]!.line, field: 'Tổng buổi', code: 'COURSE_CONFLICT' })
    return {
      row,
      ref,
      total,
      prior: prior?.completed ?? 0,
      after,
      over: Math.max(0, after - total),
      linked: prior?.id ?? null,
      packageId: prior?.packageId ?? null,
      status: prior?.status ?? null
    }
  })
  const available = target.courses
    .filter((c) => !c.ref && ['ACTIVE', 'COMPLETED'].includes(c.status))
    .map((c) => ({
      id: c.id,
      number: c.number,
      total: c.total,
      completed: c.completed,
      status: c.status,
      packageId: c.packageId
    }))
  const visits = mapped.map((v, row) => ({
    row,
    ref: v.ref,
    line: v.line,
    course: v.course,
    code: v.diagnosis,
    version: v.code.version,
    retired: v.code.status !== 'ACTIVE',
    source: v.sourceRef,
    duplicate: v.duplicate,
    people: participants(v).map((code) => ({ code, id: ctx.employees.find((e) => e.code === code)?.id })),
    primary: v.primaryId,
    items: v.items.map((i, j) => ({
      method: i.method,
      version: v.mapped[j]?.version,
      ref: i.ref,
      start: i.start,
      end: i.end,
      outcome: i.outcome
    }))
  }))
  const done = target.visits.filter((v) => v.state === 'COMPLETED')
  const after = done.concat(
    pending
      .filter((v) => v.outcome === 'Hoàn tất')
      .map((v) => ({
        code: v.diagnosis,
        start: firstTime(v),
        end: lastTime(v),
        paper: !!paper,
        state: 'COMPLETED',
        id: v.key,
        version: 1
      }))
  )
  const additions = pending.flatMap((v) =>
    v.mapped.flatMap((m, i) =>
      v.items[i]?.outcome === 'Hoàn tất' ? [{ id: m.procedureId, end: v.items[i]!.end }] : []
    )
  )
  const methods = Array.from(new Set([...target.methods.map((m) => m.id), ...additions.map((m) => m.id)]), (id) => {
    const prior = target.methods.find((m) => m.id === id)
    const added = additions.filter((m) => m.id === id)
    const last = Math.max(prior?.last ?? 0, ...added.map((m) => m.end))
    const other = Math.max(
      0,
      ...target.methods.filter((m) => m.id !== id).map((m) => m.last),
      ...additions.filter((m) => m.id !== id).map((m) => m.end)
    )
    return {
      code: ctx.methods.find((m) => m.procedureId === id)?.code,
      before: prior?.count ?? 0,
      after: (prior?.count ?? 0) + added.length,
      last,
      alternative: other > last ? other : null
    }
  })
  return {
    target,
    mapped,
    proof,
    verificationKey,
    paper,
    summary: {
      group,
      token,
      code: g.code,
      name: g.name,
      source: g.source,
      rows: g.rows,
      existing: !!target.person,
      unresolved: target.person?.review ?? false,
      problems: issues,
      visits,
      courses,
      available,
      methods,
      pending: pending.length,
      consecutiveBefore: streak(done),
      consecutiveAfter: streak(after),
      verified: proof?.after ?? null
    }
  }
}

function decide(
  d: ImportDependencies,
  g: PastGroup,
  ctx: Options,
  result: Awaited<ReturnType<typeof evaluate>>,
  mapping: VerifiedMapping,
  ack: boolean
) {
  const { mapped, target, summary } = result
  requireFact(
    ctx.employees.some((e) => e.id === mapping.employeeId && e.canExamine && e.employment === 'ACTIVE'),
    'EXAMINER_UNAVAILABLE'
  )
  const courses: WriteHistory['courses'] = []
  let number = Math.max(0, ...target.courses.map((c) => c.number))
  requireFact(mapping.data.length === summary.courses.length, 'COURSE_CONFLICT')
  for (const c of summary.courses) {
    const choice = mapping.data.find((a) => a.row === c.row)
    const pkg = ctx.packages.find((p) => p.id === choice?.id)
    requireFact(choice && pkg, 'PACKAGE_REQUIRED')
    const original = target.courses.find((o) => o.id === choice.courseId)
    requireFact(
      !choice.courseId ||
        (original &&
          original.total === c.total &&
          original.status === choice.status &&
          original.packageId === pkg.id &&
          (!original.ref ||
            result.paper?.courseId === original.id ||
            (original.ref === c.ref && original.source === g.source))),
      'COURSE_CONFLICT'
    )
    requireFact(!c.linked || original?.id === c.linked, 'COURSE_CONFLICT')
    requireFact(!original || !courses.some((a) => a.id === original.id), 'COURSE_CONFLICT')
    const prior = original?.completed ?? 0
    if (prior + c.after - c.prior > c.total) requireFact(ack, 'OVER_CONFIRM')
    courses.push({
      id: original?.id ?? d.uid(),
      number: original?.number ?? ++number,
      existing: !!original,
      ref: c.ref,
      status: choice.status,
      pkg,
      prior
    })
  }
  const open = target.courses.filter((c) => c.status === 'ACTIVE' || c.status === 'PENDING_INITIAL_EXAM').length
  requireFact(open + courses.filter((c) => !c.existing && c.status === 'ACTIVE').length <= 1, 'OPEN_COURSE_CONFLICT')
  const multi = mapped.filter((v) => !v.duplicate && !v.primaryId)
  requireFact(mapping.steps.length === multi.length, 'PRIMARY_REQUIRED')
  for (const [row, v] of mapped.entries()) {
    if (v.duplicate || v.primaryId) continue
    const primary = mapping.steps.find((p) => p.row === row)
    requireFact(
      primary && v.mapped.some((m) => m.participants.some((p) => p.employeeId === primary.employeeId)),
      'PRIMARY_REQUIRED'
    )
    v.primaryId = primary.employeeId
  }
  return courses
}
export class PreviewTreatmentHistory {
  constructor(private readonly d: ImportDependencies) {}
  async execute(actor: string, file: ImportFile, clinical: boolean) {
    const d = this.d
    return d.uow.run(async (tx) => {
      const permission = clinical ? 'history:verify' : 'history:preview'
      await d.security.require(tx, actor, permission)
      if (file.paper) await d.security.require(tx, actor, 'backfill:write')
      const state = await d.windows.current(tx, false)
      requireFact(!state.recovery, 'RECOVERY_REQUIRED')
      const ctx = await resources(d, tx),
        groups = []
      for (const g of grouped(file, state.now)) {
        groups.push((await evaluate(d, tx, g, ctx, file.digest, state.epoch, false, file.paper)).summary)
      }
      const last = await d.windows.current(tx, false)
      requireFact(
        last.configVersion === state.configVersion && state.epoch === last.epoch && !last.recovery,
        'STALE_PREVIEW'
      )
      await d.security.require(tx, actor, permission)
      if (file.paper) await d.security.require(tx, actor, 'backfill:write')
      return {
        actorId: actor,
        file: file.digest,
        epoch: state.epoch,
        configVersion: ctx.version,
        groups,
        policy: { uses: ctx.policy.uses, days: ctx.policy.returnDays, reviewAfter: ctx.policy.reviewAfter },
        packages: ctx.packages.map(({ id, code, name, version }) => ({ id, code, name, version })),
        reviewers: ctx.employees
          .filter(
            (e) => (d.reviewerId === undefined || d.reviewerId === e.id) && e.canExamine && e.employment === 'ACTIVE'
          )
          .map(({ id, code, name }) => ({ id, code, name }))
      }
    })
  }
}

export class ConfirmTreatmentHistory {
  constructor(private readonly d: ImportDependencies) {}
  async execute(user: Identity, file: ImportFile, decisions: Decision[], verify: boolean) {
    const d = this.d
    const permission = verify ? 'history:verify' : 'history:confirm'
    const now = await d.uow.run(async (tx) => {
      await d.security.require(tx, user.actor, permission)
      if (file.paper) await d.security.require(tx, user.actor, 'backfill:write')
      const s = await d.windows.current(tx, false)
      requireFact(!s.recovery && s.epoch === user.epoch, 'RECOVERY_REQUIRED')
      requireFact(s.configVersion === user.expectedConfigVersion, 'STALE_PREVIEW')
      return s.now
    })
    const groups = new Map(grouped(file, now).map((g) => [d.digest(JSON.stringify([g.source, g.code])), g]))
    const results = []
    requireFact(new Set(decisions.map((r) => r.group)).size === decisions.length, 'INVALID_DATA')
    for (const decision of decisions) {
      const g = groups.get(decision.group)
      if (!g) {
        results.push({ group: decision.group, status: 'STALE_PREVIEW' })
        continue
      }
      try {
        const saved = await d.uow.run(async (tx) => {
          await d.security.require(tx, user.actor, permission)
          if (file.paper) await d.security.require(tx, user.actor, 'backfill:write')
          const session = await d.windows.current(tx, false)
          requireFact(!session.recovery && session.epoch === user.epoch, 'RECOVERY_REQUIRED')
          const operation = verify ? 'HISTORY_VERIFIED' : file.paper ? 'PAPER_IMPORTED' : 'HISTORY_IMPORTED'
          const action = {
            ...user,
            operation,
            key: d.digest(JSON.stringify([user.key, decision.group])),
            payload: { file: file.digest, decision }
          }
          const replay = await d.security.claim(tx, action)
          if (replay) return { value: replay.value as { status: string }, revision: replay.revision, changed: false }
          const ctx = await resources(d, tx)
          const result = await evaluate(d, tx, g, ctx, file.digest, user.epoch, true, file.paper)
          const { summary, target, mapped, proof } = result
          const state = await d.windows.current(tx, true)
          requireFact(state.epoch === user.epoch && !state.recovery, 'RECOVERY_REQUIRED')
          requireFact(
            ctx.version === state.configVersion &&
              state.configVersion === user.expectedConfigVersion &&
              decision.token === summary.token,
            'STALE_PREVIEW'
          )
          requireFact(!summary.problems.length, 'INVALID_GROUP')
          requireFact(summary.pending, 'DUPLICATE')
          if (!verify) requireFact(proof && !decision.mapping, 'VERIFICATION_REQUIRED')
          const mapping = verify ? decision.mapping : proof?.after
          requireFact(mapping, 'VERIFICATION_REQUIRED')
          if (verify && d.reviewerId !== undefined) requireFact(mapping.employeeId === d.reviewerId, 'FORBIDDEN')
          const courses = decide(d, g, ctx, result, mapping, decision.acknowledgeOverrun)
          await d.security.require(tx, user.actor, permission)
          if (file.paper) await d.security.require(tx, user.actor, 'backfill:write')
          for (const v of mapped)
            for (const item of v.mapped)
              requireFact(
                await d.resources.procedurePair(tx, item.procedureId, item.versionId, true),
                'HISTORY_MISMATCH'
              )
          const patientId = target.person?.id ?? d.uid()
          const paper =
            file.paper && !verify ? { sessionId: d.uid(), originalConfirmer: file.paper.originalConfirmer } : null
          if (!verify && proof)
            await d.history.save(tx, {
              ...(paper ? { paper } : {}),
              patientId,
              newPerson: !target.person,
              internalCode: g.code,
              name: g.name,
              source: g.source,
              visits: mapped,
              courses,
              verified: proof,
              actor: user.actor,
              now: state.now
            })
          const value = { status: verify ? 'VERIFIED' : 'IMPORTED', total: summary.pending }
          const receipt = { value, pending: false, ...(await d.revisions.advance(tx, user.actor)) }
          const dates = paper
            ? [
                ...new Set(
                  mapped.flatMap((v) => v.items.map((i) => new Date(i.end + 7 * 3600000).toISOString().slice(0, 10)))
                )
              ]
            : []
          if (paper) await d.invalidateDaily(tx, user.actor, dates, receipt.revision, paper.sessionId, state.now)
          await d.security.record(tx, {
            event: operation,
            actor: user.actor,
            at: state.now,
            entityType: verify ? 'intake' : 'patient',
            entity: verify ? result.verificationKey : patientId,
            reason: user.reason,
            before: null,
            after: d.position
              ? {
                  ...(verify ? mapping : value),
                  ...(paper ? { dates, revision: receipt.revision, sessionId: paper.sessionId } : {}),
                  status: value.status,
                  position: d.position,
                  source: file.auditDigest ?? file.digest,
                  approvedBy: verify ? user.actor : proof?.actor,
                  examinerId: mapping.employeeId
                }
              : verify
                ? mapping
                : paper
                  ? { ...value, dates, revision: receipt.revision, sessionId: paper.sessionId }
                  : value
          })
          await d.security.remember(tx, action, receipt)
          return { value, revision: receipt.revision, changed: true }
        })
        if (saved.changed)
          try {
            d.publish({
              operation: verify ? 'HISTORY_VERIFIED' : file.paper ? 'PAPER_IMPORTED' : 'HISTORY_IMPORTED',
              epoch: user.epoch,
              revision: saved.revision
            })
          } catch {
            d.notifyFailure()
          }
        results.push({ group: decision.group, ...saved.value })
      } catch (e) {
        if (e instanceof DomainError && ['UNAUTHENTICATED', 'FORBIDDEN', 'RECOVERY_REQUIRED'].includes(e.code)) throw e
        const sql = (e as { code?: string }).code
        if (!(e instanceof DomainError) && !['23505', '23514', '23503', '40001', '40P01'].includes(sql ?? '')) throw e
        results.push({ group: decision.group, status: e instanceof DomainError ? e.code : 'GROUP_CONFLICT' })
      }
    }
    return { results }
  }
}
