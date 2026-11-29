import {describe, expect, it} from 'vitest'
import {buyShirt, cupboardOf, FIRST_SHIRT_AGE, seasonsLived, type KeepSource} from '@/lib/life/hood/cupboard'
import {SHIRT_PRICE, SLIP_LENGTH, SLIP_PAY, slipKey, slipOf, slipPay, type QuizThing} from '@/lib/life/hood/slip'
import {MISSIONS} from '@/lib/life/hood/story'
import {hoodWord} from '@/lib/life/hood/words'
import {storyWord} from '@/lib/life/hood/story/words'
import type {HoodThings} from '@/lib/life/hood/things'
import {parseSave, snapshot} from '@/lib/life/hood/save'

const BORN = 1978 - 6
const kit = (y: number) => ({year: y, season: `${y}-${String(y + 1).slice(2)}`, src: `/k/${y}.svg`})
const T: HoodThings = {crest: null, kits: [1970, 1978, 1979, 1980, 1981, 1983, 1995].map(kit), cards: [{id: 'xx:1', code: 'X–01', name: 'A', from: 1970, to: 1990, src: null, kit: null}, {id: 'xx:2', code: 'X–02', name: 'B', from: 1970, to: 1990, src: null, kit: null}]}
const SOURCES: KeepSource[] = MISSIONS.flatMap(m => m.aftermath.flatMap(e => 'keep' in e ? [{keep: e.keep, mission: m.id, age: m.age}] : []))
const cup = (o: Partial<Parameters<typeof cupboardOf>[0]> = {}) => cupboardOf({things: T, born: BORN, age: 9, money: 0, keeps: [], moments: {}, sources: SOURCES, shirts: [], cards: [], stubs: [], ...o})

describe('LIFE · the cupboard (lib/life/hood/cupboard.ts)', () => {
  it('starts empty and honest: no shirt on the rail before the first one, nothing to buy', () => {
    const c = cup()
    expect(c.rail).toEqual([]); expect(c.shop).toEqual([]); expect(c.shelf).toEqual([]); expect(c.total).toBe(0)
  })
  it('hangs the first shirt as the season he was seven, and knows the chapter, the age, the year and the film of every kept thing', () => {
    const c = cup({keeps: ['scarf', 'shirt', 'ticket'], moments: {'six-short': 'wear'}})
    expect(c.rail.map(h => [h.year, h.how])).toEqual([[BORN + FIRST_SHIRT_AGE, 'first']])
    const shirt = c.shelf.find(k => k.id === 'shirt')!
    expect(shirt).toMatchObject({mission: 'six-short', age: 7, year: BORN + 7, film: 'first-shirt', momentKey: 'story.moment.six-short.wear.after', art: `/k/${BORN + 7}.svg`})
    expect(c.shelf.find(k => k.id === 'ticket')!.film).toBe('with-dad')
    expect(c.shelf.find(k => k.id === 'scarf')!.film).toBeNull()
    for (const k of c.shelf) { expect(storyWord(k.nameKey), k.nameKey).not.toBe(k.nameKey); expect(storyWord(k.lineKey), k.lineKey).not.toBe(k.lineKey); if (k.momentKey) expect(storyWord(k.momentKey)).not.toBe(k.momentKey) }
  })
  it('sells only seasons he has lived: none from before he was seven, none from the future', () => {
    expect(seasonsLived(T, BORN, 9).map(k => k.year)).toEqual([1979, 1980, 1981])
    const c = cup({keeps: ['shirt'], money: SHIRT_PRICE})
    expect(c.shop.map(k => k.year)).toEqual([1980, 1981])
    expect(c.shop.every(k => k.can)).toBe(true)
    expect(cup({keeps: ['shirt'], money: SHIRT_PRICE - 1}).shop.every(k => !k.can)).toBe(true)
    expect(seasonsLived(T, null, 9)).toEqual([])
  })
  it('buying spends the money once and the shirt hangs; what he cannot pay for, or does not exist, is refused', () => {
    const c = cup({keeps: ['shirt'], money: SHIRT_PRICE + 1})
    expect(buyShirt(c, 1995, [])).toBeNull()
    expect(buyShirt(cup({keeps: ['shirt'], money: 1}), 1980, [])).toBeNull()
    const out = buyShirt(c, 1980, [])!
    expect(out).toEqual({shirts: [1980], money: 1})
    const after = cup({keeps: ['shirt'], money: out.money, shirts: out.shirts})
    expect(after.rail.map(h => [h.year, h.how])).toEqual([[1979, 'first'], [1980, 'bought']])
    expect(after.shop.map(k => k.year)).toEqual([1981])
    expect(buyShirt(after, 1980, out.shirts)).toBeNull()
  })
  it('counts what he is proud of: shirts, kept things, the nights, the stickers he really has', () => {
    const c = cup({keeps: ['scarf', 'shirt'], shirts: [1980], cards: ['xx:1', 'zz:9'], stubs: [{mission: 'the-way-in', date: '24 May 1986', result: '1–0', title: 'A v B', watch: false}]})
    expect(c.stickers).toEqual({n: 1, all: 2})
    expect(c.total).toBe(2 + 1 + 1 + 1)
  })
  it('has the words', () => {
    for (const k of ['hood.cup.title', 'hood.cup.rail', 'hood.cup.shelf', 'hood.cup.stubs', 'hood.cup.again', 'hood.cup.buy', 'hood.cup.short', 'hood.slip.title', 'hood.kiosk.slip', 'hood.kiosk.rail', 'hood.film.skip']) expect(hoodWord(k), k).not.toBe(k)
  })
})

describe('LIFE · the kiosk slip (lib/life/hood/slip.ts)', () => {
  const q = (id: string, decade: number): QuizThing => ({id, prompt: `Q ${id}?`, answer: `right-${id}`, wrong: [`a-${id}`, `b-${id}`, `c-${id}`], decade, explain: ''})
  const BANK = [q('1', 1960), q('2', 1970), q('3', 1970), q('4', 1980), q('5', 1980), q('6', 1990), q('7', 2000)]
  it('never asks about a decade that has not begun in his life', () => {
    for (const key of ['w1d1', 'w1d2', 'w9d6']) { const s = slipOf(BANK, 1986, key); expect(s.length).toBe(SLIP_LENGTH); for (const x of s) expect(Number(x.id)).toBeLessThanOrEqual(5) }
    expect(slipOf(BANK, 1965, 'w1d1')).toEqual([])
    expect(slipOf(BANK, null, 'w1d1')).toEqual([]); expect(slipOf([], 1986, 'w1d1')).toEqual([])
  })
  it('deals the same slip to the same day, another on another day, the right answer always among four', () => {
    expect(slipOf(BANK, 1986, slipKey(3, 2))).toEqual(slipOf(BANK, 1986, slipKey(3, 2)))
    const days = new Set([1, 2, 3, 4, 5, 6].map(d => slipOf(BANK, 1986, slipKey(1, d)).map(x => x.id).join()))
    expect(days.size).toBeGreaterThan(1)
    for (const x of slipOf(BANK, 1986, 'w2d2')) { expect(x.options.length).toBe(4); expect(x.options[x.right]).toBe(`right-${x.id}`); expect(new Set(x.options).size).toBe(4) }
  })
  it('pays for what he knew, and the save carries the rail and the day', () => {
    const s = slipOf(BANK, 1986, 'w1d1')
    expect(slipPay(s, s.map(x => x.right))).toEqual({right: 3, pay: 3 * SLIP_PAY})
    expect(slipPay(s, [s[0]!.right, -1, -1]).pay).toBe(SLIP_PAY)
    const run = {job: 'idle', sim: {step: 0, got: [], x: 0, z: 0, t: 0}} as unknown as Parameters<typeof snapshot>[0]
    const raw = JSON.stringify(snapshot(run, 'A', null, true, undefined, 600, [], {shirts: [1980, 1981], slip: 'w2d3'}))
    const back = parseSave(raw)
    expect(back?.shirts).toEqual([1980, 1981]); expect(back?.slip).toBe('w2d3')
    expect(parseSave(JSON.stringify({...JSON.parse(raw), shirts: ['x', 12, 1980.5], slip: '<b>'}))).toMatchObject({v: 1})
    expect(parseSave(JSON.stringify({...JSON.parse(raw), shirts: ['x', 12, 1980.5], slip: '<b>'}))?.shirts).toEqual([])
  })
  it('counts a night he cut from the paper once more than a night he only stood at', () => {
    const base = {things: null, born: 1978, age: 9, money: 0, keeps: [], moments: {}, sources: [], shirts: [], cards: []}
    const stub = {mission: 'the-way-in', date: '17 SEPTEMBER 1986', result: '3-0', title: 'Us 3-0 Them', watch: false}
    expect(cupboardOf({...base, stubs: [{...stub, clipped: true}]}).total).toBe(cupboardOf({...base, stubs: [stub]}).total + 1)
  })
})
