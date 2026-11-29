import {describe, expect, it} from 'vitest'
import {HOME_DAY, clipFlag, homeCall, homeKey, homePaid, homeSpec} from '@/lib/life/hood/home'
import {buildLevel} from '@/lib/life/rush/level'
import type {ArchiveRef} from '@/lib/life/universal/types'

const night = (id: string, on: string): ArchiveRef => ({factId: id, title: 'Us 2–1 Them', on, year: Number(on.slice(0, 4)), precision: 'day', hint: '', locale: 'en', sources: [{title: 'Match record', publisher: 'The archive', url: null}]})
const base = {age: 9, week: 3, day: 2, matchday: false, done: [] as string[], nights: {}, flags: {}}
const club = {id: 'x', name: 'Us', city: 'Town', gate: 'Gate'}

describe('LIFE · the home is open (lib/life/hood/home.ts)', () => {
  it('reads what is inside from the life: the morning after, a matchday, an ordinary day', () => {
    expect(homeCall(base)?.template).toBe('tin-hunt')
    expect(homeCall({...base, matchday: true})?.template).toBe('ticket-hunt')
    expect(homeCall({...base, age: 17, matchday: true})?.template).toBe('pack-bag')
    const n = night('n1', `${1978 + 8}-09-17`)
    const after = homeCall({...base, done: ['six-short', 'the-way-in'], nights: {'the-way-in': n}})
    expect(after).toEqual({template: 'clipping-hunt', of: 'the-way-in', night: n})
    // a night cut out is not on the table again; the day goes back to its own business
    expect(homeCall({...base, done: ['the-way-in'], nights: {'the-way-in': n}, flags: {[clipFlag('the-way-in')]: true}})?.template).toBe('tin-hunt')
  })
  it('opens once a day, and a grown man\'s flat is quiet', () => {
    expect(homeCall({...base, flags: {[HOME_DAY]: homeKey(3, 2)}})).toBeNull()
    expect(homeCall({...base, flags: {[HOME_DAY]: homeKey(3, 1)}})).not.toBeNull()
    expect(homeCall({...base, age: 30})).toBeNull()
    expect(homeCall({...base, age: 30, matchday: true})).toBeNull()
  })
  it('builds a mission RUSH can play in the flat, for every call', () => {
    const n = night('n1', `${1978 + 8}-09-17`)
    for (const call of [homeCall(base)!, homeCall({...base, matchday: true})!, homeCall({...base, age: 17, matchday: true})!, homeCall({...base, done: ['the-way-in'], nights: {'the-way-in': n}})!]) {
      const spec = homeSpec(club, call, {age: call.template === 'pack-bag' ? 17 : 9, key: 'w3d2'})
      expect(spec, call.template).toBeTruthy()
      expect(spec!.template).toBe(call.template)
      const level = buildLevel(spec!)
      expect(level.place, call.template).toBe('flat')
      expect(level.steps.length).toBeGreaterThan(0)
    }
  })
  it('pays pocket money for a visit that went well and keeps the night he cut out', () => {
    const call = {template: 'clipping-hunt' as const, of: 'the-way-in', night: night('n1', `${1978 + 8}-09-17`)}
    expect(homePaid(call, 'good', {week: 3, day: 2})).toEqual({money: 2, flags: {[HOME_DAY]: 'w3d2', [clipFlag('the-way-in')]: true}})
    expect(homePaid(call, 'slip', {week: 3, day: 2})).toEqual({money: 0, flags: {[HOME_DAY]: 'w3d2'}})
    expect(homePaid({template: 'tin-hunt', of: null, night: null}, 'ok', {week: 1, day: 1}).money).toBe(1)
  })
})
