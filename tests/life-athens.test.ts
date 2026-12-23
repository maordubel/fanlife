import {describe, expect, it} from 'vitest'
import {readFileSync, statSync} from 'node:fs'
import {inPoly, nearestOn, type District} from '@/lib/life/hood/district/build'
import {QUARTERS} from '@/lib/life/hood/district/quarters'
import {groundStood, metroIn, onPlan, PLAN, planPath, quarterArt, unframe, type AthensRaw} from '@/lib/life/hood/map/athens'
import {cityNodes} from '@/components/clubs/life/hood/CityMap'
import {cityOf} from '@/lib/life/hood/city'
import {HOOD_WORDS as WORDS} from '@/lib/life/hood/words'
import {auditQuarter} from '../scripts/life/city/athens-audit'
import type {QuarterFile} from '../scripts/life/city/athens'

const read = <T,>(f: string) => JSON.parse(readFileSync(`public/life/city/${f}.json`, 'utf8')) as T
const far = (a: {x: number; z: number}, b: {x: number; z: number}) => Math.hypot(a.x - b.x, a.z - b.z)

describe('Athens, one map (rule life-athens-map)', () => {
  for (const q of QUARTERS) describe(q.id, () => {
    const d = read<QuarterFile>(`athens/${q.id}`)
    it('every street is reached from its station; no house on a road or in another; the walk is clear', () => {
      const f = auditQuarter(d)
      expect(f.streets).toBeGreaterThan(200); expect(f.houses).toBeGreaterThan(900)
      expect(f.cut).toEqual([]); expect(f.onRoad).toEqual([]); expect(f.nested).toEqual([]); expect(f.blockedWalk).toBe(0)
    }, 60_000)
    it('its places and its ground stand where they stand in Athens; nothing is a stand-in', () => {
      const U = unframe(d)
      q.walk.forEach((p, i) => expect(far(U(d.places[i]!.at), onPlan(p.at)), p.id).toBeLessThan(90))
      expect(d.places.every(p => nearestOn(d.route!, p.at).d < 1)).toBe(true)
      expect(d.buildings.filter(b => b.src === 'fill')).toEqual([])
      expect(d.rooms.every(r => r.basis === 'osm')).toBe(true)
      if (q.ground) { const at = onPlan(q.ground.at); expect(inPoly(d.groundShape!.map(U), at)).toBe(true) } else expect(d.groundShape).toBeNull()
    })
  })
  it('Piraeus keeps its shores; the plan holds all of it and stays light', () => {
    expect(read<District>('athens/piraeus').coast!.length).toBeGreaterThan(2)
    const m = read<AthensRaw>('athens/map'); expect(statSync('public/life/city/athens/map.json').size).toBeLessThan(400_000)
    for (const q of PLAN) { expect(q.station.at.x).toBeGreaterThan(m.bounds.x0); expect(q.station.at.x).toBeLessThan(m.bounds.x1); expect(q.station.at.z).toBeGreaterThan(m.bounds.z0); expect(q.station.at.z).toBeLessThan(m.bounds.z1)
      const near = Math.min(...m.metro.find(l => l.line === q.station.line)!.stops.map(([x, z]) => far({x, z}, q.station.at))); expect(near, q.id).toBeLessThan(260) }
    expect(planPath(m.roads[0]!)).toMatch(/^M-?\d/)
  })
  it('the quarters and Panathinaikos’ own district meet on one plan', () => {
    const p = PLAN.find(q => q.id === 'ampelokipoi')!, art = quarterArt(read<District>('panathinaikos'), p.shift)
    const s = p.station.at; expect(s.x).toBeGreaterThan(art.box.x - 400); expect(s.x).toBeLessThan(art.box.x + art.box.w + 400); expect(s.z).toBeGreaterThan(art.box.y - 400); expect(s.z).toBeLessThan(art.box.y + art.box.h + 400)
    // Leoforos, the real ground, lies inside the drawn district
    const g = onPlan([37.98694, 23.75417]); expect(g.x).toBeGreaterThan(art.box.x); expect(g.x).toBeLessThan(art.box.x + art.box.w)
  })
  it('the railway is drawn as it ran that year', () => {
    const m = read<AthensRaw>('athens/map'), at = (y: number) => metroIn(m, y).map(l => [l.line, l.stops.length])
    expect(at(1970)).toEqual([[1, 20]]); expect(at(2000)).toEqual([[1, 23], [2, 12], [3, 7]]); expect(at(2022)).toEqual([[1, 24], [2, 20], [3, 27]])
    // Line 3 reached the port of Piraeus in 2022, not before
    const port = PLAN.find(q => q.id === 'piraeus')!.station.at, line3 = (y: number) => metroIn(m, y).find(l => l.line === 3)!.stops.some(([x, z]) => far({x, z}, port) < 900)
    expect(line3(2021)).toBe(false); expect(line3(2022)).toBe(true)
  })
  it('Nea Filadelfeia has no ground between the old one and the new', () => {
    const q = PLAN.find(p => p.id === 'nea-filadelfeia')!; expect([1990, 2003, 2004, 2021, 2022].map(y => groundStood(q, y))).toEqual([true, true, false, false, true])
    expect(PLAN.filter(p => p.id !== 'nea-filadelfeia').every(p => groundStood(p, 2010))).toBe(true)
  })
  it('a ground is never drawn as a house, and no place of the city map stands twice', () => {
    const d = read<District>('athens/nea-filadelfeia'), art = quarterArt(d, {x: 0, z: 0}), n = (s: string) => s.split('M').length - 1
    expect(n(art.houses)).toBeLessThan(d.buildings.length); expect(art.ground).not.toBe('')
    for (const club of ['panathinaikos', 'hapoel-tel-aviv']) for (const y of [1986, 2010]) { const ids = cityNodes(cityOf(club)!, y, k => k).map(x => x.id); expect(new Set(ids).size).toBe(ids.length) }
  })
  it('every quarter is named in the three languages', () => {
    const he = JSON.parse(readFileSync('lib/life/hood/i18n/he.json', 'utf8')) as Record<string, string>, el = JSON.parse(readFileSync('lib/life/hood/i18n/el.json', 'utf8')) as Record<string, string>
    for (const q of PLAN) for (const k of [`city.quarter.${q.id}`, `city.quarter.${q.id}.line`]) { expect(WORDS[k], k).toBeTruthy(); expect(he[k], k).toBeTruthy(); expect(el[k], k).toBeTruthy() }
  })
})
