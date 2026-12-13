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

import {FANLIFE_FROM, storeOf, storesOpen, tryOn} from '@/lib/life/hood/stores'
import {reduce, initialShell} from '@/lib/life/hood/shell'
describe('two stores, one engine', () => {
  const things = {crest: null, cards: [], kits: [1984, 1985, 1986, 1987, 1990, 1991].map(y => ({year: y, season: `${y}`, src: `/k/${y}.svg`}))}
  const ward = (age: number, bought: number[] = []) => ({born: 1980, age, keeps: ['shirt'], flags: {}, bonds: {}, bought})
  it('the FAN LIFE store opens only in the present', () => {
    expect(storesOpen(1980, 10)).toEqual(['club'])
    expect(storesOpen(1980, FANLIFE_FROM - 1980)).toEqual(['club', 'fanlife'])
    expect(storesOpen(null, 30)).toEqual(['club'])
  })
  it('the wall shows lived seasons only, never the future; the case shows the years before he was born, never for sale', () => {
    const s = storeOf('club', {clubId: 'testclub', things: {...things, kits: [{year: 1975, season: '1975', src: '/k/75.svg'}, ...things.kits]}, ward: ward(7), money: 0, week: 1, born: 1980, age: 7})
    expect(s.wall.every(k => k.year <= 1987)).toBe(true)
    expect(s.heritage.map(k => k.year)).toEqual([1975])
    expect(s.real).toBeNull()
  })
  it('trying on changes nothing; only the window can be bought, with money in hand', () => {
    const s = storeOf('club', {clubId: 'testclub', things, ward: ward(11), money: 0, week: 2, born: 1980, age: 11})
    const win = s.wall.find(k => k.state === 'window')
    if (s.window) { expect(win?.year).toBe(s.window.kit.year); expect(s.window.can).toBe(false) }
    expect(tryOn(s, s.wall[0]!.year)?.year).toBe(s.wall[0]!.year); expect(tryOn(s, 1999)).toBeNull()
  })
  it('the store is a screen of the street: it opens from the street or a talk and gives the street back', () => {
    const play = {...initialShell, hasSave: true, name: 'A', screen: 'playing' as const}
    const open = reduce(play, {t: 'open', to: 'store'})
    expect(open.screen).toBe('store')
    expect(reduce(open, {t: 'back'}).screen).toBe('playing')
    expect(reduce(open, {t: 'esc'}).screen).toBe('playing')
    expect(reduce({...play, screen: 'title'}, {t: 'open', to: 'store'}).screen).toBe('title')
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
