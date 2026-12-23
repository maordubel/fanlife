import fs from 'node:fs'
import {describe, expect, it} from 'vitest'
import type {District} from '@/lib/life/hood/district/build'
import {cityLevel} from '@/lib/life/hood/district/level'
import {kerbFit, onRoad, pavementRun} from '@/lib/life/hood/district/footprints'
import {hoodLevel} from '@/lib/life/hood/level'

/** LIFE · whoever walks a street walks its pavement (23.12.2026: a quarter of Tel Aviv's walk and a third of Athens' was asphalt,
 *  and every sixth walker spent most of his time in the road). A road is crossed, never followed. */
describe('LIFE · passers-by keep to the pavement', () => {
  for (const club of ['hapoel-tel-aviv', 'panathinaikos'] as const) it(club, () => {
    const raw = JSON.parse(fs.readFileSync(`public/life/city/${club}.json`, 'utf8')) as District, L = cityLevel(hoodLevel({id: club, skin: {strings: {}}, cast: {}, born: 1978} as never, 7), raw, 7), d = L.hood!.city!.district
    const seen = new Set<string>(); let road = 0, all = 0; const bad: string[] = []
    for (const w of L.walkers) { const p = w.path!.pts, key = p[0]!.join() + p.at(-1)!.join(); if (seen.has(key)) continue; seen.add(key); let run = 0
      for (let i = 0; i + 1 < p.length; i++) { const l = Math.hypot(p[i + 1]![0] - p[i]![0], p[i + 1]![1] - p[i]![1]), n = Math.max(1, Math.ceil(l * 2))
        for (let k = 0; k < n; k++) { const on = onRoad(d, p[i]![0] + (p[i + 1]![0] - p[i]![0]) * k / n, p[i]![1] + (p[i + 1]![1] - p[i]![1]) * k / n, 0); all += l / n; if (on) { run += l / n; road += l / n; if (run > 14) { bad.push(`${p[i]!.map(v => v.toFixed(0))}`); run = 0 } } else run = 0 } }
      for (const e of [p[0]!, p.at(-1)!]) if (onRoad(d, e[0], e[1], 0)) bad.push(`ends on the road ${e.map(v => v.toFixed(0))}`) }
    expect(bad).toEqual([]); expect(road / all).toBeLessThan(0.12); expect(L.walkers.length).toBeGreaterThan(club === 'panathinaikos' ? 150 : 600)
  }, 60_000)
  it('a line that is all road gives no walk, and a kerb stone stops at the next road', () => {
    const d = {streets: [{road: 7, p: [{x: 0, z: -50}, {x: 0, z: 50}]}]} as unknown as District
    expect(pavementRun(d, [[0, -40], [0, 40]])).toBeNull()
    const w = pavementRun(d, [[-30, 0], [30, 0]])!; expect([w[0]![0], w.at(-1)![0]]).toEqual([-30, 30])
    expect(kerbFit(t => t < 0, 1)).toMatchObject({half: expect.closeTo(0.44, 1)}); expect(kerbFit(() => false, 1)).toBeNull(); expect(kerbFit(() => true, 1)!.half).toBeCloseTo(1)
  })
})
