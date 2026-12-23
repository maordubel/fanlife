/**
 * LIFE · the flare at the gate (`acts3d/frisk.ts`; owner, 23.12.2026). The place decides and nothing else: three places
 * on him pass at every seed and level, every other place is found. Asked only of a grown man, by his mate, where flares burn.
 */
import {describe, expect, it} from 'vitest'
import {FRISK, FRISK_DEF, FLARE_AGE, GATE_FLARE, PLACE, SAFE, SPOTS, friskDots, friskHide, friskHold, friskInput, friskNext, friskPick, friskStars, friskStart, friskStep, friskTap, spotAt, touching, type FriskS, type Spot} from '@/lib/life/hood/acts3d/frisk'
import {asksFlare, FLARE_DONE, FLARE_FAIL, FLARE_WAYS} from '@/lib/life/hood/story/crew-offers'
import {missionById} from '@/lib/life/hood/story/director'
import {flaresAllowed} from '@/lib/life/hood/cine/films'
import {storyWord} from '@/lib/life/hood/story/words'
import {controlsNow} from '@/lib/life/hood/acts/controls'
import he from '@/lib/life/hood/i18n/he.json'
import el from '@/lib/life/hood/i18n/el.json'

const start = (seed = 3, level = 0) => friskStart({seed, level, act: GATE_FLARE})
const play = (s: FriskS, k: Spot, hold = false) => { friskPick(s, k); friskHide(s); for (let i = 0; i < 4000 && !s.done; i++) { if (hold) friskHold(s, touching(s) > 0.05); friskStep(s, 1 / 60) } return s }

describe('the flare at the gate', () => {
  it('under the foot, down the front and down the back pass; anywhere else is found, whatever he does', () => {
    expect([...SAFE].sort()).toEqual(['groin', 'seat', 'sole'])
    for (const k of SPOTS) for (let seed = 1; seed <= 6; seed++) for (const level of [0, 1, 2]) for (const hold of [false, true]) {
      const s = play(start(seed, level), k, hold), pass = SAFE.includes(k)
      expect(s.done).toBe(true); expect(s.found, `${k} ${seed}`).toBe(!pass)
      const r = FRISK_DEF.result(s)
      expect(r.flags[FLARE_DONE]).toBe(pass ? 'passed' : 'caught'); expect(r.flags['act:gate-flare:where']).toBe(k)
      expect(friskStars(s) > 0).toBe(pass)
    }
  })
  it('a held breath is the third star, and never decides the search', () => {
    expect(friskStars(play(start(), 'sole', true))).toBe(3); expect(friskStars(play(start(), 'sole'))).toBe(2)
  })
  it('the finger finds every place he can see, a swipe turns him, buttons go through all ten', () => {
    const s = start(), seen = new Set<string>()
    for (const rear of [false, true]) { s.rear = rear; for (const d of friskDots(s)) { expect(spotAt(s, {u: d.at.u, y: d.at.y})).toBe(d.k); seen.add(d.k) } }
    expect(seen.size).toBe(SPOTS.length)
    s.rear = false; friskInput(s, {k: 'down', p: {x: 0.3, y: 0.5}, aim: null} as never); friskInput(s, {k: 'up', p: {x: 0.6, y: 0.5}, aim: null} as never); expect(s.rear).toBe(true)
    const t = start(), all = new Set<string>(); for (let i = 0; i < SPOTS.length; i++) { friskNext(t); all.add(t.pick!) } expect(all.size).toBe(SPOTS.length)
  })
  it('nothing on the glass says which places are safe before he chooses', () => {
    const s = start(); expect(friskDots(s).every(d => !d.on)).toBe(true); expect(Object.keys(friskDots(s)[0]!).sort()).toEqual(['at', 'k', 'on'])
    expect(controlsNow(s as never).map(c => c.id)).not.toContain('hide'); friskPick(s, 'belt'); expect(controlsNow(s as never).map(c => c.id)).toContain('hide')
  })
  it('the tap way gets him in, for two stars', () => { const s = start(); for (let i = 0; i < 4000 && !s.done; i++) { if (i % 30 === 0) friskTap(s); friskStep(s, 1 / 60) } expect(s.found).toBe(false); expect(friskStars(s)).toBe(2) })
  it('he is searched where the picture has him, both sides, and every line has words in three languages', () => {
    for (const k of SPOTS) for (const key of [`story.act3d.frisk.say.${k}`, `story.act.cue.frisk-${k}`]) { expect(storyWord(key), key).not.toBe(key); expect((he as Record<string, string>)[key], key).toBeTruthy(); expect((el as Record<string, string>)[key], key).toBeTruthy() }
    expect(SPOTS.filter(k => PLACE[k].rear)).toEqual(['neck', 'back', 'seat']); expect(FRISK.steward).toBeGreaterThan(FRISK.mark)
  })
  it('asked by his mate, of a grown man, on a matchday, where flares burn, once', () => {
    const o = {id: 'away-abroad', way: 'x', giver: 'mate', age: 21, allowed: true, done: false}
    expect(asksFlare(o)).toBe(true)
    for (const no of [{age: FLARE_AGE - 1}, {giver: 'dad'}, {allowed: false}, {done: true}, {id: 'the-promise'}]) expect(asksFlare({...o, ...no})).toBe(false)
    for (const w of FLARE_WAYS) { const [id, way] = w.split('/'), m = missionById(id!)!; expect(m, w).toBeTruthy(); expect(m.age, w).toBeGreaterThanOrEqual(FLARE_AGE); expect(m.giver).toBe('mate'); expect(m.day).toBe('matchday'); if (way) expect(m.approaches.some(a => a.id === way), w).toBe(true) }
    expect(flaresAllowed('panathinaikos', 2000)).toBe(true); expect(FLARE_FAIL.kind).toBe('missed-moment'); expect(storyWord(FLARE_FAIL.words)).not.toBe(FLARE_FAIL.words)
  })
})
