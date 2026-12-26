/**
 * LIFE · the hood — THE BUS (owner, 17.12.2026: "I love the idea of public transport"; "a short ride in the game"). The
 * line and its real stops come from the district (`build.ts → bus`). Pure: where the bus is at a distance along its line,
 * where a stop's shelter stands, which stop he is at, and where a ride from it goes.
 */
import type {District} from './build'

type V = {x: number; z: number}
export type BusLine = NonNullable<District['bus']>

/** how far the shelter stands from the line (the kerb on the right of the way) and how fast the ride runs. The ride is a
 *  short match cut, not a journey (owner, 20.12.2026: "cut walks and rides significantly"): four to nine seconds of the
 *  bus over the real line, whatever the distance */
export const BUS = {shelter: 6.5, lane: 2.2, /** metres a second on the open road: a bus in a street, so the fronts can be looked at (owner, 26.12.2026) */ speed: 15, /** seconds to pull out, and to pull in */ ramp: 3, /** a long way shows this much of its start and as much of its end; the middle passes behind one soft dark breath */ leg: 130, dark: 0.6, minRide: 5, maxRide: 21, reach: 3.4} as const

export function cumOf(line: V[]): number[] { const c = [0]; for (let i = 1; i < line.length; i++) c.push(c[i - 1]! + Math.hypot(line[i]!.x - line[i - 1]!.x, line[i]!.z - line[i - 1]!.z)); return c }

/** the point at distance u along the line, and the way the road runs there (radians, atan2(dx, dz)) */
export function busAt(line: V[], cum: number[], u: number): {x: number; z: number; ry: number} {
  const total = cum[cum.length - 1] ?? 0, v = Math.max(0, Math.min(total, u))
  let i = 1; while (i < line.length - 1 && cum[i]! < v) i++
  const a = line[i - 1]!, c = line[i]!, k = (v - cum[i - 1]!) / ((cum[i]! - cum[i - 1]!) || 1)
  return {x: a.x + (c.x - a.x) * k, z: a.z + (c.z - a.z) * k, ry: Math.atan2(c.x - a.x, c.z - a.z)}
}

/** a point `off` metres to the side of the way at u (positive: the side of the normal (cos ry, −sin ry), the left of the
 *  way as the game's x and z run; a shelter takes the real pole's side through shelterOf) */
export function beside(line: V[], cum: number[], u: number, off: number): V & {ry: number} {
  const p = busAt(line, cum, u), nx = Math.cos(p.ry), nz = -Math.sin(p.ry)
  return {x: p.x + nx * off, z: p.z + nz * off, ry: p.ry}
}

/** the roads a bus can take, ready to be asked (one reading per net) */
type Roads = {pts: V[]; to: {i: number; w: number}[][]}
const read = new WeakMap<object, Roads>()
function roadsOf(net: NonNullable<BusLine['net']>): Roads {
  let r = read.get(net); if (r) return r
  const pts: V[] = []; for (let i = 0; i < net.p.length; i += 2) pts.push({x: net.p[i]!, z: net.p[i + 1]!})
  const to: Roads['to'] = pts.map(() => []); for (let k = 0; k < net.e.length; k += 2) { const a = net.e[k]!, b = net.e[k + 1]!, w = Math.hypot(pts[a]!.x - pts[b]!.x, pts[a]!.z - pts[b]!.z); to[a]!.push({i: b, w}); to[b]!.push({i: a, w}) }
  r = {pts, to}; read.set(net, r); return r
}

/** the road at stop i, `du` metres along it, and the way it runs there */
export function wayAt(bus: BusLine, cum: number[], i: number, du = 0): V & {ry: number} {
  const s = bus.stops[i]!
  if (s.d !== undefined || s.n === undefined || !bus.net) return busAt(bus.line, cum, (s.d ?? 0) + du)
  const {pts, to} = roadsOf(bus.net), p = pts[s.n]!, by = [...to[s.n]!].sort((a, b) => b.w - a.w), a = pts[by[0]!.i]!, w = by[0]!.w || 1, ux = (a.x - p.x) / w, uz = (a.z - p.z) / w
  // the other way along the road is the piece of it that goes on most nearly straight behind him
  const back = by.slice(1).map(q => ({x: (pts[q.i]!.x - p.x) / (q.w || 1), z: (pts[q.i]!.z - p.z) / (q.w || 1)})).sort((m, n) => (m.x * ux + m.z * uz) - (n.x * ux + n.z * uz))[0] ?? {x: -ux, z: -uz}
  return du >= 0 ? {x: p.x + ux * du, z: p.z + uz * du, ry: Math.atan2(ux, uz)} : {x: p.x - back.x * du, z: p.z - back.z * du, ry: Math.atan2(-back.x, -back.z)}
}

/** the stops of the line from home to the ground, the one the street's own bus runs up and down */
export const lineStops = (bus: BusLine) => bus.stops.filter((s): s is typeof s & {d: number} => s.d !== undefined)

/** the road a ride from stop i to stop j takes: the shortest over the map's roads, from the one to the other */
export function lineOf(bus: BusLine, i: number, j: number): {line: V[]; cum: number[]} {
  const from = bus.stops[i]!, to = bus.stops[j]!, done = (line: V[]) => ({line, cum: cumOf(line)})
  if (bus.net && from.n !== undefined && to.n !== undefined) {
    const {pts, to: next} = roadsOf(bus.net), best = new Float64Array(pts.length).fill(Infinity), prev = new Int32Array(pts.length).fill(-1), shut = new Uint8Array(pts.length), open = new Set([from.n]); best[from.n] = 0
    while (open.size) { let u = -1; for (const k of open) if (u < 0 || best[k]! < best[u]!) u = k
      if (u === to.n) { const line: V[] = []; for (let k = u; k >= 0; k = prev[k]!) line.unshift(pts[k]!); if (line.length > 1) return done(line); break }
      open.delete(u); shut[u] = 1; for (const e of next[u]!) if (!shut[e.i] && best[u]! + e.w < best[e.i]!) { best[e.i] = best[u]! + e.w; prev[e.i] = u; open.add(e.i) } }
  }
  // a line with no net under it: the piece of the line between the two
  const cum = cumOf(bus.line), a = from.d ?? 0, b = to.d ?? 0, lo = Math.min(a, b), hi = Math.max(a, b)
  const cut = [busAt(bus.line, cum, lo), ...bus.line.filter((_, k) => cum[k]! > lo && cum[k]! < hi), busAt(bus.line, cum, hi)].map(({x, z}) => ({x, z}))
  return done(a <= b ? cut : cut.reverse())
}

/** the stops a ride passes, each at its share of the way (0 where he got on, 1 where he gets off) */
export function passed(bus: BusLine, i: number, j: number, way: {line: V[]; cum: number[]}): {i: number; k: number}[] {
  const all = way.cum[way.cum.length - 1] || 1, out: {i: number; k: number}[] = []
  bus.stops.forEach((s, n) => { if (n === i || n === j) return; const p = s.n !== undefined && bus.net ? roadsOf(bus.net).pts[s.n]! : s.at
    const k = way.line.findIndex(q => Math.hypot(q.x - p.x, q.z - p.z) < 1.5); if (k > 0) out.push({i: n, k: way.cum[k]! / all}) })
  return [{i, k: 0}, ...out.sort((a, b) => a.k - b.k), {i: j, k: 1}]
}

/** where stop i's shelter stands: the place the city set for it (the real pole's side, on the pavement: placeShelters),
 *  or, on a line no city has placed, BUS.shelter to the side of the way */
export function shelterOf(bus: BusLine, cum: number[], i: number): V & {ry: number} {
  const s = bus.shelters?.[i]; if (s) return s
  const p = wayAt(bus, cum, i); return {x: p.x + Math.cos(p.ry) * BUS.shelter, z: p.z - Math.sin(p.ry) * BUS.shelter, ry: p.ry}
}

/** the stop he is standing at (its index), or null */
export function stopNear(bus: BusLine, cum: number[], x: number, z: number): number | null {
  for (let i = 0; i < bus.stops.length; i++) { const s = shelterOf(bus, cum, i); if (Math.hypot(s.x - x, s.z - z) < BUS.reach) return i }
  return null
}

/** how long a ride over that much road lasts */
const seen = (metres: number) => Math.min(metres, BUS.leg * 2)
const lasts = (metres: number) => Math.max(BUS.minRide, Math.min(BUS.maxRide, seen(metres) / BUS.speed + BUS.ramp))

/**
 * Where the bus is `t` seconds into a ride over `total` metres of road (owner, 26.12.2026: "soften it, drive nicely, let me
 * enjoy the city"). A kilometre used to pass in nine seconds, at the speed of an aeroplane. It pulls out, keeps a street's
 * speed and pulls in; the middle of a long way is not shown at all. `u` the metres of road, `dark` 0..1 the breath over the
 * cut, `k` 0..1 the share of the ride for the line's strip.
 */
export function drive(t: number, dur: number, total: number): {u: number; dark: number; k: number} {
  const D = seen(total), r = Math.min(BUS.ramp, dur / 2.5), v = D / (dur - r), c = Math.max(0, Math.min(dur, t)), up = (x: number) => v * r * (x ** 3 - x ** 4 / 2)
  const s = c < r ? up(c / r) : c > dur - r ? D - up((dur - c) / r) : v * (c - r / 2)
  const cut = total > D + 1
  return {u: cut && s > D / 2 ? total - (D - s) : s, dark: cut ? Math.max(0, 1 - Math.abs(c - dur / 2) / BUS.dark) : 0, k: D ? s / D : 1}
}

/** where a ride from stop i goes: the stop nearest the place he is after; with none, the next one of its line toward the
 *  ground (at the last, back toward home), and from a stop off the line the ground's own */
export function rideFrom(bus: BusLine, i: number, target?: V, cum?: number[]): {to: number; dur: number} {
  const last = lineStops(bus).length - 1
  let to = i < last ? i + 1 : i === last ? Math.max(0, i - 1) : last
  if (target && cum) {
    let best = Infinity
    bus.stops.forEach((_, j) => { const p = shelterOf(bus, cum, j), far = Math.hypot(p.x - target.x, p.z - target.z); if (j !== i && far < best) { best = far; to = j } })
  }
  return rideTo(bus, i, to)
}

/** a ride from stop i to the stop he chose (the owner, 19.12.2026: "let him choose where to get off") */
export function rideTo(bus: BusLine, i: number, j: number): {to: number; dur: number} {
  const {cum} = lineOf(bus, i, j); return {to: j, dur: lasts(cum[cum.length - 1] ?? 0)}
}

/** the drone over the ride: 0 at the stops, 1 over the middle of the ride (up in the first quarter, down in the last fifth) */
export function droneK(k: number): number {
  const e = (t: number) => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c) }
  return k < 0.25 ? e(k / 0.25) : k > 0.8 ? e((1 - k) / 0.2) : 1
}

/** the ride's own clock: it stands still while the picture does (pause, another app), so he gets off where he was going and has seen the way. A frame is never longer than `most` seconds of it */
export function rideClock(r: {t0: number; at: number}, now: number, most = 0.5): {t0: number; at: number} {
  return {t0: r.t0 + Math.max(0, now - r.at - most), at: now}
}
