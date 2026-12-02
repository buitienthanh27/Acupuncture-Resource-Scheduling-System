// Discovery calculator, not the application dispatcher or a clinical scheduling model.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const STEPS = {
  electro: [{ code: 'E', direct: 5, machine: 20 }],
  combined: [{ code: 'E', direct: 5, machine: 20 }, { code: 'C', direct: 15, machine: 0 }, { code: 'M', direct: 20, machine: 0 }]
};
const SHIFTS = { morning: { start: 450, duration: 240 }, afternoon: { start: 810, duration: 210 } };
const checksum = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const clock = minutes => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
const mean = values => values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length * 100) / 100 : null;

export function simulate(shiftKey, profile, earlyMinutes) {
  const shift = SHIFTS[shiftKey];
  const cutoff = shift.duration - earlyMinutes;
  const arrivals = Array.from({ length: shift.duration / 5 + 1 }, (_, i) => ({ id: `${shiftKey}-${i + 1}`, arrival: i * 5 }));
  const input = { shift, profile, steps: STEPS[profile], arrivals, beds: 9, machines: 9, staff: 6, withinPatientBuffer: 1, betweenPatientBedBuffer: 2 };
  const patients = arrivals.filter(p => p.arrival <= cutoff).map(p => ({ ...p, bed: null, next: 0, readyAt: p.arrival, active: false, finished: null, steps: [] }));
  const staffFree = Array(6).fill(0), machineFree = Array(9).fill(0);
  const beds = Array.from({ length: 9 }, () => ({ patient: null, freeAt: 0 }));
  const direct = [], machines = [], events = [];
  let lastTick = 0;
  // Finite synthetic drain window, shared between policies; not a real overtime authorization.
  const horizon = shift.duration + 240;
  for (let t = 0; t <= horizon; t++) {
    lastTick = t;
    for (let i = events.length - 1; i >= 0; i--) {
      const event = events[i];
      if (event.end !== t) continue;
      events.splice(i, 1);
      const p = patients[event.patient];
      p.active = false;
      p.next++;
      if (p.next === STEPS[profile].length) {
        p.finished = t;
        beds[p.bed] = { patient: null, freeAt: t + 2 };
      } else p.readyAt = t + 1;
    }
    // A fixed, explicitly non-optimal comparator: continue ready bed work before new admissions.
    const candidates = patients.map((p, index) => ({ p, index }))
      .filter(({ p }) => p.finished === null && !p.active && p.readyAt <= t)
      .sort((a, b) => Number(a.p.bed === null) - Number(b.p.bed === null) || a.p.readyAt - b.p.readyAt || a.p.arrival - b.p.arrival || a.index - b.index);
    for (const { p, index } of candidates) {
      const step = STEPS[profile][p.next];
      const worker = staffFree.findIndex(free => free <= t);
      if (worker < 0) break;
      const bed = p.bed === null ? beds.findIndex(b => b.patient === null && b.freeAt <= t) : p.bed;
      if (bed < 0) continue;
      const machine = step.machine ? machineFree.findIndex(free => free <= t) : null;
      if (step.machine && machine < 0) continue;
      if (p.bed === null) { p.bed = bed; p.started = t; beds[bed].patient = p.id; }
      const end = t + step.direct + step.machine;
      const work = { patient: p.id, code: step.code, staff: worker, bed, start: t, directEnd: t + step.direct, end, machine };
      p.steps.push(work);
      direct.push({ resource: worker, patient: p.id, start: t, end: t + step.direct });
      staffFree[worker] = t + step.direct;
      if (step.machine) {
        machineFree[machine] = end;
        machines.push({ resource: machine, patient: p.id, start: t, end, machinePhaseStart: t + step.direct });
      }
      p.active = true;
      events.push({ patient: index, end });
    }
    if (patients.every(p => p.finished !== null) && beds.every(b => b.freeAt <= t)) break;
  }
  const completed = patients.filter(p => p.finished !== null);
  const bedIntervals = completed.map(p => ({ resource: p.bed, patient: p.id, start: p.started, end: p.finished + 2 }));
  const lastFinish = completed.length ? Math.max(...completed.map(p => p.finished)) : null;
  const lastBedReady = bedIntervals.length ? Math.max(...bedIntervals.map(b => b.end)) : null;
  const issues = [];
  function validateIntervals(name, intervals) {
    for (const resource of new Set(intervals.map(i => i.resource))) {
      const ordered = intervals.filter(i => i.resource === resource).sort((a, b) => a.start - b.start);
      for (let i = 0; i < ordered.length; i++) {
        if (!(ordered[i].start < ordered[i].end)) issues.push(`${name} invalid interval`);
        if (i && ordered[i].start < ordered[i - 1].end) issues.push(`${name} overlap on ${resource}`);
      }
    }
  }
  validateIntervals('staff', direct); validateIntervals('bed', bedIntervals); validateIntervals('machine', machines);
  for (const p of completed) {
    if (p.started < p.arrival || p.arrival > cutoff || p.steps.length !== STEPS[profile].length) issues.push(`readiness/completeness ${p.id}`);
    for (let i = 0; i < p.steps.length; i++) {
      const task = p.steps[i], definition = STEPS[profile][i];
      if (task.bed !== p.bed || task.code !== definition.code || task.directEnd - task.start !== definition.direct || task.end - task.directEnd !== definition.machine) issues.push(`step/resource ${p.id}`);
      if (i && task.start < p.steps[i - 1].end + 1) issues.push(`patient buffer ${p.id}`);
    }
  }
  if (completed.length !== patients.length) issues.push('Synthetic horizon exhausted: accepted patients remain');
  const run = {
    shift: shiftKey, profile, earlyMinutes, inputHash: checksum(input), policyHash: checksum({ earlyMinutes, cutoffInclusive: true, meaning: 'arrival-reception', comparator: 'continue-ready-then-FCFS-v1' }),
    metrics: {
      shiftStart: clock(shift.start), shiftEnd: clock(shift.start + shift.duration), receptionCutoff: clock(shift.start + cutoff),
      arrivals: arrivals.length, accepted: patients.length, afterCutoff: arrivals.length - patients.length,
      completedWithinShift: completed.filter(p => p.finished <= shift.duration).length,
      completedAfterShift: completed.filter(p => p.finished > shift.duration).length,
      completedByDrain: completed.length, unfinishedAtHorizon: patients.length - completed.length,
      startsAfterShift: patients.filter(p => p.started > shift.duration).length,
      lastTreatmentFinish: lastFinish === null ? null : clock(shift.start + lastFinish),
      lastBedReadyModel: lastBedReady === null ? null : clock(shift.start + lastBedReady),
      treatmentOverrunMinutes: lastFinish === null ? 0 : Math.max(0, lastFinish - shift.duration),
      bedOverrunMinutes: lastBedReady === null ? 0 : Math.max(0, lastBedReady - shift.duration),
      meanFirstWaitMinutes: mean(patients.map(p => p.started - p.arrival)),
      meanInternalWaitMinutes: mean(completed.map(p => p.steps.slice(1).reduce((sum, task, i) => sum + task.start - p.steps[i].end - 1, 0))),
      unservedWait: 'Excluded arrivals reported separately; not assigned zero wait or assumed rescheduled',
      staffRestTime: null
    },
    validation: { status: issues.length ? 'Failed' : 'Passed', profile: 'ResourceFeasibleOnly', issues, lastTick, syntheticHorizon: horizon },
    schedule: { patients, direct, machines, beds: bedIntervals }
  };
  return run;
}

export function compare() {
  const runs = Object.keys(SHIFTS).flatMap(shift => Object.keys(STEPS).flatMap(profile => [0, 20].map(early => simulate(shift, profile, early))));
  for (let i = 0; i < runs.length; i += 2) {
    if (runs[i].inputHash !== runs[i + 1].inputHash) throw new Error('Comparison inputs differ');
    const commonIds = new Set(runs[i + 1].schedule.patients.map(p => p.id));
    for (const run of [runs[i], runs[i + 1]]) {
      const common = run.schedule.patients.filter(p => commonIds.has(p.id));
      run.metrics.commonCohortCount = common.length;
      run.metrics.commonCohortMeanFirstWaitMinutes = mean(common.map(p => p.started - p.arrival));
      run.metrics.commonCohortMeanInternalWaitMinutes = mean(common.map(p => p.steps.slice(1).reduce((sum, task, j) => sum + task.start - p.steps[j].end - 1, 0)));
    }
  }
  if (runs.some(r => r.validation.status !== 'Passed')) throw new Error('Fixture validation failed');
  return {
    recordedOn: '2026-11-16', timezone: 'Asia/Bangkok', kind: 'Exploratory cutoff calculator, not application implementation or clinical capacity evidence',
    sourceFileSha256: createHash('sha256').update(readFileSync(fileURLToPath(import.meta.url))).digest('hex'),
    manifest: {
      profile: 'ResourceFeasibleOnly', dataset: 'synthetic-arrivals-every-five-minutes-v1', randomization: 'none',
      resources: { beds: 9, machines: 9, staff: 6, independentCounts: true },
      assumptions: [
        'Compare reception cutoff inclusive at end or 20 minutes before end; people already received may begin and finish later.',
        'All synthetic arrivals are present, verified and exam-ready; first-course examination and no-shows are outside this fixture.',
        'All six synthetic workers are eligible for all modeled direct tasks; all nine generic machines support the modeled electro step. No continuity preference or skill heterogeneity is modeled.',
        'Electro is 5 direct plus 20 machine; combined order fixed for this fixture: electro, one-minute patient buffer, 15 direct Cuu, one-minute patient buffer, 20 direct massage.',
        'Two-minute bed turnover and one-minute patient transition use proposed DEC-019 scope. Staff are not locked by these buffers.',
        'Resource availability is hypothetically extended through a finite end+240-minute measurement horizon, identically in both cases. Four hours is a calculation bound, not a proposed real overtime cap or authorization.',
        'No extra closeout, cleanup, travel, numerical monitoring capacity, breaks or emergency interruptions are modeled. No clinical readiness or actual staff rest time is inferred.',
        'Use the same fixed continue-ready-then-FCFS heuristic in both cases; no optimization search or global optimality claim. Morning and afternoon are independent experiments, not a joint day roster.'
      ]
    },
    runs
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const result = compare();
  if (process.argv.includes('--write')) writeFileSync(new URL('./cutoff-comparison-results.json', import.meta.url), JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify({ passed: true, runs: result.runs.map(({ shift, profile, earlyMinutes, metrics, validation }) => ({ shift, profile, earlyMinutes, metrics, validation })) }, null, 2));
}
