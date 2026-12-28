import {readFileSync} from 'node:fs'
import {beforeAll, describe, expect, it} from 'vitest'
import ledger from '@/content/generated/album-stickers.json'
import albumClubs from '@/content/generated/album-clubs.json'
import {loadClub} from '@/lib/clubs/resolver'
import {lifeThings} from '@/lib/clubs/life/things'
import {pressMark, stickerCode, type Pressed} from '@/lib/album/view'
import {afterLoose, looseCard, looseOut} from '@/lib/life/hood/packets'
import {type HoodThings} from '@/lib/life/hood/things'
import {faceLayout, FACE_H, FACE_W} from '@/lib/life/rush-render/look/stickerFace'

/** look round §2: a street sticker is THE ALBUM's sticker — the same id, the same face, the same code, the same wing */
const PRESSED = (ledger as unknown as {stickers: Record<string, Pressed>}).stickers
const CLUBS = albumClubs as unknown as Record<string, {name: string; primary: string; on: string; initials: string; code: string}>
let things: HoodThings

describe('LIFE · the street sticker is THE ALBUM\'s sticker', () => {
  beforeAll(async () => { const c = await loadClub('olympiacos'); things = lifeThings(c!.data) }, 120000)
  it('carries THE ALBUM\'s wing exactly as THE ALBUM prints it', () => {
    const w = things.wing!, a = CLUBS.olympiacos!
    expect(w).toMatchObject({id: 'olympiacos', name: a.name, primary: a.primary, on: a.on, initials: a.initials, code: a.code})
  })
  it('gives every album sticker the album\'s face, address and code for that id', () => {
    const album = things.cards.filter(c => /^olympiacos:\d+$/.test(c.id))
    expect(album.length).toBeGreaterThan(10)
    for (const c of album) {
      const slot = Number(c.id.split(':')[1]), p = PRESSED[c.id]
      expect(c.code, c.id).toBe(stickerCode(things.wing!.code, slot))
      expect(c.src, c.id).toBe(p?.file ? `${p.file}?v=${pressMark(p)}` : null)
      expect(typeof c.era).toBe('string')
    }
  })
  it('the loose one of the week is one man of his season, the same until he picks it up, new for the first three', () => {
    let have: string[] = [], flags: Record<string, string | number | boolean> = {'album:seed': 'a'}
    for (let week = 1; week <= 8; week++) {
      const life = {things, born: 1980, age: 10, week, have, flags}, hit = looseCard(life)!
      expect(looseOut(flags, week)).toBe(true); expect(looseCard(life)).toEqual(hit)
      expect(hit.card.from).toBeLessThanOrEqual(1990); expect(hit.card.to).toBeGreaterThanOrEqual(1990)
      expect(hit.double).toBe(have.includes(hit.card.id)); if (week <= 3) expect(hit.double).toBe(false)
      if (!hit.double) have = [...have, hit.card.id]
      flags = afterLoose(flags, week); expect(looseOut(flags, week)).toBe(false)
    }
  })
  it('prints the drawn frame in the album\'s proportions (5:7, the plate under the window, the foot at the bottom)', () => {
    expect(FACE_W / FACE_H).toBeCloseTo(5 / 7, 3)
    const L = faceLayout()
    expect(L.win.y + L.win.h).toBeLessThan(L.plate.y); expect(L.plate.y + L.plate.h).toBeLessThan(L.foot.y)
    expect(L.foot.y + L.foot.h).toBeLessThanOrEqual(L.draw.y + L.draw.h); expect(L.win.h).toBeGreaterThan(FACE_H * 0.4)
  })
  it('shows StickerFace itself on the reveal, in the bag and on the album glass; the street plane is a 5:7 card', () => {
    for (const f of ['FoundCard.tsx', 'BagScreen.tsx', 'AlbumScreen.tsx']) expect(readFileSync(`components/clubs/life/hood/${f}`, 'utf8'), f).toMatch(/<LifeSticker card=/)
    expect(readFileSync('components/clubs/life/hood/LifeSticker.tsx', 'utf8')).toMatch(/<StickerFace s=\{faceOf\(card\)\} w=\{wing\}/)
    const stage = readFileSync('lib/life/rush-render/stage.ts', 'utf8')
    expect(stage).toMatch(/PlaneGeometry\(0\.36, 0\.504\)/)
    expect(stage).toMatch(/stickerFace\(c, faceWing!/)
  })
})
