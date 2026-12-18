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
  it('stands him on the pavement facing his father, a short walk away', () => {
    const s = stepSpot({door: {x: 20, z: 0}, giver: {x: 0, z: 0}, open: (x, z) => ({x, z})})
    expect(Math.hypot(s.x, s.z)).toBeCloseTo(STEP_GAP, 5)
    // facing the giver: the heading points from him to his father
    expect(Math.sin(s.heading)).toBeCloseTo(-1, 5)
  })
  it('keeps the spot on walkable ground', () => {
    const s = stepSpot({door: {x: 0, z: 10}, giver: {x: 0, z: 0}, open: () => ({x: 1, z: 5})})
    expect(s).toMatchObject({x: 1, z: 5})
  })
})
