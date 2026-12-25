/**
 * LIFE · LEOFOROS IN ITS STREETS: the map gives the pitch, the model gives everything round it, so the pitch's own rectangle
 * lays the measured ground in the district. Its outer wall, laid that way, runs between the avenue, Tsocha, Kyriakou and
 * Panathinaikou streets without touching one: two sources that agree. Pure.
 */
import SHELL from './shell.json'

type V = {x: number; z: number}
/** the ground's middle, its turn about y and its scale in the district (the real frame: x along the pitch, eastward) */
export type LeoforosPlace = {x: number; z: number; ry: number; k: number}
/** the real pitch's length, metres: the model's measure */
const LENGTH = 105.3

/** where the measured ground stands, from the mapped pitch (four corners); null for any other outline */
export function leoforosPlace(ring: readonly V[]): LeoforosPlace | null {
  if (ring.length !== 4) return null
  const edges = ring.map((a, i) => { const b = ring[(i + 1) % 4]!; return {x: b.x - a.x, z: b.z - a.z, len: Math.hypot(b.x - a.x, b.z - a.z)} }).sort((a, b) => a.len - b.len), long = edges[3]!
  if (long.len < 94 || long.len > 110 || edges[0]!.len < 59 || edges[0]!.len > 74) return null
  // (the district's +z is the real east there: its `turn` is a quarter)
  const s = Math.sign(long.z) || 1, X = {x: long.x * s / long.len, z: long.z * s / long.len}
  return {x: ring.reduce((a, p) => a + p.x, 0) / 4, z: ring.reduce((a, p) => a + p.z, 0) / 4, ry: Math.atan2(-X.z, X.x), k: long.len / LENGTH}
}
/** a real place of the ground, in the district */
export function inStreet(p: LeoforosPlace, x: number, z: number): V {
  const c = Math.cos(p.ry), s = Math.sin(p.ry); return {x: p.x + (x * c + z * s) * p.k, z: p.z + (-x * s + z * c) * p.k}
}
/** the foot of its outer wall in the district */
export const leoforosWall = (p: LeoforosPlace): V[] => (SHELL.foot as [number, number][]).map(([x, z]) => inStreet(p, x, z))
/** one of the fourteen gates: its threshold in the street, and the turn that walks in through it (local +z) */
export function leoforosGate(p: LeoforosPlace, n: number): {x: number; z: number; ry: number} {
  const g = SHELL.gates.find(q => q.n === n)!, a = inStreet(p, g.x, g.z), b = inStreet(p, g.x + g.out[0]!, g.z + g.out[1]!)
  return {...a, ry: Math.atan2(a.x - b.x, a.z - b.z)}
}
