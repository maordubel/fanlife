import {describe, expect, it} from 'vitest'
import {ALBUM_FROM_AGE, albumCount, albumPages, madeWhole, pageNow, pageOfCard, seasonLabel, afterFind, afterSwapDouble, doubleOf, doublesOf, findsOf, isDouble, finishes, handOf, HAND_FLAG, intoHand, outOfHand, stuckOn} from '@/lib/life/hood/album'
import {parseSave} from '@/lib/life/hood/save'
import {lifeMen} from '@/lib/clubs/life/things'
import {cardFound, type CardThing, type HoodThings} from '@/lib/life/hood/things'

const man = (id: string, from: number, to: number): CardThing => ({id, code: 'X', name: id.toUpperCase(), from, to, src: null, kit: null})
const T: HoodThings = {crest: null, kits: [{year: 1983, season: '1983-84', src: '/k83.svg'}, {year: 1986, season: '1986-87', src: '/k86.svg'}], cards: [man('a', 1980, 1985), man('b', 1984, 1984), man('c', 1985, 1990), man('d', 1986, 1986), man('e', 1999, 2001)]}
const BORN = 1978

describe('LIFE · the album, a page to a season (lib/life/hood/album.ts)', () => {
  it('names a season the way a programme does', () => { expect(seasonLabel(1986)).toBe('1986–87'); expect(seasonLabel(1999)).toBe('1999–00') })
  it('has a page for every season he has lived that has a man on file, from six years old to now, and no page ahead of him', () => {
    const p = albumPages(T, BORN, 8, [])
    expect(p.map(x => x.year)).toEqual([1984, 1985, 1986]); expect(BORN + ALBUM_FROM_AGE).toBe(1984)
    expect(p[0]!.slots.map(s => s.card.id)).toEqual(['a', 'b']); expect(p[2]!.slots.map(s => s.card.id)).toEqual(['c', 'd'])
    expect(p[0]!.slots.map(s => s.no)).toEqual([1, 2])
    expect(pageNow(p)!.year).toBe(1986); expect(p.filter(x => x.now).length).toBe(1)
    expect(albumPages(T, BORN, 6, []).map(x => x.year)).toEqual([1984])
    // the shirt on the page is the shirt of that season (the latest that had begun)
    expect(p[1]!.kit?.src).toBe('/k83.svg'); expect(p[2]!.kit?.src).toBe('/k86.svg')
  })
  it('pastes a man on every page he played in, and a page with every frame filled is whole', () => {
    const p = albumPages(T, BORN, 8, ['a', 'b'])
    expect(p[0]!.whole).toBe(true); expect(p[0]!.got).toBe(2); expect(p[1]!.got).toBe(1); expect(p[1]!.whole).toBe(false)
    expect(albumCount(p)).toEqual({got: 2, all: 4, whole: 1, pages: 3})
    expect(madeWhole(T, BORN, 8, ['a'], 'b').map(x => x.year)).toEqual([1984])
    expect(madeWhole(T, BORN, 8, ['a', 'b'], 'c').map(x => x.year)).toEqual([1985])
    expect(madeWhole(T, BORN, 8, [], 'a')).toEqual([])
  })
  it('shows a found man on the season being lived when he played in it, else on his nearest page', () => {
    const p = albumPages(T, BORN, 8, [])
    expect(pageOfCard(p, 'c')!.year).toBe(1986); expect(pageOfCard(p, 'b')!.year).toBe(1984); expect(pageOfCard(p, 'e')).toBeNull()
  })
  it('is fed by the street: the next sticker found is a man of the season he is living while one is missing', () => {
    let have: string[] = []
    const year = BORN + 8, now = () => pageNow(albumPages(T, BORN, 8, have))!
    while (!now().whole) { const c = cardFound(T, year, have)!; expect(now().slots.some(s => s.card.id === c.id)).toBe(true); have = [...have, c.id] }
    expect(have.sort()).toEqual(['c', 'd'])
  })
  it('gives a club with no years one page of them all, and a club with no stickers no album', () => {
    const p = albumPages(T, null, 20, ['e']); expect(p.length).toBe(1); expect(p[0]!.all).toBe(5); expect(p[0]!.got).toBe(1); expect(p[0]!.year).toBeNull()
    expect(albumPages({crest: null, kits: [], cards: []}, BORN, 9, [])).toEqual([])
  })
  it('moves "now" to the newest page he has when the year he has reached has no man on file', () => {
    const p = albumPages(T, BORN, 15, []); expect(p[p.length - 1]!.year).toBe(1990); expect(pageNow(p)!.year).toBe(1990)
  })
  it('doubles: every fourth envelope once he holds three is a man he has; the wall takes one for a man he misses', () => {
    expect(isDouble({have: 2, finds: 3, left: 5})).toBe(false)
    expect(isDouble({have: 3, finds: 3, left: 5})).toBe(true)
    expect([0, 1, 2, 4, 5, 6].some(f => isDouble({have: 9, finds: f, left: 5}))).toBe(false)
    // nothing new left in the club's wing: every envelope is a double
    expect(isDouble({have: 4, finds: 0, left: 0})).toBe(true)
    let flags: Record<string, string | number | boolean> = {}
    flags = afterFind(flags, false); flags = afterFind(flags, true); flags = afterFind(flags, true)
    expect([findsOf(flags), doublesOf(flags)]).toEqual([3, 2])
    flags = afterSwapDouble(flags); flags = afterSwapDouble(flags); flags = afterSwapDouble(flags)
    expect(doublesOf(flags)).toBe(0)
    const held = [{id: 'a'}, {id: 'b'}]
    expect([doubleOf(held, 3)?.id, doubleOf(held, 4)?.id, doubleOf([], 1)]).toEqual(['b', 'a', null])
  })
  it('a squad man found stays found: the save keeps every kind of sticker the street deals', () => {
    const cards = lifeMen('hapoel-tel-aviv').map(c => c.id)
    expect(cards.some(id => id.includes(':p:'))).toBe(true)
    const kept = parseSave(JSON.stringify({v: 1, job: 'idle', cards}))
    expect(kept?.cards).toEqual(cards)
  })
})

describe('LIFE · a found sticker waits in his hand (docs/rules/album-in-the-hand.md, 12)', () => {
  it('goes into the hand once, comes out when he sticks it, and an empty hand leaves no line in the save', () => {
    let flags: Record<string, string | number | boolean> = {other: 1}
    flags = intoHand(intoHand(intoHand(flags, 'a'), 'b'), 'a')
    expect(handOf(flags, ['a', 'b'])).toEqual(['a', 'b'])
    flags = outOfHand(flags, 'a'); expect(handOf(flags, ['a', 'b'])).toEqual(['b'])
    flags = outOfHand(flags, 'b'); expect(HAND_FLAG in flags).toBe(false); expect(flags.other).toBe(1)
  })
  it('a life from before the hand has everything stuck; a man he does not hold is never in the hand', () => {
    expect(handOf({}, ['a'])).toEqual([]); expect(handOf({[HAND_FLAG]: 'a|z'}, ['a'])).toEqual(['a'])
  })
  it('a page is finished by the last sticker that goes in, not by the last one found', () => {
    const p = albumPages(T, BORN, 8, ['a', 'b'])
    expect(stuckOn(p[0]!, ['a', 'b'])).toBe(0); expect(stuckOn(p[0]!, ['b'])).toBe(1)
    expect(finishes(p, ['a', 'b'], 'a')).toEqual([])
    expect(finishes(p, ['b'], 'b').map(x => x.year)).toEqual([1984])
  })
})
