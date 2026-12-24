import type {Rect} from '../rush/level'
import type {HoodMeta} from './types'
import {inPoly} from './district/build'
import {standFloor} from './places/stand'

/**
 * LIFE · WHERE HE MAY RIDE (owner, 24.12.2026: "make it orderly, where one may ride a bicycle and where not"; rule
 * life-where-one-rides). One rule for the whole map, the one every child knows: every street, path and square, yes; through a
 * door, a school yard or a playing field, at the gate of the ground and on the sand, no: there he gets off by himself, the
 * bicycle waits, and he is back on it as he leaves. It also stays behind while his hands are full or somebody walks with him.
 * The button says which it is, the map marks the places. Pure.
 */
export type NoRide = 'inside' | 'yard' | 'gate' | 'sand' | 'hands' | 'company'
type Zone = {why: 'inside' | 'yard' | 'gate'; r: Rect}

const zones = new WeakMap<HoodMeta, Zone[]>()
export function noRideZones(h: HoodMeta): Zone[] {
  let l = zones.get(h); if (l) return l
  l = []; const add = (why: Zone['why'], r: Rect | undefined | null) => { if (r) l!.push({why, r}) }
  for (const r of Object.values(h.home?.rooms ?? {})) add('inside', r)
  add('inside', h.hall?.lot); add('inside', h.shops?.club.lot); add('inside', h.shops?.fanlife.lot); for (const v of Object.values(h.venues ?? {})) add('inside', v?.lot)
  add('yard', h.yard?.lot); add('yard', h.court?.lot)
  // the ground: from a few steps before the open gate, all the way in
  const s = h.stand; if (s) { add('gate', {x0: s.tunnel.x0 - 3, x1: s.tunnel.x1 + 3, z0: s.tunnel.z0, z1: s.wallZ + 5}); for (const r of standFloor(s)) add('gate', r) }
  zones.set(h, l); return l
}

/** `pad`: once off it he is well clear of the place before he is on it again (along an edge he does not get on and off) */
export function noRideAt(h: HoodMeta, x: number, z: number, pad = 0): NoRide | null {
  for (const {why, r} of noRideZones(h)) if (x >= r.x0 - pad && x <= r.x1 + pad && z >= r.z0 - pad && z <= r.z1 + pad) return why
  for (const g of h.city?.district.green ?? []) if (g.kind === 'beach' && (inPoly(g.p, {x, z}) || (pad && [[pad, 0], [-pad, 0], [0, pad], [0, -pad]].some(([a, b]) => inPoly(g.p, {x: x + a!, z: z + b!}))))) return 'sand'
  return null
}
/** where the map says it: the yards, the gate of the ground, the sand (a door needs no sign) */
export function noRideMarks(h: HoodMeta): {x: number; z: number; why: NoRide}[] {
  const out: {x: number; z: number; why: NoRide}[] = []; let gate = false
  for (const {why, r} of noRideZones(h)) { if (why === 'inside' || (why === 'gate' && gate)) continue; gate ||= why === 'gate'; out.push({why, x: (r.x0 + r.x1) / 2, z: why === 'gate' ? r.z1 : (r.z0 + r.z1) / 2}) }
  // (the sand is long: one sign on it, where its outline's points gather)
  for (const g of h.city?.district.green ?? []) if (g.kind === 'beach' && g.p.length > 2) out.push({why: 'sand', x: g.p.reduce((s, p) => s + p.x, 0) / g.p.length, z: g.p.reduce((s, p) => s + p.z, 0) / g.p.length})
  return out
}
/** why he is on foot although he chose to ride; null: he rides */
export const noRide = (h: HoodMeta, o: {x: number; z: number; holding: boolean; company: boolean; /** he is off it already */ off?: boolean}): NoRide | null => noRideAt(h, o.x, o.z, o.off ? 1.5 : 0) ?? (o.holding ? 'hands' : o.company ? 'company' : null)

/** getting on and off (look/stage: the body does it in this long, seconds); he stands still for the first part of it */
export const MOUNT = {on: 0.95, off: 0.7, hold: 0.62} as const
