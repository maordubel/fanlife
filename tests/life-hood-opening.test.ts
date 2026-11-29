import {describe, expect, it} from 'vitest'
import {CALL_R, offerNow, wakeSpot} from '@/lib/life/hood/opening'
import {hoodLevel} from '@/lib/life/hood/level'
import {onHomeFloor, roomAt} from '@/lib/life/hood/places/home'
import {wayTo} from '@/lib/life/hood/steer'

const level = hoodLevel({id: 'x', skin: {strings: {}}, cast: {}, born: 1978} as never, 7), home = level.hood!.home!
const dad = level.hood!.people.find(q => q.id === 'dad')!

describe('LIFE · the opening (lib/life/hood/opening.ts) — a new life wakes in his own room', () => {
  it('wakes him on the floor of his room, turned to its doorway', () => {
    const w = wakeSpot(home)
    expect(roomAt(home, w.x, w.z)).toBe('room'); expect(onHomeFloor(home, w.x, w.z)).toBe(true)
    // a step the way he faces is a step toward the doorway, and still floor
    const s = {x: w.x + Math.sin(w.heading) * 0.8, z: w.z + Math.cos(w.heading) * 0.8}
    expect(onHomeFloor(home, s.x, s.z)).toBe(true); expect(s.z).toBeGreaterThan(w.z)
  })
  it('makes the offer face to face: not through the walls, not from across the street, only out beside his father', () => {
    const w = wakeSpot(home)
    expect(offerNow({home, hero: w, giver: dad})).toBe(false)
    // in the hall, a wall away and well inside the distance: still inside, still not yet
    const hall = {x: home.wallX - 0.6, z: home.door.z}
    expect(Math.hypot(dad.x - hall.x, dad.z - hall.z)).toBeLessThan(CALL_R); expect(offerNow({home, hero: hall, giver: dad})).toBe(false)
    expect(offerNow({home, hero: {x: dad.x + 1, z: dad.z + 1}, giver: dad})).toBe(true)
    expect(offerNow({home, hero: {x: dad.x + 9, z: dad.z}, giver: dad})).toBe(false)
    expect(offerNow({home, hero: w, giver: null})).toBe(true)
  })
  it('the way out is one he can be shown: from the bed the marks lead to the door, and from the door to his father', () => {
    const w = wakeSpot(home), way = {walk: level.walk, crossings: level.crossings, sideW: 4, rooms: [{inside: (x: number, z: number) => !!roomAt(home, x, z), door: home.door}]}
    const first = wayTo(way, w, dad)
    expect(first).toEqual(home.door)
    expect(wayTo(way, {x: home.door.x + 1.2, z: home.door.z}, dad)).toMatchObject({x: dad.x, z: dad.z})
  })
})
