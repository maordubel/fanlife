/**
 * LIFE · the house a place stands in (owner, 23.12.2026: "the doors look odd", "polish everything"): the club's office,
 * the paper, the cafe, the garage and the flats were bare boxes with a shop front on one side. Each is the ground floor
 * of a real house now: windows and pipes on its sides and its back, homes over its sign, a roof. The town's own facade
 * kit (cityFronts.ts) draws it; while the lens is inside the place the whole house steps away (the kit's `Hollow`).
 * The shop front itself, its door, its glass and its sign, stays venue.ts's.
 */
import type {VenuePlan} from '@/lib/life/hood/places/venue'
import {baysOf, dice, STOREY, type FrontWall} from './cityFronts'

export type Shell = {walls: FrontWall[]; roof: {id: number; x: number; z: number; h: number; r: number; ry: number}; rect: {x0: number; x1: number; z0: number; z1: number}; h: number}
/** the place's own wall: its thickness, and how far it rises over the ceiling (venue.ts) */
export const PLACE_WALL = 0.16, PLACE_RISE = 1.4
/** how deep the kit's windows sit in their wall: the place's own wall stands behind them, never in them */
const REVEAL = 0.34
/** the floors of homes and offices over it; a ticket booth, a station and a changing room keep one floor */
const OVER: Partial<Record<VenuePlan['id'], number>> = {office: 1, media: 1, cafe: 1, business: 2, adult_home: 1, flat_cheap: 2, flat_average: 2, flat_luxury: 3, tattoo: 1}

export function placeShell(p: Pick<VenuePlan, 'id' | 'rooms' | 'dir' | 'y' | 'ceiling'>, ath: boolean): Shell | null {
  const rooms = p.rooms.filter(r => !r.open); if (!rooms.length || p.rooms[0]!.open) return null
  const T = PLACE_WALL + REVEAL, x0 = Math.min(...rooms.map(r => r.x0)) - T, x1 = Math.max(...rooms.map(r => r.x1)) + T
  const z0 = Math.min(...rooms.map(r => r.z0)) - T, z1 = Math.max(...rooms.map(r => r.z1)) + T, low = p.y + p.ceiling + PLACE_RISE, up = OVER[p.id] ?? 0, h = low + up * STOREY
  const id = 7001 + [...p.id].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 9000, 7) * 8
  const side = (n: number, a: {x: number; z: number}, e: {x: number; z: number}, nx: number, nz: number): FrontWall => ({id: id + n, a, e, nx, nz, L: Math.hypot(e.x - a.x, e.z - a.z), h, main: false, side: true, open: false})
  const walls = [side(1, {x: x0, z: z0}, {x: x0, z: z1}, -1, 0), side(2, {x: x1, z: z0}, {x: x1, z: z1}, 1, 0), p.dir > 0 ? side(3, {x: x0, z: z1}, {x: x1, z: z1}, 0, 1) : side(3, {x: x0, z: z0}, {x: x1, z: z0}, 0, -1)]
  // the corners beside the shop front, where the house stands proud of it
  for (const [n, a] of [[4, x0], [5, x1 - T]] as const) { const z = p.dir > 0 ? z0 + REVEAL - 0.02 : z1 - REVEAL + 0.02; walls.push({id: id + n, a: {x: a, z}, e: {x: a + T, z}, nx: 0, nz: -p.dir, L: T, h: low, main: false, own: {ground: ['t_blank']}}) }
  if (up) {
    // over the sign: somebody lives there, a balcony here and shutters there
    const z = p.dir > 0 ? z0 : z1, L = x1 - x0, set = ath ? ['a_bal', 'a_win', 'a_bal', 'a_balw'] : ['t_bal', 't_open', 't_shut', 't_bal', 't_half'], first = Math.floor(dice(id, 3) * set.length)
    walls.unshift({id, a: {x: x0, z}, e: {x: x1, z}, nx: 0, nz: -p.dir, L, h: up * STOREY, y0: low, main: false, open: true, own: {ground: Array.from({length: baysOf(L)}, (_, b) => set[(first + b) % set.length]!)}})
  }
  return {walls, h, rect: {x0, x1, z0, z1}, roof: {id, x: (x0 + x1) / 2, z: (z0 + z1) / 2, h, r: Math.min(x1 - x0, z1 - z0) / 2, ry: p.dir > 0 ? Math.PI : 0}}
}
