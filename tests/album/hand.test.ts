import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
vi.mock('server-only', () => ({}))
import { LET_GO, autoThumb, foldCorner } from '@/lib/album/peel'
import { nearest, nextMoves } from '@/lib/album/smart'
import { splitName } from '@/lib/album/name'
import { nextPageOf, pressMark, slim, wingView, withStuck, type CatalogRow, type CopyRow, type Pressed } from '@/lib/album/view'
import plan from '@/content/manual/album-next.json'
import seven from '@/content/manual/album-page-7.json'
import eight from '@/content/manual/album-page-8.json'
import edition from '@/content/generated/album-edition-1.json'
import copy from '@/messages/en.album.json'

const area = (p: readonly (readonly [number, number])[]) => Math.abs(p.reduce((a, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]!; return a + x * v - u * y }, 0)) / 2
const info = (id: string) => ({ id, code: 'CLA', name: id }) as unknown as Parameters<typeof wingView>[0]
const rows = (club: string) => Array.from({ length: 12 }, (_, i) => [`${club}:${i + 1}`, club, i + 1, i < 6 ? 1 : 2, `${club}-p${i + 1}`, `Man ${i + 1}`]) as unknown as CatalogRow[]
const own = (club: string, n: number[], stuck = true, copies = 1): CopyRow[] => n.map((i) => [`${club}:${i}`, copies, stuck, 'base'])
const wing = (club: string, copies: CopyRow[]) => wingView(info(club), rows(club), copies, {}, {})

describe('the peel', () => {
  it('folds the sheet without losing any of it: what is off the backing is exactly what is in the air', () => {
    const f = foldCorner(150, 210, [80, 100])!
    expect(area(f.keep) + area(f.flap)).toBeCloseTo(150 * 210, 3)
    expect(f.k).toBeGreaterThan(0); expect(f.k).toBeLessThan(LET_GO)
  })
  it('a thumb pushed outward folds nothing, and the album’s own thumb always gets there', () => {
    expect(foldCorner(150, 210, [170, 230])).toBeNull()
    expect(foldCorner(150, 210, autoThumb(150, 210, 1))!.k).toBeGreaterThan(LET_GO)
  })
})

describe('the next move', () => {
  it('sticks the one that finishes a page first, and spends the pick where a page is nearest its end', () => {
    const w = [wing('a', [...own('a', [1, 2]), ...own('a', [3], false)]), wing('b', [...own('b', [1, 2, 3, 4, 5]), ...own('b', [7, 8, 9, 10, 11]), ...own('b', [6], false)])]
    const m = nextMoves(w, { wing: 'a', picks: 1 })
    expect(m[0]).toMatchObject({ kind: 'stick', club: 'b', page: 1, left: 0 })
    expect(m[1]).toMatchObject({ kind: 'pick', club: 'b', page: 2, left: 0 }); expect(m[1]!.slot.id).toBe('b:12')
  })
  it('an even race goes to the fan’s own club, and a whole or untouched page is not a race', () => {
    const w = [wing('a', own('a', [1, 2, 3, 4, 5])), wing('b', own('b', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]))]
    expect(nearest(w, 'a').map((n) => `${n.wing.info.id}${n.page.no}`)).toEqual(['a1', 'b2'])
    expect(nearest(w, 'b')[0]!.wing.info.id).toBe('b')
  })
  it('a new collector is still pointed at his own club', () => expect(nextMoves([wing('a', []), wing('b', [])], { wing: 'b', picks: 1 })[0]).toMatchObject({ kind: 'pick', club: 'b', page: 1 }))
})

describe('the sticker', () => {
  it('splits a name as the press does, from the same list', () => {
    expect(splitName('Virgil van Dijk')).toEqual(['Virgil', 'van Dijk']); expect(splitName('Rodinei')).toEqual(['', 'Rodinei'])
    const list = (f: string, re: RegExp) => [...re.exec(readFileSync(f, 'utf8'))![1]!.matchAll(/'([^']+)'/g)].map((m) => m[1]).sort()
    expect(list('lib/album/name.ts', /PARTICLES=new Set\(\[([^\]]+)\]/)).toEqual(list('scripts/album/stickers.py', /PARTICLES = \{([^}]+)\}/))
  })
  it('the light payload keeps the address of the pressing and drops the credit', () => {
    const p = { status: 'photo', file: '/album/stickers/a/1.webp', rev: 'abc', source: { file: 'A.jpg' } } as unknown as Pressed
    expect(pressMark(slim(p))).toBe(pressMark(p)); expect(slim(p).source).toBeUndefined()
  })
  it('a page counts what a run has already stuck, and leaves the rest alone', () => {
    const p = wing('a', own('a', [1])).pages[0]!, after = withStuck(p, new Set(['a:2', 'a:9']))
    expect(after.done).toBe(p.done + 1); expect(after.slots[1]!.stuck).toBe(true); expect(withStuck(p, new Set(['a:1']))).toBe(p)
  })
})

describe('page 8', () => {
  type Row = { slot: number; person_id: string; name: string; file: string; from: number; to: number; pos: string[] }
  const wings = (edition as unknown as { wings: Record<string, { person_id: string }[]> }).wings, p7 = seven.clubs as unknown as Record<string, Row[]>, p8 = eight.clubs as unknown as Record<string, Row[]>
  const sql = readFileSync('supabase/migrations/20261224090000_worker_album_page_8.sql', 'utf8')
  it('six new men a club, on the numbers printed on them, with their years and place', () => {
    for (const [club, list] of Object.entries(p8)) {
      expect(list).toHaveLength(6)
      const before = new Set([...wings[club]!, ...p7[club]!].map((r) => r.person_id)), slots = new Set(p7[club]!.map((r) => r.slot))
      for (const r of list) { expect(before.has(r.person_id), r.name).toBe(false); expect(slots.has(r.slot)).toBe(false); expect(r.slot).toBeGreaterThan(36); expect(r.slot).toBeLessThan(900); expect(r.from).toBeLessThanOrEqual(r.to); expect(r.pos.length).toBeGreaterThan(0); expect(readFileSync(`public${r.file}`).length).toBeGreaterThan(1000) }
    }
  })
  it('the migration holds the same rows, asleep until their day', () => {
    const ids = Object.entries(p8).flatMap(([c, l]) => l.map((r) => `${c}:${r.slot}`)).sort()
    expect([...sql.matchAll(/\('([a-z-]+:\d+)','[a-z-]+',3,\d+,8,.*,false,false,date '2027-01-15',now\(\)\)/g)].map((m) => m[1]).sort()).toEqual(ids)
    expect(eight.opens).toBe('2027-01-15')
  })
  it('is announced on its own date to the clubs that have it, and to nobody else', () => {
    const at = (id: string) => nextPageOf({ info: info(id), pages: [] }, plan, '2026-12-24')
    for (const c of Object.keys(wings)) expect(at(c)?.opens ?? null, c).toBe(p8[c] ? eight.opens : null)
  })
  it('the season page of LIFE is a paid reason with its own words, once a week', () => {
    expect(sql).toMatch(/'life_page',\s+'club',\s+'week',\s+1/); expect((copy.why as Record<string, string>).life_page).toBeTruthy()
    for (const r of ['page_complete', 'club_complete', 'manager_title', 'trivia_perfect', 'rumble_streak5', 'market_listing']) expect(sql).toContain(`'${r}'`)
  })
})

describe('LIFE on the table', async () => {
  const { shelfOf } = await import('@/lib/album/life')
  it('reads a life only from a save that holds one', () => {
    expect(shelfOf('hapoel-tel-aviv', null)).toBeNull(); expect(shelfOf('hapoel-tel-aviv', { cards: 'x', story: { state: { age: 12 } } })).toBeNull()
    const s = shelfOf('hapoel-tel-aviv', { cards: [], story: { state: { age: 12 } } })!
    expect(s.shelf.got).toBe(0); expect(s.whole).toEqual([]); expect(s.shelf.pages).toBeGreaterThan(0)
  })
  it('a forged card fills nothing', () => expect(shelfOf('hapoel-tel-aviv', { cards: ['made:1', 'up:2'], story: { state: { age: 12 } } })!.shelf.got).toBe(0))
})
