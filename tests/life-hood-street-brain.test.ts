import {describe, expect, it} from 'vitest'
import {readFileSync} from 'node:fs'
import {BRAIN_KEYS, BUDGET, MOOD_FLAG, ask, chance, glance, lastLived, moodFlag, newBrain, noticeChance, shutterHalf, type StreetCtx, type StreetWho, type WhoKind} from '@/lib/life/hood/streetBrain'
import {hoodWord} from '@/lib/life/hood/words'

const ctx = (o: Partial<StreetCtx> = {}): StreetCtx => ({wear: {shirt: true, year: 1986, lucky: false, scarf: false}, last: null, part: 'afternoon', matchday: false, rep: 2, deeds: {three: 0}, seed: 7, ...o})
const KINDS: WhoKind[] = ['passer', 'rival', 'kid', 'balcony', 'kiosk', 'cat', 'table', 'kids', 'hug', 'pair', 'shoulders', 'mother', 'trio']
const crowd = (n: number): StreetWho[] => Array.from({length: n}, (_, i) => ({id: `w${i}`, kind: KINDS[i % KINDS.length]!, bond: i % 4}))
/** a walk down the street: somebody new comes near every `step` seconds */
const walk = (c: StreetCtx, seconds: number, step = 1.5) => { const mem = newBrain(), who = crowd(40), out: {t: number; id: string; body: string; line: string | null}[] = []
  for (let t = 0, i = 0; t < seconds; t += step, i++) { const w = who[(i * 7) % who.length]!, r = ask(mem, c, w, t); if (r.body !== 'none') out.push({t, id: w.id, body: r.body, line: r.line}) }
  return out }

describe('LIFE · the street’s brain (lib/life/hood/streetBrain.ts)', () => {
  it('is deterministic by seed, and another seed is another street', () => {
    expect(walk(ctx(), 600)).toEqual(walk(ctx(), 600))
    expect(walk(ctx({seed: 8}), 600)).not.toEqual(walk(ctx(), 600))
    expect(chance(7, 'a', 3)).toBe(chance(7, 'a', 3))
    expect(glance(7, 2, 40)).toBe(glance(7, 2, 47.9))   // the same eight seconds of the street
    const hs = Array.from({length: 400}, (_, i) => chance(7, `p${i}`, i % 9)); expect(Math.min(...hs)).toBeGreaterThanOrEqual(0); expect(Math.max(...hs)).toBeLessThan(1)
    const mean = hs.reduce((a, b) => a + b, 0) / hs.length; expect(mean).toBeGreaterThan(0.4); expect(mean).toBeLessThan(0.6)
    expect(readFileSync('lib/life/hood/streetBrain.ts', 'utf8')).not.toMatch(/Math\.random\(/)
    // the passers-by of the stage ask the brain: the coin that was tossed there is gone
    const stage = readFileSync('lib/life/rush-render/stage.ts', 'utf8'); expect(stage).toMatch(/askStreet\(brain/); expect(stage).not.toMatch(/p\.react && Math\.random/)
  })

  it('says nothing of a result before it is lived, and forgets it two days on', () => {
    const before = moodFlag({}, {mission: 'the-night', done: [], day: 6, week: 3, open: 'the-night', outcome: 'lost'})
    expect(before).toEqual({}); expect(lastLived(before, {day: 6, week: 3})).toBeNull()
    expect(moodFlag({}, {mission: 'the-night', done: [], day: 2, week: 3, outcome: 'won'})).toEqual({})
    expect(moodFlag({}, {mission: null, done: ['the-night'], day: 6, week: 3, outcome: 'won'})).toEqual({})
    const after = moodFlag({}, {mission: 'the-night', done: ['the-night'], day: 6, week: 3, outcome: 'lost'})
    expect(typeof after[MOOD_FLAG]).toBe('string')
    expect(lastLived(after, {day: 6, week: 3})).toBe('lost'); expect(lastLived(after, {day: 0, week: 4})).toBe('lost'); expect(lastLived(after, {day: 1, week: 4})).toBe('lost')
    expect(lastLived(after, {day: 2, week: 4})).toBeNull(); expect(lastLived(after, {day: 5, week: 3})).toBeNull()
    // with no lived result the street has no result words at all, whatever he wears and whenever he walks
    for (const matchday of [false, true]) for (const part of ['morning', 'evening', 'night'] as const)
      for (const r of walk(ctx({matchday, part, seed: 3}), 1800)) expect(r.line ?? '').not.toMatch(/\.(won|lost|drew)\./)
    expect(shutterHalf(ctx({part: 'morning'}))).toBe(false)
    expect(shutterHalf(ctx({part: 'morning', last: 'lost'}))).toBe(true)
  })

  it('keeps to its budget: few bodies a minute, fewer words, nobody twice in a row', () => {
    for (const c of [ctx(), ctx({matchday: true, part: 'evening', wear: {shirt: true, year: 1986, lucky: true, scarf: true}, rep: 6}), ctx({last: 'won'}), ctx({last: 'lost', part: 'morning'})]) {
      const out = walk(c, 1800, 0.5)
      expect(out.length).toBeGreaterThan(10)
      for (let i = 0; i < out.length; i++) {
        const t = out[i]!.t
        expect(out.filter(r => r.t > t - BUDGET.window && r.t <= t).length).toBeLessThanOrEqual(BUDGET.bodies)
        if (i) expect(out[i]!.id).not.toBe(out[i - 1]!.id)
      }
      const lines = out.filter(r => r.line)
      for (let i = 1; i < lines.length; i++) expect(lines[i]!.t - lines[i - 1]!.t).toBeGreaterThanOrEqual(BUDGET.window)
      expect(lines.length).toBeLessThan(out.length / 2)   // most reactions are bodies, not words
    }
    // one person standing beside him is asked again and again: once, then never twice in a row
    const mem = newBrain(), one = {id: 'kiosk', kind: 'kiosk' as const, bond: 5}; let n = 0
    for (let t = 0; t < 600; t += 0.25) if (ask(mem, ctx(), one, t).body !== 'none') n++
    expect(n).toBe(1)
    // nothing on the glass already: no words when the host says so; a passer-by, a rival and the cat never speak
    for (let s = 0; s < 60; s++) { const m = newBrain(); expect(ask(m, ctx({seed: s}), {id: 'k', kind: 'kiosk', bond: 5}, 0, {words: false}).line).toBeNull()
      for (const kind of ['passer', 'rival', 'cat'] as const) expect(ask(newBrain(), ctx({seed: s}), {id: 'x', kind, bond: 0}, 0).line).toBeNull() }
  })

  it('reacts with sense to what he wears and to what happened', () => {
    const many = (c: StreetCtx, kind: WhoKind, bond = 0) => Array.from({length: 300}, (_, s) => ask(newBrain(), {...c, seed: s}, {id: 'x', kind, bond}, 0)).filter(r => r.body !== 'none')
    const plain = {shirt: false, year: null, lucky: false, scarf: false}
    expect(many(ctx({wear: plain}), 'rival').length).toBe(0)                       // a rival has nothing to glare at
    expect(many(ctx(), 'rival').every(r => r.body === 'glare')).toBe(true)
    expect(many(ctx(), 'passer').length).toBeGreaterThan(many(ctx({wear: plain}), 'passer').length)   // the shirt is seen
    expect(noticeChance(ctx({part: 'night'}), {id: 'x', kind: 'passer', bond: 0})).toBeLessThan(noticeChance(ctx(), {id: 'x', kind: 'passer', bond: 0}))
    expect(noticeChance(ctx({rep: 6}), {id: 'x', kind: 'passer', bond: 0})).toBeGreaterThan(noticeChance(ctx({rep: 0}), {id: 'x', kind: 'passer', bond: 0}))
    const lost = many(ctx({last: 'lost'}), 'table', 2)
    expect(lost.every(r => r.body === 'away' || r.body === 'nod')).toBe(true); expect(lost.some(r => r.body === 'away')).toBe(true)
    expect(lost.filter(r => r.line).every(r => r.line!.startsWith('hood.brain.lost.'))).toBe(true)
    expect(many(ctx({last: 'won'}), 'balcony', 3).every(r => r.body === 'wave')).toBe(true)
    expect(many(ctx({matchday: true, part: 'evening'}), 'trio').every(r => r.body === 'sing')).toBe(true)
    expect(many(ctx({matchday: true, part: 'evening', wear: plain}), 'trio').some(r => r.body === 'sing')).toBe(false)
    expect(many(ctx({last: 'lost', part: 'morning'}), 'kiosk', 3).every(r => r.shutter)).toBe(true)
    expect(many(ctx({last: 'lost'}), 'kids').every(r => r.line === null)).toBe(true)   // children say nothing of a loss
  })

  it('has words for every line, and they speak of the mood only', () => {
    expect(new Set(BRAIN_KEYS).size).toBe(BRAIN_KEYS.length)
    for (const k of BRAIN_KEYS) { const w = hoodWord(k)
      expect(w, k).not.toBe(k); expect(w.length, k).toBeLessThanOrEqual(48)
      expect(w, k).not.toMatch(/\d/); expect(w, k).not.toMatch(/[{}]/) }
    const said = new Set<string>()
    for (const last of [null, 'won', 'drew', 'lost'] as const) for (const part of ['morning', 'evening', 'night'] as const) for (const matchday of [false, true]) for (const shirt of [false, true])
      for (let s = 0; s < 40; s++) for (const kind of KINDS) for (const three of [0, 3]) { const l = ask(newBrain(), ctx({last, part, matchday, seed: s, rep: s % 7, deeds: {three}, wear: {shirt, year: shirt ? 1986 : null, lucky: shirt && s % 2 === 0, scarf: s % 3 === 0}}), {id: 'x', kind, bond: s % 5}, 0).line; if (l) said.add(l) }
    for (const l of said) expect(BRAIN_KEYS, l).toContain(l)
    expect(said.size).toBeGreaterThan(BRAIN_KEYS.length * 0.7)
  })
})
