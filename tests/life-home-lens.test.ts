import {describe, expect, it} from 'vitest'
import {createHomeLens, outside, type HomeFront} from '@/lib/life/rush-render/look/homeLens'

/** LIFE · the lens beside his own front (review of 23.12.2026: it jumped in front of him as he stepped out of his door) */
const H: HomeFront = {wallX: -8, doorZ: 0, z0: -5, z1: 5}
describe('LIFE · the lens beside his own front', () => {
  it('follows him out of the open door, never passes him and never leaps', () => {
    const L = createHomeLens(H); let was: number | null = null
    for (let i = 0; i < 240; i++) {
      const him = {x: -9.5 + i / 60 * 1.6, z: 0}, p = {x: him.x - 2.8, y: 2.2, z: 0}
      L.keep(p, him, 1 / 60, him.x < -4)
      expect(p.x).toBeLessThan(him.x - 0.3)
      if (was != null) expect(Math.abs(p.x - was)).toBeLessThan(0.35)
      was = p.x
    }
  })
  it('turns up the street from the door without a leap, and ends outside the wall', () => {
    const L = createHomeLens(H), him = {x: -7, z: 0}; let was = {x: 0, z: 0}, p = {x: 0, y: 0, z: 0}
    for (let i = 0; i < 180; i++) {
      const a = Math.min(1, i / 60) * Math.PI / 2; p = {x: him.x - Math.cos(a) * 2.8, y: 2.2, z: him.z - Math.sin(a) * 2.8}
      L.keep(p, him, 1 / 60, i < 40); if (i) expect(Math.hypot(p.x - was.x, p.z - was.z)).toBeLessThan(0.4); was = {...p}
    }
    expect(p.x).toBeGreaterThan(H.wallX + 0.8)
  })
  it('stands outside the plaster behind him wherever he is by the front, and leaves the lens alone indoors and far away', () => {
    for (let x = -7.3; x < -5; x += 0.1) for (let a = 0; a < 6.28; a += 0.1) { const p = {x: x - Math.cos(a) * 2.8, z: 2 - Math.sin(a) * 2.8}, least = outside(H, p, {x, z: 2}); expect(Math.max(p.x, least)).toBeGreaterThan(H.wallX + 0.3) }
    const L = createHomeLens(H)
    for (const him of [{x: -9, z: 0}, {x: 6, z: 0}]) { const p = {x: him.x - 2.8, y: 2, z: 0}; L.keep(p, him, 1 / 60, true); expect(p.x).toBe(him.x - 2.8) }
  })
  it('a film cut to his front is outside the plaster at once, though he was indoors a moment ago', () => {
    const L = createHomeLens(H); L.keep({x: -12, y: 2, z: 0}, {x: -9.5, z: 0}, 1 / 60, false)
    const p = {x: -9.8, y: 2, z: 3}; L.keep(p, {x: -7, z: 0}, Infinity, false); expect(p.x).toBeGreaterThan(H.wallX + 0.8)
  })
})
