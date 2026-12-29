import { expect, it } from 'vitest'
import { db, operator, runtime } from './clinic-api.js'
import { employee, prepare } from './scheduling-fixture.js'
import { PgUnitOfWork } from '../../src/backend/infrastructure/database/pg-unit-of-work.js'
import { PgAllocation } from '../../src/backend/infrastructure/repositories/clinical/allocation.js'
import { PgClinicalReader } from '../../src/backend/infrastructure/repositories/clinical/scheduling.js'
import { PgDeskScope } from '../../src/backend/infrastructure/repositories/clinical/desk.js'
import { PgCatalogScope } from '../../src/backend/infrastructure/repositories/resources/pg-catalog.js'
import { monitorPeak } from '../../src/backend/domain/scheduling/availability.js'
import { solve } from '../../src/backend/domain/scheduling/solve.js'
import { at, demand, electric, fixture, now, staff } from '../unit/scheduling-fixture.js'

it('50 races for one monitoring slot use real employee locks, independent staff, beds, machines and live steps', async () => {
  const visits = [await prepare(), await prepare()]
  const uow = new PgUnitOfWork(runtime)
  const allocations = new PgAllocation(uow.resolve)
  const clinical = new PgClinicalReader(uow.resolve)
  const desk = new PgDeskScope(uow.resolve)
  const resources = new PgCatalogScope(uow.resolve)
  const staffIds = (await runtime.query('SELECT id FROM employees ORDER BY code')).rows.map((r) => r.id as string)
  const monitor = employee
  const direct = staffIds.filter((id) => id !== monitor)
  expect(direct.length).toBeGreaterThanOrEqual(2)
  await db.pool.query(
    `INSERT INTO employee_qualifications(employee_id,procedure_id,can_perform_setup,
    can_perform_closeout,approved_by_user_id,approved_at)
    SELECT e.id,p.id,true,true,$2,now()-interval '1 hour' FROM employees e CROSS JOIN procedures p WHERE e.id<>$1`,
    [monitor, operator]
  )
  const policy = (await runtime.query('SELECT id FROM scheduling_policies WHERE is_active')).rows[0].id
  const stations = (
    await runtime.query(`SELECT bed_id,machine_id FROM station_device_assignments ORDER BY bed_id LIMIT 2`)
  ).rows
  const jobs = await Promise.all(
    visits.map(async (visit, i) => {
      const order = (await runtime.query('SELECT id,ordered_items FROM treatment_orders WHERE visit_id=$1', [visit]))
        .rows[0]
      const item = order.ordered_items[0]
      const method = {
        ...electric,
        procedureId: item.procedureId,
        id: item.orderItemId,
        versionId: item.procedureVersionId
      }
      const v = { ...demand(visit, [method]), orderId: order.id }
      v.version = (await runtime.query('SELECT version FROM visits WHERE id=$1', [visit])).rows[0].version
      const s = fixture([v])
      const performer = direct[i]!
      const bed = stations[i]!.bed_id as string,
        machine = stations[i]!.machine_id as string
      s.policy.id = policy
      s.beds = [{ ...s.beds[0]!, id: bed }]
      s.machines = [{ ...s.machines[0]!, id: machine, location: bed }]
      s.employees = [
        staff(performer, [item.procedureId], ['SETUP_DIRECT', 'CLOSEOUT']),
        { ...staff(monitor, [item.procedureId], ['MACHINE_RUN']), monitorLimit: 1 }
      ]
      const plan = solve(s).schedule[0]!
      return { v, s, plan, performer, bed, machine }
    })
  )
  const attempt = (j: (typeof jobs)[number]) =>
    uow.run(async (tx) => {
      const { employees } = await resources.forTransaction(tx).lock({
        employees: [monitor, j.performer],
        beds: [j.bed],
        machines: [j.machine]
      })
      const cap = employees.find((e) => e.id === monitor)!.monitorLimit!
      const holds = await clinical.holds(tx, now)
      if (monitorPeak(holds, monitor, { start: at(5), end: at(25) }) >= cap) return null
      const session = await allocations.reserve(tx, {
        demand: j.v,
        policy: j.s.policy,
        plan: j.plan,
        source: 'AUTO_ASSIGN',
        actor: null,
        reason: 'fixture',
        bypasses: []
      })
      return { session, visit: j.v.id, bed: j.bed }
    })
  for (let round = 0; round < 50; round++) {
    const results = await Promise.all(jobs.map(attempt))
    const winners = results.filter((x) => x !== null)
    expect(winners, 'round ' + round).toHaveLength(1)
    const winner = winners[0]!
    await uow.run(async (tx) => {
      const repository = desk.forTransaction(tx)
      await repository.lockUnused(winner.visit, winner.session, winner.bed)
      await repository.releaseUnused(winner.session, operator, now)
      await uow.resolve(tx).query("UPDATE visits SET status='QUEUED_FOR_BED' WHERE id=$1", [winner.visit])
      expect(await clinical.holds(tx, now)).toEqual([])
    })
    for (const j of jobs)
      j.v.version = (await runtime.query('SELECT version FROM visits WHERE id=$1', [j.v.id])).rows[0].version
  }
  // Two separate pool connections. The contender cannot observe the old
  // capacity once a concurrent reduction has taken the employee lock.
  const owner = await runtime.connect()
  try {
    await owner.query('BEGIN')
    await owner.query('UPDATE employees SET max_concurrent_monitored_beds=0 WHERE id=$1', [monitor])
    const pending = attempt(jobs[0]!)
    const blocker = (await owner.query('SELECT pg_backend_pid() AS pid')).rows[0].pid
    try {
      await expect
        .poll(
          async () =>
            (
              await owner.query(
                'SELECT EXISTS (SELECT FROM pg_stat_activity WHERE $1=ANY(pg_blocking_pids(pid))) AS waiting',
                [blocker]
              )
            ).rows[0].waiting,
          { timeout: 3000 }
        )
        .toBe(true)
    } finally {
      await owner.query('COMMIT')
    }
    expect(await pending).toBeNull()
    expect((await runtime.query("SELECT FROM treatment_sessions WHERE status='RESERVED'")).rowCount).toBe(0)
  } finally {
    owner.release(true)
  }
}, 30000)
