/**
 * LIFE · the open world — the home. Behind the front door there is a flat, and it is part of the street: he opens no
 * screen and waits for no cut, he walks in off the pavement. A ground-floor flat in the home block: the hall from the
 * door, the living room with the radio and the table, the kitchen open to it behind a counter, and his own room behind
 * a wall with a doorway — his bed, and the cupboard where a life's things are kept.
 *
 * Indoors the lens does not follow over his shoulder (a wall is always in the way) and it never looks straight down:
 * each room has its own lens high in a corner that turns to keep him in the picture (`roomLens`), the way a film is shot
 * in a small room. Crossing a doorway is a cut.
 * Pure: numbers only. The level lays its floor from this; `rush-render/look/home.ts` builds it.
 */
export type Rect = {x0: number; x1: number; z0: number; z1: number}
export type RoomId = 'hall' | 'living' | 'kitchen' | 'room'
export type Thing = Rect & {id: string; h: number}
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

/** `walk` is the pavement's outer edge (the facade stands on it, west of the street); `door` is the level's own */
export function homePlan(door: {x: number; z: number}, walk: number): HomePlan {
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
    t('bed', X1 + 0.15, X1 + 2.15, dz - 6.45, dz - 5.45, 0.5), t('cupboard', xh - 2.0, xh - 0.5, dz - 6.5, dz - 5.95, 2.0), t('desk', X1 + 0.15, X1 + 0.75, dz - 4.6, dz - 3.5, 0.74),
  ]
  return {
    wallX: X0, door, rooms, ceiling: HOME.ceiling, y: HOME.y,
    // the threshold reaches out over the pavement's edge so the street's floor and the hall's are one floor
    floor: [{x0: X0 - 0.2, x1: X0 + 0.9, z0: dz - 0.6, z1: dz + 0.6}, rooms.hall, rooms.living, rooms.kitchen, rooms.room],
    things,
    // (he stands at the table's open end: its long sides have the chairs)
    spots: {table: {x: X1 + 4.75, z: dz - 0.05}, radio: {x: X1 + 1.1, z: dz + 1.9}, bed: {x: X1 + 2.6, z: dz - 5.6}, cupboard: {x: xh - 1.25, z: dz - 5.4}},
  }
}

export const roomAt = (p: HomePlan, x: number, z: number): RoomId | null => x > p.wallX ? null : ROOMS.find(r => { const q = p.rooms[r]; return x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1 }) ?? null
export const onHomeFloor = (p: HomePlan, x: number, z: number) => p.floor.some(r => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) && !p.things.some(b => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1)

/**
 * The room's own lens: high in a corner, a hand in from both walls, turning to keep him in the picture. It is the
 * corner FARTHEST from him, so the picture is the room with him in it and never the top of his head; it changes corner
 * only when another is clearly farther (`prev` holds, 1.5 m of grace), so walking about a room is not a string of cuts.
 */
export type Lens = {x: number; y: number; z: number; fov: number; corner: number}
export function roomLens(p: HomePlan, room: RoomId, at: {x: number; z: number}, prev: number | null = null): Lens {
  const q = p.rooms[room], y = p.y + p.ceiling - 0.5, m = 0.3
  const corners = [[q.x0 + m, q.z0 + m], [q.x1 - m, q.z0 + m], [q.x1 - m, q.z1 - m], [q.x0 + m, q.z1 - m]] as const
  const d = corners.map(([x, z]) => Math.hypot(x - at.x, z - at.z))
  // a room is filmed from its hall side, looking toward its window (a lens in a window corner films a curtain); the hall from either end
  const from = room === 'hall' ? [0, 1, 2, 3] : [1, 2]
  let best = from[0]!; for (const i of from) if (d[i]! > d[best]!) best = i
  const use = prev !== null && from.includes(prev) && d[prev]! > d[best]! - 1.5 ? prev : best
  return {x: corners[use]![0], y, z: corners[use]![1], fov: room === 'hall' ? 58 : 62, corner: use}
}

/** the things in the flat he can use, and how near he has to stand */
export type HomeUse = 'cupboard' | 'table' | 'radio'
export function homeUse(p: HomePlan, x: number, z: number): HomeUse | null {
  if (roomAt(p, x, z) === null) return null
  const near = (s: {x: number; z: number}, r: number) => Math.hypot(s.x - x, s.z - z) < r
  return near(p.spots.cupboard, 1.1) ? 'cupboard' : near(p.spots.table, 1.2) ? 'table' : near(p.spots.radio, 1.1) ? 'radio' : null
}
