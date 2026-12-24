import {describe, expect, it} from 'vitest'
import {gateBoxes, LEAF} from '@/lib/life/rush-render/look/gateHouse'
import {tunnelHangs} from '@/lib/life/rush-render/look/tunnelDress'
import {venueSigns} from '@/lib/life/hood/places/venueSigns'

/** the way into old Bloomfield is a gate, and it never narrows the way he walks (the tunnel is walked to 0.4 m of its walls) */
describe('the gate at the way in', () => {
  const half = 3, wall = 10, {iron, leaves, frame} = gateBoxes(wall, half), all = [...iron, ...leaves, ...frame]
  it('stands on the walls or over his head', () => {
    for (const b of all) { const inner = Math.abs(b.x) - b.sx / 2, low = b.y - b.sy / 2
      expect(inner >= half - 0.4 || low > 2.7, JSON.stringify(b)).toBe(true) }
  })
  it('has a leaf on each side, open against the wall', () => { expect(leaves.map(l => Math.sign(l.x)).sort()).toEqual([-1, 1]); for (const l of leaves) { expect(l.z + LEAF.w / 2).toBeLessThan(wall); expect(l.sz).toBe(LEAF.w) } })
  it("leaves the wall behind the open leaves free of the club's name and pictures", () => { for (const h of tunnelHangs(11, LEAF.w + 0.3)) { expect(h.d - h.w / 2).toBeGreaterThan(LEAF.w + 0.1); expect(h.d + h.w / 2).toBeLessThan(11) } })
  it('is numbered only where the number has a source', () => { expect(venueSigns('hapoel-tel-aviv').gate).toBe('שער 5'); expect(venueSigns('arsenal').gate).toBeUndefined() })
})
