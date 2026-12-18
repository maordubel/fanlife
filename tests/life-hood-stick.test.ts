import {describe, expect, it} from 'vitest'
import {stickAt, STICK} from '@/lib/life/hood/stick'
import {stepSpot, STEP_GAP} from '@/lib/life/hood/opening'

describe('LIFE thumb stick', () => {
  it('a resting thumb never drifts him', () => {
    expect(stickAt({ox: 100, oy: 100}, 104, 103)).toMatchObject({x: 0, y: 0})
  })
  it('a full push is all the way, a small one is a walk', () => {
    const full = stickAt({ox: 0, oy: 0}, 0, -STICK.radius)
    expect(full.y).toBeCloseTo(-1, 5)
    const half = stickAt({ox: 0, oy: 0}, 0, -STICK.radius / 2)
    expect(half.y).toBeLessThan(0); expect(-half.y).toBeLessThan(0.5)
  })
  it('the base follows the thumb past the rim', () => {
    const s = stickAt({ox: 0, oy: 0}, 200, 0)
    expect(s.ox).toBeCloseTo(200 - STICK.radius, 5); expect(s.x).toBeCloseTo(1, 5)
    // turning back, the push answers at once from the new base
    expect(stickAt(s, s.ox - STICK.radius, 0).x).toBeCloseTo(-1, 5)
  })
})

describe('LIFE opening: the doorstep', () => {
  it('stands him in the street facing his father, a short walk away, never in the flat', () => {
    const inside = (x: number, z: number) => x > 10
    const s = stepSpot({door: {x: 10, z: 0}, giver: {x: 0, z: 0}, ok: () => true, inside})
    const d = Math.hypot(s.x, s.z)
    expect(d).toBeGreaterThanOrEqual(STEP_GAP - 1); expect(d).toBeLessThanOrEqual(STEP_GAP + 1)
    expect(inside(s.x, s.z)).toBe(false)
    // facing the giver
    expect(Math.sin(s.heading) * -s.x + Math.cos(s.heading) * -s.z).toBeGreaterThan(d * 0.99)
  })
  it('picks ground that is open, with room behind him for the camera', () => {
    // only a corridor along +z is walkable
    const ok = (x: number, z: number) => Math.abs(x) < 1 && z > -1
    const s = stepSpot({door: {x: 5, z: 0}, giver: {x: 0, z: 0}, ok})
    expect(Math.abs(s.x)).toBeLessThan(1); expect(s.z).toBeGreaterThan(4)
  })
})

import {hotFor} from '@/lib/life/hood/shell'
describe('LIFE game buttons: the hot colour', () => {
  it('is the club colour with readable text (bold label: 3:1), never a banned one', () => {
    const red = hotFor({p: '#d8232a', s: '#ffffff', rivals: [], policy: []} as never, 'hapoel-tel-aviv')
    expect(red.hot.toLowerCase()).toBe('#d8232a')
    const yellow = hotFor({p: '#ffd400', s: '#d8232a', rivals: [], policy: []} as never, 'hapoel-tel-aviv')
    expect(yellow.hot.toLowerCase()).not.toBe('#ffd400')
  })
})
