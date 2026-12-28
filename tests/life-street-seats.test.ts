import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {cityLevel} from '@/lib/life/hood/district/level'
import {hoodLevel, type HoodClub} from '@/lib/life/hood/level'
import {seatProp} from '@/lib/life/hood/district/streetSeats'
import {openGround} from '@/lib/life/rush/sim'
import type {District} from '@/lib/life/hood/district/build'

describe('LIFE · the seated city (cafés and the beach)', () => {
  for (const id of ['hapoel-tel-aviv', 'panathinaikos']) it(id + ': terraces with sitters on open ground, the furniture under each', () => {
    const raw = JSON.parse(readFileSync('public/life/city/' + id + '.json', 'utf8')) as District
    const base = hoodLevel({id, cast: {}, skin: {}} as unknown as HoodClub, 1)
    const l = cityLevel(base, raw, 1), seats = l.hood!.city!.seats!
    expect(seats.cafes.length).toBeGreaterThan(2)
    const benches = l.hood!.court!.benches
    // (the court's three sit on its own benches: courtFolk.ts, life-court-folk.test.ts)
    const onBench = (s: {x: number; z: number}) => benches.some(b => s.x > b.x0 && s.x < b.x1 && s.z > b.z0 && s.z < b.z1)
    const sitters = l.standers.filter(s => s.sit && !onBench(s))
    expect(l.standers.filter(s => s.sit && onBench(s))).toHaveLength(3)
    // (one chair is Dad's own, at the table by his door: he is the story's, not one of the crowd)
    expect(l.hood!.people.filter(p => p.seat)).toHaveLength(1)
    expect(sitters.length).toBe([...seats.cafes, ...seats.beach].reduce((n, t) => n + t.seats.length, 0) - 1)
    // every sitter where a body may stand: never moved off his chair
    for (const s of sitters) expect(openGround(l, s.x, s.z)).toBe(true)
    // the same seed lays the same city
    const again = cityLevel(base, raw, 1).hood!.city!.seats!
    expect(again).toEqual(seats)
  }, 120000)
  it('Tel Aviv has its beach', () => {
    const raw = JSON.parse(readFileSync('public/life/city/hapoel-tel-aviv.json', 'utf8')) as District
    const l = cityLevel(hoodLevel({id: 'hapoel-tel-aviv', cast: {}, skin: {}} as unknown as HoodClub, 1), raw, 1)
    expect(l.hood!.city!.seats!.beach.length).toBeGreaterThan(0)
  }, 120000)
  it('the decade chooses the chair', () => {
    expect(seatProp(1983)).toBe('wooden-chair')
    expect(seatProp(1995)).toBe('monobloc')
    expect(seatProp(null)).toBe('monobloc')
  })
})
