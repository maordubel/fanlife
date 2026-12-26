import {describe, expect, it} from 'vitest'
import {HANG, makeSwing, swing} from '@/lib/life/rush-render/human/hairSwing'

const NONE = [0, 0, 0] as const, len = (x: readonly number[]) => Math.hypot(...x)
/** a head going along z at `v(t)`, looked at `fps` times a second */
const go = (v: (t: number) => number, seconds: number, fps: number, quiet = false) => { const s = makeSwing(), seen: number[] = []; let z = 0; swing(s, [0, 1.6, 0], NONE, 0)
  for (let t = 0; t < seconds; t += 1 / fps) { z += v(t) / fps; swing(s, [0, 1.6, z], NONE, 1 / fps, quiet); seen.push(s.x[2]) } return {s, seen} }

describe('LIFE · hair comes after the head', () => {
  it('stays behind when he sets off, goes on when he stops, and comes to rest', () => {
    const {seen} = go(t => t < 1 ? 4 : 0, 3, 60), start = seen.slice(0, 20), stop = seen.slice(60, 80)
    expect(Math.min(...start)).toBeLessThan(-.012); expect(Math.max(...stop)).toBeGreaterThan(.012); expect(Math.abs(seen[seen.length - 1]!)).toBeLessThan(.001)
  })
  it('never flies further than it is long', () => { for (const fps of [20, 60, 120]) for (const x of go(t => Math.sin(t * 9) * 9, 3, fps).seen) expect(Math.abs(x)).toBeLessThanOrEqual(HANG.most + 1e-6) })
  it('looks the same on a slow phone', () => { const a = go(t => t < .5 ? 3 : 0, 1.5, 20).seen, b = go(t => t < .5 ? 3 : 0, 1.5, 60).seen; expect(Math.abs(Math.max(...a) - Math.max(...b))).toBeLessThan(.012) })
  it('does not fly when he is put down somewhere else, or when the picture stood still', () => {
    const s = makeSwing(); swing(s, [0, 1.6, 0], NONE, 0); swing(s, [30, 1.6, 0], NONE, 1 / 60); expect(len(s.x)).toBe(0); swing(s, [30.3, 1.6, 0], NONE, 2); expect(len(s.x)).toBe(0)
  })
  it('hangs where a bowed head lets it hang', () => { const s = makeSwing(); swing(s, [0, 1.6, 0], NONE, 0); for (let i = 0; i < 180; i++) swing(s, [0, 1.6, 0], [0, 0, .02], 1 / 60); expect(s.x[2]).toBeCloseTo(.02, 3) })
  it('is quieter under reduced motion', () => { const most = (q: boolean) => Math.max(...go(t => t < 1 ? 4 : 0, 2, 60, q).seen); expect(most(true)).toBeLessThan(most(false) * .5) })
})
