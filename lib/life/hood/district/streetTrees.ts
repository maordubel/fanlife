/**
 * The street's trees, decided once and read by both the picture and the walk (owner reports, 21.12.2026: "a tree in the
 * middle of the house blocks the camera"; Panathinaikos' orange trees were walked through). Pure: look/district.ts draws
 * exactly this list, and level.ts makes every trunk in it solid (footprints.addSolids), so a trunk that is seen is a trunk
 * that is walked round, and nothing invisible stands in the way.
 *
 * - The surveyed crowns (Tel Aviv-Yafo canopy 2024) where they stand, moved off the asphalt to the kerb or left out.
 * - Elsewhere the town's own tree by the kerb: a boulevard's double row, every other street's line with gaps; Athens'
 *   bitter oranges, Tel Aviv's ficus with a palm now and then.
 * - No trunk stands inside a room's lot or a building, nor within LOT_MARGIN metres of either; none on the walk to the
 *   ground's gate, none before the stands' street gates.
 */
import {athensCity, pilotTown, quarterOf} from './pilot'
import {atSea} from './sea'
import {approach, carriageway} from './carriageway'
import {kerbside, onRoad} from './footprints'
import {beforeWorks, worksWall} from './hatehiya'
import {districtGates, GROUND_SIDES} from './standGates'
import type {District} from './build'
import type {Rect} from '@/lib/life/rush/level'

type V = {x: number; z: number}
export type StreetTown = 'tlv' | 'ath' | 'other'
export type StreetTree = {
  x: number; z: number
  /** a ficus-like tree (trunk and round crown), Athens' bitter orange, or a palm */
  kind: 'tree' | 'orange' | 'palm'
  /** the tree's scale (a tree's trunk and crown), or a palm's height in metres */
  k: number
  /** a crown's radius when surveyed (Tel Aviv), else 0 */
  r: number
  /** a stable 0..1 number of this tree (the crown's turn) */
  u: number
  /** a Tel Aviv boulevard's green lamp pole stands beside it, here */
  pole?: V
}
/** no trunk within this many metres of a room's lot or a building's wall (the owner's report: a tree in the house) */
export const LOT_MARGIN = 1.5
/** a trunk's solid radius (a body's width is added by footprints.addSolids' callers) */
/** half a body's width, added to a trunk so that a shoulder, not the centre of him, meets it (look/district.ts' BODY_R) */
export const BODY_R = 0.26
/** no trunk within this many metres of a room's door (footprints.addSolids leaves 2.5 m plus the trunk unsolid) */
const DOOR_CLEAR = 3.2
export const TRUNK_R = {tree: 0.26, orange: 0.16, palm: 0.26} as const

export const townOfDistrict = (club: string | undefined): StreetTown => club === 'hapoel-tel-aviv' ? 'tlv' : athensCity(club) ? 'ath' : 'other'

/** a stable number in 0..1 from a point and a salt (the same tree always decides the same way) */
const hash = (x: number, z: number, salt: number) => { const s = Math.sin(x * 12.9898 + z * 78.233 + salt * 37.719) * 43758.5453; return s - Math.floor(s) }

/** points every `step` metres along a polyline, `off` to the left of travel (look/district.ts' every, pure) */
function every(p: readonly V[], step: number, off: number, start: number): (V & {nx: number; nz: number})[] {
  const out: (V & {nx: number; nz: number})[] = []; let carry = start
  for (let i = 0; i + 1 < p.length; i++) {
    const a = p[i]!, b = p[i + 1]!, L = Math.hypot(b.x - a.x, b.z - a.z); if (L < 0.01) continue
    const dx = (b.x - a.x) / L, dz = (b.z - a.z) / L, nx = dz, nz = -dx
    for (let t = carry; t < L; t += step) out.push({x: a.x + dx * t + nx * off, z: a.z + dz * t + nz * off, nx, nz})
    carry = ((carry - L) % step + step) % step
  }
  return out
}

/* the buildings' walls, indexed by 10 m cells (keyed by the buildings array: prepareFronts replaces it) */
const walls = new WeakMap<readonly unknown[], Map<number, V[][]>>()
const wcell = (v: number) => Math.floor(v / 10)
function wallIndex(d: District) {
  let m = walls.get(d.buildings); if (m) return m
  m = new Map()
  for (const {p} of quarterOf(d) && d.groundShape?.length ? [...d.buildings ?? [], {p: d.groundShape}] : d.buildings ?? []) {
    if (p.length < 3) continue
    const xs = p.map(q => q.x), zs = p.map(q => q.z)
    for (let i = wcell(Math.min(...xs) - LOT_MARGIN); i <= wcell(Math.max(...xs) + LOT_MARGIN); i++) for (let j = wcell(Math.min(...zs) - LOT_MARGIN); j <= wcell(Math.max(...zs) + LOT_MARGIN); j++) {
      const k = i * 65536 + j, b = m.get(k); if (b) b.push(p); else m.set(k, [p])
    }
  }
  walls.set(d.buildings, m); return m
}
/** inside a building, or within `margin` metres of its wall */
export function nearBuilding(d: District, x: number, z: number, margin = LOT_MARGIN): boolean {
  const m2 = margin * margin
  for (const p of wallIndex(d).get(wcell(x) * 65536 + wcell(z)) ?? []) {
    let inside = false
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const a = p[j]!, b = p[i]!, dx = b.x - a.x, dz = b.z - a.z
      if ((a.z > z) !== (b.z > z) && x < a.x + (z - a.z) * dx / dz) inside = !inside
      const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1))), ex = x - a.x - t * dx, ez = z - a.z - t * dz
      if (ex * ex + ez * ez < m2) return true
    }
    if (inside) return true
  }
  return false
}
/** inside a room's lot, or within `margin` metres of it */
export const nearLot = (lots: readonly Rect[], x: number, z: number, margin = LOT_MARGIN) => lots.some(l => x > l.x0 - margin && x < l.x1 + margin && z > l.z0 - margin && z < l.z1 + margin)

const inside = (p: readonly V[], x: number, z: number) => { let o = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[j]!, b = p[i]!; if ((a.z > z) !== (b.z > z) && x < a.x + (z - a.z) * (b.x - a.x) / (b.z - a.z)) o = !o } return o }
/** along the inner side of a square's edge, `off` metres in: where Athens plants its trees and puts its benches (the middle stays open) */
export function squareRim(d: District, step: number, off: number, start: number): (V & {ry: number})[] {
  return (d.squares ?? []).flatMap(q => { const p = q.p; if (!p || p.length < 4) return []
    return every(p[0]!.x === p[p.length - 1]!.x && p[0]!.z === p[p.length - 1]!.z ? p : [...p, p[0]!], step, off, start).flatMap(e => { const o = {x: e.x - e.nx * 2 * off, z: e.z - e.nz * 2 * off}
      return inside(p, e.x, e.z) ? [{x: e.x, z: e.z, ry: Math.atan2(e.nx, e.nz)}] : inside(p, o.x, o.z) ? [{...o, ry: Math.atan2(-e.nx, -e.nz)}] : [] }) })
}
/** Athens' quarters: the parks, the groves and the squares hold their trees (the map's own outlines; where each trunk stands inside
 *  one is ours). Close where somebody walks past, thin deep inside a hill or a wood, and no more than a phone draws */
export const GREEN_MOST = 760
function greenTrees(d: District, free: (x: number, z: number) => boolean): StreetTree[] {
  const out: StreetTree[] = [], bare = d.green.filter(g => g.kind !== 'park' && g.kind !== 'trees').map(g => g.p).concat(d.groundShape?.length ? [d.groundShape] : [])
  for (const q of squareRim(d, 9, 3.2, 4)) if (free(q.x, q.z)) out.push({x: q.x, z: q.z, kind: 'orange', k: 1, r: 0, u: hash(q.x, q.z, 4)})
  // the streets by squares of 40 m: a point asks whether anybody walks near it
  const near = new Set<string>(); for (const s of d.streets) for (const q of every(s.p, 20, 0, 0)) for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) near.add((Math.floor(q.x / 40) + i) + ':' + (Math.floor(q.z / 40) + j))
  const found: (StreetTree & {o: number})[] = []
  for (const g of d.green) { if (g.kind !== 'park' && g.kind !== 'trees') continue
    const xs = g.p.map(q => q.x), zs = g.p.map(q => q.z), step = g.kind === 'trees' ? 9 : 12
    for (let x = Math.min(...xs) + step / 2; x < Math.max(...xs); x += step) for (let z = Math.min(...zs) + step / 2; z < Math.max(...zs); z += step) {
      const u = hash(x, z, 5), v = hash(x, z, 6), q = {x: x + (u - 0.5) * step * 0.8, z: z + (v - 0.5) * step * 0.8}, by = near.has(Math.floor(q.x / 40) + ':' + Math.floor(q.z / 40))
      if ((by ? u < 0.18 : hash(x, z, 7) > 0.16) || !inside(g.p, q.x, q.z) || bare.some(b => inside(b, q.x, q.z)) || (d.sea && atSea(d.sea, q)) || !free(q.x, q.z)) continue
      found.push({...q, kind: 'tree', k: 0.8 + v * 0.45, r: 0, u, o: (by ? 0 : 1) + hash(x, z, 8)})
    } }
  found.sort((a, b) => a.o - b.o)
  return [...out, ...found.slice(0, GREEN_MOST).map(({o: _o, ...t}) => t)]
}

const made = new WeakMap<District, Map<string, StreetTree[]>>()
/** the street's trees (cached per district, lots and town: the picture reads the list the walk was given) */
export function streetTrees(d: District, lots: readonly Rect[], town: StreetTown = townOfDistrict(d.club)): StreetTree[] {
  const key = town + ':' + d.buildings.length + ':' + lots.map(l => [l.x0, l.x1, l.z0, l.z1].map(v => v.toFixed(1)).join(',')).join(';')
  let byKey = made.get(d); const hit = byKey?.get(key); if (hit) return hit
  const out: StreetTree[] = []
  const drive = carriageway(d.streets)
  const gate = d.rooms.find(r => r.id === 'ground')?.door
  const pilot = pilotTown(d.club)
  const endGates = pilot ? (g => g ? [g.ultras, ...(GROUND_SIDES[d.club!]?.family ? [g.family] : [])] : [])(districtGates(d)) : []
  // a door stays free (footprints.addSolids keeps 2.5 m round it unsolid): no tree is drawn there either
  const doors = d.rooms.map(r => r.door).filter(Boolean)
  // nor through the roof of a bus shelter (3.5 m by 1.7)
  const stops = d.bus?.shelters ?? []
  const clear = (x: number, z: number) => !stops.some(q => q && Math.hypot(q.x - x, q.z - z) < 2.2) && !nearLot(lots, x, z) && !nearBuilding(d, x, z) && !doors.some(q => Math.hypot(q.x - x, q.z - z) < DOOR_CLEAR) && !(onMap && endGates.some(g => { const o = -((x - g.x) * Math.sin(g.ry) + (z - g.z) * Math.cos(g.ry)), s = Math.abs((x - g.x) * Math.cos(g.ry) - (z - g.z) * Math.sin(g.ry)); return Math.hypot(x - g.x, z - g.z) < 11 || (o > 0 && o < 34 && s < 7) /* (and the look up to it) */ }))
  const onMap = !!quarterOf(d), surveyed = !!d.trees?.length && town === 'tlv'
  // trees by the kerb: a boulevard's double row and its median, the town's own tree on every other street
  if (!surveyed) for (const s of d.streets) {
    if (s.kind === 'promenade' || s.road <= 0) continue
    const boul = s.kind === 'boulevard', step = boul ? 9 : 15, off = s.road / 2 + 0.9
    for (const sd of [1, -1]) for (const q of every(s.p, step, sd * off, sd > 0 ? step / 2 : step)) {
      const u = hash(q.x, q.z, 1)
      if ((!boul && u < 0.35) || approach(gate, q, 2) || drive(q) || !clear(q.x, q.z)) continue
      const v = hash(q.x, q.z, 2)
      let tree: StreetTree | null = null
      if (town === 'ath') tree = {x: q.x, z: q.z, kind: 'orange', k: 1, r: 0, u: v}
      else if (town === 'tlv' && !boul && v < 0.2) { const at = kerbside(d, q.x, q.z); if (at && clear(at.x, at.z)) tree = {x: at.x, z: at.z, kind: 'palm', k: 8 + hash(q.x, q.z, 3) * 3, r: 0, u: v} }
      else if (!onRoad(d, q.x, q.z)) tree = {x: q.x, z: q.z, kind: 'tree', k: boul ? 1.2 : 0.85 + hash(q.x, q.z, 3) * 0.35, r: 0, u: v}
      if (!tree) continue
      if (boul && town === 'tlv') { const p = {x: q.x - q.nx * sd * 0.6, z: q.z - q.nz * sd * 0.6}; if (!onRoad(d, p.x, p.z)) tree.pole = p }
      out.push(tree)
    }
  }
  // the surveyed crowns where they stand: a crown whose trunk falls on the drawn asphalt (the survey's point against the
  // street's simplified line) is moved to the kerb beside it, or left out; never on the walk to the gate
  if (surveyed) for (const t0 of d.trees!) {
    const at = kerbside(d, t0.x, t0.z); if (!at) continue
    if (approach(gate, at, t0.r)) continue
    if (endGates.some(g => Math.hypot(at.x - g.x, at.z - g.z) < 11 + t0.r)) continue // the stands' street gates are seen from the street
    if (!clear(at.x, at.z)) continue
    const u = Math.abs(Math.sin(at.x * 12.99 + at.z * 78.23)) % 1
    if (t0.r < 2.4 && u < 0.3) { out.push({x: at.x, z: at.z, kind: 'palm', k: 8 + u * 10, r: t0.r, u}); continue }
    out.push({x: at.x, z: at.z, kind: 'tree', k: Math.max(0.7, Math.min(1.7, t0.r / 3.2)), r: t0.r, u})
  }
  if (quarterOf(d)) out.push(...greenTrees(d, (x, z) => clear(x, z) && !onRoad(d, x, z)))
  if (!byKey) { byKey = new Map(); made.set(d, byKey) }
  byKey.set(key, out)
  return out
}
/** the row before the long works on HaTehiya (rule life-hartov-front): the city's air photograph of 2023 shows a row of round crowns
 *  along its pavement, the one of 2014 a bare pavement. Read off the picture as shares of the wall from its east end; the
 *  canopy survey this plan was made with does not hold them. From the year the square opposite was laid. Pure */
export const HATEHIYA_ROW = {from: 2019, off: 2.0, r: 2.6, at: [0.11, 0.19, 0.27, 0.36, 0.44, 0.56, 0.64, 0.9, 0.95]} as const
export function hatehiyaRow(d: District): StreetTree[] {
  const w = worksWall(d); if (!w) return []
  return HATEHIYA_ROW.at.map((t, i) => ({...beforeWorks(w, t * w.L, HATEHIYA_ROW.off), kind: 'tree' as const, k: 0.82 + 0.1 * hash(i, 14, 1), r: HATEHIYA_ROW.r, u: hash(i, 14, 2)})).filter(q => !onRoad(d, q.x, q.z))
}
/** each trunk as a solid circle, a body's width added (for footprints.addSolids) */
export const trunkSolids = (trees: readonly StreetTree[]) => trees.map(t => ({x: t.x, z: t.z, r: TRUNK_R[t.kind] + BODY_R}))
/** how many random draws the picture's old kerb-tree loop took from the street's shared stream (one per candidate on a
 *  street that is not a boulevard): look/district.ts takes as many, so the rest of the street (bins, cabinets, manholes,
 *  clouds) is laid exactly where it was and a change to the trees never reshuffles it */
export function kerbDraws(d: District, town: StreetTown = townOfDistrict(d.club)): number {
  if (d.trees?.length && town === 'tlv') return 0
  let n = 0
  for (const s of d.streets) {
    if (s.kind === 'promenade' || s.road <= 0 || s.kind === 'boulevard') continue
    for (const sd of [1, -1]) n += every(s.p, 15, sd * (s.road / 2 + 0.9), sd > 0 ? 7.5 : 15).length
  }
  return n
}
