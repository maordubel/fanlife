/**
 * LIFE · the hall's posters and FAN LIFE's own products (rules life-ussishkin-reconstruction 13-14, life-own-products):
 * posters hang only on the boards that carried one, the sheet is the one the code asks for, no yellow, no rail in the bank.
 */
import {createHash} from 'node:crypto'
import {existsSync, readFileSync} from 'node:fs'
import sharp from 'sharp'
import {describe, expect, it} from 'vitest'
import {isYellow} from '@/lib/isYellow'
import {AD_BUILD, AD_CELLS, AD_SHEET, adSheet, FLOOR_AD, FLOOR_ADS, HUNG_ADS} from '@/lib/life/hood/places/hallAds'
import {HALL, HALL_FIXTURES, HALL_STANDS, rowHeight} from '@/lib/life/hood/places/hall'
import {hallSeats} from '@/lib/life/hood/places/hallSeats'
import {forTheBoy, PRODUCTS} from '@/lib/life/products'
import {adQuads} from '@/lib/life/rush-render/look/hallAdPrint'

const sheet = (w: number) => `public/life/hall-ads/ads-${w}.webp`

describe('the posters', () => {
  it('are asked for by the hash of what ships, a light sheet for the phone', () => {
    const h = createHash('sha256'); for (const w of [2048, 1024]) h.update(readFileSync(sheet(w)))
    expect(h.digest('hex').slice(0, 8)).toBe(AD_BUILD)
    expect(adSheet(true)).toContain('ads-1024.webp?v=' + AD_BUILD); expect(readFileSync(sheet(1024)).length).toBeLessThan(200_000); expect(readFileSync(sheet(2048)).length).toBeLessThan(700_000)
  })
  it('lie inside the sheet, none over another', () => {
    const c = Object.entries(AD_CELLS)
    for (const [id, [x, y, w, h]] of c) { expect(x + w, id).toBeLessThanOrEqual(AD_SHEET.w); expect(y + h, id).toBeLessThanOrEqual(AD_SHEET.h)
      for (const [other, [a, b, d, e]] of c) if (other !== id) expect(x < a + d && a < x + w && y < b + e && b < y + h, `${id} over ${other}`).toBe(false) }
  })
  it('carry no yellow', async () => {
    for (const w of [2048, 1024]) { const {data, info} = await sharp(sheet(w)).removeAlpha().raw().toBuffer({resolveWithObject: true}); let n = 0
      expect(info.width).toBe(w); for (let i = 0; i < data.length; i += 3) if (isYellow(data[i]!, data[i + 1]!, data[i + 2]!)) n++
      expect(n, String(w)).toBe(0) }
  }, 30_000)
  it('hang where one was seen, inside the hall, kept in proportion', () => {
    expect(HUNG_ADS.length).toBeGreaterThan(15); expect(adQuads().getAttribute('position').count).toBe(HUNG_ADS.length * 4)
    for (const q of HUNG_ADS) { const [, , w, h] = AD_CELLS[q.ad], real = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]) / (q.y1 - q.y0), art = w / h
      expect(q.ref, q.ad).toMatch(/^([ABCD] \d\d:\d\d|owner \d\d\.\d\d\.\d{4}$)/); expect(q.y0, q.ad).toBeGreaterThan(0); expect(real / art, q.ad).toBeGreaterThan(.75); expect(real / art, q.ad).toBeLessThan(1.35) }
    expect(HUNG_ADS.filter(q => q.match).map(q => q.ad)).toEqual(['desk'])
    for (const f of FLOOR_ADS) { expect(Math.abs(f.u) + FLOOR_AD.w / 2).toBeLessThan(14); expect(Math.abs(f.v) + FLOOR_AD.h / 2).toBeLessThan(7.5) }
  })
})

describe('the pale bank and the bench (owner, 25.12.2026)', () => {
  const far = HALL_STANDS.find(s => s.id === 'far')!, sc = HALL_FIXTURES.screenS2
  it('is fourteen even rows with nothing between them', () => {
    expect(far.rows).toBe(14); for (let r = 1; r < far.rows; r++) expect(rowHeight(far, r) - rowHeight(far, r - 1)).toBeCloseTo(far.rise, 6)
    expect(new Set(hallSeats().filter(s => s.stand === 'far').map(s => s.row)).size).toBe(14)
  })
  it('one screen stands in front of the bank and behind the players, leaning over them', () => {
    const top = sc.v + sc.lean * (sc.high.top - sc.mid)
    expect(sc.v).toBeGreaterThanOrEqual(far.v1); expect(sc.lean).toBeGreaterThan(0); expect(top).toBeLessThan(HALL_FIXTURES.benchV - .3); expect(top).toBeLessThan(HALL_FIXTURES.desk.v0)
    expect([sc.wall, sc.mid, sc.top, sc.high.top]).toEqual([...[sc.wall, sc.mid, sc.top, sc.high.top]].sort((a, b) => a - b))
  })
  it('no bench and no table blocks a stair', () => {
    const things = [...HALL_FIXTURES.benches.map(b => [b.u - b.half, b.u + b.half]), [HALL_FIXTURES.side.u0, HALL_FIXTURES.desk.u1], [HALL_FIXTURES.redBox.u0, HALL_FIXTURES.redBox.u1]]
    for (const m of far.aisles) for (const [a, b] of things) expect(a! >= m + HALL.aisle || b! <= m - HALL.aisle, `${m}: ${a}-${b}`).toBe(true)
  })
})

describe('our own products', () => {
  it('each has its models, a phone copy no heavier than the desk one, and words', () => {
    for (const p of PRODUCTS) { expect(p.slogan.length * p.line.length, p.id).toBeGreaterThan(0); expect(p.models.length, p.id).toBeGreaterThan(0)
      for (const m of p.models) { const f = `public/life/products/${m}`; expect(existsSync(f + '.glb') && existsSync(f + '-m.glb'), m).toBe(true); expect(readFileSync(f + '-m.glb').length).toBeLessThanOrEqual(readFileSync(f + '.glb').length); expect(readFileSync(f + '.glb').length, m).toBeLessThan(130_000) } }
  })
  it('the cigarettes and the beer are not for him before sixteen', () => {
    expect(PRODUCTS.filter(p => p.adults).map(p => p.id)).toEqual(['mavro', 'sunny']); for (const age of [undefined, 6, 15]) expect(forTheBoy(age).some(p => /cigar|beer/.test(p.kind)), String(age)).toBe(false); expect(forTheBoy(16).length).toBe(PRODUCTS.length)
  })
})
