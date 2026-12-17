import {describe, expect, it} from 'vitest'
import {existsSync, readFileSync} from 'node:fs'
import {inPoly, nearestOn} from '@/lib/life/hood/district/build'
import type {District} from '@/lib/life/hood/district/build'

const CLUBS = ['hapoel-tel-aviv', 'panathinaikos']
describe('LIFE city district (real map, 17.12.2026)', () => {
  it('geometry helpers', () => {
    expect(inPoly([{x: 0, z: 0}, {x: 10, z: 0}, {x: 10, z: 10}, {x: 0, z: 10}], {x: 5, z: 5})).toBe(true)
    expect(nearestOn([{x: 0, z: 0}, {x: 10, z: 0}], {x: 5, z: 3}).d).toBeCloseTo(3)
  })
  for (const club of CLUBS) it(`${club}: rooms stand on real streets, never inside green, ground ahead (−z)`, () => {
    expect(existsSync(`public/life/city/${club}.json`)).toBe(true)
    const d = JSON.parse(readFileSync(`public/life/city/${club}.json`, 'utf8')) as District
    expect(d.licence).toMatch(/OpenStreetMap/)
    // the bus runs real roads between real stops
    expect(d.bus?.line.length ?? 0).toBeGreaterThan(5)
    expect(d.bus!.stops.length).toBeGreaterThanOrEqual(2)
    if (club === 'hapoel-tel-aviv') expect(d.bus!.stops.filter(s => s.name).length).toBeGreaterThanOrEqual(3)
    const ids = new Set(d.rooms.map(r => r.id))
    for (const id of ['home', 'ground', 'kiosk', 'school', 'pitch', 'cafe', 'club-store', 'fanlife-store']) expect(ids.has(id as never)).toBe(true)
    const ground = d.rooms.find(r => r.id === 'ground')!
    expect(ground.at.z).toBeLessThan(-400)
    expect(Math.abs(ground.at.x)).toBeLessThan(120)
    for (const r of d.rooms) {
      if (r.basis === 'design') expect(d.green.some(g => inPoly(g.p, r.at))).toBe(false)
      const onStreet = Math.min(...d.streets.filter(s => s.cls !== 'pedestrian').map(s => nearestOn(s.p, r.door).d - (s.road / 2 + s.walk)))
      expect(onStreet).toBeLessThan(1)
    }
  })
})

describe('the hood on the real district (round 1)', async () => {
  const {hoodLevel} = await import('@/lib/life/hood/level')
  const {cityLevel} = await import('@/lib/life/hood/district/level')
  const {inArea} = await import('@/lib/life/rush/level')
  for (const id of CLUBS) it(`${id}: start, goal, rooms and people stand where he can walk`, () => {
    const d = JSON.parse(readFileSync(`public/life/city/${id}.json`, 'utf8')) as District
    const base = hoodLevel({id, skin: {} as never, cast: {}, given: {}, nights: {}, things: null, born: 1980} as never, 1)
    const l = cityLevel(base, d, 1)
    expect(l.paths!.length).toBeGreaterThan(200)
    expect(l.crossings).toEqual([])
    expect(inArea(l, l.start.x, l.start.z)).toBe(true)
    expect(inArea(l, l.goal.x, l.goal.z)).toBe(true)
    // every room's door is walkable from the street
    const doors = [l.hood!.home!.door, ...Object.values(l.hood!.venues ?? {}).map(v => v!.door), l.hood!.shops!.club.door, l.hood!.shops!.fanlife.door]
    for (const p of doors) expect(inArea(l, p.x, p.z), JSON.stringify(p)).toBe(true)
    // the walk to the ground is the real length
    expect(l.length).toBeGreaterThan(id === 'hapoel-tel-aviv' ? 900 : 450)
    expect(l.cars.length).toBeGreaterThan(20)
    // every room has its own lot: no two plans overlap
    const H = l.hood!, lots = [H.yard!.lot, H.court!.lot, ...(H.hall ? [H.hall.lot] : []), H.shops!.club.lot, H.shops!.fanlife.lot, ...Object.values(H.venues!).map(v => v!.lot)]
    for (let i = 0; i < lots.length; i++) for (let j = i + 1; j < lots.length; j++) { const a = lots[i]!, b = lots[j]!; expect(a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0).toBe(false) }
    for (const p of l.hood!.people) expect(Math.hypot(p.x - l.start.x, p.z - l.start.z)).toBeLessThan(1500)
  })
})

describe('the bus (owner: public transport, a short ride)', async () => {
  const {cumOf, beside, stopNear, rideFrom, BUS} = await import('@/lib/life/hood/district/bus')
  it('stands at a shelter, rides to the next stop toward the ground, and back from the last', () => {
    const d = JSON.parse(readFileSync('public/life/city/hapoel-tel-aviv.json', 'utf8')) as District
    const b = d.bus!, cum = cumOf(b.line)
    const s0 = beside(b.line, cum, b.stops[0]!.d, BUS.shelter)
    expect(stopNear(b, cum, s0.x, s0.z)).toBe(0)
    expect(stopNear(b, cum, s0.x + 30, s0.z + 30)).toBe(null)
    expect(rideFrom(b, 0).to).toBe(1)
    expect(rideFrom(b, b.stops.length - 1).to).toBe(b.stops.length - 2)
    const r = rideFrom(b, 1); expect(r.dur).toBeGreaterThanOrEqual(BUS.minRide); expect(r.dur).toBeLessThanOrEqual(BUS.maxRide)
  })
})

import {sightAt, sightsOf} from '@/lib/life/hood/district/sights'
import {readFileSync as readJson} from 'node:fs'
describe('the walk\'s sights (district/sights.ts)', () => {
  const tlv = JSON.parse(readJson('public/life/city/hapoel-tel-aviv.json', 'utf8'))
  const pao = JSON.parse(readJson('public/life/city/panathinaikos.json', 'utf8'))
  it('Tel Aviv shows the sea, the promenade, the clock and the floodlights; Athens Lycabettus and the floodlights', () => {
    expect(sightsOf(tlv).map(s => s.id).sort()).toEqual(['clock', 'floodlights', 'promenade', 'sea'])
    expect(sightsOf(pao).map(s => s.id).sort()).toEqual(['floodlights', 'lycabettus'])
  })
  it('each sight speaks once', () => {
    const s = sightsOf(tlv), sea = s.find(x => x.id === 'sea')!
    expect(sightAt(s, sea.at.x, sea.at.z, new Set())?.id).toBe('sea')
    expect(sightAt(s, sea.at.x, sea.at.z, new Set(['sea']))?.id ?? null).not.toBe('sea')
  })
  it('the register keeps a later tower off an earlier skyline and the stadium clear', () => {
    expect(tlv.buildings.some((b: {src?: string}) => b.src === 'gis')).toBe(true)
    expect(tlv.trees.length).toBeGreaterThan(500)
    expect(pao.skyline.map((m: {id: string}) => m.id)).toContain('lycabettus')
  })
})
