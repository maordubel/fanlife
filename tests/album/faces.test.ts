import {existsSync, readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import ledger from '@/content/generated/album-stickers.json'
import roster from '@/content/generated/album-roster.json'
import life from '@/content/generated/album-life-faces.json'
import casting from '@/content/manual/album-face-casting.json'
import {PRESSED, CATALOG} from '@/lib/album/server'
import {lifeMen} from '@/lib/clubs/life/things'
import {manOf} from '@/lib/life/hood/printings'
import {PILOTS} from '@/lib/life/lock/pilots'

/** Owner, 24.12.2026: no sticker without a face, and every face his own (docs/rules/album-in-the-hand.md, 8 and 9). */
type Row = {club?: string; name: string; eid?: string; file: string; rev?: string; status?: string; portrait?: string | null; source?: {file?: string; image?: string; via?: string; author?: string; license?: string} | null}
const wing = Object.entries(ledger.stickers as unknown as Record<string, Row>)
const squad = Object.entries(roster.stickers as unknown as Record<string, Row>)
const men = Object.entries(life.stickers as unknown as Record<string, Row>)
const cast = casting.cast as Record<string, {none?: boolean; not?: string[]}>
const real = (file: string) => existsSync(`public${file}`) && readFileSync(`public${file}`).length > 6000

describe('every sticker has a face', () => {
  it('each pressed man has his picture on the disk, stamped', () => {
    for (const [key, r] of [...wing, ...squad, ...men]) { expect(real(r.file), key).toBe(true); expect(r.rev, key).toBeTruthy() }
  })
  it('nothing the album shows, today or on a later page, is unpressed', () => {
    for (const [id] of CATALOG) expect(PRESSED[id]?.file && real(PRESSED[id]!.file), id).toBe(true)
  })
  it.each([...PILOTS])('no man of %s in LIFE is dealt without his face', club => {
    const cards = lifeMen(club)
    expect(cards.length).toBeGreaterThan(36)
    for (const c of cards) { expect(c.src, c.name).toBeTruthy(); expect(real(c.src!.split('?')[0]!), c.name).toBe(true) }
    // a man's code is his own; his sticker of another decade carries it too (rule life-sticker-challenge)
    const whose = new Map<string, string>()
    for (const c of cards) { expect(whose.get(c.code) ?? manOf(c.id), c.id).toBe(manOf(c.id)); whose.set(c.code, manOf(c.id)) }
    expect(new Set(cards.map(c => `${c.code} ${c.decade ?? ''}`)).size).toBe(cards.length)
    expect(new Set(cards.map(c => c.src!.split('?')[0])).size).toBe(cards.length)
  })
})

describe('every face is his own', () => {
  it('a card a reader refused is not worn', () => {
    for (const [key, r] of [...wing, ...squad]) {
      const c = cast[key]
      if (c?.none) expect(r.source, key).toBeNull()
      if (c?.not) expect(c.not, key).not.toContain(r.source?.image)
    }
  })
  it('one man has one sticker of a club', () => {
    const seen = new Map<string, string>()
    for (const [key, r] of [...wing, ...squad]) {
      const pic = r.source?.image ?? (r.source?.via === 'commons' ? r.source.file : null)
      if (!pic) continue
      const at = `${key.split(':')[0]} ${pic}`
      expect(seen.get(at), key).toBeUndefined()
      seen.set(at, key)
    }
  })
  it('no name stands twice in one club', () => {
    const plain = (n: string) => n.replace(/đ/gi, 'dj').normalize('NFD').replace(/[^a-z ]/gi, '').toLowerCase()
    const seen = new Map<string, string>()
    for (const [key, r] of [...wing, ...squad]) {
      const at = `${key.split(':')[0]} ${plain(r.name)}`
      expect(seen.get(at), `${key} ${r.name}`).toBeUndefined()
      seen.set(at, key)
    }
  })
  it("a photograph pressed for LIFE keeps its author and licence", () => {
    // a picture handed over with approval (via "owner") names its permission; its photographer is not known and never made up
    for (const [key, r] of men) if (r.status === 'photo') { if (r.source?.via !== 'owner') expect(r.source?.author, key).toBeTruthy(); expect(r.source?.license, key).toBeTruthy() }
  })
})
