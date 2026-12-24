import {describe, expect, it} from 'vitest'
import * as THREE from 'three'
import {contactShade} from '@/lib/life/rush-render/look/contact'

const room = {x0: 0, x1: 6, z0: 0, z1: 4}, keep = <T,>(x: T) => x
/** the shade's strength on the wall line z0 at x, from the corners that stand on it */
const onWall = (m: THREE.Mesh, x: number) => {
  const p = m.geometry.getAttribute('position'), c = m.geometry.getAttribute('color'), pts: [number, number][] = []
  for (let i = 0; i < p.count; i++) if (Math.abs(p.getZ(i)) < 1e-6 && c.getW(i) >= 0) pts.push([p.getX(i), c.getW(i)])
  pts.sort((a, b) => a[0] - b[0] || b[1] - a[1]); let lo = pts[0]!, hi = pts[pts.length - 1]!
  for (const q of pts) { if (q[0] <= x && q[0] >= lo[0]) lo = q; if (q[0] >= x && q[0] < hi[0]) hi = q }
  return Math.max(lo[1] * (hi[0] - x), hi[1] * (x - lo[0])) / Math.max(1e-6, hi[0] - lo[0])
}
describe('LIFE · the shade where a room touches its floor', () => {
  it('lies along a wall and not across a doorway', () => {
    const m = contactShade([room], [], 0, keep, {gaps: [{x0: 2, x1: 3.6, z0: -0.4, z1: 0.4}]})!
    expect(onWall(m, 1)).toBeGreaterThan(0.2)
    expect(onWall(m, 2.8)).toBe(0)
  })
  it('is one draw, and stays inside its room', () => {
    const m = contactShade([room], [{x0: 2, x1: 3, z0: 1, z1: 2}], 0, keep)!, mat = m.material as THREE.MeshBasicMaterial
    expect(mat.forceSinglePass).toBe(true)
    m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox!
    expect([b.min.x, b.max.x, b.min.z, b.max.z]).toEqual([0, 6, 0, 4])
  })
})
