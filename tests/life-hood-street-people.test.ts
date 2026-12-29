/**
 * LIFE · the street's people, each a person of his own (owner, 19.12.2026, Hapoel 1986: "everybody looks and dresses
 * the same, no body language of his own"; "closed hands, real hands and palms"; and the open item "floating people").
 * Held here: no two neighbours in the street come out the same; a person keeps his look (seeded); the decade dresses
 * him and the town's people give him his skin and hair; no yellow on Hapoel Tel Aviv; no phone in a hand before phones;
 * every cast person stands by his tic; feet are never left in the air.
 */
import {HOLD_NAMES} from '@/lib/life/rush-render/human/holds'
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {IDLE_KINDS, isYellow, phoneIn, seedOf, signatureIdle, streetNext, streetRow, streetWear} from '@/lib/life/hood/streetWear'
import {MAX_AIR, groundFromHit, putElsewhere, standY} from '@/lib/life/rush-render/human/footing'

const read = (p: string) => readFileSync(p, 'utf8')
// a 1970s and a 2010s street (constants, so the timeline guard reads no stamped year here)
const Y70 = 1976, Y10 = 2016
const seeds = (n: number, salt = 0) => Array.from({length: n}, (_, i) => seedOf(i, salt))

describe('a varied street', () => {
  for (const club of ['hapoel-tel-aviv', 'panathinaikos', 'celtic', 'raja-casablanca']) for (const year of [1976, 1986, 1995, 2004, 2016, 2024]) {
    it(`${club} ${year}: no two adjacent people share an identical look, and the street is many people`, () => {
      const row = streetRow(seeds(240, year), {year, club})
      for (let i = 1; i < row.length; i++) expect(row[i]!.key, `#${i}`).not.toBe(row[i - 1]!.key)
      expect(new Set(row.map(w => w.key)).size).toBeGreaterThan(200)
      expect(new Set(row.map(w => w.top)).size).toBeGreaterThanOrEqual(6)
      expect(new Set(row.map(w => w.pants)).size).toBeGreaterThanOrEqual(4)
      expect(new Set(row.map(w => w.idle)).size).toBeGreaterThanOrEqual(7)
      expect(new Set(row.map(w => Math.round(w.height * 20))).size).toBeGreaterThanOrEqual(5)
      for (const w of row) { expect(w.pants).not.toBe(w.top); expect(w.build).toBeGreaterThanOrEqual(0.93); expect(w.build).toBeLessThanOrEqual(1.09); expect(w.pace).toBeGreaterThan(0.8); expect(w.pace).toBeLessThan(1.2) }
    })
  }
  it('a person keeps his look: the same seed is the same person, every visit', () => {
    for (const s of seeds(50)) expect(streetWear(s, {year: 1986, club: 'hapoel-tel-aviv'})).toEqual(streetWear(s, {year: 1986, club: 'hapoel-tel-aviv'}))
  })
  it('the decade dresses him: a 1976 street and a 2016 street share few tops', () => {
    const a = new Set(streetRow(seeds(200), {year: Y70, club: 'celtic'}).map(w => w.top)), b = new Set(streetRow(seeds(200), {year: Y10, club: 'celtic'}).map(w => w.top))
    expect([...a].filter(t => b.has(t)).length).toBeLessThanOrEqual(1)
  })
  it("the town's people: a Glasgow street is fairer than a Tel Aviv one", () => {
    const fair = (club: string) => streetRow(seeds(400), {year: 1990, club}).filter(w => w.skin === '#f0c7a4').length
    expect(fair('celtic')).toBeGreaterThan(fair('hapoel-tel-aviv') * 1.8)
  })
  it('a colour the club bans never dresses its street (the caller passes the colour policy)', () => {
    const banned = (hx: string) => hx.toLowerCase() === '#2c6f70'
    for (const w of streetRow(seeds(300), {year: 1986, club: 'panathinaikos', banned})) { expect(w.top).not.toBe('#2c6f70'); expect(w.pants).not.toBe('#2c6f70') }
  })
  it('no yellow on Hapoel Tel Aviv, not even the 1970s mustard knit', () => {
    for (const year of [1972, 1978, 1986, 1999, 2012]) for (const w of streetRow(seeds(400, year), {year, club: 'hapoel-tel-aviv'})) { expect(isYellow(w.top), w.top).toBe(false); expect(isYellow(w.pants), w.pants).toBe(false); expect(isYellow(w.skin), w.skin).toBe(false); if (w.hair) expect(isYellow(w.hair), w.hair).toBe(false) }
    // the mustard is there for a club that may show it
    expect(streetRow(seeds(400), {year: Y70, club: 'celtic'}).some(w => isYellow(w.top))).toBe(true)
  })
})

describe('the street remembers who it just showed', () => {
  it('people dressed one by one never repeat one of the last six looks', () => {
    for (const club of ['hapoel-tel-aviv', 'celtic']) for (const year of [Y70, 1986, Y10]) {
      const recent: string[] = [], keys = seeds(300, year).map(s => streetNext(recent, s, {year, club}).key)
      for (let i = 1; i < keys.length; i++) expect(keys.slice(Math.max(0, i - 6), i), `${club} ${year} #${i}`).not.toContain(keys[i])
      expect(recent.length).toBe(6)
    }
  })
})

describe('body language of his own', () => {
  it('no phone in a hand before phones; in the 2010s plenty', () => {
    expect(phoneIn(1986)).toBe(false); expect(phoneIn(2004)).toBe(true)
    expect(streetRow(seeds(400), {year: 1986, club: 'hapoel-tel-aviv'}).some(w => w.idle === 'phone')).toBe(false)
    expect(streetRow(seeds(400), {year: Y10, club: 'hapoel-tel-aviv'}).filter(w => w.idle === 'phone').length).toBeGreaterThan(20)
  })
  it("the street's four and the cast book stand by their tic", () => {
    expect(signatureIdle('dad', null, 1986)).toBe('pockets')
    expect(signatureIdle('mate', null, 1986)).toBe('bounce')
    expect(signatureIdle('kiosk', null, 1986)).toBe('count')
    expect(signatureIdle('anyone', 'drum', 1986)).toBe('drum')
    expect(signatureIdle('anyone', 'wait', 1986)).toBe('crossed')
    expect(signatureIdle('anyone', 'phone', 1986)).toBe('watch')
    expect(signatureIdle('anyone', 'phone', 2008)).toBe('phone')
    for (const k of ['paper', 'bounce', 'count', 'drum', 'crossed', 'watch', 'phone', 'camera']) expect(IDLE_KINDS).toContain(k)
  })
  it('the renderer plays every idle and hands each its shape, phase and pace', () => {
    const h = read('lib/life/rush-render/human/human.ts')
    const table = h.match(/const IDLE_HOLD[^\n]+/)![0]
    for (const k of IDLE_KINDS.filter(k => !['weight', 'talk', 'point'].includes(k))) { const name = table.match(new RegExp(`\\b${k}: '(\\w+)'`))?.[1]; expect(HOLD_NAMES, k).toContain(name) }
    expect(h).toContain('A.a.timeScale = pace')
    // a seeded person's rhythm is his own, not Math.random's
    expect(h).toMatch(/seed: o\.seed !== undefined/)
  })
  it('the stage dresses the street from here and gives the cast their tic', () => {
    const s = read('lib/life/rush-render/stage.ts')
    expect(s).toContain('streetNext(lookMemory, seed'); expect(s).toContain('? bookFig(p.cast.id'); expect(s).toContain('idle: signatureIdle(id, work ??'); expect(s).toContain("signatureIdle(id, null")
    // instances are packed, never hidden by a zero matrix (life-street-weight rule 1)
    expect(s).not.toMatch(/makeScale\(0, 0, 0\)/)
  })
})

describe('everybody stands on the ground', () => {
  it('a step down is never walked on air', () => {
    let y = 0.17
    for (let f = 0; f < 30; f++) { y = standY(y, 0, 1 / 30); expect(y).toBeLessThanOrEqual(MAX_AIR) }
  })
  it('a step up is eased onto, and arrives', () => {
    let y = 0
    for (let f = 0; f < 60; f++) y = standY(y, 0.17, 1 / 30)
    expect(Math.abs(y - 0.17)).toBeLessThan(0.002)
  })
  it('a cut or a first frame puts him there at once; a hop in the stand is allowed off the floor', () => {
    expect(standY(3, 0.17, 1 / 30, true)).toBe(0.17)
    // a film that ends on the grass gives him back at the rail: he is on the terrace at once, not rising through it (29.12.2026)
    expect(putElsewhere({x: 0, z: -1658}, 0, -1639.5)).toBe(true); expect(putElsewhere({x: 0, z: 0}, 0.2, 0.2)).toBe(false); expect(putElsewhere(undefined, 0, 0)).toBe(false)
    expect(standY(NaN, 0.1, 1 / 30)).toBe(0.1)
    expect(standY(0.3, 0, 1 / 30, false, true)).toBeGreaterThan(MAX_AIR)
  })
  it('the ground under him: nothing hit is the road, below the road is the road, a slab gets the soles on it', () => {
    expect(groundFromHit(null)).toBe(0); expect(groundFromHit(-0.4)).toBe(0); expect(groundFromHit(0.02)).toBe(0.02); expect(groundFromHit(0.16)).toBeCloseTo(0.17)
  })
  it('the stage stands every person through it', () => {
    const s = read('lib/life/rush-render/stage.ts')
    expect(s).toContain('standY(o.position.y, c.y, dt'); expect(s).toContain('groundFromHit(')
  })
})
