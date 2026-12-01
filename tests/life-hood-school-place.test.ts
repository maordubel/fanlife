import {describe, expect, it} from 'vitest'
import {SCHOOL, SCHOOL_ROOMS, inYard, onSchoolFloor, schoolCornerLens, schoolPlan, schoolRoomAt, schoolUse, yardChildren, yardLens} from '@/lib/life/hood/places/school'
import {HOOD, hoodLevel} from '@/lib/life/hood/level'
import {rng} from '@/lib/life/rush/level'
import {startSim, stepSim, steer} from '@/lib/life/rush/sim'
import {SWAP_FLAG, deskIsHis, swapKey, swapState} from '@/lib/life/hood/school'

const gate = {x: 35, z: -69}, p = schoolPlan(gate)
/** can he get from a to b on foot? a flood over a 0.2 m grid of the floor, the side street's pavement in front of the gate as floor too */
const street = (x: number, z: number) => z >= gate.z && z <= gate.z + 6 && x >= gate.x - 12 && x <= gate.x + 12
const ok = (x: number, z: number) => street(x, z) || onSchoolFloor(p, x, z)
function reach(a: {x: number; z: number}, b: {x: number; z: number}): boolean {
  const S = 0.2, seen = new Set<string>(), q: [number, number][] = [[Math.round(a.x / S), Math.round(a.z / S)]]
  const gi = Math.round(b.x / S), gj = Math.round(b.z / S)
  while (q.length) { const [i, j] = q.pop()!; if (Math.abs(i - gi) <= 1 && Math.abs(j - gj) <= 1) return true
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const ni = i + di, nj = j + dj, k = `${ni},${nj}`; if (seen.has(k) || !ok(ni * S, nj * S)) continue; seen.add(k); q.push([ni, nj]) } }
  return false
}

describe('LIFE · the school is part of the street (lib/life/hood/places/school.ts)', () => {
  it('stands behind its gate: the yard, then the front, then the corridor and the classroom inside the lot', () => {
    expect(p.lot.z1).toBe(gate.z); expect(p.yard.z1).toBeLessThan(gate.z); expect(p.facadeZ).toBe(gate.z - SCHOOL.yard)
    for (const r of SCHOOL_ROOMS) { const q = p.rooms[r]; expect(q.z1, r).toBeLessThan(p.facadeZ); expect(q.z0, r).toBeGreaterThan(p.lot.z0); expect(q.x0, r).toBeGreaterThan(p.lot.x0); expect(q.x1, r).toBeLessThan(p.lot.x1) }
    expect(p.rooms.class.z1).toBeLessThan(p.rooms.corridor.z0)
    expect(schoolRoomAt(p, gate.x, gate.z - 4)).toBeNull()            // the yard is out of doors
    expect(inYard(p, gate.x, gate.z - 4)).toBe(true); expect(inYard(p, gate.x, gate.z - 0.1)).toBe(true); expect(inYard(p, gate.x + 5, gate.z + 1)).toBe(false)
    expect(schoolRoomAt(p, p.door.x, p.rooms.corridor.z0 + 1)).toBe('corridor')
  })
  it('lets him walk from the street to every named spot: through the gate, the door and the classroom\'s doorway', () => {
    const from = {x: gate.x, z: gate.z + 3}
    for (const [name, s] of Object.entries(p.spots)) { expect(onSchoolFloor(p, s.x, s.z), name).toBe(true); expect(reach(from, s), name).toBe(true) }
    // the street wall is a wall either side of the gateway, and the front is a wall either side of the door
    expect(onSchoolFloor(p, gate.x + 4, gate.z - 0.1)).toBe(false); expect(onSchoolFloor(p, p.door.x + 2, p.facadeZ - 0.05)).toBe(false)
  })
  it('stands every desk inside the classroom with a way between them, and one of them is his', () => {
    const c = p.rooms.class
    expect(p.desks.length).toBe(SCHOOL.rows * 2)
    for (const d of p.desks) { expect(d.x0, d.id).toBeGreaterThan(c.x0 + 1.5); expect(d.x1, d.id).toBeLessThan(c.x1); expect(d.z0, d.id).toBeGreaterThan(c.z0); expect(d.z1, d.id).toBeLessThan(c.z1 - 1.5) }
    // no two things overlap
    for (const [i, a] of p.things.entries()) for (const b of p.things.slice(i + 1)) expect(a.x0 < b.x1 && b.x0 < a.x1 && a.z0 < b.z1 && b.z0 < a.z1, `${a.id}/${b.id}`).toBe(false)
    const mine = p.desks[p.mine]!; expect(Math.hypot(p.spots.desk.x - (mine.x0 + mine.x1) / 2, p.spots.desk.z - mine.z1)).toBeLessThan(0.8)
    expect(reach({x: gate.x, z: gate.z + 3}, {x: c.x0 + 0.5, z: c.z0 + 0.4})).toBe(true)   // the board's end, by the window
  })
  it('a mission corner lens films the corridor and the classroom from inside them, the classroom from the corridor\'s side', () => {
    for (const r of SCHOOL_ROOMS) { const q = p.rooms[r]
      for (const at of [{x: q.x0 + 0.5, z: q.z0 + 0.5}, {x: q.x1 - 0.5, z: q.z1 - 0.5}, {x: (q.x0 + q.x1) / 2, z: (q.z0 + q.z1) / 2}]) {
        const L = schoolCornerLens(p, r, at)
        expect(L.x).toBeGreaterThan(q.x0); expect(L.x).toBeLessThan(q.x1); expect(L.z).toBeGreaterThan(q.z0); expect(L.z).toBeLessThan(q.z1)
        expect(L.y).toBeLessThan(p.y + p.ceiling); expect(L.y).toBeGreaterThan(1.8)
        if (r === 'class') expect(L.z).toBeGreaterThan((q.z0 + q.z1) / 2)
      } }
    const q = p.rooms.class, a = schoolCornerLens(p, 'class', {x: q.x0 + 1, z: q.z0 + 1}), b = schoolCornerLens(p, 'class', {x: (q.x0 + q.x1) / 2 - 0.3, z: q.z0 + 2}, a.corner)
    expect(b.corner).toBe(a.corner)
  })
  it('holds the yard\'s lens inside the walls, or out through the gateway, never in the school\'s front', () => {
    for (const [x, z] of [[gate.x - 30, gate.z - 5], [gate.x + 30, gate.z - 30], [gate.x + 3, gate.z + 6], [gate.x, gate.z + 6], [gate.x, gate.z - 40]] as const) {
      const q = yardLens(p, x, z)
      expect(q.x).toBeGreaterThan(p.yard.x0); expect(q.x).toBeLessThan(p.yard.x1); expect(q.z).toBeGreaterThan(p.facadeZ + 0.5)
      if (Math.abs(q.x - gate.x) > SCHOOL.gate) expect(q.z).toBeLessThan(gate.z)
    }
    expect(yardLens(p, gate.x, gate.z + 6).z).toBe(gate.z + 6)
  })
  it('offers the desk in the classroom, the swap and the bell in the yard, and nothing from the street', () => {
    expect(schoolUse(p, p.spots.desk.x, p.spots.desk.z)).toBe('desk'); expect(schoolUse(p, p.spots.swap.x, p.spots.swap.z)).toBe('swap'); expect(schoolUse(p, p.spots.bell.x, p.spots.bell.z)).toBe('bell')
    expect(schoolUse(p, gate.x, gate.z + 2)).toBeNull(); expect(schoolUse(p, gate.x, gate.z - 6)).toBeNull()
    expect(schoolUse(p, p.rooms.class.x0 + 0.5, p.rooms.class.z1 - 0.5)).toBeNull()
  })
  it('puts the children of the break in the yard, on floor he can also walk, clear of the way in', () => {
    const kids = yardChildren(p, rng(5))
    expect(kids.length).toBeGreaterThanOrEqual(8)
    for (const k of kids) { expect(k.x).toBeGreaterThan(p.yard.x0); expect(k.x).toBeLessThan(p.yard.x1); expect(k.z).toBeGreaterThan(p.yard.z0); expect(k.z).toBeLessThan(p.yard.z1); expect(k.size).toBeLessThan(0.9)
      expect(Math.abs(k.x - gate.x) < 1.5 && k.z > p.yard.z0 + 2).toBe(false)
      expect(Math.hypot(k.x - p.door.x, k.z - p.yard.z0) > 1.5).toBe(true) }
  })
  it('is walked by the real simulation on every seed\'s street: gate, yard, swap wall, door, corridor, classroom, his desk', () => {
    for (const seed of [7, 1984, 31337]) {
      const l = hoodLevel({id: 'x', skin: {strings: {}}, cast: {}, born: 1978} as never, seed), y = l.hood!.yard!
      expect(y.gate.x).toBe(l.hood!.school.x); expect(y.lot.x0).toBeGreaterThan(HOOD.walk + 10); expect(y.lot.x1).toBeLessThan(HOOD.side)
      let s = startSim(l); s.x = y.gate.x; s.z = y.gate.z + 3
      const go = (tx: number, tz: number) => { for (let i = 0; i < 900; i++) { s = stepSim(l, s, steer(s, tx, tz, false, l)); if (Math.hypot(s.x - tx, s.z - tz) < 0.45) return true } return false }
      const K = y.rooms.corridor, C = y.rooms.class
      const way: [string, number, number][] = [['gate', y.gate.x, y.gate.z - 1.5], ['yard', y.gate.x - 2, y.yard.z0 + 5], ['swap', y.spots.swap.x + 0.8, y.spots.swap.z + 0.6], ['door', y.door.x, y.yard.z0 + 0.6], ['corridor', y.door.x, (K.z0 + K.z1) / 2], ['along', y.classDoor.x, (K.z0 + K.z1) / 2], ['class', y.classDoor.x, C.z1 - 0.7], ['aisle', y.spots.desk.x + 0.6, C.z1 - 0.9], ['desk', y.spots.desk.x, y.spots.desk.z]]
      for (const [name, x, z] of way) expect(go(x, z), `${seed}:${name}`).toBe(true)
      expect(schoolUse(y, s.x, s.z)).toBe('desk')
    }
  })
})

describe('LIFE · what the school holds today (lib/life/hood/school.ts)', () => {
  it('lets a boy swap once a story week, and a grown man only watch', () => {
    expect(swapState({age: 9, week: 3, flags: {}})).toBe('open')
    expect(swapState({age: 9, week: 3, flags: {[SWAP_FLAG]: swapKey(3)}})).toBe('done')
    expect(swapState({age: 9, week: 4, flags: {[SWAP_FLAG]: swapKey(3)}})).toBe('open')
    expect(swapState({age: 23, week: 4, flags: {}})).toBe('grown')
    expect(deskIsHis(10)).toBe(true); expect(deskIsHis(38)).toBe(false)
  })
})

describe('LIFE · the yard after school (lib/life/hood/school.ts → yardOpen)', () => {
  it('has children in it by a school day\'s light and nobody at night, and the level names them so they can leave', async () => {
    const {yardOpen} = await import('@/lib/life/hood/school')
    expect(yardOpen(10 * 60 + 30)).toBe(true); expect(yardOpen(7 * 60)).toBe(false); expect(yardOpen(21 * 60 + 40)).toBe(false); expect(yardOpen(24 * 60 + 10 * 60)).toBe(true)
    const l = hoodLevel({id: 'x', skin: {strings: {}}, cast: {}, born: 1978} as never, 7), kids = l.hood!.yardKids!
    expect(kids.length).toBeGreaterThanOrEqual(8)
    for (const k of kids) { expect(l.standers.includes(k)).toBe(true); expect(inYard(l.hood!.yard!, k.x, k.z)).toBe(true); expect(k.look.size).toBeLessThan(0.86); expect(k.look.beard).toBe(false) }
    // nobody else stands in the yard: with its children gone it is empty
    expect(l.standers.filter(s => !kids.includes(s) && inYard(l.hood!.yard!, s.x, s.z)).length).toBe(0)
  })
})
