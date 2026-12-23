import {existsSync, readFileSync, readdirSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {findKits, homeOf, type KitBook} from '@/lib/kit/worn/record'
import {picsOf} from '@/lib/kit/worn/paint'
import {_forgetBooks, loadWorn} from '@/lib/kit/worn/book'
import {kitsWorn} from '@/lib/clubs/kits-worn'
import {loadKitWear, lookOfWorn, _forgetKits} from '@/lib/life/hood/kitWear'

const books = readdirSync('public/club-kits/worn').filter(f => f.endsWith('.json')).map(f => JSON.parse(readFileSync(`public/club-kits/worn/${f}`, 'utf8')) as KitBook)
const book = (c: string) => books.find(b => b.club === c)!
const HEX = /^#[0-9a-f]{6}$/i

describe('the kit book: every shirt taken apart once (docs/rules/kit-worn-book.md)', () => {
  for (const b of books) it(`${b.club}: every drawing of the archive is in it, whole and tagged`, () => {
    const ids = new Set(b.kits.map(k => k.id)); expect(ids.size).toBe(b.kits.length)
    const cards = (JSON.parse(readFileSync(`public/club-kits/${b.club}/svg/index.json`, 'utf8')) as {kits: {id: string}[]}).kits.map(k => k.id)
    expect(cards.filter(c => !ids.has(c))).toEqual([])
    for (const k of b.kits) {
      for (const c of [k.base, k.collar, k.sleeve]) expect(c, k.id).toMatch(HEX)
      expect(['crew', 'vee', 'polo']).toContain(k.neck); expect(['home', 'away', 'third', 'gk', 'cup', 'special'], k.id).toContain(k.slot); expect(k.tags, k.id).toContain(k.slot)
      expect(existsSync('public' + k.svg), k.svg).toBe(true)
      for (const f of picsOf(k)) expect(existsSync('public' + f), `${k.id} ${f}`).toBe(true)
      for (const m of k.marks) expect(m.w > 0 && m.w < 0.5 && m.r > 0, k.id).toBe(true)
    }
    const own = kitsWorn(b.club)!; expect(own.count).toBe(b.kits.length); expect(own.checked).toEqual(b.kits.filter(k => k.grade === 'checked').map(k => k.id))
  })
  it('a checked shirt has its crest and its photographed garment, on its card unless the owner drew the card', () => {
    for (const b of books) for (const k of b.kits.filter(k => k.grade === 'checked')) {
      // a shirt photographed without a crest has none: two of Olympiacos' in the sixties
      if (!['fka-k-304833', 'fka-k-312877'].includes(k.id)) expect(k.marks.some(m => m.k === 'crest'), `${b.club} ${k.id}`).toBe(true)
      expect(existsSync(`public/club-kits/worn/shot/${b.club}/${k.id}.webp`), k.id).toBe(true)
      if (!k.svg.endsWith('.svg')) continue
      const s = readFileSync('public' + k.svg, 'utf8'); if (s.includes('data-layer="')) expect(s, k.id).toContain('data-worn="shot"')
    }
  })
  it('the owner\'s two examples wear the crest, maker and sponsor of their own season', () => {
    const h = homeOf(book('hapoel-tel-aviv').kits, 1998)!, p = homeOf(book('panathinaikos').kits, 1995)!
    expect([h.id, h.neck, h.grade]).toEqual(['hta-fka-24619', 'polo', 'checked']); expect(h.marks.map(m => m.f).join()).toMatch(/keter-red-patch.*keter-1999-hebrew/)
    expect([p.id, p.neck, p.grade]).toEqual(['fka-k-348537', 'polo', 'checked']); expect(p.marks.map(m => m.f).join()).toMatch(/interamerican-1995/)
  })
  it('the pilots and the two clubs of Athens and Piraeus have every shirt written by hand, with its garment on its card', () => {
    for (const c of ['hapoel-tel-aviv', 'panathinaikos', 'olympiacos', 'aek-athens']) for (const k of book(c).kits) {
      expect(k.grade, `${c} ${k.id}`).not.toBe('drawn'); expect(existsSync(`public/club-kits/worn/shot/${c}/${k.id}.webp`), `${c} ${k.id}`).toBe(true)
    }
    const h = homeOf(book('hapoel-tel-aviv').kits, 1997)!; expect([h.neck, h.sleeve, h.grade]).toEqual(['polo', '#f6f5f2', 'checked']); expect(h.marks.map(m => m.f).join()).toMatch(/hapoel-1997/)
  })
  it('answers by season, slot and tag', () => { const k = findKits(book('panathinaikos').kits, {slot: 'home', tags: ['adidas'], from: 1995, to: 1998, grade: 'checked'}); expect(k.length).toBeGreaterThan(1); expect(k.every(x => x.year >= 1995 && x.year <= 1998)).toBe(true) })
  it('LIFE wears the record, and a plain shirt when there is none', async () => {
    _forgetKits(); _forgetBooks(); const b = book('panathinaikos'), k = homeOf(b.kits, 1995)!
    expect((await loadWorn('panathinaikos/' + k.id, async () => b))?.id).toBe(k.id)
    const FB = {main: '#00874f', second: '#ffffff'}, t = (worn?: string) => ({crest: null, cards: [], kits: [{year: 1995, season: '1995/96', src: worn ? k.svg : "/none.svg", book: worn}]})
    const w = await loadKitWear(t('panathinaikos/' + k.id), 1995, FB, async () => readFileSync('public' + k.svg, 'utf8')); expect(w!.worn.id).toBe(k.id); expect(w!.main).toBe(k.base)
    const n = await loadKitWear(t(), 1995, FB, async () => { throw new Error('gone') }); expect(n!.worn.base).toBe(FB.main); expect(n!.worn.marks).toEqual([])
    expect(lookOfWorn({...k, front: [['hoops', '#ffffff', 0.05, 0.05]]}, FB).pattern).toBe('hoops')
  })
})
