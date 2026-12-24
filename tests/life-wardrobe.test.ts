import {describe, expect, it} from 'vitest'
import {CAST_BOOK} from '@/lib/life/hood/castBook'
import {isYellow} from '@/lib/life/hood/streetWear'
import {SETS, setsOf} from '@/lib/life/wardrobe/sets'
import {findSets, kitYear, outfitOf, ownOutfit, ownSet, pieceIn, strangerOutfit, strangerSets, wearerOf, type Cloth} from '@/lib/life/wardrobe/pick'
import {BOTTOM_CUTS, PIECES, TOP_CUTS, type PieceId, type Wearer} from '@/lib/life/wardrobe/types'
import {WORN_ITEMS} from '@/lib/life/rush-render/human/wornEra'

const HTA: Cloth = {club: 'hapoel-tel-aviv', p: '#c8102e', s: '#ffffff'}, PAO: Cloth = {club: 'panathinaikos', p: '#0a6b3c', s: '#ffffff'}
const WEARERS: Wearer[] = ['boy', 'girl', 'teen', 'man', 'woman', 'elder', 'elderwoman'], YEARS = [1955, 1965, 1975, 1985, 1996, 2005, 2015, 2026]
const all = (c: Cloth) => SETS.flatMap(s => Array.from({length: 8}, (_, i) => outfitOf(s, i * 131 + 7, c, {year: Math.min(s.years[1] ?? 2026, 2026)})))
const colours = (o: ReturnType<typeof outfitOf>) => [o.top.a, o.top.b, o.top.c, o.bottom.a, o.bottom.b, ...(o.shoes ? [o.shoes] : []), ...o.pieces.flatMap(p => [p.a, p.b])]

describe('LIFE · the wardrobe', () => {
  it('knows every cut and piece it names, and every set has a name of its own', () => {
    for (const s of SETS) {
      if (s.top.cut !== 'jersey') expect(TOP_CUTS, s.id).toContain(s.top.cut)
      expect(BOTTOM_CUTS, s.id).toContain(s.bottom.cut)
      for (const p of s.pieces ?? []) expect(PIECES, s.id).toHaveProperty(typeof p === 'string' ? p : p[0])
      expect(s.group === 'named', s.id).toBe(!!s.who)
    }
    const ids = SETS.map(s => `${s.id}|${s.who ?? ''}`); expect(new Set(ids).size).toBe(ids.length)
  })
  it('puts no yellow on Hapoel Tel Aviv, and never has to fall back to a grey to avoid it', () => {
    for (const o of all(HTA)) for (const c of colours(o)) { expect(isYellow(c), `${o.id} ${c}`).toBe(false); expect(c, o.id).not.toBe('#6f737b') }
  })
  it('never wears a colour the club bans', () => {
    const red = (hex: string) => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number]; return r > 120 && r > g * 1.7 && r > b * 1.7 }
    for (const o of all({...PAO, banned: red})) for (const c of colours(o)) expect(red(c), `${o.id} ${c}`).toBe(false)
  })
  it('dresses everybody of the cast book in clothes of his own', () => {
    // (Mum keeps the clothes her own look was drawn in, and Dad his denim while the boy is a child)
    for (const c of CAST_BOOK) { if (c.id === 'rachel' || c.id === 'kobi') continue; expect(setsOf(c.id).length, `${c.id} (${c.role})`).toBeGreaterThan(0) }
    for (const who of ['mate', 'dad', 'kiosk', 'neighbour', 'elder', 'amit', 'efi', 'keren', 'yonatan']) expect(setsOf(who).length, who).toBeGreaterThan(0)
  })
  it('gives Ofir a childhood, a youth and a manhood, and another shirt on a matchday', () => {
    const at = (age: number, match: boolean) => ownSet('mate', {age, year: age + 1974, match})?.id
    expect(at(8, false)).toBe('ofir-classic'); expect(at(16, true)).toBe('ofir-legacy'); expect(at(16, false)).toBe('ofir-street'); expect(at(30, true)).toBe('ofir-away'); expect(at(40, false)).toBe('ofir-grown')
    for (const who of ['mate', 'amit', 'efi', 'keren']) for (let age = 6; age < 50; age++) for (const match of [true, false]) expect(ownSet(who, {age, year: age + 1980, match}), `${who} ${age}`).toBeTruthy()
    expect(ownOutfit('nobody-we-know', HTA, {age: 30, year: 1996, match: true})).toBeNull()
  })
  it('has enough on the rail for every body in every decade: a street of forty is not in uniform', () => {
    for (const year of YEARS) for (const fits of WEARERS) for (const match of [true, false]) {
      const day = strangerSets({fits, fan: false, year, match}).length, fan = strangerSets({fits, fan: true, year, match}).length
      expect(day, `${fits} ${year}`).toBeGreaterThanOrEqual(fits === 'man' ? 4 : 2); expect(fan, `fan ${fits} ${year}`).toBeGreaterThanOrEqual(1)
    }
    for (const year of YEARS) { const recent: string[] = [], keys = new Set(Array.from({length: 40}, (_, i) => strangerOutfit(i * 7919 + 13, HTA, {fits: i % 3 ? 'man' : 'woman', fan: false, year, match: false, recent})!.key)); expect(keys.size, String(year)).toBeGreaterThan(24) }
  })
  it('is the same for the same person on every visit', () => {
    for (let i = 0; i < 30; i++) { const ask = {fits: 'man' as const, fan: i % 2 === 0, year: 1996, match: true}; expect(strangerOutfit(i, PAO, ask)).toEqual(strangerOutfit(i, PAO, ask)) }
  })
  it('keeps everything inside its years: no backwards cap in 1975, no headphones in 1965', () => {
    for (const s of SETS) for (const year of [1950, 1965, 1975, 1985, 1995, 2010]) for (const p of outfitOf(s, 3, HTA, {year}).pieces) expect(pieceIn(p.id, year), `${s.id} ${p.id} ${year}`).toBe(true)
    expect(pieceIn('cap-back', 1975)).toBe(false); expect(pieceIn('headphones', 1965)).toBe(false)
    // the street's own list of what may be worn when says the same (wornEra.ts)
    expect(PIECES['cap-back'][0]).toBe(WORN_ITEMS['baseball-cap-back']!.from)
  })
  it('asks the archive for real shirts only, and never invents one', () => {
    const has = (y: number) => [1984, 1986, 1995, 1996].includes(y)
    expect(kitYear('season', 1996, 0, has)).toBe(1996); expect(kitYear('old', 1997, 0, has)).toBe(1984); expect(kitYear('season', 1970, 0, has)).toBeNull()
    const s = SETS.find(x => x.id === 'season-shirt')!; expect(outfitOf(s, 1, HTA, {year: 1978, hasKit: has}).kit).toBeNull(); expect(outfitOf(s, 1, HTA, {year: 1996, hasKit: has}).kit).toBe(1996)
  })
  it('keeps the active end for the match, the street for the day, and one hand for what it carries', () => {
    const w = (match: boolean) => strangerSets({fits: 'man', fan: true, year: 1996, match}).filter(x => x.s.group === 'terrace').reduce((a, x) => a + x.w, 0)
    expect(w(true)).toBeGreaterThan(w(false) * 3)
    for (const o of all(HTA)) if (o.pieces.some(p => p.id === 'tote' || p.id === 'megaphone')) expect(['pockets', 'crossed', 'paper', 'camera'], o.id).not.toContain(o.idle)
    expect(findSets({group: 'terrace', piece: 'drum' as PieceId}).map(s => s.id)).toEqual(['drummer'])
    expect(wearerOf({child: true, female: true})).toBe('girl'); expect(wearerOf({grey: true})).toBe('elder')
  })
  it('dresses the people a scene brings by their job, in every year, and the men of nobody’s colours in nobody’s', async () => {
    const jobs = ['steward', 'guard:0', 'guard:1', 'guard:2', 'man:0', 'man:1', 'man:2', 'man:3', 'man:4', 'kid', 'x-man', 'x-old']
    for (const who of jobs) for (const year of YEARS) for (const match of [true, false]) expect(ownOutfit(who, HTA, {age: 30, year, match}), `${who} ${year}`).toBeTruthy()
    // the reflective bib is of its years; before it the gateman wore a coat
    expect(ownSet('steward', {age: 30, year: YEARS[2]!, match: true})?.id).toBe('gate-coat'); expect(ownSet('steward', {age: 30, year: YEARS[4]!, match: true})?.id).toBe('gate-bib')
    for (const who of ['man:3', 'man:4', 'guard:0', 'guard:1', 'guard:2']) expect(colours(ownOutfit(who, HTA, {age: 30, year: YEARS[4]!, match: true})!), who).not.toContain(HTA.p)
    // every one of them is asked for by the stage, and nobody there is dressed by hand
    const {readFileSync} = await import('node:fs'), stage = readFileSync('lib/life/rush-render/stage.ts', 'utf8')
    expect(stage).toContain("sceneFig('steward'"); expect(stage).toContain('sceneFig(c.who'); expect(stage).toContain("sceneFig('kid'"); expect(stage).not.toMatch(/gateMan = troupe\.make/)
  })
})
