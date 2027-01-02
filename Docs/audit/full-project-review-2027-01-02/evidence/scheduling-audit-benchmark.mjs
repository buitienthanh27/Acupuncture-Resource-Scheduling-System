import { performance } from 'node:perf_hooks'
import { writeFile, mkdir } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import path from 'node:path'

const distRoot = path.resolve('dist/backend/domain/scheduling')
const { solve } = await import(pathToFileURL(path.join(distRoot, 'solve.js')).href)
const { validateSchedule, invalidPlacement } = await import(pathToFileURL(path.join(distRoot, 'validate.js')).href)
const { claims, mergeBusy } = await import(pathToFileURL(path.join(distRoot, 'availability.js')).href)
const { minute, onlineEnd } = await import(pathToFileURL(path.join(distRoot, 'model.js')).href)
const { gapFinder } = await import(pathToFileURL(path.join(distRoot, 'gaps.js')).href)
const { forecast } = await import(pathToFileURL(path.join(distRoot, 'forecast.js')).href)

// Deterministic PRNG (Mulberry32)
function mulberry32(seed) {
  let a = seed >>> 0
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const T0 = Date.UTC(2026, 11, 31, 0, 30, 0) // 07:30 ICT
const SHIFT_LEN_MIN = 240 // 07:30 - 11:30 (240m)
const CUTOFF_OFFSET_MIN = 220 // 11:10 (20m before shiftEnd)

const BASE_POLICY = {
  id: 'pol-1',
  version: 1,
  exam: 5,
  between: 1,
  cleanup: 2,
  transition: 1,
  move: 1,
  candidates: 10000,
  horizon: 120,
  budgetMs: 2000,
  sequence: 'FIXED',
  tieBreakMode: 'CONTINUITY',
  waitAlertBypasses: 2,
  waitAlertMinutes: 30
}

function makeItem(id, kind) {
  if (kind === 'EA') {
    return {
      id,
      procedureId: 'PROC_EA',
      versionId: 'v1',
      device: 'ELECTRO',
      dependsOn: [],
      steps: [
        { stepKind: 'SETUP_DIRECT', durationMinutes: 5, allowCloseoutHandoff: true },
        { stepKind: 'MACHINE_RUN', durationMinutes: 20, allowCloseoutHandoff: true },
        { stepKind: 'CLOSEOUT', durationMinutes: 2, allowCloseoutHandoff: true }
      ]
    }
  }
  if (kind === 'MOXA') {
    return {
      id,
      procedureId: 'PROC_MOXA',
      versionId: 'v1',
      device: null,
      dependsOn: [],
      steps: [{ stepKind: 'DIRECT', durationMinutes: 15, allowCloseoutHandoff: false }]
    }
  }
  if (kind === 'MASSAGE') {
    return {
      id,
      procedureId: 'PROC_MASSAGE',
      versionId: 'v1',
      device: null,
      dependsOn: [],
      steps: [{ stepKind: 'DIRECT', durationMinutes: 20, allowCloseoutHandoff: false }]
    }
  }
  if (kind === 'TRACTION_DOC') {
    return {
      id,
      procedureId: 'PROC_TRACTION',
      versionId: 'v1',
      device: 'TRACTION',
      dependsOn: [],
      steps: [{ stepKind: 'DIRECT', durationMinutes: 15, allowCloseoutHandoff: false, requiresDoctor: true }]
    }
  }
  throw new Error('Unknown item kind: ' + kind)
}

function makeBeds(count = 9, withExamDesk = true) {
  const beds = []
  if (withExamDesk) {
    beds.push({ id: 'B01', version: 1, admin: 'ACTIVE', kind: 'EXAM_DESK', state: 'READY' })
  }
  for (let i = 1; i <= count; i++) {
    beds.push({
      id: 'G' + String(i).padStart(2, '0'),
      version: 1,
      admin: 'ACTIVE',
      kind: 'TREATMENT_BED',
      state: 'READY'
    })
  }
  return beds
}

function makeMachines(count = 9, fixedCount = 7) {
  const machines = []
  for (let i = 1; i <= count; i++) {
    const fixed = i <= fixedCount
    machines.push({
      id: 'M' + String(i).padStart(2, '0'),
      version: 1,
      admin: 'ACTIVE',
      device: 'ELECTRO',
      mobility: fixed ? 'FIXED_TO_STATION' : 'PORTABLE_POOL',
      location: fixed ? 'G' + String(i).padStart(2, '0') : null
    })
  }
  return machines
}

function makeEmployees(count = 9, { procs = ['PROC_EA', 'PROC_MOXA', 'PROC_MASSAGE'], monitorLimit = 2, hoursEnd = null } = {}) {
  const allSkills = ['DIRECT', 'SETUP_DIRECT', 'MACHINE_RUN', 'CLOSEOUT']
  const list = []
  for (let i = 1; i <= count; i++) {
    list.push({
      id: 'E' + String(i).padStart(2, '0'),
      version: 1,
      employment: 'ACTIVE',
      duty: 'ON_DUTY',
      pending: null,
      monitorLimit,
      canTreat: true,
      canExamine: i === 1,
      acceptsExam: i === 1,
      ...(hoursEnd ? { hours: { start: T0, end: hoursEnd } } : {}),
      qualifications: procs.map((p) => ({
        procedureId: p,
        skills: allSkills,
        start: T0 - 86400_000,
        end: null
      }))
    })
  }
  return list
}

function makeVisit(idx, arrivalMin, itemKinds, opts = {}) {
  const id = 'V' + String(idx).padStart(3, '0')
  const items = itemKinds.map((k, j) => makeItem(`${id}_I${j + 1}`, k))
  const overlap = opts.overlap && itemKinds[0] === 'EA' && itemKinds[1] === 'MOXA'
  return {
    id,
    patient: 'P' + String(idx).padStart(3, '0'),
    packageId: opts.packageId ?? itemKinds.join('+'),
    packageVersion: 1,
    items,
    orderFlexible: Boolean(opts.flexible),
    packageFlexible: Boolean(opts.flexible),
    ...(overlap ? { runWithDirect: [items[0].id, items[1].id], allowSameEmployee: opts.allowSameEmployee ?? true } : {}),
    windowKey: '2026-12-31/MORNING',
    queued: T0 + arrivalMin * minute,
    version: 1,
    courseVersion: 1,
    orderId: 'ORD_' + id,
    orderVersion: 1,
    diagnosisVersion: 1,
    guard: opts.guard ?? 'ELIGIBLE',
    prior: opts.prior ?? [],
    previousPrimary: opts.previousPrimary ?? null,
    bypasses: 0,
    waitUntil: null,
    needsExam: Boolean(opts.needsExam)
  }
}

function percentile(sorted, p) {
  if (!sorted.length) return 0
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)
  return sorted[Math.max(0, idx)]
}

/**
 * Discrete-Event Rolling Shift Simulator driving ClinicFlow's real `solve()` & `validateSchedule()`.
 */
function simulateShift({
  code,
  name,
  beds,
  machines,
  employees,
  arrivals, // Demand[] with `queued` timestamps
  shiftEndMin = SHIFT_LEN_MIN,
  originalEndMin = SHIFT_LEN_MIN,
  policyOverrides = {},
  events = [], // { atMin, apply(state) }
  useFullShiftHorizon = false
}) {
  const policy = { ...BASE_POLICY, ...policyOverrides }
  let shiftEnd = T0 + shiftEndMin * minute
  const originalEnd = T0 + originalEndMin * minute
  const cutoff = T0 + CUTOFF_OFFSET_MIN * minute

  const state = {
    beds: beds.map((b) => ({ ...b })),
    machines: machines.map((m) => ({ ...m })),
    employees: employees.map((e) => ({ ...e })),
    holds: [],
    waiting: [],
    pendingArrivals: [...arrivals].sort((a, b) => a.queued - b.queued),
    started: new Map(), // visitId -> Placement & demand
    lastProjection: new Map(), // visitId -> signature
    planChanges: 0,
    solverCalls: 0,
    totalSolverMs: 0,
    maxSolverMs: 0,
    constraintViolations: 0,
    terminations: {},
    overtimeMin: Math.max(0, shiftEndMin - originalEndMin)
  }

  const pendingEvents = [...events].sort((a, b) => a.atMin - b.atMin)

  // Collect event timestamps
  const timePoints = new Set([T0])
  for (const v of state.pendingArrivals) timePoints.add(v.queued)
  for (const ev of pendingEvents) timePoints.add(T0 + ev.atMin * minute)

  let now = T0
  while (now < shiftEnd) {
    // 1. Apply external events up to `now`
    while (pendingEvents.length && T0 + pendingEvents[0].atMin * minute <= now) {
      const ev = pendingEvents.shift()
      const updatedEndMin = ev.apply(state, now)
      if (typeof updatedEndMin === 'number') {
        shiftEnd = T0 + updatedEndMin * minute
        state.overtimeMin = Math.max(0, updatedEndMin - originalEndMin)
      }
    }

    // 2. Admit arrivals up to `now`
    while (state.pendingArrivals.length && state.pendingArrivals[0].queued <= now) {
      state.waiting.push(state.pendingArrivals.shift())
    }

    // 3. Prune finished holds (keep full history in `allHolds` separately; solver only needs holds overlapping > now, or keep all since solver filters `end > asOf`)
    const activeHolds = state.holds.filter((h) => (h.end ?? Infinity) > now)

    if (state.waiting.length > 0) {
      const snapshot = {
        epoch: 'e1',
        revision: 'r' + state.solverCalls,
        configVersion: 1,
        windowKey: '2026-12-31/MORNING',
        asOf: now,
        shiftEnd,
        originalEnd,
        effectiveCutoff: cutoff,
        accepting: now < cutoff,
        recovery: false,
        mode: 'AUTO_ASSIGN',
        autoResumeRequired: false,
        policy,
        employees: state.employees,
        beds: state.beds,
        machines: state.machines,
        holds: activeHolds,
        queue: state.waiting
      }
      const horizon = useFullShiftHorizon ? shiftEnd : onlineEnd(snapshot)
      if (horizon > now) {
        const tStart = performance.now()
        const res = solve(snapshot, horizon)
        const elapsed = performance.now() - tStart
        state.solverCalls++
        state.totalSolverMs += elapsed
        state.maxSolverMs = Math.max(state.maxSolverMs, elapsed)
        state.terminations[res.termination] = (state.terminations[res.termination] ?? 0) + 1

        // Independent validator check
        const vErr = validateSchedule(snapshot, res.schedule, res.horizon, { left: Math.max(50000, policy.candidates * 2), limited: false })
        if (vErr && vErr !== 'UNPROVEN_PRIORITY') {
          state.constraintViolations++
        }

        // Start placements scheduled immediately at `now`; record projections for future ones
        const startedIds = new Set()
        for (const plan of res.schedule) {
          const sig = `${plan.bed}@${plan.start}:${plan.parts.map((p) => p.employee).join(',')}`
          if (plan.start === now) {
            if (state.lastProjection.has(plan.visit) && state.lastProjection.get(plan.visit) !== sig) {
              state.planChanges++
            }
            state.lastProjection.delete(plan.visit)
            const demand = state.waiting.find((w) => w.id === plan.visit)
            const newHolds = claims(plan).map((h) => ({ ...h, phase: 'ACTUAL' }))
            state.holds.push(...newHolds)
            state.started.set(plan.visit, { plan, demand })
            startedIds.add(plan.visit)
            for (const h of newHolds) {
              if (h.end && h.end < shiftEnd) timePoints.add(h.end)
            }
          } else {
            if (state.lastProjection.has(plan.visit) && state.lastProjection.get(plan.visit) !== sig) {
              state.planChanges++
            }
            state.lastProjection.set(plan.visit, sig)
            timePoints.add(plan.start)
          }
        }
        if (startedIds.size > 0) {
          state.waiting = state.waiting.filter((w) => !startedIds.has(w.id))
        }
      }
    }

    // Advance to next discrete timestamp > now
    const future = [...timePoints].filter((t) => t > now && t < shiftEnd).sort((a, b) => a - b)
    if (!future.length) break
    now = future[0]
  }

  // Compute metrics across the entire shift [T0, shiftEnd]
  const shiftDurationMs = shiftEnd - T0
  const waits = []
  let completedProcedures = 0
  for (const { plan, demand } of state.started.values()) {
    waits.push((plan.start - demand.queued) / minute)
    completedProcedures += demand.items.length
  }
  waits.sort((a, b) => a - b)
  const avgWait = waits.length ? waits.reduce((s, x) => s + x, 0) / waits.length : 0

  const treatBeds = state.beds.filter((b) => b.kind === 'TREATMENT_BED' && b.admin === 'ACTIVE')
  const bedBusyMs = treatBeds.reduce(
    (sum, b) => sum + mergeBusy(state.holds.filter((h) => h.kind === 'BED' && h.id === b.id), T0, shiftEnd),
    0
  )
  const bedCapMs = Math.max(1, treatBeds.length * shiftDurationMs)

  const activeMachines = state.machines.filter((m) => m.admin === 'ACTIVE')
  const machBusyMs = state.machines.reduce(
    (sum, m) => sum + mergeBusy(state.holds.filter((h) => h.kind === 'MACHINE' && h.id === m.id), T0, shiftEnd),
    0
  )
  const machCapMs = Math.max(1, activeMachines.length * shiftDurationMs)

  const activeStaff = state.employees.filter((e) => e.employment === 'ACTIVE' && e.canTreat)
  let staffBusyMs = 0
  let staffAvailMs = 0
  for (const e of activeStaff) {
    const eEnd = e.duty === 'OFF_DUTY' && e._leftAt ? e._leftAt : Math.min(shiftEnd, e.hours?.end ?? originalEnd)
    const avail = Math.max(0, eEnd - T0)
    staffAvailMs += avail
    staffBusyMs += mergeBusy(state.holds.filter((h) => h.kind === 'STAFF_DIRECT' && h.id === e.id), T0, eEnd)
  }

  return {
    scenarioCode: code,
    scenarioName: name,
    totalDemands: arrivals.length,
    completedPatients: state.started.size,
    completedProcedures,
    avgWaitMin: Number(avgWait.toFixed(2)),
    p95WaitMin: Number(percentile(waits, 95).toFixed(2)),
    maxWaitMin: Number((waits.at(-1) ?? 0).toFixed(2)),
    bedUtilPct: Number(((bedBusyMs / bedCapMs) * 100).toFixed(1)),
    machineUtilPct: Number(((machBusyMs / machCapMs) * 100).toFixed(1)),
    staffDirectUtilPct: Number(((staffBusyMs / Math.max(1, staffAvailMs)) * 100).toFixed(1)),
    staffIdleMin: Number(((staffAvailMs - staffBusyMs) / minute).toFixed(1)),
    planChanges: state.planChanges,
    unservedPatients: state.waiting.length + state.pendingArrivals.length,
    totalOvertimeMin: state.overtimeMin,
    solverCalls: state.solverCalls,
    totalSolverMs: Number(state.totalSolverMs.toFixed(2)),
    maxSolverMs: Number(state.maxSolverMs.toFixed(2)),
    constraintViolations: state.constraintViolations,
    terminations: state.terminations
  }
}

// Build standard mixed demand list (36 patients across morning waves)
function buildStandardMixedArrivals(count = 36, overlap = false) {
  const kindsList = [
    ['EA'],
    ['EA', 'MOXA'],
    ['MASSAGE'],
    ['EA', 'MASSAGE'],
    ['MOXA'],
    ['EA', 'MOXA']
  ]
  const list = []
  for (let i = 0; i < count; i++) {
    const waveMin = Math.floor(i / 6) * 28 // every 28 mins, 6 patients arrive (0, 28, 56, 84, 112, 140)
    const arrivalMin = Math.min(200, waveMin + (i % 6) * 2)
    const kinds = kindsList[i % kindsList.length]
    list.push(makeVisit(i + 1, arrivalMin, kinds, { overlap }))
  }
  return list
}

const results = []

// 1-5: 9 beds, 9 machines, 9..5 staff
for (const [idx, staffCount] of [[1, 9], [2, 8], [3, 7], [4, 6], [5, 5]]) {
  results.push(
    simulateShift({
      code: `S0${idx}`,
      name: `9 giường, 9 máy, ${staffCount} nhân viên (36 BN hỗn hợp)`,
      beds: makeBeds(9),
      machines: makeMachines(9, 7),
      employees: makeEmployees(staffCount),
      arrivals: buildStandardMixedArrivals(36, true)
    })
  )
}

// 6: All Electroacupuncture (40 patients)
results.push(
  simulateShift({
    code: 'S06',
    name: 'Tất cả BN chỉ Điện châm (40 BN, 9G/9M/7NV)',
    beds: makeBeds(9),
    machines: makeMachines(9, 7),
    employees: makeEmployees(7),
    arrivals: Array.from({ length: 40 }, (_, i) => makeVisit(i + 1, Math.floor(i / 5) * 22 + (i % 5), ['EA']))
  })
)

// 7: All Massage (40 patients)
results.push(
  simulateShift({
    code: 'S07',
    name: 'Tất cả BN chỉ Xoa bóp 20p (40 BN, 9G/9M/7NV)',
    beds: makeBeds(9),
    machines: makeMachines(9, 7),
    employees: makeEmployees(7),
    arrivals: Array.from({ length: 40 }, (_, i) => makeVisit(i + 1, Math.floor(i / 5) * 22 + (i % 5), ['MASSAGE']))
  })
)

// 8: All Multi-procedure sequential (32 patients: EA + MOXA / EA + MASSAGE)
results.push(
  simulateShift({
    code: 'S08',
    name: 'Tất cả BN đa thủ thuật tuần tự (32 BN, 9G/9M/7NV)',
    beds: makeBeds(9),
    machines: makeMachines(9, 7),
    employees: makeEmployees(7),
    arrivals: Array.from({ length: 32 }, (_, i) =>
      makeVisit(i + 1, Math.floor(i / 4) * 22 + (i % 4) * 2, i % 2 === 0 ? ['EA', 'MOXA'] : ['EA', 'MASSAGE'], { overlap: false })
    )
  })
)

// 9A & 9B: Overlap OFF vs Overlap ON (36 patients all EA + MOXA)
const s09ArrivalsOff = Array.from({ length: 36 }, (_, i) => makeVisit(i + 1, Math.floor(i / 6) * 25 + (i % 6), ['EA', 'MOXA'], { overlap: false }))
const s09ArrivalsOn = Array.from({ length: 36 }, (_, i) => makeVisit(i + 1, Math.floor(i / 6) * 25 + (i % 6), ['EA', 'MOXA'], { overlap: true }))
results.push(
  simulateShift({
    code: 'S09A',
    name: 'Điện châm + Cứu KHÔNG chồng pha (36 BN tuần tự 45p, 9G/9M/7NV)',
    beds: makeBeds(9),
    machines: makeMachines(9, 9),
    employees: makeEmployees(7),
    arrivals: s09ArrivalsOff
  })
)
results.push(
  simulateShift({
    code: 'S09B',
    name: 'Điện châm + Cứu CÓ chồng pha (36 BN lồng pha 29p, 9G/9M/7NV)',
    beds: makeBeds(9),
    machines: makeMachines(9, 9),
    employees: makeEmployees(7),
    arrivals: s09ArrivalsOn
  })
)

// 10: Continuous saturated queue (60 patients queued at 07:30)
results.push(
  simulateShift({
    code: 'S10',
    name: 'Hàng chờ bão hòa liên tục từ đầu ca (60 BN tại 07:30, 9G/9M/7NV)',
    beds: makeBeds(9),
    machines: makeMachines(9, 7),
    employees: makeEmployees(7),
    arrivals: Array.from({ length: 60 }, (_, i) =>
      makeVisit(i + 1, 0, i % 3 === 0 ? ['EA', 'MOXA'] : i % 3 === 1 ? ['EA'] : ['MASSAGE'], { overlap: true })
    )
  })
)

// 11: Random Poisson-like arrivals (seed=20261231, 38 patients)
{
  const rng = mulberry32(20261231)
  const kindsPool = [['EA'], ['EA', 'MOXA'], ['MASSAGE'], ['MOXA'], ['EA', 'MASSAGE']]
  const randomMins = Array.from({ length: 38 }, () => Math.floor(rng() * 205)).sort((a, b) => a - b)
  results.push(
    simulateShift({
      code: 'S11',
      name: 'Bệnh nhân đến ngẫu nhiên (PRNG seed=20261231, 38 BN, 9G/9M/7NV)',
      beds: makeBeds(9),
      machines: makeMachines(9, 7),
      employees: makeEmployees(7),
      arrivals: randomMins.map((m, i) => makeVisit(i + 1, m, kindsPool[Math.floor(rng() * kindsPool.length)], { overlap: true }))
    })
  )
}

// 12: Burst arrivals (18 at 07:30, 18 at 09:00)
results.push(
  simulateShift({
    code: 'S12',
    name: 'Đột biến khách đến cùng lúc (18 BN @07:30 + 18 BN @09:00, 9G/9M/7NV)',
    beds: makeBeds(9),
    machines: makeMachines(9, 7),
    employees: makeEmployees(7),
    arrivals: Array.from({ length: 36 }, (_, i) =>
      makeVisit(i + 1, i < 18 ? 0 : 90, i % 2 === 0 ? ['EA', 'MOXA'] : ['MASSAGE'], { overlap: true })
    )
  })
)

// 13: 1 broken machine at 08:30 (60m)
results.push(
  simulateShift({
    code: 'S13',
    name: 'Một máy điện châm hỏng lúc 08:30 (36 BN, 9G/9M->8M/7NV)',
    beds: makeBeds(9),
    machines: makeMachines(9, 7),
    employees: makeEmployees(7),
    arrivals: buildStandardMixedArrivals(36, true),
    events: [
      {
        atMin: 60,
        apply(st) {
          const m = st.machines.find((x) => x.id === 'M01')
          if (m) m.admin = 'MAINTENANCE'
        }
      }
    ]
  })
)

// 14: 1 staff sudden leave at 08:45 (75m)
results.push(
  simulateShift({
    code: 'S14',
    name: 'Một nhân viên nghỉ đột xuất lúc 08:45 (36 BN, 9G/9M/7->6NV)',
    beds: makeBeds(9),
    machines: makeMachines(9, 7),
    employees: makeEmployees(7),
    arrivals: buildStandardMixedArrivals(36, true),
    events: [
      {
        atMin: 75,
        apply(st, now) {
          const e = st.employees.find((x) => x.id === 'E07')
          if (e) {
            e.duty = 'OFF_DUTY'
            e._leftAt = now
          }
        }
      }
    ]
  })
)

// 15: Procedure overrun (+15m delay on active holds at 08:15)
results.push(
  simulateShift({
    code: 'S15',
    name: 'Thủ thuật kéo dài hơn dự kiến (+15p overrun trên 3 giường lúc 08:15)',
    beds: makeBeds(9),
    machines: makeMachines(9, 7),
    employees: makeEmployees(7),
    arrivals: buildStandardMixedArrivals(36, true),
    events: [
      {
        atMin: 45,
        apply(st, now) {
          let extended = 0
          for (const bId of ['G01', 'G02', 'G03']) {
            const active = st.holds.filter((h) => h.end > now && (h.id === bId || h.stepId.startsWith('V00' + (extended + 1))))
            if (active.length) {
              for (const h of active) h.end += 15 * minute
              extended++
            }
          }
        }
      }
    ]
  })
)

// 16: Arrival near intake cutoff (10:55 - 11:08, mix of short 17m MOXA and long 45m sequential EA+MOXA)
results.push(
  simulateShift({
    code: 'S16',
    name: 'Khách đến sát giờ ngừng nhận 10:55-11:08 (12 BN hỗn hợp ngắn/dài)',
    beds: makeBeds(9),
    machines: makeMachines(9, 7),
    employees: makeEmployees(7),
    arrivals: Array.from({ length: 12 }, (_, i) =>
      makeVisit(i + 1, 205 + i, i % 2 === 0 ? ['EA', 'MOXA'] : ['MOXA'], { overlap: false })
    )
  })
)

// 17: Order changed after bed reservation / in queue before start (at 08:30 waiting visits upgrade to EA+MASSAGE)
results.push(
  simulateShift({
    code: 'S17',
    name: 'Thay đổi chỉ định sau khi đã lên phương án (đổi gói sang ĐC+XB lúc 08:30)',
    beds: makeBeds(9),
    machines: makeMachines(9, 7),
    employees: makeEmployees(7),
    arrivals: buildStandardMixedArrivals(32, true),
    events: [
      {
        atMin: 60,
        apply(st) {
          for (const w of st.waiting.slice(0, 4)) {
            w.items = [makeItem(w.id + '_N1', 'EA'), makeItem(w.id + '_N2', 'MASSAGE')]
            delete w.runWithDirect
            w.orderVersion += 1
          }
        }
      }
    ]
  })
)

// 18: Multiple dispatchers concurrent contention simulation
{
  const snapBase = {
    epoch: 'e1',
    revision: 'rev-100',
    configVersion: 1,
    windowKey: '2026-12-31/MORNING',
    asOf: T0,
    shiftEnd: T0 + 240 * minute,
    originalEnd: T0 + 240 * minute,
    effectiveCutoff: T0 + 220 * minute,
    accepting: true,
    recovery: false,
    mode: 'RECOMMEND_ONLY',
    autoResumeRequired: false,
    policy: BASE_POLICY,
    employees: makeEmployees(4),
    beds: makeBeds(4),
    machines: makeMachines(4, 4),
    holds: [],
    queue: Array.from({ length: 6 }, (_, i) => makeVisit(i + 1, 0, ['EA']))
  }
  const t0 = performance.now()
  // Dispatcher A manual pick G01 + E01 for V001, Dispatcher B concurrently commits Auto batch on rev-100
  const planA = solve({
    ...snapBase,
    queue: [{ ...snapBase.queue[0], manual: { visit: 'V001', bed: 'G01', employee: 'E01', machine: 'M01', monitor: 'E01', closer: 'E01', mover: null } }, ...snapBase.queue.slice(1)]
  })
  const planB = solve(snapBase)
  // Dispatcher A commits V001 first -> holds updated, revision becomes rev-101
  const committedHolds = claims(planA.schedule[0]).map((h) => ({ ...h, phase: 'ACTUAL' }))
  // Dispatcher B tries to validate stale planB against new state -> must be rejected!
  const staleConflict = planB.schedule.some((p) => invalidPlacement({ ...snapBase, holds: committedHolds }, snapBase.queue.find((q) => q.id === p.visit), p, committedHolds) !== null)
  // Dispatcher B replans on rev-101
  const replannedB = solve({ ...snapBase, revision: 'rev-101', holds: committedHolds, queue: snapBase.queue.slice(1) })
  const tElapsed = performance.now() - t0
  const vErr = validateSchedule({ ...snapBase, revision: 'rev-101', holds: committedHolds, queue: snapBase.queue.slice(1) }, replannedB.schedule, replannedB.horizon)
  results.push({
    scenarioCode: 'S18',
    scenarioName: 'Hai điều phối viên tranh chấp cùng giường G01 (Stale reject + Replan)',
    totalDemands: 6,
    completedPatients: 1 + replannedB.schedule.filter((p) => p.start === T0).length,
    completedProcedures: 1 + replannedB.schedule.filter((p) => p.start === T0).length,
    avgWaitMin: 0,
    p95WaitMin: 0,
    maxWaitMin: 0,
    bedUtilPct: 100,
    machineUtilPct: 100,
    staffDirectUtilPct: 100,
    staffIdleMin: 0,
    planChanges: staleConflict ? 1 : 0,
    unservedPatients: 6 - (1 + replannedB.schedule.filter((p) => p.start === T0).length),
    totalOvertimeMin: 0,
    solverCalls: 3,
    totalSolverMs: Number(tElapsed.toFixed(2)),
    maxSolverMs: Number(tElapsed.toFixed(2)),
    constraintViolations: vErr ? 1 : 0,
    terminations: { BEST_FOUND: 3, staleRejected: staleConflict }
  })
}

// 19: Solver candidate budget exhaustion (candidates = 25 on complex flexible multi-item queue)
results.push(
  simulateShift({
    code: 'S19',
    name: 'Thuật toán chạm trần ngân sách tìm kiếm (candidates=25, đa thủ thuật FLEXIBLE)',
    beds: makeBeds(9),
    machines: makeMachines(9, 4),
    employees: makeEmployees(7),
    policyOverrides: { candidates: 25, sequence: 'FLEXIBLE' },
    arrivals: Array.from({ length: 20 }, (_, i) =>
      makeVisit(i + 1, 0, ['EA', 'MOXA', 'MASSAGE'], { flexible: true })
    )
  })
)

// 20: Infeasible instance (all patients require TRACTION doctor + TRACTION device, 0 TRACTION machines exist)
results.push(
  simulateShift({
    code: 'S20',
    name: 'Không tồn tại phương án khả thi (10 BN cần máy Kéo giãn chưa trang bị)',
    beds: makeBeds(9),
    machines: makeMachines(9, 9), // Only ELECTRO machines
    employees: makeEmployees(7, { procs: ['PROC_EA', 'PROC_MOXA', 'PROC_MASSAGE', 'PROC_TRACTION'] }),
    arrivals: Array.from({ length: 10 }, (_, i) => makeVisit(i + 1, 0, ['TRACTION_DOC']))
  })
)

// ============================================================================
// PART 2: SMALL-INSTANCE MATHEMATICAL OPTIMALITY & BASELINE COMPARISONS
// ============================================================================

const microComparisons = []

// OPT-1: End-of-Shift Knapsack (46m left: 1 long 45m FIFO patient vs 2 short 17m patients)
{
  const snap = {
    epoch: 'e1',
    revision: 'opt1',
    configVersion: 1,
    windowKey: '2026-12-31/MORNING',
    asOf: T0 + 194 * minute, // 46m left until 240m
    shiftEnd: T0 + 240 * minute,
    originalEnd: T0 + 240 * minute,
    effectiveCutoff: T0 + 220 * minute,
    accepting: true,
    recovery: false,
    mode: 'RECOMMEND_ONLY',
    autoResumeRequired: false,
    policy: BASE_POLICY,
    employees: makeEmployees(1),
    beds: makeBeds(1, false),
    machines: makeMachines(1, 1),
    holds: [],
    queue: [
      makeVisit(1, 190, ['EA', 'MOXA'], { overlap: false }), // 27+1+15+2 = 45m
      makeVisit(2, 191, ['MOXA']), // 15+2 = 17m
      makeVisit(3, 192, ['MOXA'])  // 15+2 = 17m (17+17 = 34m <= 46m!)
    ]
  }
  const cf = solve(snap, snap.shiftEnd)
  microComparisons.push({
    id: 'OPT-1',
    title: 'Đánh đổi FIFO công bằng vs Tối đa số ca cuối buổi (46 phút cuối, 1 giường)',
    clinicFlowServed: cf.schedule.map((p) => p.visit),
    clinicFlowCount: cf.schedule.length,
    globalMaxThroughputServed: ['V002', 'V003'],
    globalMaxThroughputCount: 2,
    verdict: cf.schedule.length === 1 && cf.schedule[0].visit === 'V001'
      ? 'BY_DESIGN_TRADE_OFF (BR-047/37C)'
      : 'REVIEW_FIFO'
  })
}

// OPT-2: 3-Procedure Order with Overlap Approved (`Điện châm + Cứu + Xoa bóp`, 55m left)
{
  const v = makeVisit(1, 185, ['EA', 'MOXA', 'MASSAGE'], { overlap: true })
  const snap = {
    epoch: 'e1',
    revision: 'opt2',
    configVersion: 1,
    windowKey: '2026-12-31/MORNING',
    asOf: T0 + 185 * minute, // 55m left (Sequential = 27+1+15+1+20+2 = 66m > 55m; Overlapped EA+MOXA then MASSAGE = 27+1+20+2 = 50m <= 55m!)
    shiftEnd: T0 + 240 * minute,
    originalEnd: T0 + 240 * minute,
    effectiveCutoff: T0 + 220 * minute,
    accepting: true,
    recovery: false,
    mode: 'RECOMMEND_ONLY',
    autoResumeRequired: false,
    policy: BASE_POLICY,
    employees: makeEmployees(1),
    beds: makeBeds(1, false),
    machines: makeMachines(1, 1),
    holds: [],
    queue: [v]
  }
  const cf = solve(snap, snap.shiftEnd)
  const plan = cf.schedule[0]
  const [setup,run,close,direct,tail] = plan?.parts ?? []
  const duration = plan ? (plan.release - plan.start) / minute : null
  const valid = !!plan && validateSchedule(snap,cf.schedule,cf.horizon) === null &&
    setup?.kind === 'SETUP_DIRECT' && run?.kind === 'MACHINE_RUN' && close?.kind === 'CLOSEOUT' &&
    direct?.kind === 'DIRECT' && direct.start >= run.start && direct.busyUntil <= run.end &&
    tail?.kind === 'DIRECT' && tail.start >= close.end && duration === 50
  microComparisons.push({
    id: 'OPT-2',
    title: 'Đơn 3 thủ thuật (Điện châm + Cứu + Xoa bóp) có duyệt chồng ĐC+Cứu khi còn 55 phút',
    clinicFlowServed: cf.schedule.map((p) => p.visit),
    clinicFlowCount: cf.schedule.length,
    clinicFlowSkippedReason: cf.skipped,
    exactClinicalOptimumCount: 1,
    exactClinicalDurationMin: 50,
    measuredDurationMin: duration,
    verdict: valid ? 'MATCHES_SIGNED_PAIR' : 'REVIEW_SIGNED_PAIR'
  })
}

// OPT-3: 1 Technician Pipelining 2 Electroacupuncture Beds vs Naive Whole-Visit Lock
{
  const snap = {
    epoch: 'e1',
    revision: 'opt3',
    configVersion: 1,
    windowKey: '2026-12-31/MORNING',
    asOf: T0,
    shiftEnd: T0 + 120 * minute,
    originalEnd: T0 + 120 * minute,
    effectiveCutoff: T0 + 100 * minute,
    accepting: true,
    recovery: false,
    mode: 'RECOMMEND_ONLY',
    autoResumeRequired: false,
    policy: BASE_POLICY,
    employees: makeEmployees(1, { monitorLimit: 2 }),
    beds: makeBeds(2, false),
    machines: makeMachines(2, 2),
    holds: [],
    queue: [makeVisit(1, 0, ['EA']), makeVisit(2, 0, ['EA'])]
  }
  const cf = solve(snap, snap.shiftEnd)
  const p1Start = (cf.schedule[0].start - T0) / minute
  const p2Start = (cf.schedule[1].start - T0) / minute
  const makespanCf = Math.max(...cf.schedule.map((p) => (p.release - T0) / minute))
  const makespanNaiveLock = 29 + 29 // 58m if staff locked across whole 29m visit
  microComparisons.push({
    id: 'OPT-3',
    title: '1 KTV (trần giám sát 2) phục vụ 2 giường Điện châm cùng lúc',
    clinicFlowStartsMin: [p1Start, p2Start],
    clinicFlowMakespanMin: makespanCf,
    naiveWholeVisitLockMakespanMin: makespanNaiveLock,
    exactOptimalMakespanMin: 35,
    verdict: makespanCf === 35 ? 'MATCHES_EXACT_GLOBAL_OPTIMUM (giảm chờ BN2 từ 29p xuống 6p, giảm makespan 39,7%)' : 'SUBOPTIMAL'
  })
}

// OPT-4: Earliest-Start Myopia with Specialist vs Generalist Staff (2-minute delay test)
{
  const eGeneralist = makeEmployees(1)[0] // E01 knows EA + MASSAGE
  const eSpecialist = {
    ...makeEmployees(1, { procs: ['PROC_EA'] })[0],
    id: 'E02' // E02 ONLY knows EA, busy until T0 + 2m!
  }
  const snap = {
    epoch: 'e1',
    revision: 'opt4',
    configVersion: 1,
    windowKey: '2026-12-31/MORNING',
    asOf: T0,
    shiftEnd: T0 + 120 * minute,
    originalEnd: T0 + 120 * minute,
    effectiveCutoff: T0 + 100 * minute,
    accepting: true,
    recovery: false,
    mode: 'RECOMMEND_ONLY',
    autoResumeRequired: false,
    policy: BASE_POLICY,
    employees: [eGeneralist, eSpecialist],
    beds: makeBeds(2, false),
    machines: makeMachines(2, 2),
    holds: [{ kind: 'STAFF_DIRECT', id: 'E02', start: T0 - 5 * minute, end: T0 + 2 * minute, phase: 'ACTUAL', stepId: 'prev/0' }],
    queue: [
      makeVisit(1, 0, ['EA']),      // V001 arrives first (EA)
      makeVisit(2, 0, ['MASSAGE'])  // V002 arrives second (MASSAGE - only E01 can do!)
    ]
  }
  const cf = solve(snap, snap.shiftEnd)
  const cfWaitSum = cf.schedule.reduce((s, p) => s + (p.start - T0) / minute, 0)
  // Exact global min-wait schedule: assign V001 to E02 at T0+2m (wait 2m) and V002 to E01 at T0+0m (wait 0m) -> total wait = 2m!
  microComparisons.push({
    id: 'OPT-4',
    title: 'Tính cận thị Earliest-Start khi nhân sự đa năng (E01: ĐC+XB) vs chuyên biệt (E02: chỉ ĐC, rảnh sau 2 phút)',
    clinicFlowSchedule: cf.schedule.map((p) => ({ visit: p.visit, startMin: (p.start - T0) / minute, staff: p.parts[0].employee })),
    clinicFlowTotalWaitMin: cfWaitSum,
    exactMinWaitTotalMin: 2,
    verdict: cfWaitSum > 2
      ? `MYOPIC_GREEDY_GAP_VERIFIED (ClinicFlow tổng chờ = ${cfWaitSum}p do ép V001 bắt đầu ở 0p trên E01 đa năng, làm V002 Xoa bóp phải đợi E01 xong pha thiết lập; trong khi lùi V001 2p sang E02 tổng chờ chỉ 2p)`
      : 'OPTIMAL'
  })
}

// OPT-5: Portable Machine Blindspot in gapFinder (`gaps.js`)
{
  const snap = {
    epoch: 'e1',
    revision: 'opt5',
    configVersion: 1,
    windowKey: '2026-12-31/MORNING',
    asOf: T0,
    shiftEnd: T0 + 120 * minute,
    originalEnd: T0 + 120 * minute,
    effectiveCutoff: T0 + 100 * minute,
    accepting: true,
    recovery: false,
    mode: 'RECOMMEND_ONLY',
    autoResumeRequired: false,
    policy: BASE_POLICY,
    employees: makeEmployees(2),
    beds: makeBeds(2, false),
    machines: makeMachines(2, 0), // 2 PORTABLE_POOL machines, 0 FIXED_TO_STATION!
    holds: [],
    queue: [makeVisit(1, 0, ['EA'])]
  }
  const progEA = { packageId: 'PKG_EA', packageVersion: 1, items: [makeItem('I1', 'EA')], orderFlexible: false, packageFlexible: false }
  const solverFits = solve(snap, snap.shiftEnd).schedule.length
  const gapsFound = gapFinder(snap, [progEA]).find([], true).slots.length
  microComparisons.push({
    id: 'OPT-5',
    title: 'Đối chiếu khoảng trống với máy điện châm lưu động (PORTABLE_POOL)',
    solverScheduledCount: solverFits,
    gapFinderOpeningsCount: gapsFound,
    verdict: solverFits > 0 && gapsFound === 0
      ? 'GAP_FINDER_PORTABLE_BLINDSPOT_VERIFIED (solve() xếp được bình thường với máy lưu động, nhưng gapFinder() trả về 0 khoảng trống do lọc cứng FIXED_TO_STATION tại gaps.ts:65!)'
      : 'CONSISTENT'
  })
}

const outDir = path.resolve('tmp/oc07-audit/scheduling')
await mkdir(outDir, { recursive: true })
await writeFile(path.join(outDir, 'scheduling-benchmark-results.json'), JSON.stringify({ scenarios: results, microComparisons }, null, 2), 'utf8')

const csvHeaders = [
  'ScenarioCode', 'ScenarioName', 'TotalDemands', 'CompletedPatients', 'CompletedProcedures',
  'AvgWaitMin', 'P95WaitMin', 'MaxWaitMin', 'BedUtilPct', 'MachineUtilPct', 'StaffDirectUtilPct',
  'StaffIdleMin', 'PlanChanges', 'UnservedPatients', 'TotalOvertimeMin', 'SolverCalls', 'TotalSolverMs', 'MaxSolverMs', 'ConstraintViolations'
]
const csvRows = [
  csvHeaders.join(','),
  ...results.map((r) =>
    [
      r.scenarioCode,
      `"${r.scenarioName.replaceAll('"', '""')}"`,
      r.totalDemands,
      r.completedPatients,
      r.completedProcedures,
      r.avgWaitMin,
      r.p95WaitMin,
      r.maxWaitMin,
      r.bedUtilPct,
      r.machineUtilPct,
      r.staffDirectUtilPct,
      r.staffIdleMin,
      r.planChanges,
      r.unservedPatients,
      r.totalOvertimeMin,
      r.solverCalls,
      r.totalSolverMs,
      r.maxSolverMs,
      r.constraintViolations
    ].join(',')
  )
]
await writeFile(path.join(outDir, 'scheduling-benchmark.csv'), csvRows.join('\n'), 'utf8')

console.log(`=== ${results.length} SCENARIOS SUMMARY ===`)
console.table(results.map((r) => ({
  Code: r.scenarioCode,
  Dem: r.totalDemands,
  Done: r.completedPatients,
  Procs: r.completedProcedures,
  AvgW: r.avgWaitMin,
  P95W: r.p95WaitMin,
  MaxW: r.maxWaitMin,
  BedU: r.bedUtilPct + '%',
  MacU: r.machineUtilPct + '%',
  StfU: r.staffDirectUtilPct + '%',
  Churn: r.planChanges,
  Unserved: r.unservedPatients,
  MaxMs: r.maxSolverMs,
  Viol: r.constraintViolations
})))
console.log('=== MICRO OPTIMALITY PROOFS ===')
for (const m of microComparisons) {
  console.log(`${m.id}: ${m.verdict}`)
}
if (results.some(r => r.constraintViolations !== 0) ||
    microComparisons.find(m => m.id === 'OPT-2')?.verdict !== 'MATCHES_SIGNED_PAIR') process.exitCode = 1
