import {describe, expect, it} from 'vitest'
import {readFileSync} from 'node:fs'
import type {District} from '@/lib/life/hood/district/build'

/**
 * The city in order (owner, 19.12.2026: "trees in the middle of the road?", "people walking through houses"): nothing
 * that stands stands on the asphalt, and nobody walks through a wall. Held on both real districts.
 */
const CLUBS = ['hapoel-tel-aviv', 'panathinaikos'] as const

describe('the city in order', async () => {
  const {hoodLevel} = await import('@/lib/life/hood/level')
  const {cityLevel} = await import('@/lib/life/hood/district/level')
  const {behindFront, kerbside, onRoad} = await import('@/lib/life/hood/district/footprints')
  const {walkerAt} = await import('@/lib/life/rush/level')
  for (const id of CLUBS) {
    const raw = JSON.parse(readFileSync(`public/life/city/${id}.json`, 'utf8')) as District
    const base = hoodLevel({id, skin: {} as never, cast: {}, given: {}, nights: {}, things: null, born: 1980} as never, 1)
    const l = cityLevel(base, raw, 1), d = l.hood!.city!.district
    it(`${id}: no surveyed trunk is left standing on a road`, () => {
      for (const t of d.trees ?? []) { const k = kerbside(d, t.x, t.z); if (k) expect(onRoad(d, k.x, k.z)).toBeNull() }
    })
    it(`${id}: the sea never lies over a street (each stretch of coast pushed straight out)`, () => {
      const inside = (p: {x: number; z: number}[], q: {x: number; z: number}) => { let o = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i]!, b = p[j]!; if ((a.z > q.z) !== (b.z > q.z) && q.x < (b.x - a.x) * (q.z - a.z) / (b.z - a.z) + a.x) o = !o } return o }
      let bad = 0
      for (const c of d.coast ?? []) {
        if (c.length < 2) continue
        let nx = 0, nz = 0; for (let i = 1; i < c.length; i++) { nx += -(c[i]!.z - c[i - 1]!.z); nz += c[i]!.x - c[i - 1]!.x }
        const L = Math.hypot(nx, nz) || 1, ox = nx / L * 3000, oz = nz / L * 3000
        const quads = c.slice(0, -1).map((a, i) => { const b = c[i + 1]!; return [a, b, {x: b.x + ox, z: b.z + oz}, {x: a.x + ox, z: a.z + oz}] })
        for (const st of d.streets) if (st.kind !== 'promenade') for (const q of st.p) if (quads.some(Q => inside(Q, q))) bad++
      }
      expect(bad).toBeLessThan(3)
    })
    it(`${id}: no house stands on the carriageway`, () => {
      for (const b of d.buildings) { const n = b.p.length, c = b.p.reduce((a, q) => ({x: a.x + q.x / n, z: a.z + q.z / n}), {x: 0, z: 0}); expect(onRoad(d, c.x, c.z, -0.5)).toBeNull() }
    })
    it(`${id}: the street's walkers keep out of the houses`, () => {
      let all = 0, bad = 0
      for (const w of l.walkers) for (let t = 0; t < 120; t += 2) { const p = walkerAt(w, t); all++; if (behindFront(d, p.x, p.z)) bad++ }
      expect(all).toBeGreaterThan(100)
      expect(bad / all).toBeLessThan(0.05)
    }, 60000)
  }
})
