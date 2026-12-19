import {describe, expect, it} from 'vitest'
import {swapHref, swapRail, wearReal, type RealShirt} from '@/lib/life/hood/swapRoom'
import {wardrobe, type WardState} from '@/lib/life/hood/wardrobe'
import type {HoodThings} from '@/lib/life/hood/things'
import {HOOD_WORDS} from '@/lib/life/hood/words'

const things = {crest: null, kits: [{id: 'k80', year: 1980, season: '1980-81', src: '/a.svg'}, {id: 'k85', year: 1985, season: '1985-86', src: '/b.svg'}, {id: 'k95', year: 1995, season: '1995-96', src: '/c.svg'}], cards: []} as unknown as HoodThings
const st = (age: number, flags = {}): WardState => ({born: 1975, age, keeps: [], flags, bonds: {}, bought: []})
const item = (id: string, kitId: string | null): RealShirt => ({id, kitId, forTrade: false, forSale: false, wanters: 0, state: 'active'})

describe('the Swap Room: his real closet on the rails', () => {
  it('hangs this club’s seasons, counts the rest, and never offers a season from his future', () => {
    const v = swapRail(things, [item('a', 'k95'), item('b', 'k85'), item('c', 'other-club'), item('d', null)], st(12))
    expect(v.rail.map(r => [r.kit.year, r.wearable])).toEqual([[1985, true], [1995, false]])
    expect(v.later).toBe(1); expect(v.visitors).toBe(2)
  })
  it('wearing a real one makes it his and puts it on; a future season changes nothing', () => {
    const f = wearReal(things, st(12), 1985)
    const w = wardrobe(things, st(12, f))
    expect(w.worn).toBe(1985); expect(w.owned.find(o => o.year === 1985)?.how).toBe('real')
    expect(wearReal(things, st(12), 1995)).toEqual({})
  })
  it('the way out to the site’s closet opens only from 18', () => {
    expect(swapHref(12)).toBeNull(); expect(swapHref(18)).toBe('/kits/closet')
  })
  it('has its words', () => {
    for (const k of ['title', 'use', 'line', 'loading', 'out', 'empty', 'wear', 'later', 'listed', 'wanters', 'visitors', 'site']) expect(HOOD_WORDS[`hood.swap.${k}`], k).toBeTruthy()
    expect(HOOD_WORDS['hood.ward.how.real']).toBeTruthy()
  })
})

import {homeVenue} from '@/lib/life/hood/story/grownup'
describe('after he moves out, his flat is home', () => {
  it('names the flat he lives in, and nothing while he lives at his parents’', () => {
    expect(homeVenue({})).toBeNull()
    expect(homeVenue({'flat': 'average', 'home:own': true})).toBe('flat_average')
    expect(homeVenue({'flat': 'average'})).toBeNull()
  })
})
