import {describe, expect, it} from 'vitest'
import {SEATS, TRIP, WAYS, liftOffered, tripEnd, tripFlag, tripKept, tripKeys, tripNow, tripsKept, waysOpen} from '@/lib/life/hood/trip'
import {hoodWord} from '@/lib/life/hood/words'

describe('LIFE · the away list (lib/life/hood/trip.ts) — the way, and one place short', () => {
  it('is up once a year, in the week, from sixteen, never over a chapter', () => {
    const o = {age: 17, matchday: false, busy: false, flags: {}}
    expect(tripNow(o)).toBe(true); expect(tripNow({...o, age: TRIP.from - 1})).toBe(false); expect(tripNow({...o, age: TRIP.to + 1})).toBe(false)
    expect(tripNow({...o, matchday: true})).toBe(false); expect(tripNow({...o, busy: true})).toBe(false)
    expect(tripNow({...o, flags: {[tripFlag(17)]: 'coach:give'}})).toBe(false); expect(tripNow({...o, age: 18, flags: {[tripFlag(17)]: 'coach:give'}})).toBe(true)
  })
  it('a lift is there only when somebody in the street thinks enough of him', () => {
    expect(waysOpen({})).toEqual(['coach', 'train']); expect(liftOffered({neighbour: 1})).toBe(true); expect(liftOffered({dad: 1})).toBe(false); expect(waysOpen({dad: 2})).toEqual(['coach', 'train', 'lift'])
  })
  it('every pairing has its own cost, its own arrival, and nothing is ever refused or taken away', () => {
    const seen = new Set<string>()
    for (const way of WAYS) for (const seat of SEATS) for (const money of [0, 2, 9]) { const e = tripEnd(way, seat, money)
      expect(e.moneyAfter).toBeGreaterThanOrEqual(0); expect(e.moneyAfter).toBeLessThanOrEqual(money); expect(e.bond).toBeGreaterThanOrEqual(0); expect(e.rep).toBeGreaterThanOrEqual(0)
      expect(e.owes).toBe(money < e.cost); expect(e.kept).toBe(seat !== 'take'); seen.add(`${way}:${seat}:${e.cost}:${e.arrives}:${e.bond}`) }
    expect(seen.size).toBe(9)
    // going alone gets him there early; keeping his word is the later way, except by train with the other fare covered
    expect(tripEnd('coach', 'take', 5).arrives).toBe('early'); expect(tripEnd('coach', 'give', 5).arrives).toBe('late'); expect(tripEnd('train', 'give', 5)).toMatchObject({arrives: 'early', cost: 4, bond: 2})
    expect(tripEnd('lift', 'late', 0)).toMatchObject({cost: 0, owes: false, arrives: 'late', bond: 1}); expect(tripEnd('train', 'take', 1)).toMatchObject({owes: true, moneyAfter: 0})
  })
  it('the years he kept his word are counted', () => {
    expect(tripsKept({[tripFlag(17)]: tripKept('coach', 'give'), [tripFlag(18)]: tripKept('train', 'take'), [tripFlag(19)]: tripKept('lift', 'late'), 'trip:owes-a-shift': true})).toBe(2)
  })
  it('has its words, short enough for the card', () => { for (const k of tripKeys()) { const t = hoodWord(k); expect(t, k).not.toBe(k); expect(t.length, k).toBeLessThan(150) } })
})
