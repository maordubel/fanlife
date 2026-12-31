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
      // the ground's gate opens on its own forecourt, a step in from the pavement (rule life-round-the-ground)
      expect(onStreet).toBeLessThan(r.id === 'ground' ? 6 : 1)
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
  const {cumOf, shelterOf, lineStops, stopNear, rideFrom, BUS} = await import('@/lib/life/hood/district/bus')
  it('stands at a shelter, rides to the next stop toward the ground, and back from the last', () => {
    const d = JSON.parse(readFileSync('public/life/city/hapoel-tel-aviv.json', 'utf8')) as District
    const b = d.bus!, cum = cumOf(b.line)
    const s0 = shelterOf(b, cum, 0), last = lineStops(b).length - 1
    expect(stopNear(b, cum, s0.x, s0.z)).toBe(0)
    expect(stopNear(b, cum, s0.x + 30, s0.z + 30)).toBe(null)
    expect(rideFrom(b, 0).to).toBe(1)
    expect(rideFrom(b, last).to).toBe(last - 1)
    const r = rideFrom(b, 1); expect(r.dur).toBeGreaterThanOrEqual(BUS.minRide); expect(r.dur).toBeLessThanOrEqual(BUS.maxRide)
  })
})

import {sightAt, sightsOf} from '@/lib/life/hood/district/sights'
import {readFileSync as readJson} from 'node:fs'
describe('the walk\'s sights (district/sights.ts)', () => {
  const tlv = JSON.parse(readJson('public/life/city/hapoel-tel-aviv.json', 'utf8'))
  const pao = JSON.parse(readJson('public/life/city/panathinaikos.json', 'utf8'))
  it('Tel Aviv shows the sea, the promenade, the clock and the floodlights; Athens Lycabettus and the floodlights', () => {
    expect(sightsOf(tlv).map(s => s.id).sort()).toEqual(['clock', 'floodlights', 'hartov', 'kiss', 'promenade', 'sea'])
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

/**
 * The GIS audit ratchet (scripts/life/city/gis-audit.py, report docs/life/gis-audit.md, 20.12.2026). Each list holds
 * the faults the audit found and the game's own functions confirm. Nothing new may appear; when the city branch fixes
 * one, strike it off here (a list may only shrink). The geometry itself is fixed elsewhere, never in this test.
 */
describe('the GIS audit ratchet: doors, walled-off streets and bus shelters', async () => {
  const {hoodLevel} = await import('@/lib/life/hood/level')
  const {cityLevel} = await import('@/lib/life/hood/district/level')
  const {onRoad} = await import('@/lib/life/hood/district/footprints')
  const {openGround} = await import('@/lib/life/rush/sim')
  const {cumOf, shelterOf, wayAt} = await import('@/lib/life/hood/district/bus')
  const KNOWN: Record<string, {doorOnRoad: string[]; walledStreets: number[]; shelterWrongSide: number[]; shelterOnRoad: number[]; shelterNotWalkable: number[]}> = {
    'hapoel-tel-aviv': {doorOnRoad: [], walledStreets: [], shelterWrongSide: [], shelterOnRoad: [], shelterNotWalkable: []},
    'panathinaikos': {doorOnRoad: [], walledStreets: [], shelterWrongSide: [], shelterOnRoad: [], shelterNotWalkable: []},
  }
  for (const id of CLUBS) it(`${id}: no fault beyond the audit's list`, () => {
    const d = JSON.parse(readFileSync(`public/life/city/${id}.json`, 'utf8')) as District
    const L = cityLevel(hoodLevel({id, skin: {} as never, cast: {}, given: {}, nights: {}, things: null, born: 1980} as never, 1), d, 1)
    const D = L.hood!.city!.district, k = KNOWN[id]!
    // 1. a room's door inside a carriageway, kerb to kerb
    const onRoadDoors = D.rooms.filter(r => onRoad(D, r.door.x, r.door.z, 0)).map(r => r.id).sort()
    for (const r of onRoadDoors) expect(k.doorOnRoad, `new door on the road: ${r}`).toContain(r)
    // 2. a mapped street whose ground cannot be reached from the start (flood fill over the game's own mask, half a metre a cell)
    const C = 0.5, b = D.bounds, W = Math.ceil((b.x1 - b.x0) / C), H = Math.ceil((b.z1 - b.z0) / C)
    const open = new Uint8Array(W * H)
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) open[j * W + i] = openGround(L, b.x0 + (i + 0.5) * C, b.z0 + (j + 0.5) * C) ? 1 : 0
    const cellOf = (x: number, z: number) => { const i = Math.floor((x - b.x0) / C), j = Math.floor((z - b.z0) / C); return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i }
    const seen = new Uint8Array(W * H), q = [cellOf(L.start.x, L.start.z)]; seen[q[0]!] = 1
    while (q.length) { const c = q.pop()!, i = c % W; for (const n of [c - 1, c + 1, c - W, c + W]) if (n >= 0 && n < W * H && Math.abs((n % W) - i) <= 1 && open[n] && !seen[n]) { seen[n] = 1; q.push(n) } }
    const walled = D.streets.filter(s => { let any = false, out = false
      for (let i = 0; i + 1 < s.p.length; i++) { const a = s.p[i]!, c = s.p[i + 1]!, n = Math.ceil(Math.hypot(c.x - a.x, c.z - a.z)); for (let t = 0; t <= n; t++) { const cell = cellOf(a.x + (c.x - a.x) * t / n, a.z + (c.z - a.z) * t / n); if (cell >= 0 && open[cell]) { any = true; if (seen[cell]) return false; out = true } } }
      return any && out }).map(s => s.id)
    for (const s of walled) expect(k.walledStreets, `new street walled off from the network: OSM ${s}`).toContain(s)
    // 3. the shelters: on the real pole's side, off the asphalt, and somewhere he can stand
    const bus = D.bus!, cum = cumOf(bus.line)
    bus.stops.forEach((st, i) => {
      const sh = shelterOf(bus, cum, i), p = wayAt(bus, cum, i), q2 = {x: p.x + Math.sin(p.ry), z: p.z + Math.cos(p.ry)}
      const side = (x: number, z: number) => (q2.x - p.x) * (z - p.z) - (q2.z - p.z) * (x - p.x)
      const off = Math.abs(side(st.at.x, st.at.z)) / (Math.hypot(q2.x - p.x, q2.z - p.z) || 1)
      if (st.osm && off >= 1.5 && Math.sign(side(sh.x, sh.z)) !== Math.sign(side(st.at.x, st.at.z))) expect(k.shelterWrongSide, `shelter of ${st.name} on the wrong side`).toContain(st.osm)
      if (onRoad(D, sh.x, sh.z, 0)) expect(k.shelterOnRoad, `shelter ${i} (${st.name}) on the road`).toContain(i)
      if (!openGround(L, sh.x, sh.z)) expect(k.shelterNotWalkable, `shelter ${i} (${st.name}) not walkable`).toContain(i)
    })
  })
})
