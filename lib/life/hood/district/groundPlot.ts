/**
 * LIFE · THE GROUND'S PLOT in the real streets (rule `life-round-the-ground`). A supporter walks all the way round his
 * ground: its streets run whole past it, a forecourt lies between the pavement and the wall, and each gate opens on it.
 *
 * Two things stood in the way. The map's "stadium" area is the whole compound, its pavement included, so at the city's own
 * scale it lay over Sheerit Israel; the building is inside it. And the plan of the stand (drawn at full size, seen only from
 * inside) was laid over the streets as one box of 132 × 142 m, which cut Sheerit Israel, HaThiya and Leoforos Alexandras.
 * Pure.
 */
import {leoforosPlace, leoforosWall} from '../leoforos/street'
import type {District} from './build'

type V = {x: number; z: number}
type Rect = {x0: number; x1: number; z0: number; z1: number}
export type GroundLot = Rect & {/** a slice of the ground: its real wall is the ground's outline, not this box */ ground: true}
export const isGroundLot = (l: Rect): l is GroundLot => (l as {ground?: boolean}).ground === true

/** Bloomfield's building between its three streets, in the district file's own metres: HaTkuma on the west, Sheerit Israel on
 *  the north, HaThiya on the south, Gan Groningen's edge on the east (docs/life/bloomfield-reference.md). The game draws
 *  the building a little larger than the distances, as it does every house (district/build.ts). */
/* (its middle two metres west of where it stood: the bay under the Gate 5 cloth is in front of the way in, and he walks in between two piers, not into one) */
export const BLOOMFIELD = {centre: {x: -24, z: -1658.5}, half: {x: 41, z: 38}, /** how square the bowl's corners are */ round: 3.6,
  /** the playable gate's threshold, on the forecourt in front of the wall */ door: {x: -23, z: -1616.5}, /** the grass moves with its stands */ grass: {x: -2, z: -3},
  /** the paved way round the whole ground (OSM way 1019035652): its middle this far out from the wall */ around: {way: 1019035652, out: 6.6, walk: 2.8,
    /** the paved ways in from the pavements: Gate 5, both ends of Sheerit Israel, and HaThiya behind the south stand */
    ways: [[[-23, -1613.9], [-22.5, -1606]], [[7.9, -1616.4], [8, -1606]], [[-58.6, -1619.6], [-59, -1607]], [[-1.3, -1702.5], [0, -1708]], [[-42.7, -1702.5], [-40, -1716]]]}} as const

export function bloomfieldRing(pad = 0): V[] {
  const {centre: c, round: n} = BLOOMFIELD, h = {x: BLOOMFIELD.half.x + pad, z: BLOOMFIELD.half.z + pad}, out: V[] = []
  for (let i = 0; i < 28; i++) {
    const a = i / 28 * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a), f = (k: number, r: number) => Math.sign(k) * Math.abs(k) ** (2 / n) * r
    out.push({x: Math.round((c.x + f(cs, h.x)) * 10) / 10, z: Math.round((c.z + f(sn, h.z)) * 10) / 10})
  }
  return [...out, {...out[0]!}]
}

const inside = (p: readonly V[], x: number, z: number) => { let k = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i]!, b = p[j]!; if ((a.z > z) !== (b.z > z) && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) k = !k } return k }

/** Leoforos: the map gives the pitch alone, so the gaps round it were filled with blocks of flats that stood on the stands.
 *  None of those is real: every one that touches the measured ground, or the pavement round it, goes. */
function clearLeoforos<D extends District>(d: D): D {
  const wall = groundWall(d); if (!wall || wall.length < 12) return d
  const c = {x: wall.reduce((a, p) => a + p.x, 0) / wall.length, z: wall.reduce((a, p) => a + p.z, 0) / wall.length}, out = wall.map(p => { const L = Math.hypot(p.x - c.x, p.z - c.z), k = 1 + 9 / L; return {x: c.x + (p.x - c.x) * k, z: c.z + (p.z - c.z) * k} })
  return {...d, buildings: d.buildings.filter(b => b.src !== 'fill' || !(b.p.some(p => inside(out, p.x, p.z)) || out.some(p => inside(b.p, p.x, p.z))))}
}

/** Bloomfield set inside its streets: its outline, its grass and its gate. Leoforos loses the invented blocks on its stands; any other district comes back as it was. */
export function settleGround<D extends District>(d: D): D {
  if (d.club === 'panathinaikos') return clearLeoforos(d)
  if (d.club !== 'hapoel-tel-aviv' || !d.groundShape?.length) return d
  const old = d.groundShape, mid = (p: readonly V[]) => ({x: p.reduce((a, q) => a + q.x, 0) / p.length, z: p.reduce((a, q) => a + q.z, 0) / p.length})
  const span = (p: readonly V[]) => Math.max(...p.map(q => q.x)) - Math.min(...p.map(q => q.x)), ring = bloomfieldRing()
  // the compound itself was a second lawn under the stands: the forecourt is paved
  const green = d.green.filter(g => !(g.kind === 'pitch' && span(g.p) > 90 && inside(old, mid(g.p).x, mid(g.p).z)))
    .map(g => g.kind === 'pitch' && inside(old, mid(g.p).x, mid(g.p).z) ? {...g, p: g.p.map(q => ({x: Math.round((q.x + BLOOMFIELD.grass.x) * 10) / 10, z: Math.round((q.z + BLOOMFIELD.grass.z) * 10) / 10}))} : g)
  const {way, out, walk, ways} = BLOOMFIELD.around, ids = ways.map((_, i) => way * 10 + i + 1), round = d.streets.find(st => st.id === way)
  // (the way round touched no street: the road to the ground on the map ended nowhere)
  const streets = [...d.streets.filter(st => !ids.includes(st.id)).map(st => st.id === way ? {...st, walk, p: bloomfieldRing(out)} : st),
    ...(round ? ways.map((w, i) => ({...round, id: ids[i]!, walk: 2, p: w.map(([x, z]) => ({x, z}))})) : [])]
  return {...d, streets, green, groundShape: ring, rooms: d.rooms.map(r => r.id === 'ground' ? {...r, door: {...BLOOMFIELD.door}, face: {x: 0, z: -1}} : r)}
}

/** the outline the ground is drawn with from the street */
export function groundWall(d: Pick<District, 'club' | 'streets'> & {groundShape?: readonly V[] | null}): V[] | null {
  const g = d.groundShape; if (!g || g.length < 4) return null
  const a = g[0]!, b = g[g.length - 1]!, open = [...(a.x === b.x && a.z === b.z ? g.slice(0, -1) : g)]
  const leoforos = d.club === 'panathinaikos' ? leoforosPlace(open) : null // the map gives Leoforos's pitch, the measured ground its walls
  return leoforos ? leoforosWall(leoforos) : open
}

/** the ground as slices of its own outline, for everything that asks "is this built on?"; `plan`: the way in and the terrace
 *  behind the gate, wherever they stand out of the outline */
export function groundLots(wall: readonly V[], plan: readonly Rect[], step = 3): GroundLot[] {
  const z0 = Math.min(...wall.map(p => p.z)), z1 = Math.max(...wall.map(p => p.z)), n = Math.max(1, Math.ceil((z1 - z0) / step)), out: GroundLot[] = []
  for (let i = 0; i < n; i++) {
    const a = z0 + (z1 - z0) * i / n, b = z0 + (z1 - z0) * (i + 1) / n, z = (a + b) / 2, xs: number[] = []
    for (let k = 0; k < wall.length; k++) { const p = wall[k]!, q = wall[(k + 1) % wall.length]!; if ((p.z > z) !== (q.z > z)) xs.push(p.x + (q.x - p.x) * (z - p.z) / (q.z - p.z)) }
    if (xs.length > 1) out.push({x0: Math.min(...xs), x1: Math.max(...xs), z0: a, z1: b, ground: true})
  }
  for (const r of plan) out.push({x0: r.x0, x1: r.x1, z0: r.z0, z1: r.z1, ground: true})
  return out
}
