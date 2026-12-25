/** His clothes (rule life-closet): one catalogue, things of their years, sewn over or under the shirt he has, bought or won. */
import {existsSync, readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {CLOSET, SLOTS, clothOf, closetWear, garment, onFlag, shelfOf, tileOf, toggleWear, wearFlag, wornIn, type ClosetState} from '@/lib/life/hood/closet'
import {mixOf, railOf, saleOf, wonBy} from '@/lib/life/hood/dressing'
import {ON_TOP, WEAR_PRINT, intoShirt} from '@/lib/life/hood/shopWear'
import {missionById, storyWord} from '@/lib/life/hood/story'
import {commit, itemOf, storeOf, wearKey} from '@/lib/life/hood/stores'
import {isYellow} from '@/lib/life/hood/streetWear'
import he from '@/lib/life/hood/i18n/he.json'
import el from '@/lib/life/hood/i18n/el.json'
import {HOOD_WORDS as EN} from '@/lib/life/hood/words'

const RED = {rivals: [], policy: [], p: '#c8102e', s: '#ffffff'} as unknown as Parameters<typeof clothOf>[1], HTA = clothOf('hapoel-tel-aviv', RED)
const at = (year: number, flags = {}, done: string[] = []): ClosetState => ({flags, done, year})
const every = (year: number) => at(year, Object.fromEntries(CLOSET.map(g => [wearFlag(g.id), true])))

describe('the catalogue', () => {
  it('fills every slot from the first day, with something of his own to wear and more to get', () => {
    for (const s of ['top', 'bottom', 'shoes'] as const) { const r = shelfOf(s, at(1986)); expect(r.some(g => g.has)).toBe(true); expect(r.some(g => !g.has)).toBe(true) }
    expect(new Set(CLOSET.map(g => g.id)).size).toBe(CLOSET.length)
    for (const s of SLOTS) expect(CLOSET.filter(g => g.slot === s).length).toBeGreaterThanOrEqual(3)
  })
  it('hangs nothing before its years', () => { expect(shelfOf('shoes', every(1980)).map(g => g.id)).not.toContain('chunky'); expect(shelfOf('shoes', every(2004)).map(g => g.id)).toContain('chunky'); expect(wornIn('shoes', at(1980, {[wearFlag('chunky')]: true, [onFlag('shoes')]: 'chunky'}))).toBeNull() })
  it('is won only from a chapter that exists and has a name in every language', () => { for (const g of CLOSET) if ('won' in g.get) { const m = g.get.won; expect(missionById(m), m).toBeTruthy(); for (const d of [EN, he, el]) expect((d as Record<string, string>)[`hood.wear.from.${g.id}`], `who left him ${g.id}`).toBeTruthy(); expect(wonBy(m, 2020).map(x => x.id)).toContain(g.id); const k = `story.m.${m}.title`; expect(storyWord(k as never, {}), m).not.toBe(k); for (const d of [he, el] as Record<string, string>[]) expect(d[k], m).toBeTruthy() } })
  it('has a word in every language, and no maker is named', () => { for (const g of CLOSET) for (const d of [EN, he, el] as Record<string, string>[]) { const t = d[`hood.wear.${g.id}`]; expect(t, g.id).toBeTruthy(); expect(t).not.toMatch(/nike|adidas|puma|fred perry|converse|vans|jordan|timberland|carhartt|נייק|אדידס|פומה/i) } })
  it('has its own picture, in both clubs’ colours where it wears them', () => { for (const g of CLOSET) for (const c of ['hapoel-tel-aviv', 'panathinaikos']) expect(existsSync(`public${tileOf(g, c)}`), tileOf(g, c)).toBe(true) })
  it('puts no yellow on Hapoel', () => { for (const g of CLOSET) { const o = closetWear({...every(2010), flags: {...every(2010).flags, [onFlag(g.slot)]: g.id}}, null, HTA)?.outfit; if (!o) continue; for (const x of [o.top.a, o.top.b, o.top.c, o.bottom.a, o.bottom.b, o.shoe?.a, o.shoe?.b, o.shoe?.c, ...o.pieces.flatMap(p => [p.a, p.b])]) if (x) expect(isYellow(x), `${g.id} ${x}`).toBe(false) } })
})

describe('what goes on him', () => {
  const base = {pattern: 'plain', main: '#c8102e', key: 'kit:1985', outfit: null} as unknown as NonNullable<Parameters<typeof closetWear>[1]>
  it('leaves the season’s shirt alone when only his jeans change', () => { const w = closetWear(at(1990, {[onFlag('bottom')]: 'blue-jeans'}), base, HTA)!; expect(w.main).toBe(base.main); expect(w.bare).toBeUndefined(); expect(w.outfit!.parts).toEqual({top: false, bottom: true}); expect(w.key).not.toBe(base.key) })
  it('is the shirt itself when he has nothing else on', () => { expect(closetWear(at(1990), base, HTA)).toBe(base); expect(closetWear(at(1990), null, HTA)).toBeNull() })
  it('takes the shop’s top off for a street top, and both off for his first shirt', () => { const f = toggleWear(at(1990, {[WEAR_PRINT]: 'x.tee'}), 'tee'); expect(f[WEAR_PRINT]).toBeUndefined(); expect(f[ON_TOP]).toBe('tee'); expect(intoShirt(f)[ON_TOP]).toBeUndefined() })
  it('goes on by a tap and off by the next, and never without being his', () => { const s = at(1990), on = toggleWear(s, 'tee'); expect(toggleWear({...s, flags: on}, 'tee')[ON_TOP]).toBeUndefined(); expect(toggleWear(s, 'track')).toBe(s.flags) })
  it('surprises him with his own things only', () => { for (let n = 0; n < 40; n++) for (const t of mixOf(at(1990), 'hapoel-tel-aviv', null, [], n)) expect(t.has).toBe(true) })
})

describe('the store', () => {
  const ward = {born: 1980, age: 12, keeps: [], flags: {}, bonds: {}, bought: []}, ctx = (money: number, flags = {}) => ({clubId: 'hapoel-tel-aviv', things: null, ward: {...ward, flags}, money, week: 1, born: 1980, age: 12})
  it('sells what has a price this year, for pocket money, once', () => {
    const s = storeOf('fanlife', ctx(9)), key = wearKey('track'); expect(itemOf(s, key)).toMatchObject({type: 'wear', price: 5, owned: false}); expect(itemOf(s, wearKey('chunky'))).toBeNull(); expect(itemOf(s, wearKey('denim'))).toBeNull()
    const out = commit([key], s, {...ward})!; expect(out.money).toBe(4); expect(out.flags[wearFlag('track')]).toBe(true); expect(itemOf(storeOf('fanlife', ctx(4, out.flags)), key)!.owned).toBe(true)
    expect(commit([key], storeOf('fanlife', ctx(4)), {...ward})).toBeNull(); expect(storeOf('club', ctx(9)).clothes).toEqual([])
  })
  it('has on its rail only what it sells', () => { for (const slot of SLOTS) for (const t of saleOf(slot, at(2000), 'hapoel-tel-aviv')) expect(garment(t.ref)!.get).toHaveProperty('price'); expect(railOf('top', at(2000), 'hapoel-tel-aviv', null, []).some(t => t.won)).toBe(true) })
  it('puts on what was just paid for from the life the till wrote, not from an older one', () => { const s = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8'), body = s.slice(s.indexOf('const buyWear'), s.indexOf('// a chapter left him something to wear')); expect(body).toContain('playRef.current.state'); expect(body).not.toContain('wardDo') })
  it('moves the money in one place', () => { expect(readFileSync('components/clubs/life/hood/Dressing.tsx', 'utf8')).not.toMatch(/setPlay|money\s*[-+]/) })
})
