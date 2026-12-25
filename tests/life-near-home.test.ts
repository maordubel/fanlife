/** LIFE · a childhood is a few streets, and Dad sits at his table (owner, 25.12.2026; docs/rules/life-near-home.md) */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {hoodLevel} from '@/lib/life/hood/level'
import {routeTo} from '@/lib/life/hood/district'
import {cityLevel} from '@/lib/life/hood/district/level'
import {upFrom} from '@/lib/life/hood/district/dadTable'
import {NEAR_MAX} from '@/lib/life/hood/district/nearHome'
import {onRoad} from '@/lib/life/hood/district/footprints'
import {signatureIdle, HOLDS} from '@/lib/life/hood/streetWear'
import type {District} from '@/lib/life/hood/district/build'
import {openGround} from '@/lib/life/rush/sim'

describe.each(['hapoel-tel-aviv', 'panathinaikos'])('%s: near his door', club => {
  const raw = JSON.parse(readFileSync(`public/life/city/${club}.json`, 'utf8')) as District
  const L = cityLevel(hoodLevel({id: club, skin: {}, cast: {}, given: {}, nights: {}, things: null, born: 1976} as never, 1), raw, 1), h = L.hood!, d = h.city!.district
  const walk = (to: {x: number; z: number}) => { const p = routeTo(L, L.start, to); return p.slice(1).reduce((n, q, i) => n + Math.hypot(q.x - p[i]!.x, q.z - p[i]!.z), 0) }
  const who = (id: string) => h.people.find(p => p.id === id)!
  it('the mate, the kiosk, the court and the school are an easy walk', () => {
    expect(walk(who('kiosk'))).toBeLessThan(NEAR_MAX.kiosk!); expect(walk(who('mate'))).toBeLessThan(NEAR_MAX.corner!)
    expect(walk(h.court!.mouth)).toBeLessThan(NEAR_MAX.pitch!); expect(walk(h.yard!.door)).toBeLessThan(NEAR_MAX.school!)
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
it('Dad holds nothing in his hands', () => expect(HOLDS[signatureIdle('dad', null, 1982)]).toBeUndefined())
