/**
 * LIFE · the hood — DRIVING IN THE STREET (rule life-grown-up). Pure: who may take the wheel, the family car's paint and
 * where it waits, the stick read as pedals, and the step where he gets in or out.
 * The family car stands at its bay by the front door his whole childhood; with the licence it is his to drive (Dad's),
 * and from the day he buys his own, his own. He gets in from the pavement beside it and out only when it has stopped.
 */
import {parkedAt, type CarState, type Pedals} from './car'
import type {Roads} from './roads'

export type Wheel = 'look' | 'drive' | 'out' | 'moving'
export const REACH = 2.6, STOPPED = 0.8

/** whose car is at the bay: Dad's until he buys his own */
export const carOwner = (flags: Readonly<Record<string, string | number | boolean>>): 'dad' | 'own' => (flags.car === 'own' ? 'own' : 'dad')
/** he may drive it: the licence, and a car (Dad lends his from the licence on) */
export const mayDrive = (flags: Readonly<Record<string, string | number | boolean>>): boolean => !!flags['drive:licence'] && (flags.car === 'dad' || flags.car === 'own')
/** the paint: Dad's grey saloon, his own the cream one (neither is a colour any club's page bans) */
export const carPaint = (owner: 'dad' | 'own'): string => (owner === 'own' ? '#ece8de' : '#7a7f89')

/** the family car at its bay by the door, parked the way the traffic runs on that side of the street */
export function homeCar(roads: Roads): CarState | null {
  const bay = roads.bays.find(b => b.home)
  if (!bay) return null
  if (bay.ry !== undefined) return parkedAt(bay.x, bay.z, bay.ry)
  // facing +z his right is −x: on the door's side (−x) a right-hand town parks facing +z, a left-hand town facing −z
  const facePlusZ = (bay.x < 0) === (roads.side === 'right')
  return parkedAt(bay.x, bay.z, facePlusZ ? 0 : Math.PI)
}

/** the stick as pedals: up is the pedal, down the brake (and, stopped, reverse), sideways the wheel (right turns right) */
export function pedalsOf(raw: {x: number; y: number}, v: number): Pedals {
  const up = Math.max(0, -raw.y), down = Math.max(0, raw.y)
  return {throttle: up > 0.05 ? up : v < 0.3 && down > 0.05 ? -down : 0, brake: v > 0.3 ? down : 0, steer: -raw.x}
}

/** what the use button does by the car: look (no licence yet), get in, get out (stopped), or nothing while it moves */
export function wheelAt(o: {driving: boolean; car: CarState; x: number; z: number; flags: Readonly<Record<string, string | number | boolean>>}): Wheel | null {
  if (o.driving) return Math.abs(o.car.v) < STOPPED ? 'out' : 'moving'
  if (Math.hypot(o.car.x - o.x, o.car.z - o.z) > REACH) return null
  return mayDrive(o.flags) ? 'drive' : 'look'
}

/** where he stands when he gets out: on the pavement side of the car, a step off it */
export function stepOut(car: CarState): {x: number; z: number} {
  const rx = Math.cos(car.heading), rz = -Math.sin(car.heading), side = car.x >= 0 ? 1 : -1
  const k = Math.sign(rx * side) || 1
  return {x: car.x + rx * 1.6 * k, z: car.z + rz * 1.6 * k}
}
