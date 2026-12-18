/**
 * LIFE · the hood — THE CAR. Pure, fixed step (60 Hz): a bicycle model that reads well on a phone (one stick: up is the
 * pedal, down the brake, sideways the wheel; the wheel turns less the faster he goes). No drift, no handbrake: it is a
 * family car on a town street. A kerb is felt (the car slows hard and it counts as a touch), a wall or a block stops it.
 * The decade gives the car: Dad's boxy saloon before the mid 90s, the rounded hatch after; his own is the next one along.
 */
import type {Level} from '@/lib/life/rush/level'
import type {Roads} from './roads'

export type CarKind = 'saloon-boxy' | 'hatch-round' | 'compact-modern'
export type CarState = {x: number; z: number; heading: number; v: number; /** contacts so far (kerb, block) */ touches: number; damaged: boolean}
export type Pedals = {throttle: number; brake: number; steer: number}

export const CAR = {len: 4.2, wid: 1.75, wheelbase: 2.5, maxV: 14, accel: 2.6, brake: 7.5, drag: 0.35, maxSteer: 0.55} as const
/** the car a life drives in a year: whose it is decides only the paint */
export const carOfYear = (year: number): CarKind => (year < 1995 ? 'saloon-boxy' : year < 2012 ? 'hatch-round' : 'compact-modern')

export const parkedAt = (x: number, z: number, heading: number): CarState => ({x, z, heading, v: 0, touches: 0, damaged: false})

const onRoad = (r: Roads, x: number, z: number): boolean => r.roads.some(q => { const along = q.axis === 'z' ? z : x, across = q.axis === 'z' ? x : z; return along >= q.from - 1 && along <= q.to + 1 && Math.abs(across - q.at) <= q.half })
const inBlock = (level: Level, x: number, z: number): boolean => level.blocks.some(b => x > b.x0 - CAR.wid / 2 && x < b.x1 + CAR.wid / 2 && z > b.z0 - CAR.wid / 2 && z < b.z1 + CAR.wid / 2)

export function stepCar(c: CarState, p: Pedals, dt: number, level: Level, roads: Roads): CarState {
  const throttle = Math.max(0, Math.min(1, p.throttle)), brake = Math.max(0, Math.min(1, p.brake)), steer = Math.max(-1, Math.min(1, p.steer))
  let v = c.v + (throttle * CAR.accel - brake * CAR.brake * Math.sign(c.v || 1) - CAR.drag * c.v) * dt
  if (brake > 0 && Math.abs(v) < 0.2) v = 0
  v = Math.max(-3, Math.min(CAR.maxV, v))
  // the wheel turns less with speed (a phone thumb must not spin a car at 50)
  const lock = CAR.maxSteer / (1 + Math.abs(v) / 8)
  const heading = c.heading + (v / CAR.wheelbase) * Math.tan(steer * lock) * dt
  const nx = c.x + Math.sin(heading) * v * dt, nz = c.z + Math.cos(heading) * v * dt
  if (inBlock(level, nx, nz)) return {...c, heading, v: 0, touches: c.touches + 1, damaged: c.damaged || Math.abs(c.v) > 4}
  if (!onRoad(roads, nx, nz)) return {...c, x: nx, z: nz, heading, v: v * 0.6, touches: c.touches + (onRoad(roads, c.x, c.z) ? 1 : 0)}
  return {...c, x: nx, z: nz, heading, v}
}
export const kmh = (v: number): number => Math.round(Math.abs(v) * 3.6)
