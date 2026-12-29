import { DomainError } from '../../../domain/shared/domain-error.js'
import type { ExecutionStore } from '../../ports/clinical/execution.js'
import { alarm } from '../../../domain/clinical/execution.js'
import type { TransactionContext } from '../../../domain/shared/transaction-context.js'
import type { ReadSnapshotContext } from '../../../domain/shared/read-snapshot-runner.js'
import type { SchedulingDeps } from '../../ports/clinical/scheduling.js'
import { cohort } from '../../../domain/scheduling/model.js'
import { available, monitorPeak, mergeBusy } from '../../../domain/scheduling/availability.js'
import { readInputs, type ReadDependencies } from './inputs.js'

// Read labels and load in the same snapshot. Do not expose the chart, phone, birth date or order evidence.
export class ReadDispatchBoard {
  constructor(
    private readonly deps: SchedulingDeps,
    private readonly ports: ReadDependencies,
    private readonly transaction: (context: ReadSnapshotContext) => TransactionContext,
    private readonly store: ExecutionStore
  ) {}

  async closed(actor: string, term: string) {
    await this.deps.require(actor, 'board:read')
    const { orders } = this.ports
    await orders.uow.run((tx) => orders.security.require(tx, actor, 'execution:correct'))
    return this.deps.reader.runner.run(async (context) => {
      const tx = this.transaction(context)
      const desk = await orders.resources.desk(tx, actor)
      if (desk.recovery) throw new DomainError('RECOVERY_REQUIRED')
      return {
        actorId: actor,
        configVersion: desk.configVersion,
        recoveryEpoch: desk.epoch,
        revision: desk.revision,
        rows: await this.store.closed(tx, term)
      }
    })
  }

  async execute(actor: string) {
    await this.deps.require(actor, 'board:read')
    return this.deps.reader.runner.run(async (context) => {
      const tx = this.transaction(context)
      const { orders, clinical } = this.ports
      const { snapshot: s, programs } = await readInputs(this.ports, tx, undefined, true)
      const shift = (await orders.windows.current(tx, false)).snapshot!
      const desk = await orders.resources.desk(tx, actor)
      if (desk.recovery || s.epoch !== desk.epoch) throw new DomainError('RECOVERY_REQUIRED')
      if (desk.revision !== s.revision) throw new DomainError('STALE_REVISION')
      const roster = await orders.resources.roster(tx)
      const history = await orders.resources.historyOptions(tx)
      const { methods } = await orders.resources.treatmentOptions(tx)
      const sessions = await clinical.active(tx)
      const detail = async (row: (typeof sessions)[number]) => {
        const t = await this.store.load(tx, row.id, false)
        const currentOrder = await orders.orders.readOrder(tx, t.visit, false)
        return {
          ...row,
          orderVersion: currentOrder?.version ?? t.orderVersion,
          orderChanged: currentOrder?.version !== t.orderVersion,
          transferTarget: t.notes.transfer?.target,
          transferVersion: t.notes.transfer?.version,
          outcome: t.outcome,
          counted: t.counted,
          verified: t.notes.verified?.version === t.version,
          actualStart: t.start,
          actualEnd: t.end,
          beds: t.beds,
          moves: t.ranges.filter((h) => h.move && !h.released),
          incidents: t.notes.incidents ?? [],
          steps: t.steps.map((step) => {
            const reminder = alarm(step, s.asOf)
            const { id, execution, kind, status, employee, machine, planned, due, start, end } = step
            const pauseId = step.segments.find((r) => r.kind === 'PAUSE' && r.end === null)?.id
            const finish = Math.max(s.asOf + 1, (start ?? s.asOf) + due - planned)
            const recipients =
              status === 'IN_PROGRESS' || status === 'PAUSED'
                ? s.employees
                    .filter(
                      (e) =>
                        e.id !== employee &&
                        available(
                          e,
                          {
                            item: step.item,
                            employee: e.id,
                            kind,
                            equipment: machine,
                            start: s.asOf,
                            end: finish,
                            busyUntil: finish + s.policy.transition * 60000
                          },
                          step.procedure,
                          s.holds
                        )
                    )
                    .map((e) => e.id)
                : []
            return {
              recipients,
              item: step.item,
              device: step.device,
              procedure: step.procedure,
              segments: step.segments.map(({ kind, start, end, employeeId, machineId }) => ({
                kind,
                start,
                end,
                employeeId,
                machineId
              })),
              acknowledged: start !== null && !!t.notes.acknowledged?.includes(id + '/' + (start + due - planned)),
              id,
              execution,
              kind,
              status,
              employee,
              machine,
              planned,
              due,
              start,
              end,
              pauseId,
              resumeApproved: !!pauseId && pauseId === t.notes.resume?.id,
              name: history.methods.find((m) => m.id === step.versionId)?.name ?? step.name,
              reminder: reminder && !t.notes.acknowledged?.includes(reminder.id) ? reminder : null
            }
          })
        }
      }
      const active: Awaited<ReturnType<typeof detail>>[] = []
      for (const row of sessions) active.push(await detail(row))
      const records = await orders.desk.forTransaction(tx).queue()
      const queue = cohort(s)
      const visits = records
        .filter((r) => r.windowKey === s.windowKey || active.some((a) => a.visit === r.id))
        .map((r) => {
          const v = queue.find((x) => x.id === r.id)
          return {
            id: r.id,
            patientId: r.patientId,
            courseId: r.courseId,
            courseVersion: r.courseVersion,
            acknowledged: r.acknowledged,
            name: r.displayName,
            code: r.internalCode,
            version: r.version,
            state: r.state,
            queued: r.queuedAt ?? r.arrivedAt,
            arrived: r.arrivedAt,
            completed: r.completed,
            total: r.total,
            bypasses: r.bypassCount,
            examDesk: r.examDeskId,
            examiner: r.examinerId,
            due: r.due,
            guard: v?.guard ?? 'MISSING',
            waitUntil: v?.waitUntil ?? null,
            prior: v?.prior ?? [],
            items:
              v?.items.map((i) => ({
                id: i.id,
                name: history.methods.find((m) => m.id === i.versionId)?.name ?? 'Thủ thuật',
                device: i.device,
                minutes: i.steps.reduce((sum, x) => sum + x.durationMinutes, 0)
              })) ?? []
          }
        })
        .sort((a, b) => a.queued - b.queued || a.id.localeCompare(b.id))
      const employees = roster.employees
        .filter((e) => e.employment === 'ACTIVE' || active.some((a) => a.employees.includes(e.id)))
        .map((e) => {
          const direct = s.holds.filter((h) => h.kind === 'STAFF_DIRECT' && h.id === e.id)
          const current = direct.filter((h) => h.start <= s.asOf && (h.end === null || h.end > s.asOf))
          const { id, code, name, employment, duty, pending, monitorLimit, canTreat, canExamine } = e
          return {
            id,
            code,
            name,
            employment,
            duty,
            pending,
            monitorLimit,
            canTreat,
            canExamine,
            busy: current.length > 0,
            busyUntil: current.some((h) => h.end === null) ? null : Math.max(s.asOf, ...current.map((h) => h.end!)),
            load: Math.ceil(mergeBusy(direct, s.asOf, s.shiftEnd) / 60000),
            monitors: monitorPeak(s.holds, e.id, { start: s.asOf, end: s.asOf + 1 })
          }
        })
      const { tieBreakMode, waitAlertMinutes, waitAlertBypasses } = s.policy
      const { preferences } = await orders.resources.configuration(tx)
      return {
        actorId: actor,
        revision: s.revision,
        configVersion: s.configVersion,
        recoveryEpoch: s.epoch,
        asOf: s.asOf,
        windowKey: s.windowKey,
        start: shift.start,
        shiftEnd: s.shiftEnd,
        baseCutoff: shift.cutoff,
        extended: !!shift.extension,
        cutoff: s.effectiveCutoff,
        accepting: s.accepting,
        gate: s.asOf >= shift.end ? 'PAUSED' : desk.gate,
        mode: s.mode,
        autoResumeRequired: s.autoResumeRequired,
        visits,
        active,
        employees,
        beds: roster.beds
          .filter((b) => b.admin !== 'RETIRED')
          .sort((a, b) => a.sortOrder - b.sortOrder || a.code.localeCompare(b.code)),
        machines: roster.machines
          .filter((m) => m.admin !== 'RETIRED')
          .map((m) => ({
            ...m,
            occupied: s.holds.some(
              (h) => h.kind === 'MACHINE' && h.id === m.id && h.start <= s.asOf && (h.end === null || h.end > s.asOf)
            )
          })),
        preferences: { ...preferences, tieBreakMode, waitAlertMinutes, waitAlertBypasses },
        methods: methods.map(({ id, procedureId, name, totalMinutes }) => ({ id, procedureId, name, totalMinutes })),
        packages: programs.map((p) => ({
          id: p.packageId,
          name: history.packages.find((x) => x.id === p.packageId)?.name ?? 'Gói điều trị',
          minutes: p.items.flatMap((i) => i.steps).reduce((sum, x) => sum + x.durationMinutes, 0)
        })),
        cleanup: s.policy.cleanup,
        between: s.policy.between,
        exam: s.policy.exam
      }
    })
  }
}
