import type { BedInfo, EmployeeInfo, MachineInfo } from '../../contracts/resources.js'
import {
  approveLimit,
  changeBed,
  changeDuty,
  check,
  mount,
  validateQualification,
  type AdminState,
  type Duty,
  type Qualification
} from '../../../domain/resources/resources.js'
import type { Dependencies, Identity } from '../../ports/resources.js'
import { command, first, version } from './command.js'

interface Update {
  id: string
  expectedVersion: number
}
type Edit<T> = { create: T } | (Update & { patch: Partial<Omit<T, 'code'>> })
export type BedEdit = Edit<Pick<BedInfo, 'name' | 'code' | 'kind' | 'zone' | 'sortOrder'>> & { admin?: AdminState }
export type MachineEdit = Edit<Pick<MachineInfo, 'name' | 'code' | 'device' | 'mobility' | 'storageZone'>> & {
  admin?: AdminState
}
export type EmployeeEdit = Edit<Pick<EmployeeInfo, 'name' | 'code' | 'jobTitle' | 'canExamine' | 'canTreat'>> & {
  employment?: EmployeeInfo['employment']
}

export class ManageBed {
  constructor(private readonly d: Dependencies) {}
  execute(user: Identity, input: BedEdit) {
    return command(this.d, user, 'resources:manage', 'BED_CHANGED', input, async (repo) => {
      if ('create' in input)
        return async () => ({
          before: null,
          after: await repo.saveBed(
            {
              ...input.create,
              id: this.d.uid(),
              version: 1,
              state: 'READY',
              admin: 'ACTIVE'
            },
            true
          )
        })
      const before = first(await repo.list('beds', [input.id], true))
      version(before.version, input.expectedVersion)
      check(before.admin !== 'RETIRED', 'RETIRED')
      check(!input.patch.kind || input.patch.kind === before.kind, 'IMMUTABLE_KIND')
      const admin = input.admin ? changeBed(before.admin, before.state, input.admin) : before.admin
      return async (state) => {
        if (admin === 'RETIRED') {
          const mounts = await repo.assignments(input.id, null)
          check(!mounts.some((m) => m.end === null || m.end > state.now), 'UNMOUNT_REQUIRED')
        }
        return { before, after: await repo.saveBed({ ...before, ...input.patch, admin }, false) }
      }
    })
  }
}

export class ManageMachine {
  constructor(private readonly d: Dependencies) {}
  execute(user: Identity, input: MachineEdit) {
    return command(this.d, user, 'resources:manage', 'MACHINE_CHANGED', input, async (repo, tx) => {
      if ('create' in input)
        return async () => ({
          before: null,
          after: await repo.saveMachine(
            {
              ...input.create,
              id: this.d.uid(),
              version: 1,
              admin: 'ACTIVE',
              location: null
            },
            true
          )
        })
      const before = first(await repo.list('machines', [input.id], true))
      version(before.version, input.expectedVersion)
      check(before.admin !== 'RETIRED', 'RETIRED')
      const next = { ...before, ...input.patch, admin: input.admin ?? before.admin }
      return async (state) => {
        if (next.admin === 'RETIRED' || next.mobility !== before.mobility || next.device !== before.device) {
          const mounts = await repo.assignments(null, input.id)
          check(!mounts.some((m) => m.end === null || m.end > state.now), 'UNMOUNT_REQUIRED')
          check(!(await this.d.clinical.machineOccupied(tx, input.id)), 'RESOURCE_CONFLICT')
        }
        return { before, after: await repo.saveMachine(next, false) }
      }
    })
  }
}

export interface Swap {
  bedId: string
  expectedVersion: number
  remove: string | null
  install: string | null
  storageZone?: string
}
export class AssignMachine {
  constructor(private readonly d: Dependencies) {}
  execute(user: Identity, input: Swap) {
    return command(this.d, user, 'resources:manage', 'MACHINE_ASSIGNMENT_CHANGED', input, async (repo, tx) => {
      const { remove, install, bedId } = input
      check(remove !== install, 'INVALID_ASSIGNMENT')
      const ids = [remove, install].filter((id): id is string => !!id)
      const rows = await repo.lock({ employees: [], beds: [bedId], machines: ids })
      const bed = first(rows.beds)
      version(bed.version, input.expectedVersion)
      check(bed.state === 'READY', 'RESOURCE_CONFLICT')
      check(!input.storageZone || (remove && !install), 'INVALID_ASSIGNMENT')
      for (const id of ids) check(!(await this.d.clinical.machineOccupied(tx, id)), 'RESOURCE_CONFLICT')
      return async ({ now }) => {
        const previous = (await repo.assignments(bedId, null)).filter((m) => m.end === null || m.end > now)
        const active = previous.find((m) => m.start <= now)
        check((active?.machineId ?? null) === remove, 'STALE_REVISION')
        if (active) {
          check(now > active.start, 'RESOURCE_CONFLICT')
          await repo.closeAssignment(active.id, user.actor, now)
        }
        if (install) {
          const machine = first(rows.machines.filter((m) => m.id === install))
          mount(machine, bed, { start: now, end: null }, await repo.assignments(bedId, install))
          await repo.assign(bedId, install, now, user.actor, user.reason)
        }
        for (const machine of rows.machines) {
          const stored =
            machine.id === remove && input.storageZone ? { ...machine, storageZone: input.storageZone } : machine
          await repo.saveMachine(stored, false)
        }
        const station = await repo.saveBed(bed, false)
        return {
          before: active ?? null,
          after: {
            station,
            machineId: install,
            effectiveAt: now,
            ...(input.storageZone && { storageZone: input.storageZone, removedMachineId: remove })
          }
        }
      }
    })
  }
}

export class ManageEmployee {
  constructor(private readonly d: Dependencies) {}
  execute(user: Identity, input: EmployeeEdit) {
    return command(this.d, user, 'resources:manage', 'EMPLOYEE_CHANGED', input, async (repo, tx) => {
      if ('create' in input)
        return async () => ({
          before: null,
          after: await repo.saveEmployee(
            {
              ...input.create,
              id: this.d.uid(),
              version: 1,
              duty: 'OFF_DUTY',
              pending: null,
              employment: 'ACTIVE',
              monitorLimit: null
            },
            true
          )
        })
      const before = first(await repo.list('employees', [input.id], true))
      version(before.version, input.expectedVersion)
      const load = await this.d.clinical.responsibilities(tx, input.id)
      const employment = input.employment ?? before.employment
      const duty = employment === 'INACTIVE' ? changeDuty(before, 'OFF_DUTY', load.actual) : {}
      return async () => ({
        before,
        after: {
          employee: await repo.saveEmployee(
            {
              ...before,
              ...input.patch,
              ...duty,
              employment
            },
            false
          ),
          recheck: load.plannedIds
        }
      })
    })
  }
}

export class ApproveMonitorLimit {
  constructor(private readonly d: Dependencies) {}
  execute(user: Identity, input: Update & { limit: number }) {
    return command(
      this.d,
      user,
      'employees:approve-monitor-limit',
      'MONITOR_LIMIT_APPROVED',
      input,
      async (repo, tx) => {
        const before = first(await repo.list('employees', [input.id], true))
        version(before.version, input.expectedVersion)
        const load = await this.d.clinical.responsibilities(tx, input.id)
        const decision = approveLimit(input.limit, load.monitors)
        return async () => ({
          before,
          after: {
            ...decision,
            recheck: load.plannedIds,
            employee: await repo.saveEmployee({ ...before, monitorLimit: input.limit }, false, user.actor)
          }
        })
      }
    )
  }
}

export class RequestEmployeeDutyChange {
  constructor(private readonly d: Dependencies) {}
  execute(user: Identity, input: Update & { targetStatus: Duty }) {
    return command(this.d, user, 'employees:duty', 'EMPLOYEE_DUTY', input, async (repo, tx) => {
      const before = first(await repo.list('employees', [input.id], true))
      version(before.version, input.expectedVersion)
      const load = await this.d.clinical.responsibilities(tx, input.id)
      const next = changeDuty(before, input.targetStatus, load.actual)
      const pending = !!next.pending
      return async (state) => ({
        before,
        config: false,
        pending,
        event: pending ? 'DUTY_CHANGE_REQUESTED' : 'DUTY_STATUS_CHANGED',
        after: {
          employee: await repo.saveEmployee({ ...before, ...next }, false),
          effectiveAt: state.now,
          recheck: load.plannedIds,
          status: pending ? 'HANDOFF_REQUIRED' : 'APPLIED'
        }
      })
    })
  }
}

export class ApproveQualification {
  constructor(private readonly d: Dependencies) {}
  revise(
    user: Identity,
    input: Update & {
      procedureId: string
      targetStart: number
      replacement: Pick<Qualification, 'skills' | 'end'> | null
    }
  ) {
    return command(
      this.d,
      user,
      'qualifications:approve',
      input.replacement ? 'QUALIFICATION_REVISED' : 'QUALIFICATION_WITHDRAWN',
      input,
      async (repo, tx) => {
        const employee = first(await repo.list('employees', [input.id], true))
        version(employee.version, input.expectedVersion)
        const terms = await repo.qualifications(input.id, input.procedureId)
        const before = first(terms.filter((t) => t.start === input.targetStart))
        const load = await this.d.clinical.responsibilities(tx, input.id)
        return async (state) => {
          const start = Math.max(state.now, before.start)
          check(before.end === null || before.end > start, 'STALE_REVISION')
          const term = input.replacement ? { ...input.replacement, procedureId: input.procedureId, start } : null
          if (term)
            validateQualification(
              term,
              terms.filter((t) => t !== before && t.start !== t.end)
            )
          await repo.closeQualification(input.id, input.procedureId, before.start, state.now)
          if (term) await repo.qualify(input.id, term, user.actor)
          return {
            before,
            after: {
              term,
              effectiveAt: state.now,
              recheck: load.plannedIds,
              employee: await repo.saveEmployee(employee, false)
            }
          }
        }
      }
    )
  }
  execute(user: Identity, input: Update & Qualification) {
    return command(this.d, user, 'qualifications:approve', 'QUALIFICATION_APPROVED', input, async (repo) => {
      const before = first(await repo.list('employees', [input.id], true))
      version(before.version, input.expectedVersion)
      const terms = await repo.qualifications(input.id, input.procedureId)
      validateQualification(
        input,
        terms.filter((t) => t.start !== t.end)
      )
      return async () => {
        await repo.qualify(input.id, input, user.actor)
        return { before: terms, after: { term: input, employee: await repo.saveEmployee(before, false) } }
      }
    })
  }
}
