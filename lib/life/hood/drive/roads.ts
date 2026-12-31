/**
 * LIFE · the hood — THE ROADS (owner, 16.12.2026: "at 18 he can take his licence and drive in the city"). Pure and read
 * from the real level: the main street and the three side streets ARE the road network, so a car drives exactly where the
 * people walk across. Built the way a map builder builds a level it means to drive (the BeamNG map builder's method):
 *   · every road is a centreline with a width, lanes by the town's TRAFFIC SIDE (Glasgow keeps left; the rest right);
 *   · every junction is the square where a side street crosses the main street; it is controlled by lights, and each
 *     INBOUND approach has its own stop line on its own lane, before the junction (never one point in its middle);
 *   · approaches that move together share a phase: the main street is phase 1, the side street phase 2;
 *   · a parking bay is painted along the kerb where the pavement is long and straight; the front door has one (Dad's car).
 * The town's real map is never copied: this is the district the game already has, read as roads.
 */
import type {Level} from '@/lib/life/rush/level'
import {doorBay, homeAt, wallsOf} from '@/lib/life/hood/district/clear'
import {hasStreet} from '@/lib/life/hood/pilots'

export type Side = 'left' | 'right'
export type Axis = 'x' | 'z'
/** a straight road: along `axis`, centred on `at` (the other coordinate), from `from` to `to`, `half` wide each side */
export type Road = {id: string; axis: Axis; at: number; from: number; to: number; half: number; /** km/h */ limit: number}
/** one lane of one road, travelled one way: `dir` +1 runs up the axis, −1 down it */
export type Lane = {road: string; dir: 1 | -1; /** the lane's centre on the other axis */ c: number; w: number}
export type StopLine = {junction: number; phase: 1 | 2; road: string; dir: 1 | -1; /** the point on the lane's centre where the car stops */ x: number; z: number}
export type Junction = {id: number; x0: number; x1: number; z0: number; z1: number; stops: StopLine[]}
export type Bay = {x: number; z: number; axis: Axis; len: number; /** Dad's bay, by the front door */ home?: true; /** which way the car faces, where the street is not the straight one */ ry?: number}
export type Roads = {side: Side; roads: Road[]; lanes: Lane[]; junctions: Junction[]; bays: Bay[]}

/** the towns that keep left (the club's own country decides; the others keep right) */
const KEEP_LEFT: ReadonlySet<string> = new Set(['celtic'])
export const sideOf = (clubId: string | null | undefined): Side => (clubId && KEEP_LEFT.has(clubId) ? 'left' : 'right')

/** a lane's centre: a quarter of the road in from the middle, on the side the town drives on */
const laneC = (r: Road, dir: 1 | -1, side: Side): number => {
  // the world is right-handed with y up: facing +z his right hand is −x; facing +x it is +z
  const rightOfTravel = r.axis === 'z' ? -dir : dir
  const s = side === 'right' ? rightOfTravel : -rightOfTravel
  return r.at + s * r.half / 2
}

export function roadsOf(level: Level, clubId: string | null | undefined): Roads {
  const side = sideOf(clubId), half = level.half, ground = level.goal.z
  // the main street runs from his door to the ground's forecourt; the side streets cross it from wall to wall
  const main: Road = {id: 'main', axis: 'z', at: 0, from: ground + 6, to: 18, half, limit: 30}
  const sides: Road[] = level.crossings.map((z, i) => ({id: `side-${i + 1}`, axis: 'x' as const, at: z, from: -level.side + 2, to: level.side - 2, half: 4.6, limit: 30}))
  const roads = [main, ...sides]
  const lanes: Lane[] = roads.flatMap(r => ([1, -1] as const).map(dir => ({road: r.id, dir, c: laneC(r, dir, side), w: r.half - 0.6})))
  const junctions: Junction[] = sides.map((s, i) => {
    const j = {id: i + 1, x0: -main.half, x1: main.half, z0: s.at - s.half, z1: s.at + s.half}
    const stops: StopLine[] = []
    // the main street's two approaches (phase 1): one coming from the door (travelling −z), one from the ground (+z)
    for (const dir of [1, -1] as const) stops.push({junction: j.id, phase: 1, road: 'main', dir, x: laneC(main, dir, side), z: dir === -1 ? j.z1 + 1.2 : j.z0 - 1.2})
    // the side street's two (phase 2)
    for (const dir of [1, -1] as const) stops.push({junction: j.id, phase: 2, road: s.id, dir, x: dir === 1 ? j.x0 - 1.2 : j.x1 + 1.2, z: laneC(s, dir, side)})
    return {...j, stops}
  })
  // bays: along the main street's kerb on the driving side, clear of every junction and of the bus stop
  const bays: Bay[] = []
  const clearOf = (z: number) => junctions.every(j => z < j.z0 - 8 || z > j.z1 + 8) && level.blocks.every(b => b.kind !== 'bus' || z < b.z0 - 3 || z > b.z1 + 3)
  const kerbX = (side === 'right' ? 1 : -1) * (main.half - 1.1)
  for (let z = main.to - 8; z > main.from + 8; z -= 14) if (clearOf(z)) bays.push({x: kerbX, z, axis: 'z', len: 5.2})
  const door = level.hood?.door
  // in the real district the car waits at the real kerb nearest the door, never in a house (hood/district/clear.ts)
  const city = level.hood?.city?.district, real = city && door && hasStreet(city.club) ? doorBay(city, wallsOf(city, level.hood!.city!.lots, homeAt(level.hood!.home)), door) : null
  if (real) bays.unshift({x: real.x, z: real.z, axis: 'z', len: 5.2, home: true, ry: real.ry})
  else if (door) { const z = Math.min(main.to - 3, door.z); bays.unshift({x: -(main.half - 1.1), z, axis: 'z', len: 5.2, home: true}) }
  return {side, roads, lanes, junctions, bays}
}

/** the lane a car is in: the nearest lane whose road it is on, and whether it is the right one for its heading */
export function laneAt(r: Roads, x: number, z: number, heading: number): {lane: Lane | null; wrongWay: boolean; onRoad: boolean} {
  const fx = Math.sin(heading), fz = Math.cos(heading)
  let best: Lane | null = null, bd = Infinity
  for (const road of r.roads) {
    const along = road.axis === 'z' ? z : x, across = road.axis === 'z' ? x : z
    if (along < road.from - 1 || along > road.to + 1 || Math.abs(across - road.at) > road.half + 0.3) continue
    const travel = road.axis === 'z' ? fz : fx, dir: 1 | -1 = travel >= 0 ? 1 : -1
    // inside a junction both roads hold him; the one he faces along wins
    const lane = r.lanes.find(l => l.road === road.id && l.dir === dir)!
    const d = Math.abs(across - lane.c) - Math.abs(travel) * 0.01
    if (d < bd) { bd = d; best = lane }
  }
  if (!best) return {lane: null, wrongWay: false, onRoad: false}
  const road = r.roads.find(q => q.id === best!.road)!, across = road.axis === 'z' ? x : z
  // wrong way: over the middle line, on the other lane's half
  const wrongWay = Math.sign(across - road.at) !== Math.sign(best.c - road.at) && Math.abs(across - road.at) > 0.6
  return {lane: best, wrongWay, onRoad: true}
}
