import {describe, expect, it} from 'vitest'
import {HOME, ROOMS, homePlan, homeUse, onHomeFloor, roomAt, roomLens} from '@/lib/life/hood/places/home'
import {hoodLevel} from '@/lib/life/hood/level'
import {startSim, stepSim, steer} from '@/lib/life/rush/sim'
import {clipFlag, morningAfter} from '@/lib/life/hood/home'
import type {ArchiveRef} from '@/lib/life/universal/types'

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
    const q = p.rooms.living, a = roomLens(p, 'living', {x: q.x0 + 1, z: q.z0 + 1}), mid = roomLens(p, 'living', {x: (q.x0 + q.x1) / 2, z: (q.z0 + q.z1) / 2 + 0.3}, a.corner)
    expect(mid.corner).toBe(a.corner)
  })
  it('is walked by the real simulation: off the pavement, through the door, round the table, into the kitchen, into his room', () => {
    const l = hoodLevel({id: 'x', skin: {strings: {}}, cast: {}, born: 1978} as never, 7), h = l.hood!.home!
    let s = startSim(l); s.x = -9; s.z = h.door.z - 0.9
    const go = (tx: number, tz: number) => { for (let i = 0; i < 700; i++) { s = stepSim(l, s, steer(s, tx, tz, false, l)); if (Math.hypot(s.x - tx, s.z - tz) < 0.4) return true } return false }
    const way: [string, number, number][] = [['door', h.wallX + 0.5, h.door.z], ['hall', h.rooms.hall.x0 + 0.4, h.door.z], ['living', h.rooms.living.x1 - 0.8, h.door.z + 2], ['table', h.spots.table.x, h.spots.table.z], ['kitchen', h.rooms.kitchen.x1 - 0.8, h.rooms.kitchen.z0 + 1.2], ['back', h.rooms.living.x1 - 1.7, h.door.z - 2], ['room', h.rooms.living.x1 - 1.7, h.door.z - 4], ['cupboard', h.spots.cupboard.x, h.spots.cupboard.z], ['bed', h.spots.bed.x, h.spots.bed.z]]
    for (const [name, x, z] of way) expect(go(x, z), name).toBe(true)
  })
  it('lets him use the cupboard, the table and the radio from where he can stand, and nothing from the street', () => {
    expect(homeUse(p, p.spots.cupboard.x, p.spots.cupboard.z)).toBe('cupboard')
    expect(homeUse(p, p.spots.table.x, p.spots.table.z)).toBe('table')
    expect(homeUse(p, p.spots.radio.x, p.spots.radio.z)).toBe('radio')
    expect(homeUse(p, p.rooms.kitchen.x1 - 1, p.rooms.kitchen.z1 - 1)).toBeNull()
    expect(homeUse(p, -WALK + 2, door.z)).toBeNull()
  })
  it('puts last night in the paper the morning after, for a boy, once', () => {
    const n: ArchiveRef = {factId: 'n1', title: 'Us 3-0 Them', on: `${1978 + 8}-09-17`, year: 1978 + 8, precision: 'day', hint: '', locale: 'en', sources: [{title: 'Match record', publisher: 'The archive', url: null}]}
    const base = {age: 9, done: ['six-short', 'the-way-in'], nights: {'the-way-in': n}, flags: {}}
    expect(morningAfter(base)).toEqual({of: 'the-way-in', night: n})
    expect(morningAfter({...base, flags: {[clipFlag('the-way-in')]: true}})).toBeNull()
    expect(morningAfter({...base, age: 30})).toBeNull()
    expect(morningAfter({...base, done: ['six-short']})).toBeNull()
  })
})
