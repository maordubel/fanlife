/**
 * LIFE · the hood — the street as the arrow's way-finder reads it (steer.ts → wayTo): the main road, its side streets,
 * and the places with one way in, inner rooms first (his room's doorway, the kitchen's gap, then the front door; the
 * classroom, the school, then the yard's gate; the stand's wall). Pure. The host and the playtest walk share it.
 */
import type {Level} from '@/lib/life/rush/level'
import {HOOD} from './level'
import {homeWays} from './places/home'
import {inYard, schoolRoomAt} from './places/school'
import {inStand} from './places/stand'
import type {Way, WayRoom} from './steer'

export function hoodWay(level: Level): Way {
  const h = level.hood, rooms: WayRoom[] = []
  if (h?.home) rooms.push(...homeWays(h.home))
  if (h?.yard) { const y = h.yard, K = y.rooms.corridor
    rooms.push({inside: (x, z) => schoolRoomAt(y, x, z) === 'class', door: {x: y.classDoor.x, z: (K.z0 + K.z1) / 2}})
    rooms.push({inside: (x, z) => schoolRoomAt(y, x, z) !== null, door: {x: y.door.x, z: y.yard.z0 + 0.9}})
    rooms.push({inside: (x, z) => inYard(y, x, z) || schoolRoomAt(y, x, z) !== null, door: {x: y.gate.x, z: y.gate.z + 1.4}}) }
  if (h?.stand) { const st = h.stand; rooms.push({inside: (x, z) => inStand(st, x, z), door: {x: 0, z: st.wallZ + 2.2}}) }
  return {walk: HOOD.walk - 0.5, crossings: level.crossings, sideW: HOOD.sideW, rooms, blocks: level.blocks.filter(b => b.kind === 'kiosk')}
}
