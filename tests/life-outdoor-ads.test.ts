/**
 * LIFE · our own adverts out of doors (rules life-own-products 8-9, life-bloomfield-before-the-rebuild): the sheet is the one the
 * code asks for, fits a phone's texture, carries no yellow; every place has something to hang and no board is left blank.
 */
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import sharp from 'sharp'
import {describe, expect, it} from 'vitest'
import {isYellow} from '@/lib/isYellow'
import BOARDS from '@/lib/life/hood/bloomfield/boards.json'
import {boardAds, OUTDOOR_BUILD, OUTDOOR_CELLS, OUTDOOR_SHEET, outdoorSheet, roofAds, streetAds, type OutdoorAd} from '@/lib/life/outdoorAds'
import {bent, outdoorQuads, upright} from '@/lib/life/rush-render/look/outdoorPrint'

const file = (w: number) => `public/life/outdoor-ads/boards-${w}.webp`
const HOUSE = ['book', 'tapes', 'dubel', 'dubid', 'out', 'offsides', 'manager'] as const

describe('the sheet', () => {
  it('is asked for by the hash of what ships and fits the card', () => {
    const h = createHash('sha256'); for (const w of [2048, 1024]) h.update(readFileSync(file(w)))
    expect(h.digest('hex').slice(0, 8)).toBe(OUTDOOR_BUILD); expect(outdoorSheet(true)).toContain('boards-1024')
    expect(OUTDOOR_SHEET.h).toBeLessThanOrEqual(4096); expect(readFileSync(file(1024)).length).toBeLessThan(400_000); expect(readFileSync(file(2048)).length).toBeLessThan(1_300_000)
  })
  it('gives each advert its own place', () => {
    const c = Object.entries(OUTDOOR_CELLS)
    for (const [id, [x, y, w, h]] of c) { expect(x + w, id).toBeLessThanOrEqual(OUTDOOR_SHEET.w); expect(y + h, id).toBeLessThanOrEqual(OUTDOOR_SHEET.h)
      for (const [other, [a, b, d, e]] of c) if (other !== id) expect(x < a + d && a < x + w && y < b + e && b < y + h, `${id} over ${other}`).toBe(false) }
  })
  it('carries no yellow', async () => {
    for (const w of [2048, 1024]) { const {data} = await sharp(file(w)).removeAlpha().raw().toBuffer({resolveWithObject: true}); let n = 0
      for (let i = 0; i < data.length; i += 3) if (isYellow(data[i]!, data[i + 1]!, data[i + 2]!)) n++
      expect(n, String(w)).toBe(0) }
  }, 60_000)
})

describe('what hangs', () => {
  it('every list names cells of the sheet, never a blank, and every house title is on the boards in every era', () => {
    for (const y of [1986, 1999, 2000, 2021]) for (const list of [boardAds(y), streetAds(y), roofAds(y)] as readonly (readonly OutdoorAd[])[]) { expect(new Set(list).size).toBe(list.length); for (const a of list) { expect(OUTDOOR_CELLS[a], a).toBeTruthy(); expect(a).not.toMatch(/^(plain|green)/) } }
    for (const y of [1986, 2010]) for (const b of HOUSE) expect(boardAds(y).some(a => a === b || a === `${b}-old`), `${b} ${y}`).toBe(true)
  })
  it('old Bloomfield sells every board it has, no neighbour twice', () => {
    for (const era of ['seats', 'terrace'] as const) { const list = BOARDS[era]; expect(list.length).toBeGreaterThan(20)
      list.forEach((b, i) => { expect(OUTDOOR_CELLS[b.ad as OutdoorAd], b.ad).toBeTruthy(); expect(b.ad).not.toMatch(/^(plain|green)/); expect(b.ref.length).toBeGreaterThan(3); if (i && list[i - 1]!.ad === b.ad) expect(Math.hypot(list[i - 1]!.p[1]![0]! - b.p[0]![0]!, list[i - 1]!.p[1]![2]! - b.p[0]![2]!), `${era} ${b.ad}`).toBeGreaterThan(8) }) }
  })
  it('a poster faces the way it is told and wraps a pillar without a gap', () => {
    const g = outdoorQuads([upright('leah', 0, 1, 0, 0, 4, 1)]); expect(g.getAttribute('normal').getZ(0)).toBeCloseTo(1); expect(g.getAttribute('position').getX(1)).toBeCloseTo(2)
    const s = bent('st-leah', 0, 0, 0, 0, 0.55, 1.1, 1.6); for (let k = 1; k < s.length; k++) { expect(s[k]!.p[0]).toEqual(s[k - 1]!.p[1]); expect(s[k]!.u[0]).toBeCloseTo(s[k - 1]!.u[1]) }
  })
})
