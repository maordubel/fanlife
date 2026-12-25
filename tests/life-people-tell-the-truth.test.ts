/**
 * LIFE · the people of the street tell the truth (the court's story ruling, 25.12.2026): nobody is called by another club's
 * name, nobody texts before there were texts, a pick never wears the key of the scene's own words, a man who has gone away
 * hands out no work, and an old save is never answered with a missing line.
 */
import {describe, expect, it} from 'vitest'
import {CAST_BOOK, castBookWords, castMeet, castSceneId} from '@/lib/life/hood/castBook'
import {DRAMAS, dramaChoose, dramaFor, dramaWords} from '@/lib/life/hood/story/drama'
import {TWINS} from '@/lib/life/hood/story/drama/twins'
import {CHECK_INS, checkInDue, howAt, TEXTS_FROM} from '@/lib/life/hood/story/drama/checkins'
import {LIFE_MISSIONS} from '@/lib/life/hood/story/stages'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {GIVEN_BY} from '@/lib/life/hood/story/givers-map'
import he from '@/lib/life/hood/i18n/he.json'

const HE = he as Record<string, string>
const named = CAST_BOOK.filter(c => c.kind === 'fiction' && c.name)

describe('a name belongs to its own club', () => {
  it('no line every club hears calls a person of the cast by his Hapoel name', () => {
    // (THE WORKER's own scenes, `dr.w-…`, are heard on its club only)
    const lines = [...Object.entries(castBookWords()).filter(([k]) => !k.startsWith('hood.cast.')), ...Object.entries(dramaWords()).filter(([k]) => !k.startsWith('dr.w-') && !k.startsWith('dr.who.')), ...Object.entries(STORY_WORDS)]
    const bad = lines.flatMap(([k, v]) => named.filter(c => new RegExp(`(^|[^\\p{L}])${c.name}([^\\p{L}]|$)`, 'u').test(v)).map(c => `${k}: ${c.name}`))
    expect(bad).toEqual([])
  })
  it('Dor and Neta are men in every line said about them', () => {
    const own = Object.entries(dramaWords()).filter(([k]) => /^dr\.(dor-not-for-me|dor-leaflet|neta-credit|w-l02)\./.test(k))
    expect(own.length).toBeGreaterThan(20)
    for (const [k, v] of own) { expect(v, k).not.toMatch(/\b(she|her|hers)\b/i); expect(HE[k] ?? '', k).not.toMatch(/(^|[^א-ת])(היא|מארגנת|התוכנית שלה|הקיר שלה)([^א-ת]|$)/) }
  })
})

describe('a meeting', () => {
  it('no pick is named like the scene’s own words', () => {
    for (const c of CAST_BOOK) for (const p of c.picks) expect(['say', 'see', 'title', 'kicker'], `${c.id} ${p.id}`).not.toContain(p.id)
  })
  it('an answer renamed since the save was made still has its gesture', () => {
    const erez = CAST_BOOK.find(c => c.id === 'crowd-erez')!, m = castMeet(erez, {[`scene:${castSceneId('crowd-erez')}`]: 'say'})
    expect(m.kind).toBe('gesture')
    if (m.kind === 'gesture') { expect(castBookWords()[m.key]).toBeTruthy(); expect(HE[m.key]).toBeTruthy() }
  })
  it('the old fan is first met with his glass, before his place on the step', () => {
    const s = {flags: {}, money: 0, keeps: [], bonds: {}, done: [], age: 6}
    expect(dramaFor({who: 'veteran', club: 'panathinaikos', state: s as never, any: true})?.id).toBe('veteran-first-look')
  })
})

describe('a word between scenes', () => {
  it('nobody texts before there were texts; after it a teenager is texted', () => {
    for (const c of CHECK_INS) for (let age = 6; age <= 48; age++) {
      expect(howAt(age, c.id, TEXTS_FROM - 1), `${c.id} at ${age}`).not.toBe('text')
      if (age >= 13 && age < 20) expect(howAt(age, c.id, TEXTS_FROM)).toBe('text')
    }
  })
  it('the street asks it with his birth year', () => {
    const flags = {'dr:gx-mic-01': 'radio', 'drw:gx-mic-01': 1}
    const at = (born: number) => checkInDue({age: 16, week: 9, day: 1, flags, born}, () => true)!.how
    expect(at(TEXTS_FROM - 22)).not.toBe('text'); expect(at(TEXTS_FROM)).toBe('text')
  })
  it('she writes from the new city on a postcard', () => {
    expect(checkInDue({age: 40, week: 9, day: 1, flags: {'dr:melanie-plans': 'wish', 'drw:melanie-plans': 1}, born: 1978}, () => true)!.how).toBe('postcard')
  })
})

describe('who asks', () => {
  it('the man who has gone away hands out no work', () => { expect(Object.values(GIVEN_BY)).not.toContain('shlomi-tattoo') })
})

describe('one conversation, once', () => {
  const by = (id: string) => DRAMAS.find(d => d.id === id)!
  it('a twin names two scenes that exist and answers that exist in both', () => {
    for (const [w, t] of Object.entries(TWINS)) {
      expect(by(w)?.club, w).toBe('hapoel-tel-aviv'); expect(by(t.of), t.of).toBeTruthy(); expect(by(t.of).club, t.of).toBeUndefined()
      for (const [a, b] of Object.entries(t.as)) { expect(by(w).choices.some(c => c.id === a), `${w} ${a}`).toBe(true); expect(by(t.of).choices.some(c => c.id === b), `${t.of} ${b}`).toBe(true) }
    }
  })
  const state = (age: number, flags: Record<string, unknown> = {}) => ({flags: {'scene:cb-dor': 'fold', ...flags}, money: 9, keeps: [], bonds: {}, done: [], age}) as never
  const lived = (fx: readonly unknown[]) => Object.fromEntries((fx as {flag?: string; v?: unknown}[]).filter(e => e.flag).map(e => [e.flag!, e.v]))
  it('on its own club the original is played and the twin is answered with it; the follow-up still comes', () => {
    expect(dramaFor({who: 'dor', club: 'hapoel-tel-aviv', state: state(32), any: true})?.id).not.toBe('dor-not-for-me')
    const w = dramaFor({who: 'dor', club: 'hapoel-tel-aviv', state: state(33), any: true})!
    expect(w.id).toBe('w-l02')
    const flags = lived(dramaChoose(w, '1', false, state(33))!.fx)
    expect(flags['dr:dor-not-for-me']).toBe('plan')
    for (const age of [34, 36, 37]) expect(dramaFor({who: 'dor', club: 'hapoel-tel-aviv', state: state(age, flags), any: true})?.id).not.toBe('dor-not-for-me')
    expect(dramaFor({who: 'dor', club: 'hapoel-tel-aviv', state: state(38, flags), any: true})?.id).toBe('dor-leaflet')
  })
  it('missed on its own club, the talk is still had; every other club keeps its own', () => {
    expect(dramaFor({who: 'dor', club: 'hapoel-tel-aviv', state: state(36), any: true})?.id).toBe('dor-not-for-me')
    expect(dramaFor({who: 'dor', club: 'panathinaikos', state: state(33), any: true})?.id).toBe('dor-not-for-me')
  })
})

describe('a mission is opened by a person', () => {
  it('every offer is somebody’s own words, never the narrator’s', () => {
    const told = LIFE_MISSIONS.map(m => `story.m.${m.id}.offer`).filter(k => { const o = STORY_WORDS[k]; return !!o && !/^“/.test(o) })
    expect(told).toEqual([])
  })
  it('no phone and no card machine before their years', () => {
    expect(dramaWords()['dr.vendor-gone.l0']).not.toMatch(/card reader/i)
  })
})
