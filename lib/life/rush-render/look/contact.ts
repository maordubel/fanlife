/**
 * LIFE · contact shade in a room drawn in code: the light falls off where the floor meets a wall and under a piece of
 * furniture. Without it a table hangs over its floor and a white room has no corners (the rooms on phone frames,
 * 24.12.2026). One mesh a place, dark ink with its strength in the corners: a draw, a few hundred triangles, no picture.
 */
import * as THREE from 'three'
import type {Rect} from '@/lib/life/hood/places/lens'

const INK = [0.07, 0.06, 0.07] as const
/** `rooms`: shade runs in from the walls; `things`: it runs out from under each footprint; `o.gaps`: doorways, across which no wall stands and no shade lies */
export function contactShade(rooms: readonly Rect[], things: readonly Rect[], y: number, keep: <T extends {dispose(): void}>(x: T) => T, o: {gaps?: readonly Rect[]; wall?: number; wallK?: number; reach?: number; k?: number} = {}): THREE.Mesh | null {
  const pos: number[] = [], col: number[] = [], idx: number[] = []
  const v = (x: number, z: number, h: number, a: number) => { pos.push(x, y + h, z); col.push(...INK, a); return pos.length / 3 - 1 }
  /** a frame between two rectangles, each with its own strength */
  const frame = (a: Rect, ka: number, b: Rect, kb: number, h: number) => {
    const ring = (r: Rect, k: number) => [v(r.x0, r.z0, h, k), v(r.x1, r.z0, h, k), v(r.x1, r.z1, h, k), v(r.x0, r.z1, h, k)]
    const p = ring(a, ka), q = ring(b, kb)
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; idx.push(p[i]!, q[i]!, q[j]!, p[i]!, q[j]!, p[j]!) }
  }
  const grow = (r: Rect, d: number): Rect => ({x0: r.x0 - d, x1: r.x1 + d, z0: r.z0 - d, z1: r.z1 + d})
  const wall = o.wall ?? 0.55, wk = o.wallK ?? 0.42, reach = o.reach ?? 0.16, k = o.k ?? 0.5
  // two steps, so the fall is a curve and not a ramp
  for (const r of rooms) {
    const w = Math.min(wall, (r.x1 - r.x0) / 2.2, (r.z1 - r.z0) / 2.2), falls = [[0, wk], [w * 0.3, wk * 0.4], [w, 0]] as const
    for (const [alongX, at, inward] of [[true, r.z0, 1], [true, r.z1, -1], [false, r.x0, 1], [false, r.x1, -1]] as const) {
      const a = alongX ? r.x0 : r.z0, b = alongX ? r.x1 : r.z1, pts: [number, number][] = [[a, 1], [b, 1]]
      for (const g of o.gaps ?? []) {
        const [g0, g1, p0, p1] = alongX ? [g.x0, g.x1, g.z0, g.z1] : [g.z0, g.z1, g.x0, g.x1]
        if (at < p0 || at > p1 || g1 <= a || g0 >= b) continue
        for (const [t, f] of [[g0 - 0.12, 1], [g0, 0], [g1, 0], [g1 + 0.12, 1]] as const) if (t > a && t < b) pts.push([t, f])
      }
      pts.sort((m, n) => m[0] - n[0])
      const rows = falls.map(([d, s]) => pts.map(([t, f]) => { const u = Math.min(b - d, Math.max(a + d, t)); return alongX ? v(u, at + inward * d, 0, s * f) : v(at + inward * d, u, 0, s * f) }))
      for (let j = 0; j < 2; j++) for (let i = 0; i + 1 < pts.length; i++) idx.push(rows[j]![i]!, rows[j + 1]![i]!, rows[j + 1]![i + 1]!, rows[j]![i]!, rows[j + 1]![i + 1]!, rows[j]![i + 1]!)
    }
  }
  for (const t of things) {
    const inner = grow(t, -Math.min(0.06, (t.x1 - t.x0) / 3, (t.z1 - t.z0) / 3))
    const c = [v(inner.x0, inner.z0, 0.002, k), v(inner.x1, inner.z0, 0.002, k), v(inner.x1, inner.z1, 0.002, k), v(inner.x0, inner.z1, 0.002, k)]
    idx.push(c[0]!, c[2]!, c[1]!, c[0]!, c[3]!, c[2]!); frame(inner, k, grow(t, reach * 0.4), k * 0.35, 0.002); frame(grow(t, reach * 0.4), k * 0.35, grow(t, reach), 0, 0.002)
  }
  if (!idx.length) return null
  const g = keep(new THREE.BufferGeometry())
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); g.setIndex(idx)
  const m = new THREE.Mesh(g, keep(new THREE.MeshBasicMaterial({vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, toneMapped: false})))
  m.renderOrder = 1; m.userData.noMirror = true; return m
}
