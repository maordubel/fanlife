/**
 * LIFE · OLD BLOOMFIELD, WHERE ITS PEOPLE STAND AND SIT: the same format as the away grounds (hood/away/slots.ts, whose
 * types and own-end places are used as they are), from this ground's measures (plan.json, and rows.json beside it, both
 * read by the Blender build too, so feet are on real steps). Pure.
 *
 * The bowl is measured in its real compass frame (x east, y up from the grass, z south). He always looks along −z in the
 * game, so the bowl is turned to him: from the family stand the west roof is straight across and the north end on his
 * right; from behind the north goal the west is on his right and the big east stand on his left. `toStand` is that turn.
 */
import {endSlots, leaderSpot, type GroundLight, type Slot, type SlotSection, type Stretch} from '../away/slots'
import DAY from './day.json'
import PLAN from './plan.json'
import ROWS from './rows.json'

export type OldView = 'family' | 'ultras'
/** seats went into every stand in the works of 2000–2002 (docs/life/bloomfield-reference.md); before them, open terraces */
export const BLOOMFIELD_SEATS = 2000
/** the folding seats of 2008 (gates 2, 4–5 and 7) and 2010 (10–11) */
export const BLOOMFIELD_FOLDING = [2008, 2010] as const

type V3 = {x: number; y: number; z: number}
/** a real place in the stand's frame (z = 0 the walkway's front edge, y = 0 its floor, −z toward the pitch) */
export function toStand(view: OldView, x: number, y: number, z: number): V3 {
  const at = PLAN.own[view].at as [number, number], h = y - PLAN.own.y
  return view === 'family' ? {x: -z + at[1], y: h, z: x - at[0]} : {x: -x + at[0], y: h, z: -z + at[1]}
}
/** a real direction, turned the same way */
export const turnStand = (view: OldView, x: number, z: number): {x: number; z: number} => view === 'family' ? {x: -z, z: x} : {x: -x, z: -z}

const K = PLAN.bank
const rng = (seed: number) => { let s = (seed >>> 0) % 2147483647 || 77; return () => (s = (s * 16807) % 2147483647) / 2147483647 }
type End = [number, number, number, number, number]

/** the stands he looks at: every row of the bowl but his own end's, in pieces of about `width` metres. The visitors are
 *  the south end's (gates 10 and 11); from 2000 everybody has a seat. A phone skips every other row past the eighth. */
export function farRows(view: OldView, year: number, o: {lite: boolean; seed?: number; width?: number; fill?: number} = {lite: false}): Stretch[] {
  const r = rng((o.seed ?? 1) + 5), w = o.width ?? 4.8, own = view === 'family' ? 'east' : 'north', seated = year >= BLOOMFIELD_SEATS, out: Stretch[] = [], fill = o.fill ?? 0.94
  for (const s of ROWS.stretches) { if (s.own === own) continue
    const a = s.a as End, b = s.b as End, D = Math.min(a[4], b[4]), n = Math.floor(D / K.depth - 0.3), side = s.side === 'south' ? 'theirs' as const : 'ours' as const
    for (let row = -s.front; row < n; row++) {
      if (row >= 0 && row < s.from) continue
      if (o.lite && row > 7 && row % 2) continue
      const front = row < 0, d = front ? -K.aisle + (row + 0.45) * K.depth : (row + 0.45) * K.depth, y = K.y + row * K.riser
      const ax = a[0] + a[2] * d, az = a[1] + a[3] * d, bx = b[0] + b[2] * d, bz = b[1] + b[3] * d, L = Math.hypot(bx - ax, bz - az), k = Math.max(1, Math.round(L / w))
      for (let i = 0; i < k; i++) { if (r() > fill) continue
        const t = (i + 0.5) / k, nx = a[2] + (b[2] - a[2]) * t, nz = a[3] + (b[3] - a[3]) * t, p = toStand(view, ax + (bx - ax) * t, y, az + (bz - az) * t), q = turnStand(view, -nx, -nz)
        out.push({side, x: p.x, y: p.y, z: p.z, yaw: Math.atan2(q.x, q.z), width: L / k, row: row + s.front, up: (row + s.front) / (n + s.front), tier: front ? 0 : 1, ...(seated ? {seated: true} : {})}) }
    }
  }
  return out
}

/** his own end, a place a person. Behind the north goal the drums, the flags and the man who leads them; the family stand
 *  has none of the three (fathers and children: a scarf here and there). Everybody at the end stands, in every year. */
export function ownRows(view: OldView, year: number, o: {seed?: number; fill?: number} = {}): SlotSection[] {
  const end = endSlots('bowl', o); if (view === 'ultras') return end
  return end.map(s => ({...s, seated: year >= BLOOMFIELD_SEATS, slots: s.slots.map((p): Slot => { if (p.role === undefined || p.role === 'scarf') return p; const {role: _, ...rest} = p; return rest })}))
}

/** the light on this ground: by day the sun from the south-west, over the west stand's shoulder; by night the wash of the
 *  four masts, from above and off the infield (its key is what the bake and the people agree on) */
export function oldBloomfieldLight(view: OldView, night: boolean): GroundLight {
  if (night) return {key: [0, 0.8, -0.6], tint: '#e6edff'}
  const q = turnStand(view, -0.62, 0.42), y = 0.663
  return {key: [q.x, y, q.z], tint: '#fff0de'}
}

/** the whole ground for whoever places people */
export const oldBloomfieldSlots = (view: OldView, year: number, o: {lite: boolean; seed?: number; night?: boolean}) =>
  ({ours: ownRows(view, year, {seed: o.seed}), far: farRows(view, year, o), leader: view === 'ultras' ? leaderSpot() : null, light: oldBloomfieldLight(view, !!o.night)})

export type GateRole = 'sellers' | 'queue' | 'shoulders' | 'guard'
/** where a matchday's people stand round gates 7 and 5, in the street's own frame: the sellers behind their barrows, the
 *  queue to the turnstiles and the ticket window, fathers with a child on their shoulders, a man at the turnstile. The
 *  things they stand by are modelled (scripts/life/blender/bloomfield/life.py); the people are the crowd's own. `yaw` 0 faces +z. */
export function oldGatePeople(place: {x: number; z: number; ry: number}): {role: GateRole; x: number; z: number; yaw: number}[] {
  const c = Math.cos(place.ry), s = Math.sin(place.ry)
  return (Object.entries(DAY.people) as [GateRole, number[][]][]).flatMap(([role, at]) => at.map(([x = 0, z = 0, yaw = 0]) => ({role, x: place.x + x * c + z * s, z: place.z - x * s + z * c, yaw: yaw + place.ry})))
}
