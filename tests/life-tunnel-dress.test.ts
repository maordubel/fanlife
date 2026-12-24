import {describe, expect, it} from 'vitest'
import {CELLS, tunnelHangs} from '@/lib/life/rush-render/look/tunnelDress'

describe('LIFE · what hangs in the tunnel', () => {
  for (const len of [8, 11, 14]) it(`fits a tunnel of ${len} metres`, () => {
    const all = tunnelHangs(len)
    expect(all.some(s => s.cell === 'name')).toBe(true)
    for (const s of all) {
      expect(s.d - s.w / 2).toBeGreaterThan(0.2); expect(s.d + s.w / 2).toBeLessThan(len - 0.2)
      // over the painted band and the handrail, under the raking beams
      expect(s.y - s.h / 2).toBeGreaterThan(1.4); expect(s.y + s.h / 2).toBeLessThan(2.95)
      expect(Math.abs(s.w / s.h - CELLS[s.cell][2] / CELLS[s.cell][3])).toBeLessThan(0.02)
      for (const q of all) if (q !== s && q.side === s.side) expect(Math.abs(q.d - s.d)).toBeGreaterThan((q.w + s.w) / 2)
    }
  })
})
