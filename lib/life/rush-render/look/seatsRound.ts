import type * as THREE from 'three'

/**
 * LIFE · the café sets' chairs, turned round. The three sets (set-cafe, set-tavli, set-domino) were built with every chair's
 * back to the table (owner's round, 25.12.2026: whoever sat there sat on the back of his chair). Each chair is turned half
 * a circle about its own middle and drawn in to where the sitter is (`half`, hood/district/streetSeats.ts), at every detail.
 * `from` is where the table ends and the chairs begin, metres from the middle.
 */
export const SEATS_ROUND: Readonly<Record<string, {axes: readonly ('x' | 'z')[]; from: number; in: number}>> = {
  'set-tavli': {axes: ['x'], from: 0.45, in: 0.09},
  'set-cafe': {axes: ['z'], from: 0.37, in: 0.06},
  'set-domino': {axes: ['x', 'z'], from: 0.455, in: 0},
}
const DONE = new WeakSet<THREE.BufferGeometry>()
export function seatsRound(id: string, lods: readonly THREE.BufferGeometry[]): void {
  const r = SEATS_ROUND[id]; if (!r || !lods.length || DONE.has(lods[0]!)) return
  // which chair a point is of: the axis it is farther out on, and the side
  const chair = (x: number, z: number): string | null => {
    const X = r.axes.includes('x') ? Math.abs(x) : 0, Z = r.axes.includes('z') ? Math.abs(z) : 0
    return Math.max(X, Z) < r.from ? null : X >= Z ? (x > 0 ? 'x+' : 'x-') : z > 0 ? 'z+' : 'z-' }
  const box = new Map<string, [number, number, number, number]>(), p0 = lods[0]!.getAttribute('position')
  for (let i = 0; i < p0.count; i++) { const x = p0.getX(i), z = p0.getZ(i), k = chair(x, z); if (!k) continue
    const b = box.get(k); if (!b) box.set(k, [x, x, z, z]); else { b[0] = Math.min(b[0], x); b[1] = Math.max(b[1], x); b[2] = Math.min(b[2], z); b[3] = Math.max(b[3], z) } }
  for (const g of lods) { const p = g.getAttribute('position'), n = g.getAttribute('normal')
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), k = chair(x, z), b = k && box.get(k); if (!k || !b) continue
      const s = k[1] === '+' ? -r.in : r.in
      p.setX(i, b[0] + b[1] - x + (k[0] === 'x' ? s : 0)); p.setZ(i, b[2] + b[3] - z + (k[0] === 'z' ? s : 0))
      if (n) { n.setX(i, -n.getX(i)); n.setZ(i, -n.getZ(i)) } }
    g.computeBoundingBox(); g.computeBoundingSphere(); DONE.add(g) }
}
