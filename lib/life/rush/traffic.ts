/**
 * LIFE · the traffic. A street's cars drive the way cars do: each keeps its distance from the one in front, slows for a bend,
 * brakes for whoever stands in the road, waits at a corner for the one that is crossing, and at the end of its street turns
 * into the next one instead of vanishing. Pure, no picture in it: the renderer reads where a car is (`carAt`), how hard it
 * brakes (`brake`) and how it leans (`lean`).
 *
 * A car's place is still one number along a line, `p0 + v * (t - held)`: a car that goes slower than its own pace is one that
 * "waits" a part of every second. So a street nobody is near costs nothing and stands still in step.
 */
import {carAt, lane, laneAt, wrap, type Car, type Lane} from './level'

/** metres round him in which the cars are driven; past it each keeps its own pace */
export const DRIVEN = 170
/** pull away, brake comfortably, brake hard (m/s²) */
const PULL = 1.7, EASE = 2.4, HARD = 7
/** metres left to the bumper of the car in front when both stand, and the seconds he keeps behind it on the move */
const GAP = 2.2, HEADWAY = 1.1
/** how far ahead a driver looks along his own way (metres) */
const LOOK = [2.5, 5, 7.5, 10.5, 14, 18, 23, 29] as const
/** a car held up this long by one that is itself waiting creeps through (s): two never wait for each other for ever */
const PATIENCE = 3.5

/** the last metres of a street, which its corner line shares with it: where the turn is chosen, in time to slow for it */
const TAIL = 24

const totalOf = (l: Lane) => l.cum[l.cum.length - 1]!
/** metres from the start of its line */
export const alongOf = (c: Car, t: number) => wrap(c.p0 + c.v * (t - (c.held ?? 0)), 0, totalOf(c.path!))
const turnOf = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))

/** the pace each corner of a line is taken at (m/s; Infinity where it runs straight) */
const BENDS = new WeakMap<Lane, number[]>()
export function bendsOf(l: Lane): number[] {
  let b = BENDS.get(l); if (b) return b
  b = l.pts.map((p, i) => {
    if (!i || i === l.pts.length - 1) return Infinity
    const a = l.pts[i - 1]!, c = l.pts[i + 1]!, turn = turnOf(Math.atan2(p[0] - a[0], p[1] - a[1]), Math.atan2(c[0] - p[0], c[1] - p[1]))
    // the radius a car draws through two pieces of a line, and a side pull nobody in it would mind
    const r = Math.min(l.cum[i]! - l.cum[i - 1]!, l.cum[i + 1]! - l.cum[i]!, 9) / Math.max(0.02, 2 * Math.tan(Math.min(1.5, turn / 2)))
    return turn < 0.12 ? Infinity : Math.max(1.8, Math.sqrt(2.6 * r))
  })
  BENDS.set(l, b); return b
}

/** the line out of one street into another: its last metres, the corner as an arc, and the rest of the next street */
export function turnInto(from: Lane, to: Lane, join: number): Lane | null {
  const end = totalOf(from), tail = Math.min(TAIL, end), A = laneAt(from, end - 0.5), a = laneAt(from, Math.max(0, end - 4)), into = join + 4
  if (into > totalOf(to) - 12) return null
  const b = laneAt(to, into), reach = Math.hypot(b.x - a.x, b.z - a.z) * 0.5
  const pts: [number, number][] = []
  for (let d = end - tail; d < end - 4.2; d += 2) { const p = laneAt(from, d); pts.push([p.x, p.z]) }
  const ax = a.x - Math.sin(A.head) * reach, az = a.z - Math.cos(A.head) * reach, bx = b.x + Math.sin(b.head) * reach, bz = b.z + Math.cos(b.head) * reach
  for (let i = 0; i <= 8; i++) { const k = i / 8, u = 1 - k
    pts.push([u * u * u * a.x + 3 * u * u * k * ax + 3 * u * k * k * bx + k * k * k * b.x, u * u * u * a.z + 3 * u * u * k * az + 3 * u * k * k * bz + k * k * k * b.z]) }
  for (let i = 0; i < to.pts.length; i++) if (to.cum[i]! > into + 1.5) pts.push([to.pts[i]![0], to.pts[i]![1]])
  return lane(pts)
}

/** where he is and the way he faces (0 toward +z) */
export type Him = {x: number; z: number; heading?: number}
type Way = {to: Lane; join: number; pace: number}
type Roads = {lanes: Lane[]; pace: Map<Lane, number>; ways: Map<Lane, Way[]>; turns: Map<string, Lane | null>; base: WeakMap<Lane, Lane>; id: Map<Lane, number>; /** how many cars each street began with and has now, and where each car lives */ first: Map<Lane, number>; now: Map<Lane, number>; home: Map<Car, {path: Lane; v: number; p0: number}>}
const ROADS = new WeakMap<readonly Car[], Roads>()
function roadsOf(cars: readonly Car[]): Roads {
  let r = ROADS.get(cars); if (r) return r
  const pace = new Map<Lane, number>(); for (const c of cars) if (c.path && !pace.has(c.path)) pace.set(c.path, c.v)
  const lanes = [...pace.keys()]
  const first = new Map<Lane, number>(), home = new Map<Car, {path: Lane; v: number; p0: number}>()
  for (const c of cars) if (c.path) { first.set(c.path, (first.get(c.path) ?? 0) + 1); home.set(c, {path: c.path, v: c.v, p0: c.p0}) }
  r = {first, now: new Map(first), home, lanes, pace, ways: new Map(), turns: new Map(), base: new WeakMap(), id: new Map(lanes.map((l, i) => [l, i]))}
  ROADS.set(cars, r); return r
}
/** the streets a car at the end of this one can go on into, straight on first */
function waysFrom(r: Roads, l: Lane): Way[] {
  let w = r.ways.get(l); if (w) return w
  // (a street that stops short of the next one is let reach a little farther)
  w = waysIn(r, l, 20); if (!w.length) w = waysIn(r, l, 45)
  r.ways.set(l, w); return w
}
function waysIn(r: Roads, l: Lane, reach: number): Way[] {
  let w: Way[]
  const e = laneAt(l, totalOf(l)); w = []
  for (const to of r.lanes) {
    if (to === l) continue
    // where it passes nearest, a corner of it or anywhere along a piece (a side street meets a long one in its middle)
    let join = -1, bd = reach
    for (let i = 0; i < to.pts.length - 1; i++) { const a = to.pts[i]!, b = to.pts[i + 1]!, dx = b[0] - a[0], dz = b[1] - a[1], q = dx * dx + dz * dz || 1
      const k = Math.max(0, Math.min(1, ((e.x - a[0]) * dx + (e.z - a[1]) * dz) / q)), d = Math.hypot(a[0] + dx * k - e.x, a[1] + dz * k - e.z)
      if (d < bd - 0.01) { bd = d; join = to.cum[i]! + (to.cum[i + 1]! - to.cum[i]!) * k } }
    if (join < 0) continue
    const turn = turnOf(laneAt(to, join + 4).head, e.head)
    // (a turn right round is only for a street that leads nowhere else)
    if (totalOf(to) - join > 18) w.push({to, join, pace: r.pace.get(to)! * (turn > 2.5 ? -1 : 1)})
  }
  const on = w.filter(x => x.pace > 0); w = (on.length ? on : w).map(x => ({...x, pace: Math.abs(x.pace)}))
  return w
}

type Seen = {c: Car; i: number; x: number; z: number; hx: number; hz: number; u: number}
const near: Seen[] = []

/**
 * One step of the street's traffic round him. Only the cars in reach are driven; the hard rule that no car goes through a
 * body stays where it was (`sim.ts`), this one makes them stop like cars before it is needed.
 */
export function driveTraffic(cars: readonly Car[], t: number, dt: number, him: Him): void {
  near.length = 0; const r = roadsOf(cars)
  for (let i = 0; i < cars.length; i++) {
    const c = cars[i]!; if (!c.path || !(c.v > 0)) continue
    const p = carAt(c, t), dx = p.x - him.x, dz = p.z - him.z
    if (dx * dx + dz * dz > DRIVEN * DRIVEN) { if (c.now !== undefined) { c.now = undefined; c.brake = 0; c.wait = 0 } corner(r, c, t, c.v); goHome(r, c, t, p.x, p.z, him); continue }
    if (goHome(r, c, t, p.x, p.z, him)) continue
    near.push({c, i, x: p.x, z: p.z, hx: -Math.sin(p.head ?? 0), hz: -Math.cos(p.head ?? 0), u: c.now ?? c.v})
  }
  if (!near.length) return
  for (const s of near) {
    const c = s.c, l = c.path!, end = totalOf(l), d = alongOf(c, t), u = s.u
    // the corners ahead: slow enough by the time he is in them
    let want = c.v
    { const b = bendsOf(l); for (let i = 1; i < b.length; i++) { const g = l.cum[i]! - d; if (g < -3) continue; if (g > 34) break; if (b[i]! < Infinity) want = Math.min(want, Math.sqrt(b[i]! * b[i]! + 2 * EASE * Math.max(0, g - 1.5))) } }
    // whoever is on his way: the nearest thing standing or slower on the line he is about to drive
    let gap = Infinity, lead = 0, crossing = false
    for (const a of LOOK) {
      if (a > 6 + u * 3.2) break
      if (d + a > end) break
      const q = laneAt(l, d + a)
      if (Math.hypot(him.x - q.x, him.z - q.z) < c.wid / 2 + 1.05 && a > 1) { gap = a - 1.4; lead = 0; break }
      let hit: Seen | null = null
      for (const o of near) {
        if (o === s) continue
        const same = o.hx * s.hx + o.hz * s.hz
        if (same < -0.55) continue // the other way, in its own lane
        if ((o.x - s.x) * s.hx + (o.z - s.z) * s.hz < 0.6) continue // behind or beside him
        const w = same > 0.7 ? 1.5 : 2.3
        if (Math.abs(o.x - q.x) > w || Math.abs(o.z - q.z) > w) continue
        // two that cross each other: the lower number goes first, and nobody waits for ever for one that waits too
        if (same <= 0.7 && (s.i < o.i && o.u < 0.6 || (c.wait ?? 0) > PATIENCE && o.u < 0.6)) continue
        hit = o; crossing = same <= 0.7; break
      }
      if (hit) { gap = a - (hit.c.len + c.len) / 2 * 0.72; lead = crossing ? 0 : hit.u; break }
    }
    // the driver's own law (intelligent driver model): free road, closing speed, the distance he wants
    const free = 1 - Math.pow(u / Math.max(0.3, want), 4)
    const keep = GAP + Math.max(0, u * HEADWAY + u * (u - lead) / (2 * Math.sqrt(PULL * EASE)))
    const k = gap < Infinity ? keep / Math.max(0.35, gap) : 0
    const acc = Math.max(-HARD, Math.min(PULL, PULL * (free - k * k)))
    const next = gap < 0.6 ? Math.max(0, u - HARD * dt) : Math.max(0, Math.min(c.v, u + acc * dt))
    c.wait = crossing && next < 0.4 ? (c.wait ?? 0) + dt : 0
    // the lamps say what the foot does, and do not flicker with every breath of it
    const foot = acc < -0.7 || next < 0.25 ? 1 : 0; c.brake = (c.brake ?? 0) + (foot - (c.brake ?? 0)) * Math.min(1, dt * 12)
    c.lean = (c.lean ?? 0) + (Math.max(-1, Math.min(1, -(next - u) / Math.max(dt, 1e-4) / 5)) - (c.lean ?? 0)) * Math.min(1, dt * 5)
    c.now = next; c.held = (c.held ?? 0) + dt * (1 - next / c.v)
    // the end of the street is a corner, not the end of the car
    corner(r, c, t, next)
  }
}
function corner(r: Roads, c: Car, t: number, u: number) {
  const l = c.path!, end = totalOf(l), d = alongOf(c, t)
  if (d > end - TAIL + 3) { if (!c.turned) { c.turned = true; goOn(r, c, l, d, t, u) } } else c.turned = false
}

/** where he cannot see a car come or go: far down the street, or well behind his back */
const unseen = (x: number, z: number, him: Him) => {
  const dx = x - him.x, dz = z - him.z, d = Math.hypot(dx, dz)
  return d > 135 || d > 50 && him.heading !== undefined && (dx * Math.sin(him.heading) + dz * Math.cos(him.heading)) / d < -0.35
}
/** out of his sight a car that wandered goes back to its own street, so no street fills up and none is left empty */
function goHome(r: Roads, c: Car, t: number, x: number, z: number, him: Him) {
  const h = r.home.get(c); if (!h || h.path === c.path || !unseen(x, z, him)) return false
  const end = totalOf(h.path), from = ((c.turns ?? 0) * 17 + c.colour * 5) % 12
  for (let k = 0; k < 12; k++) {
    const d = (from + k) % 12 / 12 * (end - TAIL), p = laneAt(h.path, d); if (!unseen(p.x, p.z, him)) continue
    if (near.some(o => Math.abs(o.x - p.x) < 9 && Math.abs(o.z - p.z) < 9)) continue
    move(r, r.base.get(c.path!) ?? c.path!, h.path); c.path = h.path; c.v = h.v; c.p0 = d - h.v * t; c.held = 0; c.turned = false; c.now = undefined; return true
  }
  return false
}
const move = (r: Roads, a: Lane, b: Lane) => { r.now.set(a, (r.now.get(a) ?? 1) - 1); r.now.set(b, (r.now.get(b) ?? 0) + 1) }

function goOn(r: Roads, c: Car, l: Lane, d: number, t: number, u: number) {
  const from = r.base.get(l) ?? l, ways = waysFrom(r, from); if (!ways.length) return
  const n = (c.turns ?? 0) + 1; c.turns = n
  // round its own streets again (a car belongs somewhere: it does its round and comes back), into the emptier of two;
  // between equals, each its own habit
  const own = r.home.get(c), hm = own ? laneAt(own.path, totalOf(own.path) / 2) : null
  const off = (w: Way) => { if (!hm || w.to === own!.path) return 0; const e = laneAt(w.to, totalOf(w.to)); return Math.hypot(e.x - hm.x, e.z - hm.z) / 90 }
  const full = (w: Way) => (r.now.get(w.to) ?? 0) / Math.max(1, r.first.get(w.to) ?? 1) + off(w), habit = (w: Way) => ((r.id.get(w.to) ?? 0) * 7 + n * 5 + c.colour * 3) % 11
  const order = ways.length > 1 ? [...ways].sort((a, b) => full(a) - full(b) || habit(a) - habit(b)) : ways
  let to: Lane | null = null, way = order[0]!
  for (let k = 0; k < order.length && !to; k++) {
    way = order[k]!
    const key = `${r.id.get(from)}:${r.id.get(way.to)}`, made = r.turns.get(key)
    if (made !== undefined) { to = made; continue }
    to = turnInto(from, way.to, way.join); r.turns.set(key, to); if (to) r.base.set(to, way.to)
  }
  if (!to) return
  // the same place on the new line: both share the street's last metres
  const left = totalOf(l) - d, at = Math.max(0, Math.min(TAIL, totalOf(from)) - left)
  move(r, from, way.to); c.path = to; c.v = way.pace; c.now = Math.min(u, way.pace); c.held = 0; c.p0 = at - c.v * t; c.turned = false
}
