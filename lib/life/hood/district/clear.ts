import type {District} from './build'
import {isGroundLot} from './groundPlot'
import {onRoad} from './footprints'

/**
 * LIFE · nothing stands in a wall (owner, 23.12.2026: a parked car stood half inside a house). A thing's own footprint,
 * at its real size and turn, against the outline of every house of the real district and against what already stands
 * there: pure, so the street is laid by it and the whole city is checked by it (tests/life-street-clear.test.ts).
 */
type V = {x: number; z: number}
/** a footprint on the ground: its middle, half its width and half its length, its turn (length along z at 0) */
export type Foot = V & {hw: number; hl: number; ry: number}
type Rect = {x0: number; x1: number; z0: number; z1: number}
/** his own house, laid round the flat behind its door: its front stands a hand's breadth outside the flat's wall */
export const HOME_SET = 0.22
export type HomeAt = {wallX: number; doorZ: number; x0: number; z0: number; z1: number}
export const homeAt = (h: {wallX: number; door: {z: number}; rooms: {living: Rect; room: Rect; kitchen: Rect}} | null | undefined): HomeAt | undefined => h ? {wallX: h.wallX, doorZ: h.door.z, x0: h.rooms.living.x0, z0: h.rooms.room.z0 - 0.6, z1: h.rooms.kitchen.z1 + 0.6} : undefined
/** every outline a thing must stay out of: the city's houses, the plots the played rooms stand on, and his own house */
export function wallsOf(d: District, lots: readonly Rect[], home?: HomeAt): {p: V[]}[] {
  const box = (x0: number, x1: number, z0: number, z1: number) => ({p: [{x: x0, z: z0}, {x: x1, z: z0}, {x: x1, z: z1}, {x: x0, z: z1}]})
  // the ground's plot is its whole forecourt, where the police vans stand: its wall is the ground's own outline
  const g = d.groundShape, ground = (l: Rect) => !!g?.length && (l.x1 - l.x0 > 100 || isGroundLot(l))
  return [...d.buildings, ...(g?.length ? [{p: g}] : []), ...lots.filter(l => !ground(l)).map(l => box(l.x0, l.x1, l.z0, l.z1)), ...(home ? [box(home.x0 - 0.5, home.wallX + HOME_SET, home.z0, home.z1)] : [])]
}
const CELL = 12, GRIDS = new WeakMap<object, Map<string, {p: V[]}[]>>()

function near(list: readonly {p: V[]}[], x: number, z: number, r: number): Set<{p: V[]}> {
  let g = GRIDS.get(list)
  if (!g) {
    g = new Map()
    for (const b of list) {
      const xs = b.p.map(q => q.x), zs = b.p.map(q => q.z)
      for (let i = Math.floor(Math.min(...xs) / CELL); i <= Math.floor(Math.max(...xs) / CELL); i++) for (let j = Math.floor(Math.min(...zs) / CELL); j <= Math.floor(Math.max(...zs) / CELL); j++) { const k = i + ':' + j, c = g.get(k); if (c) c.push(b); else g.set(k, [b]) }
    }
    GRIDS.set(list, g)
  }
  const out = new Set<{p: V[]}>()
  for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) for (const b of g.get(i + ':' + j) ?? []) out.add(b)
  return out
}
export function corners(f: Foot, pad = 0): V[] {
  const c = Math.cos(f.ry), s = Math.sin(f.ry), w = f.hw + pad, l = f.hl + pad
  return ([[-w, -l], [w, -l], [w, l], [-w, l]] as const).map(([u, v]) => ({x: f.x + u * c + v * s, z: f.z - u * s + v * c}))
}
const inside = (p: readonly V[], q: V) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i]!, b = p[j]!; if (a.z > q.z !== b.z > q.z && q.x < (b.x - a.x) * (q.z - a.z) / (b.z - a.z) + a.x) c = !c } return c }
const side = (a: V, b: V, q: V) => (b.x - a.x) * (q.z - a.z) - (b.z - a.z) * (q.x - a.x)
const cross = (a: V, b: V, c: V, d: V) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0
export function overlap(a: readonly V[], b: readonly V[]): boolean {
  if (inside(b, a[0]!) || inside(a, b[0]!)) return true
  for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) if (cross(a[i]!, a[(i + 1) % a.length]!, b[j]!, b[(j + 1) % b.length]!)) return true
  return false
}
/** does this footprint reach into a house? `pad` is the air it wants round it (a car: a hand's breadth) */
export function inWall(houses: readonly {p: V[]}[], f: Foot, pad = 0): boolean {
  const me = corners(f, pad)
  for (const b of near(houses, f.x, f.z, Math.hypot(f.hw, f.hl) + pad)) if (overlap(me, b.p)) return true
  return false
}
/** the nearest place, a step or two off, where it stands clear; null when there is none and it should not stand at all */
export function stepClear(f: Foot, ok: (f: Foot) => boolean, reach = 1.2): Foot | null {
  if (ok(f)) return f
  for (let r = 0.15; r <= reach + 1e-6; r += 0.15) for (let k = 0; k < 12; k++) { const a = f.ry + k * Math.PI / 6, g = {...f, x: f.x + Math.sin(a) * r, z: f.z + Math.cos(a) * r}; if (ok(g)) return g }
  return null
}

/** where the family's car waits: at the kerb of the road nearest his own door, along it, whole on the road and clear of
 *  every house, door and corner. The straight street the game began with gave it a bay that the real district built over */
export function doorBay(d: District, walls: readonly {p: V[]}[], door: V, taken: (f: Foot) => boolean = () => false): Foot | null {
  const hw = 0.92, hl = 2.35; let best: Foot | null = null, bd = Infinity
  for (const s of d.streets) {
    if (s.road < 5) continue
    const off = s.road / 2 - hw - 0.12
    for (let i = 0; i + 1 < s.p.length; i++) {
      const a = s.p[i]!, b = s.p[i + 1]!, L = Math.hypot(b.x - a.x, b.z - a.z); if (L < 1) continue
      const dx = (b.x - a.x) / L, dz = (b.z - a.z) / L
      for (let t = 0.5; t < L; t += 1) for (const sd of [1, -1]) {
        // keeping right, a car at the right-hand kerb faces along the street
        const f = {x: a.x + dx * t - dz * off * sd, z: a.z + dz * t + dx * off * sd, hw, hl, ry: Math.atan2(dx * sd, dz * sd)}, m = Math.hypot(f.x - door.x, f.z - door.z)
        if (m >= bd || m < 3.4 || inWall(walls, f, 0.3) || !corners(f).every(q => onRoad(d, q.x, q.z, 0)) || taken(f)) continue
        if (d.streets.some(o => o !== s && o.road > 0 && crosses(o, f))) continue
        if (d.rooms.some(r => Math.hypot(r.door.x - f.x, r.door.z - f.z) < 3.2) || d.signals.some(q => Math.hypot(q.x - f.x, q.z - f.z) < 9)) continue
        best = f; bd = m
      }
    }
  }
  return best
}
const crosses = (o: {p: V[]; road: number}, f: Foot) => { const me = corners(f, o.road / 2 + 0.3); for (let i = 0; i + 1 < o.p.length; i++) { const a = o.p[i]!, b = o.p[i + 1]!; if (inside(me, a) || inside(me, b) || me.some((q, k) => cross(q, me[(k + 1) % 4]!, a, b))) return true } return false }

/** the street being laid: what already stands on it, so the next thing finds a place of its own */
export type Laid = {
  /** the list, each on a place of its own: clear of the houses, of the road and of what stands; one with no place near is left out */
  settle<P extends V & {ry?: number}>(list: readonly P[], hw: number, hl: number, o?: {turn?: number; pad?: number; reach?: number; road?: boolean}): P[]
  taken(f: Foot, pad?: number): boolean
  add(f: Foot): void
}
export function layStreet(d: District, walls: readonly {p: V[]}[]): Laid {
  const grid = new Map<string, Foot[]>(), key = (x: number, z: number) => Math.floor(x / 6) + ':' + Math.floor(z / 6)
  const add = (f: Foot) => { const k = key(f.x, f.z), c = grid.get(k); if (c) c.push(f); else grid.set(k, [f]) }
  const taken = (f: Foot, pad = 0) => { const me = corners(f, pad)
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of grid.get(key(f.x + i * 6, f.z + j * 6)) ?? []) if (Math.hypot(o.x - f.x, o.z - f.z) < Math.hypot(o.hw, o.hl) + Math.hypot(f.hw, f.hl) + pad && overlap(me, corners(o))) return true
    return false }
  return {add, taken, settle(list, hw, hl, o = {}) {
    const pad = o.pad ?? 0.04, turn = o.turn ?? 0, out: typeof list[number][] = []
    for (const p of list) {
      const f = stepClear({x: p.x, z: p.z, hw, hl, ry: (p.ry ?? 0) + turn}, q => !inWall(walls, q, pad) && !taken(q, 0.02) && (o.road || corners(q).every(c => !onRoad(d, c.x, c.z, 0))), o.reach ?? 1.5)
      if (!f) continue
      add(f); out.push({...p, x: f.x, z: f.z})
    }
    return out
  }}
}
