import { DomainError } from '../shared/domain-error.js'
import { claims } from './availability.js'
import { byId, cohort, minute, type Demand, type Program, type Result, type Snapshot } from './model.js'
import { solve, staffingSummary } from './solve.js'
import { gapFinder } from './gaps.js'

export interface Profile {
  mix: readonly { packageId: string; weight: number }[]
  initialExamRatio: number
}
export function allocate(profile: Profile, n: number) {
  const { mix, initialExamRatio } = profile
  const total = mix.reduce((sum, x) => sum + x.weight, 0)
  if (
    !mix.length ||
    new Set(mix.map((x) => x.packageId)).size !== mix.length ||
    !mix.every((x) => x.packageId && Number.isSafeInteger(x.weight) && x.weight > 0) ||
    !Number.isSafeInteger(n) ||
    n < 0 ||
    !Number.isSafeInteger(total * Math.max(1, n)) ||
    !Number.isFinite(initialExamRatio) ||
    initialExamRatio < 0 ||
    initialExamRatio > 1
  )
    throw new DomainError('INVALID_PROFILE')
  const shares = mix.map((x) => ({
    id: x.packageId,
    count: Math.floor((x.weight * n) / total),
    remainder: (x.weight * n) % total,
    exams: 0
  }))
  shares.sort((a, b) => b.remainder - a.remainder || byId(a, b))
  const extra = n - shares.reduce((sum, x) => sum + x.count, 0)
  shares.slice(0, extra).forEach((x) => x.count++)
  const exams = Math.ceil(n * initialExamRatio)
  for (const x of shares) {
    x.exams = n === 0 ? 0 : Math.floor((x.count * exams) / n)
    x.remainder = n === 0 ? 0 : (x.count * exams) % n
  }
  shares.sort((a, b) => b.remainder - a.remainder || byId(a, b))
  shares.slice(0, exams - shares.reduce((sum, x) => sum + x.exams, 0)).forEach((x) => x.exams++)
  return shares.sort(byId).map((x) => ({ packageId: x.id, count: x.count, exams: x.exams }))
}

function arrivals(s: Snapshot, mix: ReturnType<typeof allocate>, programs: readonly Program[]): Demand[] {
  return mix.flatMap((row) => {
    const program = programs.find((p) => p.packageId === row.packageId)
    if (!program?.items.length) throw new DomainError('INVALID_PROFILE')
    return Array.from({ length: row.count }, (_, i): Demand => {
      const id = 'forecast/' + row.packageId + '/' + String(i).padStart(8, '0')
      return {
        ...program,
        orderFlexible: false,
        id,
        patient: id,
        orderId: id,
        orderVersion: 1,
        courseVersion: 1,
        version: 1,
        diagnosisVersion: 1,
        windowKey: s.windowKey,
        queued: s.asOf,
        guard: 'ELIGIBLE',
        prior: [],
        previousPrimary: null,
        waitUntil: null,
        bypasses: 0,
        needsExam: i < row.exams
      }
    })
  })
}

function baseResult(s: Snapshot, profile: Profile | null, queue: Result) {
  const visitors = cohort(s)
  const unknown = visitors.filter((v) => v.guard !== 'ELIGIBLE').length
  const details = visitors.map((v) => {
    const plan = queue.schedule.find((x) => x.visit === v.id)
    return {
      visit: v.id,
      start: plan?.start ?? null,
      release: plan?.release ?? null,
      status:
        v.guard !== 'ELIGIBLE'
          ? 'UNKNOWN'
          : plan
            ? 'FITS'
            : queue.termination === 'BEST_FOUND'
              ? 'UNSERVED'
              : 'UNCERTAIN'
    }
  })
  return {
    details,
    ...staffingSummary(s, queue.schedule),
    waiting: visitors.length,
    feasible: queue.schedule.length,
    unknown,
    unserved: visitors.length - unknown - queue.schedule.length,
    asOf: s.asOf,
    epoch: s.epoch,
    revision: s.revision,
    windowKey: s.windowKey,
    configVersion: s.configVersion,
    effectiveCutoff: s.effectiveCutoff,
    shiftEnd: s.shiftEnd,
    profile,
    rounding: 'LARGEST_REMAINDER_THEN_PACKAGE_ID',
    examRounding: 'CEIL_THEN_PROPORTIONAL',
    assumesImmediateArrival: true,
    assumedEligible: true,
    conditional: unknown > 0,
    termination: queue.termination,
    exploredCount: queue.exploredCount,
    allocation: allocateOrEmpty(profile),
    additionalNew: null as number | null
  }
}

type Progress = ReturnType<typeof baseResult> & { status: string }

export function forecast(
  s: Snapshot,
  profile: Profile | null,
  programs: readonly Program[],
  onProgress?: (value: Progress) => void
) {
  const queue = solve(s, s.shiftEnd, undefined, false, gapFinder(s, programs).score)
  const base = baseResult(s, profile, queue)
  if (!s.accepting || s.asOf >= s.effectiveCutoff || s.recovery)
    return { ...base, status: 'INTAKE_CLOSED', additionalNew: 0 }
  if (!profile) return { ...base, status: 'NEEDS_PROFILE' }
  if (
    queue.termination === 'NO_FEASIBLE_PLAN_WITHIN_BUDGET' ||
    queue.termination === 'CANDIDATE_LIMIT' ||
    queue.skipped.some((x) => x.reason === 'WAIT_REVIEW')
  )
    return { ...base, status: 'UNCERTAIN' }

  // Enumerate the integer mix at every N. Rounding can change package shares non-monotonically.
  const holds = [...s.holds, ...queue.schedule.flatMap(claims)]
  const beds = s.beds.filter((b) => b.kind === 'TREATMENT_BED' && b.admin === 'ACTIVE' && b.state === 'READY')
  const minimum = Math.min(
    ...profile.mix.map((row) => {
      const pkg = programs.find((p) => p.packageId === row.packageId)
      if (!pkg?.items.length) throw new DomainError('INVALID_PROFILE')
      return pkg.items.flatMap((i) => i.steps).reduce((sum, step) => sum + step.durationMinutes, s.policy.cleanup)
    })
  )
  const upper = beds.length * Math.floor((s.shiftEnd - s.asOf) / (minimum * minute))
  let additionalNew = 0,
    termination: Result['termination'] = 'BEST_FOUND'
  for (let n = 1; n <= upper; n++) {
    const candidates = s.policy.candidates - base.exploredCount
    if (candidates <= 0) {
      termination = 'CANDIDATE_LIMIT'
      break
    }
    const mix = allocate(profile, n)
    const result = solve(
      { ...s, holds, queue: arrivals(s, mix, programs), policy: { ...s.policy, candidates } },
      s.shiftEnd,
      undefined,
      true
    )
    base.exploredCount += result.exploredCount
    if (result.schedule.length === n) {
      additionalNew = n
      base.allocation = mix
      onProgress?.({ ...base, status: 'UNCERTAIN', termination: 'BEST_FOUND_TIME_LIMIT', additionalNew })
    }
    if (result.termination !== 'BEST_FOUND') {
      termination = 'CANDIDATE_LIMIT'
      break
    }
  }
  return {
    ...base,
    status: base.unknown || termination !== 'BEST_FOUND' ? 'UNCERTAIN' : termination,
    termination,
    additionalNew: termination !== 'BEST_FOUND' && !additionalNew ? null : additionalNew
  }
}

function allocateOrEmpty(profile: Profile | null) {
  return profile ? allocate(profile, 0) : []
}
