import {describe, expect, it} from 'vitest'
import {coachwork, roadWheel} from '@/lib/life/rush-render/look/vehicleFinish'

describe('street traffic finishing', () => {
  for (const lite of [true,false]) {
    it('keeps tyre radius and axle for lite=' + lite, () => {
      const wheel = roadWheel(lite)
      wheel.computeBoundingBox()
      const box = wheel.boundingBox!
      expect(box.min.y).toBeCloseTo(-.34, 3)
      expect(box.max.y).toBeCloseTo(.34, 3)
      expect(box.min.z + box.max.z).toBeCloseTo(0, 4)
      expect(wheel.attributes.color!.count).toBe(wheel.attributes.position!.count)
      wheel.dispose()
    })
    for (const boxy of [true,false]) it('fits body ' + boxy + ' lite=' + lite, () => {
      const g = coachwork(boxy,lite)
      g.computeBoundingBox()
      const box = g.boundingBox!
      expect(box.max.x).toBeLessThan(2.5)
      expect(box.min.x).toBeGreaterThan(-2.5)
      expect(box.max.y).toBeLessThan(1.6)
      expect(box.min.y).toBeGreaterThan(.34)
      expect(box.max.z + box.min.z).toBeCloseTo(0, 4)
      expect(box.max.z).toBeLessThan(1.2)
      expect(g.attributes.color!.count).toBe(g.attributes.position!.count)
      expect(g.attributes.position!.array.every(Number.isFinite)).toBe(true)
      g.dispose()
    })
  }
})
