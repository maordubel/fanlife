/**
 * LIFE · the hood — WHERE THE CAST BOOK'S PEOPLE STAND (castBook.ts). Pure.
 *
 * Each person gets one spot in his own place, his face turned to what his hands are on, and the point his hands work
 * at (a table top, a radio, a drum on his knee). Nobody stands in a doorway, on a prop, at the elbow of somebody he is not
 * with, or on the way in. Placed for every age at once: the renderer and the street show him only in his years.
 */
import type {CastEntry, CastMotion, CastPlace} from './castBook'
import type {Rect} from './places/lens'

export type CastSpot = {id: string; x: number; z: number; face: number; work: {x: number; z: number; y: number; kind: CastMotion} | null}
type Obstacle = {x0: number; x1: number; z0: number; z1: number}
export type CastAreas = {
  /** a floor height per place (the pavement slab, a venue's floor) */
  y: Partial<Record<CastPlace, number>>
  /** where each place's people may stand */
  zone: Partial<Record<CastPlace, Rect[]>>
  /** what they may not stand on (props, counters, walls) */
  solid: readonly Obstacle[]
  /** where nobody may stand: doorways, the way in, other people */
  keepOut: readonly {x: number; z: number; r: number}[]
}

/** how high his hands work, by what they are doing (above the floor) */
const HAND: Record<CastMotion, number> = {fold: 0.9, count: 0.95, write: 0.9, tune: 1.0, peel: 1.0, read: 1.15, phone: 1.5, camera: 1.45, drum: 0.7, wait: 1.0}
const REACH = 0.45, GAP = 1.05, EDGE = 0.5

const inside = (q: Obstacle, x: number, z: number, m = 0) => x > q.x0 - m && x < q.x1 + m && z > q.z0 - m && z < q.z1 + m
const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h }

/** the candidate points of a zone: a lattice inside its rectangles, off its edges, deterministic */
function lattice(zone: readonly Rect[], step = 0.4): {x: number; z: number}[] {
  const out: {x: number; z: number}[] = []
  for (const q of zone) for (let x = q.x0 + EDGE; x <= q.x1 - EDGE; x += step) for (let z = q.z0 + EDGE; z <= q.z1 - EDGE; z += step) out.push({x, z})
  return out
}

export function castSpots(cast: readonly CastEntry[], a: CastAreas): CastSpot[] {
  const taken: {x: number; z: number; from: number; to: number}[] = []
  const out: CastSpot[] = []
  for (const c of cast) {
    const zone = a.zone[c.at]
    if (!zone?.length) continue
    // a person keeps his own spot for life: start from his own point in the lattice, walk on until one is free of things,
    // of the way in, and of everybody. A full room (its furniture stands since 23.12.2026) shares a corner between people of
    // different decades first, then lets them stand a little closer; nobody of the book is left out of his place
    let spot: {x: number; z: number} | null = null
    for (const pass of [{step: 0.4, near: 1, shared: false}, {step: 0.2, near: 0.8, shared: false}, {step: 0.4, near: 1, shared: true}, {step: 0.2, near: 0.7, shared: true}]) {
      const pts = lattice(zone, pass.step); if (!pts.length) continue
      const start = hash(c.id) % pts.length
      for (let i = 0; i < pts.length && !spot; i++) {
        const p = pts[(start + i * 7) % pts.length]!
        if (a.solid.some(o => inside(o, p.x, p.z, 0.38 * pass.near))) continue
        if (a.keepOut.some(k => Math.hypot(k.x - p.x, k.z - p.z) < k.r * pass.near)) continue
        if (taken.some(t => (!pass.shared || (t.from <= c.to && c.from <= t.to)) && Math.hypot(t.x - p.x, t.z - p.z) < GAP * pass.near)) continue
        spot = p
      }
      if (spot) break
    }
    if (!spot) continue
    taken.push({...spot, from: c.from, to: c.to})
    // he faces the nearest thing he can work at, or the middle of his place
    const near = a.solid.filter(o => Math.hypot((o.x0 + o.x1) / 2 - spot!.x, (o.z0 + o.z1) / 2 - spot!.z) < 2.2)
      .sort((p, q) => Math.hypot((p.x0 + p.x1) / 2 - spot!.x, (p.z0 + p.z1) / 2 - spot!.z) - Math.hypot((q.x0 + q.x1) / 2 - spot!.x, (q.z0 + q.z1) / 2 - spot!.z))[0]
    const z0 = zone[0]!, tx = near ? (near.x0 + near.x1) / 2 : (z0.x0 + z0.x1) / 2, tz = near ? (near.z0 + near.z1) / 2 : (z0.z0 + z0.z1) / 2
    const face = Math.atan2(tx - spot.x, tz - spot.z)
    const y = a.y[c.at] ?? 0
    const work = c.motion === 'wait' ? null : {x: spot.x + Math.sin(face) * REACH, z: spot.z + Math.cos(face) * REACH, y: y + HAND[c.motion], kind: c.motion}
    out.push({id: c.id, x: spot.x, z: spot.z, face, work})
  }
  return out
}
