import {existsSync, statSync} from 'node:fs'
import {beforeAll, describe, expect, it} from 'vitest'
import decades from '@/content/generated/album-decades.json'
import {loadClub} from '@/lib/clubs/resolver'
import {lifeThings} from '@/lib/clubs/life/things'
import {albumPages} from '@/lib/life/hood/album'
import {decadeOf, manOf, printings} from '@/lib/life/hood/printings'
import {PACKS_A_WEEK, PACK_SIZE, isScarce, openPack, packsAt, packsLeft, swapsAt} from '@/lib/life/hood/packets'
import {parseSave} from '@/lib/life/hood/save'
import type {HoodThings} from '@/lib/life/hood/things'

/** rule life-sticker-challenge: a sticker for every decade, one loose a week, envelopes, swaps, and a page that takes work */
const PRINTS = (decades as {stickers: Record<string, {file: string; rev: string}>}).stickers
const T: Record<string, HoodThings> = {}, BORN: Record<string, number> = {}
describe('LIFE · the album is hard to fill', () => {
  beforeAll(async () => { for (const id of ['hapoel-tel-aviv', 'panathinaikos']) { const c = await loadClub(id); T[id] = lifeThings(c!.data); BORN[id] = 1980 } }, 240_000)

  it('a man of two decades is two stickers, each on the pages of its own', () => {
    const [a, b, c] = printings([{id: 'x-y:4', code: 'X', name: 'A', from: 1987, to: 2003, src: 'one'} as never], 1980, {'x-y:4@1990': {file: '/n.webp', rev: '1'}})
    expect([a!.id, b!.id, c!.id]).toEqual(['x-y:4', 'x-y:4@1990', 'x-y:4@2000'])
    expect([a!.from, a!.to, b!.from, b!.to, c!.from, c!.to]).toEqual([1987, 1989, 1990, 1999, 2000, 2003])
    expect(b!.src).toBe('/n.webp?v=1'); expect(manOf(b!.id)).toBe('x-y:4')
  })
  it('every decade of a man of our two clubs has its own print on disk, and none is the picture of another', () => {
    for (const [id, th] of Object.entries(T)) {
      const twice = th.cards.filter(c => c.decade !== undefined && c.src); expect(twice.length, id).toBeGreaterThan(100)
      expect(new Set(twice.map(c => c.src!.split('?')[0])).size).toBe(twice.length)
      for (const c of twice) { expect(decadeOf(c.to)).toBe(c.decade); expect(c.src, c.id).toContain(PRINTS[`${manOf(c.id)}@${c.decade}`]!.file) }
      expect(new Set(th.cards.map(c => c.id)).size).toBe(th.cards.length)
    }
    for (const p of Object.values(PRINTS)) { expect(existsSync('public' + p.file), p.file).toBe(true); expect(statSync('public' + p.file).size).toBeLessThan(90_000) }
  })
  it('a decade sticker is kept with the life', () => {
    const base = {v: 1, name: 'A', job: 'idle', step: 0, got: [], x: 0, z: 0, t: 0, waypoint: null, wear: true}
    const ids = ['hapoel-tel-aviv:20@1990', 'hapoel-tel-aviv:p:p_1033757525@1980', 'hapoel-tel-aviv:20']
    expect(parseSave(JSON.stringify({...base, cards: [...ids, 'hapoel-tel-aviv:20@19']}))?.cards).toEqual(ids)
  })
  it('an envelope is three different men for his money, the same again after a reload, and only so many a week', () => {
    const life = {things: T['hapoel-tel-aviv'], born: 1980, age: 14, week: 5, have: [] as string[], flags: {'album:seed': 'q'} as Record<string, string | number | boolean>, money: 9}
    const a = openPack(life, 'season')!, b = openPack(life, 'season')!
    expect(a).toEqual(b); expect(new Set(a.pulled.map(p => p.card.id)).size).toBe(PACK_SIZE); expect(a.money).toBeLessThan(9)
    let l = life; for (let k = 0; k < PACKS_A_WEEK; k++) { const r = openPack({...l, money: 9}, 'season')!; l = {...l, flags: r.flags} }
    expect(packsLeft(l.flags, 5)).toBe(0); expect(openPack({...l, money: 9}, 'season')).toBeNull(); expect(packsLeft(l.flags, 6)).toBe(PACKS_A_WEEK)
    expect(openPack({...life, money: 0}, 'season')).toBeNull(); expect(packsAt(life).map(p => p.kind)).toEqual(['season', 'old'])
  })
  it('a swap is a man he misses, dearer when he is scarce, and only for the doubles it costs', () => {
    const o = swapsAt({things: T['hapoel-tel-aviv'], born: 1980, age: 12, week: 3, have: [], flags: {}, doubles: 2})
    expect(o.length).toBe(6); for (const s of o) { expect(s.scarce).toBe(isScarce(s.card.id)); expect(s.can).toBe(s.price <= 2) }
  })
  it('a season cannot be bought whole in a hurry: ten envelopes leave men out, and doubles in his pocket', () => {
    for (const [id, th] of Object.entries(T)) {
      let flags: Record<string, string | number | boolean> = {'album:seed': id}, have: string[] = [], dbl = 0
      for (let k = 0; k < 10; k++) { const r = openPack({things: th, born: 1980, age: 12, week: Math.floor(k / PACKS_A_WEEK), have, flags, money: 9}, 'season')!; flags = r.flags; dbl += r.pulled.filter(p => p.double).length; have = [...have, ...r.pulled.filter(p => !p.double).map(p => p.card.id)] }
      const page = albumPages(th, 1980, 12, have).find(p => p.now)!
      expect(page.got, id).toBeLessThan(page.all); expect(page.got / page.all, id).toBeGreaterThan(.4); expect(dbl, id).toBeGreaterThan(5)
    }
  })
})
