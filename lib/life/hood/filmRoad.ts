import {openGround} from '../rush/sim'
import type {Level} from '../rush/level'
import {onRoad} from './district/footprints'
import {hoodWay} from './way'

/**
 * LIFE · the ROAD of a film that runs: the longest straight, clear stretch of pavement near a point (his own door), so two
 * people run side by side in the picture and nobody goes through a wall, a car or the middle of the road. `side` points to
 * the open side of it (the carriageway), where a lens has room to run beside them. Pure; null when there is no such
 * stretch (the film is then not played).
 */
export type FilmRoad = {from: {x: number; z: number}; to: {x: number; z: number}; side: {x: number; z: number}; length: number}
/** the least a run needs, the most it uses, and how far from the point it may start (metres) */
export const ROAD_MIN = 23, ROAD_MAX = 34, ROAD_REACH = 26
/** half the width two people running need */
const HALF = 0.75
/** what must be open behind the first step: the lens that waits behind them stands there, never in somebody's room */
const BEHIND = 4.5

export function filmRoad(level: Level, near: {x: number; z: number}, toward: {x: number; z: number}): FilmRoad | null {
  const d = level.hood?.city?.district, inside = hoodWay(level).rooms
  // (a room's floor is open ground too: the street is what is open and in nobody's room)
  const street = (x: number, z: number) => openGround(level, x, z) && !inside.some(r => r.inside(x, z)), clear = (x: number, z: number) => street(x, z) && !(d && onRoad(d, x, z, 0))
  const gl = Math.hypot(toward.x - near.x, toward.z - near.z) || 1, gx = (toward.x - near.x) / gl, gz = (toward.z - near.z) / gl
  let best: FilmRoad | null = null, bestScore = 0
  for (let ox = -ROAD_REACH; ox <= ROAD_REACH; ox += 2) for (let oz = -ROAD_REACH; oz <= ROAD_REACH; oz += 2) {
    const off = Math.hypot(ox, oz); if (off > ROAD_REACH) continue
    const x = near.x + ox, z = near.z + oz; if (!clear(x, z)) continue
    for (let a = 0; a < 40; a++) {
      const h = a / 40 * Math.PI * 2, dx = Math.sin(h), dz = Math.cos(h), ahead = dx * gx + dz * gz
      // (toward the ground, or across at worst: he runs TO it)
      if (ahead < -0.1) continue
      let back = 0; while (back < BEHIND && [-HALF, 0, HALF].every(w => street(x - dx * (back + 0.5) + dz * w, z - dz * (back + 0.5) - dx * w))) back += 0.5
      if (back < BEHIND) continue
      let n = 0
      while (n < ROAD_MAX && clear(x + dx * (n + 1) - dz * HALF, z + dz * (n + 1) + dx * HALF) && clear(x + dx * (n + 1) + dz * HALF, z + dz * (n + 1) - dx * HALF)) n++
      const score = n + ahead * 4 - off * 0.2
      if (n < ROAD_MIN || score <= bestScore) continue
      // the side with the more room for a lens: how far it is open, a third and two thirds of the way along
      const room = (s: number) => [0.33, 0.66].reduce((sum, k) => { let r = 0; while (r < 8 && street(x + dx * n * k + dz * s * (r + 1), z + dz * n * k - dx * s * (r + 1))) r++; return sum + r }, 0)
      const s = room(1) >= room(-1) ? 1 : -1
      bestScore = score; best = {from: {x, z}, to: {x: x + dx * n, z: z + dz * n}, side: {x: dz * s, z: -dx * s}, length: n}
    }
  }
  return best
}
