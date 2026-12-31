/**
 * LIFE · the hood — WHERE THE CAST BOOK'S PEOPLE STAND (castBook.ts). Pure.
 *
 * Each person gets one spot in his own place, his face turned to what his hands are on, and the point his hands work
 * at (a table top, a radio, a drum on his knee). Nobody stands in a doorway, on a prop, at the elbow of somebody he is not
 * with, or on the way in. Placed for every age at once: the renderer and the street show him only in his years.
 */
import type {CastEntry, CastMotion, CastPlace} from './castBook'
import type {Rect} from './places/lens'

export type CastSpot = {/** walking over to him or home again (district/comes.ts): where his own spot is */ from?: {x: number; z: number}; id: string; x: number; z: number; face: number; work: {x: number; z: number; y: number; kind: CastMotion} | null}
type Obstacle = {x0: number; x1: number; z0: number; z1: number; /** how high it is over the floor */ h?: number}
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

/** what is done on a table. The rest needs a thing in the hand, and his hands are empty (rule life-drive-sheets-bind, point 7) */
const ON_TABLE: ReadonlySet<CastMotion> = new Set(['fold', 'count', 'write', 'peel'])
const REACH = 0.45, GAP = 1.05, EDGE = 0.5

const inside = (q: Obstacle, x: number, z: number, m = 0) => x > q.x0 - m && x < q.x1 + m && z > q.z0 - m && z < q.z1 + m
/** the table he stands at and faces, square to its side: his hands come down on its top */
function tableAt(tables: readonly Obstacle[], x: number, z: number): {face: number; x: number; z: number; h: number} | null {
  for (const o of tables) {
    if (!inside(o, x, z, REACH + 0.04) || !o.h) continue
    for (const face of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) { const p = {x: x + Math.sin(face) * REACH, z: z + Math.cos(face) * REACH}, side = {x: Math.cos(face) * 0.2, z: -Math.sin(face) * 0.2}
      if (inside(o, p.x + side.x, p.z + side.z, 0.04) && inside(o, p.x - side.x, p.z - side.z, 0.04)) return {face, ...p, h: o.h} }
  }
  return null
}
/** what is as high and as wide as a table */
const isTable = (o: Obstacle): boolean => !!o.h && o.h >= 0.68 && o.h <= 1.02 && Math.min(o.x1 - o.x0, o.z1 - o.z0) >= 0.45
/** what stands in these rectangles or within `m` of them: a town has thousands of things, and a place a few dozen. Asked once a
 *  place (a hundred people asked every thing at every step of the floor: four seconds of every loading, 31.12.2026) */
const about = <T extends Obstacle>(list: readonly T[], zone: readonly Rect[], m: number): T[] => list.filter(o => zone.some(q => o.x1 > q.x0 - m && o.x0 < q.x1 + m && o.z1 > q.z0 - m && o.z0 < q.z1 + m))
const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h }

/** the candidate points of a zone: a lattice inside its rectangles, off its edges, deterministic */
function lattice(zone: readonly Rect[], step = 0.4): {x: number; z: number}[] {
  const out: {x: number; z: number}[] = []
  for (const q of zone) for (let x = q.x0 + EDGE; x <= q.x1 - EDGE; x += step) for (let z = q.z0 + EDGE; z <= q.z1 - EDGE; z += step) out.push({x, z})
  return out
}

export function castSpots(cast: readonly CastEntry[], a: CastAreas): CastSpot[] {
  const taken: {x: number; z: number; from: number; to: number}[] = []
  const out: CastSpot[] = [], places = new Map<CastPlace, {solid: Obstacle[]; tables: Obstacle[]; keepOut: CastAreas['keepOut']}>()
  for (const c of cast) {
    const zone = a.zone[c.at]
    if (!zone?.length) continue
    let here = places.get(c.at)
    if (!here) { const solid = about(a.solid, zone, 1); places.set(c.at, here = {solid, tables: solid.filter(isTable), keepOut: a.keepOut.filter(k => zone.some(q => k.x > q.x0 - k.r && k.x < q.x1 + k.r && k.z > q.z0 - k.r && k.z < q.z1 + k.r))}) }
    // a person keeps his own spot for life: start from his own point in the lattice, walk on until one is free of things,
    // of the way in, and of everybody. A full room (its furniture stands since 23.12.2026) shares a corner between people of
    // different decades first, then lets them stand a little closer; nobody of the book is left out of his place
    let spot: {x: number; z: number} | null = null
    for (const pass of [...(ON_TABLE.has(c.motion) && here.tables.length ? [{step: 0.1, near: 1, shared: false, table: true}] : []), {step: 0.4, near: 1, shared: false}, {step: 0.2, near: 0.8, shared: false}, {step: 0.4, near: 1, shared: true}, {step: 0.2, near: 0.7, shared: true}]) {
      const pts = lattice(zone, pass.step); if (!pts.length) continue
      const start = hash(c.id) % pts.length
      for (let i = 0; i < pts.length && !spot; i++) {
        const p = pts[(start + i * 7) % pts.length]!
        if ('table' in pass && !tableAt(here.tables, p.x, p.z)) continue
        if (here.solid.some(o => inside(o, p.x, p.z, 0.38 * pass.near))) continue
        if (here.keepOut.some(k => Math.hypot(k.x - p.x, k.z - p.z) < k.r * pass.near)) continue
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
    // his hands work only on a table that stands there: a hand that writes in the air is a fault. Without one they are empty, as on his sheet (streetWear.ts → emptyHands)
    const table = ON_TABLE.has(c.motion) ? tableAt(here.tables, spot.x, spot.z) : null
    const face = table?.face ?? Math.atan2(tx - spot.x, tz - spot.z)
    const work = table && {x: table.x, z: table.z, y: (a.y[c.at] ?? 0) + table.h + 0.04, kind: c.motion}
    out.push({id: c.id, x: spot.x, z: spot.z, face, work})
  }
  return out
}

/** the hands of somebody at work on a table: no further from his shoulder than he gets to by leaning a little */
export function nearHand(o: {x: number; y: number; z: number}, shoulder: {x: number; y: number; z: number}, most: number): void {
  const x = o.x - shoulder.x, y = o.y - shoulder.y, z = o.z - shoulder.z, k = most / Math.max(most, Math.hypot(x, y, z))
  o.x = shoulder.x + x * k; o.y = shoulder.y + y * k; o.z = shoulder.z + z * k
}
