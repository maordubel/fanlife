import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {groundArt, houseBands, groundView, nameOn, rimName, treeDots} from '@/lib/life/hood/map/cityArt'
import type {District} from '@/lib/life/hood/district/build'

const load = (c: string) => JSON.parse(readFileSync(`public/life/city/${c}.json`, 'utf8')) as District
describe('the ground on the overhead map', () => {
  for (const club of ['hapoel-tel-aviv', 'panathinaikos']) it(`${club}: stands up as a bowl round its pitch, with its gates`, () => {
    const g = groundArt(load(club), 1986)!
    expect(g).toBeTruthy(); expect(g.far.every(Boolean) && g.near.every(Boolean)).toBe(true)
    for (const k of ['pitch', 'lines', 'wall', 'band', 'plaza', 'goals'] as const) expect(g[k].length, k).toBeGreaterThan(20)
    expect(g.gates).toHaveLength(2); expect(g.masts).toHaveLength(4)
    expect(JSON.stringify(g)).not.toContain('NaN')
  })
  it('Bloomfield is the ground of its year: no roof in 1986, a roof from 1993, no masts after the rebuild', () => {
    const d = load('hapoel-tel-aviv')
    expect(groundArt(d, 1986)!.roof).toBeNull(); expect(groundArt(d, 1996)!.roof).toBeTruthy()
    const now = groundArt(d, 2022)!; expect(now.masts).toHaveLength(0); expect(now.trusses).toHaveLength(2); expect(now.board).toBeNull()
  })
  it('draws the houses in few paths and every tree once', () => {
    const d = load('hapoel-tel-aviv'), b = houseBands(d.buildings)
    expect(b.length).toBeLessThanOrEqual(26); expect(b.every(x => x.lit && x.shadow)).toBe(true)
    expect(treeDots(d.trees ?? []).reduce((n, t) => n + t.base.split('M').length - 1, 0)).toBe((d.trees ?? []).length)
  })
  it('close up draws only the houses round the view, whole: windows, slopes, and nothing broken', () => {
    for (const c of ['hapoel-tel-aviv', 'panathinaikos']) { const d = load(c), at = {x: 0, z: -500}
      const b = houseBands(d.buildings, 28, q => Math.abs(q.x - at.x) > 160 || Math.abs(q.z - at.z) > 200, true)
      expect(b.length).toBeGreaterThan(3); expect(b.map(x => x.close!.windows).join('').length).toBeGreaterThan(500)
      expect(JSON.stringify(b)).not.toMatch(/NaN|Infinity/); expect(JSON.stringify(b).length).toBeLessThan(1_500_000) }
  })
  it('a street name lies along its street and is never upside down', () => {
    for (const p of [[{x: 0, z: 0}, {x: 40, z: 40}], [{x: 40, z: 40}, {x: 0, z: 0}], [{x: 0, z: 40}, {x: 0, z: 0}]]) { const n = nameOn(p, () => true)!; expect(Math.abs(n.turn)).toBeLessThanOrEqual(90); expect(n.long).toBeGreaterThan(30) }
    expect(nameOn([{x: 0, z: 0}, {x: 9, z: 0}], () => false)).toBeNull()
    // only the start of a long street is on the paper: it is named there, in half the length
    const all = nameOn([{x: 0, z: 0}, {x: 400, z: 0}], () => true)!, part = nameOn([{x: 0, z: 0}, {x: 400, z: 0}], v => v.x < 150)!
    expect(all.at.x).toBe(200); expect(part.at.x).toBe(100); expect(part.long).toBeCloseTo(all.long / 2)
  })
  it('the ground, tapped, is whole on the paper with its name on the screen, on a small phone and a tall one', () => {
    for (const size of [60, 85, 120]) for (const [w, h] of [[375, 560], [390, 844], [430, 932]] as const) {
      const s = groundView(size, w, h * 0.62), y = rimName(h * 0.34, size * 0.62 * s)
      expect(size * s, `${size} ${w}`).toBeLessThanOrEqual(w * 0.81); expect(y).toBeGreaterThanOrEqual(118); expect(y).toBeLessThan(h * 0.34) }
    expect(rimName(-200, 100)).toBe(-300)
  })
})
