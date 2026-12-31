/**
 * LIFE · THE TWO GATES (owner, 19.12.2026: "each stand has its own entrance, where it really is on the street, not a
 * tunnel that leads to both"). From the ground's real outline (the district's `groundShape`, OpenStreetMap): the pitch
 * runs along the outline's long axis, so the family stand's gate is on a long side, at the halfway line, and the ultras'
 * gate is behind a goal, at an end. Of the two long sides and the two ends, the ones on the side he comes from (the walk
 * to the ground, or the ground's door) are taken. Pure.
 */
import {WAY} from '../places/wayIn'
import {leoforosGate, leoforosPlace} from '../leoforos/street'
import {groundWall} from './groundPlot'
export type V = {x: number; z: number}
export type StandGate = {x: number; z: number; /** the way he faces walking in (atan2(dx, dz), the sim's heading) */ ry: number; /** the half-width of the face along the wall, metres */ span: number}
export type StandGates = {family: StandGate; ultras: StandGate; /** the ground's middle and its long axis (unit), for the stand inside */ centre: V; axis: V; length: number; width: number}

/** how far out from the wall a gate's threshold stands (the pavement in front of the turnstiles) */
export const GATE_OUT = 3

const open = (s: readonly V[]): V[] => s.length > 1 && s[0]!.x === s[s.length - 1]!.x && s[0]!.z === s[s.length - 1]!.z ? s.slice(0, -1) : [...s]
const area = (s: readonly V[]): number => { let a = 0; for (let i = 0; i < s.length; i++) { const p = s[i]!, q = s[(i + 1) % s.length]!; a += p.x * q.z - q.x * p.z } return Math.abs(a) / 2 }
const inside = (p: V, s: readonly V[]): boolean => { let c = false; for (let i = 0, j = s.length - 1; i < s.length; j = i++) { const a = s[i]!, b = s[j]!; if ((a.z > p.z) !== (b.z > p.z) && p.x < (b.x - a.x) * (p.z - a.z) / ((b.z - a.z) || 1e-9) + a.x) c = !c } return c }

/** the playing field inside the ground: the smallest mapped `pitch` whose middle is inside the outline (the real
 *  touchlines; a stadium is mapped as a pitch too, and where only the field is mapped it is the outline itself). No fixed
 *  area: a district drawn at less than real scale (Tel Aviv's walk is squeezed to 0.55) shrinks its pitch with it, so
 *  the pitch is read against the outline it stands in (more than a fifth of it, which leaves out the five-a-side cages) */
export function groundPitch(shape: readonly V[], green: readonly {kind: string; p: readonly V[]}[]): V[] | null {
  const ring = open(shape), ra = area(ring); let best: V[] | null = null, ba = Infinity
  for (const g of green) { if (g.kind !== 'pitch' || g.p.length < 4) continue
    const q = open(g.p), c = {x: q.reduce((s, p) => s + p.x, 0) / q.length, z: q.reduce((s, p) => s + p.z, 0) / q.length}, a = area(q)
    if (inside(c, ring) && a > ra * 0.2 && a < ba) { ba = a; best = q } }
  return best
}

/**
 * Where a club's two stands really are round its ground, as compass bearings (0 = north, 90 = east) of the way out of
 * each stand's gate, with the source. A sourced side overrides "the side he comes from" (rule life-stand-gates).
 * Bloomfield (docs/life/bloomfield-reference.md): 13, 1 and 2 on the west (HaTkuma) and 7/8 on the east (Groningen garden)
 * are sourced; 10/11 are "on the southern side" (maccabi-tlv.co.il), so 4/5 is the north end. Gate 7 (Dad's,
 * the family stand) is the east stand at the halfway line; Gate 5 (the lads') is the north end behind the goal.
 */
export const GROUND_SIDES: Readonly<Record<string, {family?: number; ultras?: number; source: string; confidence: 'high' | 'medium' | 'low'}>> = {
  'hapoel-tel-aviv': {family: 90, ultras: 0, confidence: 'medium',
    source: 'he.wikipedia אצטדיון בלומפילד, gate table (gates 13/1/2 west, 4/5, 7/8 east, 10/11; blocks numbered round the ground); maccabi-tlv.co.il stadium information (West: gates 1, 2/13; East: gates 7/8; South: sections 10 and 11). Gates 4/5 at the north end because sections 10 and 11 are on the southern side and west and east are sourced.'},
  panathinaikos: {family: 180, ultras: 270, confidence: 'high',
    source: 'the ground\'s own plan (Wikimedia Commons, Leoforos_Stadium_map): gates 13 and 14 on the west curve, 9 to 11 by Tsocha street, 2 to 4 on Alexandras avenue; el.wikipedia Στάδιο Απόστολος Νικολαΐδης. That his family sits by Tsocha street is the game\'s own choice (docs/life/leoforos-reference.md)'},
  // docs/life/athens-rivals-reference.md: the Skepasti is the south end; that his family sits in the east stand is the game's own choice
  'aek-athens': {family: 90, ultras: 180, confidence: 'medium', source: 'contra.gr, the opening of the Skepasti (the south end); docs/life/athens-rivals-reference.md'},
  // Gate 7 is the north end (el.wikipedia Στάδιο Γεώργιος Καραϊσκάκης); his family under the boxes, in the west
  olympiacos: {family: 270, ultras: 0, confidence: 'high', source: 'el.wikipedia Στάδιο Γεώργιος Καραϊσκάκης (Gate 7 the north end, the boxes in the west); docs/life/athens-rivals-reference.md'},
}

/** a compass bearing in the district's frame (`District.turn`, degrees): the unit way it points in the game's x, z */
export function bearingIn(turn: number, bearing: number): V {
  const a = turn * Math.PI / 180, b = bearing * Math.PI / 180, x = Math.sin(b), z = -Math.cos(b), c = Math.cos(a), s = Math.sin(a)
  return {x: x * c + z * s, z: -x * s + z * c}
}

/** the long axis and middle of a set of points (their principal direction) */
function axisOf(pts: readonly V[]): {c: V; u: V} {
  const cx = pts.reduce((s, p) => s + p.x, 0) / pts.length, cz = pts.reduce((s, p) => s + p.z, 0) / pts.length
  let sxx = 0, szz = 0, sxz = 0
  for (const p of pts) { const dx = p.x - cx, dz = p.z - cz; sxx += dx * dx; szz += dz * dz; sxz += dx * dz }
  const th = 0.5 * Math.atan2(2 * sxz, sxx - szz)
  return {c: {x: cx, z: cz}, u: {x: Math.cos(th), z: Math.sin(th)}}
}

/** `pitch` (groundPitch) gives the real touchlines; without one the outline's own long axis stands in. `sides` (unit ways
 *  out, from GROUND_SIDES) put a stand's gate on its real side; without them, the side he comes from */
export function standGates(shape: readonly V[], from: V, pitch?: readonly V[] | null, sides?: {family?: V; ultras?: V}): StandGates | null {
  const pts = open(shape)
  if (pts.length < 3) return null
  const ax = axisOf(pitch && pitch.length >= 4 ? open(pitch) : pts), cx = ax.c.x, cz = ax.c.z, u = ax.u, v = {x: -u.z, z: u.x}
  let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity
  for (const p of pts) { const a = (p.x - cx) * u.x + (p.z - cz) * u.z, b = (p.x - cx) * v.x + (p.z - cz) * v.z; u0 = Math.min(u0, a); u1 = Math.max(u1, a); v0 = Math.min(v0, b); v1 = Math.max(v1, b) }
  const mu = (u0 + u1) / 2, mv = (v0 + v1) / 2, centre = {x: cx + u.x * mu + v.x * mv, z: cz + u.z * mu + v.z * mv}
  const length = u1 - u0, width = v1 - v0
  // which long side and which end face the way he comes
  const fu = (from.x - centre.x) * u.x + (from.z - centre.z) * u.z, fv = (from.x - centre.x) * v.x + (from.z - centre.z) * v.z
  const sideV = sides?.family ? (sides.family.x * v.x + sides.family.z * v.z >= 0 ? 1 : -1) : fv >= 0 ? 1 : -1
  const endU = sides?.ultras ? (sides.ultras.x * u.x + sides.ultras.z * u.z >= 0 ? 1 : -1) : fu >= 0 ? 1 : -1
  const gate = (n: V, half: number, span: number): StandGate => {
    const x = centre.x + n.x * (half + GATE_OUT), z = centre.z + n.z * (half + GATE_OUT)
    return {x, z, ry: Math.atan2(-n.x, -n.z), span}
  }
  return {
    family: gate({x: v.x * sideV, z: v.z * sideV}, width / 2, length / 2),
    ultras: gate({x: u.x * endU, z: u.z * endU}, length / 2, width / 2),
    centre, axis: u, length, width,
  }
}

/** which gate a night goes through: with Dad, or a child, the family stand; grown and with the lads, the end */
export function gateFor(o: {age: number; withDad: boolean; withMates?: boolean}): 'family' | 'ultras' {
  if (o.withDad || o.age < 14) return 'family'
  return o.withMates === false ? 'family' : 'ultras'
}

/** the district's two gates: its ground's real outline and pitch; each gate on its sourced side (GROUND_SIDES), else on
 *  the side of the ground's door */
export function districtGates(d: {streets?: Parameters<typeof groundWall>[0]['streets']; club?: string; turn?: number; groundShape?: readonly V[] | null; green: readonly {kind: string; p: readonly V[]}[]; rooms: readonly {id: string; door: V}[]}): StandGates | null {
  // the wall he sees from the street carries the gates (groundPlot.ts), not the map's bare rectangle behind it
  const shape = d.streets && d.club ? groundWall({club: d.club, streets: d.streets, groundShape: d.groundShape}) : d.groundShape, door = d.rooms.find(r => r.id === 'ground')?.door
  if (!shape || shape.length < 4 || !door) return null
  const real = d.club ? GROUND_SIDES[d.club] : undefined, turn = d.turn
  const sides = real && turn != null ? {...(real.family != null ? {family: bearingIn(turn, real.family)} : {}), ...(real.ultras != null ? {ultras: bearingIn(turn, real.ultras)} : {})} : undefined
  const gates = standGates(shape, door, groundPitch(shape, d.green), sides), g = d.groundShape, leoforos = gates && d.club === 'panathinaikos' && g ? leoforosPlace(open(g)) : null
  // Leoforos: Gate 13 is where the ground's own plan has it, on the west curve; the family stand's way in is Gate 10, under it
  return gates && leoforos ? {...gates, ultras: {...gates.ultras, ...leoforosGate(leoforos, 13)}, family: {...gates.family, ...leoforosGate(leoforos, 10)}} : gates
}

/**
 * The real gates read against the playable door (coordinator's call on owner decision 1, review of PR 876: the door stays at
 * the real Gate 5, and Gate 7 on the east is a working street entrance that cuts to the match). `door` is the stand whose
 * gate the door is (the gate within `near` metres of it, null when neither is); `other` is the other stand's gate, a way in
 * from the street of its own. Bloomfield: the door is Gate 5 (the end), so Gate 7 (the family stand) is `other`.
 */
export function doorGates(g: StandGates | null, door: V | null, near = 12): {door: 'family' | 'ultras' | null; other: {stand: 'family' | 'ultras'; gate: StandGate} | null} {
  if (!g || !door) return {door: null, other: null}
  const df = Math.hypot(g.family.x - door.x, g.family.z - door.z), du = Math.hypot(g.ultras.x - door.x, g.ultras.z - door.z)
  const is: 'family' | 'ultras' | null = Math.min(df, du) > near ? null : df <= du ? 'family' : 'ultras'
  return {door: is, other: is === 'ultras' ? {stand: 'family', gate: g.family} : is === 'family' ? {stand: 'ultras', gate: g.ultras} : null}
}
/** within reach of a street gate's threshold (he walks up to the turnstiles) */
export const atStreetGate = (g: {x: number; z: number} | null | undefined, x: number, z: number, reach = 4.5): boolean => !!g && Math.hypot(g.x - x, g.z - z) < reach
/** where the cut from a street gate lands him: just inside it, the turnstile and the stairs ahead (places/wayIn.ts): he goes up himself */
export function gateLanding(p: {wallZ: number; tunnel: {x0: number; x1: number}}): {x: number; z: number; heading: number} {
  return {x: (p.tunnel.x0 + p.tunnel.x1) / 2, z: p.wallZ - WAY.land, heading: Math.PI}
}
