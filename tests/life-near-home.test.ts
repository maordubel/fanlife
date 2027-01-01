/** LIFE · a childhood is a few streets, and Dad sits at his table (owner, 25.12.2026; docs/rules/life-near-home.md) */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {hoodLevel} from '@/lib/life/hood/level'
import {routeTo} from '@/lib/life/hood/district'
import {cityLevel} from '@/lib/life/hood/district/level'
import {comesStep, setOff} from '@/lib/life/hood/district/comes'
import {startHood} from '@/lib/life/hood/run'
import {tableOf, upFrom} from '@/lib/life/hood/district/dadTable'
import {NEAR_MAX} from '@/lib/life/hood/district/nearHome'
import {onRoad} from '@/lib/life/hood/district/footprints'
import {signatureIdle, HOLDS} from '@/lib/life/hood/streetWear'
import type {District} from '@/lib/life/hood/district/build'
import {openGround, streetYawAt} from '@/lib/life/rush/sim'
import {anchorInCity} from '@/lib/life/hood/acts3d'
import {laid} from '@/lib/life/hood/district/clubQuarter'

const file = (n: string) => JSON.parse(readFileSync(`public/life/city/${n}.json`, 'utf8')) as District
const districtOf = (club: string) => laid(file(club), q => file(`athens/${q}`))
const CLUBS = ['hapoel-tel-aviv', 'panathinaikos', 'aek-athens', 'olympiacos']

describe.each(CLUBS)('%s: near his door', club => {
  const raw = districtOf(club)
  const L = cityLevel(hoodLevel({id: club, skin: {}, cast: {}, given: {}, nights: {}, things: null, born: 1976} as never, 1), raw, 1), h = L.hood!, d = h.city!.district
  const walk = (to: {x: number; z: number}) => { const p = routeTo(L, L.start, to); return p.slice(1).reduce((n, q, i) => n + Math.hypot(q.x - p[i]!.x, q.z - p[i]!.z), 0) }
  const who = (id: string) => h.people.find(p => p.id === id)!
  it('the mate, the kiosk, the court and the school are an easy walk', () => {
    expect(walk(who('kiosk'))).toBeLessThan(NEAR_MAX.kiosk!); expect(walk(who('mate'))).toBeLessThan(NEAR_MAX.corner!)
    expect(walk(h.court!.mouth)).toBeLessThan(NEAR_MAX.pitch!); expect(walk(h.yard!.door)).toBeLessThan(NEAR_MAX.school!)
  })
  it('a game asked for at any of them opens beside him, with its whole lane open', () => {
    for (const id of ['home', 'kiosk', 'corner', 'pitch', 'school'] as const) { const r = d.rooms.find(q => q.id === id)!, at = {x: r.door.x + r.face.x * 3, z: r.door.z + r.face.z * 3}
      for (const [kind, lane] of [['carry', 22], ['kick', 11]] as const) { const a = anchorInCity(kind, at, (x, z) => openGround(L, x, z), streetYawAt(L, at.x, at.z), L.paths)
        expect(Math.hypot(a.x - at.x, a.z - at.z), `${id} ${kind}`).toBeLessThan(25)
        for (let v = 0; v <= lane; v += 1) expect(openGround(L, a.x + Math.sin(a.yaw) * v, a.z + Math.cos(a.yaw) * v), `${id} ${kind} ${v}`).toBe(true) } }
  })
  it('each has the address of the street it stands on, and nobody stands on the asphalt', () => {
    for (const id of ['kiosk', 'corner', 'pitch', 'school']) expect(d.rooms.find(r => r.id === id)!.street, id).toBeTruthy()
    for (const p of h.people) { expect(onRoad(d, p.x, p.z, 0), p.id).toBeNull(); expect(openGround(L, p.x, p.z), p.id).toBe(true) }
  })
  it('Dad sits by his own door with a friend across the board, and the way out of the house is free', () => {
    const dad = who('dad'), seat = dad.seat!, t = h.city!.seats!.cafes.find(c => c.board)!
    expect(seat).toBeTruthy(); expect(t.seats).toHaveLength(2); expect(Math.hypot(dad.x - seat.x, dad.z - seat.z)).toBeLessThan(0.01)
    expect(Math.hypot(t.x - L.start.x, t.z - L.start.z)).toBeGreaterThan(1.7); expect(Math.hypot(t.x - L.start.x, t.z - L.start.z)).toBeLessThan(10)
    const friend = t.seats.find(q => Math.hypot(q.x - dad.x, q.z - dad.z) > 0.5)!
    expect(L.standers.filter(s => s.sit && Math.hypot(s.x - friend.x, s.z - friend.z) < 0.01)).toHaveLength(1)
    // one solid body of his, on the chair
    expect(L.standers.filter(s => s.hidden && Math.hypot(s.x - dad.x, s.z - dad.z) < 0.01)).toHaveLength(1)
    // nobody else is drawn on Dad's own chair
    expect(L.standers.some(s => !s.hidden && Math.hypot(s.x - dad.x, s.z - dad.z) < 0.3)).toBe(false)
  })
})
it('he gets up beside his chair and never walks through the table', () => {
  const seat = {x: 0, z: 0.62, face: Math.PI}
  for (let a = 0; a < 24; a++) for (const r of [1.4, 2, 3, 5]) { const boy = {x: Math.cos(a) * r, z: Math.sin(a) * r}, q = upFrom(seat, boy, 0.9)
    expect(Math.hypot(q.x, q.z), `${a}/${r}`).toBeGreaterThan(0.69); expect(Math.hypot(q.x - seat.x, q.z - seat.z)).toBeGreaterThan(0.3) }
})
it('and he is never stood upon the boy: right by the chair he comes to his feet an arm’s length off, on open ground', () => {
  const seat = {x: 0, z: 0.62, face: Math.PI}
  for (let a = 0; a < 24; a++) for (const r of [1.3, 1.6]) { const boy = {x: seat.x + Math.cos(a) * r, z: seat.z + Math.sin(a) * r}; if (Math.hypot(boy.x, boy.z) < 0.95) continue
    const q = upFrom(seat, boy, 0.84, () => true); expect(Math.hypot(q.x - boy.x, q.z - boy.z), `${a}/${r}`).toBeGreaterThan(0.7); expect(Math.hypot(q.x, q.z)).toBeGreaterThan(0.69) }
})
it.each(CLUBS)('%s: he walks over to the boy round the table, and back to his chair', club => {
  const raw = districtOf(club)
  const run = startHood(cityLevel(hoodLevel({id: club, skin: {}, cast: {}, given: {}, nights: {}, things: null, born: 1976} as never, 1), raw, 1)), L = run.level
  const dad = L.hood!.people.find(p => p.id === 'dad')!, seat = {...dad.seat!}, table = tableOf(seat), friend = {x: 2 * table.x - seat.x, z: 2 * table.z - seat.z}
  let tried = 0
  for (let a = 0; a < 8; a++) { const x = table.x + Math.cos(a * Math.PI / 4) * 5, z = table.z + Math.sin(a * Math.PI / 4) * 5; if (!openGround(L, x, z)) continue
    tried++; run.sim.x = x; run.sim.z = z; let c = setOff(run, 'dad'), here = false, near = Infinity
    for (let i = 0; i < 60 * 40 && c; i++) { const s = comesStep(c, run, 1 / 60, false); c = s.c; here ||= s.here; near = Math.min(near, Math.hypot(dad.x - friend.x, dad.z - friend.z)) }
    expect(here, `${a}: came`).toBe(true); expect(c, `${a}: home`).toBeNull(); expect(near, `${a}: through his friend`).toBeGreaterThan(0.35)
    expect(Math.hypot(dad.x - seat.x, dad.z - seat.z)).toBeLessThan(0.02) }
  expect(tried).toBeGreaterThan(2)
}, 60_000)
it('Dad holds nothing in his hands', () => expect(HOLDS[signatureIdle('dad', null, 1982)]).toBeUndefined())
