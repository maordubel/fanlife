/**
 * LIFE · the hood — a room set down beside its street, never across it (owner's reports, 19.12.2026: "wall in the middle
 * of the city", "the pitch is in the middle of the road, cars drive onto the pitch", "a car in the middle of the shirt
 * stalls", the Panathinaikos opening "a wall that people walk through").
 *
 * Round 1 of the city (level.ts) carried each room's plan, whole and in its own turn, to the real door of its place:
 * the plan's door stood on the pavement and the rest of the plan fell wherever it fell, often over the carriageway, the
 * far pavement and the houses opposite. Here each plan is moved, still whole and in its own turn, to the nearest spot
 * where its lot touches no street (kerb to wall, both pavements) and no other room, and a short walk joins its own door
 * to the pavement. A plan that already stands clear stays where it is. Pure: the sim, the picture and the tests read the
 * same numbers.
 */
import type {Rect} from '@/lib/life/rush/level'

type V = {x: number; z: number}
/** a street piece as the ground it takes: centreline a→b and its half width, kerb to wall */
export type Band = {ax: number; az: number; bx: number; bz: number; r: number}

/** every street of the district as the ground it takes (carriageway and both pavements; a pedestrian street its width) */
export function streetBands(streets: readonly {road: number; walk: number; p: readonly V[]}[]): Band[] {
  const out: Band[] = []
  for (const s of streets) { const r = s.road / 2 + s.walk; if (!(r > 0)) continue
    for (let i = 0; i + 1 < s.p.length; i++) out.push({ax: s.p[i]!.x, az: s.p[i]!.z, bx: s.p[i + 1]!.x, bz: s.p[i + 1]!.z, r}) }
  return out
}

const segPoint = (b: Band, x: number, z: number) => {
  const dx = b.bx - b.ax, dz = b.bz - b.az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - b.ax) * dx + (z - b.az) * dz) / L2))
  return Math.hypot(b.ax + dx * t - x, b.az + dz * t - z)
}
const pointRect = (x: number, z: number, r: Rect) => Math.hypot(Math.max(r.x0 - x, 0, x - r.x1), Math.max(r.z0 - z, 0, z - r.z1))
/** does the segment cross the rectangle (Liang–Barsky) */
function segHitsRect(b: Band, r: Rect): boolean {
  let t0 = 0, t1 = 1; const dx = b.bx - b.ax, dz = b.bz - b.az
  for (const [p, q] of [[-dx, b.ax - r.x0], [dx, r.x1 - b.ax], [-dz, b.az - r.z0], [dz, r.z1 - b.az]] as const) {
    if (p === 0) { if (q < 0) return false; continue }
    const u = q / p; if (p < 0) { if (u > t1) return false; if (u > t0) t0 = u } else { if (u < t0) return false; if (u < t1) t1 = u }
  }
  return t0 <= t1
}
/** the distance from a street piece's centreline to a rectangle (0 when it crosses it) */
export function bandToRect(b: Band, r: Rect): number {
  if (segHitsRect(b, r)) return 0
  return Math.min(pointRect(b.ax, b.az, r), pointRect(b.bx, b.bz, r), segPoint(b, r.x0, r.z0), segPoint(b, r.x1, r.z0), segPoint(b, r.x0, r.z1), segPoint(b, r.x1, r.z1))
}
/** the rectangle stands clear of every street's ground, with `pad` metres to spare */
export function clearOfStreets(r: Rect, bands: readonly Band[], pad = 0.35): boolean {
  for (const b of bands) if (bandToRect(b, r) < b.r + pad) return false
  return true
}
/** how far into a street's ground this point stands (≤ 0: off every street) */
export function intoStreet(bands: readonly Band[], x: number, z: number): number {
  let best = -Infinity
  for (const b of bands) { const d = b.r - segPoint(b, x, z); if (d > best) best = d }
  return best
}
const shift = (r: Rect, dx: number, dz: number): Rect => ({x0: r.x0 + dx, x1: r.x1 + dx, z0: r.z0 + dz, z1: r.z1 + dz})
const overlaps = (a: Rect, b: Rect, pad: number) => a.x0 - pad < b.x1 && a.x1 + pad > b.x0 && a.z0 - pad < b.z1 && a.z1 + pad > b.z0
/** the way out of a lot through the point `at` on (or by) its edge: the outward normal of the nearest edge */
export function outward(lot: Rect, at: V): V {
  const d = [[Math.abs(at.x - lot.x0), -1, 0], [Math.abs(at.x - lot.x1), 1, 0], [Math.abs(at.z - lot.z0), 0, -1], [Math.abs(at.z - lot.z1), 0, 1]] as const
  let k = 0; for (let i = 1; i < 4; i++) if (d[i]![0] < d[k]![0]) k = i
  return {x: d[k]![1], z: d[k]![2]}
}

/** the bands bucketed in 8 m cells: a point asks its own cell, a rectangle the cells it (and the widest band) covers */
function gridOf(bands: readonly Band[]) {
  const C = 8, m = new Map<number, Band[]>(), key = (i: number, j: number) => i * 100_003 + j
  let maxR = 0
  for (const b of bands) {
    maxR = Math.max(maxR, b.r)
    for (let i = Math.floor((Math.min(b.ax, b.bx) - b.r) / C); i <= Math.floor((Math.max(b.ax, b.bx) + b.r) / C); i++)
      for (let j = Math.floor((Math.min(b.az, b.bz) - b.r) / C); j <= Math.floor((Math.max(b.az, b.bz) + b.r) / C); j++) { const k = key(i, j), l = m.get(k); if (l) l.push(b); else m.set(k, [b]) }
  }
  const none: Band[] = [], ring = new Map<number, Band[]>()
  return {
    /** the bands within about 16 m of a point (by its cell and the two rings round it), one list per cell, kept */
    around: (x: number, z: number) => {
      const i0 = Math.floor(x / C), j0 = Math.floor(z / C), k0 = key(i0, j0); let l = ring.get(k0); if (l) return l
      const seen = new Set<Band>(); for (let i = i0 - 2; i <= i0 + 2; i++) for (let j = j0 - 2; j <= j0 + 2; j++) for (const b of m.get(key(i, j)) ?? none) seen.add(b)
      l = [...seen]; ring.set(k0, l); return l
    },
    at: (x: number, z: number) => m.get(key(Math.floor(x / C), Math.floor(z / C))) ?? none,
    inRect: (r: Rect, pad: number) => {
      const out = new Set<Band>()
      for (let i = Math.floor((r.x0 - pad) / C); i <= Math.floor((r.x1 + pad) / C); i++) for (let j = Math.floor((r.z0 - pad) / C); j <= Math.floor((r.z1 + pad) / C); j++) for (const b of m.get(key(i, j)) ?? none) out.add(b)
      return [...out]
    },
  }
}

const OFFS = new Map<number, [number, number, number][]>()
/** the grid round a point, `step` metres a step, nearest first */
function offsets(reach: number, step: number) {
  let l = OFFS.get(reach * 16 + step); if (l) return l
  l = []
  for (let i = -reach; i <= reach; i += step) for (let j = -reach; j <= reach; j += step) { const a = Math.hypot(i, j); if (a <= reach) l.push([i, j, a]) }
  l.sort((p, q) => p[2] - q[2]); OFFS.set(reach * 16 + step, l); return l
}

export type Settled = {
  /** where the plan's own door now stands */ door: V
  /** the way it faces (unit) */ face: V
  /** the plan's lot where it now stands */ lot: Rect
  /** the walk from its door to the pavement, a line of points (null: the door is on the pavement already) */ walk: V[] | null
}

/**
 * Where a room's plan stands clear of the streets: its plan lot and plan door (plan coordinates), the real door the city
 * gave it (on the pavement), the lots already standing (other rooms) and the land it may not cover (the sea, the void).
 * Returns null when the plan stands clear where round 1 put it (its door on the real door).
 */
export function settleRoom(o: {lot: Rect; from: V; door: V; bands: readonly Band[]; others: readonly Rect[]; reach?: number; allowed?: (r: Rect) => boolean}): Settled | null {
  // a plan that stands clear where round 1 put it stays there
  const here = shift(o.lot, o.door.x - o.from.x, o.door.z - o.from.z)
  if (clearOfStreets(here, o.bands) && !o.others.some(q => overlaps(q, here, 1.2)) && (!o.allowed || o.allowed(here))) return null
  // near first, a metre a step; a plan too big for the blocks round its door looks further, two metres a step, and a
  // plan bigger than any block within that (Ussishkin's 40 m square, 21.12.2026) looks a few blocks further still
  return settleWithin(o, o.reach ?? 34, 1) ?? (o.reach ? null : settleWithin(o, 90, 2) ?? settleWithin(o, 160, 2))
}
function settleWithin(o: {lot: Rect; from: V; door: V; bands: readonly Band[]; others: readonly Rect[]; allowed?: (r: Rect) => boolean}, reach: number, step: number): Settled | null {
  const N = outward(o.lot, o.from)
  const at = (E: V) => shift(o.lot, E.x - o.from.x, E.z - o.from.z)
  const near = o.bands.filter(b => segPoint(b, o.door.x, o.door.z) < reach + b.r + Math.hypot(o.lot.x1 - o.lot.x0, o.lot.z1 - o.lot.z0) + 16)
  const grid = gridOf(near)
  const into = (x: number, z: number) => { let best = -Infinity; for (const b of grid.at(x, z)) { const d = b.r - segPoint(b, x, z); if (d > best) best = d } return best }
  // the street's ground rastered a metre a cell round the door, summed so a lot asks it in four reads (a cell counts as
  // street when its middle stands within a band's width and a cell's half diagonal more: never optimistic)
  const R = Math.ceil(reach + Math.max(o.lot.x1 - o.lot.x0, o.lot.z1 - o.lot.z0) + 18), n = 2 * R + 1, ox = Math.floor(o.door.x) - R, oz = Math.floor(o.door.z) - R
  const cellOn = new Uint8Array(n * n)
  for (const bd of near) { const r = bd.r + 1.06
    const a0 = Math.max(0, Math.floor(Math.min(bd.ax, bd.bx) - r - ox)), a1 = Math.min(n - 1, Math.ceil(Math.max(bd.ax, bd.bx) + r - ox))
    const b0 = Math.max(0, Math.floor(Math.min(bd.az, bd.bz) - r - oz)), b1 = Math.min(n - 1, Math.ceil(Math.max(bd.az, bd.bz) + r - oz))
    for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) if (!cellOn[b * n + a] && segPoint(bd, ox + a + 0.5, oz + b + 0.5) < r) cellOn[b * n + a] = 1 }
  const sat = new Int32Array((n + 1) * (n + 1))
  for (let b = 0; b < n; b++) { let row = 0
    for (let a = 0; a < n; a++) { row += cellOn[b * n + a]!; sat[(b + 1) * (n + 1) + a + 1] = sat[b * (n + 1) + a + 1]! + row } }
  const streetIn = (r: Rect) => {
    const a0 = Math.max(0, Math.floor(r.x0 - ox)), a1 = Math.min(n, Math.ceil(r.x1 - ox)), b0 = Math.max(0, Math.floor(r.z0 - oz)), b1 = Math.min(n, Math.ceil(r.z1 - oz))
    if (a0 !== Math.floor(r.x0 - ox) || b0 !== Math.floor(r.z0 - oz) || a1 !== Math.ceil(r.x1 - ox) || b1 !== Math.ceil(r.z1 - oz)) return true
    return sat[b1 * (n + 1) + a1]! - sat[b0 * (n + 1) + a1]! - sat[b1 * (n + 1) + a0]! + sat[b0 * (n + 1) + a0]! > 0
  }
  const fits = (r: Rect) => !streetIn(r) && !o.others.some(q => overlaps(q, r, 1.2)) && (!o.allowed || o.allowed(r))
  // the walk out of the door along its face to the first pavement it meets (≤ 14 m), over no other room: the face is one
  // of the plan's four ways, so a metre along it is the next cell of the grid, and each cell's walk is its neighbour's + 1
  const M = reach + 17, side = 2 * M + 1, memo = new Float32Array(side * side).fill(-1)
  const walkOut = (i: number, j: number): number => {
    if (Math.abs(i) >= M || Math.abs(j) >= M) return Infinity
    const k = (i + M) * side + j + M, m = memo[k]!; if (m >= 0) return m
    const x = o.door.x + i, z = o.door.z + j
    let t: number
    if (o.others.some(q => x > q.x0 - 0.4 && x < q.x1 + 0.4 && z > q.z0 - 0.4 && z < q.z1 + 0.4)) t = Infinity
    else if (into(x, z) > 0.5) t = 0
    else t = Math.abs(i) > reach + 16 || Math.abs(j) > reach + 16 ? Infinity : 1 + walkOut(i + N.x, j + N.z)
    memo[k] = t; return t
  }
  // or a step out of the door and then straight to the nearest pavement (a door that faces along its street), the
  // second leg crossing neither its own lot nor another room
  const bent = (E: V, lot: Rect): {walk: V[]; len: number} | null => {
    const S = {x: E.x + N.x * 1.5, z: E.z + N.z * 1.5}
    if (o.others.some(q => S.x > q.x0 - 0.4 && S.x < q.x1 + 0.4 && S.z > q.z0 - 0.4 && S.z < q.z1 + 0.4)) return null
    let P: V | null = null, leg = Infinity
    for (const b of grid.around(S.x, S.z)) {
      const dx = b.bx - b.ax, dz = b.bz - b.az, L2 = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((S.x - b.ax) * dx + (S.z - b.az) * dz) / L2))
      const qx = b.ax + dx * u, qz = b.az + dz * u, dd = Math.hypot(qx - S.x, qz - S.z), l = dd - (b.r - 0.8)
      if (l < leg && dd > 0) { leg = Math.max(0, l); P = {x: S.x + (qx - S.x) * leg / dd, z: S.z + (qz - S.z) * leg / dd} }
    }
    if (!P || leg > 14) return null
    const seg = {ax: S.x, az: S.z, bx: P.x, bz: P.z, r: 0}, inner = {x0: lot.x0 + 0.3, x1: lot.x1 - 0.3, z0: lot.z0 + 0.3, z1: lot.z1 - 0.3}
    if (segHitsRect(seg, inner) || o.others.some(q => segHitsRect(seg, q))) return null
    return {walk: [E, S, P], len: 1.5 + leg + 1}
  }
  let best: {E: V; walk: V[] | null; s: number} | null = null
  // nearest first: once the distance alone costs more than the best found, nothing further can win
  for (const [i, j, away] of offsets(reach, step)) {
    if (best && away * 0.3 >= best.s) break
    const E = {x: o.door.x + i, z: o.door.z + j}, t = walkOut(i, j)
    if (t <= 14) {
      const s = t + away * 0.3
      if (best && s >= best.s) continue
      const lot = at(E); if (!fits(lot)) continue
      best = {E, s, walk: t > 0.1 ? [E, {x: E.x + N.x * (t + 0.6), z: E.z + N.z * (t + 0.6)}] : null}
    } else {
      if (best && away * 0.3 + 2.5 >= best.s) continue
      const lot = at(E); if (!fits(lot)) continue
      const b = bent(E, lot); if (!b) continue
      const s = b.len + away * 0.3
      if (!best || s < best.s) best = {E, s, walk: b.walk}
    }
  }
  if (!best) return null
  return {door: best.E, face: N, lot: at(best.E), walk: best.walk}
}

/** the inside of a rectangle along a segment a→b, as the part [t0, t1] of it, or null when it misses (Liang–Barsky) */
function clipT(ax: number, az: number, bx: number, bz: number, r: Rect): [number, number] | null {
  let t0 = 0, t1 = 1; const dx = bx - ax, dz = bz - az
  for (const [p, q] of [[-dx, ax - r.x0], [dx, r.x1 - ax], [-dz, az - r.z0], [dz, r.z1 - az]] as const) {
    if (p === 0) { if (q < 0) return null; continue }
    const u = q / p; if (p < 0) { if (u > t1) return null; if (u > t0) t0 = u } else { if (u < t0) return null; if (u < t1) t1 = u }
  }
  return t0 < t1 ? [t0, t1] : null
}
/**
 * The streets with what runs through a rectangle taken out (the ground's own walls and bowl: owner's report, 19.12.2026,
 * "HaTehiya Street, tidy it, Bloomfield from outside" — the made-up bowl is larger than the real stadium and the streets
 * behind it ran straight through its stands, cars and all). A street cut in two keeps both ends; a stub under `min`
 * metres goes; `front`: the +z side is the gate's, where the street in front of it stays whole. Pure.
 */
export function cutStreets<S extends {p: V[]; road?: number; walk?: number}>(streets: readonly S[], r0: Rect, min = 8, front = false): S[] {
  const out: S[] = []
  const keep = (s: S, p: V[]) => { let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i]!.x - p[i - 1]!.x, p[i]!.z - p[i - 1]!.z); if (p.length > 1 && L >= min) out.push({...s, p}) }
  for (const s of streets) {
    // a street stops short of the wall by its own half width (its kerb and pavement end at the wall, not inside it)
    const w = (s.road ?? 0) / 2 + (s.walk ?? 0), r = {x0: r0.x0 - w, x1: r0.x1 + w, z0: r0.z0 - w, z1: front ? r0.z1 : r0.z1 + w}
    let cur: V[] = [], cut = false
    for (let i = 0; i + 1 < s.p.length; i++) {
      const a = s.p[i]!, b = s.p[i + 1]!, c = clipT(a.x, a.z, b.x, b.z, r)
      if (!cur.length && !(c && c[0] === 0)) cur.push(a)
      if (!c) { cur.push(b); continue }
      cut = true
      const at = (t: number) => ({x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t})
      if (c[0] > 0) cur.push(at(c[0]))
      keep(s, cur); cur = []
      if (c[1] < 1) cur.push(at(c[1]), b)
    }
    if (!cut) out.push(s); else keep(s, cur)
  }
  return out
}
