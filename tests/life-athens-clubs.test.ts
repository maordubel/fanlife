/** LIFE · Athens: three clubs, one map (owner, 31.12.2026; docs/rules/life-athens-three-clubs.md) */
import {existsSync, readFileSync, statSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {hoodLevel} from '@/lib/life/hood/level'
import {routeTo} from '@/lib/life/hood/district'
import {cityLevel} from '@/lib/life/hood/district/level'
import {inPoly, type District} from '@/lib/life/hood/district/build'
import {bareGround} from '@/lib/life/hood/district/bareGround'
import {isSheet, laid, type ClubSheet} from '@/lib/life/hood/district/clubQuarter'
import {ATHENS_CLUBS, quarterOf} from '@/lib/life/hood/district/pilot'
import {districtGates, doorGates} from '@/lib/life/hood/district/standGates'
import {onRoad} from '@/lib/life/hood/district/footprints'
import {hasStreet, isPilot, LIFE_NEXT} from '@/lib/life/hood/pilots'
import {clothOf} from '@/lib/life/rush-render/look/groundDay'
import {doorSign, homeSign, venueSigns} from '@/lib/life/hood/places/venueSigns'
import {ownStop, stopById, stopsIn} from '@/lib/life/hood/quarter/metro'
import type {AthensRaw} from '@/lib/life/hood/map/athens'
import {openGround} from '@/lib/life/rush/sim'

const file = (n: string) => JSON.parse(readFileSync(`public/life/city/${n}.json`, 'utf8')) as District
const HOUSE = {'aek-athens': 'nea-filadelfeia', olympiacos: 'piraeus'} as const

describe.each(LIFE_NEXT)('%s on the one map', club => {
  const sheet = file(club) as unknown as ClubSheet, raw = laid(sheet as never, q => file(`athens/${q}`))
  const L = cityLevel(hoodLevel({id: club, skin: {}, cast: {}, given: {}, nights: {}, things: null, born: 1976} as never, 1), raw, 1), d = L.hood!.city!.district
  const walk = (to: {x: number; z: number}) => { const p = routeTo(L, L.start, to), e = p[p.length - 1]!; expect(Math.hypot(e.x - to.x, e.z - to.z)).toBeLessThan(0.5); return p.slice(1).reduce((n, q, i) => n + Math.hypot(q.x - p[i]!.x, q.z - p[i]!.z), 0) }
  it('keeps only what is its own: the streets and the houses are the quarter’s', () => {
    expect(isSheet(sheet)).toBe(true); expect(sheet.quarter).toBe(HOUSE[club]); expect(sheet).not.toHaveProperty('buildings'); expect(sheet).not.toHaveProperty('streets')
    expect(statSync(`public/life/city/${club}.json`).size).toBeLessThan(24_000)
    expect(quarterOf(d)).toBe(HOUSE[club]) // (what is drawn by the quarter is still drawn once the street is moved into the level)
  })
  it('is earth where the map has nothing, and paved wherever he walks: no street, square, house or gate stands on bare ground', () => {
    const o = bareGround(d), n = o.open.length, bare = (x: number, z: number, r: number) => { let v = 0; for (let i = 0; i < n; i++) if (Math.hypot(o.pos[i * 3]! - x, o.pos[i * 3 + 2]! - z) < r) v = Math.max(v, o.open[i]!); return v }
    expect(n).toBeGreaterThan(300); expect(n).toBeLessThan(26_000); expect(Math.max(...o.open)).toBeCloseTo(1, 5)
    for (const q of d.route) expect(bare(q.x, q.z, 6), `${q.x},${q.z}`).toBeLessThan(0.05)
    for (const r of d.rooms) expect(bare(r.door.x, r.door.z, 5), r.id).toBeLessThan(0.05)
  })
  it('lays the quarter down in true metres: nothing stretched, nothing turned over', () => {
    const {c, s} = sheet.frame; expect(c * c + s * s).toBeCloseTo(1, 6)
    const q = file(`athens/${sheet.quarter}`), one = raw.buildings.find(b => b.p.length > 3)!, there = q.buildings.find(b => b.id === one.id)!
    one.p.forEach((p, i) => { const n = one.p[(i + 1) % one.p.length]!, a = there.p[i]!, b = there.p[(i + 1) % there.p.length]!; expect(Math.abs(Math.hypot(p.x - n.x, p.z - n.z) - Math.hypot(a.x - b.x, a.z - b.z))).toBeLessThan(0.3) })
  })
  it('every place of his life is reached on foot from his door, on open ground and off the asphalt', () => {
    for (const r of d.rooms) { const at = {x: r.door.x + r.face.x * 1.5, z: r.door.z + r.face.z * 1.5}; if (r.id !== 'kiosk') /* (a counter: he stands at it, not in it) */ expect(openGround(L, at.x, at.z), r.id).toBe(true); expect(onRoad(d, r.door.x, r.door.z, 0), r.id).toBeNull(); expect(walk(at), r.id).toBeLessThan(1500) }
    expect(walk(d.rooms.find(r => r.id === 'ground')!.door)).toBeLessThan(1000)
  })
  it('the way in is his family’s gate and the ultras’ end has its own, both on open ground outside the wall', () => {
    const g = districtGates(d as never)!, door = d.rooms.find(r => r.id === 'ground')!.door, dg = doorGates(g, door)
    expect(dg.door).toBe('family'); expect(dg.other?.stand).toBe('ultras')
    for (const q of [door, dg.other!.gate]) { expect(inPoly(d.groundShape!, q)).toBe(false); expect(openGround(L, q.x, q.z)).toBe(true) }
    walk(dg.other!.gate)
  })
  it('no house of the map stands inside the ground', () => {
    for (const b of raw.buildings) expect(inPoly(raw.groundShape!, {x: b.p.reduce((a, q) => a + q.x, 0) / b.p.length, z: b.p.reduce((a, q) => a + q.z, 0) / b.p.length})).toBe(false)
  })
  it('wears its own colours and writes in Greek', () => {
    expect(clothOf(club)).toBeTruthy(); expect(clothOf(club)!.main).not.toBe(clothOf('panathinaikos')!.main)
    const s = venueSigns(club), greek = /^[^a-z]*[Α-Ωα-ωΆ-ώ]/
    for (const t of [...s.cafe, s.tickets, ...s.prices, s.club!, doorSign(club, 'school', 'SCHOOL')!, homeSign(club, 'adult_home', 'home')]) expect(t).toMatch(greek)
  })
  it('goes down to the trains at the station of his own street, and it is on the map’s own line', () => {
    const own = stopById(ownStop(club))!, m = JSON.parse(readFileSync('public/life/city/athens/map.json', 'utf8')) as AthensRaw
    expect(own.quarter).toBe(HOUSE[club]); expect(stopsIn(m, 1985, own.id).some(s => s.id === own.id)).toBe(true); expect(stopsIn(m, 1985, own.id).some(s => s.id === 'ampelokipoi')).toBe(false)
  })
  it('waits: it has a street to stand on and is not opened to a player', () => { expect(hasStreet(club)).toBe(true); expect(isPilot(club)).toBe(false) })
})
it('the three clubs of the city are on it', () => { expect([...ATHENS_CLUBS].sort()).toEqual(['aek-athens', 'olympiacos', 'panathinaikos']); for (const c of ATHENS_CLUBS) expect(existsSync(`public/life/city/${c}.json`)).toBe(true) })
it('draws every landmark on a club’s horizon as itself, never as the plain tower a missing shape falls back to', () => {
  const src = readFileSync('lib/life/rush-render/look/district.ts', 'utf8'), part = src.slice(src.indexOf('const SKY_REACH'), src.indexOf('const AWNINGS'))
  for (const c of [...ATHENS_CLUBS, 'hapoel-tel-aviv']) for (const m of (JSON.parse(readFileSync(`public/life/city/${c}.json`, 'utf8')) as District).skyline ?? []) expect(part, `${c}: ${m.id}`).toContain(`case '${m.glyph}'`)
})
