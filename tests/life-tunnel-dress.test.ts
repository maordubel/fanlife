import {describe, expect, it} from 'vitest'
import {WAY, waySlope} from '@/lib/life/hood/places/wayIn'
import {CELLS, tunnelHangs} from '@/lib/life/rush-render/look/tunnelDress'

describe('LIFE · what hangs on the way in to the stand', () => {
  for (const len of [11, 12, 14]) it(`fits a way of ${len} metres`, () => {
    const all = tunnelHangs(len)
    expect(all.some(s => s.cell === 'name')).toBe(true)
    for (const s of all) {
      expect(s.d - s.w / 2).toBeGreaterThan(0.2); expect(s.d + s.w / 2).toBeLessThan(len - 0.2)
      // past the turnstile, over the painted band and the handrail of the step under it, under the soffit
      expect(s.d - s.w / 2).toBeGreaterThan(WAY.t1); const y = s.y - waySlope(s.d)
      expect(y - s.h / 2).toBeGreaterThan(1.4); expect(y + s.h / 2).toBeLessThan(2.62)
      expect(Math.abs(s.w / s.h - CELLS[s.cell][2] / CELLS[s.cell][3])).toBeLessThan(0.02)
      for (const q of all) if (q !== s && q.side === s.side) expect(Math.abs(q.d - s.d)).toBeGreaterThan((q.w + s.w) / 2)
    }
  })
})
