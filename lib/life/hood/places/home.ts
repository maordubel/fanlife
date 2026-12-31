/**
 * LIFE · the open world — the home. Behind the front door there is a flat, and it is part of the street: he opens no
 * screen and waits for no cut, he walks in off the pavement. A ground-floor flat in the home block: the hall from the
 * door, the living room with the radio and the table, the kitchen open to it behind a counter, and his own room behind
 * a wall with a doorway — his bed, and the cupboard where a life's things are kept.
 *
 * Indoors one lens films the whole flat (`homeLens`, rule life-one-lens-at-home): high over the street side, the
 * ceiling off and the walls nearest it cut down, the same angle in every room, following him and never cutting. A
 * mission may ask for the room's own corner lens (`roomLens`) while it runs (`Mission.lens`).
 * Pure: numbers only. The level lays its floor from this; `rush-render/look/home.ts` builds it.
 */
import {READY} from '../ready'
import {cornerLens, followLens, type FollowLens, type Lens, type Offset, type Rect} from './lens'
export type {Rect} from './lens'
export type RoomId = 'hall' | 'living' | 'kitchen' | 'room'
export type Thing = Rect & {id: string; h: number}
/** where Dad's paper lies on the table (metres from its corner), and from how near it is read */
export const LIES = {x: 0.575, z: 0.47, far: 2.4} as const
export type HomePlan = {
  /** the facade he walks through, and the door in it */ wallX: number; door: {x: number; z: number}
  rooms: Record<RoomId, Rect>
  /** where he may walk: the rooms and the threshold out to the pavement */ floor: Rect[]
  /** what he cannot walk through: the wall with the doorway to his room, the counter, the furniture */ things: Thing[]
  /** the height of the rooms */ ceiling: number
  /** the floor's height (the pavement's slab) */ y: number
  spots: Record<'table' | 'radio' | 'bed' | 'cupboard', {x: number; z: number}>
}

export const HOME = {deep: 9.5, hall: 2.8, ceiling: 2.9, y: 0.16} as const
export const ROOMS: readonly RoomId[] = ['hall', 'living', 'kitchen', 'room']

/** the Israeli flat's baked Blender set (scripts/life/blender/rooms/home_set.py; look/home.ts loads it for these towns) */
export const homeSetTown = (town: string | null | undefined) => READY.home && READY.homeSet && (town === 'tlv' || town === 'hfa' || town === 'ptk')

/** how near a wall the middle of a body comes, m */
export const GIRTH = 0.26

/** `walk` is the pavement's outer edge (the facade stands on it, west of the street); `door` is the level's own; `set`:
 *  the flat is the baked set, whose own furniture beyond the plan's blocks (ids `set-*`, drawn by the set only) he
 *  cannot walk through either */
export function homePlan(door: {x: number; z: number}, walk: number, set = false): HomePlan {
  const X0 = -walk, X1 = X0 - HOME.deep, xh = X0 - HOME.hall, dz = door.z
  const rooms: Record<RoomId, Rect> = {
    hall: {x0: xh, x1: X0, z0: dz - 1.1, z1: dz + 1.1},
    living: {x0: X1, x1: xh, z0: dz - 3, z1: dz + 3.2},
    kitchen: {x0: X1, x1: xh, z0: dz + 3.2, z1: dz + 6.6},
    room: {x0: X1, x1: xh, z0: dz - 6.6, z1: dz - 3},
  }
  const t = (id: string, x0: number, x1: number, z0: number, z1: number, h: number): Thing => ({id, x0, x1, z0, z1, h})
  const things: Thing[] = [
    // the wall between the living room and his room, with a doorway near the hall side
    t('wall-a', X1, xh - 2.3, dz - 3.1, dz - 2.9, HOME.ceiling), t('wall-b', xh - 1.1, xh, dz - 3.1, dz - 2.9, HOME.ceiling),
    // the counter between the living room and the kitchen: a way round it at the hall side
    t('counter', X1 + 0.9, xh - 1.6, dz + 3.05, dz + 3.55, 0.95),
    t('table', X1 + 2.6, X1 + 4.2, dz - 0.6, dz + 0.5, 0.74), t('sofa', X1 + 0.15, X1 + 1.05, dz - 2.2, dz + 0.4, 0.8), t('sideboard', X1 + 0.15, X1 + 0.7, dz + 1.2, dz + 2.6, 0.9),
    t('kitchen-table', X1 + 2.2, X1 + 3.5, dz + 4.5, dz + 5.5, 0.74), t('stove', X1 + 0.15, X1 + 0.8, dz + 4.0, dz + 6.3, 0.9),
    // THE WORKER's living room and kitchen (`living`, `kitchen`): the television on its cabinet against his room's wall, the fridge in the kitchen's far corner
    t('tv', X1 + 1.5, X1 + 2.4, dz - 2.9, dz - 2.4, 0.62), t('fridge', xh - 0.78, xh - 0.12, dz + 5.85, dz + 6.5, 1.65),
    t('bed', X1 + 0.15, X1 + 2.15, dz - 6.45, dz - 5.45, 0.5), t('cupboard', xh - 2.0, xh - 0.5, dz - 6.5, dz - 5.95, 2.0), t('desk', X1 + 0.15, X1 + 0.75, dz - 4.6, dz - 3.5, 0.74),
    ...(set ? [
      // the living room: the table's four chairs, the armchair behind the table turned to the TV (off his room's doorway: owner, 30.12.2026), the side table in the hall's corner, the bookcase on his room's wall
      t('set-chairs-a', X1 + 2.72, X1 + 4.08, dz - 0.9, dz - 0.6, 0.9), t('set-chairs-b', X1 + 2.72, X1 + 4.08, dz + 0.5, dz + 0.8, 0.9),
      t('set-armchair', X1 + 2.35, X1 + 3.15, dz + 1.95, dz + 2.75, 0.95), t('set-side-table', X1 + 6.21, X1 + 6.63, dz - 2.9, dz - 2.48, 1.1),
      t('set-bookcase', X1 + 2.6, X1 + 3.4, dz - 2.9, dz - 2.6, 1.9),
      // the kitchen: the kredenz, the stool and the basket on the long wall
      t('set-kredenz', X1 + 1.58, X1 + 3.02, dz + 6.13, dz + 6.6, 1.8), t('set-k-corner', X1 + 3.38, X1 + 4.3, dz + 6.08, dz + 6.6, 0.45),
      // the hall: the telephone table and the shoe rack
      t('set-phone', xh + 0.25, xh + 0.65, dz + 0.8, dz + 1.1, 0.84), t('set-shoes', X0 - 0.95, X0 - 0.25, dz + 0.8, dz + 1.1, 0.5),
      // his room: the bookcase, the pouf, the desk chair, the chair with his clothes
      t('set-bookcase-room', xh - 0.32, xh, dz - 4.8, dz - 3.9, 1.5), t('set-pouf', X1 + 2.5, X1 + 3.0, dz - 4.55, dz - 4.05, 0.4),
      t('set-desk-chair', X1 + 0.86, X1 + 1.28, dz - 4.26, dz - 3.84, 0.9), t('set-clothes-chair', X1 + 0.24, X1 + 0.66, dz - 3.51, dz - 3.09, 0.9),
    ] : [
      // Dad's armchair behind the table, turned to the television, its little table by its arm: it stood in the doorway of the boy's room, and he walked through it (owner, 30.12.2026)
      t('armchair', X1 + 2.35, X1 + 3.15, dz + 1.95, dz + 2.75, 0.95), t('side-table', X1 + 3.25, X1 + 3.69, dz + 2.23, dz + 2.67, 0.57),
      // the chairs, where look/home.ts draws them round the two tables and at his desk: nobody told the plan, and the dog stood in the kitchen's (owner, 31.12.2026)
      ...([['a', 3.05, -0.9], ['b', 3.75, -0.9], ['c', 3.4, 0.8], ['d', 3.8, 5], ['e', 2.85, 5.8], ['f', 1.05, -4.05]] as const).map(([id, x, z]) => t('chair-' + id, X1 + x - 0.2, X1 + x + 0.2, dz + z - 0.2, dz + z + 0.2, 0.9)),
    ]),
  ]
  return {
    wallX: X0, door, rooms, ceiling: HOME.ceiling, y: HOME.y,
    // the threshold reaches out over the pavement's edge so the street's floor and the hall's are one floor
    // (and a body has a width: he stood with his middle on the wall's own line, half of him in the wall, and through his eyes the house had no wall and the street was in the kitchen, owner, 31.12.2026)
    floor: [{x0: X0 - 0.4, x1: X0 + 0.9, z0: dz - 0.6, z1: dz + 0.6}, {x0: xh - 0.4, x1: X0 - GIRTH, z0: dz - 1.1 + GIRTH, z1: dz + 1.1 - GIRTH},
      ...[rooms.living, rooms.kitchen, rooms.room].map(r => ({x0: r.x0 + GIRTH, x1: r.x1 - GIRTH, z0: r === rooms.room ? r.z0 + GIRTH : r.z0, z1: r === rooms.kitchen ? r.z1 - GIRTH : r.z1}))],
    things,
    // (he stands at the table's open end: its long sides have the chairs)
    spots: {table: {x: X1 + 4.75, z: dz - 0.05}, radio: {x: X1 + 1.1, z: dz + 1.9}, bed: {x: X1 + 2.6, z: dz - 5.6}, cupboard: {x: xh - 1.25, z: dz - 5.4}},
  }
}

/**
 * The flat as the way-finder reads it (steer.ts → wayTo): his room's doorway and the gap round the kitchen counter,
 * each with the step through it, then the front door. Inner rooms first: from his bed the arrow points at his own
 * doorway, not at the front door through the wall (playtest r5: the first walk of a new life ran into that wall).
 */
export function homeWays(p: HomePlan): {inside(x: number, z: number): boolean; door: {x: number; z: number}; out?: {x: number; z: number}; in?: {x: number; z: number}}[] {
  const xh = p.rooms.living.x1, dz = p.door.z, gap = xh - 1.7, side = xh - 0.8
  return [
    {inside: (x, z) => roomAt(p, x, z) === 'room', door: {x: gap, z: dz - 3}, out: {x: gap, z: dz - 2.1}, in: {x: gap, z: dz - 3.9}},
    {inside: (x, z) => roomAt(p, x, z) === 'kitchen', door: {x: side, z: dz + 3.3}, out: {x: side, z: dz + 2.5}, in: {x: side, z: dz + 4.1}},
    {inside: (x, z) => roomAt(p, x, z) !== null, door: {x: p.wallX + 0.5, z: dz}, out: {x: p.wallX + 2.2, z: dz}, in: {x: p.wallX - 1.4, z: dz}},
  ]
}

/** room for a body to stand and for a lens to look past: off everything that stands in the flat, the chairs pulled out from the tables with it (look/home.ts) */
export function roomToStand(p: HomePlan, x: number, z: number, r = 0.28): boolean {
  const near = (q: {x0: number; x1: number; z0: number; z1: number}, by: number) => x > q.x0 - by && x < q.x1 + by && z > q.z0 - by && z < q.z1 + by
  return !p.things.some(q => near(q, q.id.startsWith('wall') ? 0.12 : r)) && !p.things.some(q => q.id === 'table' && near({x0: q.x0 + 0.2, x1: q.x1 - 0.2, z0: q.z0 - 0.55, z1: q.z1 + 0.55}, r - 0.05))
}
export const roomAt = (p: HomePlan, x: number, z: number): RoomId | null => x > p.wallX ? null : ROOMS.find(r => { const q = p.rooms[r]; return x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1 }) ?? null
/** two places in the flat with nothing of its walls between them: every step of the line is in a room, and it passes from one to another through the opening (a talk was filmed from inside the wall of the next room, 30.12.2026) */
export function seesInFlat(p: HomePlan, ax: number, az: number, bx: number, bz: number): boolean {
  const n = Math.max(2, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.08)), xh = p.rooms.living.x1, dz = p.door.z; let was = roomAt(p, ax, az)
  for (let i = 1; i <= n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n, now = roomAt(p, x, z); if (!now) return false
    if (now !== was) { const two = [now, was]
      if (two.includes('room') && (two.includes('hall') || x < xh - 2.15 || x > xh - 1.25)) return false
      if (two.includes('kitchen') && two.includes('hall')) return false
      if (two.includes('hall') && Math.abs(z - dz) > 0.95) return false }
    was = now }
  return true
}
export const onHomeFloor = (p: HomePlan, x: number, z: number) => p.floor.some(r => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) && !p.things.some(b => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1)

/**
 * The room's own lens: high in a corner, a hand in from both walls, turning to keep him in the picture. It is the
 * corner FARTHEST from him, so the picture is the room with him in it and never the top of his head; it changes corner
 * only when another is clearly farther (`prev` holds, 1.5 m of grace), so walking about a room is not a string of cuts.
 */
export type {Lens} from './lens'
export function roomLens(p: HomePlan, room: RoomId, at: {x: number; z: number}, prev: number | null = null): Lens {
  // a room is filmed from its hall side, looking toward its window (a lens in a window corner films a curtain); the hall from either end
  return cornerLens(p.rooms[room], p.y + p.ceiling - 0.5, at, prev, room === 'hall' ? [0, 1, 2, 3] : [1, 2], room === 'hall' ? 58 : 62)
}

/** the one lens of the flat: from over the street side and a little toward the kitchen, high above the cut walls */
export const HOME_LENS: Offset = {dx: 2.1, dy: 4.4, dz: 1.3, look: 0.9, fov: 50}
/** the flat's footprint, where the lens may stand (a hand in from its outer walls) */
export const homeKeep = (p: HomePlan): Rect => ({x0: p.rooms.living.x0 + 0.4, x1: p.wallX - 0.3, z0: p.rooms.room.z0 + 0.4, z1: p.rooms.kitchen.z1 - 0.4})
export const homeLens = (p: HomePlan, at: {x: number; z: number}, far = 1): FollowLens => followLens(homeKeep(p), p.y, at, HOME_LENS, far)

/** the things in the flat he can use, and how near he has to stand */
/** where the radio itself is: on the sideboard against the long wall, looking into the room (look/homeDetail.ts stands it there) */
export const radioIn = (p: HomePlan): {x: number; z: number} => { const sb = p.things.find(t => t.id === 'sideboard'); return sb ? {x: sb.x0 + 0.2, z: sb.z0 + 0.62} : p.spots.radio }
export type HomeUse = 'cupboard' | 'table' | 'radio' | /** the scarf's end caught in the door of his room (the opening; `scarf` says it is still there) */ 'scarf'
/** where the scarf hangs caught: the jamb of his room's doorway */
export const doorScarfAt = (p: HomePlan): {x: number; z: number} => ({x: p.wallX - HOME.hall - 1.12, z: p.door.z - 3})
export function homeUse(p: HomePlan, x: number, z: number, scarf = false): HomeUse | null {
  if (roomAt(p, x, z) === null) return null
  const near = (s: {x: number; z: number}, r: number) => Math.hypot(s.x - x, s.z - z) < r
  if (scarf && near(doorScarfAt(p), 1.0)) return 'scarf'
  return near(p.spots.cupboard, 1.1) ? 'cupboard' : near(p.spots.table, 1.2) ? 'table' : near(p.spots.radio, 1.1) ? 'radio' : null
}
