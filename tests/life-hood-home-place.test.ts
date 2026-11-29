import {describe, expect, it} from 'vitest'
import {HOME, ROOMS, homePlan, onHomeFloor, roomAt, roomLens} from '@/lib/life/hood/places/home'

const WALK = 11, door = {x: -WALK + 0.4, z: 6.5}, p = homePlan(door, WALK)
/** can he get from a to b on foot? a flood over a 0.2 m grid of the floor, with the pavement in front of the door as floor too */
const pavement = (x: number, z: number) => x >= -WALK + 0.5 && x <= -WALK + 3 && z >= door.z - 3 && z <= door.z + 3
const ok = (x: number, z: number) => pavement(x, z) || onHomeFloor(p, x, z)
function reach(a: {x: number; z: number}, b: {x: number; z: number}): boolean {
  const S = 0.2, key = (i: number, j: number) => `${i},${j}`, seen = new Set<string>(), q: [number, number][] = [[Math.round(a.x / S), Math.round(a.z / S)]]
  const gi = Math.round(b.x / S), gj = Math.round(b.z / S)
  while (q.length) { const [i, j] = q.pop()!; if (Math.abs(i - gi) <= 1 && Math.abs(j - gj) <= 1) return true
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const ni = i + di, nj = j + dj, k = key(ni, nj); if (seen.has(k) || !ok(ni * S, nj * S)) continue; seen.add(k); q.push([ni, nj]) } }
  return false
}

describe('LIFE · the home is part of the street (lib/life/hood/places/home.ts)', () => {
  it('is behind the facade, the door in the hall, the rooms inside the building\'s depth', () => {
    expect(p.wallX).toBe(-WALK)
    for (const r of ROOMS) { const q = p.rooms[r]; expect(q.x1).toBeLessThanOrEqual(p.wallX); expect(q.x0).toBeGreaterThanOrEqual(p.wallX - HOME.deep); expect(q.x1 - q.x0).toBeGreaterThan(2); expect(q.z1 - q.z0).toBeGreaterThan(2) }
    expect(p.rooms.hall.z0).toBeLessThan(door.z); expect(p.rooms.hall.z1).toBeGreaterThan(door.z)
    expect(roomAt(p, door.x + 1, door.z)).toBeNull()              // the pavement is not a room
    expect(roomAt(p, p.rooms.hall.x0 + 0.5, door.z)).toBe('hall')
  })
  it('lets him walk off the pavement to every named spot, round the counter and through the doorway', () => {
    const from = {x: -WALK + 1.5, z: door.z}
    for (const [name, s] of Object.entries(p.spots)) { expect(onHomeFloor(p, s.x, s.z), name).toBe(true); expect(reach(from, s), name).toBe(true) }
    const k = p.rooms.kitchen; expect(reach(from, {x: (k.x0 + k.x1) / 2 + 1.5, z: k.z1 - 0.5})).toBe(true)
  })
  it('stands nothing in a doorway and nothing outside its room', () => {
    for (const b of p.things) { expect(b.x0, b.id).toBeGreaterThanOrEqual(p.rooms.living.x0 - 0.01); expect(b.x1, b.id).toBeLessThanOrEqual(p.rooms.living.x1 + 0.01); expect(b.h).toBeLessThanOrEqual(p.ceiling) }
    expect(onHomeFloor(p, p.rooms.living.x1 - 1.7, door.z - 3)).toBe(true)   // the doorway to his room
    expect(onHomeFloor(p, p.rooms.living.x0 + 2, door.z - 3)).toBe(false)    // the wall beside it
  })
  it('films each room from its farthest corner, inside the room, never from above his head', () => {
    for (const r of ROOMS) { const q = p.rooms[r]
      for (const at of [{x: q.x0 + 0.5, z: q.z0 + 0.5}, {x: q.x1 - 0.5, z: q.z1 - 0.5}, {x: (q.x0 + q.x1) / 2, z: (q.z0 + q.z1) / 2}]) {
        const L = roomLens(p, r, at)
        expect(L.x).toBeGreaterThan(q.x0); expect(L.x).toBeLessThan(q.x1); expect(L.z).toBeGreaterThan(q.z0); expect(L.z).toBeLessThan(q.z1)
        expect(L.y).toBeLessThan(p.y + p.ceiling); expect(L.y).toBeGreaterThan(1.8)
        const flat = Math.hypot(L.x - at.x, L.z - at.z); expect(flat, r).toBeGreaterThan(1)   // a picture of the room, not of his crown
        expect(Math.atan2(L.y - 1, flat) * 180 / Math.PI, r).toBeLessThan(60)
      } }
    // it does not jump corners for a step: the corner holds until another is clearly farther
    const q = p.rooms.living, a = roomLens(p, 'living', {x: q.x0 + 1, z: q.z0 + 1}), mid = roomLens(p, 'living', {x: (q.x0 + q.x1) / 2 - 0.2, z: (q.z0 + q.z1) / 2 - 0.2}, a.corner)
    expect(mid.corner).toBe(a.corner)
  })
})
