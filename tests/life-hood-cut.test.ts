import {describe, expect, it} from 'vitest'
import {CHILD_CUT, childCutDue, CUT_MIN, CUT_SHORT, cutDue, cutSpot} from '@/lib/life/hood/cut'

describe('LIFE · the cut: a long known road is an edit, the arrival is still his (cut.ts)', () => {
  const from = {x: 0, z: 0}
  it('is offered only for a far place or step, never for a person, never while busy', () => {
    expect(cutDue({from, to: {x: 0, z: CUT_MIN + 5, kind: 'step'}, busy: false})).toBe(true)
    expect(cutDue({from, to: {x: 0, z: CUT_MIN + 5, kind: 'waypoint'}, busy: false})).toBe(true)
    expect(cutDue({from, to: {x: 0, z: CUT_MIN - 5, kind: 'step'}, busy: false})).toBe(false)
    expect(cutDue({from, to: {x: 0, z: 400, kind: 'giver'}, busy: false})).toBe(false)
    expect(cutDue({from, to: {x: 0, z: 400, kind: 'step'}, busy: true})).toBe(false)
    expect(cutDue({from, to: null, busy: false})).toBe(false)
  })
  it('lands him short of the target on open ground, facing it', () => {
    const to = {x: 0, z: 200}, s = cutSpot(from, to, () => true)!
    expect(Math.hypot(s.x - to.x, s.z - to.z)).toBeCloseTo(CUT_SHORT, 5)
    expect(Math.sin(s.heading) * (to.x - s.x) + Math.cos(s.heading) * (to.z - s.z)).toBeGreaterThan(0)
    // a wall on the line: the nearest open ground beside it
    const t = cutSpot(from, to, (x) => Math.abs(x) > 1)!
    expect(Math.abs(t.x)).toBeGreaterThan(1)
    expect(cutSpot(from, to, () => false)).toBeNull()
  })
  it('a child begins a long road on his own feet and is then cut to its end; from thirteen the road is his (life-near-home)', () => {
    const far = {x: 0, z: 400, kind: 'step' as const}, o = {age: 8, at: {x: 0, z: CHILD_CUT.walked}, from, to: far, busy: false}
    expect(childCutDue(o)).toBe(true)
    expect(childCutDue({...o, at: {x: 0, z: CHILD_CUT.walked - 2}})).toBe(false)
    expect(childCutDue({...o, age: CHILD_CUT.to})).toBe(false)
    expect(childCutDue({...o, busy: true})).toBe(false)
    expect(childCutDue({...o, from: null})).toBe(false)
    expect(childCutDue({...o, to: {...far, kind: 'waypoint'}})).toBe(false)
    // what stands in his own streets is walked to
    expect(childCutDue({...o, to: {...far, z: CHILD_CUT.walked + CHILD_CUT.road - 5}})).toBe(false)
  })
})
