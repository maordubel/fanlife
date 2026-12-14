import {describe, expect, it} from 'vitest'
import {LIFE_TOWNS} from '@/lib/life/flowArtSpec'
import {relief} from '@/lib/life/rush-render/look/relief'

describe('local facade geometry', () => {
  it('keeps a distinct profile for each town', () => {
    expect(new Set(LIFE_TOWNS.map(t => JSON.stringify(relief(t, 12, 17, 5, false)))).size).toBe(LIFE_TOWNS.length)
  })
  for (const t of LIFE_TOWNS) it(t + ' stays above the street and within the frontage', () => {
    for (const w of [2, 3, 5, 12, 21]) for (const h of [3, 4, 8, 17]) {
      const normal = relief(t, w, h, 5, false)
      expect(relief(t, w, h, 5, true).length).toBeLessThanOrEqual(normal.length)
      for (const [out, y, z, d, height, width] of normal) {
        expect(Math.abs(z) + width / 2).toBeLessThanOrEqual(w / 2)
        expect(y - height / 2).toBeGreaterThanOrEqual(3)
        expect(y + height / 2).toBeLessThanOrEqual(h)
        expect(out + d / 2).toBeLessThanOrEqual(1.36)
      }
    }
  })
})
