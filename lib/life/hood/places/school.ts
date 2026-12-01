/**
 * LIFE · the open world — the school. Behind the school gate in the first side street there is a yard, and behind the
 * yard a school: a corridor along the front with the coats on their hooks, and one classroom with its desks in rows —
 * one of them his. It is part of the street: he opens no screen and waits for no cut, he walks in through the gate.
 *
 * The yard is out of doors and is filmed the way the street is (over his shoulder, held inside the yard's walls).
 * Inside, one lens films the corridor and the classroom (`schoolLens`, rule life-one-lens-at-home): from the yard's
 * side, high over the cut walls with the ceiling off, the same angle in both rooms, following him and never cutting.
 * A mission may ask for a room's corner lens (`schoolCornerLens`) while it runs.
 * It is break: the children are in the yard, their coats are in the corridor and their bags hang on their desks.
 * Pure: numbers only. The level lays its floor from this; `rush-render/look/school.ts` builds it.
 */
import {cornerLens, followLens, type FollowLens, type Lens, type Offset, type Rect} from './lens'

export type SchoolRoom = 'corridor' | 'class'
export type SchoolThing = Rect & {id: string; h: number}
export type SchoolPlan = {
  /** the gate in the street wall (the level's own `school`) */ gate: {x: number; z: number}
  /** everything the school stands on: no other building is drawn inside it */ lot: Rect
  yard: Rect
  /** the school's front, across the back of the yard, and the door in it */ facadeZ: number; door: {x: number; z: number}
  rooms: Record<SchoolRoom, Rect>
  /** the doorway from the corridor into the classroom */ classDoor: {x: number; z: number}
  /** where he may walk */ floor: Rect[]
  /** what he cannot walk through: the desks, the teacher's desk, the cupboard, the bench, the fountain, the tree */ things: SchoolThing[]
  /** the desks in the order they stand (row by row from the board); `mine` is his */ desks: SchoolThing[]; mine: number
  ceiling: number
  /** the floor's height (the pavement's slab) */ y: number
  /** the yard wall's height */ wall: number
  spots: Record<'desk' | 'swap' | 'bell' | 'goal', {x: number; z: number}>
}

export const SCHOOL = {halfW: 10, yard: 13, deep: 9.4, corridor: 2.3, ceiling: 3.1, y: 0.16, wall: 2.1, gate: 1.7, rows: 5} as const
export const SCHOOL_ROOMS: readonly SchoolRoom[] = ['corridor', 'class']

/** `gate` is the level's school gate: on the far edge of the first side street, the yard behind it (toward −z) */
export function schoolPlan(gate: {x: number; z: number}): SchoolPlan {
  const {halfW, yard: D, deep, corridor: cw} = SCHOOL, sx = gate.x, gz = gate.z, fz = gz - D
  const lot: Rect = {x0: sx - halfW, x1: sx + halfW, z0: fz - deep, z1: gz}
  const yard: Rect = {x0: lot.x0 + 0.25, x1: lot.x1 - 0.25, z0: fz + 0.15, z1: gz - 0.35}
  const door = {x: sx - 5, z: fz}
  const corridor: Rect = {x0: sx - 9.2, x1: sx + 4.2, z0: fz - 0.2 - cw, z1: fz - 0.2}
  const cls: Rect = {x0: sx - 9.2, x1: sx + 0.6, z0: fz - deep + 0.3, z1: corridor.z0 - 0.2}
  const classDoor = {x: sx - 2.2, z: corridor.z0 - 0.1}
  const t = (id: string, x0: number, x1: number, z0: number, z1: number, h: number): SchoolThing => ({id, x0, x1, z0, z1, h})
  // the desks face the board on the west wall: five rows of two double desks, an aisle down the middle and a wide one
  // along the corridor's wall. A desk's block is the desk and its bench.
  const desks: SchoolThing[] = []
  for (let r = 0; r < SCHOOL.rows; r++) for (const [k, zc] of [cls.z0 + 1.25, cls.z0 + 3.45].entries()) { const x = cls.x0 + 2.7 + r * 1.3; desks.push(t(`desk-${r}-${k}`, x - 0.25, x + 0.6, zc - 0.55, zc + 0.55, 0.7)) }
  const mine = 2 * 2 + 1 // the third row, on the wide aisle
  const md = desks[mine]!
  const things: SchoolThing[] = [
    ...desks,
    t('teacher', cls.x0 + 0.95, cls.x0 + 1.55, cls.z0 + 2.3, cls.z0 + 3.8, 0.76),
    t('press', cls.x1 - 0.55, cls.x1 - 0.05, cls.z0 + 0.3, cls.z0 + 1.7, 1.9),
    // the corridor: the bench under the hooks, the caretaker's bucket at the far end
    t('bench', corridor.x0 + 5.6, corridor.x0 + 8.8, corridor.z1 - 0.42, corridor.z1 - 0.06, 0.42), t('bucket', corridor.x1 - 0.7, corridor.x1 - 0.25, corridor.z0 + 0.2, corridor.z0 + 0.65, 0.5),
    // the yard: the bench along the east wall, the drinking fountain by the door, the tree in its ring
    t('yard-bench', yard.x1 - 0.6, yard.x1 - 0.1, yard.z0 + 5, yard.z0 + 7.6, 0.45), t('fountain', door.x + 1.7, door.x + 2.3, yard.z0, yard.z0 + 0.5, 0.9), t('tree', yard.x1 - 3.3, yard.x1 - 2.1, yard.z1 - 3.4, yard.z1 - 2.2, 4),
  ]
  return {
    gate: {x: sx, z: gz}, lot, yard, facadeZ: fz, door, rooms: {corridor, class: cls}, classDoor, desks, mine, things,
    ceiling: SCHOOL.ceiling, y: SCHOOL.y, wall: SCHOOL.wall,
    floor: [
      // the gateway reaches out over the pavement so the street's floor and the yard's are one floor
      {x0: sx - SCHOOL.gate, x1: sx + SCHOOL.gate, z0: yard.z1 - 0.1, z1: gz + 0.5}, yard,
      {x0: door.x - 0.7, x1: door.x + 0.7, z0: corridor.z1 - 0.1, z1: yard.z0 + 0.1}, corridor,
      {x0: classDoor.x - 0.7, x1: classDoor.x + 0.7, z0: cls.z1 - 0.1, z1: corridor.z0 + 0.1}, cls,
    ],
    spots: {
      // he stands in the wide aisle, at the end of his own desk
      desk: {x: (md.x0 + md.x1) / 2, z: md.z1 + 0.5},
      // the wall where the stickers change hands, and the goal chalked on the wall opposite
      swap: {x: yard.x0 + 1.3, z: yard.z0 + 3.2}, goal: {x: yard.x1 - 1.6, z: yard.z0 + 2.4},
      bell: {x: door.x - 1.5, z: yard.z0 + 0.7},
    },
  }
}

const inside = (q: Rect, x: number, z: number) => x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1
/** the room he is in (indoors only: the yard is the street's own picture) */
export const schoolRoomAt = (p: SchoolPlan, x: number, z: number): SchoolRoom | null => z > p.facadeZ ? null : SCHOOL_ROOMS.find(r => inside(p.rooms[r], x, z)) ?? null
export const inYard = (p: SchoolPlan, x: number, z: number) => inside(p.yard, x, z) || (Math.abs(x - p.gate.x) <= SCHOOL.gate && z > p.yard.z1 && z <= p.gate.z)
export const onSchoolFloor = (p: SchoolPlan, x: number, z: number) => p.floor.some(r => inside(r, x, z)) && !p.things.some(b => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1)

/** the one lens inside the school: from the yard's side, a little east, high over the cut walls */
export const SCHOOL_LENS: Offset = {dx: 1.0, dy: 4.5, dz: 2.3, look: 0.9, fov: 52}
export const schoolKeep = (p: SchoolPlan): Rect => ({x0: p.lot.x0 + 0.5, x1: p.lot.x1 - 0.5, z0: p.lot.z0 + 0.5, z1: p.facadeZ - 0.5})
export const schoolLens = (p: SchoolPlan, at: {x: number; z: number}, far = 1): FollowLens => followLens(schoolKeep(p), p.y, at, SCHOOL_LENS, far)

/** a mission's lens: the corridor filmed from either end; the classroom from the corridor's side, toward its windows */
export function schoolCornerLens(p: SchoolPlan, room: SchoolRoom, at: {x: number; z: number}, prev: number | null = null): Lens {
  return cornerLens(p.rooms[room], p.y + p.ceiling - 0.5, at, prev, room === 'corridor' ? [0, 1, 2, 3] : [2, 3], room === 'corridor' ? 60 : 64)
}

/**
 * Out in the yard the street's own lens follows him, held where a lens can be: inside the yard's walls, or out through
 * the gateway into the street — never inside the school's front or a neighbour's wall.
 */
export function yardLens(p: SchoolPlan, x: number, z: number): {x: number; z: number} {
  const inGate = Math.abs(x - p.gate.x) < SCHOOL.gate - 0.3
  return {x: Math.max(p.yard.x0 + 0.5, Math.min(p.yard.x1 - 0.5, x)), z: Math.max(p.yard.z0 + 0.6, Math.min(inGate ? p.gate.z + 9 : p.yard.z1 + 0.2, z))}
}

/** what he can use at school, and how near he has to stand */
export type SchoolUse = 'desk' | 'swap' | 'bell'
export function schoolUse(p: SchoolPlan, x: number, z: number): SchoolUse | null {
  const near = (s: {x: number; z: number}, r: number) => Math.hypot(s.x - x, s.z - z) < r
  if (schoolRoomAt(p, x, z) === 'class') return near(p.spots.desk, 0.9) ? 'desk' : null
  if (!inside(p.yard, x, z)) return null
  return near(p.spots.swap, 1.6) ? 'swap' : near(p.spots.bell, 1.1) ? 'bell' : null
}

/** the children in the yard at break: who stands where (the level makes them people) */
export function yardChildren(p: SchoolPlan, r: () => number): {x: number; z: number; face: number; size: number}[] {
  const out: {x: number; z: number; face: number; size: number}[] = [], s = p.spots
  // the knot by the swap wall: heads together over the stickers
  for (let i = 0; i < 4; i++) { const a = -0.6 + i * 0.75, x = s.swap.x - 0.2 + Math.cos(a) * 1.25, z = s.swap.z - 1.5 + Math.sin(a) * 1.1; out.push({x: Math.max(p.yard.x0 + 0.4, x), z, face: Math.atan2(s.swap.x - 0.6 - x, s.swap.z - 1.6 - z), size: 0.74 + r() * 0.1}) }
  // the game against the chalked goal: a keeper on the line, two out in front of it
  out.push({x: p.yard.x1 - 0.9, z: s.goal.z, face: -Math.PI / 2, size: 0.8})
  for (let i = 0; i < 2; i++) out.push({x: p.yard.x1 - 4.4 - r() * 1.6, z: s.goal.z - 1.2 + i * 2.6 + r() * 0.5, face: Math.PI / 2, size: 0.76 + r() * 0.1})
  // two on the bench
  for (let i = 0; i < 2; i++) out.push({x: p.yard.x1 - 1.0, z: p.yard.z0 + 5.6 + i * 1.2, face: -Math.PI / 2, size: 0.78})
  return out
}
