import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {actDone, actInput, actMeter, actResult, actStep, actTap, newAct, type ActState} from '@/lib/life/hood/acts/acts'
import {HEAD_WORDS, headKey, headWorld, STAT_FEW, statKey} from '@/lib/life/hood/acts/heads'
import {COUNT, countBeat, countOver, hudOf, introGoalKey, starsOf, starsWon, statOf, storyLineOf, DEMO} from '@/lib/life/hood/acts/shell'
import {demoCursor, demoInputs, demoOf} from '@/lib/life/hood/acts/demos'
import {SCENE_ACTS, SCENE_PX, sceneOf} from '@/lib/life/hood/acts/scenes'
import {isInWorld} from '@/lib/life/hood/acts3d'
import {extraDef} from '@/lib/life/hood/acts/registry'
import {LOOK} from '@/lib/life/hood/acts/scenes/look'
import {ACTS} from '@/lib/life/hood/story/script/types'
import {STORY_WORDS} from '@/lib/life/hood/story/words'
import {HANDS_WORDS} from '@/lib/life/hood/story/script/words-hands'
import {isYellow} from '@/lib/isYellow'

/**
 * LIFE · round 4 — THE ACT SHELL and the close-up hands acts (owner, 7.12.2026: "the mini-games are really unclear, not
 * beautiful, not understandable, not challenging"). The shell's pure half, the demos that teach each act without a word,
 * the scenes that draw them, and the words they need.
 */

const HANDS = ['radio-dial', 'phone-call', 'packet-open', 'sticker-triangle', 'coin-count', 'kit-detective', 'spot-the-shirt', 'programme-hunt', 'drawer-pull', 'pocket-check', 'three-yeses', 'one-exposure', 'ticket-desk', 'print-room', 'fanzine-deadline']
const ALL = [...new Set([...ACTS, ...SCENE_ACTS()])]

/** a canvas context that takes every call and draws nothing (the scenes must run through without throwing) */
function fakeCtx(): CanvasRenderingContext2D {
  const grad = {addColorStop: () => {}}
  const calls = {n: 0}
  return new Proxy({} as Record<string | symbol, unknown>, {
    get: (t, k) => {
      if (k === 'calls') return calls
      if (k in t) return t[k]
      if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => grad
      if (k === 'measureText') return () => ({width: 10})
      if (k === 'getLineDash') return () => []
      return () => { calls.n++ }
    },
    set: (t, k, v) => { t[k] = v; return true },
  }) as unknown as CanvasRenderingContext2D
}
const ink = {bg: '#0f1a28', b2: '#16263a', b3: '#1f3550', cream: '#fff1dc', dim: '#c9c0b0', accent: '#b02d10', line: '#3a4a5e'}

/** play an act's demo on a fresh copy, frame by frame, as the intro does */
function playDemo(act: string): {before: number; after: ActState; strokes: number} {
  const s = newAct(act as never, {seed: DEMO.seed, level: 0}), strokes = demoOf(s)
  const before = actMeter(s)
  let t = 0
  while (t < DEMO.loopS) { const t0 = t; t += 1 / 30; for (const i of demoInputs(strokes ?? [], t0, t)) actInput(s, i); actStep(s, 1 / 30) }
  return {before, after: s, strokes: strokes?.length ?? 0}
}

describe('the shell: countdown, stars, HUD', () => {
  it('counts 3, 2, 1, GO, then plays', () => {
    expect(COUNT.beats).toEqual(['3', '2', '1', 'go'])
    expect(countBeat(0)).toBe('3'); expect(countBeat(COUNT.beatS * 1.5)).toBe('2'); expect(countBeat(COUNT.beatS * 3.2)).toBe('go')
    expect(countOver(COUNT.beatS * 3.9)).toBe(false); expect(countOver(COUNT.beatS * 4)).toBe(true); expect(countBeat(COUNT.beatS * 4.1)).toBeNull()
  })
  it('gives one to three stars, never none', () => {
    expect([starsOf('clean'), starsOf('scrappy'), starsOf('missed')]).toEqual([3, 2, 1])
    // a game that counts its own stars shows as many: one goal in five came home with two (26.12.2026)
    expect([3, 2, 1, 0, undefined].map(starsWon)).toEqual([3, 2, 1, 1, 1])
    expect(readFileSync('components/clubs/life/hood/acts3d/ActWorld.tsx', 'utf8')).toContain('stars: starsWon(d.stars(s))')
  })
  it('reads a HUD for every act: the clock as a share, the progress in 0..1, a counter where it has one', () => {
    for (const a of ALL) {
      const s = newAct(a as never, {seed: 5}), h = hudOf(s)
      expect(h.progress, a).toBeGreaterThanOrEqual(0); expect(h.progress, a).toBeLessThanOrEqual(1)
      if (h.clock !== null) { expect(h.clock, a).toBeCloseTo(1, 5); expect(h.secs, a).toBeGreaterThan(0) }
      if (h.count) { expect(h.count.n, a).toBe(0); expect(h.count.of, a).toBeGreaterThan(0) }
    }
  })
  it('ends every act with a stat that has words, and a story line that has words', () => {
    for (const a of ALL) {
      const s = newAct(a as never, {seed: 11})
      for (let i = 0; i < 2400 && !actDone(s); i++) { if (i % 8 === 0) actTap(s); actStep(s, 0.05) }
      const st = statOf(s), r = actResult(s)
      if (st) expect(st.key in STORY_WORDS, st.key).toBe(true)
      const line = storyLineOf(a, r)
      expect(line in STORY_WORDS, `${a}: ${line}`).toBe(true)
      expect(introGoalKey(a) in STORY_WORDS, a).toBe(true)
    }
  })
  it('names every hands act in six words or fewer on its intro, with a stat and a story line of its own', () => {
    for (const a of HANDS) {
      const goal = HANDS_WORDS[`story.act.${a}.do`]
      expect(goal, a).toBeTruthy(); expect(goal!.split(/\s+/).length, `${a}: ${goal}`).toBeLessThanOrEqual(6)
      expect(HANDS_WORDS[`story.act.${a}.stat`], a).toBeTruthy()
      expect(Object.keys(HANDS_WORDS).some(k => k.startsWith(`story.act.${a}.story.`)), a).toBe(true)
    }
    for (const k of ['play', 'go', 'retry', 'streak', 'count', 'progress', 'secs', 'stars']) expect(`story.act.shell.${k}` in STORY_WORDS, k).toBe(true)
    for (const t of ['clean', 'scrappy', 'missed']) { expect(`story.act.story.${t}` in STORY_WORDS).toBe(true) }
  })
})

describe('the demos teach each hands act without a word', () => {
  it('every hands act has a demo, and the same table every loop (determinism)', () => {
    for (const a of HANDS) {
      const s1 = newAct(a as never, {seed: DEMO.seed}), s2 = newAct(a as never, {seed: DEMO.seed})
      const d = demoOf(s1)
      expect(d, a).not.toBeNull(); expect(d!.length, a).toBeGreaterThan(0)
      expect(JSON.stringify(demoOf(s2)), a).toBe(JSON.stringify(d))
      for (const k of d!) expect(k.at + k.dur, a).toBeLessThan(DEMO.loopS)
    }
  })
  it('the ghost hand moves something real: the act is further on after its demo than before', () => {
    for (const a of HANDS) {
      const {before, after} = playDemo(a)
      const moved = actMeter(after) > before || after.done || JSON.stringify(after) !== JSON.stringify(newAct(a as never, {seed: DEMO.seed}))
      expect(moved, a).toBe(true)
    }
    // the ones whose demo must land the whole verb: a coin on the sill, a digit dialled, a job given, a thing in the pocket
    expect(actMeter(playDemo('coin-count').after)).toBeGreaterThan(0)
    expect((playDemo('phone-call').after as unknown as {dialed: number[]}).dialed.length).toBe(1)
    expect(actMeter(playDemo('three-yeses').after)).toBeGreaterThan(0)
    expect((playDemo('pocket-check').after as unknown as {items: {in: boolean}[]}).items.some(k => k.in)).toBe(true)
    expect(actMeter(playDemo('radio-dial').after)).toBeGreaterThan(0.5)
    expect(actMeter(playDemo('drawer-pull').after)).toBeGreaterThan(0.3)
    expect(actMeter(playDemo('print-room').after)).toBeGreaterThan(0.3)
  })
  it('turns strokes into down, move and up in order, and knows where the finger is', () => {
    const strokes = [{at: 0.5, dur: 1, pts: [{x: 0, y: 0}, {x: 1, y: 1}]}]
    expect(demoInputs(strokes, 0, 0.4)).toEqual([])
    const a = demoInputs(strokes, 0.4, 0.6)
    expect(a.map(i => i.k)).toEqual(['down', 'move'])
    const b = demoInputs(strokes, 1.4, 1.6)
    expect(b.map(i => i.k)).toEqual(['move', 'up']); expect(b[1]!.p).toEqual({x: 1, y: 1})
    expect(demoCursor(strokes, 1)?.down).toBe(true); expect(demoCursor(strokes, 0.3)?.down).toBe(false); expect(demoCursor(strokes, 2.5)).toBeNull()
  })
})

describe('the close-up scenes', () => {
  it('draw every hands act, at its start and after its demo, without throwing, on the 4:5 canvas', () => {
    expect(SCENE_PX.w / SCENE_PX.h).toBeCloseTo(0.8)
    for (const a of HANDS) {
      const sc = sceneOf(a)
      expect(sc, a).not.toBeNull(); expect(sc!.aspect).toBeCloseTo(SCENE_PX.w / SCENE_PX.h)
      const g = fakeCtx()
      sc!.draw(g, SCENE_PX.w, SCENE_PX.h, newAct(a as never, {seed: 3}), ink, 1.2, {pop: 0.5, at: {x: 0.5, y: 0.5}, reduced: false})
      sc!.draw(g, SCENE_PX.w, SCENE_PX.h, playDemo(a).after, ink, 2.4, {pop: 0, at: null, reduced: true})
      expect((g as unknown as {calls: {n: number}}).calls.n, a).toBeGreaterThan(200)
    }
  })
  it('every act that is not played in the street has a scene of its own, and none of them throws from its first second to its last', () => {
    const table = ALL.filter(a => !isInWorld(a) && !extraDef(a)?.draw)
    for (const a of table) {
      const sc = sceneOf(a), h = Math.round(SCENE_PX.w / (sc?.aspect ?? 1)); expect(sc, a).not.toBeNull()
      const s = newAct(a as never, {seed: 9, level: 1}); let n = 0
      for (let i = 0; i < 900 && !actDone(s); i++) { if (i % 23 === 0) actTap(s); actStep(s, 0.05); if (i % 11 === 0) { const g = fakeCtx(); sc!.draw(g, SCENE_PX.w, h, s, {...ink, club: ink.accent}, i * 0.05, {pop: 0, at: null, reduced: i % 2 === 0}); n = Math.max(n, (g as unknown as {calls: {n: number}}).calls.n) } }
      expect(n, a).toBeGreaterThan(20)
    }
  })
  it('the act variants draw on the same scene (kit detective on every table)', () => {
    for (const v of ['coins', 'wages', 'shirts', 'tasks', 'match']) sceneOf('kit-detective')!.draw(fakeCtx(), 720, 900, newAct('kit-detective' as never, {seed: 2, v}), ink, 0.5, {pop: 0, at: null, reduced: false})
  })
  it('paints with no yellow: every warm colour of the look sits below the yellow band', () => {
    for (const [k, hex] of Object.entries(LOOK)) {
      const n = parseInt(hex.slice(1), 16)
      expect(isYellow((n >> 16) & 255, (n >> 8) & 255, n & 255), `${k} ${hex}`).toBe(false)
    }
  })
  it('keeps colours out of the shell and the card: tokens in CSS, the look file in the scenes', () => {
    const tsx = readFileSync('components/clubs/life/hood/acts/ActShell.tsx', 'utf8') + readFileSync('components/clubs/life/hood/acts/GlassShell.tsx', 'utf8')
    expect(tsx).not.toMatch(/#[0-9a-f]{3,8}\b/i); expect(tsx).not.toMatch(/rgba?\(/)
    const cssSrc = readFileSync('components/clubs/life/hood/acts/GlassShell.module.css', 'utf8')
    expect(cssSrc).not.toMatch(/#[0-9a-f]{3,8}\b/i); expect(cssSrc).not.toMatch(/rgba?\(/)
    expect(cssSrc).not.toMatch(/(?<![-\w])(margin|padding)-(left|right|top|bottom)\s*:/)
    for (const f of ['radio', 'phone', 'coins', 'album', 'stall', 'home', 'desk', 'camera', 'ground', 'crowds', 'tables', 'plays', 'sprites']) expect(readFileSync(`lib/life/hood/acts/scenes/${f}.ts`, 'utf8'), f).not.toMatch(/#[0-9a-f]{6}\b/i)
  })
  it('every star has its own headline, in the world the game was played in, in three languages (owner 26.12.2026)', () => {
    const he = JSON.parse(readFileSync('lib/life/hood/i18n/he.json', 'utf8')) as Record<string, string>, el = JSON.parse(readFileSync('lib/life/hood/i18n/el.json', 'utf8')) as Record<string, string>
    const seen = new Set<string>()
    for (const a of Object.keys(he).flatMap(k => /^story\.act\.([a-z0-9-]+)\.title$/.exec(k)?.[1] ?? [])) for (const stars of [1, 2, 3]) for (const again of [true, false]) for (const story of ['a', 'b', 'cc', 'dddd', 'x.kept']) {
      const k = headKey(a, stars, {story, again}); seen.add(k); expect(k, a).toMatch(new RegExp(`\\.${stars}\\.[01]$`))
      for (const [l, d] of [['en', STORY_WORDS], ['he', he], ['el', el]] as const) { expect(d[k], `${l} ${k}`).toBeTruthy(); expect(d[k]!.length, `${l} ${d[k]}`).toBeLessThanOrEqual(19); expect(Math.max(...d[k]!.split(' ').map(x => x.length)), d[k]).toBeLessThanOrEqual(12) }
    }
    // a scene of the story that ends on one star is never told that it was missed
    for (const again of [true, false]) { const k = headKey('packet-open', 1, {story: 'story.act.packet-open.envelope.story.his', again}); seen.add(k); expect(k).toMatch(/quiet\.1\.[01]$/); for (const d of [STORY_WORDS, he, el] as Record<string, string>[]) { expect(d[k]).toBeTruthy(); expect(d[k]!.length).toBeLessThanOrEqual(19) } }
    expect(headKey('packet-open', 3, {story: 'story.act.packet-open.envelope.story.whole', again: false})).toMatch(/heart\.3/)
    // one second, one time: the count under the stars is said the way people say one
    for (const k of Object.keys(STAT_FEW)) for (const d of [STORY_WORDS, he, el] as Record<string, string>[]) { expect(d[k] ?? STAT_FEW[k], k).toBeTruthy(); expect(d[k.replace(/\.(one|none)$/, '')], k).toContain('{n}') }
    expect(statKey({key: 'story.act.drum-tempo.hold-back.stat', vars: {n: '1'}})).toBe('story.act.drum-tempo.hold-back.stat.one')
    expect(statKey({key: 'story.act.drum-tempo.hold-back.stat', vars: {n: '2'}})).toBe('story.act.drum-tempo.hold-back.stat')
    expect(headKey('street-football', 0, {story: 'a', again: true})).toBe('story.act.head.none'); expect(headKey('two-minutes', 0, {story: 'a', again: true})).toBe('story.act.head.none.soft')
    expect([...seen].sort()).toEqual(Object.keys(HEAD_WORDS).filter(k => !k.startsWith('story.act.head.none')).sort())
    for (const d of [STORY_WORDS, he, el] as Record<string, string>[]) for (const world of ['ball', 'stand', 'road', 'lane', 'table', 'heart']) expect(new Set([1, 2, 3].flatMap(n => [0, 1].map(i => d[`story.act.head.${world}.${n}.${i}`]))).size, world).toBe(6)
    expect(headWorld('two-minutes')).toBe('heart') // where people are quiet nobody is told of a hat-trick
  })
})
