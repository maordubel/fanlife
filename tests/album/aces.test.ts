import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import aces from '@/content/manual/album-aces.json'
import edition from '@/content/generated/album-edition-1.json'
import copy from '@/messages/en.album.json'
import ledger from '@/content/generated/album-stickers.json'
import { isAce, lit, swapList, wingView, type AceRow, type CatalogRow, type Pressed } from '@/lib/album/view'

/** THE ALBUM 2 (01.12.2026): aces, the page filter, the swap list — and the aces file and the migration saying the same thing */
const info = { id: 'club-a', code: 'CLA', name: 'Club A' } as unknown as Parameters<typeof wingView>[0]
const catalog = [['club-a:1', 'club-a', 1, 1, 'p1', 'One'], ['club-a:2', 'club-a', 2, 1, 'p2', 'Two'], ['club-a:3', 'club-a', 3, 2, 'p3', 'Three']] as unknown as CatalogRow[]
const face = { status: 'photo', frame: 'club', file: '/album/stickers/club-a/2.webp', portrait: 'card' } as unknown as Pressed
const aceRows: AceRow[] = [{ id: 'club-a:901', club: 'club-a', slot: 901, base: 'club-a:2', name: 'Two', era: '1980s', person: 'p2' }, { id: 'club-a:902', club: 'club-a', slot: 902, base: 'club-a:3', name: 'Three', era: '1990s', person: 'p3' }]

describe('aces in the view', () => {
  const w = wingView(info, catalog, [['club-a:1', 3, true, 'base'], ['club-a:2', 1, false, 'base'], ['club-a:901', 1, true, 'gold']], { 'club-a:2': face }, {}, {}, aceRows)
  it('an ace man is ace-only: his frame is the ace\'s, never a regular sticker, and it is not counted toward the page', () => {
    expect(w.pages.flatMap((p) => p.slots).some((s) => s.ace)).toBe(false)
    const two = w.pages[0]!.slots[1]!, three = w.pages[1]!.slots[0]!
    expect(two.aceCard?.id).toBe('club-a:901')
    expect(two).toMatchObject({ have: true, stuck: true, copies: 0, best: 'gold' })
    expect(three).toMatchObject({ have: false, stuck: false, copies: 0 })
    expect(w.pages.map((p) => [p.done, p.size])).toEqual([[1, 1], [0, 0]])
    expect(w.total).toBe(1)
  })
  it('a won ace is held and stuck, gold, and wears the face pressed for his regular sticker', () => {
    const [won, locked] = w.aces
    expect(won).toMatchObject({ have: true, stuck: true, best: 'gold', ace: true, code: 'CLA–A1' })
    expect(won!.image).toMatch(/^\/album\/stickers\/club-a\/2\.webp\?v=/)
    expect(locked).toMatchObject({ have: false, stuck: false })
  })
  it('an ace id is told apart from a sticker id', () => {
    expect(isAce('club-a:901')).toBe(true)
    expect(isAce('club-a:36')).toBe(false)
    expect(isAce('hapoel-tel-aviv:103')).toBe(false)
  })
  it('the filter lights the right slots and dims the rest', () => {
    const s = w.pages.flatMap((p) => p.slots)
    expect(s.filter((x) => lit(x, 'missing')).map((x) => x.id)).toEqual([])
    expect(s.filter((x) => lit(x, 'hand')).map((x) => x.id)).toEqual([])
    expect(s.filter((x) => lit(x, 'spares')).map((x) => x.id)).toEqual(['club-a:1'])
    expect(s.every((x) => lit(x, 'all'))).toBe(true)
  })
  it('the swap list says what is needed and what can be given, by code — never an ace', () => {
    expect(swapList([w])).toEqual({ need: [], spare: ['CLA\u201301 \u00d72'] })
  })
})

describe('the aces file', () => {
  const file = aces as unknown as { aces: Record<string, { slot: number; base: string; name: string; person_id: string }[]> }
  const wings = (edition as unknown as { wings: Record<string, { slot: number; name: string; person_id: string }[]> }).wings
  const sql = readFileSync('supabase/migrations/20261201090000_worker_album_aces_awards.sql', 'utf8')
  it('every ace is a man of the edition, numbered past the pages, at most three a club', () => {
    for (const [club, rows] of Object.entries(file.aces)) {
      expect(rows.length).toBeGreaterThan(0)
      expect(rows.length).toBeLessThanOrEqual(3)
      for (const a of rows) {
        expect(a.slot).toBeGreaterThan(900)
        const base = wings[club]!.find((r) => `${club}:${r.slot}` === a.base)
        expect(base?.name).toBe(a.name)
        expect(base?.person_id).toBe(a.person_id)
      }
    }
  })
  it('every ace wears a real face — a photograph or a card, never a painted one (owner, 01.12.2026)', () => {
    const pressed = (ledger as unknown as { stickers: Record<string, { status: string; portrait?: string | null }> }).stickers
    for (const rows of Object.values(file.aces)) for (const a of rows) {
      expect(pressed[a.base]?.status).toBe('photo')
      expect(pressed[a.base]?.portrait).not.toBe('painted')
    }
  })
  it('the migrations insert exactly the aces of the file (inserted as 101+, renumbered 901+ by the page-7 migration)', () => {
    const ids = Object.entries(file.aces).flatMap(([club, rows]) => rows.map((r) => `${club}:${r.slot}`))
    const inSql = [...sql.matchAll(/\('([a-z-]+):(10\d)',/g)].map((m) => `${m[1]}:${Number(m[2]) + 800}`)
    expect(inSql.sort()).toEqual(ids.sort())
    expect(readFileSync('supabase/migrations/20261201110000_worker_album_page_7.sql', 'utf8')).toContain("id = club || ':' || (slot + 800), slot = slot + 800")
  })
  it('every reason the database pays for has its words on the envelope', () => {
    const reasons = [...sql.matchAll(/\('([a-z0-9_]+)',\s*'(?:club|ace|envelope)',\s*'(?:day|week|month|ever)'/g)].map((m) => m[1]!)
    expect(reasons.length).toBe(6)
    for (const r of reasons) expect((copy.why as Record<string, string>)[r]).toBeTruthy()
  })
})

describe('the next page', () => {
  const w = wingView(info, catalog, [], {}, {})
  const plan = { default: { opens: '2026-12-15', stickers: 6 }, clubs: { 'club-b': { opens: '2027-01-10', stickers: 12 } } }
  it('follows the club\'s last page, with its date and its count', async () => {
    const { nextPageOf } = await import('@/lib/album/view')
    expect(nextPageOf(w, plan, '2026-12-01')).toEqual({ no: 3, opens: '2026-12-15', stickers: 6 })
  })
  it('hides itself on its own day — a page that has not arrived is never promised as already open', async () => {
    const { nextPageOf } = await import('@/lib/album/view')
    expect(nextPageOf(w, plan, '2026-12-15')).toBeNull()
  })
})

describe('page 7', () => {
  const seven = JSON.parse(readFileSync('content/manual/album-page-7.json', 'utf8')) as { opens: string; page: number; clubs: Record<string, { slot: number; name: string; person_id: string; file: string }[]> }
  const wings = (edition as unknown as { wings: Record<string, { name: string; person_id: string }[]> }).wings
  const sql7 = readFileSync('supabase/migrations/20261201110000_worker_album_page_7.sql', 'utf8')
  it('six men a club, none already in the album, each keeping the number printed on him', () => {
    for (const [club, rows] of Object.entries(seven.clubs)) {
      expect(rows).toHaveLength(6)
      const inAlbum = new Set(wings[club]!.map((r) => r.person_id))
      for (const r of rows) {
        expect(inAlbum.has(r.person_id)).toBe(false)
        expect(r.slot).toBeGreaterThan(36)
        expect(r.slot).toBeLessThan(900)
        expect(r.file).toMatch(new RegExp(`^/album/roster/${club}/`))
      }
    }
  })
  it('the migration holds the same rows, waiting for their day', () => {
    const ids = Object.entries(seven.clubs).flatMap(([club, rows]) => rows.map((r) => `${club}:${r.slot}`)).sort()
    const inSql = [...sql7.matchAll(/\('([a-z-]+:\d+)','[a-z-]+',2,/g)].map((m) => m[1]).sort()
    expect(inSql).toEqual(ids)
    expect(sql7).toContain(`date '${seven.opens}'`)
  })
})
