import {expect,it} from 'vitest'
import { at,direct,electric,fixture,demand,staff,busy } from './scheduling-fixture.js'
import { solve } from '../../src/backend/domain/scheduling/solve.js'
import { invalidPlacement,validateSchedule } from '../../src/backend/domain/scheduling/validate.js'
import { claims } from '../../src/backend/domain/scheduling/availability.js'

it('POS-29-S2 signed machine run and direct work share one bed but require two different people',()=>{
  const patient=demand('p',[electric,direct('heat')])
  const s=fixture([patient],30)
  s.employees=[staff('device',['electric']),staff('hands',['heat'])]
  expect(solve(s).schedule).toEqual([])
  patient.runWithDirect=['electric','heat']
  const plan=solve(s).schedule[0]!
  expect(plan).toMatchObject({start:at(0),release:at(29),treatmentEnd:at(27)})
  expect(plan.parts.map(p=>[p.kind,p.employee,p.start,p.end])).toEqual([
    ['SETUP_DIRECT','device',at(0),at(5)],['MACHINE_RUN','device',at(5),at(25)],
    ['CLOSEOUT','device',at(25),at(27)],['DIRECT','hands',at(5),at(20)]])
  expect(validateSchedule(s,[plan],s.shiftEnd)).toBeNull()
  expect(claims(plan).filter(h=>h.kind==='BED')).toMatchObject([{start:at(0),end:at(29)}])
  const bad=structuredClone(plan)
  bad.parts[3]!.employee='device'
  expect(invalidPlacement(s,patient,bad,[])).toBe('INVALID_OVERLAP')
  expect(invalidPlacement(s,patient,{...plan,release:at(22)},[])).toBe('INVALID_RELEASE')
  s.holds=[busy('hands',6,12)]
  expect(solve(s).schedule).toEqual([])
  s.holds=[]
  s.employees=[staff('same')]
  expect(solve(s).schedule).toEqual([])
  delete patient.runWithDirect
  expect(invalidPlacement(s,patient,plan,[])).toBe('INVALID_OVERLAP')
})

it('POS-29-S2 missing the buffer or a dependency keeps procedures serial',()=>{
  const patient=demand('p',[electric,direct('heat',20)])
  patient.runWithDirect=['electric','heat']
  const s=fixture([patient],30)
  s.employees=[staff('a'),staff('b')]
  expect(solve(s).schedule).toEqual([])
  patient.items=[electric,{...direct('heat'),dependsOn:['electric']}]
  expect(solve(s).schedule).toEqual([])
  s.shiftEnd=at(50)
  expect(solve(s).schedule[0]?.parts[3]?.start).toBe(at(28))
})
