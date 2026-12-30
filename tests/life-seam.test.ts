import {describe, expect, it} from 'vitest'
import {newSeam, SEAM} from '@/lib/life/rush-render/seam'

/** 30.12.2026: one frame from inside the wall, and one of a room without Dad, between a film and the talk after it */
const f = {film: true, talk: false, face: false, dt: 1 / 30}, t = {film: false, talk: true, face: true, dt: 1 / 30}, p = {film: false, talk: false, face: false, dt: 1 / 30}
describe('LIFE · the seam between two pictures', () => {
  it('a talk after a film opens straight out of its last picture', () => {
    const s = newSeam(); expect(s.keep(f)).toBe(false); expect(s.keep(p)).toBe(true); expect(s.keep({...t, face: false})).toBe(true); expect(s.keep(t)).toBe(false); expect(s.keep(t)).toBe(false)
  })
  it('and nothing is held for long: the street comes back by itself', () => {
    for (const next of [p, {...t, face: false}]) { const s = newSeam(); s.keep(f); let n = 0; while (s.keep(next)) n++; expect(n).toBeGreaterThanOrEqual(SEAM.frames); expect(n / 30).toBeLessThan(0.25); expect(s.keep(next)).toBe(false) }
  })
  it('the play and a talk that is under way are never held', () => {
    const s = newSeam(); expect(s.keep(p)).toBe(false); expect(s.keep(t)).toBe(false); expect(s.keep({...t, face: false})).toBe(false); expect(s.keep(p)).toBe(false)
  })
})
