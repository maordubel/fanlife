import {describe, expect, it} from 'vitest'
import {ARM, halfStepBack} from '@/lib/life/hood/district/company'

const open = () => true
describe('nobody is spoken to from inside his apron', () => {
  it('leaves him where he stands when there is room between them', () => {
    expect(halfStepBack({x: 0, z: 1.2}, {x: 0, z: 0}, open, 9)).toBeNull()
    expect(halfStepBack({x: 0, z: 0.4}, null, open, 9)).toBeNull()
  })
  it('takes him back to arm’s length, straight back when he can', () => {
    const b = halfStepBack({x: 0, z: 0.35}, {x: 0, z: 0}, open, 9)!
    expect(b.x).toBeCloseTo(0); expect(b.z).toBeCloseTo(ARM)
  })
  it('goes to one side when a wall is behind him, and nowhere when he is shut in', () => {
    const b = halfStepBack({x: 0, z: 0.35}, {x: 0, z: 0}, (_x, z) => z < 0.9, 9)!
    expect(Math.hypot(b.x, b.z)).toBeCloseTo(ARM); expect(b.z).toBeLessThan(0.9)
    expect(halfStepBack({x: 0, z: 0.35}, {x: 0, z: 0}, () => false, 9)).toBeNull()
  })
  it('walks it a little at a time, and stops there', () => {
    let p = {x: 0.1, z: 0.3}, n = 0
    for (let q = halfStepBack(p, {x: 0, z: 0}, open, 0.03); q; q = halfStepBack(p, {x: 0, z: 0}, open, 0.03)) { expect(Math.hypot(q.x - p.x, q.z - p.z)).toBeLessThanOrEqual(0.0301); p = q; if (++n > 200) break }
    expect(n).toBeLessThan(40); expect(Math.hypot(p.x, p.z)).toBeGreaterThan(ARM - 0.02)
  })
})
