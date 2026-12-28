/** LIFE · the table: his street, his friends by a link, and what he can be proud of (rule life-pride-table) */
import {beforeEach, describe, expect, it} from 'vitest'
import {aheadOf, codeOf, friendsOf, tableLife, linkOf, meet, myId, part, pointsOf, prideOf, RANKS, rankOf, readCode, STREET, tableOf, type Life} from '@/lib/life/hood/prideTable'
import {sum36} from '@/lib/life/entry'

const life = (o: Partial<Life> = {}): Life => ({club: 'hapoel-tel-aviv', name: 'נועם', age: 14, done: 12, cards: 20, keeps: 6, people: 18, work: 4, cafe: 2, titles: 0, ink: 0, ...o})
const mem = new Map<string, string>(), store = {getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, v) }}
beforeEach(() => mem.clear())

describe('the link', () => {
  it('carries a life there and back, in any alphabet, and is short', () => {
    for (const name of ['נועם', 'Νίκος', 'Niko']) { const l = life({name}), c = codeOf('abc234', l); expect(readCode(c)).toEqual({id: 'abc234', at: 0, life: l}); expect(linkOf(c).length).toBeLessThan(200); expect(encodeURIComponent(c)).toBe(c) }
  })
  it('says nothing about him but a first name, a club and small numbers', () => {
    const body = atob(codeOf('abc234', life({name: 'Niko'})).split('.')[0]!.replaceAll('-', '+').replaceAll('_', '/'))
    expect(JSON.parse(body)).toEqual([1, 'abc234', 'hapoel-tel-aviv', 'Niko', 14, 12, 20, 6, 18, 4, 2, 0, 0])
  })
  it('refuses what is cut, forged or strange, and never believes points', () => {
    const pack = (a: unknown) => { const b = JSON.stringify(a); return `${btoa(b).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')}.${sum36(b).slice(0, 4)}` }
    const good = codeOf('abc234', life())
    for (const bad of [null, 7, '', 'x', good.slice(2), good.slice(0, -1), good + '<script>', 'a'.repeat(900) + '.abcd', pack({}), pack([1, 'abc234', 'nobody', 'Niko', 1, 1, 1, 1, 1, 1, 1, 1, 1]), pack([1, 'abc234', 'panathinaikos', '<b>', 1, 1, 1, 1, 1, 1, 1, 1]), pack([1, 'ABC', 'panathinaikos', 'Niko', 1, 1, 1, 1, 1, 1, 1, 1, 1]), pack([1, 'abc234', 'panathinaikos', '!!', 1, 1, 1, 1, 1, 1, 1, 1, 1]), pack([1, 'abc234', 'panathinaikos', 'Niko', 1.5, 1, 1, 1, 1, 1, 1, 1, 1])]) expect(readCode(bad), String(bad).slice(0, 30)).toBeNull()
    const huge = readCode(pack([1, 'abc234', 'panathinaikos', 'Niko', 999, 9999, 99999, 999, 9999, 999, 999, 999, 99]))!
    expect(huge.life).toMatchObject({age: 90, done: 256, ink: 5})
  })
})

describe('friends', () => {
  it('one row a friend, the newest life, twenty at the most, and his own link is nobody', () => {
    const me = myId(store); expect(me).toMatch(/^[a-z0-9]{6}$/); expect(myId(store)).toBe(me)
    expect(meet(store, codeOf(me, life()))).toBeNull()
    meet(store, codeOf('abc234', life({name: 'Niko', done: 3})), 5); meet(store, codeOf('abc234', life({name: 'Niko', done: 9})), 6)
    expect(friendsOf(store)).toHaveLength(1); expect(friendsOf(store)[0]).toMatchObject({at: 6, life: {done: 9}})
    for (let i = 0; i < 30; i++) meet(store, codeOf(`abcd${String(i).padStart(2, '0')}`, life({name: 'Niko'})), 10 + i)
    expect(friendsOf(store)).toHaveLength(20); expect(myId(store)).toBe(me)
    part(store, 'abcd29'); expect(friendsOf(store)).toHaveLength(19)
    mem.set('fanlife.life.table.v1', '{"id":7,"friends":[null,{"code":"x"}]}'); expect(friendsOf(store)).toEqual([])
    expect(friendsOf(null)).toEqual([])
  })
})

describe('the table', () => {
  it('the story alone leaves him among his street; what he does with it lifts him', () => {
    for (const [age, done] of [[7, 4], [12, 14], [20, 34], [35, 60], [60, 90]] as const) {
      const bare = tableOf(life({age, done, cards: 0, keeps: 0, people: 0, work: 0, cafe: 0}), 5, []), full = tableOf(life({age, done, cards: age * 3, keeps: Math.min(40, age), people: Math.min(120, age * 4), work: 10, cafe: 5}), 5, [])
      expect(bare.find(r => r.kind === 'me')!.place).toBeGreaterThan(2); expect(full.find(r => r.kind === 'me')!.place, `${age}`).toBe(1); expect(aheadOf(full)).toBeNull()
    }
  })
  it('places run 1..n, a friend stands among them, and the gap says what it takes', () => {
    const me = life(), rows = tableOf(me, 3, [{id: 'abc234', at: 1, life: life({name: 'Niko', done: 200})}])
    expect(rows.map(r => r.place)).toEqual(rows.map((_, i) => i + 1)); expect(rows).toHaveLength(STREET.length + 2); expect(rows[0]).toMatchObject({kind: 'friend', name: 'Niko'})
    const up = aheadOf(rows)!; expect(pointsOf(me) + up.by).toBeGreaterThan(up.row.points)
  })
  it('is proud only on the way up, and says each thing once in a life', () => {
    const low = tableOf(life({cards: 0, people: 0, keeps: 0}), 3, []), high = tableOf(life({cards: 90, people: 60}), 3, []), first = prideOf(undefined, low)
    expect(first.say).toBeNull(); const up = prideOf(first.stood, high); expect(up.say).toMatchObject({k: 'rank'})
    expect(prideOf(up.stood, low)).toEqual({say: null, stood: up.stood}); expect(prideOf(up.stood, high)).toEqual({say: null, stood: up.stood})
    const met = prideOf(up.stood, tableOf(life({cards: 90, people: 60}), 3, [{id: 'abc234', at: 1, life: life({name: 'Niko', done: 1})}])); expect(met.say).toMatchObject({k: 'pass', row: {name: 'Niko'}})
  })
  it('a place in the stand opens at each step', () => { RANKS.forEach((at, i) => { expect(rankOf(at)).toBe(i); if (i) expect(rankOf(at - 1)).toBe(i - 1) }) })
  it('is counted from the life itself', () => {
    const l = tableLife('panathinaikos', ' Niko! ', {age: 17, done: ['a', 'b'], keeps: ['shirt'], bonds: {mate: 40, dad: -3}, times: {kiosk: 99}, flags: {'club:rumble': '3-1-0|2-1', 'club:manager': '2|3|7|1|8|1', 'ink:neck': 'crest', 'ink:foreR': ''}}, 7)
    expect(l).toEqual({club: 'panathinaikos', name: 'Niko', age: 17, done: 2, cards: 7, keeps: 1, people: 12, work: 8, cafe: 3, titles: 1, ink: 1})
  })
})
