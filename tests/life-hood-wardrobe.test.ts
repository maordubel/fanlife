import {describe, expect, it} from 'vitest'
import {chooseShirt, luckyLine, outcomeOf, ownedHow, recordNight, recordOf, retireShirt, setLucky, wardrobe, wearAgain, type WardState} from '@/lib/life/hood/wardrobe'
import type {HoodThings} from '@/lib/life/hood/things'

const B = 1978
const T: HoodThings = {crest: null, cards: [], kits: Array.from({length: 30}, (_, i) => ({year: B + i, season: `s${i}`, src: `/k${i}.svg`}))}
const S = (o: Partial<WardState> = {}): WardState => ({born: B, age: 7, keeps: ['shirt'], flags: {}, bonds: {}, bought: [], ...o})

describe('wardrobe: ownership comes from the life', () => {
  it('first shirt (old keep migrates), window shirt, bought, given, dads', () => {
    expect([...ownedHow(T, S())]).toEqual([[B + 7, 'first']])
    expect(ownedHow(T, S({age: 9, flags: {'scene:the-window-shirt': true}})).get(B + 9)).toBe('window')
    expect(ownedHow(T, S({age: 15, bought: [B + 12]})).get(B + 12)).toBe('bought')
    expect(ownedHow(T, S({age: 15, flags: {[`shirt:${B + 11}`]: true}})).get(B + 11)).toBe('given')
    const d = ownedHow(T, S({age: 14, bonds: {dad: 6}})); expect(d.get(B + 2)).toBe('dads'); expect(ownedHow(T, S({age: 14, bonds: {dad: 2}})).has(B + 2)).toBe(false)
  })
  it('never a season from his future, nothing without a birth year or a kit archive', () => {
    expect(ownedHow(T, S({age: 9, bought: [B + 20], flags: {[`shirt:${B + 25}`]: true}})).has(B + 20)).toBe(false)
    expect(ownedHow(T, S({born: null})).size).toBe(0); expect(ownedHow(null, S()).size).toBe(0)
    expect(wardrobe(T, S({keeps: []})).worn).toBeNull()
  })
  it('seasons lived but not owned are outlines; the count is n of m', () => {
    const w = wardrobe(T, S({age: 12})); expect(w.mine).toBe(1); expect(w.lived).toBe(6); expect(w.missing.map(k => k.year)).toEqual([B + 8, B + 9, B + 10, B + 11, B + 12])
  })
  it('worn: the newest by default, his choice after, never one in the Box', () => {
    const s = S({age: 15, bought: [B + 12]}); expect(wardrobe(T, s).worn).toBe(B + 12)
    const f = chooseShirt(T, s, B + 7); expect(wardrobe(T, {...s, flags: f}).worn).toBe(B + 7)
    expect(chooseShirt(T, s, B + 3)).toBe(s.flags)
    const r = retireShirt(T, {...s, flags: f}, B + 7); expect(wardrobe(T, {...s, flags: r}).worn).toBe(B + 12)
    expect(wardrobe(T, {...s, flags: wearAgain({...s, flags: r}, B + 7)}).owned.find(o => o.year === B + 7)!.retired).toBe(false)
  })
})

describe('the lucky shirt and the record of nights', () => {
  const s = S({age: 15, bought: [B + 12]})
  it('one lucky shirt at a time, only his own, only by his hand; retiring lets it go', () => {
    expect(wardrobe(T, s).lucky).toBeNull()
    const a = setLucky(T, s, B + 7), b = setLucky(T, {...s, flags: a}, B + 12)
    expect(wardrobe(T, {...s, flags: b}).owned.filter(o => o.lucky).map(o => o.year)).toEqual([B + 12])
    expect(setLucky(T, s, B + 3)).toBe(s.flags)
    const r = retireShirt(T, {...s, flags: b}, B + 12); expect(wardrobe(T, {...s, flags: r}).lucky).toBeNull()
    expect(wardrobe(T, {...s, flags: setLucky(T, {...s, flags: b}, null)}).lucky).toBeNull()
  })
  it('the record is written only for a lived night, once, from the archive scoreline', () => {
    expect(outcomeOf({us: 'home', homeGoals: 2, awayGoals: 1})).toBe('won'); expect(outcomeOf({us: 'away', homeGoals: 2, awayGoals: 1})).toBe('lost'); expect(outcomeOf({us: 'home', homeGoals: 1, awayGoals: 1})).toBe('drew'); expect(outcomeOf(null)).toBeNull()
    const base = {year: B + 12, mission: 'the-way-in', outcome: 'won' as const}
    expect(recordNight({}, {...base, lived: false})).toEqual({})
    expect(recordNight({}, {...base, outcome: null, lived: true})).toEqual({})
    const f = recordNight({}, {...base, lived: true}); expect(recordOf(f, B + 12)).toEqual({won: 1, drew: 0, lost: 0})
    expect(recordNight(f, {...base, outcome: 'lost', lived: true})).toBe(f)
  })
  it('people speak of it only when the worn shirt is the lucky one', () => {
    const none = wardrobe(T, s); expect(luckyLine(none, {when: 'turn'})).toBeNull()
    const lucky = {...s, flags: setLucky(T, s, B + 12)}, w = wardrobe(T, lucky)
    expect(luckyLine(w, {when: 'turn'})).toBe('hood.lucky.turn.dad'); expect(luckyLine(w, {when: 'after', outcome: 'lost'})).toBe('hood.lucky.lost.dad')
    const away = wardrobe(T, {...lucky, flags: chooseShirt(T, lucky, B + 7)}); expect(luckyLine(away, {when: 'turn'})).toBeNull()
  })
})

import {buyAtKiosk, kioskWindow} from '@/lib/life/hood/wardrobe'
describe('the kiosk window sells a season he has lived and does not own', () => {
  const s = S({age: 12})
  it('one missing season a week, never an owned or future one, no credit', () => {
    const a = kioskWindow(T, s, 99, 0)!, b = kioskWindow(T, s, 99, 1)!
    expect(a.kit.year).not.toBe(b.kit.year); expect(a.kit.year).toBeGreaterThan(B + 7); expect(a.kit.year).toBeLessThanOrEqual(B + 12)
    expect(kioskWindow(T, S({keeps: []}), 99, 0)).toBeNull()
    expect(kioskWindow(T, s, 0, 0)!.can).toBe(false); expect(buyAtKiosk(T, s, 0, 0, a.kit.year)).toBeNull()
  })
  it('buying it puts it in the wardrobe as bought and takes the price; only the window season', () => {
    const w = kioskWindow(T, s, 99, 0)!, out = buyAtKiosk(T, s, 99, 0, w.kit.year)!
    expect(out.money).toBe(99 - w.price)
    expect(ownedHow(T, {...s, bought: out.bought}).get(w.kit.year)).toBe('bought')
    expect(buyAtKiosk(T, s, 99, 0, B + 7)).toBeNull(); expect(buyAtKiosk(T, s, 99, 0, w.kit.year === B + 9 ? B + 10 : B + 9)).toBeNull()
  })
})
