/**
 * LIFE · GOLD P0: the lifecycle (hidden → saved and paused, back → Resume), the screen kept awake only while playing with
 * one sentinel at most, and a save that never claims success it did not have and survives a damaged newest copy.
 */
import {describe, expect, it} from 'vitest'
import {lifeOf, onHide, wakeWanted} from '@/lib/life/hood/lifecycle'
import {makeWake, type WakeNav, type WakeStatus} from '@/lib/life/hood/wake'
import {checksum, clearSave, parseSave, prevKey, readSave, readSettings, saveKey, writeSave, type HoodSave, type Store} from '@/lib/life/hood/save'

const mem = (): Store & {m: Map<string, string>} => { const m = new Map<string, string>(); return {m, getItem: k => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v) }, removeItem: k => { m.delete(k) }} }
const life = (name: string): HoodSave => parseSave(JSON.stringify({v: 1, job: 'idle', name}))!

describe('lifecycle', () => {
  it('names the state from the screen and the page', () => {
    expect(lifeOf('playing', {visible: true})).toBe('ACTIVE')
    expect(lifeOf('pause', {visible: true})).toBe('PAUSED')
    expect(lifeOf('map', {visible: true})).toBe('OVERLAY')
    expect(lifeOf('playing', {visible: false})).toBe('HIDDEN')
    expect(lifeOf('playing', {visible: true, external: true})).toBe('EXTERNAL')
    expect(lifeOf('playing', {visible: true, lost: true})).toBe('RECOVERY')
  })
  it('hidden while playing: save and pause; hidden on a menu: save only; before a life: nothing', () => {
    expect(onHide('playing')).toEqual({save: true, pause: true})
    expect(onHide('map')).toEqual({save: true, pause: false})
    expect(onHide('title')).toEqual({save: false, pause: false})
  })
  it('keeps the screen awake only while actively playing with the setting on', () => {
    expect(wakeWanted('ACTIVE', true)).toBe(true)
    expect(wakeWanted('ACTIVE', false)).toBe(false)
    for (const l of ['PAUSED', 'OVERLAY', 'HIDDEN', 'EXTERNAL', 'BOOT', 'RECOVERY'] as const) expect(wakeWanted(l, true)).toBe(false)
  })
})

describe('wake lock', () => {
  const fakeNav = () => {
    let n = 0
    const nav: WakeNav & {count: () => number; drop: () => void} = {
      count: () => n, drop: () => {},
      wakeLock: {request: async () => {
        n++; const fns: (() => void)[] = []
        const s = {released: false, release: async () => { s.released = true; fns.forEach(f => f()) }, addEventListener: (_: 'release', f: () => void) => { fns.push(f) }}
        nav.drop = () => { s.released = true; fns.forEach(f => f()) }
        return s
      }},
    }
    return nav
  }
  it('one sentinel at most; release on pause; status truthful when the OS drops it', async () => {
    const nav = fakeNav(), seen: WakeStatus[] = []
    const w = makeWake(nav, s => seen.push(s))
    await w.sync(true); await w.sync(true)
    expect(nav.count()).toBe(1); expect(w.held()).toBe(true)
    nav.drop(); expect(seen.at(-1)).toBe('released'); expect(w.held()).toBe(false)
    await w.sync(true); expect(nav.count()).toBe(2)
    await w.sync(false); expect(w.held()).toBe(false); expect(seen.at(-1)).toBe('off')
  })
  it('a browser without the API says unsupported; a refusal says unavailable', async () => {
    const seen: WakeStatus[] = []
    await makeWake({}, s => seen.push(s)).sync(true)
    await makeWake({wakeLock: {request: () => Promise.reject(new Error('low power'))}}, s => seen.push(s)).sync(true)
    expect(seen).toEqual(['unsupported', 'unavailable'])
  })
  it('a request that resolves after the wish changed is released, not kept', async () => {
    const nav = fakeNav(), w = makeWake(nav, () => {})
    const p = w.sync(true); await w.sync(false); await p
    expect(w.held()).toBe(false)
  })
})

describe('durable save', () => {
  it('keeps the last good copy and reads it when the newest is damaged', () => {
    const st = mem()
    expect(writeSave(st, 'club', life('One'))).toBe(true)
    expect(writeSave(st, 'club', life('Two'))).toBe(true)
    expect(readSave(st, 'club')!.name).toBe('Two')
    st.m.set(saveKey('club'), st.m.get(saveKey('club'))!.slice(0, 20)) // cut short by a killed tab
    expect(readSave(st, 'club')!.name).toBe('One')
    const sealed = JSON.parse(st.m.get(prevKey('club'))!) as {sum: string; body: string}
    expect(checksum(sealed.body)).toBe(sealed.sum)
  })
  it('a tampered body fails its checksum', () => {
    const st = mem(); writeSave(st, 'club', life('Real'))
    const o = JSON.parse(st.m.get(saveKey('club'))!) as {sum: string; body: string}
    st.m.set(saveKey('club'), JSON.stringify({sum: o.sum, body: o.body.replace('Real', 'Fake')}))
    expect(readSave(st, 'club')).toBeNull()
  })
  it('reads a plain save from before the seal', () => {
    const st = mem(); st.m.set(saveKey('club'), JSON.stringify({v: 1, job: 'idle', name: 'Old'}))
    expect(readSave(st, 'club')!.name).toBe('Old')
  })
  it('never a false "saved": a store that drops the write answers false', () => {
    const liar: Store = {getItem: () => null, setItem: () => {}, removeItem: () => {}}
    expect(writeSave(liar, 'club', life('X'))).toBe(false)
  })
  it('clear removes both copies; keep-awake defaults on and can be turned off', () => {
    const st = mem(); writeSave(st, 'club', life('A')); writeSave(st, 'club', life('B'))
    clearSave(st, 'club'); expect(readSave(st, 'club')).toBeNull()
    expect(readSettings(mem()).keepAwake).toBe(true)
    const s = mem(); s.setItem('fanlife.life.hood.settings.v1', JSON.stringify({keepAwake: false}))
    expect(readSettings(s).keepAwake).toBe(false)
  })
})

import {REAL_SHOP_AGE, leaveReady, realShopOf} from '@/lib/life/hood/realShop'
describe('the real shop door', () => {
  it('never in childhood or the teens; from eighteen, the club’s own shelf', () => {
    expect(realShopOf('olympiacos', 9)).toBeNull(); expect(realShopOf('olympiacos', 17)).toBeNull()
    expect(realShopOf('olympiacos', REAL_SHOP_AGE)).toBe('/shop?club=olympiacos')
    expect(realShopOf('../evil', 30)).toBeNull()
  })
  it('the go button is live only after a real save', () => {
    expect(leaveReady({href: '/shop', saved: true})).toBe(true)
    expect(leaveReady({href: '/shop', saved: false})).toBe(false)
    expect(leaveReady({href: '/shop', saved: null})).toBe(false)
    expect(leaveReady(null)).toBe(false)
  })
})

import {REPRO_PRICE, addToBasket, checkout, commit, kindFlag, originalPrice, storeOf, storesOpen} from '@/lib/life/hood/stores'
import {reduce, initialShell} from '@/lib/life/hood/shell'
import {SHOP, SHOP_PROP_IDS, inShop, shopPlan, shopSites, shopUse} from '@/lib/life/hood/places/shop'
import {hoodLevel, HOOD} from '@/lib/life/hood/level'
describe('two stores, one engine (GOLD §17/§18/§21; owner 13.12)', () => {
  const things = {crest: null, cards: [], kits: [1975, 1984, 1985, 1986, 1987, 1990, 1991].map(y => ({year: y, season: `${y}`, src: `/k/${y}.svg`}))}
  const ward = (age: number, bought: number[] = [], flags: Record<string, string | number | boolean> = {}) => ({born: 1980, age, keeps: ['shirt'], flags, bonds: {}, bought})
  const ctx = (age: number, money: number, w = ward(age)) => ({clubId: 'testclub', things, ward: w, money, week: 1, day: 0, born: 1980, age})
  it('both stores are open from the first day to the last', () => { expect(storesOpen()).toEqual(['club', 'fanlife']) })
  it('a collector can buy any season up to the year he has reached, never the future: originals in the club shop, reproductions at FAN LIFE', () => {
    const club = storeOf('club', ctx(7, 99)), fan = storeOf('fanlife', ctx(7, 99))
    expect(club.wall.map(i => i.kit.year)).toEqual([1987, 1986, 1985, 1984, 1975])
    expect(club.wall.every(i => i.kind === 'original')).toBe(true); expect(fan.wall.every(i => i.kind === 'reproduction' && i.price === REPRO_PRICE)).toBe(true)
    expect(club.wall.find(i => i.kit.year === 1975)!.price).toBe(originalPrice(1975, 1987))
    expect(originalPrice(1975, 1987)).toBeGreaterThan(originalPrice(1986, 1987))
    expect(club.heritage.map(k => k.year)).toEqual([1975])
  })
  it('the basket pays all or nothing, shows before and after, and records what kind each shirt is', () => {
    const fan = storeOf('fanlife', ctx(12, 10)), b = addToBasket(addToBasket([], fan, 'fanlife:shirt:1975'), fan, 'fanlife:acc:scarf')
    const c = checkout(b, fan); expect(c.total).toBe(REPRO_PRICE + 2); expect(c.before).toBe(10); expect(c.after).toBe(10 - c.total); expect(c.ok).toBe(true)
    const out = commit(b, fan, ward(12))!
    expect(out.bought).toContain(1975); expect(out.flags[kindFlag(1975)]).toBe('reproduction'); expect(out.flags['owned:acc:fanlife:scarf']).toBe(true); expect(out.money).toBe(10 - c.total)
    const poor = storeOf('fanlife', ctx(12, 3)); expect(commit(addToBasket([], poor, 'fanlife:shirt:1975'), poor, ward(12))).toBeNull()
  })
  it('a reproduction does not own the original: the club shop still sells it; an original is never sold twice', () => {
    const w = ward(12, [1975], {[kindFlag(1975)]: 'reproduction'})
    expect(storeOf('club', ctx(12, 50, w)).wall.find(i => i.kit.year === 1975)!.owned).toBe(false)
    expect(storeOf('fanlife', ctx(12, 50, w)).wall.find(i => i.kit.year === 1975)!.owned).toBe(true)
    const club = storeOf('club', ctx(12, 50, w)), out = commit(addToBasket([], club, 'club:shirt:1975'), club, w)!
    expect(out.flags[kindFlag(1975)]).toBe('original')
    const w2 = ward(12, out.bought, out.flags); const again = storeOf('club', ctx(12, 50, w2)); expect(addToBasket([], again, 'club:shirt:1975')).toEqual([])
  })
  it('the shop is a place in the street: the bible’s five rooms and 28 props each, walked into, every prop a spot', () => {
    const p = shopPlan('club', 22, -200, 1)
    expect(p.spots.map(s => s.id).sort()).toEqual(SHOP_PROP_IDS('club').sort())
    expect(p.spots).toHaveLength(28)
    expect(inShop(p, p.door.x, p.frontZ + 3)).toBe(true); expect(inShop(p, p.door.x, p.frontZ - 1)).toBe(false)
    for (const s of p.spots) { const u = shopUse(p, s.x, s.z); expect(u, s.id).not.toBeNull() }
    expect(p.lot.x1 - p.lot.x0).toBe(SHOP.wide)
  })
  it('the level lays both shops on the side street nearest the ground, clear of every other place', () => {
    const lv = hoodLevel({id: 'testclub', skin: {} as never, cast: {}, given: {}, nights: {}, things: null, born: 1980} as never, 7)
    const sh = lv.hood!.shops!
    const others = [lv.hood!.yard?.lot, lv.hood!.court?.lot, lv.hood!.hall?.lot].filter(Boolean) as {x0: number; x1: number; z0: number; z1: number}[]
    const hit = (a: typeof others[0], b: typeof others[0]) => a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0
    for (const s of [sh.club, sh.fanlife]) for (const o of others) expect(hit(s.lot, o)).toBe(false)
    expect(hit(sh.club.lot, sh.fanlife.lot)).toBe(false)
    expect(lv.hood!.places.map(p => p.id)).toEqual(expect.arrayContaining(['club-store', 'fanlife-store']))
    const site = shopSites(lv.crossings, HOOD.sideW, HOOD.walk); expect(site.club.x0).toBeGreaterThan(HOOD.walk)
  })
  it('the modal host opens from the street and gives the street back', () => {
    const play = {...initialShell, hasSave: true, name: 'A', screen: 'playing' as const}
    const open = reduce(play, {t: 'open', to: 'store'})
    expect(open.screen).toBe('store'); expect(reduce(open, {t: 'back'}).screen).toBe('playing'); expect(reduce(open, {t: 'esc'}).screen).toBe('playing')
  })
})

import {kioskWindow, reservation, reserveShirt, storyDay, RESERVE_DAYS} from '@/lib/life/hood/wardrobe'
describe('G04 · the first shirt: kept behind the counter until a day', () => {
  const things = {crest: null, cards: [], kits: [1987, 1988, 1989, 1990].map(y => ({year: y, season: `${y}`, src: `/k/${y}.svg`}))}
  const base = {born: 1980, age: 10, keeps: ['shirt'], flags: {} as Record<string, number>, bonds: {}, bought: [] as number[]}
  it('short of money: the window shirt can be held three days, one hold at a time, and stays in the window while held', () => {
    const w0 = kioskWindow(things, base, 0, 4, 1)!
    const h = reserveShirt(things, base, 0, 4, 1, w0.kit.year)!
    expect(h['reserve:until']).toBe(storyDay(4, 1) + RESERVE_DAYS)
    const held = {...base, flags: h}
    for (const wk of [4, 5]) { const d = wk === 4 ? 3 : 0; if (storyDay(wk, d) <= h['reserve:until']!) expect(kioskWindow(things, held, 0, wk, d)!.kit.year).toBe(w0.kit.year) }
    expect(reserveShirt(things, held, 0, 4, 2, w0.kit.year)).toBeNull()
    expect(reservation(held, 6, 0)).toBeNull() // the day has passed: the hold is gone
  })
  it('no hold when he can pay, and no hold for a shirt not in the window', () => {
    const w0 = kioskWindow(things, base, 99, 4, 1)!
    expect(reserveShirt(things, base, 99, 4, 1, w0.kit.year)).toBeNull()
    expect(reserveShirt(things, base, 0, 4, 1, 1850)).toBeNull()
  })
})

import {markOpen, readPrev, restorePrev, wasCutOff} from '@/lib/life/hood/save'
describe('U30 resume recovery', () => {
  it('a session cut off while playing is noticed at the next launch; loading the previous save keeps the newest as the one before', () => {
    const st = mem(); writeSave(st, 'club', life('Old')); writeSave(st, 'club', life('New'))
    expect(wasCutOff(st, 'club')).toBe(false)
    markOpen(st, 'club', true); expect(wasCutOff(st, 'club')).toBe(true)
    expect(restorePrev(st, 'club')!.name).toBe('Old'); expect(readSave(st, 'club')!.name).toBe('Old'); expect(readPrev(st, 'club')!.name).toBe('New')
    markOpen(st, 'club', false); expect(wasCutOff(st, 'club')).toBe(false)
  })
})

import {canGive, give, giftFlag} from '@/lib/life/hood/give'
describe('U28 / U08 · giving a thing away', () => {
  const s = {keeps: ['programme', 'shirt'], flags: {} as Record<string, string | number | boolean>}
  it('once, to a person of the street: it leaves his keeps, the owner is named, the memory says it was a gift', () => {
    const g = give(s, 'programme', 'dad')!
    expect(g.keeps).toEqual(['shirt']); expect(g.flags['owner:programme']).toBe('dad'); expect(g.flags[giftFlag('programme')]).toBe('dad')
    expect(give(g, 'programme', 'mate')).toBeNull() // no double gift
  })
  it('never his first shirt, never a thing he does not have', () => {
    expect(canGive(s, 'shirt')).toBe(false); expect(give(s, 'ticket', 'dad')).toBeNull()
  })
})
