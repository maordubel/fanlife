import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {hoodLevel} from '@/lib/life/hood/level'
import {cityLevel} from '@/lib/life/hood/district/level'
import type {District} from '@/lib/life/hood/district/build'
import {busLanes, laneAt, onRoad} from '@/lib/life/hood/district/footprints'
import {BUS, busAt, cumOf, lineOf, passed, rideFrom, rideClock, rideTo, shelterOf} from '@/lib/life/hood/district/bus'
import {WALK} from '@/lib/life/hood/district/busNet'
import archiveEl from '@/lib/life/hood/i18n/archive.el.json'
import {stopNames} from '@/lib/life/hood/i18n/archive'
import {overBus, roofsNear} from '@/lib/life/hood/cinema/drone'
import {sorted} from '@/components/clubs/life/hood/BusSheet'

/** the bus covers the whole map, with a short walk to it from anywhere (owner, 24.12.2026) */
for (const club of ['hapoel-tel-aviv', 'panathinaikos']) describe(`${club}: the bus over the whole map`, () => {
  // as he meets it in the game: the shelters on their pavements
  const d = cityLevel(hoodLevel({id: club, skin: {} as never, cast: {}, given: {}, nights: {}, things: null, born: club === 'panathinaikos' ? 1963 : 1976} as never, 1), JSON.parse(readFileSync(`public/life/city/${club}.json`, 'utf8')) as District, 1).hood!.city!.district, bus = d.bus!, cum = cumOf(bus.line), at = bus.stops.map((_, i) => shelterOf(bus, cum, i))
  const near = (p: {x: number; z: number}) => Math.min(...at.map(s => Math.hypot(s.x - p.x, s.z - p.z)))
  it('has a stop a short walk from every place and from almost every street', () => {
    for (const r of d.rooms) expect(near(r.door), r.id).toBeLessThan(WALK + 25)
    const b = d.bounds, pts = d.streets.flatMap(s => s.p).filter(p => p.x > b.x0 + 4 && p.x < b.x1 - 4 && p.z > b.z0 + 4 && p.z < b.z1 - 4), walks = pts.map(near)
    expect(walks.filter(m => m > WALK + 25).length / walks.length).toBeLessThan(0.03); expect(walks.reduce((a, m) => a + m, 0) / walks.length).toBeLessThan(95)
  })
  it('rides between any two stops over the roads, without a jump, in a few seconds', () => {
    const ends = bus.stops.map((_, i) => i)
    for (const i of ends) for (const j of ends) { if (i === j || (i + j) % 3) continue
      const w = lineOf(bus, i, j), long = w.cum.at(-1)!, far = (a: {x: number; z: number}, q: {x: number; z: number}) => Math.hypot(a.x - q.x, a.z - q.z)
      expect(far(w.line[0]!, bus.stops[i]!.at), `${i} ${j}`).toBeLessThan(32); expect(far(w.line.at(-1)!, bus.stops[j]!.at)).toBeLessThan(32); expect(long).toBeGreaterThan(50)
      const r = rideTo(bus, i, j); expect(r.dur).toBeGreaterThanOrEqual(BUS.minRide); expect(r.dur).toBeLessThanOrEqual(BUS.maxRide)
      const p = passed(bus, i, j, w); expect(p[0]).toEqual({i, k: 0}); expect(p.at(-1)).toEqual({i: j, k: 1}) }
  })
  it('offers the stop nearest the place he is after', () => { const g = d.rooms.find(r => r.id === 'ground')!.door, to = rideFrom(bus, 0, g, cum).to; expect(Math.hypot(at[to]!.x - g.x, at[to]!.z - g.z)).toBeCloseTo(near(g), 5) })
  it('names every stop, and no two alike', () => { const names = stopNames(bus.stops, 1997, (k, v) => k + (v?.n ?? '')); expect(names.every(Boolean)).toBe(true); expect(new Set(names).size).toBe(names.length); expect(names.some(n => /LRT/.test(n))).toBe(false); expect(names.some(n => /[Α-Ωα-ω]/.test(n))).toBe(false)
    // and in Greek letters on a Greek screen: the map's own Greek, or the table's (31.12.2026)
    for (const s of bus.stops) if (s.name && !/[Α-Ωα-ω]/.test(s.name)) expect((archiveEl as Record<string, string>)['arc.' + s.name], s.name).toMatch(/[Α-Ωα-ω]/) })
  it('drives inside its road, clear of the cars at the kerbs', () => { let out = 0, n = 0
    for (let i = 0; i < bus.stops.length; i += 4) { const w = lineOf(bus, i, (i + 5) % bus.stops.length), l = busLanes(d, w.line, w.cum); for (let u = 6; u < w.cum.at(-1)! - 6; u += 6) { const off = laneAt(l, u), p = busAt(w.line, w.cum, u), half = onRoad(d, p.x, p.z, 0)?.over ?? 0; n++; if (half > 1.5 && off + 1.25 > half + 0.2) out++; if (half > 3.6 && half < 5 && off + 1.25 > half - 1.7) out++ } }
    expect(out / n, `${out} of ${n}`).toBeLessThan(0.03) })
  it('never flies the lens through a house', () => { let n = 0, hits = 0
    for (let i = 0; i < bus.stops.length; i += 3) { const w = lineOf(bus, i, (i + 7) % bus.stops.length), end = w.cum.at(-1)!; for (let u = 4; u < end; u += 8) { const {at: eye} = overBus(w.line, w.cum, u, false, Math.min(1, Math.min(u, end - u) / (end / 4))); n++; if (roofsNear(d.buildings, eye, 2)(eye.x, eye.z, 0) > eye.y) hits++ } }
    expect(hits / n, `${hits} of ${n}`).toBeLessThan(0.02) })
})
it('the chooser puts his errand first, then the stops beside places he knows, near ones first', () => {
  const s = (i: number, m: number, by: string[] = []) => ({i, m, by, name: String(i)})
  expect(sorted([s(0, 0), s(1, 50), s(2, 900, ['x']), s(3, 400), s(4, 300, ['y']), s(5, 1200)], 0, 5).map(q => q.i)).toEqual([5, 4, 2, 1, 3])
})

describe('the ride waits for him', () => {
  it('a pause is not a part of the way, and an ordinary frame is', () => {
    const on = rideClock({t0: 10, at: 13}, 13.02); expect(on).toEqual({t0: 10, at: 13.02})
    const back = rideClock({t0: 10, at: 13}, 73); expect(back.at - back.t0).toBeCloseTo(3.5)
  })
})
