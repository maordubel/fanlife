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
import {inShop} from './places/shop'
import {inVenue, venueRoomAt} from './places/venue'
import {bowlToWorld, HALL_SHELL, HALL_STANDS, inHall} from './places/hall'
import type {Way, WayRoom} from './steer'

export function hoodWay(level: Level): Way {
  const h = level.hood, rooms: WayRoom[] = []
  if (h?.home) rooms.push(...homeWays(h.home))
  if (h?.yard) { const y = h.yard, K = y.rooms.corridor
    rooms.push({inside: (x, z) => schoolRoomAt(y, x, z) === 'class', door: {x: y.classDoor.x, z: (K.z0 + K.z1) / 2}})
    rooms.push({inside: (x, z) => schoolRoomAt(y, x, z) !== null, door: {x: y.door.x, z: y.yard.z0 + 0.9}})
    rooms.push({inside: (x, z) => inYard(y, x, z) || schoolRoomAt(y, x, z) !== null, door: {x: y.gate.x, z: y.gate.z + 1.4}}) }
  // the shops, the places and the hall (owner, 17.12.2026: finding the way in and out of every room): inner rooms first,
  // each way out names the step through its door so the last metre is walked straight through the gap
  for (const sp of h?.shops ? [h.shops.club, h.shops.fanlife] : []) rooms.push({inside: (x, z) => inShop(sp, x, z), door: {x: sp.door.x, z: sp.door.z}, out: {x: sp.door.x, z: sp.door.z - sp.dir * 1.2}, in: {x: sp.door.x, z: sp.door.z + sp.dir * 1.0}})
  for (const vp of Object.values(h?.venues ?? {})) { if (!vp) continue
    const mx = (vp.lot.x0 + vp.lot.x1) / 2
    for (let i = vp.rooms.length - 1; i >= 1; i--) { const a = vp.rooms[i - 1]!, edge = vp.dir > 0 ? a.z1 : a.z0, room = vp.rooms[i]!
      rooms.push({inside: (x, z) => venueRoomAt(vp, x, z) === room, door: {x: mx, z: edge}, out: {x: mx, z: edge - vp.dir * 1.0}, in: {x: mx, z: edge + vp.dir * 1.0}}) }
    rooms.push({inside: (x, z) => inVenue(vp, x, z), door: {x: vp.door.x, z: vp.door.z}, out: {x: vp.door.x, z: vp.door.z - vp.dir * 1.2}, in: {x: vp.door.x, z: vp.door.z + vp.dir * 1.0}}) }
  if (h?.hall) { const hl = h.hall, foot = bowlToWorld(hl, HALL_STANDS[1]!.u1 + 0.7, 0), top = bowlToWorld(hl, HALL_SHELL.endE2 + 0.1, 0)
    // from the court: up E2's aisle to the corridor; then out of the gable door
    rooms.push({inside: (x, z) => inHall(hl, x, z) && z < top.z - 0.3, door: {x: top.x, z: top.z}, out: {x: top.x, z: top.z + 1.0}, in: {x: foot.x, z: foot.z}})
    rooms.push({inside: (x, z) => inHall(hl, x, z), door: {x: hl.door.x, z: hl.frontZ}, out: {x: hl.door.x, z: hl.frontZ + 1.2}, in: {x: hl.door.x, z: hl.frontZ - 1.0}}) }
  if (h?.stand) { const st = h.stand; rooms.push({inside: (x, z) => inStand(st, x, z), door: {x: 0, z: st.wallZ + 2.2}}) }
  return {walk: HOOD.walk - 0.5, crossings: level.crossings, sideW: HOOD.sideW, rooms, blocks: level.blocks.filter(b => b.kind === 'kiosk')}
}
