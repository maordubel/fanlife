/**
 * LIFE · the hood — THE OPEN GROUND of a quarter (31.12.2026). The map ends its streets at the railway yards, the car parks
 * and the empty plots round a stadium, and the yard's paving ran over all of it: a square of flagstones half a kilometre
 * wide by Karaiskakis. Nothing is added to the map: what is far from every street, house, square and green is drawn as what
 * it is, packed earth, and fades into the paving at its edge.
 *
 * Pure: a grid of points with how open each one is (0 paved, 1 earth), and the squares between the open ones.
 */
import {inPoly, type District} from './build'
type V = {x: number; z: number}

const CELL = 10, FAR = 40, /** past the last street, as far as the yard goes */ PAST = 190
const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t) }

export type BareGround = {pos: number[]; open: number[]; idx: number[]}
export function bareGround(d: District): BareGround {
  const b = d.bounds, x0 = b.x0 - PAST, z0 = b.z0 - PAST, w = Math.ceil((b.x1 - b.x0 + PAST * 2) / CELL) + 1, h = Math.ceil((b.z1 - b.z0 + PAST * 2) / CELL) + 1
  // how far each point is from the nearest edge of a street or a wall
  const street = new Float32Array(w * h).fill(FAR), wall = new Float32Array(w * h).fill(FAR)
  const mark = (to: Float32Array, a: V, e: V, half: number) => {
    const r = FAR + half, dx = e.x - a.x, dz = e.z - a.z, L2 = dx * dx + dz * dz || 1
    for (let i = Math.max(0, Math.floor((Math.min(a.x, e.x) - r - x0) / CELL)); i <= Math.min(w - 1, Math.ceil((Math.max(a.x, e.x) + r - x0) / CELL)); i++)
      for (let j = Math.max(0, Math.floor((Math.min(a.z, e.z) - r - z0) / CELL)); j <= Math.min(h - 1, Math.ceil((Math.max(a.z, e.z) + r - z0) / CELL)); j++) {
        const x = x0 + i * CELL, z = z0 + j * CELL, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / L2)), v = Math.hypot(x - a.x - t * dx, z - a.z - t * dz) - half
        if (v < to[j * w + i]!) to[j * w + i] = v
      }
  }
  for (const s of d.streets) for (let i = 1; i < s.p.length; i++) mark(street, s.p[i - 1]!, s.p[i]!, s.road / 2 + s.walk)
  const rings: readonly (readonly V[])[] = [...d.buildings.map(q => q.p), ...(d.groundShape?.length ? [d.groundShape] : [])]
  for (const p of rings) for (let i = 0; i < p.length; i++) mark(wall, p[i]!, p[(i + 1) % p.length]!, 0)
  const flat = [...(d.squares ?? []).map(q => q.p), ...(d.groundShape?.length ? [d.groundShape] : []), ...(d.sea?.water ?? [])]
  const box = flat.map(p => ({p, x0: Math.min(...p.map(q => q.x)), x1: Math.max(...p.map(q => q.x)), z0: Math.min(...p.map(q => q.z)), z1: Math.max(...p.map(q => q.z))}))
  const on = new Float32Array(w * h)
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = j * w + i, v = smooth(10, 26, street[k]!) * smooth(8, 20, wall[k]!); if (v <= 0) continue
    const at = {x: x0 + i * CELL, z: z0 + j * CELL}
    on[k] = box.some(q => at.x > q.x0 && at.x < q.x1 && at.z > q.z0 && at.z < q.z1 && inPoly(q.p as V[], at)) ? 0 : v
  }
  const out: BareGround = {pos: [], open: [], idx: []}, id = new Int32Array(w * h).fill(-1)
  const point = (i: number, j: number): number => { const k = j * w + i; if (id[k]! < 0) { id[k] = out.open.length; out.pos.push(x0 + i * CELL, 0, z0 + j * CELL); out.open.push(on[k]!) } return id[k]! }
  for (let j = 0; j + 1 < h; j++) for (let i = 0; i + 1 < w; i++) {
    const k = j * w + i; if (!(on[k]! + on[k + 1]! + on[k + w]! + on[k + w + 1]!)) continue
    const a = point(i, j), e = point(i + 1, j), c = point(i, j + 1), f = point(i + 1, j + 1); out.idx.push(a, c, e, e, c, f)
  }
  return out
}
