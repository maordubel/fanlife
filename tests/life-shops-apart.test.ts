import {describe, expect, it} from 'vitest'
import {bagAdd, bagTakes, MERCHANT_IDS, MERCHANTS, merchantOf, merchantsIn, NO_BAGS, openTo} from '@/lib/life/hood/merchants'
import {goodsFor, realPrice, shelfPicture, type ShopRow} from '@/lib/life/hood/realGoods'
import {catalogue, emptied, fillSlots, floorBack, floorLives, floorMoves, floorOwns, FLOOR0, step, type Floor} from '@/lib/life/hood/shopFloor'
import {slotFacing, slotsOf, SLOTS_MAX} from '@/lib/life/hood/shopSlots'
import {inShop, shopPlan} from '@/lib/life/hood/places/shop'
import {commit, storeOf, type StoreCtx} from '@/lib/life/hood/stores'
import {browser, browseStep, BROWSE} from '@/lib/life/hood/browse'
import {keeperSays} from '@/lib/life/hood/keeper'
import {goodOfItem} from '@/lib/life/hood/shopFloor'
import {hoodWord} from '@/lib/life/hood/words'

const kits = [1986, 1990, 1994, 1999, 2002, 2006].map(y => ({id: `k-${y}`, year: y, season: `${y}`, src: `/k/${y}.svg`}))
const ctx = (age: number, money = 20): StoreCtx => ({clubId: 'hapoel-tel-aviv', things: {crest: null, kits, cards: []}, ward: {born: 1986, age, keeps: [], flags: {}, bonds: {}, bought: []} as unknown as StoreCtx['ward'], money, week: 1, day: 1, born: 1986, age})
const row = (id: string, kind: string, title: string, o: Partial<ShopRow> = {}): ShopRow => ({id, subject: id.split('.')[0]!, kind, title, image: `https://images-api.printify.com/mockup/${id}.jpg?camera_label=front`, priceFrom: 2499, currency: 'USD', ...o})
const rows = [row('hapoel-tel-aviv.a.tee', 'tee', 'The Worker · T-shirt'), row('fanlife.b.framed', 'framed', 'Football Forever · Framed print'), row('fanlife.c.mug', 'mug', 'Mug'), row('olympiacos.d.tee', 'tee', 'Other club'), row('personal.hapoel-tel-aviv.x.poster', 'poster', 'Somebody’s XI', {subject: 'hapoel-tel-aviv'}), row('pf-1', 'more', 'High-waisted bikini', {subject: 'fanlife'}), row('pf-2', 'more', 'Bomber jacket', {subject: 'fanlife', image: 'https://files.cdn.printful.com/a.png', currency: 'EUR'})]
const goods = goodsFor('hapoel-tel-aviv', true, rows)

describe('LIFE · the shops are apart (rule life-shops-apart)', () => {
  it('no key belongs to two merchants, and every merchant names its till, its bag, its look and its voice', () => {
    for (const a of MERCHANT_IDS) for (const b of MERCHANT_IDS) if (a !== b) { expect(MERCHANTS[a].prefix.startsWith(MERCHANTS[b].prefix), `${a}/${b}`).toBe(false); expect(MERCHANTS[a].look, `${a}/${b}`).not.toBe(MERCHANTS[b].look); expect(MERCHANTS[a].voice).not.toBe(MERCHANTS[b].voice); if (MERCHANTS[a].bag) expect(MERCHANTS[a].bag).not.toBe(MERCHANTS[b].bag) }
    expect(MERCHANT_IDS.filter(id => MERCHANTS[id].currency === 'real')).toEqual(['fanlife-real'])
  })
  it('every good on sale is its own merchant’s, and only that merchant’s bag takes it', () => {
    const club = storeOf('club', ctx(20)), fan = storeOf('fanlife', ctx(20))
    for (const [id, bag, keys] of [['club-shop', 'club', [...club.wall, ...club.accessories].map(i => i.key)], ['fanlife-store', 'fanlife', [...fan.wall, ...fan.accessories].map(i => i.key)], ['fanlife-real', 'real', goods.map(g => g.key)]] as const) {
      expect(keys.length).toBeGreaterThan(0)
      for (const k of keys) { expect(merchantOf(k)?.id, k).toBe(id); for (const b of ['club', 'fanlife', 'real'] as const) expect(bagTakes(b, k, 20), `${k} in ${b}`).toBe(b === bag) } }
    expect(bagAdd(NO_BAGS, 'club', goods[0]!.key, 30)).toBe(NO_BAGS)
  })
  it('pocket money never pays for a real product, and one shop’s till never rings up the other’s goods', () => {
    const c = ctx(20, 99), club = storeOf('club', c), fan = storeOf('fanlife', c)
    expect(commit([goods[0]!.key], club, c.ward)).toBeNull(); expect(commit([goods[0]!.key], fan, c.ward)).toBeNull()
    expect(commit([club.wall[0]!.key], fan, c.ward)).toBeNull(); expect(commit([fan.wall[0]!.key], club, c.ward)).toBeNull()
  })
  it('under eighteen there is nothing real on any shelf; from eighteen only in the FAN LIFE store, and never only that', () => {
    expect(openTo('fanlife-real', 17)).toBe(false); expect(merchantsIn('fanlife', 12)).toEqual(['fanlife-store']); expect(bagTakes('real', goods[0]!.key, 17)).toBe(false)
    for (const id of ['club', 'fanlife'] as const) for (const age of [8, 17, 18, 40]) { const plan = shopPlan(id, 0, 0, 1), c = ctx(age), at = fillSlots(id, slotsOf(plan), storeOf(id, c), goods, age), real = at.filter(p => p.good.real)
      expect(at.length).toBeGreaterThan(20)
      if (id === 'club' || age < 18) expect(real).toEqual([]); else { expect(real.length).toBeGreaterThan(2); expect(new Set(real.map(p => p.good.key)).size).toBe(real.length); expect(at.filter(p => p.slot.kind === 'hang' && !p.good.real).length).toBeGreaterThanOrEqual(4) }
      for (const p of at) expect(merchantsIn(id, age)).toContain(merchantOf(p.good.key)!.id) }
  })
  it('with nothing live the shelves hold the store’s in-game goods', () => {
    const plan = shopPlan('fanlife', 0, 0, 1), s = storeOf('fanlife', ctx(30)); expect(goodsFor('hapoel-tel-aviv', false, rows)).toEqual([])
    const at = fillSlots('fanlife', slotsOf(plan), s, [], 30); expect(at.length).toBe(slotsOf(plan).length); expect(at.every(p => p.good.item)).toBe(true)
  })
})

describe('LIFE · the real products', () => {
  it('this club’s own first, then FAN LIFE’s line; never another club’s, a supporter’s own print, or beachwear', () => {
    expect(goods.map(g => g.id)).toEqual(['hapoel-tel-aviv.a.tee', 'fanlife.b.framed', 'fanlife.c.mug', 'pf-2'])
    expect(goods.map(g => g.own)).toEqual([true, false, false, false]); expect(goods[3]!.form).toBe('jacket')
  })
  it('carries what the shop says and no claim of its own: a sale only while there is one, no stock, a plain picture', () => {
    expect(goods[0]!.was).toBeNull(); expect(goodsFor('fanlife', true, [row('fanlife.z.tee', 'tee', 'T', {was: 2999})])[0]!.was).toBe(2999); expect(goodsFor('fanlife', true, [row('fanlife.z.tee', 'tee', 'T', {was: 2499})])[0]!.was).toBeNull()
    expect(JSON.stringify(goods)).not.toMatch(/stock|sold|left/i)
    expect(shelfPicture(row('a.b', 'tee', 'T', {image: 'https://x/a?camera_label=person-1', images: ['https://x/a?camera_label=lifestyle', 'https://x/a?camera_label=front']}))).toContain('camera_label=front')
    expect(goods[0]!.pic).toMatch(/^https:\/\/images-api\.printify\.com\/.*s=400$/); expect(goods[3]!.pic).toBe('/api/shop/shelf-pic/pf-2'); expect(realPrice(2499, 'USD', 'en')).toContain('24.99')
  })
})

describe('LIFE · shopping on foot', () => {
  const run = (es: Parameters<typeof step>[1][], f: Floor = FLOOR0) => es.reduce(step, f)
  it('a thing picked from the page goes back to the page, and the page puts what he can pay for first', () => {
    const l = run([{t: 'list'}]); expect(l.view).toBe('list'); const h = step(l, {t: 'take', key: 'club:shirt:1990', slot: ''}); expect(h.view).toBe('hand'); expect(emptied(h)).toEqual([])
    expect(step(h, {t: 'back'}).view).toBe('list'); const a = step(h, {t: 'arm', age: 12}); expect(a.view).toBe('list'); expect(a.bags.club).toEqual(['club:shirt:1990']); expect(emptied(a)).toEqual([])
    const it = (key: string, price: number, owned = false) => ({type: 'acc', id: 'scarf', store: 'club', key, price, owned}) as never
    const c = catalogue({money: 5, window: null, wall: [], prints: [], accessories: [it('a', 3, true), it('b', 9), it('c', 4)]} as never)
    expect(c.map(x => [x.good.key, x.need])).toEqual([['c', 0], ['b', 4], ['a', 0]])
  })
  it('takes a thing, lays it over his arm, and its slot stands empty until it goes back', () => {
    const a = run([{t: 'take', key: 'club:shirt:1990', slot: 'wall-1'}]); expect(a.view).toBe('hand'); expect(emptied(a)).toEqual(['wall-1'])
    const b = step(a, {t: 'arm', age: 12}); expect(b.bags.club).toEqual(['club:shirt:1990']); expect(b.hand).toBeNull(); expect(emptied(b)).toEqual(['wall-1'])
    expect(emptied(step(b, {t: 'drop', key: 'club:shirt:1990'}))).toEqual([])
  })
  it('nothing unpaid leaves the shop; the real list is only a list and stays', () => {
    const a = run([{t: 'take', key: goods[0]!.key, slot: 'wall-1'}, {t: 'arm', age: 20}, {t: 'take', key: 'fanlife:shirt:1990', slot: 'wall-2'}, {t: 'arm', age: 20}, {t: 'left', shop: 'fanlife'}])
    expect(a.bags).toEqual({club: [], fanlife: [], real: [goods[0]!.key]}); expect(run([{t: 'take', key: 'fanlife:shirt:1990', slot: 'wall-2'}, {t: 'left', shop: 'fanlife'}]).hand).toBeNull()
  })
  it('paying empties that shop’s arm only, and he carries that shop’s bag', () => {
    const a = run([{t: 'take', key: 'fanlife:shirt:1990', slot: 'wall-2'}, {t: 'arm', age: 20}, {t: 'counter'}, {t: 'paid', shop: 'fanlife'}]); expect(a.view).toBe('paid'); expect(a.carrying).toBe('fanlife'); expect(a.bags.fanlife).toEqual([]); expect(emptied(a)).toEqual([])
  })
  it('every slot has a place to stand inside the shop, clear of the fixtures, and is faced from there', () => {
    for (const id of ['club', 'fanlife'] as const) for (const dir of [1, -1] as const) { const p = shopPlan(id, 10, 20, dir), slots = slotsOf(p); expect(slots.length).toBeLessThanOrEqual(SLOTS_MAX); expect(new Set(slots.map(s => s.id)).size).toBe(slots.length)
      for (const s of slots) { expect(inShop(p, s.stand.x, s.stand.z), `${id} ${s.id}`).toBe(true); expect(p.things.some(t => s.stand.x > t.x0 && s.stand.x < t.x1 && s.stand.z > t.z0 && s.stand.z < t.z1), `${id} ${dir} ${s.id} stands in a fixture`).toBe(false)
        expect(slotFacing(slots, {...s.stand, heading: Math.atan2(s.x - s.stand.x, s.z - s.stand.z)}), `${id} ${s.id}`).not.toBeNull() } }
  })
  it('the other shoppers walk about, never through a fixture, and make way for him', () => {
    const p = shopPlan('fanlife', 0, 0, 1), slots = slotsOf(p), s0 = slots.find(s => s.id === 'wall-3')!.stand, b = browser(s0.x, s0.z, 0, 77); let walked = 0
    for (let i = 0; i < 6000; i++) { const x = b.x, z = b.z; browseStep(p, slots, b, {x: 6, z: 1}, [b], 1 / 30); walked += Math.hypot(b.x - x, b.z - z); expect(p.things.some(t => b.x > t.x0 && b.x < t.x1 && b.z > t.z0 && b.z < t.z1 && t.kind !== 'mirror')).toBe(false) }
    expect(walked).toBeGreaterThan(4)
    const c = browser(6, 5, 0, 3); for (let i = 0; i < 120; i++) browseStep(p, slots, c, {x: 6.2, z: 5}, [c], 1 / 30); expect(Math.hypot(c.x - 6.2, c.z - 5)).toBeGreaterThanOrEqual(BROWSE.way - 0.05)
  })
  it('the keeper says what is true of this shirt and this life, each line once a visit', () => {
    const wall = storeOf('fanlife', ctx(30)).wall, of = (y: number) => goodOfItem(wall.find(i => i.type === 'shirt' && i.kit.year === y)!), none = new Set<string>()
    expect(keeperSays('fanlife', {t: 'take', good: of(1994), born: 1986}, none)).toEqual({key: 'hood.floor.fanlife.then', extra: {n: '8'}})
    expect(keeperSays('fanlife', {t: 'take', good: of(1986), born: 1990}, none)!.key).toContain('.before'); expect(keeperSays('fanlife', {t: 'take', good: of(1990), born: 1986}, none)!.key).toContain('.try')
    expect(keeperSays('club', {t: 'enter', again: false, real: true}, none)!.key).toBe('hood.floor.club.hello'); expect(keeperSays('club', {t: 'enter', again: false, real: false}, new Set(['hood.floor.club.hello']))).toBeNull()
    expect(keeperSays('club', {t: 'back', times: 2}, none)).toBeNull()
    for (const s of ['club', 'fanlife'] as const) for (const k of ['again', 'then', 'before', 'own', 'undecided', 'empty']) expect(hoodWord(`hood.floor.${s}.${k}`, {n: '8'}), k).not.toContain('hood.floor')
  })
  it('every merchant’s greeting in the two shops is a written line', () => { for (const k of ['club.hello', 'fanlife.hello', 'fanlife.hello.real', 'club.try', 'fanlife.try', 'club.bye', 'fanlife.bye']) expect(hoodWord(`hood.floor.${k}`)).not.toBe(`hood.floor.${k}`) })
})

describe('LIFE · the shop floor and the game’s screens', () => {
  it('lives for the whole street session, so a pause, the map, the bag or a talk empties nothing', () => {
    for (const s of ['playing', 'store', 'pause', 'map', 'bag', 'dialogue', 'story', 'film']) expect(floorLives(s), s).toBe(true)
    for (const s of ['boot', 'title', 'name', 'intro']) expect(floorLives(s), s).toBe(false)
    expect(floorLives('settings', 'pause')).toBe(true); expect(floorLives('settings', 'title')).toBe(false)
  })
  it('is covered on every screen that is not its own', () => {
    expect(floorOwns('playing', false)).toBe(true); expect(floorOwns('store', false)).toBe(true); expect(floorOwns('store', true)).toBe(false)
    for (const s of ['pause', 'map', 'bag', 'dialogue', 'story', 'film', 'settings']) expect(floorOwns(s, false), s).toBe(false)
  })
  it('keeps the picture’s clock running while a hand is busy under the store screen', () => {
    expect(floorMoves('store', true)).toBe(true); expect(floorMoves('store', false)).toBe(false); expect(floorMoves('pause', true)).toBe(false)
  })
  it('one step back closes the panel, puts the thing back, or takes the paid bag', () => {
    expect(floorBack('floor')).toBeNull(); expect(floorBack('hand')).toBe('put-back'); expect(floorBack('paid')).toBe('leave-till')
    for (const v of ['details', 'mirror', 'counter', 'terminal'] as const) expect(floorBack(v), v).toBe('close')
  })
  it('each shop’s keeper has a name to speak under', () => {
    for (const s of ['club', 'fanlife'] as const) expect(hoodWord(`hood.floor.${s}.who`)).not.toBe(`hood.floor.${s}.who`)
  })
})
