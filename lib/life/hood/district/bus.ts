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
export const BUS = {shelter: 6.5, lane: 2.2, speed: 11, minRide: 4, maxRide: 9, reach: 3.4} as const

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

/** where stop i's shelter stands: the place the city set for it (the real pole's side, on the pavement: placeShelters),
 *  or, on a line no city has placed, BUS.shelter to the side of the way */
export function shelterOf(bus: BusLine, cum: number[], i: number): V & {ry: number} {
  return bus.shelters?.[i] ?? beside(bus.line, cum, bus.stops[i]!.d, BUS.shelter)
}

/** the stop he is standing at (its index), or null */
export function stopNear(bus: BusLine, cum: number[], x: number, z: number): number | null {
  for (let i = 0; i < bus.stops.length; i++) { const s = shelterOf(bus, cum, i); if (Math.hypot(s.x - x, s.z - z) < BUS.reach) return i }
  return null
}

/** where a ride from stop i goes: the next stop toward the ground, or, at the last, back toward home */
export function rideFrom(bus: BusLine, i: number, target?: V, cum?: number[]): {to: number; dur: number} {
  let to = i < bus.stops.length - 1 ? i + 1 : Math.max(0, i - 1)
  if (target && cum) {
    let best = Infinity
    bus.stops.forEach((s,j) => {
      const p = shelterOf(bus, cum, j)
      const score = Math.hypot(p.x-target.x,p.z-target.z) + 0.06*Math.abs(s.d-bus.stops[i]!.d)
      if (j !== i && score < best) { best = score; to = j }
    })
  }
  const far = Math.abs(bus.stops[to]!.d - bus.stops[i]!.d)
  return {to, dur: Math.max(BUS.minRide, Math.min(BUS.maxRide, far / BUS.speed))}
}

/** a ride from stop i to the stop he chose (the owner, 19.12.2026: "let him choose where to get off") */
export function rideTo(bus: BusLine, i: number, j: number): {to: number; dur: number} {
  const far = Math.abs(bus.stops[j]!.d - bus.stops[i]!.d)
  return {to: j, dur: Math.max(BUS.minRide, Math.min(BUS.maxRide, far / BUS.speed))}
}

/** the drone over the ride: 0 at the stops, 1 over the middle of the ride (up in the first quarter, down in the last fifth) */
export function droneK(k: number): number {
  const e = (t: number) => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c) }
  return k < 0.25 ? e(k / 0.25) : k > 0.8 ? e((1 - k) / 0.2) : 1
}
