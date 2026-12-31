import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import * as THREE from 'three'
import {ONE_BALL, ballYours, hoodAmbient, oneBall, stepAmbient} from '@/lib/life/hood/ambient'
import {armInFlat, flatWalls, inWall, nearInFlat, offWalls} from '@/lib/life/hood/places/frame'
import {homePlan, roomAt} from '@/lib/life/hood/places/home'
import {CAP_FROM, openBottle} from '@/lib/life/rush-render/look/props'

/** the owner's five notes of 31.12.2026, each held by what it was */
const plan = homePlan({x: -6, z: -40}, 6, true), R = plan.rooms
describe('inside the home the street is never seen through a wall', () => {
  const xs = [R.living.x0 + 0.01, R.living.x0 + 2.1, R.living.x1 - 0.01], zs = [R.room.z0 + 0.01, R.room.z1 - 0.01, R.living.z0 + 0.01, plan.door.z, R.living.z1 - 0.01, R.kitchen.z1 - 0.01]
  it('through his own eyes: his nose at any wall, looking anywhere, the lens is off it and its near plane does not reach it', () => {
    for (const x of xs) for (const z of zs) for (let a = 0; a < 6.28; a += 0.2) {
      const him = {x, z}, c = offWalls(plan, {x: x + Math.sin(a) * 0.16, z: z + Math.cos(a) * 0.16}, him), at = `${x.toFixed(2)},${z.toFixed(2)} ${a.toFixed(1)}`
      expect(inWall(plan, c.x, c.z), at).toBe(false); expect(roomAt(plan, c.x, c.z), at).not.toBeNull()
      const near = nearInFlat(plan, c, {x: Math.sin(a), z: Math.cos(a)}, 0.35, 0.05), k = near / Math.cos(0.35)
      for (const s of [-0.35, 0, 0.35]) expect(inWall(plan, c.x + Math.sin(a + s) * k, c.z + Math.cos(a + s) * k), at).toBe(false)
    }
  })
  it('behind his back: on the arm that stops at the walls, a near plane of any length wanted stays this side of them', () => {
    for (const x of [R.kitchen.x0 + 2.09, R.living.x1 - 0.6]) for (const z of [R.kitchen.z1 - 0.3, plan.door.z]) for (let a = 0; a < 6.28; a += 0.2) {
      const c = armInFlat(plan, {x, y: 1, z}, {x: x - Math.sin(a) * 4, y: 2, z: z - Math.cos(a) * 4}), near = nearInFlat(plan, c, {x: Math.sin(a), z: Math.cos(a)}, 0.3, 1.8)
      for (const s of [-0.3, -0.15, 0, 0.15, 0.3]) { const L = near / Math.cos(s); for (let q = 0.02; q < L; q += 0.02) expect(inWall(plan, c.x + Math.sin(a + s) * q, c.z + Math.cos(a + s) * q), `${a}`).toBe(false) }
    }
  })
  it('leaves the lens alone in the middle of a room and out on the pavement', () => {
    const c = {x: R.living.x1 - 1.5, z: plan.door.z}; expect(offWalls(plan, c, c)).toEqual(c); expect(nearInFlat(plan, c, {x: 0, z: 1}, 0.3, 0.45)).toBe(0.45)
    const out = {x: plan.wallX + 2, z: plan.door.z}; expect(offWalls(plan, out, out)).toEqual(out); expect(flatWalls(plan).length).toBeGreaterThan(8)
  })
})
describe('one ball in the street', () => {
  const kids = {x: 0, z: 0}, friend = {x: 5, z: 0}
  it('the ball at his feet is the children’s own; a friend keeps his up only where no other is about', () => {
    expect(oneBall({kids, loose: {x: 3, z: 1}, friend})).toEqual({kids: false, friend: false})
    expect(oneBall({kids, loose: null, friend})).toEqual({kids: true, friend: false})
    expect(oneBall({kids, loose: null, friend: {x: ONE_BALL + 1, z: 0}})).toEqual({kids: true, friend: true})
    expect(oneBall({kids: null, loose: null, friend})).toEqual({kids: false, friend: true})
  })
  it('while it is away the children offer nothing', () => {
    const a = hoodAmbient({walk: 6, crossings: [-60], walkers: [], start: {x: 0, z: 0}, goal: {x: 0, z: -200}, hood: {places: [], people: []}} as never, true); if (!a.ball) throw new Error('no ball')
    a.lost = true; const me = {x: a.ball.homeX + 3, z: a.ball.z0}
    for (let i = 0; i < 300; i++) expect(stepAmbient(a, me, false, 1 / 30).some(e => e.k === 'invite')).toBe(false)
    expect(ballYours(a, me)).toBe(false)
  })
})
describe('a bottle on a table is open, one on a shelf is closed', () => {
  it('the crown cap goes and a dark mouth is left, on the same mesh', () => {
    // the neck (0.0124 at the mouth) under a crown (0.0153, 0.0149), and its lid
    const ring = (y: number, r: number) => [[r, y, 0], [0, y, r], [-r, y, 0], [0, y, -r]], P = [...ring(0, 0.03), ...ring(0.172, 0.0135), ...ring(0.226, 0.0124), ...ring(0.222, 0.0153), ...ring(0.23, 0.0149), ...ring(0.2325, 0.0122)]
    const g = new THREE.BufferGeometry(), I: number[] = [], wall = (a: number, b: number) => { for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; I.push(a * 4 + i, b * 4 + i, a * 4 + j, a * 4 + j, b * 4 + i, b * 4 + j) } }
    wall(0, 1); wall(1, 2); wall(3, 4); wall(4, 5); I.push(20, 21, 22, 20, 22, 23)
    g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(P.flatMap(q => [0.5, q[1]!]), 2)); g.setIndex(I)
    const o = openBottle(g), used = new Set(Array.from(o.getIndex()!.array)), top = Math.max(...[...used].map(i => o.getAttribute('position').getY(i)))
    expect(top).toBeLessThanOrEqual(0.2261); expect([...used].some(i => i >= 12 && i < 20)).toBe(false); expect([...used].filter(i => i >= 20).length).toBe(4)
    expect(o.getIndex()!.count).toBe(54); expect(g.getIndex()!.count).toBe(I.length); expect(CAP_FROM).toBeGreaterThan(0.9)
  })
  it('is what our bottle really is, and only the table asks for it', () => {
    const d = readFileSync('lib/life/rush-render/look/district.ts', 'utf8'); expect(d).toMatch(/productProp\(id\)[^\n]*open: true/)
    expect(readFileSync('lib/life/rush-render/look/hallBowl.ts', 'utf8')).not.toContain('open: true')
  })
})
describe('his own front and his own look', () => {
  it('no bin and no bag stand by his door', () => {
    const d = readFileSync('lib/life/rush-render/look/district.ts', 'utf8'); expect(Number(/HOME_CLEAR = (\d+)/.exec(d)![1])).toBeGreaterThanOrEqual(12)
    expect(d.indexOf('for (const l of [bins, bags])')).toBeLessThan(d.indexOf("THINGS.stand('bin'"))
  })
  it('a talk that opens under his finger does not take the look from him: a new finger always takes it over', () => {
    const h = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8'); expect(h).not.toMatch(/onLookDown[^\n]*if \(lookPtr\.current\.id !== -1\) return/)
    expect(h).toMatch(/next\.screen !== 'playing'\) \{ stick\.current = [^\n]*lookPtr\.current = \{id: -1/)
  })
})
