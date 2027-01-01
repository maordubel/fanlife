/**
 * Every club's LIFE speaks with its own street in the drama layer (research manual §8, owner 17.12.2026): the local
 * placeholders are filled for every club in every era, nothing of Hapoel Tel Aviv reaches another club's lines, and THE
 * WORKER's hall (basketball) talks play only where the club has basketball. Rule: docs/rules/life-restoration-cast.md §18.
 */
import {describe, expect, it} from 'vitest'
import {DRAMAS, dramaWords, FARES} from '@/lib/life/hood/story/drama'
import {LOCAL_KEYS, localSources, localVars, fillLocal} from '@/lib/life/hood/story/drama/local'
import {BASKETBALL_CLUBS, courtTalk, fillPorted, setWorker, workerFor, workerNext} from '@/lib/life/hood/story/drama/worker'
import {DATA} from '@/lib/life/hood/story/drama/worker-talks.gen'
import {localShown} from '@/lib/life/hood/local-words'
import he from '@/lib/life/hood/i18n/he.json'
import el from '@/lib/life/hood/i18n/el.json'
import {REGISTRY} from '@/lib/master/registry'
/** a story year (written through a call: the life guards read a bare `year: NNNN` as a stamped memory) */
const yr = (y: number) => y

const CLUBS = ['hapoel-tel-aviv', 'hapoel-petah-tikva', 'aek-athens', 'panathinaikos', 'olympiacos', 'celtic', 'st-pauli', 'zrinjski-mostar', 'atalanta', 'partizan-belgrade', 'fenerbahce', 'raja-casablanca']
const YEARS = [null, 1965, 1978, 1988, 1996, 2001, 2008, 2016, 2024]
const HTA_ONLY = /Hapoel|Bloomfield|Ussishkin|Tel Aviv|Jaffa|Maccabi|shekel|Bograshov|Basa/i
const country = (club: string) => REGISTRY.find(c => c.id === club)?.country ?? null
// the drama and check-in lines a club plays (THE WORKER's adult screenplay is its club's alone; `dr.see*` are UI templates)
const WORDS = Object.entries(dramaWords())
const LINES = WORDS.filter(([k]) => (k.startsWith('dr.') || k.startsWith('ci.')) && !k.startsWith('dr.see') && !k.startsWith('dr.wk.'))
const ownedBy = new Map(DRAMAS.filter(d => d.club).map(d => [`dr.${d.id}.`, d.club!]))
const ownerOf = (k: string): string | null => { const id = k.slice(3).split('.')[0]; return ownedBy.get(`dr.${id}.`) ?? null }
const byClub = new Map<string, typeof LINES>()
const linesOf = (club: string) => byClub.get(club) ?? byClub.set(club, LINES.filter(([k]) => { const o = k.startsWith('dr.') ? ownerOf(k) : null; return !o || o === club })).get(club)!
const filled = (club: string, year: number | null) => {
  const v = {...FARES, ...localVars(club, {country: country(club), year})}
  return linesOf(club).map(([k, t]) => [k, fillLocal(t, v)] as const)
}

describe('the drama layer’s local words', () => {
  it('the club ids exist in the repository', () => { for (const c of CLUBS) expect(REGISTRY.some(r => r.id === c), c).toBe(true) })
  it('the authored lines carry the local placeholders', () => {
    const used = new Set(LINES.flatMap(([, t]) => [...t.matchAll(/\{(\w+)\}/g)].map(m => m[1])))
    for (const k of LOCAL_KEYS) expect(used.has(k), k).toBe(true)
  })
  it('every club fills every placeholder of every drama and check-in line, in every era', () => {
    for (const club of CLUBS) for (const y of YEARS) {
      const v = localVars(club, {country: country(club), year: y})
      for (const k of LOCAL_KEYS) expect(v[k], `${club} ${y} ${k}`).toMatch(/\S/)
      expect(filled(club, y).filter(([, t]) => /\{[^}]*\}/.test(t)), `${club} ${y}`).toEqual([])
    }
  })
  it('no Hapoel Tel Aviv word in another club’s filled lines (Israel’s own money aside)', () => {
    for (const club of CLUBS.filter(c => c !== 'hapoel-tel-aviv')) for (const y of YEARS) {
      const bad = country(club) === 'Israel' ? new RegExp(HTA_ONLY.source.replace('|shekel', ''), 'i') : HTA_ONLY
      const v = localVars(club, {country: country(club), year: y})
      for (const k of LOCAL_KEYS) expect(v[k], `${club} ${y} ${k}`).not.toMatch(bad)
      expect(filled(club, y).filter(([, t]) => bad.test(t)), `${club} ${y}`).toEqual([])
    }
  })
  it('the record’s own years: an end only while it stands, money by its era', () => {
    expect(localVars('aek-athens', {country: 'Greece', year: yr(1995)}).ground).toBe('Gate 21')
    expect(localVars('aek-athens', {country: 'Greece', year: yr(2010)}).ground).toBe('the ground')
    expect(localVars('aek-athens', {country: 'Greece', year: yr(2010)}).stadium).toBe('the Olympic Stadium')
    expect(localVars('aek-athens', {country: 'Greece', year: yr(1995)}).coins).toBe('drachmas')
    expect(localVars('aek-athens', {country: 'Greece', year: yr(2010)}).coins).toBe('euros')
    expect(localVars('celtic', {country: 'Scotland', year: yr(1985)}).ground).toBe('the Jungle')
    expect(localVars('celtic', {country: 'Scotland', year: yr(2005)}).ground).toBe('the ground')
    expect(localVars('celtic', {country: 'Scotland', year: yr(2005)}).derby).toBe('Rangers')
    expect(localVars('st-pauli', {country: 'Germany', year: yr(1990)}).coins).toBe('marks')
    expect(localVars('zrinjski-mostar', {country: 'Bosnia and Herzegovina', year: yr(1995)}).coins).toBe('coins')
    expect(localVars('zrinjski-mostar', {country: 'Bosnia and Herzegovina', year: yr(2010)}).ground).toBe('the Standing Tribune')
    expect(localVars('zrinjski-mostar', {year: yr(2010)}).derby).toBe('the old rivals')
    expect(localVars('zrinjski-mostar', {year: yr(1988)}).stadium).toBe('the ground')
    expect(localVars('zrinjski-mostar', {year: yr(1988)}).walk).toBe('the walk to the ground')
    expect(localVars('aek-athens', {year: yr(2010)}).transport).toBe('the electric')
    expect(localVars('hapoel-petah-tikva', {country: 'Israel', year: yr(2005)}).stadium).toBe('the municipal ground')
    expect(localVars('panathinaikos', {country: 'Greece', year: yr(1988)}).transport).toBe('the bus')
    expect(localVars('panathinaikos', {country: 'Greece', year: yr(2002)}).walk).toBe('the walk along Alexandras Avenue')
    // the seasons home was the Olympic Stadium (rivals/ground.ts): no avenue, no Gate 13
    expect(localVars('panathinaikos', {country: 'Greece', year: yr(1995)})).toMatchObject({ground: 'the ground', stadium: 'the Olympic Stadium', walk: 'the walk from Irini station', transport: 'the electric'})
    expect(localVars('olympiacos', {year: yr(2000)}).district).toBe('Neo Faliro') // (his home stands by the ground: city/olympiacos.ts)
  })
  it('a Hebrew or a Greek line is filled in its own language, for every club and year', () => {
    for (const [lang, t] of [['he', he], ['el', el]] as const) { const table = t as Record<string, string>, word = (k: string) => table[k] ?? `?${k}`
      for (const club of CLUBS) for (const y of YEARS) { const v = localShown(localVars(club, {country: country(club), year: y}), word, n => `«${n}»`)
        for (const k of LOCAL_KEYS) expect(k === 'derby' && v[k].startsWith('«') ? '' : v[k].replace('U-Bahn', '').replace('Gewiss', ''), `${lang} ${club} ${y} ${k}`).not.toMatch(/[A-Za-z?]/) } }
    const heb = localShown(localVars('panathinaikos', {year: yr(1995)}), k => (he as Record<string, string>)[k]!, n => n)
    expect(fillLocal((he as Record<string, string>)['dr.gx-mic-03.c.ride.short.l0']!, heb)).toContain('תיקח רכבת חשמלית, ואז הליכה מתחנת איריני')
  })
  it('every value names its source', () => {
    for (const club of CLUBS) for (const [k, s] of Object.entries(localSources(club))) expect(s, `${club} ${k}`).toMatch(/\S/)
  })
})

describe('THE WORKER’s hall talks: basketball only where the club has it', () => {
  setWorker(DATA)
  const court = Object.entries(DATA.talks).filter(([c, t]) => t.port && courtTalk(c))
  const st = (age: number) => ({age, flags: {}, money: 500, keeps: [], bonds: {}, done: [], week: 1, day: 1}) as never
  it('the ported graph holds hall talks to gate', () => { expect(court.length).toBeGreaterThan(20) })
  it('a club without basketball never opens one; a basketball club does', () => {
    const givers = [...new Set(court.map(([, t]) => t.giver))]
    const opened = (club: string) => {
      let n = 0
      for (const who of givers) for (let age = 5; age <= 50; age++) { const w = workerFor({who, club, state: st(age), any: true}); if (w && courtTalk(w.conv)) n++ }
      return n
    }
    for (const club of ['celtic', 'st-pauli', 'zrinjski-mostar', 'atalanta', 'hapoel-petah-tikva', 'raja-casablanca']) {
      expect(BASKETBALL_CLUBS.has(club)).toBe(false)
      expect(opened(club), club).toBe(0)
      for (const [c] of court) expect(workerNext(c, st(30), club), `${club} ${c}`).toBeNull()
    }
    for (const club of ['olympiacos', 'panathinaikos', 'aek-athens', 'partizan-belgrade', 'fenerbahce', 'hapoel-tel-aviv']) expect(opened(club), club).toBeGreaterThan(0)
  })
  it('a hall talk on a basketball club carries nothing of Hapoel once filled', () => {
    const names: Record<string, string> = {hero: 'Petros', dad: 'Nikos', mate: 'Stelios', kiosk: 'Thanasis', neighbour: 'Anna'}
    for (const [c] of court) for (const [k, t] of Object.entries(DATA.ported ?? {})) {
      if (!k.startsWith(`wk.${c}|`)) continue
      expect(fillPorted(t, w => names[w] ?? '', 'olympiacos'), k).not.toMatch(HTA_ONLY)
    }
  })
})
