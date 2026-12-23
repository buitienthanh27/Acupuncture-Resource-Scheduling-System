import { describe,it,expect } from 'vitest'
import { gapFinder,requiredMinutes } from '../../src/backend/domain/scheduling/gaps.js'
import { solve } from '../../src/backend/domain/scheduling/solve.js'
import { at,fixture,demand,busy,direct,electric,staff } from './scheduling-fixture.js'

describe('POS-29 continuous opportunity',()=>{
  it('keeps the equipped bed for an uninterrupted opening without delaying the waiting patient',()=>{
    const s=fixture([demand()],40)
    s.employees=[staff('A',['heat']),staff('B',['electric'])]
    s.beds=[s.beds[0]!,{...s.beds[0]!,id:'G2'}]
    const g=gapFinder(s,[demand('E',[electric])])
    const original=solve(s)
    expect(original.schedule[0]?.bed).toBe('G1')
    expect(g.find(original.schedule).slot).toBeNull()
    const after=solve(s,s.shiftEnd,undefined,false,g.score)
    expect(after.schedule[0]).toMatchObject({bed:'G2',start:at(0)})
    expect(g.find(after.schedule)).toMatchObject({durationMinutes:40,targetReached:true,
      slot:{bed:'G1',employee:'B',machine:'M1',requiredMinutes:29}})
    expect(s.holds).toEqual([])
    expect(s.queue).toHaveLength(1)
  })
  it('does not join fragments or release open holds and respects the intake cutoff',()=>{
    const s=fixture([],32), program=demand('P',[direct('heat',10)])
    s.holds=[busy('A',15,17)]
    s.effectiveCutoff=s.asOf
    expect(gapFinder(s,[program]).find([])).toMatchObject({durationMinutes:15,targetReached:false,intakeOpen:false})
    for(const [id,kind] of [['M1','MACHINE'],['A','MONITOR'],['G1','BED']] as const) {
      s.holds=[busy(id,0,null,kind)]
      expect(gapFinder(s,[demand('E',[electric])]).find([]).slot).toBeNull()
    }
  })
  it('uses personal windows, buffers and qualifications across phases',()=>{
    const s=fixture([],45), program=demand('E',[electric])
    const e=staff('A')
    e.qualifications=e.qualifications.map(q=>({...q,start:at(16),end:at(45)}))
    s.employees=[e]
    expect(gapFinder(s,[program]).find([])).toMatchObject({durationMinutes:29,targetReached:false})
    e.monitorLimit=null
    expect(gapFinder(s,[program]).find([]).slot).toBeNull()
    s.queue=[demand('P',[direct('heat',45)])]
    expect(requiredMinutes(s,s.queue[0]!)).toBe(47)
    expect(solve(s,s.shiftEnd).skipped[0]?.reason).toBe('NO_SLOT')
  })
})
