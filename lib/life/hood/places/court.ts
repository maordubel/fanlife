/**
 * LIFE · the open world — THE COURT. The owner's reference (29.11.2026): an open asphalt court among three- and
 * four-storey blocks with balconies, white lines painted on it, one tall floodlight mast, cars parked along its edge,
 * a low painted wall, a palm. The "pitch" of the story was a rectangle painted on a road with houses standing on it;
 * this is the place itself: a lot beside the second side street, open to it, part of the street (he walks in, no door).
 *
 * Pure. The story's place `pitch` keeps its point in the side street, at the court's mouth, so every plan that sends him
 * "to the pitch" still ends where he can walk; the court is the ground beside it.
 */
import type {Rect} from './lens'

/** how high its asphalt lies over the street (m): what is drawn and what people stand on are one number */
export const COURT_FLOOR = 0.062
export type CourtPlan = {
  /** everything the court stands on: no other building is drawn inside it */ lot: Rect
  /** where he may walk: the asphalt, up to the side street's own edge */ floor: Rect
  /** the playing lines' rectangle and its centre */ lines: Rect; centre: {x: number; z: number}
  /** the fence round the game: its far side and the two behind the goals (the street side is the low wall) */ fence: Rect[]; fenceH: number
  /** the two hoops standing over the goals, each looking at the other */ hoops: {x: number; z: number; face: 1 | -1}[]
  /** the benches under the far fence, the tap and the bin by the way in */ benches: Rect[]; tap: {x: number; z: number}; bin: {x: number; z: number}
  /** the low painted wall along the street side, in two runs with the way in between them */ walls: Rect[]; wallH: number
  /** the way in from the side street */ mouth: {x: number; z: number}
  /** the one floodlight mast, in a corner */ mast: {x: number; z: number; h: number}
  /** the cars parked outside the fence, on the strip the wall leaves open to the street (each a solid box) */ cars: (Rect & {face: number})[]
  /** a palm and two trees, outside the lines */ palm: {x: number; z: number}; trees: {x: number; z: number}[]
  /** what he cannot walk through */ things: (Rect & {id: string; h: number})[]
}

export const COURT = {long: 19, deep: 13.5, wallH: 0.95, /** the way in: wide enough for two to pass a third who stands there */ mouth: 5.4, fenceH: 3.6, /** the strip the cars stand on, beyond the eastern fence */ strip: 3.5} as const

/** `pitch` is the story's place (in the side street), `side` the world's half width, `sideW` the side street's half width */
export function courtPlan(pitch: {x: number; z: number}, side: number, sideW: number): CourtPlan {
  // the lot lies on the home side of the side street (z greater), at the street's far, western end
  const x0 = Math.max(-side + 1, pitch.x - COURT.long / 2), x1 = x0 + COURT.long, z0 = pitch.z + sideW, z1 = z0 + COURT.deep
  const lot: Rect = {x0, x1, z0, z1}, floor: Rect = {x0: x0 + 0.3, x1: x1 - 0.3, z0: z0 - 0.05, z1: z1 - 0.3}
  const lines: Rect = {x0: x0 + 1.6, x1: x1 - 4.2, z0: z0 + 1.7, z1: z1 - 1.5}, centre = {x: (lines.x0 + lines.x1) / 2, z: (lines.z0 + lines.z1) / 2}
  const mx = Math.min(x1 - 2.5, Math.max(x0 + 2.5, pitch.x)), half = COURT.mouth / 2
  const inner = x1 - COURT.strip, walls: Rect[] = [{x0: x0 + 0.3, x1: mx - half, z0: z0 + 0.25, z1: z0 + 0.5}, {x0: mx + half, x1: inner, z0: z0 + 0.25, z1: z0 + 0.5}]
  // the fence (owner, 25.12.2026, the court put in order): behind each goal and along the far side, open to the street
  const thin = 0.06, fence: Rect[] = [{x0: x0 + 0.3, x1: x0 + 0.3 + thin, z0: z0 + 0.5, z1: z1 - 0.3}, {x0: x0 + 0.3, x1: inner, z0: z1 - 0.3 - thin, z1: z1 - 0.3}, {x0: inner - thin, x1: inner, z0: z0 + 0.5, z1: z1 - 0.3}]
  const hoops: CourtPlan['hoops'] = [{x: lines.x0 - 0.8, z: centre.z, face: 1}, {x: lines.x1 + 0.45, z: centre.z, face: -1}]
  const benches: Rect[] = [-1, 1].map(s => ({x0: centre.x + s * 3.4 - 1.1, x1: centre.x + s * 3.4 + 1.1, z0: z1 - 0.95, z1: z1 - 0.5}))
  const tap = {x: mx - half - 0.55, z: z0 + 0.95}, bin = {x: mx + half + 0.5, z: z0 + 0.95}
  // two cars nose to tail on the strip along the eastern edge, outside the fence
  const cars = [0, 1].map(i => ({x0: x1 - 3.0, x1: x1 - 1.2, z0: z0 + 2.2 + i * 5.2, z1: z0 + 6.4 + i * 5.2, face: i ? Math.PI : 0}))
  const mast = {x: x0 + 0.95, z: z1 - 0.95, h: 11}, palm = {x: x1 - 0.9, z: z1 - 0.9}, trees = [{x: x0 + 0.95, z: z0 + 1.2}, {x: x1 - 0.7, z: z0 + 0.7}]
  const things = [
    ...walls.map((w, i) => ({...w, id: `wall-${i}`, h: COURT.wallH})),
    ...fence.map((f, i) => ({...f, id: `fence-${i}`, h: COURT.fenceH})), ...benches.map((b, i) => ({...b, id: `bench-${i}`, h: 0.46})),
    ...hoops.map((q, i) => ({x0: q.x - 0.12, x1: q.x + 0.12, z0: q.z - 0.12, z1: q.z + 0.12, id: `hoop-${i}`, h: 3.6})), ...[tap, bin].map((q, i) => ({x0: q.x - 0.24, x1: q.x + 0.24, z0: q.z - 0.24, z1: q.z + 0.24, id: i ? 'bin' : 'tap', h: 0.95})),
    ...cars.map((c, i) => ({x0: c.x0, x1: c.x1, z0: c.z0, z1: c.z1, id: `car-${i}`, h: 1.4})),
    {x0: mast.x - 0.25, x1: mast.x + 0.25, z0: mast.z - 0.25, z1: mast.z + 0.25, id: 'mast', h: mast.h},
    {x0: palm.x - 0.3, x1: palm.x + 0.3, z0: palm.z - 0.3, z1: palm.z + 0.3, id: 'palm', h: 6},
  ]
  return {lot, floor, lines, centre, fence, fenceH: COURT.fenceH, hoops, benches, tap, bin, walls, wallH: COURT.wallH, mouth: {x: mx, z: z0}, mast, cars, palm, trees, things}
}

export const onCourt = (c: CourtPlan, x: number, z: number): boolean => x >= c.floor.x0 && x <= c.floor.x1 && z >= c.floor.z0 && z <= c.floor.z1 && !c.things.some(b => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1)
/** inside the painted lines (where the game is) */
export const onLines = (c: CourtPlan, x: number, z: number): boolean => x >= c.lines.x0 && x <= c.lines.x1 && z >= c.lines.z0 && z <= c.lines.z1

/** the lens never goes into the blocks round the court: it stays over the asphalt, or out in the side street it is open to */
export function courtLens(c: CourtPlan, x: number, z: number): {x: number; z: number} {
  return {x: Math.max(c.lot.x0 + 0.7, Math.min(c.lot.x1 - 0.7, x)), z: Math.max(c.lot.z0 - 6, Math.min(c.lot.z1 - 0.9, z))}
}
/** on the court's ground at all (lines or not): the lens is the court's */
export const inCourt = (c: CourtPlan, x: number, z: number): boolean => x >= c.lot.x0 && x <= c.lot.x1 && z >= c.lot.z0 - 0.1 && z <= c.lot.z1
