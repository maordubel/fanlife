import {describe, expect, it} from 'vitest'
import {IN_WORLD, def3d, lensNow, lensOf, newAct3d} from '@/lib/life/hood/acts3d'
import {faceSide, landing, leaned, push, swing, tense, toFace, WAY_IN, type Lens} from '@/lib/life/hood/acts3d/entry'

const him = {x: 0, y: 0, z: 0}, lens = (x: number, z: number, y = 1.4, fov = 50): Lens => ({pos: {x, y, z}, look: {x: 0, y: 1.2, z: 0}, fov})
const steps = (f: (k: number) => Lens) => Array.from({length: 61}, (_, i) => f(i / 60))

describe('the way into a mission is one camera move (docs/rules/life-the-way-in.md)', () => {
  it('goes from the film to the game with no cut, and round him: never through him', () => {
    for (const [a, b] of [[lens(0, 3), lens(0.4, -3.6)], [lens(2, 2), lens(-1, -4)], [lens(-3, 0.2), lens(3, -0.2)], [lens(1, 2), lens(1.4, 3)]] as const) {
      const v = steps(k => swing(a, b, him, k))
      for (const k of ['x', 'y', 'z'] as const) { expect(v[0]!.pos[k]).toBeCloseTo(a.pos[k], 5); expect(v[60]!.pos[k]).toBeCloseTo(b.pos[k], 5); expect(v[60]!.look[k]).toBeCloseTo(b.look[k], 5) }
      for (const p of v) expect(Math.hypot(p.pos.x, p.pos.z), 'through him').toBeGreaterThan(0.75)
      // no jump, and it starts and stops softly
      const go = v.slice(1).map((p, i) => Math.hypot(p.pos.x - v[i]!.pos.x, p.pos.z - v[i]!.pos.z)); expect(Math.max(...go)).toBeLessThan(0.6); expect(go[0]!).toBeLessThan(0.02); expect(go[59]!).toBeLessThan(0.02)
    }
  })
  it('the push only ever goes in, is quickest at the cut, and stops short of the thing', () => {
    const to = {x: 0, y: 1.2, z: -3}, v = steps(k => push(lens(0.4, 3), to, k)), far = v.map(p => Math.hypot(p.pos.x - to.x, p.pos.y - to.y, p.pos.z - to.z))
    for (let i = 1; i < v.length; i++) { expect(far[i]!).toBeLessThanOrEqual(far[i - 1]! + 1e-9); expect(v[i]!.fov).toBeLessThanOrEqual(v[i - 1]!.fov) }
    expect(far[60]!).toBeCloseTo(WAY_IN.close, 3); expect(far[59]! - far[60]!).toBeGreaterThan(far[29]! - far[30]!)
  })
  it('into somebody: to his face from wherever the lens stands, round him and never through his head (25.12.2026: it went through Dad to a bare wall)', () => {
    const eyes = {x: 0, y: 1.65, z: 0}, go = (from: Lens, faces: number, him?: {x: number; y: number; z: number}, at = (_: number) => eyes) => { const side = faceSide(from, eyes, faces); return steps(k => toFace(from, at(k), side, k, him)) }
    for (let i = 0; i < 24; i++) for (const r of [1.8, 2.6, 3.4]) { const w = i / 24 * Math.PI * 2, from = {pos: {x: Math.sin(w) * r, y: 1.9, z: Math.cos(w) * r}, look: {x: 1, y: 1, z: -2}, fov: 50}
      const v = go(from, 0.4), end = v[60]!
      for (const p of v) expect(Math.hypot(p.pos.x, p.pos.y - eyes.y, p.pos.z), 'through him').toBeGreaterThan(0.95)
      for (const k of ['x', 'y', 'z'] as const) { expect(v[0]!.pos[k]).toBeCloseTo(from.pos[k], 5); expect(end.look[k]).toBeCloseTo(eyes[k], 5) }
      const off = Math.atan2(end.pos.x, end.pos.z) - 0.4; expect(Math.abs(Math.atan2(Math.sin(off), Math.cos(off))), 'his face, not the back of his head').toBeLessThan(WAY_IN.turned + 0.01)
      // he is still walking up: the lens goes with him and never changes its mind on the way
      const m = go(from, 0.4, undefined, k => ({x: 0.7 * k, y: 1.65, z: -0.6 * k})); for (let q = 1; q < m.length; q++) expect(Math.hypot(m[q]!.pos.x - m[q - 1]!.pos.x, m[q]!.pos.z - m[q - 1]!.pos.z), 'a jump').toBeLessThan(0.4) }
    // a grown hero stands between the lens and the one he talks to: past his head, not through it, and not at rest behind it
    for (const d of [1, 1.4, 2.2, 3.2]) { const hero = {x: 0, y: 0, z: d}, from = {pos: {x: 0.1, y: 1.9, z: d + 3}, look: {x: 0, y: 1.4, z: 0}, fov: 50}, v = go(from, 0, hero)
      for (const p of v) expect(Math.hypot(p.pos.x - hero.x, p.pos.z - hero.z), `through his own head at ${d} m`).toBeGreaterThan(0.4)
      for (let q = 1; q < v.length; q++) expect(Math.hypot(v[q]!.pos.x - v[q - 1]!.pos.x, v[q]!.pos.z - v[q - 1]!.pos.z), 'a jump').toBeLessThan(0.3) }
  })
  it('the picture after the cut goes on the same way and comes to rest', () => {
    const v = Array.from({length: 40}, (_, i) => landing(40, (i / 39) * WAY_IN.land))
    expect(v[0]!).toBeGreaterThan(48); for (let i = 1; i < v.length; i++) expect(v[i]!).toBeLessThanOrEqual(v[i - 1]!); expect(v[39]).toBe(40)
  })
  it('leans in when it is tight, never by much, and never under an aiming finger or with reduced motion', () => {
    let some = 0
    for (const id of IN_WORLD) {
      const d = def3d(id)
      const u = newAct3d(id, {seed: 5}); if (u.limit > 0) u.t = u.limit - 0.5
      const k = tense(u, d.meter(u)); expect(k, id).toBeGreaterThanOrEqual(0); expect(k, id).toBeLessThanOrEqual(1)
      const a = lensOf(u, 0.5), b = lensNow(u, 0.5), c = lensNow(u, 0.5, undefined, true)
      expect(Math.hypot(a.at.u - b.at.u, a.at.y - b.at.y, a.at.v - b.at.v) / Math.hypot(a.at.u - a.look.u, a.at.y - a.look.y, a.at.v - a.look.v), id).toBeLessThan(0.09)
      expect(b.fov, id).toBeGreaterThan(a.fov * 0.92)
      if (d.plane(u)) expect(b, `${id} is aimed at`).toEqual(a); else if (k > 0.5) { some++; expect(b.fov, id).toBeLessThan(a.fov) }
      if (id !== ('roof-antenna' as string) && u.kind !== 'roof') expect(c, `${id} with reduced motion`).toEqual(a)
    }
    expect(some).toBeGreaterThan(5)
    const c = {at: {u: 0, y: 1.6, v: -4}, look: {u: 0, y: 1, v: 2}, fov: 50, rate: 4}; expect(leaned(c, 0, 3)).toBe(c)
  })
})
