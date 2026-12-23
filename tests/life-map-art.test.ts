import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {groundArt, houseBands, treeDots} from '@/lib/life/hood/map/cityArt'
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
})
