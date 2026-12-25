import {describe, expect, it} from 'vitest'
import {COMES, roundTheCorner, stride, whoComes} from '@/lib/life/hood/district/comes'

const all = () => true
describe('they come to him (rule life-one-yes)', () => {
  it('walks straight over open ground and stops at the point', () => {
    let p = {x: 0, z: 0}
    for (let i = 0; i < 400; i++) p = stride(all, p, {x: 3, z: 4}, 0.03)!
    expect(Math.hypot(p.x - 3, p.z - 4)).toBeLessThan(0.01)
  })
  it('goes round a wall instead of through it', () => {
    const open = (x: number, z: number) => !(Math.abs(z - 5) < 0.4 && Math.abs(x) < 2)
    let p = {x: 0.2, z: 0}
    for (let i = 0; i < 1500; i++) { const n = stride(open, p, {x: 0.2, z: 10}, 0.03); expect(n).not.toBeNull(); p = n!; expect(open(p.x, p.z)).toBe(true) }
    expect(Math.hypot(p.x - 0.2, p.z - 10)).toBeLessThan(1)
  })
  it('sets off from behind him, never into the picture', () => {
    const p = roundTheCorner(all, {x: 0, z: 0, heading: 0})!
    expect(p.z).toBeLessThan(-5)
    expect(roundTheCorner(() => false, {x: 0, z: 0, heading: 0})).toBeNull()
  })
  it('comes once for each thing, never over a mission, and not before he has had a moment of his own', () => {
    const o = {free: true, plan: null, giver: 'dad', mission: 'open-radio', came: new Set<string>(), idle: COMES.rest}
    expect(whoComes(o)).toBe('dad')
    expect(whoComes({...o, came: new Set(['open-radio'])})).toBeNull()
    expect(whoComes({...o, plan: 'open-radio/x'})).toBeNull()
    expect(whoComes({...o, idle: 1})).toBeNull()
    expect(whoComes({...o, free: false})).toBeNull()
  })
})
